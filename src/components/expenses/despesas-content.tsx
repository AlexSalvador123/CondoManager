"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { expenseSchema } from "@/lib/validations";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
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
import {
  Plus,
  Wallet,
  Loader2,
  Trash2,
  Pencil,
  Search,
  CalendarClock,
  Paperclip,
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import { useCurrentPlan } from "@/hooks/use-current-plan";
import { useUpgradeDialog, handlePlanLimitError } from "@/components/plan/upgrade-dialog";
import {
  EXPENSE_CATEGORY_LABELS,
  EXPENSE_CATEGORY_ICONS,
  RECURRENCE_INTERVAL_LABELS,
  type ExpenseCategory,
  type RecurrenceInterval,
} from "@/types";

interface DespesasContentProps {
  condominiumId: string;
  expenses: Array<{
    id: string;
    description: string;
    amount: number;
    date: string;
    category: string;
    isRecurring: boolean;
    recurrenceInterval: string | null;
    isPaid: boolean;
    supplierName: string | null;
    supplierId: string | null;
    documentsCount: number;
  }>;
  suppliers: Array<{
    id: string;
    name: string;
  }>;
}

export function DespesasContent({
  condominiumId,
  expenses,
  suppliers,
}: DespesasContentProps) {
  const router = useRouter();
  const { showUpgradeDialog } = useUpgradeDialog();
  const [isLoading, setIsLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  const form = useForm({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      description: "",
      amount: 0,
      date: "",
      category: "OTHER" as const,
      isRecurring: false,
      recurrenceInterval: null as "MONTHLY" | "QUARTERLY" | "ANNUAL" | null,
      supplierId: null as string | null,
    },
  });

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("pt-PT", {
      style: "currency",
      currency: "EUR",
    }).format(value);

  const filteredExpenses = expenses.filter((e) => {
    const matchesSearch = e.description
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesCategory =
      categoryFilter === "all" || e.category === categoryFilter;
    const matchesType =
      typeFilter === "all" ||
      (typeFilter === "recurring" && e.isRecurring) ||
      (typeFilter === "oneoff" && !e.isRecurring);
    return matchesSearch && matchesCategory && matchesType;
  });

  const totalFiltered = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);

  // Category totals
  const categoryTotals = Object.entries(
    filteredExpenses.reduce(
      (acc, e) => {
        acc[e.category] = (acc[e.category] || 0) + e.amount;
        return acc;
      },
      {} as Record<string, number>
    )
  ).sort((a, b) => b[1] - a[1]);

  const onSubmit = async (data: Record<string, unknown>) => {
    setIsLoading(true);
    try {
      const url = editingId
        ? `/api/expenses/${editingId}`
        : "/api/expenses";
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, condominiumId }),
      });

      if (!res.ok) {
        const handled = await handlePlanLimitError(res, showUpgradeDialog);
        if (handled) {
          setIsLoading(false);
          return;
        }
        throw new Error("Erro ao guardar");
      }

      toast.success(
        editingId ? "Despesa atualizada" : "Despesa registada"
      );
      setDialogOpen(false);
      setEditingId(null);
      form.reset();
      router.refresh();
    } catch {
      toast.error("Erro ao guardar despesa");
    } finally {
      setIsLoading(false);
    }
  };

  const onDelete = async (id: string) => {
    if (!confirm("Tem a certeza que deseja eliminar esta despesa?")) return;
    try {
      const res = await fetch(`/api/expenses/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast.success("Despesa eliminada");
      router.refresh();
    } catch {
      toast.error("Erro ao eliminar despesa");
    }
  };

  const openEdit = (expense: (typeof expenses)[0]) => {
    setEditingId(expense.id);
    form.reset({
      description: expense.description,
      amount: expense.amount,
      date: expense.date.split("T")[0],
      category: expense.category as ExpenseCategory,
      isRecurring: expense.isRecurring,
      recurrenceInterval: (expense.recurrenceInterval as "MONTHLY" | "QUARTERLY" | "ANNUAL" | null),
      supplierId: expense.supplierId,
    });
    setDialogOpen(true);
  };

  const openNew = () => {
    setEditingId(null);
    form.reset({
      description: "",
      amount: 0,
      date: new Date().toISOString().split("T")[0],
      category: "OTHER",
      isRecurring: false,
      recurrenceInterval: null,
      supplierId: null,
    });
    setDialogOpen(true);
  };

  const isRecurring = form.watch("isRecurring");
  const { can } = useCurrentPlan();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Despesas</h1>
          <p className="text-muted-foreground">
            Registar e acompanhar as despesas do condomínio
          </p>
        </div>
        <Button onClick={openNew}>
          <Plus className="h-4 w-4 mr-2" />
          Nova Despesa
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Despesas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(totalFiltered)}
            </div>
          </CardContent>
        </Card>
        {categoryTotals.slice(0, 2).map(([cat, total]) => (
          <Card key={cat}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">
                {EXPENSE_CATEGORY_ICONS[cat as ExpenseCategory]}{" "}
                {EXPENSE_CATEGORY_LABELS[cat as ExpenseCategory]}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatCurrency(total)}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Pesquisar despesas..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={categoryFilter} onValueChange={(val) => setCategoryFilter(val || "all")}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Categoria" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as categorias</SelectItem>
            {Object.entries(EXPENSE_CATEGORY_LABELS).map(([key, label]) => (
              <SelectItem key={key} value={key}>
                {EXPENSE_CATEGORY_ICONS[key as ExpenseCategory]} {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={typeFilter} onValueChange={(val) => setTypeFilter(val || "all")}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Tipo" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os tipos</SelectItem>
            <SelectItem value="oneoff">Pontuais</SelectItem>
            <SelectItem value="recurring">Recorrentes</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Expenses Table */}
      <Card>
        <CardContent className="p-0">
          {filteredExpenses.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Wallet className="h-12 w-12 mx-auto mb-3 opacity-20" />
              <p className="text-sm">Nenhuma despesa encontrada.</p>
              <p className="text-xs mt-1">
                Registe a primeira despesa do condomínio.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Descrição</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                  <TableHead>Fornecedor</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead className="w-[100px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredExpenses.map((expense) => (
                  <TableRow key={expense.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {expense.description}
                        {expense.documentsCount > 0 && (
                          <Paperclip className="h-3 w-3 text-muted-foreground" />
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        {EXPENSE_CATEGORY_ICONS[expense.category as ExpenseCategory]}{" "}
                        {EXPENSE_CATEGORY_LABELS[expense.category as ExpenseCategory]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {format(new Date(expense.date), "dd/MM/yyyy")}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(expense.amount)}
                    </TableCell>
                    <TableCell>
                      {expense.supplierName || (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {expense.isRecurring ? (
                        <Badge variant="secondary" className="text-xs">
                          <CalendarClock className="h-3 w-3 mr-1" />
                          {RECURRENCE_INTERVAL_LABELS[
                            expense.recurrenceInterval as RecurrenceInterval
                          ] || "Recorrente"}
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          Pontual
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(expense)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onDelete(expense.id)}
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

      {/* Dialog for Create/Edit */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Editar Despesa" : "Nova Despesa"}
            </DialogTitle>
            <DialogDescription>
              Preencha os dados da despesa
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>Descrição</Label>
              <Input
                placeholder='Ex: "Manutenção do elevador"'
                {...form.register("description")}
              />
              {form.formState.errors.description && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.description.message}
                </p>
              )}
            </div>
            <div className="grid gap-4 grid-cols-2">
              <div className="space-y-2">
                <Label>Valor (€)</Label>
                <Input
                  type="number"
                  step="0.01"
                  {...form.register("amount", { valueAsNumber: true })}
                />
                {form.formState.errors.amount && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.amount.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label>Data</Label>
                <Input type="date" {...form.register("date")} />
                {form.formState.errors.date && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.date.message}
                  </p>
                )}
              </div>
            </div>
            <div className="grid gap-4 grid-cols-2">
              <div className="space-y-2">
                <Label>Categoria</Label>
                <Select
                  value={form.watch("category") as string}
                  onValueChange={(val) =>
                    form.setValue("category", (val as ExpenseCategory) || "OTHER")
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(EXPENSE_CATEGORY_LABELS).map(
                      ([key, label]) => (
                        <SelectItem key={key} value={key}>
                          {EXPENSE_CATEGORY_ICONS[key as ExpenseCategory]}{" "}
                          {label}
                        </SelectItem>
                      )
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Fornecedor (opcional)</Label>
                <Select
                  value={form.watch("supplierId") as string || "none"}
                  onValueChange={(val) =>
                    form.setValue("supplierId", val === "none" ? null : val)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecionar" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Sem fornecedor</SelectItem>
                    {suppliers.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Checkbox
                id="isRecurring"
                checked={!!isRecurring}
                disabled={!can("recurringExpenses")}
                onCheckedChange={(checked) =>
                  form.setValue("isRecurring", !!checked)
                }
              />
              <Label htmlFor="isRecurring" className="cursor-pointer">
                Despesa recorrente
                {!can("recurringExpenses") && " 🔒 Pro"}
              </Label>
            </div>

            {isRecurring && (
              <div className="space-y-2">
                <Label>Periodicidade</Label>
                <Select
                  value={form.watch("recurrenceInterval") as string || "MONTHLY"}
                  onValueChange={(val) =>
                    form.setValue("recurrenceInterval", val as "MONTHLY" | "QUARTERLY" | "ANNUAL" | null)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(RECURRENCE_INTERVAL_LABELS).map(
                      ([key, label]) => (
                        <SelectItem key={key} value={key}>
                          {label}
                        </SelectItem>
                      )
                    )}
                  </SelectContent>
                </Select>
              </div>
            )}

            <DialogFooter>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : null}
                {editingId ? "Guardar" : "Registar Despesa"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
