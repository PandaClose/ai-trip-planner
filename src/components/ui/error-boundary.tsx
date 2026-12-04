"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ErrorBoundaryProps {
  children: ReactNode;
  /** 降级卡片标题 */
  title?: string;
  /** 降级卡片说明 */
  description?: string;
  /** 当该 key 变化（例如生成了新版行程）时自动重置错误状态 */
  resetKey?: string | number | null;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * 局部错误边界（故障隔离）：
 * 当 AI 生成的极端异常数据导致某个区域渲染抛错时，
 * 将影响限制在局部降级卡片内，绝不拖垮整个页面或左侧对话区。
 */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("[UI ErrorBoundary]", error, errorInfo);
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (
      this.state.hasError &&
      prevProps.resetKey !== this.props.resetKey
    ) {
      this.setState({ hasError: false });
    }
  }

  private handleReset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-2xl border border-destructive/25 bg-card p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
        >
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <AlertTriangle className="size-4" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-foreground">
                {this.props.title ?? "当前区域渲染异常"}
              </h3>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {this.props.description ??
                  "可能是部分数据格式不完整所致。你可以点击重试，或在左侧对话中让助手重新生成行程。"}
              </p>
            </div>
          </div>

          <Button
            type="button"
            size="xs"
            variant="outline"
            onClick={this.handleReset}
          >
            <RotateCcw className="size-3" />
            <span>重新渲染</span>
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
