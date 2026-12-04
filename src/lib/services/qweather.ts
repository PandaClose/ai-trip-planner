import {
  isTimeoutError,
  type ToolErrorCode,
  type ToolErrorFields,
} from "@/lib/ai/tools/errors";

/**
 * 和风天气服务端查询模块（仅限 Server / Route Handler 使用）
 *
 * 流程：
 * 1. 调用 GeoAPI（/geo/v2/city/lookup）用城市名换取 locationId
 * 2. 调用 7 天每日预报接口（/v7/weather/7d）获取天气列表
 * 3. 按目标日期筛选并清洗为精简结构，控制传给大模型的 Token 体积
 * 4. 所有错误均通过白名单映射为脱敏中文，内部细节仅记服务端日志
 */

export interface WeatherForecast {
  ok: true;
  city: string;
  adm1: string;
  date: string;
  weatherDay: string;
  weatherNight: string;
  tempMin: string;
  tempMax: string;
  precip: string;
  humidity: string;
  windDirDay: string;
  windScaleDay: string;
  uvIndex: string;
}

export interface WeatherQueryError extends ToolErrorFields {
  city: string;
  date: string;
  availableDates?: string[];
}

export type WeatherQueryResult = WeatherForecast | WeatherQueryError;

interface QWeatherGeoResponse {
  code: string;
  location?: Array<{
    id: string;
    name: string;
    adm1?: string;
    adm2?: string;
  }>;
}

interface QWeatherDailyResponse {
  code: string;
  daily?: Array<{
    fxDate: string;
    tempMax: string;
    tempMin: string;
    textDay: string;
    textNight: string;
    windDirDay: string;
    windScaleDay: string;
    humidity: string;
    precip: string;
    uvIndex: string;
  }>;
}

const REQUEST_TIMEOUT_MS = 8000;

function getQWeatherConfig(): { apiKey: string; baseUrl: string } | null {
  const apiKey = process.env.QWEATHER_API_KEY?.trim();
  const rawHost = process.env.QWEATHER_API_HOST?.trim();

  if (!apiKey || !rawHost) {
    return null;
  }

  const normalizedHost = rawHost.replace(/\/+$/, "");
  const baseUrl = /^https?:\/\//.test(normalizedHost)
    ? normalizedHost
    : `https://${normalizedHost}`;

  return { apiKey, baseUrl };
}

function mapQWeatherHttpError(status: number): {
  errorCode: ToolErrorCode;
  reason: string;
  retryable: boolean;
} {
  if (status === 401 || status === 403) {
    return {
      errorCode: "CONFIG_ERROR",
      reason: "天气服务鉴权异常，暂无法查询实时天气",
      retryable: false,
    };
  }
  if (status === 429) {
    return {
      errorCode: "RATE_LIMITED",
      reason: "天气查询请求过于频繁，请稍后再试",
      retryable: false,
    };
  }
  return {
    errorCode: "SERVICE_UNAVAILABLE",
    reason: "天气服务暂时不可用，请稍后重试",
    retryable: true,
  };
}

function mapQWeatherBizCode(
  code: string,
  stage: "geo" | "forecast",
  city: string
): {
  errorCode: ToolErrorCode;
  reason: string;
  retryable: boolean;
  suggestion?: string;
} {
  if (code === "404" && stage === "geo") {
    return {
      errorCode: "CITY_NOT_FOUND",
      reason: `未找到城市“${city}”，请确认城市名称是否准确`,
      retryable: false,
      suggestion:
        "如果用户输入的是景点名、简称或可能有错别字，请向用户确认具体所属城市名称，不要重复查询同一个无效城市",
    };
  }
  if (code === "401" || code === "403") {
    return {
      errorCode: "CONFIG_ERROR",
      reason: "天气服务鉴权异常，暂无法查询实时天气",
      retryable: false,
    };
  }
  if (code === "429") {
    return {
      errorCode: "RATE_LIMITED",
      reason: "天气查询请求过于频繁，请稍后再试",
      retryable: false,
    };
  }
  return {
    errorCode: "SERVICE_UNAVAILABLE",
    reason: `暂时无法获取“${city}”的天气信息，请稍后重试`,
    retryable: false,
  };
}

async function fetchQWeatherJson<T>(
  url: string,
  apiKey: string
): Promise<{ status: number; data: T | null }> {
  const response = await fetch(url, {
    method: "GET",
    headers: {
      "X-QW-Api-Key": apiKey,
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    cache: "no-store",
  });

  if (!response.ok) {
    return { status: response.status, data: null };
  }

  const data = (await response.json()) as T;
  return { status: response.status, data };
}

export async function queryQWeatherByCityAndDate(
  city: string,
  date: string
): Promise<WeatherQueryResult> {
  const config = getQWeatherConfig();
  if (!config) {
    console.error("[QWeather] Missing server env vars (QWEATHER_API_KEY / QWEATHER_API_HOST)");
    return {
      ok: false,
      errorCode: "CONFIG_ERROR",
      city,
      date,
      reason: "天气服务尚未配置完成，暂无法查询实时天气",
      retryable: false,
      suggestion: "请如实告知用户当前天气服务暂不可用，切勿编造气温",
    };
  }

  try {
    // 1. 城市名 -> locationId（GeoAPI）
    const geoUrl = new URL("/geo/v2/city/lookup", config.baseUrl);
    geoUrl.searchParams.set("location", city);
    geoUrl.searchParams.set("lang", "zh");
    geoUrl.searchParams.set("number", "1");

    const geoRes = await fetchQWeatherJson<QWeatherGeoResponse>(
      geoUrl.toString(),
      config.apiKey
    );

    if (!geoRes.data) {
      console.error("[QWeather] GeoAPI HTTP error", {
        status: geoRes.status,
        city,
      });
      return {
        ok: false,
        city,
        date,
        ...mapQWeatherHttpError(geoRes.status),
      };
    }

    if (geoRes.data.code !== "200" || !geoRes.data.location?.length) {
      console.error("[QWeather] GeoAPI business error", {
        code: geoRes.data.code,
        city,
      });
      return {
        ok: false,
        city,
        date,
        ...mapQWeatherBizCode(geoRes.data.code, "geo", city),
      };
    }

    const matchedCity = geoRes.data.location[0];

    // 2. locationId -> 未来 7 天每日天气预报
    const forecastUrl = new URL("/v7/weather/7d", config.baseUrl);
    forecastUrl.searchParams.set("location", matchedCity.id);
    forecastUrl.searchParams.set("lang", "zh");

    const forecastRes = await fetchQWeatherJson<QWeatherDailyResponse>(
      forecastUrl.toString(),
      config.apiKey
    );

    if (!forecastRes.data) {
      console.error("[QWeather] Forecast HTTP error", {
        status: forecastRes.status,
        city: matchedCity.name,
      });
      return {
        ok: false,
        city: matchedCity.name,
        date,
        ...mapQWeatherHttpError(forecastRes.status),
      };
    }

    if (forecastRes.data.code !== "200" || !forecastRes.data.daily?.length) {
      console.error("[QWeather] Forecast business error", {
        code: forecastRes.data.code,
        city: matchedCity.name,
      });
      return {
        ok: false,
        city: matchedCity.name,
        date,
        ...mapQWeatherBizCode(forecastRes.data.code, "forecast", matchedCity.name),
      };
    }

    // 3. 按目标日期筛选并清洗返回字段
    const targetDay = forecastRes.data.daily.find(
      (item) => item.fxDate === date
    );

    if (!targetDay) {
      const availableDates = forecastRes.data.daily.map((item) => item.fxDate);
      return {
        ok: false,
        errorCode: "DATE_OUT_OF_RANGE",
        city: matchedCity.name,
        date,
        reason: `暂仅支持查询未来 7 天内的天气（当前可查范围：${availableDates[0]} 至 ${availableDates[availableDates.length - 1]}）`,
        retryable: false,
        suggestion:
          "请如实告知用户可查询的日期范围，切勿编造超出范围的具体气温，可建议临近出发前再查",
        availableDates,
      };
    }

    return {
      ok: true,
      city: matchedCity.name,
      adm1: matchedCity.adm1 ?? "",
      date: targetDay.fxDate,
      weatherDay: targetDay.textDay,
      weatherNight: targetDay.textNight,
      tempMin: targetDay.tempMin,
      tempMax: targetDay.tempMax,
      precip: targetDay.precip,
      humidity: targetDay.humidity,
      windDirDay: targetDay.windDirDay,
      windScaleDay: targetDay.windScaleDay,
      uvIndex: targetDay.uvIndex,
    };
  } catch (error) {
    const timedOut = isTimeoutError(error);
    console.error("[QWeather] Request failed", {
      city,
      date,
      kind: timedOut ? "timeout" : "network",
      errorName: error instanceof Error ? error.name : "unknown",
    });

    return {
      ok: false,
      errorCode: timedOut ? "TIMEOUT" : "NETWORK_ERROR",
      city,
      date,
      reason: timedOut
        ? "天气服务响应超时，请稍后重试"
        : "查询天气时发生网络异常，请稍后重试",
      retryable: false,
      suggestion: "请如实告知用户当前天气查询遇到网络问题，不要编造天气",
    };
  }
}
