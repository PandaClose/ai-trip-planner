import { Compass } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function Header() {
  return (
    <header className="flex h-12 shrink-0 items-center justify-between border-b border-border/80 bg-card/85 px-3.5 backdrop-blur-md lg:h-14 lg:px-6">
      <div className="flex items-center gap-2">
        <div className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs lg:size-8 lg:rounded-xl">
          <Compass className="size-3.5 lg:size-4" />
        </div>
        <div className="flex items-baseline gap-2">
          <h1 className="text-sm font-semibold tracking-tight text-foreground lg:text-[15px]">
            AI 行程规划助手
          </h1>
          <span className="hidden text-xs text-muted-foreground sm:inline">
            智能旅行规划
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Badge
          variant="secondary"
          className="hidden rounded-full border border-border/70 bg-background/80 px-2.5 py-0.5 text-[11px] font-normal text-muted-foreground sm:inline-flex"
        >
          DeepSeek · 和风天气 · 高德地图
        </Badge>
      </div>
    </header>
  );
}
