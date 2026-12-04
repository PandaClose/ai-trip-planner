"use client";

import { memo } from "react";
import {
  AlertCircle,
  CloudSun,
  Droplets,
  Sun,
  Thermometer,
  Wind,
} from "lucide-react";
import { ToolCallCard } from "@/components/chat/tool-call-card";
import type { TripPlannerUIMessage } from "@/lib/ai/types";

type WeatherToolPart = Extract<
  TripPlannerUIMessage["parts"][number],
  { type: "tool-getWeather" }
>;

interface ToolWeatherStatusProps {
  part: WeatherToolPart;
}

export const ToolWeatherStatus = memo(function ToolWeatherStatus({
  part,
}: ToolWeatherStatusProps) {
  switch (part.state) {
    // 参数还在流式生成，此时 part.input 可能是半截字符串，只展示通用文案避免闪动
    case "input-streaming":
      return <ToolCallCard status="loading" title="正在准备查询天气…" />;

    // 参数已完整并通过 zod 校验，Node 服务端正在请求和风天气
    case "input-available":
      return (
        <ToolCallCard
          status="loading"
          title={`正在查询 ${part.input.city} 天气…`}
          subtitle={part.input.date}
        />
      );

    case "output-available": {
      const result = part.output;
      if (!result.ok) {
        return (
          <ToolCallCard
            status="warning"
            icon={<AlertCircle className="size-3.5 shrink-0" />}
            title={`${result.city}（${result.date}）天气暂不可查`}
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
          icon={<CloudSun className="size-3.5 shrink-0 text-primary" />}
          title={`${result.city} · ${result.date} 天气`}
          subtitle={`${result.weatherDay} ${result.tempMin}~${result.tempMax}°C`}
        >
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
            <div className="flex items-center gap-1.5">
              <CloudSun className="size-3.5 shrink-0 text-muted-foreground" />
              <dt className="text-muted-foreground">白天/夜间：</dt>
              <dd className="font-medium">
                {result.weatherDay} / {result.weatherNight}
              </dd>
            </div>
            <div className="flex items-center gap-1.5">
              <Thermometer className="size-3.5 shrink-0 text-muted-foreground" />
              <dt className="text-muted-foreground">气温：</dt>
              <dd className="font-medium">
                {result.tempMin}~{result.tempMax}°C
              </dd>
            </div>
            <div className="flex items-center gap-1.5">
              <Wind className="size-3.5 shrink-0 text-muted-foreground" />
              <dt className="text-muted-foreground">风力：</dt>
              <dd className="font-medium">
                {result.windDirDay} {result.windScaleDay}级
              </dd>
            </div>
            <div className="flex items-center gap-1.5">
              <Droplets className="size-3.5 shrink-0 text-muted-foreground" />
              <dt className="text-muted-foreground">湿度/降水：</dt>
              <dd className="font-medium">
                {result.humidity}% / {result.precip}mm
              </dd>
            </div>
            <div className="flex items-center gap-1.5">
              <Sun className="size-3.5 shrink-0 text-muted-foreground" />
              <dt className="text-muted-foreground">紫外线指数：</dt>
              <dd className="font-medium">{result.uvIndex}</dd>
            </div>
          </dl>
        </ToolCallCard>
      );
    }

    case "output-error":
      return (
        <ToolCallCard
          status="error"
          icon={<AlertCircle className="size-3.5 shrink-0" />}
          title="天气查询出错"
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
