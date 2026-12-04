"use client";

import { useMemo, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { ChatPanel } from "@/components/chat/chat-panel";
import { ItineraryPanel } from "@/components/itinerary/itinerary-panel";
import { extractLatestItinerary } from "@/lib/ai/itinerary-state";
import type { TripPlannerUIMessage } from "@/lib/ai/types";

export function TripPlannerWorkspace() {
  const [selectedDay, setSelectedDay] = useState(1);

  const {
    messages,
    sendMessage,
    regenerate,
    status,
    stop,
    error,
    clearError,
  } = useChat<TripPlannerUIMessage>({
    throttle: 50,
  });

  // 从多轮对话流中纯函数派生最新行程与生成状态，不冗余维护第二份 itinerary state
  const itineraryState = useMemo(
    () => extractLatestItinerary(messages),
    [messages]
  );

  return (
    <main className="flex flex-1 flex-col lg:min-h-0 lg:flex-row">
      {/* 左侧：对话区 */}
      <section
        aria-label="对话区"
        className="flex min-h-[420px] flex-col border-b border-border/80 lg:min-h-0 lg:w-[420px] lg:shrink-0 lg:border-r lg:border-b-0 xl:w-[460px]"
      >
        <ChatPanel
          messages={messages}
          status={status}
          error={error}
          onSendMessage={(text) => {
            void sendMessage({ text });
          }}
          onRegenerate={() => {
            void regenerate();
          }}
          onStop={() => {
            void stop();
          }}
          onClearError={clearError}
        />
      </section>

      {/* 右侧：行程区（上地图 + 下按天时间轴卡片） */}
      <section
        aria-label="行程区"
        className="flex flex-1 flex-col lg:min-h-0 lg:min-w-0"
      >
        <ItineraryPanel
          itineraryState={itineraryState}
          selectedDay={selectedDay}
          onSelectDay={setSelectedDay}
        />
      </section>
    </main>
  );
}
