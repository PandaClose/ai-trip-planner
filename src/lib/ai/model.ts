import { deepseek } from "@ai-sdk/deepseek";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import {
  DEFAULT_AI_PROVIDER,
  type AIProviderId,
} from "@/lib/ai/providers";

const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";
const DEFAULT_DEEPSEEK_MODEL = "deepseek-chat";

/**
 * 服务端模型工厂（仅限 Route Handler / Server 端调用）：
 * 所有 API Key 均只从服务端环境变量读取，绝不暴露到浏览器。
 */
export function getChatModel(provider: AIProviderId = DEFAULT_AI_PROVIDER) {
  if (provider === "gemini") {
    const apiKey =
      process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
      process.env.GEMINI_API_KEY?.trim();

    if (!apiKey) {
      throw new Error(
        "缺少服务端环境变量 GOOGLE_GENERATIVE_AI_API_KEY，请在 .env.local 中配置 Google Gemini API Key"
      );
    }

    const google = createGoogleGenerativeAI({ apiKey });
    const modelId = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
    return google(modelId);
  }

  const deepseekKey = process.env.DEEPSEEK_API_KEY?.trim();
  if (!deepseekKey) {
    throw new Error(
      "缺少服务端环境变量 DEEPSEEK_API_KEY，请在 .env.local 中配置 DeepSeek API Key"
    );
  }

  const modelId = process.env.DEEPSEEK_MODEL?.trim() || DEFAULT_DEEPSEEK_MODEL;
  return deepseek(modelId);
}
