"use client";

import { useState, type RefObject } from "react";
import { KeyRound, Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AccessCodeBarProps {
  inputRef: RefObject<HTMLInputElement | null>;
  hint?: string | null;
  onUnlocked: () => void;
}

export function AccessCodeBar({
  inputRef,
  hint,
  onUnlocked,
}: AccessCodeBarProps) {
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = code.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: trimmed }),
      });

      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        message?: string;
      } | null;

      if (!res.ok || !data?.ok) {
        setErrorMsg(data?.message || "访问码验证失败，请重试");
        return;
      }

      setCode("");
      onUnlocked();
    } catch {
      setErrorMsg("网络异常，暂时无法验证访问码，请稍后重试");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={(e) => {
        void handleSubmit(e);
      }}
      className="shrink-0 border-t border-border/80 bg-card/90 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:px-4"
    >
      <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-foreground">
        <Lock className="size-3.5 text-primary" />
        <span>输入访问码以开启 AI 行程规划</span>
      </div>

      <div className="flex items-center gap-2 rounded-2xl border border-input bg-card px-3 py-2 shadow-[0_1px_3px_rgba(0,0,0,0.04)] transition-all focus-within:border-primary/60 focus-within:ring-3 focus-within:ring-primary/12">
        <KeyRound className="size-4 shrink-0 text-muted-foreground" />
        <input
          ref={inputRef}
          type="password"
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            if (errorMsg) setErrorMsg(null);
          }}
          placeholder="请输入体验访问码..."
          autoComplete="off"
          disabled={submitting}
          className="min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground/75 sm:text-sm"
        />
        <Button
          type="submit"
          size="sm"
          disabled={!code.trim() || submitting}
          className="shrink-0 rounded-xl px-3"
        >
          {submitting ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <span>解锁</span>
          )}
        </Button>
      </div>

      {errorMsg ? (
        <p role="alert" className="mt-1.5 px-1 text-xs text-destructive">
          {errorMsg}
        </p>
      ) : (
        <p className="mt-1.5 px-1 text-[11px] text-muted-foreground">
          {hint || "验证通过后 7 天内免重复输入，仅用于保护服务端 AI 接口额度"}
        </p>
      )}
    </form>
  );
}
