import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from "ai";
import { formatAIError } from "@/lib/ai/errors";
import { getChatModel } from "@/lib/ai/model";
import { TRIP_PLANNER_SYSTEM_PROMPT } from "@/lib/ai/prompts";

// 允许流式响应最长持续 60 秒（部署到 Vercel 等平台时避免默认 10s 超时）
export const maxDuration = 60;

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return new Response("请求体必须是合法的 JSON", { status: 400 });
  }

  const messages = (body as { messages?: UIMessage[] })?.messages;
  if (!Array.isArray(messages)) {
    return new Response("请求体缺少有效的 messages 数组", { status: 400 });
  }

  try {
    const model = getChatModel();
    const modelMessages = await convertToModelMessages(messages);

    const result = streamText({
      model,
      system: TRIP_PLANNER_SYSTEM_PROMPT,
      messages: modelMessages,
    });

    return createUIMessageStreamResponse({
      stream: toUIMessageStream({
        stream: result.stream,
        // 拦截流建立之后的异步错误（如 DeepSeek 返回 401 Key 错误 / 429 限流）
        onError: formatAIError,
      }),
    });
  } catch (error) {
    // 拦截建流前的同步错误（如未配置 DEEPSEEK_API_KEY）
    return new Response(formatAIError(error), { status: 500 });
  }
}
