// ============================================
// API: Forçar refresh do JWT cookie com plano atualizado da BD
// ============================================

import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { encode } from "next-auth/jwt";
import { cookies } from "next/headers";
import { checkAndEnforcePlanExpiry } from "@/lib/plan-expiry";

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Ler o plano atualizado da BD
  const plan = await checkAndEnforcePlanExpiry(session.user.id);

  // Reescrever o JWT cookie manualmente com o plano correto
  const token = {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    picture: session.user.image,
    plan,
    sub: session.user.id,
  };

  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Config error" }, { status: 500 });
  }

  const encoded = await encode({
    token,
    secret,
    salt: "authjs.session-token",
  });

  const cookieStore = await cookies();
  cookieStore.set("authjs.session-token", encoded, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 30 * 24 * 60 * 60, // 30 dias
  });

  return NextResponse.json({ plan });
}
