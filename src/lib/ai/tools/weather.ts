import { tool } from "ai";
import { z } from "zod";
import { createUnexpectedToolError } from "@/lib/ai/tools/errors";
import {
  queryQWeatherByCityAndDate,
  type WeatherQueryResult,
} from "@/lib/services/qweather";

export const getWeatherInputSchema = z.object({
  city: z
    .string()
    .trim()
    .min(1, "城市名不能为空")
    .describe("需要查询天气的城市名称，例如：成都、杭州、北京、三亚"),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "日期格式必须为 YYYY-MM-DD")
    .describe(
      "需要查询的公历日期，格式必须为 YYYY-MM-DD（例如 2026-11-28）。若用户说“今天/明天/后天/本周末”，请结合系统提供的当前日期换算后再传入"
    ),
});

export const getWeatherTool = tool({
  description:
    "查询指定城市在指定日期（未来 7 天内）的真实天气预报（含白天/夜间天气、最高低温、降水量、湿度与风力）。当用户询问某地天气，或规划近期（7 天内）具体日期的行程时调用。",
  inputSchema: getWeatherInputSchema,
  execute: async ({ city, date }): Promise<WeatherQueryResult> => {
    try {
      return await queryQWeatherByCityAndDate(city, date);
    } catch (error) {
      return {
        ...createUnexpectedToolError(
          "getWeather",
          error,
          "天气查询服务暂时不可用，无法获取实时天气",
          "请如实告知用户暂时无法查询实时天气，不要编造气温，并可先按常规季节给出行参考"
        ),
        city,
        date,
      };
    }
  },
});
