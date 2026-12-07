"use client";

import { memo } from "react";
import { Sparkles, User } from "lucide-react";
import { MarkdownContent } from "@/components/chat/markdown-content";
import { ToolItineraryStatus } from "@/components/chat/tool-itinerary-status";
import { ToolPoiStatus } from "@/components/chat/tool-poi-status";
import { ToolWeatherStatus } from "@/components/chat/tool-weather-status";
import type { TripPlannerUIMessage } from "@/lib/ai/types";
import { cn } from "@/lib/utils";

interface ChatMessageProps {
  message: TripPlannerUIMessage;
  onViewItinerary?: () => void;
}

export const ChatMessage = memo(function ChatMessage({
  message,
  onViewItinerary,
}: ChatMessageProps) {
  const isUser = message.role === "user";

  if (isUser) {
    const userText = message.parts
      .filter((part) => part.type === "text")
      .map((part) => part.text)
      .join("");

    if (!userText) {
      return null;
    }

    return (
      <div className="flex flex-row-reverse items-start gap-2.5">
        <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
          <User className="size-3.5" />
        </div>
        <div className="max-w-[88%] rounded-2xl rounded-tr-sm bg-primary px-3.5 py-2.5 text-sm text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.06)] sm:max-w-[85%]">
          <p className="whitespace-pre-wrap leading-relaxed break-words">
            {userText}
          </p>
        </div>
      </div>
    );
  }

  // 如果同一条回复中模型已通过自动重试成功生成了行程，隐藏之前那次中间失败卡片，避免干扰用户
  const hasSucceededItinerary = message.parts.some(
    (part) =>
      part.type === "tool-createItinerary" &&
      part.state === "output-available" &&
      part.output?.ok === true
  );

  const hasVisiblePart = message.parts.some(
    (part) =>
      (part.type === "text" && part.text.trim().length > 0) ||
      part.type === "tool-getWeather" ||
      part.type === "tool-searchPOI" ||
      (part.type === "tool-createItinerary" &&
        !(hasSucceededItinerary && part.state === "output-error"))
  );

  if (!hasVisiblePart) {
    return null;
  }

  return (
    <div className="flex flex-row items-start gap-2.5">
      <div className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border/80 bg-card text-primary shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
        <Sparkles className="size-3.5" />
      </div>

      <div
        className={cn(
          "min-w-0 max-w-[92%] flex-1 space-y-2.5 rounded-2xl rounded-tl-sm border border-border/80 bg-card px-3 py-2.5 text-sm text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:max-w-[88%] sm:px-4 sm:py-3"
        )}
      >
        {/* 按 message.parts 原始时间线顺序渲染：工具卡片与 Markdown 文本自然衔接 */}
        {message.parts.map((part, index) => {
          switch (part.type) {
            case "tool-getWeather":
              return <ToolWeatherStatus key={part.toolCallId} part={part} />;
            case "tool-searchPOI":
              return <ToolPoiStatus key={part.toolCallId} part={part} />;
            case "tool-createItinerary":
              if (hasSucceededItinerary && part.state === "output-error") {
                return null;
              }
              return (
                <ToolItineraryStatus
                  key={part.toolCallId}
                  part={part}
                  onViewItinerary={onViewItinerary}
                />
              );
            case "text":
              if (!part.text.trim()) return null;
              return (
                <MarkdownContent key={`text-${index}`} content={part.text} />
              );
            default:
              return null;
          }
        })}
      </div>
    </div>
  );
});
