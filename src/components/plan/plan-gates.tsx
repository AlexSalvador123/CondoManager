"use client";

import React from "react";
import Link from "next/link";
import { Lock, Crown, ArrowRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useCurrentPlan } from "@/hooks/use-current-plan";
import { type PlanLimits } from "@/types/plans";

// ============================================
// UpgradeWall — painel de bloqueio com CTA
// ============================================

interface UpgradeWallProps {
  feature: string;
  description?: string;
}

export function UpgradeWall({ feature, description }: UpgradeWallProps) {
  return (
    <Card className="border-dashed border-2 border-amber-300/50 bg-gradient-to-br from-amber-50/50 to-orange-50/50 dark:from-amber-950/20 dark:to-orange-950/20">
      <CardHeader className="text-center pb-2">
        <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/30">
          <Crown className="h-6 w-6 text-amber-600 dark:text-amber-400" />
        </div>
        <CardTitle className="text-lg font-semibold">
          {feature}
        </CardTitle>
      </CardHeader>
      <CardContent className="text-center space-y-4">
        <p className="text-muted-foreground text-sm">
          {description ?? `Esta funcionalidade está disponível no plano Pro. Faça upgrade para desbloquear.`}
        </p>
        <Link href="/dashboard/configuracoes/plano">
          <Button className="gap-2">
            <Crown className="h-4 w-4" />
            Fazer upgrade para Pro
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}

// ============================================
// FeatureGate — mostra conteúdo ou UpgradeWall
// ============================================

interface FeatureGateProps {
  feature: keyof PlanLimits;
  featureLabel: string;
  description?: string;
  children: React.ReactNode;
  /** Se true, mostra o conteúdo com overlay blur em vez de esconder */
  preview?: boolean;
}

export function FeatureGate({
  feature,
  featureLabel,
  description,
  children,
  preview = false,
}: FeatureGateProps) {
  const { can, isLoading } = useCurrentPlan();

  if (isLoading) {
    return (
      <div className="animate-pulse rounded-xl bg-muted h-32" />
    );
  }

  if (can(feature)) {
    return <>{children}</>;
  }

  if (preview) {
    return (
      <div className="relative">
        <div className="pointer-events-none select-none blur-sm opacity-50">
          {children}
        </div>
        <div className="absolute inset-0 flex items-center justify-center">
          <UpgradeWall feature={featureLabel} description={description} />
        </div>
      </div>
    );
  }

  return <UpgradeWall feature={featureLabel} description={description} />;
}

// ============================================
// ResourceGate — verifica limites numéricos
// ============================================

interface ResourceGateProps {
  resource: keyof PlanLimits;
  currentCount: number;
  resourceLabel: string;
  children: React.ReactNode;
  /** Mostrar badge com contador */
  showCounter?: boolean;
}

export function ResourceGate({
  resource,
  currentCount,
  resourceLabel,
  children,
  showCounter = true,
}: ResourceGateProps) {
  const { reachedLimit, getLimit, plan, isFree, isLoading } = useCurrentPlan();

  if (isLoading) {
    return <>{children}</>;
  }

  const limit = getLimit(resource);
  const reached = reachedLimit(resource, currentCount);

  return (
    <div>
      {showCounter && limit !== Infinity && (
        <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
          <span>
            {currentCount}/{limit} {resourceLabel}
          </span>
          {reached && isFree && (
            <Link href="/dashboard/configuracoes/plano">
              <Badge variant="secondary" className="cursor-pointer gap-1">
                <Lock className="h-3 w-3" />
                Limite atingido — Upgrade
              </Badge>
            </Link>
          )}
        </div>
      )}
      {reached ? (
        <div className="space-y-3">
          <div className="pointer-events-none opacity-50">
            {children}
          </div>
          <UpgradeWall
            feature={`Mais ${resourceLabel}`}
            description={`Atingiu o limite de ${limit} ${resourceLabel} no plano gratuito.`}
          />
        </div>
      ) : (
        children
      )}
    </div>
  );
}

// ============================================
// ProBadge — badge para indicar feature Pro
// ============================================

export function ProBadge() {
  return (
    <Badge variant="secondary" className="gap-1 text-amber-600 bg-amber-100 dark:text-amber-400 dark:bg-amber-900/30">
      <Crown className="h-3 w-3" />
      Pro
    </Badge>
  );
}
