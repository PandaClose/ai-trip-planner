import type { CreateItineraryResult } from "@/lib/ai/tools/itinerary";
import type { TripPlannerUIMessage } from "@/lib/ai/types";

export interface ItineraryWorkspaceState {
  /** 最新一份已完成的结构化行程结果 */
  latestResult: CreateItineraryResult | null;
  /** 当前是否正在生成或更新结构化行程 */
  isGenerating: boolean;
  /** 参数已就绪时的行程标题预览 */
  generatingTitle: string | null;
}

/**
 * 运行时结构防线：确保提取出的 tool output 至少包含有效的 itinerary 与非空 days 数组，
 * 避免损坏数据或旧版缓存直接流进 React 组件树。
 */
function isUsableItineraryResult(
  value: unknown
): value is CreateItineraryResult {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<CreateItineraryResult>;
  return (
    candidate.ok === true &&
    Boolean(candidate.itinerary) &&
    typeof candidate.itinerary === "object" &&
    Array.isArray(candidate.itinerary?.days) &&
    candidate.itinerary.days.length > 0
  );
}

/**
 * 从多轮对话 messages 中派生最新行程状态（纯函数，无副作用）：
 * - 从后往前扫描，自动获取最新一版已完成的 createItinerary 结果（支持用户多轮微调）
 * - 同时感知是否正在流式生成中，便于右侧面板在“二次修改”时保留旧行程并展示轻量更新提示
 */
export function extractLatestItinerary(
  messages: TripPlannerUIMessage[]
): ItineraryWorkspaceState {
  let latestResult: CreateItineraryResult | null = null;
  let isGenerating = false;
  let generatingTitle: string | null = null;

  if (!Array.isArray(messages)) {
    return { latestResult, isGenerating, generatingTitle };
  }

  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i];
    if (message?.role !== "assistant" || !Array.isArray(message.parts)) {
      continue;
    }

    for (let j = message.parts.length - 1; j >= 0; j--) {
      const part = message.parts[j];
      if (part?.type !== "tool-createItinerary") continue;

      if (
        !isGenerating &&
        (part.state === "input-streaming" || part.state === "input-available")
      ) {
        isGenerating = true;
        if (part.state === "input-available") {
          const title = part.input?.title?.trim();
          generatingTitle = title || null;
        }
      }

      if (
        !latestResult &&
        part.state === "output-available" &&
        isUsableItineraryResult(part.output)
      ) {
        latestResult = part.output;
      }

      if (latestResult && isGenerating) {
        return { latestResult, isGenerating, generatingTitle };
      }
    }
  }

  return { latestResult, isGenerating, generatingTitle };
}
