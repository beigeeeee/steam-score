import { NextResponse } from "next/server";
import { z } from "zod";
import { clearSession, createSession } from "@/lib/auth/server";
import { landingPathForRole } from "@/lib/auth/roles";

const bodySchema = z.object({ idToken: z.string().min(1) });

export async function POST(req: Request) {
  const json = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  try {
    const user = await createSession(parsed.data.idToken);
    return NextResponse.json({
      role: user.role,
      redirectTo: landingPathForRole(user.role),
    });
  } catch (e) {
    console.error("[auth] createSession failed:", e);
    return NextResponse.json({ error: "Sign-in failed" }, { status: 401 });
  }
}

export async function DELETE() {
  await clearSession();
  return NextResponse.json({ ok: true });
}
