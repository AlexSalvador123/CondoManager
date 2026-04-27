// ============================================
// Verificação de subscrição e expiração de plano
// ============================================

import { prisma } from "@/lib/prisma";

/**
 * Verifica o estado do plano de um utilizador.
 * Se o plano PRO expirou, reverte automaticamente para FREE na BD.
 * Retorna o plano efetivo.
 */
export async function checkAndEnforcePlanExpiry(
  userId: string
): Promise<"FREE" | "PRO"> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      plan: true,
      planExpiresAt: true,
      stripeSubscriptionId: true,
      stripeCustomerId: true,
    },
  });

  if (!user) return "FREE";

  // Se não é PRO, nada a fazer
  if (user.plan !== "PRO") return "FREE";

  // Se é PRO e tem data de expiração no passado → downgrade
  if (user.planExpiresAt && new Date(user.planExpiresAt) < new Date()) {
    console.log(
      `[PLAN_EXPIRY] Plano PRO expirado para utilizador ${userId}. A reverter para FREE.`
    );

    await prisma.user.update({
      where: { id: userId },
      data: {
        plan: "FREE",
        billingCycle: null,
        planExpiresAt: null,
        stripeSubscriptionId: null,
        // Mantém stripeCustomerId para o utilizador poder reativar facilmente
      },
    });

    return "FREE";
  }

  return "PRO";
}
