export interface SamplePromptItem {
  id: string;
  tag: string;
  title: string;
  prompt: string;
}

/**
 * 3 个精选示例问题：分别覆盖“完整工具闭环”“多轮追问”“多日亲子定制”三种核心场景
 */
export const SAMPLE_PROMPTS: readonly SamplePromptItem[] = [
  {
    id: "chengdu-full",
    tag: "天气 + POI + 时间轴",
    title: "成都 2 日美食与大熊猫",
    prompt: "明天去成都玩 2 天，人均预算 1500，喜欢地道美食和看大熊猫，节奏轻松一点",
  },
  {
    id: "hangzhou-followup",
    tag: "体验多轮追问",
    title: "只说目的地，让 AI 帮你理清",
    prompt: "下周想去杭州放松一下",
  },
  {
    id: "beijing-family",
    tag: "多日亲子定制",
    title: "北京 3 天 2 晚亲子慢游",
    prompt: "帮我规划北京 3 天 2 晚亲子游，预算 3500 元，偏好人文景点且不要太赶",
  },
] as const;
