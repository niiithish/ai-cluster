"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputSelect,
  PromptInputSelectTrigger,
  PromptInputSelectContent,
  PromptInputSelectItem,
  PromptInputSelectValue,
} from "@/components/ai-elements/prompt-input";
import { Reasoning, ReasoningContent, ReasoningTrigger } from "@/components/ai-elements/reasoning";
import { cn } from "@/lib/utils";
import type { PromptInputMessage } from "@/components/ai-elements/prompt-input";

interface RenderMessage {
  id: string;
  role: "user" | "assistant" | "system" | "tool";
  content: string;
  reasoning?: string[];
  agent?: string;
}

interface ModelInfo {
  id: string;
  name: string;
}

import { AppSidebar } from "@/components/app-sidebar";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";

const BACKEND = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";

export default function ChatPage() {
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<RenderMessage[]>([]);
  const [text, setText] = useState("");
  const [status, setStatus] = useState<"ready" | "streaming" | "submitted">("ready");
  const [streamingMsgId, setStreamingMsgId] = useState<string | null>(null);
  const [models, setModels] = useState<ModelInfo[]>([
    { id: "opencode-go/deepseek-v4-flash", name: "DeepSeek V4 Flash" },
  ]);
  const [selectedModel, setSelectedModel] = useState<string>("opencode-go/deepseek-v4-flash");
  const abortControllerRef = useRef<AbortController | null>(null);
  const phaseRef = useRef<"thinking" | "content" | null>(null);

  // Fetch available models on load
  useEffect(() => {
    const fetchModels = async () => {
      try {
        const res = await fetch(`${BACKEND}/api/models`);
        if (res.ok) {
          const data = await res.json();
          const providerModels = data.models?.providers?.["opencode-go"]?.models || [];
          setModels(providerModels.map((m: any) => ({ id: `opencode-go/${m.id}`, name: m.name })));
        }
      } catch (err) {
        console.error("Failed to fetch models", err);
      }
    };
    fetchModels();
  }, []);

  // Auto-create a conversation on load if none exists
  useEffect(() => {
    const initConversation = async () => {
      try {
        const res = await fetch("/api/conversations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ agent: "orchestrator" }),
        });
        const data = await res.json();
        setConversationId(data.id);
      } catch (err) {
        console.error("Failed to init conversation", err);
      }
    };
    initConversation();
  }, []);

  // Fetch messages when a new conversation is selected
  useEffect(() => {
    if (!conversationId) return;
    const fetchMessages = async () => {
      try {
        const res = await fetch(`/api/conversations/${conversationId}/messages`);
        if (res.ok) {
          const msgs = await res.json();
          setMessages(msgs.map((m: any) => ({
             id: m.id,
             role: m.role,
             content: m.content,
             agent: m.agent,
          })));
        }
      } catch (err) {}
    };
    fetchMessages();
  }, [conversationId]);

  const handleTextChange = useCallback(
    (event: React.ChangeEvent<HTMLTextAreaElement>) => setText(event.target.value),
    []
  );

  const handleStop = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setStatus("ready");
  }, []);

  const handleSubmit = useCallback(
    async (inputMessage: PromptInputMessage) => {
      if (!inputMessage.text.trim() || !conversationId) return;

      const userText = inputMessage.text;
      setText("");
      setStatus("submitted");

      // Setup abort controller
      abortControllerRef.current = new AbortController();

      // Add user message optimistically
      setMessages((prev) => [
        ...prev,
        { id: Date.now().toString(), role: "user", content: userText },
      ]);

      try {
        const res = await fetch(`${BACKEND}/api/conversations/${conversationId}/messages`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: userText, model: selectedModel }),
          signal: abortControllerRef.current.signal,
        });

        if (!res.body) throw new Error("No response body");

        setStatus("streaming");

        // Add an empty assistant message to stream into
        const assistantMsgId = (Date.now() + 1).toString();
        setStreamingMsgId(assistantMsgId);
        setMessages((prev) => [
          ...prev,
          { id: assistantMsgId, role: "assistant", content: "" },
        ]);

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let currentEvent = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          // Keep the last incomplete line in the buffer
          buffer = lines.pop() || "";

          for (const line of lines) {
            if (line.startsWith("event: ")) {
              currentEvent = line.slice(7).trim();
            } else if (line.startsWith("data: ")) {
              try {
                const data = JSON.parse(line.slice(6));

                if (data.text) {
                  if (currentEvent === "thinking") {
                    setMessages((prev) =>
                      prev.map((msg) => {
                        if (msg.id !== assistantMsgId) return msg;
                        const reasoning = msg.reasoning ?? [];
                        const isTransition = phaseRef.current === "content";
                        if (reasoning.length === 0 || isTransition) {
                          // Start a new reasoning block
                          return { ...msg, reasoning: [...reasoning, data.text] };
                        } else {
                          // Append to the current reasoning block
                          const updated = [...reasoning];
                          updated[updated.length - 1] += data.text;
                          return { ...msg, reasoning: updated };
                        }
                      })
                    );
                    phaseRef.current = "thinking";
                  } else {
                    setMessages((prev) =>
                      prev.map((msg) =>
                        msg.id === assistantMsgId
                          ? { ...msg, content: msg.content + data.text }
                          : msg
                      )
                    );
                    phaseRef.current = "content";
                  }
                } else if (data.tool !== undefined) {
                  const target = data.delegationTarget;
                  if (target) {
                    // Only show completed/error tool calls as messages
                    if (data.status !== "running") {
                      const toolMsgId = `tool-${Date.now()}`;
                      setMessages((prev) => [
                        ...prev,
                        {
                          id: toolMsgId,
                          role: "tool",
                          content: `Delegating to ${target}...\n\nInput: ${data.input || ''}\n\nOutput: ${data.output || ''}`,
                          agent: target
                        },
                      ]);
                    }
                  }
                }
              } catch {
                // Ignore parse errors on incomplete chunks
              }
            }
          }
        }
      } catch (err: any) {
        if (err.name === 'AbortError') {
          console.log('Stream aborted by user');
        } else {
          console.error("Failed to send message", err);
        }
      } finally {
        setStatus("ready");
        setStreamingMsgId(null);
      }
    },
    [conversationId, selectedModel]
  );

  const handleNewSession = async () => {
    try {
      const res = await fetch("/api/agents/reset", {
        method: "POST",
      });
      if (res.ok) {
        setMessages([]);
        const initRes = await fetch("/api/conversations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ agent: "orchestrator" }),
        });
        const data = await initRes.json();
        setConversationId(data.id);
      }
    } catch (err) {
      console.error("Failed to reset session", err);
    }
  };

  return (
    <SidebarProvider>
      <AppSidebar
        currentSessionId={conversationId}
        onSelectSession={(id) => setConversationId(id)}
      />
      <div className="flex h-screen w-full flex-col bg-background overflow-hidden relative">
        <header className="flex h-14 items-center justify-between border-b px-6 shrink-0 bg-background/80 backdrop-blur-md">
          <div className="flex items-center gap-4">
            <SidebarTrigger className="hover:bg-accent rounded-md p-2 transition-colors" />
            <h1 className="font-semibold text-lg tracking-tight">AI Cluster - Session: {conversationId || "Initializing..."}</h1>
          </div>
          <button
            onClick={handleNewSession}
            className="text-sm px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors shadow-sm"
          >
            New Session
          </button>
        </header>

      <Conversation className="flex-1 overflow-hidden">
        <ConversationContent className="p-6 gap-6 max-w-4xl mx-auto w-full">
          {messages.map((message) => (
            <Message key={message.id} from={message.role === "user" ? "user" : "assistant"}>
              {message.role === "tool" ? (
                <MessageContent className="bg-muted border border-border p-4 rounded-xl w-full">
                  <div className="flex items-center justify-between font-medium mb-2 opacity-80 uppercase tracking-wider text-xs">
                    <span>{message.agent}</span>
                    <button
                      onClick={async () => {
                        try {
                          await fetch(`/api/agents/${message.agent}/cancel`, { method: "POST" });
                        } catch (err) {
                          console.error("Failed to cancel", err);
                        }
                      }}
                      className="text-red-500 hover:text-red-600 transition-colors cursor-pointer flex items-center gap-1 bg-red-500/10 px-2 py-1 rounded"
                    >
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect></svg>
                      Stop
                    </button>
                  </div>
                  <MessageResponse>{message.content}</MessageResponse>
                </MessageContent>
              ) : (
                <MessageContent
                  className={cn(
                    "max-w-3xl",
                    message.role === "user"
                      ? "rounded-2xl bg-primary text-primary-foreground px-5 py-3"
                      : "bg-transparent p-0 text-foreground"
                  )}
                >
                  {message.reasoning?.map((reason, idx) => (
                    <Reasoning key={idx} className="mb-3" isStreaming={message.id === streamingMsgId && idx === message.reasoning!.length - 1}>
                      <ReasoningTrigger />
                      <ReasoningContent>{reason}</ReasoningContent>
                    </Reasoning>
                  ))}
                  {message.content && <MessageResponse>{message.content}</MessageResponse>}
                </MessageContent>
              )}
            </Message>
          ))}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="shrink-0 p-4 max-w-4xl mx-auto w-full">
        <PromptInput className="rounded-2xl border shadow-sm" onSubmit={handleSubmit}>
          <PromptInputTextarea
            className="min-h-[60px] px-4 py-3"
            onChange={handleTextChange}
            placeholder="Talk to the Orchestrator..."
            value={text}
          />
          <PromptInputFooter className="justify-between p-3 pt-0">
            <PromptInputSelect value={selectedModel} onValueChange={(v: any) => setSelectedModel(v as string)}>
              <PromptInputSelectTrigger className="w-40 text-xs">
                <PromptInputSelectValue placeholder="Select model" />
              </PromptInputSelectTrigger>
              <PromptInputSelectContent>
                {models.map((m) => (
                  <PromptInputSelectItem key={m.id} value={m.id} className="text-xs">
                    {m.name}
                  </PromptInputSelectItem>
                ))}
              </PromptInputSelectContent>
            </PromptInputSelect>
            <PromptInputSubmit
              disabled={status !== "ready" || !text.trim()}
              status={status === "streaming" ? "streaming" : undefined}
              onStop={handleStop}
            />
          </PromptInputFooter>
        </PromptInput>
      </div>
      </div>
    </SidebarProvider>
  );
}
