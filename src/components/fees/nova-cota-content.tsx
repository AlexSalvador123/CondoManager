"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { feeSchema } from "@/lib/validations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ArrowLeft, Loader2, AlertTriangle, Crown } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { useCurrentPlan } from "@/hooks/use-current-plan";
import { ProBadge } from "@/components/plan/plan-gates";
import { useUpgradeDialog, handlePlanLimitError } from "@/components/plan/upgrade-dialog";

interface NovaCotaContentProps {
  condominiumId: string;
  totalPermilage: number;
  units: Array<{
    id: string;
    designation: string;
    permilage: number;
    feeValues: Array<{
      year: number;
      amount: number;
    }>;
  }>;
}

export function NovaCotaContent({
  condominiumId,
  totalPermilage,
  units,
}: NovaCotaContentProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const { can } = useCurrentPlan();
  const { showUpgradeDialog } = useUpgradeDialog();

  // State para valores individuais (tipo CUSTOM)
  const [customValuesMap, setCustomValuesMap] = useState<Record<string, string>>(
    () => {
      const map: Record<string, string> = {};
      for (const unit of units) {
        map[unit.id] = "";
      }
      return map;
    }
  );

  const form = useForm({
    resolver: zodResolver(feeSchema),
    defaultValues: {
      type: "ORDINARY" as const,
      description: "",
      totalAmount: 0,
      dueDate: "",
    },
  });

  const watchedAmount = Number(form.watch("totalAmount")) || 0;
  const watchedType = form.watch("type");
  const watchedDueDate = form.watch("dueDate");

  // Determinar o ano da cota a partir da data de vencimento
  const feeYear = useMemo(() => {
    if (watchedDueDate) {
      return new Date(watchedDueDate).getFullYear();
    }
    return new Date().getFullYear();
  }, [watchedDueDate]);

  // Verificar se há valores definidos para o ano selecionado
  const unitsWithFeeValues = useMemo(() => {
    return units.map((unit) => {
      const feeValue = unit.feeValues.find((fv) => fv.year === feeYear);
      return {
        ...unit,
        monthlyAmount: feeValue?.amount ?? null,
      };
    });
  }, [units, feeYear]);

  const hasAllFeeValues = unitsWithFeeValues.every(
    (u) => u.monthlyAmount !== null
  );
  const hasSomeFeeValues = unitsWithFeeValues.some(
    (u) => u.monthlyAmount !== null
  );

  // Calcular total automático para cotas ordinárias
  const calculatedTotal = useMemo(() => {
    if (watchedType !== "ORDINARY" || !hasAllFeeValues) return null;
    return unitsWithFeeValues.reduce(
      (sum, u) => sum + (u.monthlyAmount ?? 0),
      0
    );
  }, [watchedType, hasAllFeeValues, unitsWithFeeValues]);

  // Auto-preencher o valor total quando muda para ordinária
  const handleTypeChange = (val: string | null) => {
    const type = (val as "ORDINARY" | "EXTRAORDINARY" | "CUSTOM") || "ORDINARY";
    form.setValue("type", type);
    if (type === "ORDINARY" && calculatedTotal !== null) {
      form.setValue("totalAmount", Math.round(calculatedTotal * 100) / 100);
    } else if (type === "CUSTOM") {
      form.setValue("totalAmount", 0);
    }
  };

  // Total calculado para tipo CUSTOM
  const customTotal = useMemo(() => {
    return units.reduce((sum, unit) => {
      const val = parseFloat(customValuesMap[unit.id]);
      return sum + (isNaN(val) ? 0 : val);
    }, 0);
  }, [customValuesMap, units]);

  const onSubmit = async (data: Record<string, unknown>) => {
    if (data.type === "ORDINARY" && !hasAllFeeValues) {
      toast.error(
        `Defina os valores de cota para todas as frações no ano ${feeYear} antes de criar uma cota ordinária. Vá a Configurações.`
      );
      return;
    }

    if (data.type === "CUSTOM" && customTotal <= 0) {
      toast.error("Preencha os valores individuais para pelo menos uma fração.");
      return;
    }

    // Preparar payload
    const payload: Record<string, unknown> = { ...data, condominiumId };

    if (data.type === "CUSTOM") {
      payload.totalAmount = Math.round(customTotal * 100) / 100;
      payload.customValues = units.map((unit) => ({
        unitId: unit.id,
        amount: parseFloat(customValuesMap[unit.id]) || 0,
      }));
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/fees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const handled = await handlePlanLimitError(res, showUpgradeDialog);
        if (handled) {
          setIsLoading(false);
          return;
        }
        const result = await res.json().catch(() => ({}));
        throw new Error(result.error || "Erro ao criar cota");
      }

      toast.success("Cota criada com sucesso");
      router.push("/dashboard/cotas");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao criar cota");
    } finally {
      setIsLoading(false);
    }
  };

  const isOrdinary = watchedType === "ORDINARY";
  const isCustom = watchedType === "CUSTOM";
  const isExtraordinary = watchedType === "EXTRAORDINARY";

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/cotas">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Nova Cota</h1>
          <p className="text-muted-foreground">
            Criar uma nova cota para o condomínio
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Dados da Cota</CardTitle>
          <CardDescription>
            {isOrdinary
              ? "Cotas ordinárias usam os valores fixos definidos por fração em Configurações"
              : isCustom
              ? "Defina o valor individual que cada fração deve pagar"
              : "Cotas extraordinárias são distribuídas proporcionalmente por permilagem"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Tipo</Label>
                <Select
                  value={watchedType}
                  onValueChange={handleTypeChange}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ORDINARY">Ordinária (mensal)</SelectItem>
                    <SelectItem value="EXTRAORDINARY" disabled={!can("extraordinaryFees")}>
                      Extraordinária (obras/melhorias)
                      {!can("extraordinaryFees") && " 🔒 Pro"}
                    </SelectItem>
                    <SelectItem value="CUSTOM" disabled={!can("customFees")}>
                      Avulsa (valores individuais)
                      {!can("customFees") && " 🔒 Pro"}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Data de Vencimento</Label>
                <Input type="date" {...form.register("dueDate")} />
                {form.formState.errors.dueDate && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.dueDate.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Descrição</Label>
              <Input
                placeholder={
                  isOrdinary
                    ? 'Ex: "Cota de Janeiro 2026"'
                    : isCustom
                    ? 'Ex: "Fundo de reserva Março 2026"'
                    : 'Ex: "Reparação do telhado"'
                }
                {...form.register("description")}
              />
              {form.formState.errors.description && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.description.message}
                </p>
              )}
            </div>

            {/* Valor Total — escondido para CUSTOM (calculado automaticamente) */}
            {!isCustom && (
            <div className="space-y-2 max-w-xs">
              <Label>
                Valor Total (€)
                {isOrdinary && calculatedTotal !== null && (
                  <span className="text-muted-foreground font-normal ml-2">
                    (soma dos valores fixos)
                  </span>
                )}
              </Label>
              <Input
                type="number"
                step="0.01"
                placeholder="0.00"
                {...form.register("totalAmount", { valueAsNumber: true })}
                readOnly={isOrdinary && calculatedTotal !== null}
                className={
                  isOrdinary && calculatedTotal !== null
                    ? "bg-muted cursor-not-allowed"
                    : ""
                }
              />
              {isOrdinary && calculatedTotal !== null && (
                <p className="text-xs text-muted-foreground">
                  Valor calculado automaticamente a partir dos valores definidos por fração
                </p>
              )}
              {form.formState.errors.totalAmount && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.totalAmount.message}
                </p>
              )}
            </div>
            )}

            {/* Warning if fee values not defined */}
            {isOrdinary && !hasAllFeeValues && (
              <div className="rounded-md border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" />
                  <div className="text-sm">
                    <p className="font-medium text-amber-800 dark:text-amber-200">
                      Valores de cota não definidos para {feeYear}
                    </p>
                    <p className="text-amber-700 dark:text-amber-300 mt-1">
                      {hasSomeFeeValues
                        ? "Algumas frações não têm valor de cota definido para este ano."
                        : "Nenhuma fração tem valor de cota definido para este ano."}
                      {" "}Defina os valores em{" "}
                      <Link
                        href="/dashboard/configuracoes"
                        className="font-medium underline"
                      >
                        Configurações
                      </Link>
                      {" "}antes de criar cotas ordinárias.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* CUSTOM: tabela editável com valores por fração */}
            {isCustom && units.length > 0 && (
              <div className="mt-2">
                <h3 className="text-sm font-medium mb-3">
                  Valores por fração
                </h3>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Fração</TableHead>
                      <TableHead className="text-right">Permilagem</TableHead>
                      <TableHead className="text-right w-[160px]">
                        Valor (€)
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {units.map((unit) => (
                      <TableRow key={unit.id}>
                        <TableCell className="font-medium">
                          {unit.designation}
                        </TableCell>
                        <TableCell className="text-right">
                          {unit.permilage}‰
                        </TableCell>
                        <TableCell className="text-right">
                          <Input
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="0.00"
                            className="w-[140px] ml-auto text-right"
                            value={customValuesMap[unit.id] || ""}
                            onChange={(e) =>
                              setCustomValuesMap((prev) => ({
                                ...prev,
                                [unit.id]: e.target.value,
                              }))
                            }
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="font-semibold border-t-2">
                      <TableCell colSpan={2}>Total</TableCell>
                      <TableCell className="text-right">
                        {new Intl.NumberFormat("pt-PT", {
                          style: "currency",
                          currency: "EUR",
                        }).format(customTotal)}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            )}

            {/* Preview for ORDINARY and EXTRAORDINARY */}
            {!isCustom && units.length > 0 && (isOrdinary ? hasAllFeeValues : watchedAmount > 0) && (
              <div className="mt-6">
                <h3 className="text-sm font-medium mb-3">
                  Distribuição por fração (pré-visualização)
                </h3>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Fração</TableHead>
                      <TableHead className="text-right">Permilagem</TableHead>
                      <TableHead className="text-right">
                        {isOrdinary ? `Valor fixo (${feeYear})` : "Valor"}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {unitsWithFeeValues.map((unit) => {
                      const amount = isOrdinary
                        ? unit.monthlyAmount ?? 0
                        : (unit.permilage / totalPermilage) * watchedAmount;
                      return (
                        <TableRow key={unit.id}>
                          <TableCell className="font-medium">
                            {unit.designation}
                          </TableCell>
                          <TableCell className="text-right">
                            {unit.permilage}‰
                          </TableCell>
                          <TableCell className="text-right">
                            {new Intl.NumberFormat("pt-PT", {
                              style: "currency",
                              currency: "EUR",
                            }).format(Math.round(amount * 100) / 100)}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                    {/* Total row */}
                    <TableRow className="font-semibold border-t-2">
                      <TableCell>Total</TableCell>
                      <TableCell className="text-right">
                        {totalPermilage}‰
                      </TableCell>
                      <TableCell className="text-right">
                        {new Intl.NumberFormat("pt-PT", {
                          style: "currency",
                          currency: "EUR",
                        }).format(
                          isOrdinary
                            ? unitsWithFeeValues.reduce(
                                (sum, u) => sum + (u.monthlyAmount ?? 0),
                                0
                              )
                            : watchedAmount
                        )}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            )}

            <div className="flex gap-3 pt-4">
              <Button
                type="submit"
                disabled={
                  isLoading ||
                  (isOrdinary && !hasAllFeeValues) ||
                  (isCustom && customTotal <= 0)
                }
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : null}
                Criar Cota
              </Button>
              <Link href="/dashboard/cotas">
                <Button variant="outline">Cancelar</Button>
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
