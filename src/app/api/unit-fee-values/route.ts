import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

// GET — buscar valores de cotas para um condomínio e ano
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const condominiumId = searchParams.get("condominiumId");
  const year = searchParams.get("year");

  if (!condominiumId) {
    return NextResponse.json(
      { error: "condominiumId é obrigatório" },
      { status: 400 }
    );
  }

  const condominium = await prisma.condominium.findFirst({
    where: { id: condominiumId, userId: session.user.id },
  });

  if (!condominium) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 403 });
  }

  const where: Record<string, unknown> = {
    unit: { condominiumId },
  };
  if (year) {
    where.year = parseInt(year);
  }

  const feeValues = await prisma.unitFeeValue.findMany({
    where,
    include: {
      unit: {
        select: { id: true, designation: true, permilage: true, floor: true },
      },
    },
    orderBy: [{ year: "desc" }, { unit: { designation: "asc" } }],
  });

  return NextResponse.json(feeValues);
}

// POST — guardar/atualizar valores de cotas em bulk para um ano
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const body = await req.json();
  const { condominiumId, year, values } = body as {
    condominiumId: string;
    year: number;
    values: Array<{ unitId: string; amount: number }>;
  };

  if (!condominiumId || !year || !values || !Array.isArray(values)) {
    return NextResponse.json(
      { error: "Dados inválidos" },
      { status: 400 }
    );
  }

  const condominium = await prisma.condominium.findFirst({
    where: { id: condominiumId, userId: session.user.id },
    include: { units: { select: { id: true } } },
  });

  if (!condominium) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 403 });
  }

  // Validar que todos os unitIds pertencem ao condomínio
  const condoUnitIds = new Set(condominium.units.map((u: { id: string }) => u.id));
  for (const v of values) {
    if (!condoUnitIds.has(v.unitId)) {
      return NextResponse.json(
        { error: `Fração ${v.unitId} não pertence a este condomínio` },
        { status: 400 }
      );
    }
    if (typeof v.amount !== "number" || v.amount < 0) {
      return NextResponse.json(
        { error: "Valor inválido" },
        { status: 400 }
      );
    }
  }

  // Upsert de cada valor (criar ou atualizar)
  const results = await Promise.all(
    values.map((v) =>
      prisma.unitFeeValue.upsert({
        where: {
          unitId_year: { unitId: v.unitId, year },
        },
        create: {
          unitId: v.unitId,
          year,
          amount: Math.round(v.amount * 100) / 100,
        },
        update: {
          amount: Math.round(v.amount * 100) / 100,
        },
      })
    )
  );

  return NextResponse.json(results, { status: 200 });
}
