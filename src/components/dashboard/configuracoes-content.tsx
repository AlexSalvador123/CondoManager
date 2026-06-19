"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  condominiumSchema,
  unitSchema,
  changePasswordSchema,
} from "@/lib/validations";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Building2, Plus, Pencil, Trash2, Loader2, Euro, Save, Copy, Crown, KeyRound } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { useCurrentPlan } from "@/hooks/use-current-plan";
import { PLAN_LABELS, PLAN_PRICES } from "@/types/plans";
import { ProBadge } from "@/components/plan/plan-gates";
import { useUpgradeDialog, handlePlanLimitError } from "@/components/plan/upgrade-dialog";

interface ConfiguracoesContentProps {
  condominium: {
    id: string;
    name: string;
    address: string;
    fiscalNumber: string | null;
    totalPermilage: number;
  } | null;
  units: Array<{
    id: string;
    designation: string;
    floor: string | null;
    permilage: number;
    residentId: string | null;
    residentName: string | null;
    feeValues: Array<{
      year: number;
      amount: number;
    }>;
  }>;
  residents: Array<{
    id: string;
    name: string;
  }>;
  userId: string;
  hasPassword: boolean;
}

function ChangePasswordCard({ hasPassword }: { hasPassword: boolean }) {
  const [isLoading, setIsLoading] = useState(false);
  const form = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (data: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await res.json().catch(() => ({}));

      if (!res.ok) {
        toast.error(result.error || "Erro ao alterar a password");
        return;
      }

      toast.success("Password alterada com sucesso");
      form.reset();
    } catch {
      toast.error("Erro ao alterar a password");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <KeyRound className="h-5 w-5" />
          Alterar Password
        </CardTitle>
        <CardDescription>
          {hasPassword
            ? "Defina uma nova password para a sua conta"
            : "A sua conta utiliza início de sessão com Google e não tem password definida"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {hasPassword ? (
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4"
            autoComplete="off"
          >
            <div className="space-y-2 max-w-md">
              <Label htmlFor="currentPassword">Password atual</Label>
              <Input
                id="currentPassword"
                type="password"
                autoComplete="current-password"
                {...form.register("currentPassword")}
              />
              {form.formState.errors.currentPassword && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.currentPassword.message}
                </p>
              )}
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="newPassword">Nova password</Label>
                <Input
                  id="newPassword"
                  type="password"
                  autoComplete="new-password"
                  {...form.register("newPassword")}
                />
                {form.formState.errors.newPassword && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.newPassword.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirmar nova password</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  {...form.register("confirmPassword")}
                />
                {form.formState.errors.confirmPassword && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.confirmPassword.message}
                  </p>
                )}
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Mínimo 8 caracteres, com pelo menos uma letra minúscula, uma maiúscula e um número.
            </p>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              Alterar password
            </Button>
          </form>
        ) : (
          <p className="text-sm text-muted-foreground">
            Para alterar a password, gere-a diretamente na sua conta Google.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function PlanStatusCard() {
  const { plan, isPro, isFree } = useCurrentPlan();

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`flex h-10 w-10 items-center justify-center rounded-full ${
              isPro ? "bg-amber-100 dark:bg-amber-900/30" : "bg-muted"
            }`}>
              <Crown className={`h-5 w-5 ${isPro ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground"}`} />
            </div>
            <div>
              <CardTitle className="text-base">
                Plano {PLAN_LABELS[plan]}
                {isPro && <ProBadge />}
              </CardTitle>
              <CardDescription>
                {isFree
                  ? "Funcionalidades limitadas — faça upgrade para desbloquear tudo"
                  : `${PLAN_PRICES.PRO.monthly.toFixed(2).replace(".", ",")}€/mês — Todas as funcionalidades desbloqueadas`}
              </CardDescription>
            </div>
          </div>
          <Link href="/dashboard/configuracoes/plano">
            <Button variant={isFree ? "default" : "outline"} size="sm" className="gap-2">
              {isFree ? (
                <>
                  <Crown className="h-4 w-4" />
                  Fazer upgrade
                </>
              ) : (
                "Gerir plano"
              )}
            </Button>
          </Link>
        </div>
      </CardHeader>
    </Card>
  );
}

export function ConfiguracoesContent({
  condominium,
  units,
  residents,
  userId,
  hasPassword,
}: ConfiguracoesContentProps) {
  const router = useRouter();
  const { showUpgradeDialog } = useUpgradeDialog();
  const [isLoading, setIsLoading] = useState(false);
  const [unitDialogOpen, setUnitDialogOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState<string | null>(null);

  // Fee values state
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [feeValuesMap, setFeeValuesMap] = useState<Record<string, string>>(() => {
    // Inicializar com valores existentes para o ano atual
    const map: Record<string, string> = {};
    for (const unit of units) {
      const fv = unit.feeValues.find((v) => v.year === currentYear);
      map[unit.id] = fv ? String(fv.amount) : "";
    }
    return map;
  });
  const [isSavingFeeValues, setIsSavingFeeValues] = useState(false);
  const [extraYears, setExtraYears] = useState<number[]>([]);
  const [newYearInput, setNewYearInput] = useState("");

  // Condominium Form
  const condoForm = useForm({
    resolver: zodResolver(condominiumSchema),
    defaultValues: {
      name: condominium?.name || "",
      address: condominium?.address || "",
      fiscalNumber: condominium?.fiscalNumber || "",
      totalPermilage: condominium?.totalPermilage || 1000,
    },
  });

  // Unit Form
  const unitForm = useForm({
    resolver: zodResolver(unitSchema),
    defaultValues: {
      designation: "",
      floor: "",
      permilage: 0,
      residentId: null as string | null,
    },
  });

  const usedPermilage = units.reduce((sum, u) => sum + u.permilage, 0);

  const onSaveCondominium = async (data: Record<string, unknown>) => {
    setIsLoading(true);
    try {
      const url = condominium
        ? `/api/condominiums/${condominium.id}`
        : "/api/condominiums";
      const method = condominium ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, userId }),
      });

      if (!res.ok) throw new Error("Erro ao guardar");

      toast.success(
        condominium ? "Condomínio atualizado" : "Condomínio criado"
      );
      router.refresh();
    } catch {
      toast.error("Erro ao guardar condomínio");
    } finally {
      setIsLoading(false);
    }
  };

  const onSaveUnit = async (data: Record<string, unknown>) => {
    if (!condominium) return;
    setIsLoading(true);
    try {
      const url = editingUnit
        ? `/api/units/${editingUnit}`
        : "/api/units";
      const method = editingUnit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          condominiumId: condominium.id,
          residentId: data.residentId || null,
        }),
      });

      if (!res.ok) {
        const handled = await handlePlanLimitError(res, showUpgradeDialog);
        if (handled) {
          setIsLoading(false);
          return;
        }
        throw new Error("Erro ao guardar");
      }

      toast.success(editingUnit ? "Fração atualizada" : "Fração criada");
      setUnitDialogOpen(false);
      setEditingUnit(null);
      unitForm.reset();
      router.refresh();
    } catch {
      toast.error("Erro ao guardar fração");
    } finally {
      setIsLoading(false);
    }
  };

  const onDeleteUnit = async (unitId: string) => {
    if (!confirm("Tem a certeza que deseja eliminar esta fração?")) return;
    try {
      const res = await fetch(`/api/units/${unitId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Erro ao eliminar");
      toast.success("Fração eliminada");
      router.refresh();
    } catch {
      toast.error("Erro ao eliminar fração");
    }
  };

  const openEditUnit = (unit: (typeof units)[0]) => {
    setEditingUnit(unit.id);
    unitForm.reset({
      designation: unit.designation,
      floor: unit.floor || "",
      permilage: unit.permilage,
      residentId: unit.residentId,
    });
    setUnitDialogOpen(true);
  };

  const openNewUnit = () => {
    setEditingUnit(null);
    unitForm.reset({
      designation: "",
      floor: "",
      permilage: 0,
      residentId: null,
    });
    setUnitDialogOpen(true);
  };

  // Fee values: quando muda o ano, atualizar os valores
  const handleYearChange = (year: number) => {
    setSelectedYear(year);
    const map: Record<string, string> = {};
    for (const unit of units) {
      const fv = unit.feeValues.find((v) => v.year === year);
      map[unit.id] = fv ? String(fv.amount) : "";
    }
    setFeeValuesMap(map);
  };

  // Copiar valores do ano anterior
  const copyFromPreviousYear = () => {
    const prevYear = selectedYear - 1;
    const map: Record<string, string> = {};
    let copied = false;
    for (const unit of units) {
      const fv = unit.feeValues.find((v) => v.year === prevYear);
      if (fv) {
        map[unit.id] = String(fv.amount);
        copied = true;
      } else {
        map[unit.id] = feeValuesMap[unit.id] || "";
      }
    }
    if (copied) {
      setFeeValuesMap(map);
      toast.success(`Valores copiados de ${prevYear}`);
    } else {
      toast.error(`Não existem valores definidos para ${prevYear}`);
    }
  };

  // Guardar valores de cotas
  const saveFeeValues = async () => {
    if (!condominium) return;

    const values = units
      .filter((unit) => feeValuesMap[unit.id] && feeValuesMap[unit.id] !== "")
      .map((unit) => ({
        unitId: unit.id,
        amount: parseFloat(feeValuesMap[unit.id]),
      }));

    if (values.length === 0) {
      toast.error("Preencha pelo menos um valor");
      return;
    }

    if (values.some((v) => isNaN(v.amount) || v.amount < 0)) {
      toast.error("Valores inválidos. Use números positivos.");
      return;
    }

    setIsSavingFeeValues(true);
    try {
      const res = await fetch("/api/unit-fee-values", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          condominiumId: condominium.id,
          year: selectedYear,
          values,
        }),
      });

      if (!res.ok) {
        const result = await res.json();
        throw new Error(result.error || "Erro ao guardar");
      }

      toast.success(`Valores de ${selectedYear} guardados com sucesso`);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Erro ao guardar valores"
      );
    } finally {
      setIsSavingFeeValues(false);
    }
  };

  // Total dos valores de cotas definidos
  const feeValuesTotal = useMemo(() => {
    return units.reduce((sum, unit) => {
      const val = parseFloat(feeValuesMap[unit.id]);
      return sum + (isNaN(val) ? 0 : val);
    }, 0);
  }, [feeValuesMap, units]);

  // Anos disponíveis (ano atual, próximo, anos com dados + anos adicionados manualmente)
  const availableYears = useMemo(() => {
    const years = new Set<number>();
    years.add(currentYear);
    years.add(currentYear + 1);
    for (const unit of units) {
      for (const fv of unit.feeValues) {
        years.add(fv.year);
      }
    }
    for (const y of extraYears) {
      years.add(y);
    }
    return Array.from(years).sort((a, b) => b - a);
  }, [units, currentYear, extraYears]);

  const addYear = () => {
    const year = parseInt(newYearInput);
    if (isNaN(year) || year < 2020 || year > 2099) {
      toast.error("Introduza um ano válido (2020–2099)");
      return;
    }
    if (availableYears.includes(year)) {
      toast.error(`O ano ${year} já existe na lista`);
      setNewYearInput("");
      return;
    }
    setExtraYears((prev) => [...prev, year]);
    setNewYearInput("");
    handleYearChange(year);
    toast.success(`Ano ${year} adicionado. Preencha os valores.`);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Configurações</h1>
        <p className="text-muted-foreground">
          Dados do condomínio e gestão de frações
        </p>
      </div>

      {/* Plano atual */}
      <PlanStatusCard />

      {/* Alterar Password */}
      <ChangePasswordCard hasPassword={hasPassword} />

      {/* Condominium Form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Dados do Condomínio
          </CardTitle>
          <CardDescription>
            {condominium
              ? "Edite os dados do seu condomínio"
              : "Configure o seu condomínio para começar"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={condoForm.handleSubmit(onSaveCondominium)}
            className="space-y-4"
          >
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">Nome do Condomínio</Label>
                <Input
                  id="name"
                  placeholder='Ex: "Edifício Solar"'
                  {...condoForm.register("name")}
                />
                {condoForm.formState.errors.name && (
                  <p className="text-sm text-destructive">
                    {condoForm.formState.errors.name.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="fiscalNumber">NIF (opcional)</Label>
                <Input
                  id="fiscalNumber"
                  placeholder="123456789"
                  {...condoForm.register("fiscalNumber")}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Morada</Label>
              <Input
                id="address"
                placeholder="Rua, número, código postal, cidade"
                {...condoForm.register("address")}
              />
              {condoForm.formState.errors.address && (
                <p className="text-sm text-destructive">
                  {condoForm.formState.errors.address.message}
                </p>
              )}
            </div>
            <div className="space-y-2 max-w-xs">
              <Label htmlFor="totalPermilage">
                Permilagem Total (por defeito: 1000)
              </Label>
              <Input
                id="totalPermilage"
                type="number"
                {...condoForm.register("totalPermilage")}
              />
            </div>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              {condominium ? "Guardar alterações" : "Criar condomínio"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Units */}
      {condominium && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base">Frações</CardTitle>
                <CardDescription>
                  Permilagem utilizada: {usedPermilage} /{" "}
                  {condominium.totalPermilage}
                </CardDescription>
              </div>
              <Dialog open={unitDialogOpen} onOpenChange={setUnitDialogOpen}>
                <Button size="sm" onClick={openNewUnit}>
                  <Plus className="h-4 w-4 mr-2" />
                  Adicionar fração
                </Button>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>
                      {editingUnit ? "Editar fração" : "Nova fração"}
                    </DialogTitle>
                    <DialogDescription>
                      Preencha os dados da fração
                    </DialogDescription>
                  </DialogHeader>
                  <form
                    onSubmit={unitForm.handleSubmit(onSaveUnit)}
                    className="space-y-4"
                  >
                    <div className="space-y-2">
                      <Label>Designação</Label>
                      <Input
                        placeholder='Ex: "1º Esq", "R/C Dto"'
                        {...unitForm.register("designation")}
                      />
                      {unitForm.formState.errors.designation && (
                        <p className="text-sm text-destructive">
                          {unitForm.formState.errors.designation.message}
                        </p>
                      )}
                    </div>
                    <div className="grid gap-4 grid-cols-2">
                      <div className="space-y-2">
                        <Label>Piso (opcional)</Label>
                        <Input
                          placeholder="Ex: 1, 2, R/C"
                          {...unitForm.register("floor")}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Permilagem</Label>
                        <Input
                          type="number"
                          step="0.01"
                          {...unitForm.register("permilage")}
                        />
                        {unitForm.formState.errors.permilage && (
                          <p className="text-sm text-destructive">
                            {unitForm.formState.errors.permilage.message}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Condómino (opcional)</Label>
                      <Select
                        value={unitForm.watch("residentId") || "none"}
                        onValueChange={(val) =>
                          unitForm.setValue(
                            "residentId",
                            val === "none" ? null : val
                          )
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecionar condómino" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Sem condómino</SelectItem>
                          {residents.map((r) => (
                            <SelectItem key={r.id} value={r.id}>
                              {r.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <DialogFooter>
                      <Button type="submit" disabled={isLoading}>
                        {isLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        ) : null}
                        {editingUnit ? "Guardar" : "Criar"}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
          <CardContent>
            {units.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Building2 className="h-12 w-12 mx-auto mb-3 opacity-20" />
                <p className="text-sm">Ainda não existem frações.</p>
                <p className="text-xs mt-1">
                  Adicione as frações do seu prédio para começar.
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Designação</TableHead>
                    <TableHead>Piso</TableHead>
                    <TableHead className="text-right">Permilagem</TableHead>
                    <TableHead>Condómino</TableHead>
                    <TableHead className="w-[100px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {units.map((unit) => (
                    <TableRow key={unit.id}>
                      <TableCell className="font-medium">
                        {unit.designation}
                      </TableCell>
                      <TableCell>{unit.floor || "-"}</TableCell>
                      <TableCell className="text-right">
                        {unit.permilage}‰
                      </TableCell>
                      <TableCell>
                        {unit.residentName || (
                          <span className="text-muted-foreground text-sm">
                            —
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditUnit(unit)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => onDeleteUnit(unit.id)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {/* Fee Values per Unit per Year */}
      {condominium && units.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Euro className="h-5 w-5" />
                  Valores de Cota Mensal por Fração
                </CardTitle>
                <CardDescription>
                  Defina o valor que cada fração paga de cota ordinária mensal.
                  Frações que não usam elevador, por exemplo, podem ter valores
                  diferentes. Os valores são guardados por ano para manter
                  histórico.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <Label className="text-sm whitespace-nowrap">Ano:</Label>
                <Select
                  value={String(selectedYear)}
                  onValueChange={(val) =>
                    handleYearChange(parseInt(val || String(currentYear)))
                  }
                >
                  <SelectTrigger className="w-[100px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {availableYears.map((y) => (
                      <SelectItem key={y} value={String(y)}>
                        {y}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="flex items-center gap-1">
                  <Input
                    type="number"
                    placeholder="Ano"
                    className="w-[80px] text-center"
                    value={newYearInput}
                    onChange={(e) => setNewYearInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addYear();
                      }
                    }}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={addYear}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fração</TableHead>
                  <TableHead>Piso</TableHead>
                  <TableHead className="text-right">Permilagem</TableHead>
                  <TableHead className="text-right w-[160px]">
                    Valor mensal (€)
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {units.map((unit) => (
                  <TableRow key={unit.id}>
                    <TableCell className="font-medium">
                      {unit.designation}
                    </TableCell>
                    <TableCell>{unit.floor || "-"}</TableCell>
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
                        value={feeValuesMap[unit.id] || ""}
                        onChange={(e) =>
                          setFeeValuesMap((prev) => ({
                            ...prev,
                            [unit.id]: e.target.value,
                          }))
                        }
                      />
                    </TableCell>
                  </TableRow>
                ))}
                {/* Total row */}
                <TableRow className="font-semibold border-t-2">
                  <TableCell colSpan={3}>Total mensal</TableCell>
                  <TableCell className="text-right">
                    {new Intl.NumberFormat("pt-PT", {
                      style: "currency",
                      currency: "EUR",
                    }).format(feeValuesTotal)}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>

            <div className="flex items-center gap-3 pt-2">
              <Button onClick={saveFeeValues} disabled={isSavingFeeValues}>
                {isSavingFeeValues ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Guardar valores de {selectedYear}
              </Button>
              <Button
                variant="outline"
                onClick={copyFromPreviousYear}
              >
                <Copy className="h-4 w-4 mr-2" />
                Copiar de {selectedYear - 1}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
