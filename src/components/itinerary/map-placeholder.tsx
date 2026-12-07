import { MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function MapPlaceholder() {
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-border/90 bg-card/80 p-4 text-center shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:p-6">
      <Badge variant="secondary" className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3">
        地图占位
      </Badge>

      <div className="mb-2 flex size-9 items-center justify-center rounded-full bg-primary/10 text-primary sm:mb-3 sm:size-11">
        <MapPin className="size-4 sm:size-5" />
      </div>
      <h2 className="text-xs font-medium text-foreground sm:text-sm">高德地图区域</h2>
      <p className="mt-1 max-w-sm text-[11px] leading-relaxed text-muted-foreground sm:text-xs">
        接入高德开放平台后，这里将自动渲染目的地地图、每日景点标点与路线连线。
      </p>
    </div>
  );
}
