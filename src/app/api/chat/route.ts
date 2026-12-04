import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  isStepCount,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from "ai";
import { formatAIError } from "@/lib/ai/errors";
import { getChatModel } from "@/lib/ai/model";
import { buildTripPlannerSystemPrompt } from "@/lib/ai/prompts";
import {
  aiProviderSchema,
  DEFAULT_AI_PROVIDER,
  type AIProviderId,
} from "@/lib/ai/providers";
import { tripPlannerTools } from "@/lib/ai/tools";
import { isRequestAuthorized } from "@/lib/auth/access-code";

// 允许流式响应最长持续 60 秒（部署到 Vercel 等平台时避免默认 10s 超时）
export const maxDuration = 60;

// 多步工具调用上限：1 步 = 1 次大模型推理（同一步并发调多个工具只算 1 步）
// 留足空间给：查天气/多轮搜 POI -> 调用 createItinerary -> 最后输出简短文字导语
const MAX_TOOL_STEPS = 8;

const isDev = process.env.NODE_ENV === "development";

export async function POST(req: Request) {
  // 访问码鉴权强拦截：未解锁的请求直接拒绝，绝不消耗任何大模型或第三方 API 额度
  if (!isRequestAuthorized(req)) {
    return new Response("请先输入访问码解锁后再使用 AI 对话功能", {
      status: 401,
    });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return new Response("请求体必须是合法的 JSON", { status: 400 });
  }

  const payload = body as { messages?: UIMessage[]; provider?: unknown };
  const messages = payload?.messages;
  if (!Array.isArray(messages)) {
    return new Response("请求体缺少有效的 messages 数组", { status: 400 });
  }

  // 白名单校验前端传来的模型提供商，未传时默认使用 Google Gemini 免费层
  let provider: AIProviderId = DEFAULT_AI_PROVIDER;
  if (payload?.provider !== undefined) {
    const parsedProvider = aiProviderSchema.safeParse(payload.provider);
    if (!parsedProvider.success) {
      return new Response("不支持的模型选项，仅支持 gemini 或 deepseek", {
        status: 400,
      });
    }
    provider = parsedProvider.data;
  }

  try {
    const model = getChatModel(provider);
    const modelMessages = await convertToModelMessages(messages);

    const result = streamText({
      model,
      system: buildTripPlannerSystemPrompt(),
      messages: modelMessages,
      tools: tripPlannerTools,
      // 最多允许 8 步（例如：查天气 + 多轮搜 POI -> 调用 createItinerary -> 简短文字导语），防止模型无限调用工具
      stopWhen: isStepCount(MAX_TOOL_STEPS),
      // 到达最后一步时自动禁用全部工具，强制模型用自然语言向用户总结当前已知信息并如实说明情况，避免静默截断
      prepareStep: ({ stepNumber }) => {
        if (stepNumber >= MAX_TOOL_STEPS - 1) {
          return { activeTools: [] };
        }
        return undefined;
      },
      // 透传浏览器请求的中止信号：用户点击“停止生成”或关闭页面时，立即终止后续多步循环，避免后台白烧 Token
      abortSignal: req.signal,
      onStepEnd: ({ stepNumber, finishReason, toolCalls, usage }) => {
        if (!isDev) return;
        const calledTools = toolCalls.map((call) => call.toolName);
        console.info(
          `[AI Step ${stepNumber + 1}] finishReason=${finishReason} tools=${JSON.stringify(calledTools)} tokens(in=${usage.inputTokens ?? "?"}, out=${usage.outputTokens ?? "?"})`
        );
      },
      onEnd: ({ steps, finishReason, stoppedBy, totalUsage }) => {
        if (steps.length >= MAX_TOOL_STEPS) {
          console.warn(
            `[AI Step Limit] Reached max tool steps (${MAX_TOOL_STEPS}), finishReason=${finishReason}`
          );
        }
        if (!isDev) return;
        console.info(
          `[AI End] provider=${provider} steps=${steps.length} finishReason=${finishReason} stoppedBy=${stoppedBy ?? "unknown"} totalTokens(in=${totalUsage.inputTokens ?? "?"}, out=${totalUsage.outputTokens ?? "?"})`
        );
      },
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
