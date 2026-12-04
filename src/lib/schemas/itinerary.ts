import { z } from "zod";

/**
 * 行程项类型枚举
 * 使用固定英文枚举值，便于前端映射图标与颜色标签，也便于大模型稳定输出
 */
export const itineraryItemTypeSchema = z
  .enum(["attraction", "food", "transport", "hotel", "shopping", "other"])
  .describe(
    "行程项类型：attraction(景点)、food(餐饮美食)、transport(交通)、hotel(住宿)、shopping(购物商圈)、other(其他)"
  );

/**
 * 地理坐标（与高德地图 GCJ-02 火星坐标系保持一致）
 */
export const coordinatesSchema = z
  .object({
    lng: z
      .number()
      .min(-180)
      .max(180)
      .describe("经度（GCJ-02 坐标系），例如成都宽窄巷子约为 104.053"),
    lat: z
      .number()
      .min(-90)
      .max(90)
      .describe("纬度（GCJ-02 坐标系），例如成都宽窄巷子约为 30.663"),
  })
  .describe("地点的 GCJ-02 经纬度坐标，用于在地图上打点");

/**
 * 单日天气摘要（对接和风天气返回数据或大模型归纳）
 */
export const itineraryWeatherSchema = z
  .object({
    summary: z
      .string()
      .trim()
      .min(1, "天气概况不能为空")
      .describe("当日天气概况，例如：晴、多云转小雨"),
    tempMin: z
      .number()
      .nullish()
      .describe("当日最低气温（摄氏度），例如 14"),
    tempMax: z
      .number()
      .nullish()
      .describe("当日最高气温（摄氏度），例如 25"),
    advice: z
      .string()
      .trim()
      .nullish()
      .describe("结合天气的穿衣或出行建议，例如：早晚温差大，建议带薄外套"),
  })
  .describe("当日天气信息；若超出预报范围或未查询到天气可省略");

/**
 * 单个行程节点（时间轴中的一项）
 */
export const itineraryItemSchema = z.object({
  timeSlot: z
    .string()
    .trim()
    .min(1, "时间段不能为空")
    .describe("时间段，建议使用 24 小时制区间，例如：09:00-11:30"),
  location: z
    .string()
    .trim()
    .min(1, "地点名称不能为空")
    .describe("具体地点名称，优先使用高德 POI 返回的真实名称"),
  type: itineraryItemTypeSchema,
  coordinates: coordinatesSchema
    .nullish()
    .describe("该地点的经纬度坐标；若为泛指活动或无法定位可省略"),
  duration: z
    .string()
    .trim()
    .min(1, "停留时间不能为空")
    .describe("建议停留或耗时时长，例如：约 2 小时、45 分钟"),
  cost: z
    .number()
    .min(0, "费用不能为负数")
    .describe("人均预估费用（人民币元），免费项目填 0"),
  tips: z
    .string()
    .trim()
    .nullish()
    .describe("实用小贴士，例如预约方式、避坑提示、交通或点菜建议"),
});

/**
 * 单日行程
 */
export const itineraryDaySchema = z.object({
  day: z
    .number()
    .int()
    .min(1, "天数序号必须从 1 开始")
    .describe("第几天，从 1 开始递增"),
  date: z
    .union([
      z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "日期格式需为 YYYY-MM-DD"),
      z.literal(""),
    ])
    .nullish()
    .describe("具体日期（YYYY-MM-DD），未指定出发日期时可省略"),
  theme: z
    .string()
    .trim()
    .min(1, "当日主题不能为空")
    .describe("当日行程主题，例如：古蜀文化与宽窄慢生活"),
  weather: itineraryWeatherSchema.nullish(),
  items: z
    .array(itineraryItemSchema)
    .min(1, "每日至少包含一个行程项")
    .describe("当日按时间先后排列的行程节点列表"),
});

/**
 * 完整行程规划（Itinerary）核心契约
 */
export const itinerarySchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "行程标题不能为空")
    .describe("行程主标题，例如：成都 3 日美食与古蜀文化深度游"),
  city: z
    .string()
    .trim()
    .min(1, "目的地城市不能为空")
    .describe("目的地城市名称，例如：成都"),
  totalDays: z
    .number()
    .int()
    .min(1, "行程天数至少为 1 天")
    .max(30, "单次行程规划最多支持 30 天")
    .describe("行程总天数，与 days 数组长度保持一致"),
  days: z
    .array(itineraryDaySchema)
    .min(1, "至少包含 1 天的行程安排")
    .describe("按天拆分的详细行程列表"),
});

export type ItineraryItemType = z.infer<typeof itineraryItemTypeSchema>;
export type Coordinates = z.infer<typeof coordinatesSchema>;
export type ItineraryWeather = z.infer<typeof itineraryWeatherSchema>;
export type ItineraryItem = z.infer<typeof itineraryItemSchema>;
export type ItineraryDay = z.infer<typeof itineraryDaySchema>;
export type Itinerary = z.infer<typeof itinerarySchema>;
