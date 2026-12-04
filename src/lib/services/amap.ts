import {
  isTimeoutError,
  type ToolErrorCode,
  type ToolErrorFields,
} from "@/lib/ai/tools/errors";

/**
 * 高德开放平台 Web 服务 - POI 搜索模块（仅限 Server / Route Handler 使用）
 *
 * 接口文档：搜索 POI 2.0（v5）关键字搜索
 * GET https://restapi.amap.com/v5/place/text
 * - 必须使用 AMAP_WEB_SERVICE_KEY（Web 服务 Key，与前端地图 JS Key 不同）
 * - 通过 show_fields=business 获取评分（rating）
 * - 返回的经纬度为 GCJ-02（火星坐标系），格式为 "lng,lat"，清洗为 { lng, lat }
 * - 所有错误均通过白名单映射为脱敏中文，绝不暴露含 key 的请求 URL 或原始英文报错
 */

export interface PoiLocation {
  lng: number;
  lat: number;
}

export interface PoiItem {
  id: string;
  name: string;
  address: string;
  location: PoiLocation | null;
  rating: number | null;
  category: string;
}

export interface PoiSearchSuccess {
  ok: true;
  city: string;
  keyword: string;
  count: number;
  pois: PoiItem[];
}

export interface PoiSearchError extends ToolErrorFields {
  city: string;
  keyword: string;
}

export type PoiSearchResult = PoiSearchSuccess | PoiSearchError;

interface AmapPoiRawItem {
  id?: string;
  name?: string;
  type?: string;
  address?: string | string[];
  location?: string;
  cityname?: string;
  adname?: string;
  business?: {
    rating?: string | number;
  };
}

interface AmapPoiV5Response {
  status: string;
  info?: string;
  infocode?: string;
  count?: string;
  pois?: AmapPoiRawItem[];
}

export interface SearchAmapPoiParams {
  city: string;
  keyword: string;
  limit?: number;
}

const AMAP_POI_V5_ENDPOINT = "https://restapi.amap.com/v5/place/text";
const REQUEST_TIMEOUT_MS = 8000;
const DEFAULT_LIMIT = 5;
const MAX_LIMIT = 8;

const AMAP_CONFIG_INFOCODES = new Set(["10001", "10002", "10009", "10010"]);
const AMAP_RATE_LIMIT_INFOCODES = new Set([
  "10003",
  "10004",
  "10019",
  "10020",
  "10021",
]);

function mapAmapInfocode(infocode?: string): {
  errorCode: ToolErrorCode;
  reason: string;
  retryable: boolean;
} {
  if (infocode && AMAP_CONFIG_INFOCODES.has(infocode)) {
    return {
      errorCode: "CONFIG_ERROR",
      reason: "地图搜索服务配置异常，暂无法查询地点",
      retryable: false,
    };
  }
  if (infocode && AMAP_RATE_LIMIT_INFOCODES.has(infocode)) {
    return {
      errorCode: "RATE_LIMITED",
      reason: "地图搜索请求过于频繁，请稍后再试",
      retryable: false,
    };
  }
  return {
    errorCode: "SERVICE_UNAVAILABLE",
    reason: "地图搜索服务暂时不可用，请稍后重试",
    retryable: false,
  };
}

function parseLocation(raw?: string): PoiLocation | null {
  if (!raw || typeof raw !== "string") return null;
  const parts = raw.split(",");
  if (parts.length !== 2) return null;

  const lng = Number(parts[0].trim());
  const lat = Number(parts[1].trim());
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) {
    return null;
  }

  return { lng, lat };
}

function parseRating(raw?: string | number): number | null {
  if (raw === undefined || raw === null) return null;
  if (typeof raw === "number") {
    return Number.isFinite(raw) && raw > 0 ? raw : null;
  }
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const num = Number(trimmed);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function parseAddress(item: AmapPoiRawItem): string {
  const rawAddress = Array.isArray(item.address)
    ? item.address.filter(Boolean).join(" ")
    : typeof item.address === "string"
      ? item.address.trim()
      : "";

  if (rawAddress) {
    return rawAddress;
  }

  const fallback = [item.cityname, item.adname].filter(Boolean).join("");
  return fallback || "暂无详细地址";
}

function clampLimit(limit?: number): number {
  if (typeof limit !== "number" || !Number.isFinite(limit)) {
    return DEFAULT_LIMIT;
  }
  return Math.min(Math.max(Math.trunc(limit), 1), MAX_LIMIT);
}

export async function searchAmapPoi({
  city,
  keyword,
  limit,
}: SearchAmapPoiParams): Promise<PoiSearchResult> {
  const apiKey = process.env.AMAP_WEB_SERVICE_KEY?.trim();
  if (!apiKey) {
    console.error("[Amap] Missing server env var (AMAP_WEB_SERVICE_KEY)");
    return {
      ok: false,
      errorCode: "CONFIG_ERROR",
      city,
      keyword,
      reason: "地图搜索服务尚未配置完成，暂无法查询地点",
      retryable: false,
      suggestion: "请如实告知用户当前地点搜索暂不可用，切勿编造店铺名或评分",
    };
  }

  const pageSize = clampLimit(limit);

  try {
    const url = new URL(AMAP_POI_V5_ENDPOINT);
    url.searchParams.set("key", apiKey);
    url.searchParams.set("keywords", keyword);
    url.searchParams.set("region", city);
    url.searchParams.set("city_limit", "true");
    url.searchParams.set("page_size", String(pageSize));
    url.searchParams.set("page_num", "1");
    url.searchParams.set("show_fields", "business");

    const response = await fetch(url.toString(), {
      method: "GET",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });

    if (!response.ok) {
      console.error("[Amap] POI HTTP error", {
        status: response.status,
        city,
        keyword,
      });
      return {
        ok: false,
        errorCode:
          response.status === 429 ? "RATE_LIMITED" : "SERVICE_UNAVAILABLE",
        city,
        keyword,
        reason:
          response.status === 429
            ? "地图搜索请求过于频繁，请稍后再试"
            : "地图搜索服务暂时不可用，请稍后重试",
        retryable: false,
      };
    }

    const data = (await response.json()) as AmapPoiV5Response;

    if (data.status !== "1") {
      console.error("[Amap] POI business error", {
        infocode: data.infocode,
        info: data.info,
        city,
        keyword,
      });
      return {
        ok: false,
        city,
        keyword,
        ...mapAmapInfocode(data.infocode),
      };
    }

    const rawPois = data.pois ?? [];
    const pois: PoiItem[] = rawPois
      .filter((item) => Boolean(item.name?.trim()))
      .slice(0, pageSize)
      .map((item, index) => ({
        id: item.id || `${city}-${keyword}-${index}`,
        name: item.name!.trim(),
        address: parseAddress(item),
        location: parseLocation(item.location),
        rating: parseRating(item.business?.rating),
        category: item.type?.split(";")[0] ?? "",
      }));

    if (pois.length === 0) {
      return {
        ok: false,
        errorCode: "NO_RESULTS",
        city,
        keyword,
        reason: `在“${city}”未搜索到与“${keyword}”相关的地点`,
        retryable: true,
        suggestion:
          "可尝试换一个更通用的关键词重试一次；若城市名本身有误或仍无结果，请如实告知用户并请其确认",
      };
    }

    return {
      ok: true,
      city,
      keyword,
      count: pois.length,
      pois,
    };
  } catch (error) {
    const timedOut = isTimeoutError(error);
    // 注意：仅记录脱敏诊断信息，绝不打印含 key 参数的完整 URL
    console.error("[Amap] POI request failed", {
      city,
      keyword,
      kind: timedOut ? "timeout" : "network",
      errorName: error instanceof Error ? error.name : "unknown",
    });

    return {
      ok: false,
      errorCode: timedOut ? "TIMEOUT" : "NETWORK_ERROR",
      city,
      keyword,
      reason: timedOut
        ? "地图搜索服务响应超时，请稍后重试"
        : "搜索地点时发生网络异常，请稍后重试",
      retryable: false,
      suggestion: "请如实告知用户当前地点搜索遇到网络问题，切勿编造店名或评分",
    };
  }
}
