import {
  isAccessCodeEnabled,
  isRequestAuthorized,
} from "@/lib/auth/access-code";

export async function GET(req: Request) {
  const enabled = isAccessCodeEnabled();
  const unlocked = enabled ? isRequestAuthorized(req) : true;

  return Response.json(
    { enabled, unlocked },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
