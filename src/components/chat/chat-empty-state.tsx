"use client";

import { ArrowUpRight, CloudSun, Compass, MapPin, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SAMPLE_PROMPTS } from "@/lib/ai/sample-prompts";

interface ChatEmptyStateProps {
  disabled: boolean;
  onSelectPrompt: (prompt: string) => void;
}

const CAPABILITY_PILLS = [
  { icon: CloudSun, label: "和风实时天气" },
  { icon: MapPin, label: "高德真实地点" },
  { icon: Compass, label: "按天时间轴规划" },
] as const;

export function ChatEmptyState({
  disabled,
  onSelectPrompt,
}: ChatEmptyStateProps) {
  return (
    <div className="space-y-4">
      {/* 欢迎与使用引导卡片 */}
      <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
          <div className="flex size-7 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Sparkles className="size-4" />
          </div>
          <span>你好，我是你的 AI 行程规划助手</span>
        </div>

        <p className="text-[13px] leading-relaxed text-muted-foreground">
          告诉我你想去的<strong className="font-medium text-foreground">城市、天数、预算和偏好</strong>
          ，我会自动查询实时天气与高德真实景点，为你生成按天可切换的顺路时间轴；还没想全也没关系，我会一步步帮你理清。
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border/60 pt-3">
          {CAPABILITY_PILLS.map(({ icon: Icon, label }) => (
            <span
              key={label}
              className="inline-flex items-center gap-1 rounded-full bg-muted/75 px-2.5 py-1 text-[11px] font-medium text-muted-foreground"
            >
              <Icon className="size-3 text-primary" />
              <span>{label}</span>
            </span>
          ))}
        </div>
      </div>

      {/* 3 个精选示例按钮 */}
      <div className="space-y-2">
        <p className="px-0.5 text-xs font-medium text-muted-foreground">
          点击下方示例，快速体验
        </p>
        <div className="flex flex-col gap-2">
          {SAMPLE_PROMPTS.map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={disabled}
              onClick={() => onSelectPrompt(item.prompt)}
              className="group flex items-start justify-between gap-2.5 rounded-2xl border border-border/80 bg-card px-3.5 py-3 text-left shadow-[0_1px_2px_rgba(0,0,0,0.02)] transition-all hover:border-primary/40 hover:shadow-[0_2px_8px_rgba(0,0,0,0.05)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge
                    variant="secondary"
                    className="rounded-md bg-primary/8 px-1.5 py-0.5 text-[10px] font-medium text-primary"
                  >
                    {item.tag}
                  </Badge>
                  <span className="text-xs font-semibold text-foreground">
                    {item.title}
                  </span>
                </div>
                <p className="text-[12.5px] leading-snug text-muted-foreground group-hover:text-foreground/90">
                  “{item.prompt}”
                </p>
              </div>
              <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
