"use client";

import { useEffect, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import {
  AlertCircle,
  Loader2,
  MessageSquare,
  RotateCcw,
  Send,
  Sparkles,
  Square,
} from "lucide-react";
import { ChatMessage } from "@/components/chat/chat-message";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const SAMPLE_PROMPTS = [
  {
    tag: "只说目的地 · 体验追问",
    prompt: "下周想去成都玩",
  },
  {
    tag: "信息齐全 · 直接出攻略",
    prompt: "成都 2 天，预算 1500，喜欢美食和看大熊猫",
  },
  {
    tag: "亲子预算 · 定制行程",
    prompt: "帮我规划杭州 3 天 2 晚亲子游，预算 3000 元，节奏轻松一点",
  },
];

const STATUS_LABEL: Record<string, string> = {
  ready: "已连接 DeepSeek",
  submitted: "思考中...",
  streaming: "正在生成...",
  error: "请求出错",
};

function formatClientError(error: Error): string {
  const isOffline =
    typeof navigator !== "undefined" && navigator.onLine === false;
  const rawMessage = error.message || "";

  if (
    isOffline ||
    /failed to fetch|networkerror|load failed|network request failed/i.test(
      rawMessage
    )
  ) {
    return "网络连接失败，请检查你的网络是否断开或本地服务是否正在运行";
  }

  return rawMessage || "请求失败，请稍后重试";
}

export function ChatPanel() {
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  const {
    messages,
    sendMessage,
    regenerate,
    status,
    stop,
    error,
    clearError,
  } = useChat({
    throttle: 50,
  });

  const isBusy = status === "submitted" || status === "streaming";

  // 消息更新或进入思考状态时自动滚动到底部
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, status]);

  const handleSend = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isBusy) return;
    if (error) clearError();
    setInput("");
    void sendMessage({ text: trimmed });
  };

  const handleRetry = () => {
    if (isBusy) return;
    clearError();
    void regenerate();
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    handleSend(input);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // 兼容中文输入法：正在拼音选词时按回车不触发发送
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSend(input);
    }
  };

  return (
    <div className="flex h-full flex-col bg-background">
      {/* 对话区顶栏 */}
      <div className="flex h-11 shrink-0 items-center justify-between border-b px-4">
        <div className="flex items-center gap-2 text-sm font-medium">
          <MessageSquare className="size-4 text-muted-foreground" />
          <span>行程对话</span>
        </div>
        <Badge variant={status === "error" ? "destructive" : "outline"}>
          {STATUS_LABEL[status] ?? status}
        </Badge>
      </div>

      {/* 消息流区域（独立滚动） */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 ? (
          <>
            <div className="rounded-xl border bg-muted/40 p-4">
              <div className="mb-2 flex items-center gap-2 text-sm font-medium">
                <Sparkles className="size-4 text-primary" />
                <span>你好，我是你的 AI 行程规划助手</span>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                告诉我你的目的地、出行天数、预算和偏好；如果还没想全，也可以先告诉我大概想去哪，我会帮你一步步理清再出方案。
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">
                试试这 3 个示例问题
              </p>
              <div className="flex flex-col gap-2">
                {SAMPLE_PROMPTS.map((item) => (
                  <button
                    key={item.prompt}
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleSend(item.prompt)}
                    className="group flex flex-col items-start gap-1 rounded-xl border border-dashed bg-background px-3.5 py-2.5 text-left transition-colors hover:border-primary/40 hover:bg-muted/50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Badge variant="secondary">{item.tag}</Badge>
                    <span className="text-sm text-muted-foreground group-hover:text-foreground">
                      {item.prompt}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          messages.map((message) => (
            <ChatMessage key={message.id} message={message} />
          ))
        )}

        {/* 首字等待期（submitted）：展示思考中动画 */}
        {status === "submitted" && (
          <div className="flex items-center gap-2.5">
            <div className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-foreground">
              <Loader2 className="size-3.5 animate-spin" />
            </div>
            <div className="rounded-2xl border bg-muted/40 px-3.5 py-2 text-sm text-muted-foreground">
              正在思考行程方案...
            </div>
          </div>
        )}

        {/* 错误提示条（支持 Key 错误、断网提示与一键重试） */}
        {error && (
          <div
            role="alert"
            className="space-y-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <p className="leading-relaxed">{formatClientError(error)}</p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={handleRetry}
                disabled={isBusy}
              >
                <RotateCcw className="size-3" />
                <span>重试</span>
              </Button>
              <Button
                type="button"
                size="xs"
                variant="ghost"
                onClick={clearError}
              >
                关闭
              </Button>
            </div>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* 底部输入区 */}
      <form
        onSubmit={handleSubmit}
        className="shrink-0 border-t bg-background p-3"
      >
        <div className="flex items-end gap-2 rounded-xl border bg-muted/30 px-3 py-2 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20">
          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入目的地、天数、预算或偏好（Enter 发送，Shift+Enter 换行）..."
            className="max-h-32 min-h-[24px] flex-1 resize-none bg-transparent text-sm leading-6 outline-none placeholder:text-muted-foreground"
          />

          {isBusy ? (
            <Button
              type="button"
              size="icon-sm"
              variant="destructive"
              onClick={() => void stop()}
              aria-label="停止生成"
              title="停止生成"
            >
              <Square className="size-3.5 fill-current" />
            </Button>
          ) : (
            <Button
              type="submit"
              size="icon-sm"
              disabled={!input.trim()}
              aria-label="发送消息"
              title="发送消息"
            >
              <Send className="size-4" />
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
