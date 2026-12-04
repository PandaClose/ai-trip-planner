"use client";

import { memo } from "react";
import { AlertCircle, CalendarCheck2 } from "lucide-react";
import { ToolCallCard } from "@/components/chat/tool-call-card";
import type { TripPlannerUIMessage } from "@/lib/ai/types";

type ItineraryToolPart = Extract<
  TripPlannerUIMessage["parts"][number],
  { type: "tool-createItinerary" }
>;

interface ToolItineraryStatusProps {
  part: ItineraryToolPart;
}

export const ToolItineraryStatus = memo(function ToolItineraryStatus({
  part,
}: ToolItineraryStatusProps) {
  switch (part.state) {
    case "input-streaming":
      return <ToolCallCard status="loading" title="正在编排结构化行程…" />;

    case "input-available": {
      const title = part.input?.title?.trim();
      return (
        <ToolCallCard
          status="loading"
          title={title ? `正在整理《${title}》…` : "正在整理结构化行程…"}
        />
      );
    }

    case "output-available": {
      const result = part.output;
      if (!result || !result.ok) {
        return (
          <ToolCallCard
            status="warning"
            icon={<AlertCircle className="size-3.5 shrink-0" />}
            title="结构化行程未能生成"
            subtitle="查看说明"
          >
            <p className="leading-relaxed text-muted-foreground">
              {result?.reason ?? "行程数据生成异常，请稍后重试"}
            </p>
          </ToolCallCard>
        );
      }

      const itinerary = result.itinerary;
      const summary = result.summary;
      const days = Array.isArray(itinerary?.days) ? itinerary.days : [];

      if (!itinerary || days.length === 0) {
        return (
          <ToolCallCard
            status="warning"
            icon={<AlertCircle className="size-3.5 shrink-0" />}
            title="行程数据结构不完整"
            subtitle="请在对话中让助手重新生成"
          />
        );
      }

      const safeTitle = itinerary.title?.trim() || "定制旅行行程";
      const totalDays =
        typeof summary?.totalDays === "number" &&
        Number.isFinite(summary.totalDays)
          ? summary.totalDays
          : days.length;
      const totalItems =
        typeof summary?.totalItems === "number" &&
        Number.isFinite(summary.totalItems)
          ? summary.totalItems
          : days.reduce(
              (acc, d) => acc + (Array.isArray(d.items) ? d.items.length : 0),
              0
            );
      const totalCost =
        typeof summary?.totalEstimatedCost === "number" &&
        Number.isFinite(summary.totalEstimatedCost)
          ? summary.totalEstimatedCost
          : 0;

      return (
        <ToolCallCard
          status="success"
          icon={<CalendarCheck2 className="size-3.5 shrink-0 text-primary" />}
          title={`已生成：${safeTitle}`}
          subtitle={`${totalDays} 天 · ${totalItems} 项 · 约 ¥${totalCost}`}
        >
          <ul className="divide-y divide-border/50 text-xs text-muted-foreground">
            {days.map((day, index) => {
              const dayNum =
                typeof day.day === "number" && Number.isFinite(day.day)
                  ? day.day
                  : index + 1;
              const itemsCount = Array.isArray(day.items)
                ? day.items.length
                : 0;
              const theme = day.theme?.trim() || `第 ${dayNum} 天行程`;

              return (
                <li
                  key={dayNum}
                  className="space-y-1 py-2 first:pt-0 last:pb-0"
                >
                  <div className="leading-snug text-foreground break-words">
                    <span className="mr-1.5 inline-flex items-center rounded-md bg-primary/10 px-1.5 py-0.5 text-[11px] font-medium text-primary">
                      Day {dayNum}
                    </span>
                    <span className="font-medium">{theme}</span>
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {itemsCount} 个安排
                    {day.weather?.summary ? ` · ${day.weather.summary}` : ""}
                    {typeof day.weather?.tempMin === "number" &&
                    typeof day.weather?.tempMax === "number" &&
                    Number.isFinite(day.weather.tempMin) &&
                    Number.isFinite(day.weather.tempMax)
                      ? ` ${day.weather.tempMin}~${day.weather.tempMax}℃`
                      : ""}
                  </div>
                </li>
              );
            })}
          </ul>
        </ToolCallCard>
      );
    }

    case "output-error":
      return (
        <ToolCallCard
          status="error"
          icon={<AlertCircle className="size-3.5 shrink-0" />}
          title="结构化行程生成失败"
          subtitle="查看详情"
        >
          <p className="leading-relaxed text-destructive">{part.errorText}</p>
        </ToolCallCard>
      );

    case "approval-requested":
    case "approval-responded":
    case "output-denied":
      return null;
  }
});
