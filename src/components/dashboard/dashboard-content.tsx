"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Wallet,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  CalendarClock,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { EXPENSE_CATEGORY_LABELS, type ExpenseCategory } from "@/types";
import { format } from "date-fns";
import { pt } from "date-fns/locale";

interface DashboardContentProps {
  balance: number;
  overduePayments: number;
  overdueAmount: number;
  recentMovements: Array<{
    id: string;
    type: "income" | "expense";
    description: string;
    amount: number;
    date: string;
  }>;
  recurringExpenses: Array<{
    id: string;
    description: string;
    amount: number;
    date: string;
    category: string;
  }>;
  condominiumName: string;
}

export function DashboardContent({
  balance,
  overduePayments,
  overdueAmount,
  recentMovements,
  recurringExpenses,
  condominiumName,
}: DashboardContentProps) {
  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("pt-PT", {
      style: "currency",
      currency: "EUR",
    }).format(value);

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Visão geral do {condominiumName}
        </p>
      </div>

      {/* Alert for overdue */}
      {overduePayments > 0 && (
        <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-destructive">
              Existem {overduePayments} pagamento(s) em atraso
            </p>
            <p className="text-sm text-destructive/80">
              Valor total em dívida: {formatCurrency(overdueAmount)}
            </p>
          </div>
        </div>
      )}

      {/* Metric Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Saldo do Condomínio
            </CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div
              className={`text-2xl font-bold ${
                balance >= 0 ? "text-green-600" : "text-red-600"
              }`}
            >
              {formatCurrency(balance)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Total recebido - Total gasto
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Cotas em Atraso
            </CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{overduePayments}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {formatCurrency(overdueAmount)} em dívida
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Despesas Recorrentes
            </CardTitle>
            <CalendarClock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {recurringExpenses.length}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Próximos 30 dias
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Movements & Recurring */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Recent Movements */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Últimas Movimentações</CardTitle>
            <CardDescription>
              Últimas 5 entradas e saídas
            </CardDescription>
          </CardHeader>
          <CardContent>
            {recentMovements.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p className="text-sm">Ainda não existem movimentações.</p>
                <p className="text-xs mt-1">
                  Comece por criar cotas ou registar despesas.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentMovements.map((movement) => (
                  <div
                    key={movement.id}
                    className="flex items-center justify-between py-2"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`h-8 w-8 rounded-full flex items-center justify-center ${
                          movement.type === "income"
                            ? "bg-green-100 text-green-600"
                            : "bg-red-100 text-red-600"
                        }`}
                      >
                        {movement.type === "income" ? (
                          <ArrowUpRight className="h-4 w-4" />
                        ) : (
                          <ArrowDownRight className="h-4 w-4" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium leading-none">
                          {movement.description}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {format(new Date(movement.date), "d MMM yyyy", {
                            locale: pt,
                          })}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-sm font-medium ${
                        movement.type === "income"
                          ? "text-green-600"
                          : "text-red-600"
                      }`}
                    >
                      {movement.type === "income" ? "+" : "-"}
                      {formatCurrency(movement.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recurring Expenses */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Despesas Recorrentes</CardTitle>
            <CardDescription>Próximas despesas programadas</CardDescription>
          </CardHeader>
          <CardContent>
            {recurringExpenses.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p className="text-sm">Sem despesas recorrentes registadas.</p>
                <p className="text-xs mt-1">
                  Registe despesas como eletricidade, limpeza, etc.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {recurringExpenses.map((expense) => (
                  <div
                    key={expense.id}
                    className="flex items-center justify-between py-2"
                  >
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="text-xs">
                        {EXPENSE_CATEGORY_LABELS[
                          expense.category as ExpenseCategory
                        ] || expense.category}
                      </Badge>
                      <span className="text-sm">{expense.description}</span>
                    </div>
                    <span className="text-sm font-medium">
                      {formatCurrency(expense.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
