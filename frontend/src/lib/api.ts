const API_BASE =
  typeof window !== "undefined"
    ? window.location.origin
    : process.env.BACKEND_URL || "http://localhost:8000";

export interface AgentStatus {
  name: string;
  status: "idle" | "busy" | "error" | "unknown";
  model: string;
  pid: string;
  uptime: string;
  lastPromptTime: string;
}

export interface ChatEvent {
  type: string;
  text?: string;
  agent?: string;
  tool?: string;
  status?: string;
  output?: string;
  input?: string;
  delegationTarget?: string;
  toolCallId?: string;
  error?: string;
  exitCode?: number;
}

export async function sendMessage(
  message: string,
  agent: string = "orchestrator",
  onEvent: (event: ChatEvent) => void,
  timeout: number = 300
): Promise<void> {
  const response = await fetch(`${API_BASE}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, agent, timeout }),
  });

  if (!response.ok) {
    throw new Error(`API error: ${response.status}`);
  }

  const reader = response.body?.getReader();
  if (!reader) throw new Error("No response body");

  const decoder = new TextDecoder();
  let buffer = "";
  let currentEvent = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    for (const line of lines) {
      if (line.startsWith("event: ")) {
        currentEvent = line.slice(7).trim();
      } else if (line.startsWith("data: ")) {
        const data = line.slice(6);
        if (data === "[DONE]") return;

        try {
          const parsed = JSON.parse(data);
          // Merge the SSE event type with the data payload
          const chatEvent: ChatEvent = {
            type: currentEvent || parsed.type || "unknown",
            ...parsed,
          };
          onEvent(chatEvent);
        } catch {
          // skip malformed JSON
        }
        currentEvent = "";
      } else if (line.trim() === "") {
        // End of SSE event, reset
        currentEvent = "";
      }
    }
  }
}

export async function fetchAgents(): Promise<AgentStatus[]> {
  try {
    const res = await fetch(`${API_BASE}/api/agents`);
    return res.json();
  } catch {
    return [
      { name: "orchestrator", status: "unknown", model: "", pid: "", uptime: "", lastPromptTime: "" },
      { name: "developer", status: "unknown", model: "", pid: "", uptime: "", lastPromptTime: "" },
      { name: "reviewer", status: "unknown", model: "", pid: "", uptime: "", lastPromptTime: "" },
      { name: "qa", status: "unknown", model: "", pid: "", uptime: "", lastPromptTime: "" },
    ];
  }
}

export async function initAgents(): Promise<Record<string, string>> {
  try {
    const res = await fetch(`${API_BASE}/api/agents/init`, { method: "POST" });
    return res.json();
  } catch {
    return {};
  }
}

export const AGENT_CONFIG: Record<
  string,
  { emoji: string; label: string; description: string }
> = {
  orchestrator: {
    emoji: "\ud83c\udfaf",
    label: "Orchestrator",
    description: "Coordinates tasks and delegates to other agents",
  },
  developer: {
    emoji: "\ud83d\udcbb",
    label: "Developer",
    description: "Writes code, implements features, fixes bugs",
  },
  reviewer: {
    emoji: "\ud83d\udd0d",
    label: "Reviewer",
    description: "Reviews code, finds bugs, analyzes architecture",
  },
  qa: {
    emoji: "\ud83e\uddea",
    label: "QA/Tester",
    description: "Writes and runs tests, debugs failures",
  },
};
