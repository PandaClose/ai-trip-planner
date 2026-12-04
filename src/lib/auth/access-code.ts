import { createHmac, timingSafeEqual } from "node:crypto";

export const ACCESS_COOKIE_NAME = "trip_planner_access";
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 天
const TOKEN_SIGNING_PURPOSE = "ai-trip-planner:access-gate:v1";

/**
 * 读取服务端环境变量 ACCESS_CODE：
 * - 未配置或为空时返回空数组（本地开发默认不拦截）
 * - 支持用英文逗号配置多个访问码，例如：hire2026,friend888
 */
export function getConfiguredAccessCodes(): string[] {
  const raw = process.env.ACCESS_CODE?.trim();
  if (!raw) return [];

  return raw
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export function isAccessCodeEnabled(): boolean {
  return getConfiguredAccessCodes().length > 0;
}

function safeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/**
 * 生成基于访问码的 HMAC-SHA256 签名令牌（不把明文访问码存入 Cookie）。
 * 一旦服务端修改或删除了 ACCESS_CODE，旧令牌自动失效。
 */
export function createAccessToken(code: string): string {
  return createHmac("sha256", code)
    .update(TOKEN_SIGNING_PURPOSE)
    .digest("base64url");
}

/**
 * 校验用户输入的明文访问码，通过则返回匹配到的访问码，否则返回 null。
 */
export function matchAccessCode(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const codes = getConfiguredAccessCodes();
  for (const code of codes) {
    if (safeEqualString(trimmed, code)) {
      return code;
    }
  }
  return null;
}

/**
 * 校验 Cookie 中的签名令牌是否匹配当前有效的任意一个 ACCESS_CODE。
 */
export function verifyAccessToken(token: string | undefined): boolean {
  if (!token) return false;

  const codes = getConfiguredAccessCodes();
  for (const code of codes) {
    const expected = createAccessToken(code);
    if (safeEqualString(token, expected)) {
      return true;
    }
  }
  return false;
}

export function getCookieValue(
  cookieHeader: string | null,
  name: string
): string | undefined {
  if (!cookieHeader) return undefined;

  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const eqIndex = pair.indexOf("=");
    if (eqIndex === -1) continue;
    const key = pair.slice(0, eqIndex).trim();
    if (key === name) {
      return decodeURIComponent(pair.slice(eqIndex + 1).trim());
    }
  }
  return undefined;
}

/**
 * 判断本次服务端请求是否已通过访问码鉴权：
 * - 若未配置 ACCESS_CODE，直接放行
 * - 若已配置，则必须携带合法的 HttpOnly 签名 Cookie
 */
export function isRequestAuthorized(req: Request): boolean {
  if (!isAccessCodeEnabled()) return true;
  const token = getCookieValue(req.headers.get("cookie"), ACCESS_COOKIE_NAME);
  return verifyAccessToken(token);
}

export function buildAccessCookieHeader(token: string): string {
  const parts = [
    `${ACCESS_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    `Max-Age=${COOKIE_MAX_AGE_SECONDS}`,
    "HttpOnly",
    "SameSite=Lax",
  ];

  if (process.env.NODE_ENV === "production") {
    parts.push("Secure");
  }

  return parts.join("; ");
}
