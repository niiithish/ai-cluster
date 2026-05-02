Chatbot

[Attachments](https://elements.ai-sdk.dev/components/attachments) [Chain of Thought](https://elements.ai-sdk.dev/components/chain-of-thought) [Checkpoint](https://elements.ai-sdk.dev/components/checkpoint) [Confirmation](https://elements.ai-sdk.dev/components/confirmation) [Context](https://elements.ai-sdk.dev/components/context) [Conversation](https://elements.ai-sdk.dev/components/conversation) [Inline Citation](https://elements.ai-sdk.dev/components/inline-citation) [Message](https://elements.ai-sdk.dev/components/message) [Model Selector](https://elements.ai-sdk.dev/components/model-selector) [Plan](https://elements.ai-sdk.dev/components/plan) [Prompt Input](https://elements.ai-sdk.dev/components/prompt-input) [Queue](https://elements.ai-sdk.dev/components/queue) [Reasoning](https://elements.ai-sdk.dev/components/reasoning) [Shimmer](https://elements.ai-sdk.dev/components/shimmer) [Sources](https://elements.ai-sdk.dev/components/sources) [Suggestion](https://elements.ai-sdk.dev/components/suggestion) [Task](https://elements.ai-sdk.dev/components/task) [Tool](https://elements.ai-sdk.dev/components/tool)

Code

[Agent](https://elements.ai-sdk.dev/components/agent) [Artifact](https://elements.ai-sdk.dev/components/artifact) [Code Block](https://elements.ai-sdk.dev/components/code-block) [Commit](https://elements.ai-sdk.dev/components/commit) [Environment Variables](https://elements.ai-sdk.dev/components/environment-variables) [File Tree](https://elements.ai-sdk.dev/components/file-tree) [JSX Preview](https://elements.ai-sdk.dev/components/jsx-preview) [Package Info](https://elements.ai-sdk.dev/components/package-info) [Sandbox](https://elements.ai-sdk.dev/components/sandbox) [Schema Display](https://elements.ai-sdk.dev/components/schema-display) [Snippet](https://elements.ai-sdk.dev/components/snippet) [Stack Trace](https://elements.ai-sdk.dev/components/stack-trace) [Terminal](https://elements.ai-sdk.dev/components/terminal) [Test Results](https://elements.ai-sdk.dev/components/test-results) [Web Preview](https://elements.ai-sdk.dev/components/web-preview)

Voice

[Audio Player](https://elements.ai-sdk.dev/components/audio-player) [Mic Selector](https://elements.ai-sdk.dev/components/mic-selector) [Persona](https://elements.ai-sdk.dev/components/persona) [Speech Input](https://elements.ai-sdk.dev/components/speech-input) [Transcription](https://elements.ai-sdk.dev/components/transcription) [Voice Selector](https://elements.ai-sdk.dev/components/voice-selector)

Workflow

[Canvas](https://elements.ai-sdk.dev/components/canvas) [Connection](https://elements.ai-sdk.dev/components/connection) [Controls](https://elements.ai-sdk.dev/components/controls) [Edge](https://elements.ai-sdk.dev/components/edge) [Node](https://elements.ai-sdk.dev/components/node) [Panel](https://elements.ai-sdk.dev/components/panel) [Toolbar](https://elements.ai-sdk.dev/components/toolbar)

Utilities

[Image](https://elements.ai-sdk.dev/components/image) [Open In Chat](https://elements.ai-sdk.dev/components/open-in-chat)

# Reasoning

A collapsible component that displays AI reasoning content, automatically opening during streaming and closing when finished.

The `Reasoning` component displays AI reasoning content, automatically opening during streaming and closing when finished.

Preview

Code

Thinking...

Let me think about this problem step by step.

First, I need to understand what the user is

## [Installation](https://elements.ai-sdk.dev/components/reasoning\#installation)

AI Elements

shadcn CLI

Manual

```
npx ai-elements@latest add reasoning
```

## [Usage with AI SDK](https://elements.ai-sdk.dev/components/reasoning\#usage-with-ai-sdk)

Build a chatbot with reasoning using Deepseek R1 or other reasoning models.

Some models (like GPT with high reasoning effort) return multiple reasoning parts instead of a single streaming block. The example below consolidates all reasoning parts into a single component to avoid displaying multiple "Thinking..." indicators.

Add the following component to your frontend:

app/page.tsx

```
"use client";

import {
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
} from "@/components/ai-elements/reasoning";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
  PromptInput,
  type PromptInputMessage,
  PromptInputTextarea,
  PromptInputSubmit,
} from "@/components/ai-elements/prompt-input";
import { Spinner } from "@/components/ui/spinner";
import {
  Message,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message";
import { useState } from "react";
import { useChat } from "@ai-sdk/react";
import type { UIMessage } from "ai";

const MessageParts = ({
  message,
  isLastMessage,
  isStreaming,
}: {
  message: UIMessage;
  isLastMessage: boolean;
  isStreaming: boolean;
}) => {
  // Consolidate all reasoning parts into one block
  const reasoningParts = message.parts.filter(
    (part) => part.type === "reasoning"
  );
  const reasoningText = reasoningParts.map((part) => part.text).join("\n\n");
  const hasReasoning = reasoningParts.length > 0;

  // Check if reasoning is still streaming (last part is reasoning on last message)
  const lastPart = message.parts.at(-1);
  const isReasoningStreaming =
    isLastMessage && isStreaming && lastPart?.type === "reasoning";

  return (
    <>
      {hasReasoning && (
        <Reasoning className="w-full" isStreaming={isReasoningStreaming}>
          <ReasoningTrigger />
          <ReasoningContent>{reasoningText}</ReasoningContent>
        </Reasoning>
      )}
      {message.parts.map((part, i) => {
        if (part.type === "text") {
          return (
            <MessageResponse key={`${message.id}-${i}`}>
              {part.text}
            </MessageResponse>
          );
        }
        return null;
      })}
    </>
  );
};

const ReasoningDemo = () => {
  const [input, setInput] = useState("");

  const { messages, sendMessage, status } = useChat();

  const handleSubmit = (message: PromptInputMessage) => {
    sendMessage({ text: message.text });
    setInput("");
  };

  const isStreaming = status === "streaming";

  return (
    <div className="max-w-4xl mx-auto p-6 relative size-full rounded-lg border h-[600px]">
      <div className="flex flex-col h-full">
        <Conversation>
          <ConversationContent>
            {messages.map((message, index) => (
              <Message from={message.role} key={message.id}>
                <MessageContent>
                  <MessageParts
                    message={message}
                    isLastMessage={index === messages.length - 1}
                    isStreaming={isStreaming}
                  />
                </MessageContent>
              </Message>
            ))}
            {status === "submitted" && <Spinner />}
          </ConversationContent>
          <ConversationScrollButton />
        </Conversation>

        <PromptInput
          onSubmit={handleSubmit}
          className="mt-4 w-full max-w-2xl mx-auto relative"
        >
          <PromptInputTextarea
            value={input}
            placeholder="Say something..."
            onChange={(e) => setInput(e.currentTarget.value)}
            className="pr-12"
          />
          <PromptInputSubmit
            status={isStreaming ? "streaming" : "ready"}
            disabled={!input.trim()}
            className="absolute bottom-1 right-1"
          />
        </PromptInput>
      </div>
    </div>
  );
};

export default ReasoningDemo;
```

Add the following route to your backend:

app/api/chat/route.ts

```
import { streamText, UIMessage, convertToModelMessages } from "ai";

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

export async function POST(req: Request) {
  const { model, messages }: { messages: UIMessage[]; model: string } =
    await req.json();

  const result = streamText({
    model: "deepseek/deepseek-r1",
    messages: await convertToModelMessages(messages),
  });

  return result.toUIMessageStreamResponse({
    sendReasoning: true,
  });
}
```

## [Reasoning vs Chain of Thought](https://elements.ai-sdk.dev/components/reasoning\#reasoning-vs-chain-of-thought)

Use the `Reasoning` component when your model outputs thinking content as a single block or continuous stream (Deepseek R1, Claude with extended thinking, etc.).

If your model outputs discrete, labeled steps (search queries, tool calls, distinct thought stages), consider using the [Chain of Thought](https://elements.ai-sdk.dev/components/chain-of-thought) component instead for a more structured visual representation.

## [Features](https://elements.ai-sdk.dev/components/reasoning\#features)

- Automatically opens when streaming content and closes when finished
- Manual toggle control for user interaction
- Smooth animations and transitions powered by Radix UI
- Visual streaming indicator with pulsing animation
- Composable architecture with separate trigger and content components
- Built with accessibility in mind including keyboard navigation
- Responsive design that works across different screen sizes
- Seamlessly integrates with both light and dark themes
- Built on top of shadcn/ui Collapsible primitives
- TypeScript support with proper type definitions

## [Props](https://elements.ai-sdk.dev/components/reasoning\#props)

### [`<Reasoning />`](https://elements.ai-sdk.dev/components/reasoning\#reasoning-)

Prop

Type

`isStreaming?`boolean

`open?`boolean

`defaultOpen?`boolean

`onOpenChange?`(open: boolean) => void

`duration?`number

`...props?`React.ComponentProps<typeof Collapsible>

### [`<ReasoningTrigger />`](https://elements.ai-sdk.dev/components/reasoning\#reasoningtrigger-)

Prop

Type

`getThinkingMessage?`(isStreaming: boolean, duration?: number) => ReactNode

`...props?`React.ComponentProps<typeof CollapsibleTrigger>

### [`<ReasoningContent />`](https://elements.ai-sdk.dev/components/reasoning\#reasoningcontent-)

Prop

Type

`children`string

`...props?`React.ComponentProps<typeof CollapsibleContent>

## [Hooks](https://elements.ai-sdk.dev/components/reasoning\#hooks)

### [`useReasoning`](https://elements.ai-sdk.dev/components/reasoning\#usereasoning)

Access the reasoning context from child components.

```
const { isStreaming, isOpen, setIsOpen, duration } = useReasoning();
```

Returns:

Prop

Type

`isStreaming?`boolean

`isOpen?`boolean

`setIsOpen?`(open: boolean) => void

`duration?`number \| undefined

[Queue\\
\\
A comprehensive queue component system for displaying message lists, todos, and collapsible task sections in AI applications.](https://elements.ai-sdk.dev/components/queue) [Shimmer\\
\\
An animated text shimmer component for creating eye-catching loading states and progressive reveal effects.](https://elements.ai-sdk.dev/components/shimmer)

### On this page

[Installation](https://elements.ai-sdk.dev/components/reasoning#installation) [Usage with AI SDK](https://elements.ai-sdk.dev/components/reasoning#usage-with-ai-sdk) [Reasoning vs Chain of Thought](https://elements.ai-sdk.dev/components/reasoning#reasoning-vs-chain-of-thought) [Features](https://elements.ai-sdk.dev/components/reasoning#features) [Props](https://elements.ai-sdk.dev/components/reasoning#props) [`<Reasoning />`](https://elements.ai-sdk.dev/components/reasoning#reasoning-) [`<ReasoningTrigger />`](https://elements.ai-sdk.dev/components/reasoning#reasoningtrigger-) [`<ReasoningContent />`](https://elements.ai-sdk.dev/components/reasoning#reasoningcontent-) [Hooks](https://elements.ai-sdk.dev/components/reasoning#hooks) [`useReasoning`](https://elements.ai-sdk.dev/components/reasoning#usereasoning)

[GitHubEdit this page on GitHub](https://github.com/vercel/ai-elements/edit/main/apps/docs/content/components/(chatbot)/reasoning.mdx) Scroll to topGive feedbackCopy pageAsk AI about this pageOpen in chat

## Chat

What is AI Elements?What can I build with AI Elements?How do I install AI Elements?How do I use AI Elements?

Tip: You can open and close chat with `⌘I`

0 / 1000