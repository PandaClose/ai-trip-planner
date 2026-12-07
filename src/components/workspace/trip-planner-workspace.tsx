"use client";

import { useEffect, useMemo, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { CalendarDays, MessageSquare } from "lucide-react";
import { ChatPanel, type AccessStatus } from "@/components/chat/chat-panel";
import { ItineraryPanel } from "@/components/itinerary/itinerary-panel";
import { extractLatestItinerary } from "@/lib/ai/itinerary-state";
import type { TripPlannerUIMessage } from "@/lib/ai/types";
import { cn } from "@/lib/utils";

type MobileTab = "chat" | "itinerary";

export function TripPlannerWorkspace() {
  const [selectedDay, setSelectedDay] = useState(1);
  const [mobileTab, setMobileTab] = useState<MobileTab>("chat");
  const [seenGeneratedAt, setSeenGeneratedAt] = useState<string | null>(null);
  const [accessStatus, setAccessStatus] = useState<AccessStatus>("checking");

  useEffect(() => {
    let cancelled = false;
    async function checkAccess() {
      try {
        const res = await fetch("/api/auth/status", { cache: "no-store" });
        if (!res.ok) {
          if (!cancelled) setAccessStatus("unlocked");
          return;
        }
        const data = (await res.json()) as {
          enabled?: boolean;
          unlocked?: boolean;
        };
        if (!cancelled) {
          setAccessStatus(
            data.enabled && !data.unlocked ? "locked" : "unlocked"
          );
        }
      } catch {
        if (!cancelled) setAccessStatus("unlocked");
      }
    }
    void checkAccess();
    return () => {
      cancelled = true;
    };
  }, []);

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

  const latestGeneratedAt = itineraryState.latestResult?.generatedAt ?? null;
  const totalDays = itineraryState.latestResult?.summary.totalDays ?? null;
  // 移动端停留在对话 Tab 时，若生成了新行程则在「我的行程」Tab 上显示未读提示点
  const hasUnreadItinerary =
    mobileTab === "chat" &&
    Boolean(latestGeneratedAt) &&
    latestGeneratedAt !== seenGeneratedAt;

  const openMobileItinerary = () => {
    setMobileTab("itinerary");
    if (latestGeneratedAt) {
      setSeenGeneratedAt(latestGeneratedAt);
    }
  };

  const handleSelectSampleFromItinerary = (prompt: string) => {
    setMobileTab("chat");
    if (accessStatus !== "unlocked") return;
    if (status === "submitted" || status === "streaming") return;
    if (error) clearError();
    void sendMessage({ text: prompt });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* 移动端专属分段切换栏（< lg 显示，桌面端隐藏） */}
      <nav
        aria-label="移动端视图切换"
        className="shrink-0 border-b border-border/80 bg-card/90 px-3 py-2 backdrop-blur-md lg:hidden"
      >
        <div
          role="tablist"
          className="grid grid-cols-2 gap-1 rounded-xl bg-muted/75 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === "chat"}
            onClick={() => setMobileTab("chat")}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition-all",
              mobileTab === "chat"
                ? "bg-card text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <MessageSquare className="size-3.5" />
            <span>行程对话</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === "itinerary"}
            onClick={openMobileItinerary}
            className={cn(
              "relative inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition-all",
              mobileTab === "itinerary"
                ? "bg-card text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <CalendarDays className="size-3.5" />
            <span>
              我的行程{totalDays ? ` · ${totalDays}天` : ""}
            </span>
            {itineraryState.isGenerating ? (
              <span
                aria-label="正在生成行程"
                className="size-2 animate-pulse rounded-full bg-primary"
              />
            ) : (
              hasUnreadItinerary && (
                <span
                  aria-label="有新行程更新"
                  className="size-2 rounded-full bg-primary"
                />
              )
            )}
          </button>
        </div>
      </nav>

      {/* 主体区域：移动端按 Tab 独占全屏滚动，桌面端左右双栏同屏 */}
      <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* 左侧：对话区（保留挂载，切换 Tab 不丢失输入草稿与滚动位置） */}
        <section
          aria-label="对话区"
          className={cn(
            "min-h-0 flex-1 flex-col lg:flex lg:w-[420px] lg:flex-none lg:shrink-0 lg:border-r lg:border-border/80 xl:w-[460px]",
            mobileTab === "chat" ? "flex" : "hidden"
          )}
        >
          <ChatPanel
            messages={messages}
            status={status}
            error={error}
            accessStatus={accessStatus}
            onAccessUnlocked={() => setAccessStatus("unlocked")}
            onViewItinerary={openMobileItinerary}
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
          className={cn(
            "min-h-0 min-w-0 flex-1 flex-col lg:flex",
            mobileTab === "itinerary" ? "flex" : "hidden"
          )}
        >
          <ItineraryPanel
            itineraryState={itineraryState}
            selectedDay={selectedDay}
            onSelectDay={setSelectedDay}
            onSelectPrompt={handleSelectSampleFromItinerary}
          />
        </section>
      </main>
    </div>
  );
}
