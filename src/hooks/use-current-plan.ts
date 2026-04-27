// ============================================
// Hook: useCurrentPlan
// ============================================

"use client";

import { useEffect, useCallback, useRef } from "react";
import { useSession } from "next-auth/react";
import { type PlanType, type PlanLimits, PLAN_LIMITS } from "@/types/plans";
import { canAccessFeature, hasReachedLimit, getLimit } from "@/lib/plan-guard";

export function useCurrentPlan() {
  const { data: session, status, update } = useSession();
  const plan: PlanType = session?.user?.plan ?? "FREE";
  const limits = PLAN_LIMITS[plan];
  const checkedRef = useRef(false);

  /**
   * Forçar refresh do plano na sessão.
   * Chama update() que dispara o JWT callback com trigger === "update",
   * que lê o plano atualizado da BD.
   */
  const refreshPlan = useCallback(() => update(), [update]);

  // Verificar expiração de plano no servidor quando a sessão carrega.
  // Se o plano na BD difere do da sessão (ex: expirou), atualizar a sessão client-side.
  // NÃO faz reload — apenas atualiza o estado React via update().
  useEffect(() => {
    if (status !== "authenticated" || checkedRef.current) return;
    checkedRef.current = true;

    fetch("/api/stripe/check-subscription")
      .then((res) => res.json())
      .then(async (data) => {
        if (data.plan && data.plan !== plan) {
          // Reescrever o JWT cookie com o plano correto da BD
          await fetch("/api/auth/refresh-session", { method: "POST" });
          // Reload para que toda a app use o cookie atualizado
          window.location.reload();
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  return {
    plan,
    limits,
    isPro: plan === "PRO",
    isFree: plan === "FREE",
    isLoading: status === "loading",

    /** Verifica se pode aceder a uma feature */
    can: (feature: keyof PlanLimits) => canAccessFeature(plan, feature),

    /** Verifica se atingiu o limite de um recurso */
    reachedLimit: (resource: keyof PlanLimits, currentCount: number) =>
      hasReachedLimit(plan, resource, currentCount),

    /** Retorna o limite de um recurso */
    getLimit: (resource: keyof PlanLimits) => getLimit(plan, resource),

    /** Forçar refresh do plano na session */
    refreshPlan,
  };
}
