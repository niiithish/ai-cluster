/**
 * HTTP bridge for acpx — exposes persistent Pi agent sessions over HTTP
 * so the FastAPI backend can send prompts and receive streaming responses.
 *
 * Uses Bun.spawn() (native bun API) for reliable process spawning,
 * and writes prompts to temp files instead of stdin to avoid pipe issues.
 *
 * Endpoints:
 *   GET  /health                  — health check
 *   GET  /api/sessions            — list all sessions
 *   GET  /api/sessions/:name/status — get session status
 *   POST /api/sessions/:name/prompt — send a prompt (SSE streaming response)
 *   POST /api/sessions/init       — initialize all sessions
 */

import express from "express";
import { execSync } from "child_process";
import { writeFileSync, unlinkSync, mkdtempSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";

const app = express();
app.use(express.json());

const PORT = parseInt(process.env.AGENT_RUNNER_PORT || "3001");

const AGENTS = ["orchestrator", "developer", "reviewer", "qa"];

function getWorkspaceDir(agent: string): string {
  return `/workspaces/${agent}`;
}

// --- List sessions ---
app.get("/api/sessions", (_req, res) => {
  try {
    const result = execSync(
      `acpx pi sessions list 2>/dev/null || echo "[]"`,
      { encoding: "utf-8", timeout: 10000 }
    );
    res.type("json").send(result);
  } catch (err: any) {
    res.json({ sessions: [], error: err.message });
  }
});

// --- Session status ---
app.get("/api/sessions/:name/status", (req, res) => {
  const { name } = req.params;
  try {
    const result = execSync(
      `cd ${getWorkspaceDir(name)} && acpx pi -s ${name} status 2>/dev/null`,
      { encoding: "utf-8", timeout: 10000 }
    );
    res.type("json").send(result);
  } catch (err: any) {
    res.json({ status: "unknown", error: err.message });
  }
});

// --- Send prompt (SSE streaming) ---
app.post("/api/sessions/:name/prompt", async (req, res) => {
  const { name } = req.params;
  const { message, timeout = 300 } = req.body;

  if (!message) {
    res.status(400).json({ error: "message is required" });
    return;
  }

  // Set up SSE headers
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");

  const cwd = getWorkspaceDir(name);
  const timeoutSec = Math.min(timeout, 600);

  // Write prompt to a temp file instead of stdin — avoids bun spawn stdin pipe issues
  const promptDir = mkdtempSync(join(tmpdir(), "acpx-prompt-"));
  const promptFile = join(promptDir, "prompt.txt");
  writeFileSync(promptFile, message, "utf-8");

  // acpx --format json --cwd <dir> pi prompt -s <name> -f <file>
  const args = [
    "--format", "json",
    "--cwd", cwd,
    "--timeout", String(timeoutSec),
    "pi",
    "prompt",
    "-s", name,
    "-f", promptFile,
  ];

  console.log(`[agent-runner] Spawning: acpx ${args.join(" ")}`);

  let killed = false;

  // Use Bun.spawn() — bun's native process spawning API
  const child = Bun.spawn({
    cmd: ["acpx", ...args],
    env: { ...process.env as Record<string, string> },
    cwd: cwd,
    stdout: "pipe",
    stderr: "pipe",
    stdin: "ignore",
  });

  console.log(`[agent-runner] Child PID: ${child.pid}`);

  // Set a timeout to kill the process
  const timer = setTimeout(() => {
    console.log(`[agent-runner] Timeout (${timeoutSec}s) for ${name}, killing process`);
    killed = true;
    child.kill("SIGTERM");
  }, timeoutSec * 1000);

  // NOTE: req.on("close") fires prematurely in bun/Express, so we rely on timeout only.
  // Client disconnect detection is disabled until we find a reliable way to detect it.
  // req.on("close", () => {
  //   if (!killed) {
  //     console.log(`[agent-runner] Client disconnected for ${name}, killing process`);
  //     clearTimeout(timer);
  //     killed = true;
  //     child.kill("SIGTERM");
  //   }
  // });

  let buffer = "";
  const decoder = new TextDecoder();
  let sentDone = false;

  const sendDone = (exitCode: number | null) => {
    if (sentDone) return;
    sentDone = true;
    res.write(`data: ${JSON.stringify({ type: "done", exitCode })}\n\n`);
  };

  const processLine = (line: string) => {
    if (!line.trim()) return;

    // Skip acpx status lines like [acpx] session ...
    if (line.startsWith("[acpx]") || line.startsWith("[client]")) return;

    try {
      const rpc = JSON.parse(line);

      // Handle JSON-RPC responses (result = completion)
      if (rpc.result) {
        if (rpc.result.stopReason) {
          sendDone(0);
        }
        return;
      }

      // Handle JSON-RPC notifications (session/update)
      if (rpc.method === "session/update" && rpc.params?.update) {
        const update = rpc.params.update;
        const sessionUpdate = update.sessionUpdate;

        if (sessionUpdate === "agent_message_chunk" && update.content?.text) {
          res.write(`data: ${JSON.stringify({ type: "text", text: update.content.text })}\n\n`);
        } else if (sessionUpdate === "agent_thought_chunk" && update.content?.text) {
          res.write(`data: ${JSON.stringify({ type: "thinking", text: update.content.text })}\n\n`);
        } else if (sessionUpdate === "tool_call" || sessionUpdate === "tool_result") {
          res.write(`data: ${JSON.stringify({ type: "tool", tool: update.toolName || update.name, status: sessionUpdate === "tool_call" ? "running" : "completed" })}\n\n`);
        } else if (sessionUpdate === "session_info_update") {
          const running = update._meta?.piAcp?.running;
          if (running === false) {
            // Agent finished (no result message, e.g. cancelled)
          }
        }
      }
    } catch {
      // Non-JSON line, forward as text
      res.write(`data: ${JSON.stringify({ type: "text", text: line })}\n\n`);
    }
  };

  const processChunk = (text: string) => {
    buffer += text;
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";
    for (const line of lines) {
      processLine(line);
    }
  };

  try {
    // Read stdout and stderr concurrently using Bun's ReadableStream
    const stdoutPromise = (async () => {
      const reader = child.stdout.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const text = decoder.decode(value);
        processChunk(text);
      }
    })();

    const stderrPromise = (async () => {
      const reader = child.stderr.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const text = decoder.decode(value);
        console.error(`[agent-runner stderr] ${text}`);
        if (text.toLowerCase().includes("error") || text.toLowerCase().includes("fatal")) {
          res.write(`data: ${JSON.stringify({ type: "error", error: text })}\n\n`);
        }
      }
    })();

    // Wait for both streams to finish
    await Promise.all([stdoutPromise, stderrPromise]);

    // Flush remaining buffer
    if (buffer.trim()) {
      processChunk("\n");
    }

    // Wait for process exit
    const exitCode = await child.exited;
    clearTimeout(timer);
    console.log(`[agent-runner] Child exited with code=${exitCode}, killed=${killed}`);

    // Clean up temp file
    try { unlinkSync(promptFile); } catch {}
    try { unlinkSync(promptDir); } catch {}

    sendDone(exitCode);
    res.end();
  } catch (err: any) {
    clearTimeout(timer);
    console.error(`[agent-runner] Error: ${err.message}`);
    try { unlinkSync(promptFile); } catch {}
    try { unlinkSync(promptDir); } catch {}
    res.write(`data: ${JSON.stringify({ type: "error", error: err.message })}\n\n`);
    res.end();
  }
});

// --- Initialize sessions ---
app.post("/api/sessions/init", (_req, res) => {
  const results: Record<string, string> = {};

  for (const agent of AGENTS) {
    try {
      const out = execSync(
        `cd ${getWorkspaceDir(agent)} && acpx pi sessions new --name ${agent} 2>&1`,
        { encoding: "utf-8", timeout: 30000 }
      );
      results[agent] = "ok";
    } catch (err: any) {
      // Session might already exist, try ensure instead
      try {
        execSync(
          `cd ${getWorkspaceDir(agent)} && acpx pi sessions ensure --name ${agent} 2>&1`,
          { encoding: "utf-8", timeout: 30000 }
        );
        results[agent] = "ok";
      } catch (err2: any) {
        results[agent] = `error: ${err2.message}`;
      }
    }
  }

  res.json({ results });
});

// --- Health check ---
app.get("/health", (_req, res) => {
  res.json({ status: "ok", agents: AGENTS });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`[agent-runner] HTTP bridge listening on port ${PORT}`);
  console.log(`[agent-runner] Agents: ${AGENTS.join(", ")}`);
});
