import { tool } from "ai";
import {
  createUnexpectedToolError,
  type ToolErrorFields,
} from "@/lib/ai/tools/errors";
import {
  itineraryItemTypeSchema,
  itinerarySchema,
  type Coordinates,
  type Itinerary,
  type ItineraryItemType,
} from "@/lib/schemas/itinerary";

export interface CreateItinerarySummary {
  totalDays: number;
  totalItems: number;
  totalEstimatedCost: number;
}

export interface CreateItineraryResult {
  ok: true;
  itinerary: Itinerary;
  summary: CreateItinerarySummary;
  generatedAt: string;
}

export type CreateItineraryError = ToolErrorFields;

export type CreateItineraryToolResult =
  | CreateItineraryResult
  | CreateItineraryError;

function cleanOptionalText(value?: string | null): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

function safeCost(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return 0;
  }
  return Math.round(value * 100) / 100;
}

function safeCoordinates(value: unknown): Coordinates | undefined {
  if (!value || typeof value !== "object") return undefined;
  const { lng, lat } = value as { lng?: unknown; lat?: unknown };
  if (
    typeof lng !== "number" ||
    typeof lat !== "number" ||
    !Number.isFinite(lng) ||
    !Number.isFinite(lat) ||
    lng < -180 ||
    lng > 180 ||
    lat < -90 ||
    lat > 90
  ) {
    return undefined;
  }
  return { lng, lat };
}

function safeItemType(value: unknown): ItineraryItemType {
  const parsed = itineraryItemTypeSchema.safeParse(value);
  return parsed.success ? parsed.data : "other";
}

/**
 * 对大模型生成的结构化行程做服务端归一化与统计汇总：
 * 1. 清洗大模型可能传入的 null、空字符串或非法数字，确保输出给前端的数据干净一致
 * 2. 确保 days[].day 序号从 1 连续递增，未知 type 兜底为 other
 * 3. 确保 totalDays 与 days.length 一致，避免前后字段矛盾
 * 4. 计算总节点数与人均预估总费用，减轻前端重复计算负担
 */
export function normalizeItinerary(raw: Itinerary): CreateItineraryResult {
  const rawDays = Array.isArray(raw.days) ? raw.days : [];

  const normalizedDays = rawDays.map((day, index) => {
    const rawItems = Array.isArray(day?.items) ? day.items : [];
    const weatherSummary = cleanOptionalText(day?.weather?.summary);

    return {
      day: index + 1,
      date: cleanOptionalText(day?.date),
      theme: cleanOptionalText(day?.theme) ?? `第 ${index + 1} 天行程`,
      weather: weatherSummary
        ? {
            summary: weatherSummary,
            tempMin:
              typeof day?.weather?.tempMin === "number" &&
              Number.isFinite(day.weather.tempMin)
                ? day.weather.tempMin
                : undefined,
            tempMax:
              typeof day?.weather?.tempMax === "number" &&
              Number.isFinite(day.weather.tempMax)
                ? day.weather.tempMax
                : undefined,
            advice: cleanOptionalText(day?.weather?.advice),
          }
        : undefined,
      items: rawItems.map((item) => ({
        timeSlot: cleanOptionalText(item?.timeSlot) ?? "时间待定",
        location: cleanOptionalText(item?.location) ?? "未命名地点",
        type: safeItemType(item?.type),
        coordinates: safeCoordinates(item?.coordinates),
        duration: cleanOptionalText(item?.duration) ?? "时长待定",
        cost: safeCost(item?.cost),
        tips: cleanOptionalText(item?.tips),
      })),
    };
  });

  const normalizedItinerary: Itinerary = {
    title: cleanOptionalText(raw.title) ?? "定制旅行行程",
    city: cleanOptionalText(raw.city) ?? "目的地待定",
    totalDays: normalizedDays.length,
    days: normalizedDays,
  };

  let totalItems = 0;
  let totalCost = 0;

  for (const day of normalizedDays) {
    totalItems += day.items.length;
    for (const item of day.items) {
      totalCost += item.cost;
    }
  }

  return {
    ok: true,
    itinerary: normalizedItinerary,
    summary: {
      totalDays: normalizedDays.length,
      totalItems,
      totalEstimatedCost: Math.round(totalCost * 100) / 100,
    },
    generatedAt: new Date().toISOString(),
  };
}

export const createItineraryTool = tool({
  description:
    "生成并输出结构化的完整每日旅行行程（包含标题、城市、天数、每日主题与天气、按时间排列的景点/餐饮/交通/住宿节点、GCJ-02 经纬度、停留时间、费用和小贴士）。仅在已收集齐用户的目的地、天数、预算和偏好（或用户明确表示由你决定），或者用户要求修改已有行程时调用；如果信息不足需继续追问，或用户仅咨询单个景点/天气，请勿调用。",
  inputSchema: itinerarySchema,
  execute: async (input): Promise<CreateItineraryToolResult> => {
    try {
      const normalized = normalizeItinerary(input);
      if (normalized.itinerary.days.length === 0) {
        return {
          ok: false,
          errorCode: "UNKNOWN_ERROR",
          reason: "生成的行程缺少有效的每日安排",
          retryable: false,
          suggestion:
            "请如实告知用户本次结构化行程生成不完整，并请用户确认目的地与天数后重试",
        };
      }
      return normalized;
    } catch (error) {
      return createUnexpectedToolError(
        "createItinerary",
        error,
        "结构化行程整理失败，请稍后重试",
        "请如实告知用户结构化行程卡片暂时生成失败，可用简洁文字先给出要点并提示用户稍后重试"
      );
    }
  },
});
