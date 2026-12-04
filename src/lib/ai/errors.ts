import {
  APICallError,
  InvalidToolInputError,
  TypeValidationError,
} from "ai";

/**
 * 将服务端 AI 调用异常翻译为安全、易懂的中文提示。
 * 原始错误只记录在服务端日志，绝不把堆栈或 Key 暴露到前端。
 */
export function formatAIError(error: unknown): string {
  console.error("[AI Chat Error]", error);

  if (APICallError.isInstance(error)) {
    const status = error.statusCode;

    if (status === 401 || status === 403) {
      return "大模型 API Key 无效、已过期或无权限，请检查服务端 .env.local 中对应模型的 Key 配置";
    }
    if (status === 402) {
      return "模型账户余额不足，请检查账号额度或切换为 Gemini 免费层后重试";
    }
    if (status === 429) {
      return "请求过于频繁或触发免费层限流，请稍等片刻再试，或临时切换另一个模型";
    }
    if (status && status >= 500) {
      return "大模型服务暂时不可用，请稍后再试或切换另一个模型";
    }
  }

  if (
    InvalidToolInputError.isInstance(error) ||
    TypeValidationError.isInstance(error)
  ) {
    return "行程数据格式校验未通过，AI 正在尝试自动修正，如未自动恢复请重试";
  }

  if (error instanceof Error) {
    const msg = error.message;

    if (
      msg.includes("GOOGLE_GENERATIVE_AI_API_KEY") ||
      msg.includes("GEMINI_API_KEY")
    ) {
      return "服务端未配置 GOOGLE_GENERATIVE_AI_API_KEY，请检查 .env.local 并重启服务";
    }

    if (msg.includes("DEEPSEEK_API_KEY")) {
      return "服务端未配置 DEEPSEEK_API_KEY，请检查 .env.local 并重启服务";
    }

    if (
      /fetch failed|enotfound|econnrefused|etimedout|network|socket/i.test(msg)
    ) {
      return "服务端无法连接到大模型接口，请检查网络或代理设置（使用 Gemini 时需确保服务端可访问 Google API）";
    }
  }

  return "生成回复时出现异常，请稍后重试";
}
