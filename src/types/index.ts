// ============================================
// Tipos do CondoManager
// ============================================

export type FeeType = "ORDINARY" | "EXTRAORDINARY" | "CUSTOM";
export type PaymentStatus = "PENDING" | "PAID" | "OVERDUE";
export type ExpenseCategory =
  | "ELEVATOR"
  | "CLEANING"
  | "INSURANCE"
  | "ELECTRICITY"
  | "WATER"
  | "REPAIRS"
  | "MAINTENANCE"
  | "MANAGEMENT"
  | "OTHER";
export type RecurrenceInterval = "MONTHLY" | "QUARTERLY" | "ANNUAL";

// Labels em PT-PT
export const FEE_TYPE_LABELS: Record<FeeType, string> = {
  ORDINARY: "Ordinária",
  EXTRAORDINARY: "Extraordinária",
  CUSTOM: "Avulsa",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: "Pendente",
  PAID: "Pago",
  OVERDUE: "Em atraso",
};

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  ELEVATOR: "Elevador",
  CLEANING: "Limpeza",
  INSURANCE: "Seguro",
  ELECTRICITY: "Eletricidade",
  WATER: "Água",
  REPAIRS: "Reparações",
  MAINTENANCE: "Manutenção",
  MANAGEMENT: "Gestão",
  OTHER: "Outros",
};

export const RECURRENCE_INTERVAL_LABELS: Record<RecurrenceInterval, string> = {
  MONTHLY: "Mensal",
  QUARTERLY: "Trimestral",
  ANNUAL: "Anual",
};

// Cores dos estados de pagamento
export const PAYMENT_STATUS_COLORS: Record<PaymentStatus, string> = {
  PENDING: "bg-yellow-100 text-yellow-800",
  PAID: "bg-green-100 text-green-800",
  OVERDUE: "bg-red-100 text-red-800",
};

export const EXPENSE_CATEGORY_ICONS: Record<ExpenseCategory, string> = {
  ELEVATOR: "🛗",
  CLEANING: "🧹",
  INSURANCE: "🛡️",
  ELECTRICITY: "⚡",
  WATER: "💧",
  REPAIRS: "🔧",
  MAINTENANCE: "🏗️",
  MANAGEMENT: "📋",
  OTHER: "📦",
};
