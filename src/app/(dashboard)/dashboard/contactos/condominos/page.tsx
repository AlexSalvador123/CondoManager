import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { CondominosContent } from "@/components/contacts/condominos-content";

export default async function CondominosPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const condominium = await prisma.condominium.findFirst({
    where: { userId: session.user.id },
  });

  if (!condominium) redirect("/dashboard/configuracoes");

  const residents = await prisma.resident.findMany({
    where: { condominiumId: condominium.id },
    include: {
      units: {
        select: { id: true, designation: true },
      },
    },
    orderBy: { name: "asc" },
  });

  return (
    <CondominosContent
      condominiumId={condominium.id}
      residents={residents.map((r) => ({
        id: r.id,
        name: r.name,
        email: r.email,
        phone: r.phone,
        notes: r.notes,
        units: r.units,
      }))}
    />
  );
}
