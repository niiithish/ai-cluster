/**
 * HTTP bridge for acpx — exposes persistent Pi agent sessions over HTTP
 * so the FastAPI backend can send prompts and receive streaming responses.
 *
 * Uses Bun.serve() (native bun HTTP) for guaranteed real-time streaming.
 * Express on Bun buffers res.write() — native Bun API with ReadableStream does not.
 *
 * Endpoints:
 *   GET  /health                  — health check
 *   GET  /api/sessions            — list all sessions
 *   GET  /api/sessions/:name/status — get session status
 *   POST /api/sessions/:name/prompt — send a prompt (SSE streaming response)
 *   POST /api/sessions/init       — initialize all sessions
 */

import { execSync } from "child_process";
import { writeFileSync, readFileSync, unlinkSync, mkdtempSync, rmSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";

const PORT = parseInt(process.env.AGENT_RUNNER_PORT || "3001");

const AGENTS = ["orchestrator", "developer", "reviewer", "qa"];

function getWorkspaceDir(agent: string): string {
  return `/workspaces/${agent}`;
}

function getAgentModel(agent: string): string {
  const envKey = `PI_MODEL_${agent.toUpperCase()}`;
  return process.env[envKey] || process.env.PI_MODEL || "opencode-go/deepseek-v4-flash";
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

// ── SSE event builders ──────────────────────────────────────────

function sseEvent(data: Record<string, unknown>): string {
  return `data: ${JSON.stringify(data)}\n\n`;
}

// ── Tool delegation detection from exec input ───────────────────

function detectDelegation(toolName: string, input: unknown): string | null {
  if (toolName === "exec" || toolName === "bash") {
    const cmd = typeof (input as any)?.command === "string" ? (input as any).command : "";
    const m = cmd.match(/acpx\s+pi\s+-s\s+(\w+)/);
    if (m) return m[1];
  }
  return null;
}

// ── Prompt streaming (core logic, shared) ───────────────────────

async function* streamPrompt(
  name: string,
  message: string,
  timeoutSec: number,
  signal: AbortSignal,
  overrideModel?: string,
): AsyncGenerator<string> {
  const cwd = getWorkspaceDir(name);

  // Write prompt to a temp file instead of stdin
  const promptDir = mkdtempSync(join(tmpdir(), "acpx-prompt-"));
  const promptFile = join(promptDir, "prompt.txt");
  writeFileSync(promptFile, message, "utf-8");

  const model = overrideModel || getAgentModel(name);

  const args = [
    "--model", model,
    "--approve-all",
    "--format", "json",
    "--cwd", cwd,
    "--timeout", String(timeoutSec),
    "pi",
    "exec",
    "-f", promptFile,
  ];

  console.log(`[agent-runner] Spawning: acpx ${args.join(" ")}`);

  let killed = false;

  const child = Bun.spawn({
    cmd: ["acpx", ...args],
    env: { ...process.env as Record<string, string> },
    cwd: cwd,
    stdout: "pipe",
    stderr: "pipe",
    stdin: "ignore",
  });

  console.log(`[agent-runner] Child PID: ${child.pid}`);

  // Handle abort (client disconnect)
  const onAbort = () => {
    if (!killed) {
      console.log(`[agent-runner] Client disconnected for ${name}, killing process`);
      killed = true;
      child.kill("SIGTERM");
    }
  };
  signal.addEventListener("abort", onAbort, { once: true });

  // Timeout fallback
  const timer = setTimeout(() => {
    console.log(`[agent-runner] Timeout (${timeoutSec}s) for ${name}, killing process`);
    killed = true;
    child.kill("SIGTERM");
  }, timeoutSec * 1000);

  const decoder = new TextDecoder();
  let buffer = "";
  let sentDone = false;
  let piStartupStripped = false;

  const isPiStartup = (text: string): boolean =>
    !piStartupStripped && text.startsWith("pi v") && text.includes("## Context");

  const processLine = (line: string): string | null => {
    if (!line.trim()) return null;

    // Skip acpx status lines
    if (line.startsWith("[acpx]") || line.startsWith("[client]")) return null;

    try {
      const rpc = JSON.parse(line);

      // JSON-RPC responses (result = completion)
      if (rpc.result) {
        if (rpc.result.stopReason) {
          sentDone = true;
          return sseEvent({ type: "done", exitCode: 0 });
        }
        return null;
      }

      // JSON-RPC notifications (session/update)
      if (rpc.method === "session/update" && rpc.params?.update) {
        const update = rpc.params.update;
        const sessionUpdate = update.sessionUpdate;

        if (sessionUpdate === "agent_message_chunk" && update.content?.text) {
          const text = update.content.text;
          if (isPiStartup(text)) {
            piStartupStripped = true;
            return null;
          }
          return sseEvent({ type: "text", text });
        }
        if (sessionUpdate === "agent_thought_chunk" && update.content?.text) {
          return sseEvent({ type: "thinking", text: update.content.text });
        }
        if (sessionUpdate === "tool_call") {
          const toolName = update.title || update.toolName || update.name || "unknown";
          const input = update.rawInput;
          const delegationTarget = detectDelegation(toolName, input);
          return sseEvent({
            type: "tool",
            tool: toolName,
            status: "running",
            input: input ? JSON.stringify(input).substring(0, 500) : undefined,
            delegationTarget,
          });
        }
        if (sessionUpdate === "tool_call_update") {
          const status = update.status === "completed" ? "completed"
            : update.status === "failed" ? "error" : "running";
          const output = update.rawOutput || update.content;
          return sseEvent({
            type: "tool",
            tool: update.title || update.toolName || update.name || "unknown",
            status,
            output: output ? JSON.stringify(output).substring(0, 2000) : undefined,
            toolCallId: update.toolCallId,
          });
        }
      }
    } catch {
      // Non-JSON line
      return sseEvent({ type: "text", text: line });
    }
    return null;
  };

  try {
    // Use pipeTo for true streaming — no buffering
    const stdoutReader = child.stdout.getReader();

    while (true) {
      const { done, value } = await stdoutReader.read();
      if (done) break;

      const text = decoder.decode(value, { stream: true });
      buffer += text;
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        const event = processLine(line);
        if (event) yield event;
      }

      if (sentDone) break;
    }

    // Flush remaining
    if (buffer.trim() && !sentDone) {
      const event = processLine(buffer + "\n");
      if (event) yield event;
    }

    // Wait for exit
    const exitCode = await child.exited;
    clearTimeout(timer);

    if (!sentDone) {
      yield sseEvent({ type: "done", exitCode });
    }

    console.log(`[agent-runner] Child exited with code=${exitCode}, killed=${killed}`);

    // Clean up
    try { rmSync(promptDir, { recursive: true }); } catch {}
  } catch (err: any) {
    clearTimeout(timer);
    console.error(`[agent-runner] Error: ${err.message}`);
    try { rmSync(promptDir, { recursive: true }); } catch {}
    yield sseEvent({ type: "error", error: err.message });
  } finally {
    signal.removeEventListener("abort", onAbort);
  }
}

// ── Bun.serve() with native streaming ───────────────────────────

const server = Bun.serve({
  port: PORT,
  hostname: "0.0.0.0",
  idleTimeout: 255, // Max Bun allows; SSE stays alive as long as data flows

  async fetch(req): Promise<Response> {
    const url = new URL(req.url);
    const path = url.pathname;
    const method = req.method;

    // Health check
    if (method === "GET" && path === "/health") {
      const agentModels: Record<string, string> = {};
      for (const a of AGENTS) agentModels[a] = getAgentModel(a);
      return json({ status: "ok", agents: AGENTS, models: agentModels });
    }

    // Available models
    if (method === "GET" && path === "/api/models") {
      try {
        const modelsJson = JSON.parse(readFileSync("/app/models.json", "utf-8"));
        return json({ models: modelsJson });
      } catch {
        return json({ models: {} });
      }
    }

    // List sessions
    if (method === "GET" && path === "/api/sessions") {
      try {
        const result = execSync(
          `acpx pi sessions list 2>/dev/null || echo "[]"`,
          { encoding: "utf-8", timeout: 10000 }
        );
        return new Response(result, {
          headers: { "Content-Type": "application/json" },
        });
      } catch (err: any) {
        return json({ sessions: [], error: err.message });
      }
    }

    // Session status
    const statusMatch = path.match(/^\/api\/sessions\/(\w+)\/status$/);
    if (method === "GET" && statusMatch) {
      const name = statusMatch[1];
      if (!AGENTS.includes(name)) {
        return json({ error: `Unknown agent: ${name}. Valid: ${AGENTS.join(", ")}` }, 400);
      }
      try {
        const result = execSync(
          `acpx --cwd ${getWorkspaceDir(name)} pi -s ${name} status 2>/dev/null`,
          { encoding: "utf-8", timeout: 10000 }
        );
        return new Response(result, {
          headers: { "Content-Type": "application/json" },
        });
      } catch (err: any) {
        return json({ status: "unknown", error: err.message });
      }
    }

    // Initialize sessions
    if (method === "POST" && path === "/api/sessions/init") {
      const results: Record<string, string> = {};
      for (const agent of AGENTS) {
        try {
          execSync(
            `acpx --approve-all --cwd ${getWorkspaceDir(agent)} pi sessions new --name ${agent} 2>&1`,
            { encoding: "utf-8", timeout: 30000 }
          );
          results[agent] = "ok";
        } catch {
          try {
            execSync(
              `acpx --approve-all --cwd ${getWorkspaceDir(agent)} pi sessions ensure --name ${agent} 2>&1`,
              { encoding: "utf-8", timeout: 30000 }
            );
            results[agent] = "ok";
          } catch (err2: any) {
            results[agent] = `error: ${err2.message}`;
          }
        }
      }
      return json({ results });
    }

    // Reset sessions
    if (method === "POST" && path === "/api/sessions/reset") {
      const results: Record<string, string> = {};
      for (const agent of AGENTS) {
        try {
          execSync(
            `acpx --cwd ${getWorkspaceDir(agent)} pi sessions delete --name ${agent} --force 2>/dev/null || true`,
            { encoding: "utf-8", timeout: 30000 }
          );
          execSync(
            `acpx --approve-all --cwd ${getWorkspaceDir(agent)} pi sessions new --name ${agent} 2>&1`,
            { encoding: "utf-8", timeout: 30000 }
          );
          results[agent] = "ok";
        } catch (err: any) {
          results[agent] = `error: ${err.message}`;
        }
      }
      return json({ results });
    }

    // Cancel in-flight prompt
    const cancelMatch = path.match(/^\/api\/sessions\/(\w+)\/cancel$/);
    if (method === "POST" && cancelMatch) {
      const name = cancelMatch[1];
      if (!AGENTS.includes(name)) {
        return json({ error: `Unknown agent: ${name}. Valid: ${AGENTS.join(", ")}` }, 400);
      }
      try {
        const result = execSync(
          `acpx --cwd ${getWorkspaceDir(name)} pi cancel -s ${name} 2>&1`,
          { encoding: "utf-8", timeout: 10000 }
        );
        return json({ status: "cancelled", output: result.trim() });
      } catch (err: any) {
        return json({ status: "error", error: err.message });
      }
    }

    // Session history (acpx-native turn history)
    const historyMatch = path.match(/^\/api\/sessions\/(\w+)\/history$/);
    if (method === "GET" && historyMatch) {
      const name = historyMatch[1];
      if (!AGENTS.includes(name)) {
        return json({ error: `Unknown agent: ${name}. Valid: ${AGENTS.join(", ")}` }, 400);
      }
      try {
        const result = execSync(
          `acpx --format json --cwd ${getWorkspaceDir(name)} pi sessions history ${name} --limit 50 2>/dev/null`,
          { encoding: "utf-8", timeout: 10000 }
        );
        return new Response(result, {
          headers: { "Content-Type": "application/json" },
        });
      } catch (err: any) {
        return json({ entries: [], error: err.message });
      }
    }

    // ── POST /api/sessions/:name/prompt — SSE streaming ─────────
    const promptMatch = path.match(/^\/api\/sessions\/(\w+)\/prompt$/);
    if (method === "POST" && promptMatch) {
      const name = promptMatch[1];
      if (!AGENTS.includes(name)) {
        return json({ error: `Unknown agent: ${name}. Valid: ${AGENTS.join(", ")}` }, 400);
      }

      let body: { message?: string; timeout?: number };
      try {
        body = await req.json();
      } catch {
        return json({ error: "Invalid JSON body" }, 400);
      }

      const { message, timeout = 300, model: overrideModel } = body;
      if (!message) {
        return json({ error: "message is required" }, 400);
      }

      const timeoutSec = Math.min(timeout, 600);

      // Use ReadableStream for true streaming — every yield goes directly to client
      const stream = new ReadableStream({
        start(controller) {
          const ac = new AbortController();

          let closed = false;
          const safeClose = () => {
            if (!closed) {
              try { controller.close(); } catch { /* already closed by Bun on abort */ }
              closed = true;
            }
          };

          (async () => {
            try {
              for await (const chunk of streamPrompt(name, message, timeoutSec, ac.signal, overrideModel)) {
                if (closed) break;
                try { controller.enqueue(new TextEncoder().encode(chunk)); } catch { break; }
              }
            } catch (err: any) {
              if (!closed) {
                try {
                  controller.enqueue(new TextEncoder().encode(
                    sseEvent({ type: "error", error: err.message })
                  ));
                } catch { /* controller closed */ }
              }
            } finally {
              safeClose();
            }
          })();

          // If the client disconnects, abort the acpx process
          req.signal.addEventListener("abort", () => {
            ac.abort();
          }, { once: true });
        },
      });

      return new Response(stream, {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          "Connection": "keep-alive",
          "X-Accel-Buffering": "no",
        },
      });
    }

    // 404
    return json({ error: "Not found" }, 404);
  },
});

console.log(`[agent-runner] HTTP bridge listening on port ${PORT} (Bun.serve native)`);
console.log(`[agent-runner] Agents: ${AGENTS.join(", ")}`);
