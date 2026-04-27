import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { NovaCotaContent } from "@/components/fees/nova-cota-content";

export default async function NovaCotaPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const condominium = await prisma.condominium.findFirst({
    where: { userId: session.user.id },
    include: {
      units: {
        orderBy: { designation: "asc" },
        select: {
          id: true,
          designation: true,
          permilage: true,
          feeValues: {
            orderBy: { year: "desc" },
          },
        },
      },
    },
  });

  if (!condominium) redirect("/dashboard/configuracoes");

  return (
    <NovaCotaContent
      condominiumId={condominium.id}
      totalPermilage={condominium.totalPermilage}
      units={condominium.units.map((u: { id: string; designation: string; permilage: number; feeValues: Array<{ year: number; amount: number }> }) => ({
        id: u.id,
        designation: u.designation,
        permilage: u.permilage,
        feeValues: u.feeValues.map((fv: { year: number; amount: number }) => ({
          year: fv.year,
          amount: fv.amount,
        })),
      }))}
    />
  );
}
