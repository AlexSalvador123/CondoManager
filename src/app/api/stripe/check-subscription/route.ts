import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { checkAndEnforcePlanExpiry } from "@/lib/plan-expiry";

/**
 * GET /api/stripe/check-subscription
 * Verifica o estado da subscrição do utilizador.
 * Se expirada, faz downgrade automático para FREE.
 * Retorna o plano efetivo.
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
    }

    const plan = await checkAndEnforcePlanExpiry(session.user.id);

    return NextResponse.json({ plan });
  } catch (error) {
    console.error("[CHECK_SUBSCRIPTION]", error);
    return NextResponse.json(
      { error: "Erro ao verificar subscrição" },
      { status: 500 }
    );
  }
}
