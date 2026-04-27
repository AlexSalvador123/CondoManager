import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PlanPageContent } from "@/components/plan/plan-page-content";

export default async function PlanoPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  return <PlanPageContent />;
}
