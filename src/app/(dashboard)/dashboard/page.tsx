import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { DashboardContent } from "@/components/dashboard/dashboard-content";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  // Buscar o primeiro condomínio do utilizador
  const condominium = await prisma.condominium.findFirst({
    where: { userId: session.user.id },
    include: {
      units: true,
      fees: {
        include: {
          payments: true,
        },
        orderBy: { dueDate: "desc" },
      },
      expenses: {
        orderBy: { date: "desc" },
        take: 10,
      },
    },
  });

  if (!condominium) {
    redirect("/dashboard/configuracoes");
  }

  // Calcular métricas
  const totalReceived = condominium.fees.reduce((sum, fee) => {
    return (
      sum +
      fee.payments
        .filter((p) => p.status === "PAID")
        .reduce((pSum, p) => pSum + p.amount, 0)
    );
  }, 0);

  const totalExpenses = condominium.expenses.reduce(
    (sum, exp) => sum + exp.amount,
    0
  );

  const balance = totalReceived - totalExpenses;

  const overduePayments = condominium.fees.reduce((sum, fee) => {
    return (
      sum + fee.payments.filter((p) => p.status === "OVERDUE").length
    );
  }, 0);

  const overdueAmount = condominium.fees.reduce((sum, fee) => {
    return (
      sum +
      fee.payments
        .filter((p) => p.status === "OVERDUE")
        .reduce((pSum, p) => pSum + p.dueAmount - p.amount, 0)
    );
  }, 0);

  // Últimas movimentações
  const recentPayments = condominium.fees
    .flatMap((fee) =>
      fee.payments
        .filter((p) => p.status === "PAID" && p.paidAt)
        .map((p) => ({
          id: p.id,
          type: "income" as const,
          description: `Cota - ${fee.description}`,
          amount: p.amount,
          date: p.paidAt!.toISOString(),
        }))
    )
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  const recentExpenses = condominium.expenses.slice(0, 5).map((exp) => ({
    id: exp.id,
    type: "expense" as const,
    description: exp.description,
    amount: exp.amount,
    date: exp.date.toISOString(),
  }));

  const recentMovements = [...recentPayments, ...recentExpenses]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  // Próximas despesas recorrentes
  const recurringExpenses = condominium.expenses
    .filter((exp) => exp.isRecurring)
    .slice(0, 5)
    .map((exp) => ({
      id: exp.id,
      description: exp.description,
      amount: exp.amount,
      date: exp.date.toISOString(),
      category: exp.category,
    }));

  return (
    <DashboardContent
      balance={balance}
      overduePayments={overduePayments}
      overdueAmount={overdueAmount}
      recentMovements={recentMovements}
      recurringExpenses={recurringExpenses}
      condominiumName={condominium.name}
    />
  );
}
