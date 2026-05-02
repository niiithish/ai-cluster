"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { sendMessage, fetchAgents, AGENT_CONFIG, type AgentStatus, type ChatEvent } from "@/lib/api";
import { MessageList } from "./message-list";
import { MessageInput } from "./message-input";
import { AgentStatusPanel, type LogEntry } from "./agent-status";
import type { Message } from "@/types";

type WorkPhase = "idle" | "thinking" | "writing" | "tool" | "delegating";

export function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [agents, setAgents] = useState<AgentStatus[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [workPhase, setWorkPhase] = useState<WorkPhase>("idle");
  const [workStartTime, setWorkStartTime] = useState<number | null>(null);
  const [activeAgent, setActiveAgent] = useState<string>("orchestrator");
  const [currentTool, setCurrentTool] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Fetch agent status on mount and periodically
  useEffect(() => {
    const load = async () => {
      const statusList = await fetchAgents();
      setAgents(statusList);
    };
    load();
    const interval = setInterval(load, 5000);
    return () => clearInterval(interval);
  }, []);

  // Auto-scroll to bottom
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const addLog = useCallback((entry: Omit<LogEntry, "id">) => {
    setLogs((prev) => [...prev, { ...entry, id: crypto.randomUUID() }]);
  }, []);

  // Detect sub-agent delegation from tool name or tool input (exec commands)
  const detectDelegation = useCallback((toolName: string, input?: string): string | null => {
    const lower = toolName.toLowerCase();
    for (const agentName of ["developer", "reviewer", "qa"]) {
      if (lower.includes(agentName) || lower.includes(`delegate_${agentName}`) || lower.includes(`launch_${agentName}`)) {
        return agentName;
      }
    }
    // Check tool input for acpx pi -s <agent> patterns (orchestrator delegates via exec)
    if (input) {
      const m = input.match(/acpx\s+pi\s+-s\s+(\w+)/);
      if (m) {
        const target = m[1].toLowerCase();
        if (target === "developer" || target === "reviewer" || target === "qa") {
          return target;
        }
      }
    }
    if (lower.includes("delegate") || lower.includes("launch") || lower.includes("assign") || lower.includes("subagent")) {
      return "sub-agent";
    }
    return null;
  }, []);

  const handleSend = useCallback(
    async (text: string) => {
      const userMsg: Message = {
        id: crypto.randomUUID(),
        role: "user",
        content: text,
        agent: "orchestrator",
        timestamp: Date.now(),
      };

      const assistantId = crypto.randomUUID();
      const assistantMsg: Message = {
        id: assistantId,
        role: "assistant",
        content: "",
        agent: "orchestrator",
        timestamp: Date.now(),
        toolCalls: [],
      };

      setMessages((prev) => [...prev, userMsg, assistantMsg]);
      setIsLoading(true);
      setWorkPhase("thinking");
      setWorkStartTime(Date.now());
      setActiveAgent("orchestrator");
      setCurrentTool(null);

      // Track thinking text to log a summary when done
      let thinkingText = "";
      let hasReceivedText = false;

      try {
        await sendMessage(
          text,
          "orchestrator",
          (event: ChatEvent) => {
            const agent = event.agent || "orchestrator";

            if (event.type === "text" && event.text) {
              hasReceivedText = true;
              setWorkPhase("writing");
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, content: m.content + event.text }
                    : m
                )
              );
            }

            if (event.type === "thinking" && event.text) {
              if (!hasReceivedText) setWorkPhase("thinking");
              thinkingText += event.text;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, thinking: (m.thinking || "") + event.text }
                    : m
                )
              );
            }

            if (event.type === "tool" && event.tool) {
              const toolStatus = event.status || "running";
              // Check delegation from both tool name AND tool input (server now sends delegationTarget + input)
              const delegatedAgent = toolStatus === "running"
                ? (event.delegationTarget || detectDelegation(event.tool, event.input))
                : null;

              if (delegatedAgent && toolStatus === "running") {
                setWorkPhase("delegating");
                setActiveAgent(delegatedAgent);
                addLog({
                  timestamp: Date.now(),
                  agent: delegatedAgent,
                  type: "delegation",
                  text: `Launched ${AGENT_CONFIG[delegatedAgent]?.label || delegatedAgent}`,
                });
              } else {
                setWorkPhase("tool");
                setCurrentTool(event.tool);
              }

              addLog({
                timestamp: Date.now(),
                agent,
                type: "tool",
                text: `${event.tool} ${toolStatus === "running" ? "started" : toolStatus === "completed" ? "done" : toolStatus === "error" ? "failed" : toolStatus}`,
                status: toolStatus,
              });
              setMessages((prev) =>
                prev.map((m) => {
                  if (m.id !== assistantId) return m;
                  const toolCall = {
                    tool: event.tool!,
                    status: (toolStatus as "running" | "completed" | "error") || "running",
                    output: event.output,
                  };
                  const existing = m.toolCalls || [];
                  const idx = existing.findIndex((t) => t.tool === toolCall.tool);
                  const toolCalls =
                    idx >= 0
                      ? existing.map((t, i) => (i === idx ? toolCall : t))
                      : [...existing, toolCall];
                  return { ...m, toolCalls };
                })
              );
            }

            if (event.type === "error" && event.error) {
              addLog({
                timestamp: Date.now(),
                agent,
                type: "error",
                text: event.error,
              });
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, content: m.content + `\n[Error] ${event.error}` }
                    : m
                )
              );
            }

            if (event.type === "done") {
              // Log a thinking summary (first 80 chars) if there was thinking
              if (thinkingText.trim()) {
                const summary = thinkingText.trim().substring(0, 80);
                addLog({
                  timestamp: Date.now(),
                  agent,
                  type: "thinking",
                  text: summary + (thinkingText.trim().length > 80 ? "..." : ""),
                });
              }
              addLog({
                timestamp: Date.now(),
                agent,
                type: "done",
                text: "Response complete",
              });
              thinkingText = "";
            }
          }
        );
      } catch (err) {
        addLog({
          timestamp: Date.now(),
          agent: "orchestrator",
          type: "error",
          text: `Connection error: ${err}`,
        });
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: m.content + `\n[Connection error: ${err}]` }
              : m
          )
        );
      } finally {
        setIsLoading(false);
        setWorkPhase("idle");
        setWorkStartTime(null);
        setCurrentTool(null);
      }
    },
    [addLog, detectDelegation]
  );

  return (
    <div className="flex h-full w-full">
      {/* Sidebar — agent status + activity log */}
      <aside className="w-72 border-r border-border flex flex-col">
        <div className="p-4 border-b border-border">
          <h1 className="text-lg font-bold">AI Cluster v2</h1>
          <p className="text-xs text-muted-foreground mt-1">
            Pi + acpx multi-agent system
          </p>
        </div>
        <AgentStatusPanel agents={agents} logs={logs} />
      </aside>

      {/* Main chat area — always talks to Orchestrator */}
      <div className="flex-1 flex flex-col">
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4">
          <MessageList messages={messages} />
        </div>

        {/* Work status bar with timer */}
        {isLoading && (
          <WorkStatusBar
            phase={workPhase}
            startTime={workStartTime}
            activeAgent={activeAgent}
            currentTool={currentTool}
          />
        )}

        <MessageInput onSend={handleSend} disabled={isLoading} />
      </div>
    </div>
  );
}

function WorkStatusBar({
  phase,
  startTime,
  activeAgent,
  currentTool,
}: {
  phase: WorkPhase;
  startTime: number | null;
  activeAgent: string;
  currentTool: string | null;
}) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!startTime) return;
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [startTime]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  };

  const agentConfig = AGENT_CONFIG[activeAgent];
  const agentLabel = agentConfig?.label || activeAgent;
  const agentEmoji = agentConfig?.emoji || "🤖";

  const phaseInfo: Record<WorkPhase, { label: string; icon: string; color: string }> = {
    idle: { label: "Idle", icon: "⏸", color: "text-muted-foreground" },
    thinking: { label: "Thinking", icon: "💭", color: "text-blue-400" },
    writing: { label: "Writing", icon: "✍️", color: "text-green-400" },
    tool: { label: currentTool || "Using tool", icon: "🔧", color: "text-yellow-400" },
    delegating: { label: `Delegating to ${agentLabel}`, icon: agentEmoji, color: "text-purple-400" },
  };

  const info = phaseInfo[phase];

  return (
    <div className="border-t border-border px-4 py-2 flex items-center gap-3 text-sm bg-muted/30">
      <div className="flex items-center gap-2">
        <div className="animate-spin h-3 w-3 border-2 border-current border-t-transparent rounded-full text-primary" />
        <span className={`font-medium ${info.color}`}>
          {info.icon} {info.label}
        </span>
      </div>
      <div className="flex-1" />
      <span className="text-xs text-muted-foreground font-mono tabular-nums">
        {formatTime(elapsed)}
      </span>
    </div>
  );
}
