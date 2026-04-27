// ============================================
// Plan guard — cliente (usa session)
// ============================================

import { type PlanType, type PlanLimits, PLAN_LIMITS, PLAN_LABELS } from "@/types/plans";

/**
 * Verifica se o plano tem acesso a uma feature booleana
 */
export function canAccessFeature(
  plan: PlanType,
  feature: keyof PlanLimits
): boolean {
  const limits = PLAN_LIMITS[plan];
  const value = limits[feature];
  if (typeof value === "boolean") return value;
  // Para limites numéricos, retorna true se > 0
  if (typeof value === "number") return value > 0;
  return true;
}

/**
 * Verifica se atingiu o limite de um recurso
 */
export function hasReachedLimit(
  plan: PlanType,
  resource: keyof PlanLimits,
  currentCount: number
): boolean {
  const limit = PLAN_LIMITS[plan][resource];
  if (typeof limit !== "number") return false;
  return currentCount >= limit;
}

/**
 * Retorna o limite de um recurso para o plano
 */
export function getLimit(plan: PlanType, resource: keyof PlanLimits): number {
  const limit = PLAN_LIMITS[plan][resource];
  return typeof limit === "number" ? limit : 0;
}

/**
 * Mensagem de upgrade em PT-PT
 */
export function getUpgradeMessage(feature: string): string {
  return `Esta funcionalidade requer o plano Pro. Faça upgrade para desbloquear ${feature}.`;
}

/**
 * Mensagem de limite atingido em PT-PT
 */
export function getLimitMessage(
  plan: PlanType,
  resource: string,
  limit: number
): string {
  if (plan === "FREE") {
    return `Atingiu o limite de ${limit} ${resource} no plano ${PLAN_LABELS[plan]}. Faça upgrade para o Pro.`;
  }
  return `Atingiu o limite de ${limit} ${resource} no plano ${PLAN_LABELS[plan]}.`;
}
