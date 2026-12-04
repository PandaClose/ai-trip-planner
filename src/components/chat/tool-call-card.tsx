"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown, Loader2, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToolCallCardStatus = "loading" | "success" | "warning" | "error";

interface ToolCallCardProps {
  status: ToolCallCardStatus;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  defaultOpen?: boolean;
  children?: ReactNode;
}

const CONTAINER_STYLE: Record<ToolCallCardStatus, string> = {
  loading: "border-border/80 bg-muted/40 text-muted-foreground",
  success: "border-border/80 bg-muted/25 text-foreground",
  warning:
    "border-amber-500/30 bg-amber-50/80 text-amber-900 dark:bg-amber-500/10 dark:text-amber-200",
  error:
    "border-destructive/30 bg-destructive/5 text-destructive dark:bg-destructive/10",
};

export function ToolCallCard({
  status,
  title,
  subtitle,
  icon,
  defaultOpen = false,
  children,
}: ToolCallCardProps) {
  const [open, setOpen] = useState(defaultOpen);
  const isExpandable = status !== "loading" && Boolean(children);

  const headerContent = (
    <>
      <span className="mt-0.5 flex shrink-0 items-center gap-1">
        {status === "loading" ? (
          <>
            <Search className="size-3.5 text-primary" />
            <Loader2 className="size-3 animate-spin text-muted-foreground" />
          </>
        ) : (
          icon
        )}
      </span>

      <div className="min-w-0 flex-1 space-y-0.5 text-left">
        <div className="font-medium leading-snug break-words">{title}</div>
        {subtitle && (
          <div className="text-[11px] leading-snug text-muted-foreground">
            {subtitle}
          </div>
        )}
      </div>

      {isExpandable && (
        <ChevronDown
          className={cn(
            "mt-0.5 size-3.5 shrink-0 text-muted-foreground transition-transform duration-200",
            open && "rotate-180"
          )}
        />
      )}
    </>
  );

  return (
    <div
      className={cn(
        "w-full rounded-xl border text-xs transition-colors",
        CONTAINER_STYLE[status]
      )}
    >
      {isExpandable ? (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
          className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left transition-colors hover:bg-accent/60"
        >
          {headerContent}
        </button>
      ) : (
        <div className="flex w-full items-start gap-2.5 px-3 py-2">
          {headerContent}
        </div>
      )}

      {isExpandable && open && (
        <div className="border-t border-border/60 bg-card/70 px-3 py-2.5 text-foreground rounded-b-xl">
          {children}
        </div>
      )}
    </div>
  );
}
