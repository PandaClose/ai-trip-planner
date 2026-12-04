import { Compass } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function Header() {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border/80 bg-card/85 px-4 backdrop-blur-md lg:px-6">
      <div className="flex items-center gap-2.5">
        <div className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
          <Compass className="size-4" />
        </div>
        <div className="flex items-baseline gap-2">
          <h1 className="text-[15px] font-semibold tracking-tight text-foreground">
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
