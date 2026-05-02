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

# Shimmer

An animated text shimmer component for creating eye-catching loading states and progressive reveal effects.

The `Shimmer` component provides an animated shimmer effect that sweeps across text, perfect for indicating loading states, progressive reveals, or drawing attention to dynamic content in AI applications.

Preview

Code

This text has a shimmer effect

# Large Heading

Slower shimmer with wider spread

## [Installation](https://elements.ai-sdk.dev/components/shimmer\#installation)

AI Elements

shadcn CLI

Manual

```
npx ai-elements@latest add shimmer
```

## [Features](https://elements.ai-sdk.dev/components/shimmer\#features)

- Smooth animated shimmer effect using CSS gradients and Framer Motion
- Customizable animation duration and spread
- Polymorphic component - render as any HTML element via the `as` prop
- Automatic spread calculation based on text length
- Theme-aware styling using CSS custom properties
- Infinite looping animation with linear easing
- TypeScript support with proper type definitions
- Memoized for optimal performance
- Responsive and accessible design
- Uses `text-transparent` with background-clip for crisp text rendering

## [Examples](https://elements.ai-sdk.dev/components/shimmer\#examples)

### [Different Durations](https://elements.ai-sdk.dev/components/shimmer\#different-durations)

Preview

Code

Fast (1 second)

Loading quickly...

Default (2 seconds)

Loading at normal speed...

Slow (4 seconds)

Loading slowly...

Very Slow (6 seconds)

Loading very slowly...

### [Custom Elements](https://elements.ai-sdk.dev/components/shimmer\#custom-elements)

Preview

Code

As paragraph (default)

This is rendered as a paragraph

As heading

## Large Heading with Shimmer

As span (inline)

Processing your request with AI magic...

As div with custom styling

Custom styled shimmer text

## [Props](https://elements.ai-sdk.dev/components/shimmer\#props)

### [`<Shimmer />`](https://elements.ai-sdk.dev/components/shimmer\#shimmer-)

Prop

Type

`children?`string

`as?`ElementType

`className?`string

`duration?`number

`spread?`number

[Reasoning\\
\\
A collapsible component that displays AI reasoning content, automatically opening during streaming and closing when finished.](https://elements.ai-sdk.dev/components/reasoning) [Sources\\
\\
A component that allows a user to view the sources or citations used to generate a response.](https://elements.ai-sdk.dev/components/sources)

### On this page

[Installation](https://elements.ai-sdk.dev/components/shimmer#installation) [Features](https://elements.ai-sdk.dev/components/shimmer#features) [Examples](https://elements.ai-sdk.dev/components/shimmer#examples) [Different Durations](https://elements.ai-sdk.dev/components/shimmer#different-durations) [Custom Elements](https://elements.ai-sdk.dev/components/shimmer#custom-elements) [Props](https://elements.ai-sdk.dev/components/shimmer#props) [`<Shimmer />`](https://elements.ai-sdk.dev/components/shimmer#shimmer-)

[GitHubEdit this page on GitHub](https://github.com/vercel/ai-elements/edit/main/apps/docs/content/components/(chatbot)/shimmer.mdx) Scroll to topGive feedbackCopy pageAsk AI about this pageOpen in chat

## Chat

What is AI Elements?What can I build with AI Elements?How do I install AI Elements?How do I use AI Elements?

Tip: You can open and close chat with `⌘I`

0 / 1000