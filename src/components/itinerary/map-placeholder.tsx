import { MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function MapPlaceholder() {
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-border/90 bg-card/80 p-6 text-center shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
      <Badge variant="secondary" className="absolute top-3 left-3">
        地图占位
      </Badge>

      <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
        <MapPin className="size-5" />
      </div>
      <h2 className="text-sm font-medium text-foreground">高德地图区域</h2>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
        接入高德开放平台后，这里将自动渲染目的地地图、每日景点标点与路线连线。
      </p>
    </div>
  );
}
