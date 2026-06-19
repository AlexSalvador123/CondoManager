import { z } from "zod";

// ============================================
// Schemas de Validação (Zod) — PT-PT
// ============================================

export const loginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(1, "A password é obrigatória"),
});

export const registerSchema = z
  .object({
    name: z.string().min(2, "O nome deve ter pelo menos 2 caracteres"),
    email: z.string().email("Email inválido"),
    password: z
      .string()
      .min(8, "A password deve ter pelo menos 8 caracteres")
      .regex(/[a-z]/, "A password deve conter pelo menos uma letra minúscula")
      .regex(/[A-Z]/, "A password deve conter pelo menos uma letra maiúscula")
      .regex(/[0-9]/, "A password deve conter pelo menos um número"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As passwords não coincidem",
    path: ["confirmPassword"],
  });

export const condominiumSchema = z.object({
  name: z.string().min(2, "O nome deve ter pelo menos 2 caracteres"),
  address: z.string().min(5, "O endereço deve ter pelo menos 5 caracteres"),
  fiscalNumber: z.string().optional(),
  totalPermilage: z.coerce.number().default(1000),
});

export const unitSchema = z.object({
  designation: z.string().min(1, "A designação é obrigatória"),
  floor: z.string().optional(),
  permilage: z.coerce.number().min(0, "A permilagem deve ser positiva"),
  residentId: z.string().optional().nullable(),
});

export const unitFeeValueSchema = z.object({
  year: z.coerce.number().int().min(2020, "Ano inválido").max(2099, "Ano inválido"),
  amount: z.coerce.number().min(0, "O valor deve ser positivo"),
});

export const residentSchema = z.object({
  name: z.string().min(2, "O nome deve ter pelo menos 2 caracteres"),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  phone: z.string().optional(),
  notes: z.string().optional(),
});

export const feeSchema = z.object({
  type: z.enum(["ORDINARY", "EXTRAORDINARY", "CUSTOM"]),
  description: z.string().min(2, "A descrição deve ter pelo menos 2 caracteres"),
  totalAmount: z.coerce.number().min(0, "O valor deve ser positivo"),
  dueDate: z.string().min(1, "A data de vencimento é obrigatória"),
  // Valores individuais por fração — usado apenas no tipo CUSTOM
  customValues: z
    .array(
      z.object({
        unitId: z.string(),
        amount: z.coerce.number().min(0, "O valor deve ser positivo"),
      })
    )
    .optional(),
});

export const expenseSchema = z.object({
  description: z.string().min(2, "A descrição deve ter pelo menos 2 caracteres"),
  amount: z.coerce.number().min(0.01, "O valor deve ser superior a 0"),
  date: z.string().min(1, "A data é obrigatória"),
  category: z.enum([
    "ELEVATOR",
    "CLEANING",
    "INSURANCE",
    "ELECTRICITY",
    "WATER",
    "REPAIRS",
    "MAINTENANCE",
    "MANAGEMENT",
    "OTHER",
  ]),
  isRecurring: z.boolean().default(false),
  recurrenceInterval: z.enum(["MONTHLY", "QUARTERLY", "ANNUAL"]).optional().nullable(),
  supplierId: z.string().optional().nullable(),
});

export const supplierSchema = z.object({
  name: z.string().min(2, "O nome deve ter pelo menos 2 caracteres"),
  service: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  fiscalNumber: z.string().optional(),
  notes: z.string().optional(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "A password atual é obrigatória"),
    newPassword: z
      .string()
      .min(8, "A password deve ter pelo menos 8 caracteres")
      .regex(/[a-z]/, "A password deve conter pelo menos uma letra minúscula")
      .regex(/[A-Z]/, "A password deve conter pelo menos uma letra maiúscula")
      .regex(/[0-9]/, "A password deve conter pelo menos um número"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "As passwords não coincidem",
    path: ["confirmPassword"],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "A nova password deve ser diferente da atual",
    path: ["newPassword"],
  });

export type LoginFormData = z.infer<typeof loginSchema>;
export type RegisterFormData = z.infer<typeof registerSchema>;
export type CondominiumFormData = z.infer<typeof condominiumSchema>;
export type UnitFormData = z.infer<typeof unitSchema>;
export type UnitFeeValueFormData = z.infer<typeof unitFeeValueSchema>;
export type ResidentFormData = z.infer<typeof residentSchema>;
export type FeeFormData = z.infer<typeof feeSchema>;
export type ExpenseFormData = z.infer<typeof expenseSchema>;
export type SupplierFormData = z.infer<typeof supplierSchema>;
export type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;
