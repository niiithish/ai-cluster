"use client";

import type { Message } from "@/types";
import { AGENT_CONFIG } from "@/lib/api";

export function MessageList({ messages }: { messages: Message[] }) {
  if (messages.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        <div className="text-center">
          <p className="text-2xl mb-2">AI Cluster v2</p>
          <p className="text-sm">
            Send a message to the Orchestrator to start a multi-agent workflow.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {messages.map((msg) => (
        <MessageItem key={msg.id} message={msg} />
      ))}
    </div>
  );
}

function MessageItem({ message }: { message: Message }) {
  const config = AGENT_CONFIG[message.agent] || { emoji: "?", label: message.agent, color: "" };
  const isUser = message.role === "user";
  const isStreaming = message.role === "assistant" && (!message.content && !!message.thinking) || (message.role === "assistant" && message.content !== undefined && message.toolCalls?.some(t => t.status === "running"));

  return (
    <div className={`flex gap-3 ${isUser ? "justify-end" : ""}`}>
      {!isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-sm">
          {config.emoji}
        </div>
      )}
      <div className={`max-w-[80%] space-y-1 ${isUser ? "items-end" : ""}`}>
        {!isUser && (
          <div className="text-xs text-muted-foreground">{config.label}</div>
        )}
        <div
          className={`rounded-lg px-4 py-2 text-sm whitespace-pre-wrap ${
            isUser
              ? "bg-primary text-primary-foreground"
              : "bg-secondary text-secondary-foreground"
          }`}
        >
          {message.content || message.thinking ? (
            <>
              {/* Show thinking block with visible header when streaming or when there's no content yet */}
              {message.thinking && !message.content && (
                <div className="mb-1">
                  <div className="flex items-center gap-1.5 text-xs text-blue-400 mb-1">
                    <div className="animate-pulse h-2 w-2 rounded-full bg-blue-400" />
                    <span className="font-medium">Thinking</span>
                  </div>
                  <span className="text-muted-foreground/80 italic leading-relaxed">{message.thinking}</span>
                </div>
              )}
              {/* Show thinking as collapsible note when content has arrived */}
              {message.thinking && message.content && (
                <details className="mb-2">
                  <summary className="text-xs text-muted-foreground cursor-pointer hover:text-muted-foreground/80">
                    💭 Thinking process ({message.thinking.length} chars)
                  </summary>
                  <div className="mt-1 text-xs text-muted-foreground/70 italic border-l-2 border-muted pl-2">
                    {message.thinking}
                  </div>
                </details>
              )}
              {message.content}
              {/* Streaming cursor */}
              {isStreaming && message.content && (
                <span className="inline-block w-1.5 h-4 bg-current animate-pulse ml-0.5 align-text-bottom" />
              )}
            </>
          ) : (
            <div className="flex items-center gap-2 text-muted-foreground">
              <div className="animate-pulse h-2 w-2 rounded-full bg-blue-400" />
              <span className="italic">thinking...</span>
            </div>
          )}
        </div>
        {message.toolCalls && message.toolCalls.length > 0 && (
          <div className="space-y-1 mt-1">
            {message.toolCalls.map((tc, i) => (
              <div
                key={i}
                className="text-xs bg-muted rounded px-2 py-1.5 flex items-center gap-2"
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    tc.status === "running"
                      ? "bg-yellow-500 animate-pulse"
                      : tc.status === "completed"
                      ? "bg-green-500"
                      : "bg-red-500"
                  }`}
                />
                <span className="font-mono">{tc.tool}</span>
                <span className="text-muted-foreground">{tc.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
