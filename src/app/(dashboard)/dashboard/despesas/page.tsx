import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { DespesasContent } from "@/components/expenses/despesas-content";

export default async function DespesasPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const condominium = await prisma.condominium.findFirst({
    where: { userId: session.user.id },
  });

  if (!condominium) redirect("/dashboard/configuracoes");

  const expenses = await prisma.expense.findMany({
    where: { condominiumId: condominium.id },
    include: {
      supplier: { select: { id: true, name: true } },
      documents: true,
    },
    orderBy: { date: "desc" },
  });

  const suppliers = await prisma.supplier.findMany({
    where: { condominiumId: condominium.id },
    orderBy: { name: "asc" },
  });

  return (
    <DespesasContent
      condominiumId={condominium.id}
      expenses={expenses.map((e) => ({
        id: e.id,
        description: e.description,
        amount: e.amount,
        date: e.date.toISOString(),
        category: e.category,
        isRecurring: e.isRecurring,
        recurrenceInterval: e.recurrenceInterval,
        isPaid: e.isPaid,
        supplierName: e.supplier?.name || null,
        supplierId: e.supplierId,
        documentsCount: e.documents.length,
      }))}
      suppliers={suppliers.map((s) => ({
        id: s.id,
        name: s.name,
      }))}
    />
  );
}
