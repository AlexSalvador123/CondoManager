import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ConfiguracoesContent } from "@/components/dashboard/configuracoes-content";

export default async function ConfiguracoesPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const condominium = await prisma.condominium.findFirst({
    where: { userId: session.user.id },
    include: {
      units: {
        include: {
          resident: true,
          feeValues: {
            orderBy: { year: "desc" },
          },
        },
        orderBy: { designation: "asc" },
      },
    },
  });

  const residents = condominium
    ? await prisma.resident.findMany({
        where: { condominiumId: condominium.id },
        orderBy: { name: "asc" },
      })
    : [];

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { password: true },
  });
  const hasPassword = Boolean(user?.password);

  return (
    <ConfiguracoesContent
      condominium={
        condominium
          ? {
              id: condominium.id,
              name: condominium.name,
              address: condominium.address,
              fiscalNumber: condominium.fiscalNumber,
              totalPermilage: condominium.totalPermilage,
            }
          : null
      }
      units={(condominium?.units || []).map((u: { id: string; designation: string; floor: string | null; permilage: number; residentId: string | null; resident: { name: string } | null; feeValues: Array<{ year: number; amount: number }> }) => ({
        id: u.id,
        designation: u.designation,
        floor: u.floor,
        permilage: u.permilage,
        residentId: u.residentId,
        residentName: u.resident?.name || null,
        feeValues: u.feeValues.map((fv: { year: number; amount: number }) => ({
          year: fv.year,
          amount: fv.amount,
        })),
      }))}
      residents={residents.map((r: { id: string; name: string }) => ({
        id: r.id,
        name: r.name,
      }))}
      userId={session.user.id}
      hasPassword={hasPassword}
    />
  );
}
