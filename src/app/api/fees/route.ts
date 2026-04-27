import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { feeSchema } from "@/lib/validations";
import { checkFeatureAccess } from "@/lib/plan-guard-server";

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

  const fees = await prisma.fee.findMany({
    where: { condominiumId },
    include: {
      payments: {
        include: {
          unit: {
            select: { id: true, designation: true, permilage: true },
          },
        },
      },
    },
    orderBy: { dueDate: "desc" },
  });

  return NextResponse.json(fees);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const body = await req.json();
  const { condominiumId, ...rest } = body;

  const validation = feeSchema.safeParse(rest);
  if (!validation.success) {
    return NextResponse.json(
      { error: validation.error.issues[0].message },
      { status: 400 }
    );
  }

  const condominium = await prisma.condominium.findFirst({
    where: { id: condominiumId, userId: session.user.id },
    include: {
      units: {
        include: {
          feeValues: true,
        },
      },
    },
  });

  if (!condominium) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 403 });
  }

  // Plan feature check: extraordinaryFees, customFees
  const feeType = validation.data.type;
  if (feeType === "EXTRAORDINARY") {
    const featureCheck = await checkFeatureAccess(session.user.id, "extraordinaryFees");
    if (!featureCheck.allowed) {
      return NextResponse.json(
        { error: "Cotas extraordinárias requerem o plano Pro.", code: "PLAN_LIMIT_REACHED" },
        { status: 403 }
      );
    }
  }
  if (feeType === "CUSTOM") {
    const featureCheck = await checkFeatureAccess(session.user.id, "customFees");
    if (!featureCheck.allowed) {
      return NextResponse.json(
        { error: "Cotas avulsas requerem o plano Pro.", code: "PLAN_LIMIT_REACHED" },
        { status: 403 }
      );
    }
  }

  if (condominium.units.length === 0) {
    return NextResponse.json(
      { error: "Adicione frações ao condomínio antes de criar cotas" },
      { status: 400 }
    );
  }

  const { type, description, totalAmount, dueDate, customValues } = validation.data;

  // Determinar valor por fração conforme o tipo:
  // ORDINARY → valores fixos definidos por ano (UnitFeeValue)
  // EXTRAORDINARY → distribuir por permilagem
  // CUSTOM → valores individuais definidos no formulário
  const feeYear = new Date(dueDate).getFullYear();

  // Para CUSTOM, construir mapa de valores e calcular total
  const customValuesMap = new Map<string, number>();
  if (type === "CUSTOM" && customValues) {
    for (const cv of customValues) {
      customValuesMap.set(cv.unitId, cv.amount);
    }
  }

  const computedTotal =
    type === "CUSTOM"
      ? Array.from(customValuesMap.values()).reduce((sum, v) => sum + v, 0)
      : totalAmount;

  const fee = await prisma.fee.create({
    data: {
      type,
      description,
      totalAmount: Math.round(computedTotal * 100) / 100,
      dueDate: new Date(dueDate),
      condominiumId,
      payments: {
        create: condominium.units.map((unit: { id: string; permilage: number; feeValues: Array<{ year: number; amount: number }> }) => {
          let dueAmount: number;

          if (type === "ORDINARY") {
            // Usar o valor fixo definido para este ano
            const feeValue = unit.feeValues.find(
              (fv: { year: number }) => fv.year === feeYear
            );
            dueAmount = feeValue ? feeValue.amount : 0;
          } else if (type === "CUSTOM") {
            // Usar o valor individual definido no formulário
            dueAmount = customValuesMap.get(unit.id) ?? 0;
          } else {
            // Extraordinárias: distribuir por permilagem
            dueAmount =
              (unit.permilage / condominium.totalPermilage) * totalAmount;
          }

          return {
            amount: 0,
            dueAmount: Math.round(dueAmount * 100) / 100,
            status: "PENDING" as const,
            unitId: unit.id,
          };
        }),
      },
    },
    include: {
      payments: {
        include: { unit: true },
      },
    },
  });

  return NextResponse.json(fee, { status: 201 });
}
