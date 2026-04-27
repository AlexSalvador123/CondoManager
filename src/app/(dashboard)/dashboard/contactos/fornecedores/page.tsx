import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { FornecedoresContent } from "@/components/contacts/fornecedores-content";

export default async function FornecedoresPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const condominium = await prisma.condominium.findFirst({
    where: { userId: session.user.id },
  });

  if (!condominium) redirect("/dashboard/configuracoes");

  const suppliers = await prisma.supplier.findMany({
    where: { condominiumId: condominium.id },
    orderBy: { name: "asc" },
  });

  return (
    <FornecedoresContent
      condominiumId={condominium.id}
      suppliers={suppliers.map((s) => ({
        id: s.id,
        name: s.name,
        service: s.service,
        phone: s.phone,
        email: s.email,
        fiscalNumber: s.fiscalNumber,
        notes: s.notes,
      }))}
    />
  );
}
