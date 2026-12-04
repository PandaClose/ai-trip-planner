import { z } from "zod";

export const aiProviderSchema = z.enum(["gemini", "deepseek"]);

export type AIProviderId = z.infer<typeof aiProviderSchema>;

/** 默认使用 DeepSeek（国内直连稳定，中文旅行规划效果好） */
export const DEFAULT_AI_PROVIDER: AIProviderId = "deepseek";

export interface AIProviderMeta {
  id: AIProviderId;
  label: string;
  shortLabel: string;
  badge: string;
  defaultModel: string;
  description: string;
}

export const AI_PROVIDER_LIST: readonly AIProviderMeta[] = [
  {
    id: "gemini",
    label: "Gemini 2.5 Flash",
    shortLabel: "Gemini",
    badge: "免费",
    defaultModel: "gemini-2.5-flash",
    description: "Google Gemini 免费层，支持工具调用与结构化行程",
  },
  {
    id: "deepseek",
    label: "DeepSeek Chat",
    shortLabel: "DeepSeek",
    badge: "自费",
    defaultModel: "deepseek-chat",
    description: "中文旅行规划细腻自然，消耗 DeepSeek 账户额度",
  },
] as const;

export const AI_PROVIDER_META: Record<AIProviderId, AIProviderMeta> = {
  gemini: AI_PROVIDER_LIST[0],
  deepseek: AI_PROVIDER_LIST[1],
};
