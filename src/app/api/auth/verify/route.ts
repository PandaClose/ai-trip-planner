import { z } from "zod";
import {
  buildAccessCookieHeader,
  createAccessToken,
  isAccessCodeEnabled,
  matchAccessCode,
} from "@/lib/auth/access-code";

const verifyBodySchema = z.object({
  code: z.string().trim().min(1, "请输入访问码"),
});

export async function POST(req: Request) {
  // 未开启访问码保护时直接返回成功
  if (!isAccessCodeEnabled()) {
    return Response.json({ ok: true });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json(
      { ok: false, message: "请求格式错误" },
      { status: 400 }
    );
  }

  const parsed = verifyBodySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { ok: false, message: "请输入有效的访问码" },
      { status: 400 }
    );
  }

  const matchedCode = matchAccessCode(parsed.data.code);
  if (!matchedCode) {
    return Response.json(
      { ok: false, message: "访问码不正确，请检查后重试" },
      { status: 401 }
    );
  }

  const token = createAccessToken(matchedCode);
  return Response.json(
    { ok: true },
    {
      status: 200,
      headers: {
        "Set-Cookie": buildAccessCookieHeader(token),
        "Cache-Control": "no-store",
      },
    }
  );
}
