"use client";

import {
  ArrowUpRight,
  CalendarDays,
  CloudSun,
  MapPin,
  Wallet,
} from "lucide-react";
import { SAMPLE_PROMPTS } from "@/lib/ai/sample-prompts";

interface DayCardPlaceholderProps {
  onSelectPrompt?: (prompt: string) => void;
}

const GUIDE_STEPS = [
  {
    icon: CloudSun,
    title: "实时天气与穿衣建议",
    desc: "自动结合和风 7 天预报，合理穿插室内外景点",
  },
  {
    icon: MapPin,
    title: "高德真实地点与坐标",
    desc: "拒绝编造假店，按地理位置顺路串联不绕远",
  },
  {
    icon: Wallet,
    title: "按天时间轴与预算汇总",
    desc: "景点/餐饮/交通/住宿分类图标，每日费用一目了然",
  },
] as const;

export function DayCardPlaceholder({
  onSelectPrompt,
}: DayCardPlaceholderProps) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border/80 bg-card p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      {/* 顶部空状态说明 */}
      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <CalendarDays className="size-5" />
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-foreground">
            专属行程时间轴将在这里生成
          </h3>
          <p className="text-xs leading-relaxed text-muted-foreground">
            在对话中说出你的目的地、天数与偏好，或直接点击下方示例一键开始规划。
          </p>
        </div>
      </div>

      {/* 核心能力导览 */}
      <div className="grid gap-2.5 sm:grid-cols-3">
        {GUIDE_STEPS.map(({ icon: Icon, title, desc }) => (
          <div
            key={title}
            className="rounded-xl border border-border/60 bg-background/70 p-3"
          >
            <div className="mb-1.5 inline-flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Icon className="size-3.5" />
            </div>
            <div className="text-xs font-semibold text-foreground">{title}</div>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              {desc}
            </p>
          </div>
        ))}
      </div>

      {/* 3 个快捷示例按钮（点击直接发起对话规划） */}
      {onSelectPrompt && (
        <div className="space-y-2 border-t border-border/60 pt-3.5">
          <p className="text-xs font-medium text-muted-foreground">
            快捷示例 · 点击立即规划
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            {SAMPLE_PROMPTS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectPrompt(item.prompt)}
                className="group flex flex-col justify-between gap-2 rounded-xl border border-border/80 bg-background/60 p-3 text-left transition-all hover:border-primary/40 hover:bg-card hover:shadow-xs"
              >
                <div className="space-y-1">
                  <span className="inline-block rounded-md bg-primary/8 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                    {item.tag}
                  </span>
                  <div className="text-xs font-semibold text-foreground">
                    {item.title}
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary/90 group-hover:text-primary">
                  <span>试试这个</span>
                  <ArrowUpRight className="size-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
