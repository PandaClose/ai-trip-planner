import { tool } from "ai";
import { z } from "zod";
import { createUnexpectedToolError } from "@/lib/ai/tools/errors";
import { searchAmapPoi, type PoiSearchResult } from "@/lib/services/amap";

export const searchPoiInputSchema = z.object({
  city: z
    .string()
    .trim()
    .min(1, "城市名不能为空")
    .describe("目标城市名称，例如：成都、杭州、北京、三亚"),
  keyword: z
    .string()
    .trim()
    .min(1, "搜索关键词不能为空")
    .describe(
      "要搜索的景点、美食、商圈或酒店关键词，例如：大熊猫基地、火锅、西湖 杭帮菜、博物馆"
    ),
  limit: z
    .number()
    .int()
    .min(1)
    .max(8)
    .optional()
    .describe("最多返回的地点数量，默认 5 条，最多 8 条"),
});

export const searchPoiTool = tool({
  description:
    "通过高德地图搜索指定城市的真实景点、餐厅、商圈或酒店（POI），返回真实名称、详细地址、GCJ-02 经纬度与评分。当用户需要推荐具体景点/美食/住宿，或生成详细每日行程需要确认真实地点与位置时调用。",
  inputSchema: searchPoiInputSchema,
  execute: async ({ city, keyword, limit }): Promise<PoiSearchResult> => {
    try {
      return await searchAmapPoi({ city, keyword, limit });
    } catch (error) {
      return {
        ...createUnexpectedToolError(
          "searchPOI",
          error,
          "地点搜索服务暂时不可用，无法查询高德真实地点",
          "请如实告知用户暂时无法搜索实时地点，不要编造不存在的店铺名、地址、评分或经纬度"
        ),
        city,
        keyword,
      };
    }
  },
});
