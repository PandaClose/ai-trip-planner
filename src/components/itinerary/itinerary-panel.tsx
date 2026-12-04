"use client";

import { ItineraryTimeline } from "@/components/itinerary/itinerary-timeline";
import { MapPlaceholder } from "@/components/itinerary/map-placeholder";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import type { ItineraryWorkspaceState } from "@/lib/ai/itinerary-state";

interface ItineraryPanelProps {
  itineraryState: ItineraryWorkspaceState;
  selectedDay: number;
  onSelectDay: (day: number) => void;
}

export function ItineraryPanel({
  itineraryState,
  selectedDay,
  onSelectDay,
}: ItineraryPanelProps) {
  return (
    <div className="flex h-full flex-col bg-background">
      {/* 上半部分：地图占位（下一步接入高德地图） */}
      <div className="h-[240px] shrink-0 p-4 pb-2 lg:h-[38%] lg:min-h-[210px]">
        <MapPlaceholder />
      </div>

      {/* 下半部分：按天切换的时间轴行程卡片（外层包裹局部 ErrorBoundary 实现故障隔离） */}
      <div className="flex-1 overflow-y-auto p-4 pt-2 lg:min-h-0">
        <ErrorBoundary
          title="行程时间轴渲染异常"
          description="部分行程字段可能不完整，左侧对话仍可正常使用。你可以点击重新渲染，或在左侧让助手重新生成行程。"
          resetKey={itineraryState.latestResult?.generatedAt ?? null}
        >
          <ItineraryTimeline
            result={itineraryState.latestResult}
            isGenerating={itineraryState.isGenerating}
            generatingTitle={itineraryState.generatingTitle}
            selectedDay={selectedDay}
            onSelectDay={onSelectDay}
          />
        </ErrorBoundary>
      </div>
    </div>
  );
}
