import { deepseek } from "@ai-sdk/deepseek";

export function getChatModel() {
  if (!process.env.DEEPSEEK_API_KEY) {
    throw new Error("缺少服务端环境变量 DEEPSEEK_API_KEY，请检查 .env.local");
  }

  return deepseek("deepseek-chat");
}
