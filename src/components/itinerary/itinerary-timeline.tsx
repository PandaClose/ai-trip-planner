"use client";

import {
  CalendarDays,
  Clock,
  CloudSun,
  Lightbulb,
  Loader2,
  MapPin,
  Wallet,
} from "lucide-react";
import { DayCardPlaceholder } from "@/components/itinerary/day-card-placeholder";
import type { CreateItineraryResult } from "@/lib/ai/tools/itinerary";
import { ITINERARY_ITEM_META } from "@/lib/itinerary/item-meta";
import type { ItineraryDay, ItineraryItem } from "@/lib/schemas/itinerary";
import { cn } from "@/lib/utils";

interface ItineraryTimelineProps {
  result: CreateItineraryResult | null;
  isGenerating: boolean;
  generatingTitle: string | null;
  selectedDay: number;
  onSelectDay: (day: number) => void;
  onSelectPrompt?: (prompt: string) => void;
}

function formatShortDate(date?: string | null): string | null {
  if (!date) return null;
  const parts = date.split("-");
  if (parts.length !== 3) return date;
  return `${parts[1]}/${parts[2]}`;
}

function formatCost(cost: unknown): string {
  if (typeof cost !== "number" || !Number.isFinite(cost) || cost <= 0) {
    return "免费";
  }
  return `¥${Number.isInteger(cost) ? cost : cost.toFixed(1)}`;
}

function getSafeNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value
    : fallback;
}

function getDayEstimatedCost(day: ItineraryDay): number {
  const items = Array.isArray(day.items) ? day.items : [];
  const sum = items.reduce((acc, item) => acc + getSafeNumber(item?.cost), 0);
  return Math.round(sum * 100) / 100;
}

function hasValidCoordinates(item: ItineraryItem): boolean {
  const coords = item.coordinates;
  return (
    Boolean(coords) &&
    typeof coords?.lng === "number" &&
    typeof coords?.lat === "number" &&
    Number.isFinite(coords.lng) &&
    Number.isFinite(coords.lat)
  );
}

function TimelineItemCard({
  item,
  isLast,
}: {
  item: ItineraryItem;
  isLast: boolean;
}) {
  // 查表兜底：防止未知或缺失 type 导致 meta.icon 报错白屏
  const meta = ITINERARY_ITEM_META[item.type] ?? ITINERARY_ITEM_META.other;
  const Icon = meta.icon;
  const safeCostValue = getSafeNumber(item.cost);
  const timeSlot = item.timeSlot?.trim() || "时间待定";
  const location = item.location?.trim() || "未命名地点";
  const duration = item.duration?.trim() || "时长待定";
  const tips = item.tips?.trim();

  return (
    <li className="relative flex gap-3.5 pb-4 last:pb-0">
      {/* 左侧时间轴竖线 + 类型图标圆点 */}
      <div className="relative flex shrink-0 flex-col items-center">
        <div
          className={cn(
            "relative z-10 flex size-8 items-center justify-center rounded-full ring-1",
            meta.dotClassName
          )}
          title={meta.label}
        >
          <Icon className="size-4" />
        </div>
        {!isLast && (
          <span
            aria-hidden="true"
            className="mt-1.5 w-px flex-1 bg-border/80"
          />
        )}
      </div>

      {/* 右侧行程详情卡片 */}
      <div className="min-w-0 flex-1 rounded-2xl border border-border/80 bg-card p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-shadow hover:shadow-[0_2px_8px_rgba(0,0,0,0.05)]">
        {/* 顶行：时间段 + 类型徽章 + 费用 */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
              <Clock className="size-3.5" />
              <span>{timeSlot}</span>
            </span>
            <span
              className={cn(
                "inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-medium",
                meta.badgeClassName
              )}
            >
              {meta.label}
            </span>
          </div>

          <span
            className={cn(
              "inline-flex items-center gap-1 text-xs font-medium",
              safeCostValue <= 0 ? "text-emerald-600" : "text-foreground"
            )}
          >
            <Wallet className="size-3 text-muted-foreground" />
            <span>{formatCost(safeCostValue)}</span>
          </span>
        </div>

        {/* 地点标题 */}
        <h4 className="mt-2 text-[15px] font-semibold leading-snug text-foreground break-words">
          {location}
        </h4>

        {/* 停留时长 + 坐标定位状态 */}
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span>建议停留：{duration}</span>
          {hasValidCoordinates(item) && (
            <span className="inline-flex items-center gap-1 text-primary/90">
              <MapPin className="size-3" />
              <span>已关联高德坐标</span>
            </span>
          )}
        </div>

        {/* 实用小贴士 */}
        {tips && (
          <div className="mt-2.5 flex items-start gap-2 rounded-xl bg-muted/55 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
            <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-amber-500" />
            <p className="break-words">{tips}</p>
          </div>
        )}
      </div>
    </li>
  );
}

export function ItineraryTimeline({
  result,
  isGenerating,
  generatingTitle,
  selectedDay,
  onSelectDay,
  onSelectPrompt,
}: ItineraryTimelineProps) {
  // 1. 首次生成中（尚无旧行程）：展示加载骨架
  if (!result && isGenerating) {
    return (
      <div className="space-y-3 rounded-2xl border border-border/80 bg-card p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="flex items-center gap-2.5 text-sm font-medium text-foreground">
          <Loader2 className="size-4 animate-spin text-primary" />
          <span>
            {generatingTitle
              ? `正在生成《${generatingTitle}》时间轴…`
              : "正在为你编排每日行程时间轴…"}
          </span>
        </div>
        <p className="text-xs text-muted-foreground">
          完成后将自动按天拆分展示，并为景点、餐饮、交通、住宿匹配专属图标。
        </p>
        <div className="space-y-2.5 pt-2">
          {[1, 2, 3].map((row) => (
            <div
              key={row}
              className="h-20 animate-pulse rounded-xl bg-muted/60"
            />
          ))}
        </div>
      </div>
    );
  }

  // 2. 初始空态：尚未生成任何行程
  if (!result) {
    return <DayCardPlaceholder onSelectPrompt={onSelectPrompt} />;
  }

  const { itinerary, summary } = result;
  const days = Array.isArray(itinerary?.days) ? itinerary.days : [];
  // 多轮修改导致天数变少时的越界兜底
  const activeDay = days.find((day) => day.day === selectedDay) ?? days[0];

  if (!activeDay) {
    return <DayCardPlaceholder onSelectPrompt={onSelectPrompt} />;
  }

  const activeItems = Array.isArray(activeDay.items) ? activeDay.items : [];
  const activeDayCost = getDayEstimatedCost(activeDay);
  const totalDays = getSafeNumber(summary?.totalDays, days.length);
  const totalItems = getSafeNumber(
    summary?.totalItems,
    days.reduce(
      (acc, d) => acc + (Array.isArray(d.items) ? d.items.length : 0),
      0
    )
  );
  const totalEstimatedCost = getSafeNumber(
    summary?.totalEstimatedCost,
    days.reduce((acc, d) => acc + getDayEstimatedCost(d), 0)
  );
  const itineraryTitle = itinerary.title?.trim() || "定制旅行行程";
  const itineraryCity = itinerary.city?.trim() || "目的地待定";
  const activeDayTheme =
    activeDay.theme?.trim() || `第 ${activeDay.day} 天行程安排`;

  return (
    <div className="space-y-4">
      {/* 二次修改中的轻量提示条（不清空当前已有行程，避免白屏闪烁） */}
      {isGenerating && (
        <div className="flex items-center gap-2 rounded-xl border border-primary/25 bg-primary/8 px-3.5 py-2 text-xs font-medium text-primary">
          <Loader2 className="size-3.5 animate-spin" />
          <span>
            {generatingTitle
              ? `正在更新行程《${generatingTitle}》…`
              : "正在根据你的最新要求更新行程…"}
          </span>
        </div>
      )}

      {/* 顶栏行程概览卡 */}
      <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1 font-medium text-primary">
                <MapPin className="size-3.5" />
                {itineraryCity}
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="size-3.5" />
                {totalDays} 天 {totalItems} 项安排
              </span>
            </div>
            <h2 className="text-base font-semibold leading-snug tracking-tight text-foreground break-words">
              {itineraryTitle}
            </h2>
          </div>

          <div className="shrink-0 rounded-xl border border-border/70 bg-background/80 px-3 py-1.5 text-right">
            <div className="text-[11px] text-muted-foreground">人均预估</div>
            <div className="text-sm font-semibold text-foreground">
              ¥{totalEstimatedCost}
            </div>
          </div>
        </div>

        {/* 按天切换 Tabs（移动端支持横向平滑滚动，不挤压换行） */}
        <div
          role="tablist"
          aria-label="按天切换行程"
          className="mt-3.5 flex flex-nowrap gap-1.5 overflow-x-auto border-t border-border/60 pt-3 pb-0.5 sm:flex-wrap"
        >
          {days.map((day, idx) => {
            const dayNum = getSafeNumber(day.day, idx + 1);
            const isSelected = dayNum === activeDay.day;
            const shortDate = formatShortDate(day.date);

            return (
              <button
                key={dayNum}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onSelectDay(dayNum)}
                className={cn(
                  "inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-all",
                  isSelected
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "bg-muted/70 text-muted-foreground hover:bg-accent hover:text-foreground"
                )}
              >
                <span>Day {dayNum}</span>
                {shortDate && (
                  <span
                    className={cn(
                      "text-[11px]",
                      isSelected
                        ? "text-primary-foreground/80"
                        : "text-muted-foreground/80"
                    )}
                  >
                    {shortDate}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 当前选中天的主题与天气导览卡 */}
      <div className="rounded-2xl border border-border/80 bg-card px-4 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="text-[11px] font-medium text-muted-foreground">
              Day {activeDay.day} 主题
              {activeDay.date ? ` · ${activeDay.date}` : ""}
            </div>
            <h3 className="text-sm font-semibold leading-snug text-foreground break-words">
              {activeDayTheme}
            </h3>
          </div>

          <span className="shrink-0 rounded-lg bg-muted/70 px-2.5 py-1 text-xs font-medium text-muted-foreground">
            当日约 ¥{activeDayCost}
          </span>
        </div>

        {activeDay.weather?.summary && (
          <div className="mt-2.5 flex flex-wrap items-start gap-2 rounded-xl bg-sky-50/75 px-3 py-2 text-xs text-sky-900 dark:bg-sky-500/10 dark:text-sky-200">
            <CloudSun className="mt-0.5 size-3.5 shrink-0 text-sky-600 dark:text-sky-300" />
            <div className="min-w-0 flex-1 space-y-0.5 leading-relaxed">
              <div className="font-medium">
                {activeDay.weather.summary}
                {typeof activeDay.weather.tempMin === "number" &&
                typeof activeDay.weather.tempMax === "number" &&
                Number.isFinite(activeDay.weather.tempMin) &&
                Number.isFinite(activeDay.weather.tempMax)
                  ? ` · ${activeDay.weather.tempMin}~${activeDay.weather.tempMax}℃`
                  : ""}
              </div>
              {activeDay.weather.advice && (
                <p className="text-[11px] opacity-85 break-words">
                  {activeDay.weather.advice}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 垂直时间轴列表（空数组兜底） */}
      {activeItems.length > 0 ? (
        <ol aria-label={`Day ${activeDay.day} 行程时间轴`} className="pt-0.5">
          {activeItems.map((item, index) => (
            <TimelineItemCard
              key={`${activeDay.day}-${item.timeSlot ?? "slot"}-${item.location ?? "loc"}-${index}`}
              item={item}
              isLast={index === activeItems.length - 1}
            />
          ))}
        </ol>
      ) : (
        <div className="rounded-2xl border border-dashed border-border/80 bg-card/70 p-6 text-center text-xs text-muted-foreground">
          当日暂无具体行程节点，可以在左侧对话中让助手补充安排。
        </div>
      )}
    </div>
  );
}
