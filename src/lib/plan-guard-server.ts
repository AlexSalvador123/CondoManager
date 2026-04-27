// ============================================
// Plan guard — servidor (usa Prisma direto)
// ============================================

import { type PlanType, type PlanLimits, PLAN_LIMITS } from "@/types/plans";
import { checkAndEnforcePlanExpiry } from "@/lib/plan-expiry";

/**
 * Busca o plano EFETIVO do utilizador na BD.
 * Se o plano é PRO mas planExpiresAt já passou, reverte para FREE.
 */
export async function getUserPlan(userId: string): Promise<PlanType> {
  return await checkAndEnforcePlanExpiry(userId);
}

/**
 * Verifica feature no servidor
 */
export async function serverCanAccessFeature(
  userId: string,
  feature: keyof PlanLimits
): Promise<boolean> {
  const plan = await getUserPlan(userId);
  const value = PLAN_LIMITS[plan][feature];
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value > 0;
  return true;
}

/**
 * Verifica limite no servidor
 */
export async function serverHasReachedLimit(
  userId: string,
  resource: keyof PlanLimits,
  currentCount: number
): Promise<boolean> {
  const plan = await getUserPlan(userId);
  const limit = PLAN_LIMITS[plan][resource];
  if (typeof limit !== "number") return false;
  return currentCount >= limit;
}

/**
 * Verifica limite e retorna resultado detalhado
 */
export async function checkResourceLimit(
  userId: string,
  resource: keyof PlanLimits,
  currentCount: number
): Promise<{ allowed: boolean; plan: PlanType; limit: number; current: number }> {
  const plan = await getUserPlan(userId);
  const limit = PLAN_LIMITS[plan][resource];
  const numLimit = typeof limit === "number" ? limit : Infinity;

  return {
    allowed: currentCount < numLimit,
    plan,
    limit: numLimit,
    current: currentCount,
  };
}

/**
 * Verifica feature e retorna resultado detalhado
 */
export async function checkFeatureAccess(
  userId: string,
  feature: keyof PlanLimits
): Promise<{ allowed: boolean; plan: PlanType }> {
  const plan = await getUserPlan(userId);
  const value = PLAN_LIMITS[plan][feature];
  const allowed = typeof value === "boolean" ? value : true;

  return { allowed, plan };
}
