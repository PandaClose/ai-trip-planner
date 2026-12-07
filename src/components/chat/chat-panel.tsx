"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatStatus } from "ai";
import {
  AlertCircle,
  Loader2,
  MessageSquare,
  RotateCcw,
  Send,
  Sparkles,
  Square,
} from "lucide-react";
import { AccessCodeBar } from "@/components/chat/access-code-bar";
import { ChatMessage } from "@/components/chat/chat-message";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { TripPlannerUIMessage } from "@/lib/ai/types";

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

export type AccessStatus = "checking" | "locked" | "unlocked";

interface ChatPanelProps {
  messages: TripPlannerUIMessage[];
  status: ChatStatus;
  error: Error | undefined;
  accessStatus: AccessStatus;
  onAccessUnlocked: () => void;
  onViewItinerary?: () => void;
  onSendMessage: (text: string) => void;
  onRegenerate: () => void;
  onStop: () => void;
  onClearError: () => void;
}

export function ChatPanel({
  messages,
  status,
  error,
  accessStatus,
  onAccessUnlocked,
  onViewItinerary,
  onSendMessage,
  onRegenerate,
  onStop,
  onClearError,
}: ChatPanelProps) {
  const [input, setInput] = useState("");
  const [lockHint, setLockHint] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const accessInputRef = useRef<HTMLInputElement>(null);

  const isBusy = status === "submitted" || status === "streaming";
  const isLocked = accessStatus === "locked";

  // 消息更新或进入思考状态时自动滚动到底部
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, status]);

  // 输入框随内容自动撑高（最多 160px，超出后内部滚动）
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const maxHeight = 160;
    const nextHeight = Math.min(el.scrollHeight, maxHeight);
    el.style.height = `${nextHeight}px`;
    el.style.overflowY = el.scrollHeight > maxHeight ? "auto" : "hidden";
  }, [input]);

  const handleSend = (text: string) => {
    if (isLocked) {
      setLockHint("请先在下方输入访问码，解锁后即可体验示例问题与 AI 规划");
      accessInputRef.current?.focus();
      return;
    }
    const trimmed = text.trim();
    if (!trimmed || isBusy) return;
    if (error) onClearError();
    setInput("");
    onSendMessage(trimmed);
  };

  const handleRetry = () => {
    if (isBusy) return;
    onClearError();
    onRegenerate();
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
      {/* 对话区顶栏（移动端已有分段 Tab，这里保留精简状态栏） */}
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-border/80 bg-card/85 px-3.5 backdrop-blur-md lg:h-12 lg:px-4">
        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground lg:text-sm lg:text-foreground">
          <MessageSquare className="hidden size-4 text-primary lg:block" />
          <span className="lg:hidden">对话状态</span>
          <span className="hidden lg:inline">行程对话</span>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
            isLocked
              ? "border-amber-500/30 bg-amber-50/80 text-amber-800"
              : status === "error"
                ? "border-destructive/30 bg-destructive/10 text-destructive"
                : "border-border/80 bg-card text-muted-foreground"
          }`}
        >
          <span
            className={`size-1.5 rounded-full ${
              isLocked
                ? "bg-amber-500"
                : status === "error"
                  ? "bg-destructive"
                  : isBusy
                    ? "animate-pulse bg-primary"
                    : "bg-emerald-500"
            }`}
          />
          {isLocked ? "需输入访问码" : (STATUS_LABEL[status] ?? status)}
        </span>
      </div>

      {/* 消息流区域（独立滚动） */}
      <div className="flex-1 space-y-3.5 overflow-y-auto px-3 py-3.5 sm:space-y-4 sm:px-4 sm:py-4">
        {messages.length === 0 ? (
          <>
            <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
              <div className="mb-1.5 flex items-center gap-2 text-sm font-semibold text-foreground">
                <Sparkles className="size-4 text-primary" />
                <span>你好，我是你的 AI 行程规划助手</span>
              </div>
              <p className="text-[13px] leading-relaxed text-muted-foreground">
                告诉我你的目的地、出行天数、预算和偏好；如果还没想全，也可以先说大概想去哪，我会帮你一步步理清再出方案。
              </p>
            </div>

            <div className="space-y-2.5">
              <p className="px-0.5 text-xs font-medium text-muted-foreground">
                试试这 3 个示例问题
              </p>
              <div className="flex flex-col gap-2">
                {SAMPLE_PROMPTS.map((item) => (
                  <button
                    key={item.prompt}
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleSend(item.prompt)}
                    className="group flex flex-col items-start gap-1.5 rounded-2xl border border-border/80 bg-card px-3.5 py-3 text-left shadow-[0_1px_2px_rgba(0,0,0,0.02)] transition-all hover:border-primary/40 hover:shadow-[0_2px_8px_rgba(0,0,0,0.04)] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Badge
                      variant="secondary"
                      className="rounded-md bg-primary/8 text-[11px] font-medium text-primary"
                    >
                      {item.tag}
                    </Badge>
                    <span className="text-[13px] leading-snug text-foreground/85 group-hover:text-foreground">
                      {item.prompt}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          messages.map((message) => (
            <ChatMessage
              key={message.id}
              message={message}
              onViewItinerary={onViewItinerary}
            />
          ))
        )}

        {/* 首字等待期（submitted）：展示思考中动画 */}
        {status === "submitted" && (
          <div className="flex items-center gap-2.5">
            <div className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border/80 bg-card text-primary shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
              <Loader2 className="size-3.5 animate-spin" />
            </div>
            <div className="rounded-2xl border border-border/80 bg-card px-3.5 py-2 text-sm text-muted-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
              正在思考行程方案...
            </div>
          </div>
        )}

        {/* 错误提示条（支持 Key 错误、断网提示与一键重试） */}
        {error && (
          <div
            role="alert"
            className="space-y-2 rounded-2xl border border-destructive/30 bg-destructive/5 px-3.5 py-3 text-sm text-destructive"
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
                onClick={onClearError}
              >
                关闭
              </Button>
            </div>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* 底部输入区：未解锁时原地显示访问码解锁栏，解锁后无缝切回聊天输入框 */}
      {isLocked ? (
        <AccessCodeBar
          inputRef={accessInputRef}
          hint={lockHint}
          onUnlocked={() => {
            setLockHint(null);
            onAccessUnlocked();
          }}
        />
      ) : (
        <form
          onSubmit={handleSubmit}
          className="shrink-0 border-t border-border/80 bg-card/90 px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:px-4 sm:pt-3"
        >
          <div className="flex items-end gap-2 rounded-2xl border border-input bg-card px-3 py-2 shadow-[0_1px_3px_rgba(0,0,0,0.04)] transition-all focus-within:border-primary/60 focus-within:ring-3 focus-within:ring-primary/12 sm:px-3.5 sm:py-2.5">
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={accessStatus === "checking"}
              placeholder={
                accessStatus === "checking"
                  ? "正在检查访问状态..."
                  : "输入目的地、天数、预算或偏好..."
              }
              className="min-h-[24px] flex-1 resize-none bg-transparent text-base leading-6 text-foreground outline-none placeholder:text-muted-foreground/75 sm:text-sm"
            />

            {isBusy ? (
              <Button
                type="button"
                size="icon-sm"
                variant="destructive"
                onClick={onStop}
                aria-label="停止生成"
                title="停止生成"
                className="shrink-0 rounded-xl"
              >
                <Square className="size-3.5 fill-current" />
              </Button>
            ) : (
              <Button
                type="submit"
                size="icon-sm"
                disabled={!input.trim() || accessStatus === "checking"}
                aria-label="发送消息"
                title="发送消息"
                className="shrink-0 rounded-xl shadow-xs"
              >
                <Send className="size-3.5" />
              </Button>
            )}
          </div>
          <p className="mt-1.5 hidden px-1 text-[11px] text-muted-foreground/80 sm:block">
            Enter 发送 · Shift + Enter 换行
          </p>
        </form>
      )}
    </div>
  );
}
