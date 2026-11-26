import { Compass } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function Header() {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b bg-background px-4 lg:px-6">
      <div className="flex items-center gap-2.5">
        <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Compass className="size-4" />
        </div>
        <div className="flex items-baseline gap-2">
          <h1 className="text-base font-semibold tracking-tight">
            AI 行程规划助手
          </h1>
          <span className="hidden text-xs text-muted-foreground sm:inline">
            智能旅行规划
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Badge variant="secondary" className="hidden sm:inline-flex">
          DeepSeek · 和风天气 · 高德地图
        </Badge>
        <Badge variant="outline">MVP 布局阶段</Badge>
      </div>
    </header>
  );
}
