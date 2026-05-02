Overview

[Introduction](https://elements.ai-sdk.dev/docs) [Benefits](https://elements.ai-sdk.dev/docs/benefits) [Community](https://elements.ai-sdk.dev/docs/community) [The Vercel AI Frontend Stack](https://elements.ai-sdk.dev/docs/vercel-ai-frontend)

Usage

[Setup](https://elements.ai-sdk.dev/docs/setup) [Usage](https://elements.ai-sdk.dev/docs/usage) [Skill](https://elements.ai-sdk.dev/docs/skill) [Troubleshooting](https://elements.ai-sdk.dev/docs/troubleshooting)

Contributing

[How to Contribute](https://elements.ai-sdk.dev/docs/how-to-contribute) [New Components](https://elements.ai-sdk.dev/docs/new-components) [Philosophy](https://elements.ai-sdk.dev/docs/philosophy)

# Usage

Learn how to use AI Elements components in your application.

Once an AI Elements component is installed, you can import it and use it in your application like any other React component. The components are added as part of your codebase (not hidden in a library), so the usage feels very natural.

## [Example](https://elements.ai-sdk.dev/docs/usage\#example)

After installing AI Elements components, you can use them in your application like any other React component. For example:

conversation.tsx

```
"use client";

import {
  Message,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message";
import { useChat } from "@ai-sdk/react";

const Example = () => {
  const { messages } = useChat();

  return (
    <>
      {messages.map(({ role, parts }, index) => (
        <Message from={role} key={index}>
          <MessageContent>
            {parts.map((part, i) => {
              switch (part.type) {
                case "text":
                  return (
                    <MessageResponse key={`${role}-${i}`}>
                      {part.text}
                    </MessageResponse>
                  );
              }
            })}
          </MessageContent>
        </Message>
      ))}
    </>
  );
};

export default Example;
```

In the example above, we import the `Message` component from our AI Elements directory and include it in our JSX. Then, we compose the component with the `MessageContent` and `MessageResponse` subcomponents. You can style or configure the component just as you would if you wrote it yourself – since the code lives in your project, you can even open the component file to see how it works or make custom modifications.

## [Extensibility](https://elements.ai-sdk.dev/docs/usage\#extensibility)

All AI Elements components take as many primitive attributes as possible. For example, the `Message` component extends `HTMLAttributes<HTMLDivElement>`, so you can pass any props that a `div` supports. This makes it easy to extend the component with your own styles or functionality.

## [Customization](https://elements.ai-sdk.dev/docs/usage\#customization)

If you re-install AI Elements by rerunning `npx ai-elements@latest`, the CLI
will ask before overwriting the file so you can save any custom changes you
made.

After installation, no additional setup is needed. The component’s styles (Tailwind CSS classes) and scripts are already integrated. You can start interacting with the component in your app immediately.

For example, if you'd like to remove the rounding on `Message`, you can go to `components/ai-elements/message.tsx` and remove `rounded-lg` as follows:

components/ai-elements/message.tsx

```
export const MessageContent = ({
  children,
  className,
  ...props
}: MessageContentProps) => (
  <div
    className={cn(
      "flex flex-col gap-2 text-sm text-foreground",
      "group-[.is-user]:bg-primary group-[.is-user]:text-primary-foreground group-[.is-user]:px-4 group-[.is-user]:py-3",
      className
    )}
    {...props}
  >
    <div className="is-user:dark">{children}</div>
  </div>
);
```

[Setup\\
\\
Get AI Elements installed and running in your project.](https://elements.ai-sdk.dev/docs/setup) [Skill\\
\\
Enhance your AI coding agent with knowledge about AI Elements.](https://elements.ai-sdk.dev/docs/skill)

### On this page

[Example](https://elements.ai-sdk.dev/docs/usage#example) [Extensibility](https://elements.ai-sdk.dev/docs/usage#extensibility) [Customization](https://elements.ai-sdk.dev/docs/usage#customization)

[GitHubEdit this page on GitHub](https://github.com/vercel/ai-elements/edit/main/apps/docs/content/docs/usage.mdx) Scroll to topGive feedbackCopy pageAsk AI about this pageOpen in chat

## Chat

What is AI Elements?What can I build with AI Elements?How do I install AI Elements?How do I use AI Elements?

Tip: You can open and close chat with `⌘I`

0 / 1000