import { APICallError } from "ai";

/**
 * 将服务端 AI 调用异常翻译为安全、易懂的中文提示。
 * 原始错误只记录在服务端日志，绝不把堆栈或 Key 暴露到前端。
 */
export function formatAIError(error: unknown): string {
  console.error("[AI Chat Error]", error);

  if (APICallError.isInstance(error)) {
    const status = error.statusCode;

    if (status === 401 || status === 403) {
      return "DeepSeek API Key 无效或已过期，请检查服务端 .env.local 中的 DEEPSEEK_API_KEY";
    }
    if (status === 402) {
      return "DeepSeek 账户余额不足，请检查账号额度后重试";
    }
    if (status === 429) {
      return "请求过于频繁，触发了模型限流，请稍后再试";
    }
    if (status && status >= 500) {
      return "DeepSeek 服务暂时不可用，请稍后重试";
    }
  }

  if (error instanceof Error) {
    const msg = error.message;

    if (msg.includes("DEEPSEEK_API_KEY")) {
      return "服务端未配置 DEEPSEEK_API_KEY，请检查 .env.local 并重启服务";
    }

    if (
      /fetch failed|enotfound|econnrefused|etimedout|network|socket/i.test(msg)
    ) {
      return "服务端无法连接到 DeepSeek 接口，请检查网络或代理设置";
    }
  }

  return "生成回复时出现异常，请稍后重试";
}
