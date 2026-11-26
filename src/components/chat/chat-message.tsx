"use client";

import { memo } from "react";
import type { UIMessage } from "ai";
import { Sparkles, User } from "lucide-react";
import { MarkdownContent } from "@/components/chat/markdown-content";
import { cn } from "@/lib/utils";

interface ChatMessageProps {
  message: UIMessage;
}

export const ChatMessage = memo(function ChatMessage({
  message,
}: ChatMessageProps) {
  const isUser = message.role === "user";

  const textContent = message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("");

  if (!textContent) {
    return null;
  }

  return (
    <div
      className={cn(
        "flex items-start gap-2.5",
        isUser ? "flex-row-reverse" : "flex-row"
      )}
    >
      <div
        className={cn(
          "flex size-7 shrink-0 items-center justify-center rounded-full border",
          isUser
            ? "border-primary bg-primary text-primary-foreground"
            : "border-border bg-muted text-foreground"
        )}
      >
        {isUser ? (
          <User className="size-3.5" />
        ) : (
          <Sparkles className="size-3.5" />
        )}
      </div>

      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm",
          isUser
            ? "bg-primary text-primary-foreground"
            : "border bg-muted/40 text-foreground"
        )}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap leading-relaxed break-words">
            {textContent}
          </p>
        ) : (
          <MarkdownContent content={textContent} />
        )}
      </div>
    </div>
  );
});
