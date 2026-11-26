import { DayCardPlaceholder } from "@/components/itinerary/day-card-placeholder";
import { MapPlaceholder } from "@/components/itinerary/map-placeholder";

export function ItineraryPanel() {
  return (
    <div className="flex h-full flex-col bg-muted/20">
      {/* 上半部分：地图占位 */}
      <div className="h-[260px] shrink-0 p-4 pb-2 lg:h-[42%] lg:min-h-[220px]">
        <MapPlaceholder />
      </div>

      {/* 下半部分：行程卡片占位（独立滚动） */}
      <div className="flex-1 overflow-y-auto p-4 pt-2 lg:min-h-0">
        <DayCardPlaceholder />
      </div>
    </div>
  );
}
