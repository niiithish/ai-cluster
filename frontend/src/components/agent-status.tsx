"use client";

import { useState, useEffect } from "react";
import { AGENT_CONFIG, type AgentStatus } from "@/lib/api";

export interface LogEntry {
  id: string;
  timestamp: number;
  agent: string;
  type: "tool" | "thinking" | "error" | "done" | "delegation";
  text: string;
  status?: string;
}

export function AgentStatusPanel({
  agents,
  logs,
}: {
  agents: AgentStatus[];
  logs: LogEntry[];
}) {
  const allAgents = ["orchestrator", "developer", "reviewer", "qa"].map(
    (name) => {
      const found = agents.find((a) => a.name === name);
      const config = AGENT_CONFIG[name];
      return {
        name,
        status: found?.status || "unknown",
        model: found?.model || "",
        uptime: found?.uptime || "",
        lastPromptTime: found?.lastPromptTime || "",
        emoji: config?.emoji || "?",
        label: config?.label || name,
        description: config?.description || "",
      };
    }
  );

  // Show last 50 log entries, newest first
  const recentLogs = logs.slice(-50).reverse();

  return (
    <div className="flex-1 overflow-y-auto p-2 flex flex-col">
      {/* Agent status cards */}
      <div className="text-xs text-muted-foreground uppercase tracking-wider px-2 mb-2">
        Agents
      </div>
      <div className="space-y-1 mb-4">
        {allAgents.map((agent) => (
          <AgentCard key={agent.name} agent={agent} />
        ))}
      </div>

      {/* Activity log */}
      <div className="text-xs text-muted-foreground uppercase tracking-wider px-2 mb-2">
        Activity Log
      </div>
      <div className="flex-1 overflow-y-auto space-y-0.5 min-h-0">
        {recentLogs.length === 0 ? (
          <p className="text-xs text-muted-foreground/50 px-2 italic">
            No activity yet
          </p>
        ) : (
          recentLogs.map((entry) => (
            <LogRow key={entry.id} entry={entry} />
          ))
        )}
      </div>
    </div>
  );
}

function AgentCard({ agent }: { agent: { name: string; status: string; model: string; uptime: string; lastPromptTime: string; emoji: string; label: string; description: string } }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (agent.status !== "busy") {
      setElapsed(0);
      return;
    }
    // If we have a lastPromptTime, use it as start; otherwise just count from mount
    const interval = setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [agent.status]);

  const formatElapsed = (secs: number) => {
    if (secs === 0) return "";
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return m > 0 ? `${m}m${s}s` : `${s}s`;
  };

  return (
    <div className="w-full px-3 py-2 rounded-md text-sm">
      <div className="flex items-center gap-2">
        <span className="text-base">{agent.emoji}</span>
        <span className="flex-1 font-medium">{agent.label}</span>
        <StatusDot status={agent.status} />
      </div>
      <p className="text-xs text-muted-foreground mt-0.5 pl-7">
        {agent.description}
      </p>
      {agent.status === "busy" && (
        <div className="flex items-center gap-1.5 mt-1 pl-7">
          <div className="animate-spin h-2.5 w-2.5 border-2 border-yellow-500 border-t-transparent rounded-full" />
          <span className="text-xs text-yellow-500">Working</span>
          {elapsed > 0 && (
            <span className="text-xs text-muted-foreground font-mono tabular-nums ml-1">
              {formatElapsed(elapsed)}
            </span>
          )}
        </div>
      )}
      {agent.model && agent.status !== "unknown" && (
        <p className="text-xs text-muted-foreground/60 mt-0.5 pl-7 font-mono truncate">
          {agent.model}
        </p>
      )}
    </div>
  );
}

function StatusDot({ status }: { status: string }) {
  const colorClass =
    status === "idle"
      ? "bg-green-500"
      : status === "busy"
      ? "bg-yellow-500 animate-pulse"
      : status === "error"
      ? "bg-red-500"
      : "bg-gray-500";

  return (
    <span className={`w-2 h-2 rounded-full ${colorClass}`} title={status} />
  );
}

function LogRow({ entry }: { entry: LogEntry }) {
  const config = AGENT_CONFIG[entry.agent];
  const emoji = config?.emoji || "?";
  const time = new Date(entry.timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const typeStyles: Record<string, string> = {
    tool: "text-blue-400",
    thinking: "text-muted-foreground",
    error: "text-red-400",
    done: "text-green-400",
    delegation: "text-purple-400 font-medium",
  };

  const typePrefix: Record<string, string> = {
    tool: "🔧",
    thinking: "💭",
    error: "⚠️",
    done: "✓",
    delegation: "🚀",
  };

  return (
    <div className="px-2 py-0.5 text-xs font-mono leading-tight hover:bg-muted/30 rounded">
      <span className="text-muted-foreground/50">{time}</span>{" "}
      <span>{emoji}</span>{" "}
      <span className={typeStyles[entry.type] || ""}>
        {typePrefix[entry.type] || ""} {entry.text}
      </span>
    </div>
  );
}
