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

# Message

A comprehensive suite of components for displaying chat messages, including message rendering, branching, actions, and markdown responses.

The `Message` component suite provides a complete set of tools for building chat interfaces. It includes components for displaying messages from users and AI assistants, managing multiple response branches, adding action buttons, and rendering markdown content.

Preview

Code

![palace-of-fine-arts.jpg](https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=400&fit=crop)

How do React hooks work and when should I use them?

# React Hooks Guide

React hooks are functions that let you "hook into" React state and lifecycle features from function components. Here's what you need to know:

## Core Hooks

### useState

Adds state to functional components:

jsx

```jsx
const [count, setCount] = useState(0);
return (  <button onClick={() => setCount(count + 1)}>    Count: {count}  </button>);
```

### useEffect

Handles side effects (data fetching, subscriptions, DOM updates):

jsx

```jsx
useEffect(() => {  document.title = `You clicked ${count} times`;
  // Cleanup function (optional)  return () => {    document.title = 'React App';  };}, [count]); // Dependency array
```

## When to Use Hooks

- ✅ Function components \- Hooks only work in function components
- ✅ Replacing class components \- Modern React favors hooks over classes
- ✅ Sharing stateful logic \- Create custom hooks to reuse logic
- ❌ Class components \- Use lifecycle methods instead

## Rules of Hooks

1. Only call hooks at the top level (not inside loops, conditions, or nested functions)
2. Only call hooks from React functions (components or custom hooks)

Would you like to explore more advanced hooks like `useCallback` or `useMemo`?

React hooks are special functions that let you use React features in function components. The most common ones are:

- useState \- for managing component state
- useEffect \- for side effects like data fetching
- useContext \- for consuming context values
- useRef \- for accessing DOM elements

Here's a simple example:

jsx

```jsx
function Counter() {  const [count, setCount] = useState(0);
  return (    <button onClick={() => setCount(count + 1)}>      Clicked {count} times    </button>  );}
```

Which specific hook would you like to learn more about?

Absolutely! React hooks are a powerful feature introduced in React 16.8. They solve several problems:

## Key Benefits

1. Simpler code \- No need for class components
2. Reusable logic \- Extract stateful logic into custom hooks
3. Better organization \- Group related code together

## Most Popular Hooks

| Hook | Purpose |
| --- | --- |
| useState | Add state to components |
| useEffect | Handle side effects |
| useContext | Access context values |
| useReducer | Complex state logic |
| useCallback | Memoize functions |
| useMemo | Memoize values |

The beauty of hooks is that they let you reuse stateful logic without changing your component hierarchy. Want to dive into a specific hook?

1 of 3

RetryLikeDislikeCopy

**Important:** After adding the component, you'll need to add the following to your `globals.css` file:

```
@source "../node_modules/streamdown/dist/*.js";
```

This is **required** for the MessageResponse component to work properly. Without this import, the Streamdown styles will not be applied to your project. See [Streamdown's documentation](https://streamdown.ai/) for more details.

## [Installation](https://elements.ai-sdk.dev/components/message\#installation)

AI Elements

shadcn CLI

Manual

```
npx ai-elements@latest add message
```

## [Features](https://elements.ai-sdk.dev/components/message\#features)

- Displays messages from both user and AI assistant with distinct styling and automatic alignment
- Minimalist flat design with user messages in secondary background and assistant messages full-width
- **Response branching** with navigation controls to switch between multiple AI response versions
- **Markdown rendering** with GFM support (tables, task lists, strikethrough), math equations, and smart streaming
- **Action buttons** for common operations (retry, like, dislike, copy, share) with tooltips and state management
- **File attachments** display with support for images and generic files with preview and remove functionality
- Code blocks with syntax highlighting and copy-to-clipboard functionality
- Keyboard accessible with proper ARIA labels
- Responsive design that adapts to different screen sizes
- Seamless light/dark theme integration

Branching is an advanced use case you can implement to suit your needs. While
the AI SDK does not provide built-in branching support, you have full
flexibility to design and manage multiple response paths.

## [Usage with AI SDK](https://elements.ai-sdk.dev/components/message\#usage-with-ai-sdk)

Build a simple chat UI where the user can copy or regenerate the most recent message.

Add the following component to your frontend:

app/page.tsx

```
"use client";

import { useState } from "react";
import {
  MessageActions,
  MessageAction,
} from "@/components/ai-elements/message";
import { Message, MessageContent } from "@/components/ai-elements/message";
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
import { MessageResponse } from "@/components/ai-elements/message";
import { RefreshCcwIcon, CopyIcon } from "lucide-react";
import { useChat } from "@ai-sdk/react";
import { Fragment } from "react";

const ActionsDemo = () => {
  const [input, setInput] = useState("");
  const { messages, sendMessage, status, regenerate } = useChat();

  const handleSubmit = (message: PromptInputMessage) => {
    if (message.text.trim()) {
      sendMessage({ text: message.text });
      setInput("");
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 relative size-full rounded-lg border h-[600px]">
      <div className="flex flex-col h-full">
        <Conversation>
          <ConversationContent>
            {messages.map((message, messageIndex) => (
              <Fragment key={message.id}>
                {message.parts.map((part, i) => {
                  switch (part.type) {
                    case "text":
                      const isLastMessage =
                        messageIndex === messages.length - 1;

                      return (
                        <Fragment key={`${message.id}-${i}`}>
                          <Message from={message.role}>
                            <MessageContent>
                              <MessageResponse>{part.text}</MessageResponse>
                            </MessageContent>
                          </Message>
                          {message.role === "assistant" && isLastMessage && (
                            <MessageActions>
                              <MessageAction
                                onClick={() => regenerate()}
                                label="Retry"
                              >
                                <RefreshCcwIcon className="size-3" />
                              </MessageAction>
                              <MessageAction
                                onClick={() =>
                                  navigator.clipboard.writeText(part.text)
                                }
                                label="Copy"
                              >
                                <CopyIcon className="size-3" />
                              </MessageAction>
                            </MessageActions>
                          )}
                        </Fragment>
                      );
                    default:
                      return null;
                  }
                })}
              </Fragment>
            ))}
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
            status={status === "streaming" ? "streaming" : "ready"}
            disabled={!input.trim()}
            className="absolute bottom-1 right-1"
          />
        </PromptInput>
      </div>
    </div>
  );
};

export default ActionsDemo;
```

## [Props](https://elements.ai-sdk.dev/components/message\#props)

### [`<Message />`](https://elements.ai-sdk.dev/components/message\#message-)

Prop

Type

`from?`UIMessage\["role"\]

`...props?`React.HTMLAttributes<HTMLDivElement>

### [`<MessageContent />`](https://elements.ai-sdk.dev/components/message\#messagecontent-)

Prop

Type

`...props?`React.HTMLAttributes<HTMLDivElement>

### [`<MessageResponse />`](https://elements.ai-sdk.dev/components/message\#messageresponse-)

Prop

Type

`children?`string

`parseIncompleteMarkdown?`boolean

`className?`string

`components?`object

`allowedImagePrefixes?`string\[\]

`allowedLinkPrefixes?`string\[\]

`defaultOrigin?`string

`rehypePlugins?`array

`remarkPlugins?`array

`...props?`React.HTMLAttributes<HTMLDivElement>

### [`<MessageActions />`](https://elements.ai-sdk.dev/components/message\#messageactions-)

Prop

Type

`...props?`React.HTMLAttributes<HTMLDivElement>

### [`<MessageAction />`](https://elements.ai-sdk.dev/components/message\#messageaction-)

Prop

Type

`tooltip?`string

`label?`string

`...props?`React.ComponentProps<typeof Button>

### [`<MessageBranch />`](https://elements.ai-sdk.dev/components/message\#messagebranch-)

Prop

Type

`defaultBranch?`number

`onBranchChange?`(branchIndex: number) => void

`...props?`React.HTMLAttributes<HTMLDivElement>

### [`<MessageBranchContent />`](https://elements.ai-sdk.dev/components/message\#messagebranchcontent-)

Prop

Type

`...props?`React.HTMLAttributes<HTMLDivElement>

### [`<MessageBranchSelector />`](https://elements.ai-sdk.dev/components/message\#messagebranchselector-)

Prop

Type

`...props?`React.ComponentProps<typeof ButtonGroup>

### [`<MessageBranchPrevious />`](https://elements.ai-sdk.dev/components/message\#messagebranchprevious-)

Prop

Type

`...props?`React.ComponentProps<typeof Button>

### [`<MessageBranchNext />`](https://elements.ai-sdk.dev/components/message\#messagebranchnext-)

Prop

Type

`...props?`React.ComponentProps<typeof Button>

### [`<MessageBranchPage />`](https://elements.ai-sdk.dev/components/message\#messagebranchpage-)

Prop

Type

`...props?`React.HTMLAttributes<HTMLSpanElement>

### [`<MessageToolbar />`](https://elements.ai-sdk.dev/components/message\#messagetoolbar-)

A container for placing actions and branch selectors below a message. Lays out children in a horizontal row with space-between alignment.

Prop

Type

`...props?`React.ComponentProps<"div">

```

```

[Inline Citation\\
\\
A hoverable citation component that displays source information and quotes inline with text, perfect for AI-generated content with references.](https://elements.ai-sdk.dev/components/inline-citation) [Model Selector\\
\\
A searchable command palette for selecting AI models in your chat interface.](https://elements.ai-sdk.dev/components/model-selector)

### On this page

[Installation](https://elements.ai-sdk.dev/components/message#installation) [Features](https://elements.ai-sdk.dev/components/message#features) [Usage with AI SDK](https://elements.ai-sdk.dev/components/message#usage-with-ai-sdk) [Props](https://elements.ai-sdk.dev/components/message#props) [`<Message />`](https://elements.ai-sdk.dev/components/message#message-) [`<MessageContent />`](https://elements.ai-sdk.dev/components/message#messagecontent-) [`<MessageResponse />`](https://elements.ai-sdk.dev/components/message#messageresponse-) [`<MessageActions />`](https://elements.ai-sdk.dev/components/message#messageactions-) [`<MessageAction />`](https://elements.ai-sdk.dev/components/message#messageaction-) [`<MessageBranch />`](https://elements.ai-sdk.dev/components/message#messagebranch-) [`<MessageBranchContent />`](https://elements.ai-sdk.dev/components/message#messagebranchcontent-) [`<MessageBranchSelector />`](https://elements.ai-sdk.dev/components/message#messagebranchselector-) [`<MessageBranchPrevious />`](https://elements.ai-sdk.dev/components/message#messagebranchprevious-) [`<MessageBranchNext />`](https://elements.ai-sdk.dev/components/message#messagebranchnext-) [`<MessageBranchPage />`](https://elements.ai-sdk.dev/components/message#messagebranchpage-) [`<MessageToolbar />`](https://elements.ai-sdk.dev/components/message#messagetoolbar-)

[GitHubEdit this page on GitHub](https://github.com/vercel/ai-elements/edit/main/apps/docs/content/components/(chatbot)/message.mdx) Scroll to topGive feedbackCopy pageAsk AI about this pageOpen in chat

## Chat

What is AI Elements?What can I build with AI Elements?How do I install AI Elements?How do I use AI Elements?

Tip: You can open and close chat with `⌘I`

0 / 1000