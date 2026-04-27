"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Crown,
  Check,
  X,
  Zap,
  ArrowLeft,
  Sparkles,
  Shield,
  Mail,
  Loader2,
  CreditCard,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useCurrentPlan } from "@/hooks/use-current-plan";
import { toast } from "sonner";
import {
  PLAN_PRICES,
  PLAN_LIMITS,
  FEATURE_LABELS,
  SUPPORT_LABELS,
  type PlanType,
  type PlanLimits,
} from "@/types/plans";

// ============================================
// Configuração visual dos planos
// ============================================

interface PlanColumn {
  key: PlanType | "ULTRA";
  name: string;
  description: string;
  price: { monthly: number; annual: number } | null;
  highlighted: boolean;
  badge?: string;
  cta: string;
  ctaVariant: "default" | "outline" | "secondary";
  features: { label: string; included: boolean | string }[];
  href?: string;
}

const featureRows: { key: keyof PlanLimits | "support"; label: string }[] = [
  { key: "maxCondominiums", label: "Condomínios" },
  { key: "maxUnitsPerCondominium", label: "Frações por condomínio" },
  { key: "maxResidents", label: "Condóminos" },
  { key: "maxSuppliers", label: "Fornecedores" },
  { key: "maxExpensesPerMonth", label: "Despesas por mês" },
  { key: "dataHistoryMonths", label: "Histórico de dados" },
  { key: "ordinaryFees", label: "Cotas ordinárias" },
  { key: "extraordinaryFees", label: "Cotas extraordinárias" },
  { key: "customFees", label: "Cotas avulsas" },
  { key: "overdueAlerts", label: "Alertas de atrasos" },
  { key: "recurringExpenses", label: "Despesas recorrentes" },
  { key: "documentUpload", label: "Upload de documentos" },
  { key: "contractUpload", label: "Upload de contratos" },
  { key: "pdfReports", label: "Relatórios PDF" },
  { key: "meetingMinutes", label: "Atas de reunião" },
  { key: "financialBalance", label: "Balanço financeiro" },
  { key: "fullDashboard", label: "Dashboard completo" },
  { key: "support", label: "Suporte" },
];

function formatLimit(value: number | boolean | string): string {
  if (typeof value === "boolean") return "";
  if (value === Infinity) return "Ilimitado";
  if (typeof value === "number") {
    // months special
    return String(value);
  }
  return String(value);
}

function formatLimitWithUnit(key: string, value: number): string {
  if (value === Infinity) return "Ilimitado";
  if (key === "dataHistoryMonths") return `${value} meses`;
  return String(value);
}

export function PlanPageContent() {
  const { plan: currentPlan, isPro, isFree, isLoading, refreshPlan } = useCurrentPlan();
  const [billingCycle, setBillingCycle] = useState<"MONTHLY" | "ANNUAL">("ANNUAL");
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();

  // Mostrar toast de sucesso/cancelamento do Stripe
  const success = searchParams.get("success");
  const canceled = searchParams.get("canceled");

  useEffect(() => {
    if (success !== "true") return;

    let attempts = 0;
    const maxAttempts = 15; // 15 tentativas x 2s = 30s máximo
    let cancelled = false;

    toast.loading("A confirmar o pagamento...", { id: "payment-check" });

    const pollPlan = setInterval(async () => {
      if (cancelled) return;
      attempts++;
      try {
        const res = await fetch("/api/stripe/check-subscription");
        const data = await res.json();

        if (data.plan === "PRO") {
          clearInterval(pollPlan);
          cancelled = true;

          // Forçar reescrita do JWT cookie com o plano atualizado da BD
          await fetch("/api/auth/refresh-session", { method: "POST" });

          toast.dismiss("payment-check");
          toast.success("Pagamento concluído! Bem-vindo ao plano Pro. 🎉");

          // Full reload — browser envia o cookie JWT atualizado
          window.location.href = "/dashboard/configuracoes/plano";
        } else if (attempts >= maxAttempts) {
          clearInterval(pollPlan);
          cancelled = true;
          toast.dismiss("payment-check");
          toast.info("O pagamento foi recebido. O plano será atualizado em breve.");
          window.location.href = "/dashboard/configuracoes/plano";
        }
      } catch {
        // Silencioso — continua a tentar
      }
    }, 2000);

    return () => {
      cancelled = true;
      clearInterval(pollPlan);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [success]);

  useEffect(() => {
    if (canceled === "true") {
      toast.info("Pagamento cancelado. Pode tentar novamente quando quiser.");
      router.replace("/dashboard/configuracoes/plano");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canceled]);

  const handleCheckout = async () => {
    setCheckoutLoading(true);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ billingCycle }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Erro ao iniciar pagamento");
        return;
      }
      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      toast.error("Erro ao iniciar pagamento");
    } finally {
      setCheckoutLoading(false);
    }
  };

  const handlePortal = async () => {
    setPortalLoading(true);
    try {
      const res = await fetch("/api/stripe/portal", {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Erro ao abrir portal");
        return;
      }
      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      toast.error("Erro ao abrir portal de faturação");
    } finally {
      setPortalLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse h-8 w-48 bg-muted rounded" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse h-96 bg-muted rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/dashboard/configuracoes">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">Planos e Preços</h1>
          <p className="text-muted-foreground text-sm">
            Escolha o plano ideal para a gestão do seu condomínio
          </p>
        </div>
      </div>

      {/* Billing toggle */}
      <div className="flex items-center justify-center gap-3">
        <button
          onClick={() => setBillingCycle("MONTHLY")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            billingCycle === "MONTHLY"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Mensal
        </button>
        <button
          onClick={() => setBillingCycle("ANNUAL")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            billingCycle === "ANNUAL"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Anual
          <Badge variant="secondary" className="ml-2 text-xs">
            -17%
          </Badge>
        </button>
      </div>

      {/* Plans grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
        {/* FREE */}
        <PlanCard
          name="Gratuito"
          description="Para experimentar e conhecer o CondoManager"
          price={0}
          billingCycle={billingCycle}
          isCurrent={isFree}
          highlighted={false}
          ctaLabel={isFree ? "Plano atual" : "Fazer downgrade"}
          ctaDisabled={isFree}
          ctaVariant="outline"
          icon={<Shield className="h-6 w-6 text-muted-foreground" />}
          features={featureRows.map((row) => {
            if (row.key === "support") {
              return { label: row.label, value: "Comunidade" };
            }
            const val = PLAN_LIMITS.FREE[row.key as keyof PlanLimits];
            if (typeof val === "boolean") {
              return { label: row.label, included: val };
            }
            return { label: row.label, value: formatLimitWithUnit(row.key, val as number) };
          })}
        />

        {/* PRO — highlighted */}
        <PlanCard
          name="Pro"
          description="Tudo o que precisa para gerir o seu condomínio"
          price={billingCycle === "ANNUAL" ? PLAN_PRICES.PRO.annual / 12 : PLAN_PRICES.PRO.monthly}
          totalAnnual={billingCycle === "ANNUAL" ? PLAN_PRICES.PRO.annual : undefined}
          billingCycle={billingCycle}
          isCurrent={isPro}
          highlighted={true}
          badge="Mais popular"
          ctaLabel={isPro ? "Gerir subscrição" : "Começar agora"}
          ctaDisabled={checkoutLoading || portalLoading}
          ctaLoading={checkoutLoading || portalLoading}
          ctaVariant="default"
          onCtaClick={isPro ? handlePortal : handleCheckout}
          icon={<Crown className="h-6 w-6 text-amber-500" />}
          features={featureRows.map((row) => {
            if (row.key === "support") {
              return { label: row.label, value: SUPPORT_LABELS.email_48h };
            }
            const val = PLAN_LIMITS.PRO[row.key as keyof PlanLimits];
            if (typeof val === "boolean") {
              return { label: row.label, included: val };
            }
            return { label: row.label, value: formatLimitWithUnit(row.key, val as number) };
          })}
        />

        {/* ULTRA — visual anchor only */}
        <PlanCard
          name="Ultra"
          description="Para condomínios com necessidades avançadas"
          price={null}
          billingCycle={billingCycle}
          isCurrent={false}
          highlighted={false}
          badge="Em breve"
          ctaLabel="Contactar-nos"
          ctaDisabled={false}
          ctaVariant="secondary"
          ctaHref="mailto:suporte@condomanager.pt?subject=Interesse no plano Ultra"
          icon={<Sparkles className="h-6 w-6 text-purple-500" />}
          features={[
            { label: "Condomínios", value: "Ilimitado" },
            { label: "Frações por condomínio", value: "Ilimitado" },
            { label: "Condóminos", value: "Ilimitado" },
            { label: "Fornecedores", value: "Ilimitado" },
            { label: "Despesas por mês", value: "Ilimitado" },
            { label: "Histórico de dados", value: "Ilimitado" },
            { label: "Cotas ordinárias", included: true },
            { label: "Cotas extraordinárias", included: true },
            { label: "Cotas avulsas", included: true },
            { label: "Alertas de atrasos", included: true },
            { label: "Despesas recorrentes", included: true },
            { label: "Upload de documentos", included: true },
            { label: "Upload de contratos", included: true },
            { label: "Relatórios PDF", included: true },
            { label: "Atas de reunião", included: true },
            { label: "Balanço financeiro", included: true },
            { label: "Dashboard completo", included: true },
            { label: "Suporte", value: "Prioritário" },
          ]}
          opacity
        />
      </div>

      {/* FAQ / Info */}
      <div className="text-center text-sm text-muted-foreground space-y-1 pt-4">
        <p>Todos os preços incluem IVA. Pode cancelar a qualquer momento.</p>
        <p>
          Precisa de ajuda?{" "}
          <a
            href="mailto:suporte@condomanager.pt"
            className="text-primary hover:underline"
          >
            Contacte-nos
          </a>
        </p>
      </div>
    </div>
  );
}

// ============================================
// PlanCard
// ============================================

interface FeatureItem {
  label: string;
  included?: boolean;
  value?: string;
}

interface PlanCardProps {
  name: string;
  description: string;
  price: number | null;
  totalAnnual?: number;
  billingCycle: "MONTHLY" | "ANNUAL";
  isCurrent: boolean;
  highlighted: boolean;
  badge?: string;
  ctaLabel: string;
  ctaDisabled: boolean;
  ctaLoading?: boolean;
  ctaVariant: "default" | "outline" | "secondary";
  ctaHref?: string;
  onCtaClick?: () => void;
  icon: React.ReactNode;
  features: FeatureItem[];
  opacity?: boolean;
}

function PlanCard({
  name,
  description,
  price,
  totalAnnual,
  billingCycle,
  isCurrent,
  highlighted,
  badge,
  ctaLabel,
  ctaDisabled,
  ctaLoading,
  ctaVariant,
  ctaHref,
  onCtaClick,
  icon,
  features,
  opacity,
}: PlanCardProps) {
  return (
    <Card
      className={`relative flex flex-col ${
        highlighted
          ? "ring-2 ring-primary shadow-lg scale-[1.02]"
          : opacity
          ? "opacity-70"
          : ""
      }`}
    >
      {badge && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <Badge
            variant={highlighted ? "default" : "secondary"}
            className="px-3 py-1"
          >
            {badge}
          </Badge>
        </div>
      )}

      <CardHeader className="text-center pt-6">
        <div className="mx-auto mb-2">{icon}</div>
        <CardTitle className="text-xl">{name}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>

      <CardContent className="flex-1 space-y-6">
        {/* Price */}
        <div className="text-center">
          {price !== null ? (
            <>
              <div className="flex items-baseline justify-center gap-1">
                <span className="text-3xl font-bold">
                  {price === 0 ? "0" : price.toFixed(2).replace(".", ",")}€
                </span>
                <span className="text-sm text-muted-foreground">/mês</span>
              </div>
              {totalAnnual !== undefined && (
                <p className="text-xs text-muted-foreground mt-1">
                  {totalAnnual.toFixed(2).replace(".", ",")}€/ano
                </p>
              )}
            </>
          ) : (
            <div className="flex items-baseline justify-center gap-1">
              <span className="text-3xl font-bold">Personalizado</span>
            </div>
          )}
        </div>

        <Separator />

        {/* Features */}
        <ul className="space-y-2.5">
          {features.map((f, i) => (
            <li key={i} className="flex items-center gap-2.5 text-sm">
              {f.included === false ? (
                <X className="h-4 w-4 text-muted-foreground/40 shrink-0" />
              ) : (
                <Check
                  className={`h-4 w-4 shrink-0 ${
                    highlighted ? "text-primary" : "text-green-600 dark:text-green-400"
                  }`}
                />
              )}
              <span className={f.included === false ? "text-muted-foreground/60" : ""}>
                {f.label}
              </span>
              {f.value && (
                <span className="ml-auto text-xs font-medium text-muted-foreground">
                  {f.value}
                </span>
              )}
            </li>
          ))}
        </ul>
      </CardContent>

      <CardFooter className="pt-4 pb-6 px-4">
        {ctaHref ? (
          <a href={ctaHref} className="w-full">
            <Button variant={ctaVariant} className="w-full gap-2">
              <Mail className="h-4 w-4" />
              {ctaLabel}
            </Button>
          </a>
        ) : (
          <Button
            variant={ctaVariant}
            className="w-full gap-2"
            disabled={ctaDisabled}
            onClick={onCtaClick}
          >
            {ctaLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                A processar...
              </>
            ) : isCurrent && !onCtaClick ? (
              <>
                <Check className="h-4 w-4" />
                {ctaLabel}
              </>
            ) : (
              <>
                {isCurrent ? (
                  <CreditCard className="h-4 w-4" />
                ) : (
                  <Zap className="h-4 w-4" />
                )}
                {ctaLabel}
              </>
            )}
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
