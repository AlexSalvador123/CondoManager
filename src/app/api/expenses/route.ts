import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { expenseSchema } from "@/lib/validations";
import { checkResourceLimit, checkFeatureAccess } from "@/lib/plan-guard-server";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const condominiumId = searchParams.get("condominiumId");

  if (!condominiumId) {
    return NextResponse.json({ error: "condominiumId é obrigatório" }, { status: 400 });
  }

  const condominium = await prisma.condominium.findFirst({
    where: { id: condominiumId, userId: session.user.id },
  });

  if (!condominium) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 403 });
  }

  const expenses = await prisma.expense.findMany({
    where: { condominiumId },
    include: {
      supplier: { select: { id: true, name: true } },
      documents: true,
    },
    orderBy: { date: "desc" },
  });

  return NextResponse.json(expenses);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const body = await req.json();
  const { condominiumId, ...rest } = body;

  const validation = expenseSchema.safeParse(rest);
  if (!validation.success) {
    return NextResponse.json(
      { error: validation.error.issues[0].message },
      { status: 400 }
    );
  }

  const condominium = await prisma.condominium.findFirst({
    where: { id: condominiumId, userId: session.user.id },
  });

  if (!condominium) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 403 });
  }

  // Plan limit check: maxExpensesPerMonth
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const expenseCountThisMonth = await prisma.expense.count({
    where: {
      condominiumId,
      date: { gte: startOfMonth, lte: endOfMonth },
    },
  });
  const limitCheck = await checkResourceLimit(session.user.id, "maxExpensesPerMonth", expenseCountThisMonth);
  if (!limitCheck.allowed) {
    return NextResponse.json(
      { error: `Limite de ${limitCheck.limit} despesas por mês atingido no plano gratuito. Faça upgrade para Pro.`, code: "PLAN_LIMIT_REACHED" },
      { status: 403 }
    );
  }

  // Plan feature check: recurringExpenses
  const { date, supplierId, recurrenceInterval, ...expenseData } = validation.data;
  if (expenseData.isRecurring) {
    const featureCheck = await checkFeatureAccess(session.user.id, "recurringExpenses");
    if (!featureCheck.allowed) {
      return NextResponse.json(
        { error: "Despesas recorrentes requerem o plano Pro.", code: "PLAN_LIMIT_REACHED" },
        { status: 403 }
      );
    }
  }

  const expense = await prisma.expense.create({
    data: {
      ...expenseData,
      date: new Date(date),
      supplierId: supplierId || null,
      recurrenceInterval: recurrenceInterval || null,
      condominiumId,
    },
    include: {
      supplier: { select: { id: true, name: true } },
    },
  });

  return NextResponse.json(expense, { status: 201 });
}
