/**
 * 统一工具错误码与结构化错误载荷
 *
 * 设计原则：
 * 1. 对外（给大模型和前端卡片）只返回脱敏后的白名单中文 reason，绝不透传原始异常、URL 或环境变量名
 * 2. 通过 errorCode + retryable + suggestion 明确告诉大模型“为什么失败、要不要重试、怎么引导用户”
 */

export type ToolErrorCode =
  | "CITY_NOT_FOUND"
  | "DATE_OUT_OF_RANGE"
  | "NO_RESULTS"
  | "RATE_LIMITED"
  | "SERVICE_UNAVAILABLE"
  | "CONFIG_ERROR"
  | "TIMEOUT"
  | "NETWORK_ERROR"
  | "UNKNOWN_ERROR";

export interface ToolErrorFields {
  ok: false;
  errorCode: ToolErrorCode;
  reason: string;
  retryable: boolean;
  suggestion?: string;
}

export function isTimeoutError(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === "TimeoutError" || error.name === "AbortError")
  );
}

/**
 * 工具 execute 顶层 try/catch 统一兜底：
 * - 完整原始异常仅记录在服务端日志，不暴露堆栈、URL 或 API Key
 * - 返回结构化中文错误对象给大模型，并标记 retryable: false 防止死循环重试，
 *   让大模型如实向用户说明问题并给出建议
 */
export function createUnexpectedToolError(
  toolName: string,
  error: unknown,
  fallbackReason: string,
  suggestion: string
): ToolErrorFields {
  console.error(`[Tool:${toolName}] Unexpected execution error:`, error);

  const isTimeout = isTimeoutError(error);
  return {
    ok: false,
    errorCode: isTimeout ? "TIMEOUT" : "UNKNOWN_ERROR",
    reason: isTimeout ? "工具服务响应超时，请稍后再试" : fallbackReason,
    retryable: false,
    suggestion,
  };
}
