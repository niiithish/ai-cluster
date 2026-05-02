export interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  agent: string;
  timestamp: number;
  toolCalls?: ToolCall[];
  thinking?: string;
}

export interface ToolCall {
  tool: string;
  status: "running" | "completed" | "error";
  output?: string;
}
