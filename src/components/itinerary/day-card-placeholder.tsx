import { CalendarDays, CloudSun, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const PLACEHOLDER_DAYS = [
  {
    day: "Day 1",
    title: "城市初印象 · 经典地标路线",
    weather: "晴 18°C ~ 25°C（占位）",
    slots: [
      { time: "上午", activity: "核心景点游览（接入 AI 后自动生成）" },
      { time: "下午", activity: "特色街区漫步与本地美食推荐" },
      { time: "傍晚", activity: "夜景打卡与交通返回建议" },
    ],
  },
  {
    day: "Day 2",
    title: "深度体验 · 文化与休闲",
    weather: "多云 16°C ~ 23°C（占位）",
    slots: [
      { time: "上午", activity: "博物馆或自然风光行程占位" },
      { time: "下午", activity: "周边特色体验与休息安排" },
    ],
  },
];

export function DayCardPlaceholder() {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-medium">
          <CalendarDays className="size-4 text-muted-foreground" />
          <span>行程卡片</span>
        </div>
        <Badge variant="outline">卡片占位</Badge>
      </div>

      <div className="grid gap-3">
        {PLACEHOLDER_DAYS.map((item) => (
          <Card key={item.day} size="sm">
            <CardHeader className="border-b">
              <CardTitle className="flex items-center gap-2">
                <Badge>{item.day}</Badge>
                <span>{item.title}</span>
              </CardTitle>
              <CardDescription>
                结构化行程生成后，将展示真实景点、地址与预计耗时
              </CardDescription>
              <CardAction>
                <Badge variant="secondary" className="gap-1">
                  <CloudSun className="size-3" />
                  <span>{item.weather}</span>
                </Badge>
              </CardAction>
            </CardHeader>

            <CardContent className="space-y-2">
              {item.slots.map((slot) => (
                <div
                  key={`${item.day}-${slot.time}`}
                  className="flex items-start gap-2.5 rounded-lg bg-muted/40 px-3 py-2 text-sm"
                >
                  <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground">
                    <Clock className="size-3" />
                    {slot.time}
                  </span>
                  <span className="text-muted-foreground">{slot.activity}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
