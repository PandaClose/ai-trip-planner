import { MessageSquare, Send, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const SAMPLE_PROMPTS = [
  "帮我规划杭州 3 天 2 晚亲子游，预算 3000 元",
  "下周末去成都玩两天，想要美食和熊猫基地",
  "10 月去青岛 4 天，帮我结合天气安排海边行程",
];

export function ChatPanel() {
  return (
    <div className="flex h-full flex-col bg-background">
      {/* 对话区顶栏 */}
      <div className="flex h-11 shrink-0 items-center justify-between border-b px-4">
        <div className="flex items-center gap-2 text-sm font-medium">
          <MessageSquare className="size-4 text-muted-foreground" />
          <span>行程对话</span>
        </div>
        <Badge variant="outline">对话占位</Badge>
      </div>

      {/* 消息流区域（独立滚动） */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        <div className="rounded-xl border bg-muted/40 p-4">
          <div className="mb-2 flex items-center gap-2 text-sm font-medium">
            <Sparkles className="size-4 text-primary" />
            <span>你好，我是你的 AI 行程规划助手</span>
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground">
            告诉我你的目的地、出行天数、预算和偏好，我会结合实时天气与高德景点信息，为你生成按天拆分的旅行计划。
          </p>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">
            你可以这样问（示例）
          </p>
          <div className="flex flex-col gap-2">
            {SAMPLE_PROMPTS.map((prompt) => (
              <div
                key={prompt}
                className="rounded-lg border border-dashed bg-background px-3 py-2 text-sm text-muted-foreground"
              >
                {prompt}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 底部输入区占位 */}
      <div className="shrink-0 border-t bg-background p-3">
        <div className="flex items-center gap-2 rounded-xl border bg-muted/30 px-3 py-2">
          <input
            type="text"
            disabled
            placeholder="输入你的旅行需求（下一步接入 AI 对话）..."
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
          />
          <Button type="button" size="icon-sm" disabled aria-label="发送消息">
            <Send className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
