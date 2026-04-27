// ============================================
// Tipos e limites dos planos
// ============================================

export type PlanType = "FREE" | "PRO";
export type BillingCycle = "MONTHLY" | "ANNUAL";

export interface PlanLimits {
  // Limites de recursos
  maxCondominiums: number;
  maxUnitsPerCondominium: number;
  maxResidents: number;
  maxSuppliers: number;
  maxExpensesPerMonth: number;
  dataHistoryMonths: number;
  maxUsers: number;

  // Features booleanas
  ordinaryFees: boolean;
  extraordinaryFees: boolean;
  customFees: boolean;
  overdueAlerts: boolean;
  recurringExpenses: boolean;
  documentUpload: boolean;
  contractUpload: boolean;
  pdfReports: boolean;
  meetingMinutes: boolean;
  financialBalance: boolean;
  fullDashboard: boolean;

  // Suporte
  supportLevel: "community" | "email_48h" | "priority";
}

export const PLAN_LIMITS: Record<PlanType, PlanLimits> = {
  FREE: {
    maxCondominiums: 1,
    maxUnitsPerCondominium: 2,
    maxResidents: 2,
    maxSuppliers: 3,
    maxExpensesPerMonth: 5,
    dataHistoryMonths: 3,
    maxUsers: 1,

    ordinaryFees: true,
    extraordinaryFees: false,
    customFees: false,
    overdueAlerts: false,
    recurringExpenses: false,
    documentUpload: false,
    contractUpload: false,
    pdfReports: false,
    meetingMinutes: false,
    financialBalance: false,
    fullDashboard: false,

    supportLevel: "community",
  },
  PRO: {
    maxCondominiums: 1,
    maxUnitsPerCondominium: Infinity,
    maxResidents: Infinity,
    maxSuppliers: Infinity,
    maxExpensesPerMonth: Infinity,
    dataHistoryMonths: Infinity,
    maxUsers: 1,

    ordinaryFees: true,
    extraordinaryFees: true,
    customFees: true,
    overdueAlerts: true,
    recurringExpenses: true,
    documentUpload: true,
    contractUpload: true,
    pdfReports: true,
    meetingMinutes: true,
    financialBalance: true,
    fullDashboard: true,

    supportLevel: "email_48h",
  },
};

// Labels em PT-PT
export const PLAN_LABELS: Record<PlanType, string> = {
  FREE: "Gratuito",
  PRO: "Pro",
};

export const BILLING_CYCLE_LABELS: Record<BillingCycle, string> = {
  MONTHLY: "Mensal",
  ANNUAL: "Anual",
};

// Preços
export const PLAN_PRICES: Record<PlanType, { monthly: number; annual: number }> = {
  FREE: { monthly: 0, annual: 0 },
  PRO: { monthly: 9.90, annual: 99 },
};

// Nomes de features em PT-PT (para UI)
export const FEATURE_LABELS: Record<keyof Omit<PlanLimits, "supportLevel">, string> = {
  maxCondominiums: "Condomínios",
  maxUnitsPerCondominium: "Frações por condomínio",
  maxResidents: "Condóminos",
  maxSuppliers: "Fornecedores",
  maxExpensesPerMonth: "Despesas por mês",
  dataHistoryMonths: "Histórico de dados",
  maxUsers: "Utilizadores",
  ordinaryFees: "Cotas ordinárias",
  extraordinaryFees: "Cotas extraordinárias",
  customFees: "Cotas avulsas",
  overdueAlerts: "Alertas de atrasos",
  recurringExpenses: "Despesas recorrentes",
  documentUpload: "Upload de documentos",
  contractUpload: "Upload de contratos",
  pdfReports: "Relatórios PDF",
  meetingMinutes: "Atas de reunião",
  financialBalance: "Balanço financeiro",
  fullDashboard: "Dashboard completo",
};

export const SUPPORT_LABELS: Record<PlanLimits["supportLevel"], string> = {
  community: "Comunidade",
  email_48h: "Email (48h)",
  priority: "Prioritário",
};
