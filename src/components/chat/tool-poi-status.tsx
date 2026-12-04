"use client";

import { memo } from "react";
import { AlertCircle, MapPin, Star } from "lucide-react";
import { ToolCallCard } from "@/components/chat/tool-call-card";
import type { TripPlannerUIMessage } from "@/lib/ai/types";

type PoiToolPart = Extract<
  TripPlannerUIMessage["parts"][number],
  { type: "tool-searchPOI" }
>;

interface ToolPoiStatusProps {
  part: PoiToolPart;
}

export const ToolPoiStatus = memo(function ToolPoiStatus({
  part,
}: ToolPoiStatusProps) {
  switch (part.state) {
    // 参数还在流式生成，不读取半截关键词，避免页面闪动
    case "input-streaming":
      return <ToolCallCard status="loading" title="正在准备搜索地点…" />;

    // 参数已完整并通过 zod 校验，Node 服务端正在请求高德 POI 接口
    case "input-available":
      return (
        <ToolCallCard
          status="loading"
          title={`正在搜索 ${part.input.city}「${part.input.keyword}」…`}
        />
      );

    case "output-available": {
      const result = part.output;
      if (!result.ok) {
        return (
          <ToolCallCard
            status="warning"
            icon={<AlertCircle className="size-3.5 shrink-0" />}
            title={`${result.city}「${result.keyword}」未找到结果`}
            subtitle="查看说明"
          >
            <p className="leading-relaxed text-muted-foreground">
              {result.reason}
            </p>
          </ToolCallCard>
        );
      }

      return (
        <ToolCallCard
          status="success"
          icon={<MapPin className="size-3.5 shrink-0 text-primary" />}
          title={`${result.city} · 「${result.keyword}」`}
          subtitle={`找到 ${result.count} 个地点`}
        >
          <ul className="divide-y divide-border/50">
            {result.pois.map((poi) => (
              <li
                key={poi.id}
                className="flex items-start justify-between gap-3 py-1.5 first:pt-0 last:pb-0"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate font-medium text-foreground">
                      {poi.name}
                    </span>
                    {poi.category && (
                      <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                        {poi.category}
                      </span>
                    )}
                  </div>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {poi.address}
                  </p>
                </div>

                {poi.rating !== null && (
                  <span className="inline-flex shrink-0 items-center gap-0.5 pt-0.5 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                    <Star className="size-3 fill-current" />
                    {poi.rating.toFixed(1)}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </ToolCallCard>
      );
    }

    case "output-error":
      return (
        <ToolCallCard
          status="error"
          icon={<AlertCircle className="size-3.5 shrink-0" />}
          title="地点搜索出错"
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
