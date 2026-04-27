import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { CotasContent } from "@/components/fees/cotas-content";

export default async function CotasPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const condominium = await prisma.condominium.findFirst({
    where: { userId: session.user.id },
    include: {
      units: {
        orderBy: { designation: "asc" },
      },
    },
  });

  if (!condominium) redirect("/dashboard/configuracoes");

  const fees = await prisma.fee.findMany({
    where: { condominiumId: condominium.id },
    include: {
      payments: {
        include: {
          unit: {
            select: { id: true, designation: true, permilage: true },
          },
        },
        orderBy: { unit: { designation: "asc" } },
      },
    },
    orderBy: { dueDate: "desc" },
  });

  return (
    <CotasContent
      condominiumId={condominium.id}
      fees={fees.map((f) => ({
        id: f.id,
        type: f.type,
        description: f.description,
        totalAmount: f.totalAmount,
        dueDate: f.dueDate.toISOString(),
        payments: f.payments.map((p) => ({
          id: p.id,
          amount: p.amount,
          dueAmount: p.dueAmount,
          status: p.status,
          paidAt: p.paidAt?.toISOString() || null,
          unitDesignation: p.unit.designation,
          unitId: p.unit.id,
        })),
      }))}
      units={condominium.units.map((u) => ({
        id: u.id,
        designation: u.designation,
      }))}
    />
  );
}
