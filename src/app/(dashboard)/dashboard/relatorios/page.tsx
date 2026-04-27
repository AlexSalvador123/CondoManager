import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { RelatoriosContent } from "@/components/reports/relatorios-content";

export default async function RelatoriosPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const condominium = await prisma.condominium.findFirst({
    where: { userId: session.user.id },
  });

  if (!condominium) redirect("/dashboard/configuracoes");

  return (
    <RelatoriosContent
      condominiumId={condominium.id}
      condominiumName={condominium.name}
    />
  );
}
