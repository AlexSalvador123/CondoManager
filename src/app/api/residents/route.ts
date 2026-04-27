import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { residentSchema } from "@/lib/validations";
import { checkResourceLimit } from "@/lib/plan-guard-server";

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

  const residents = await prisma.resident.findMany({
    where: { condominiumId },
    include: {
      units: {
        select: { id: true, designation: true },
      },
    },
    orderBy: { name: "asc" },
  });

  return NextResponse.json(residents);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const body = await req.json();
  const { condominiumId, ...rest } = body;

  const validation = residentSchema.safeParse(rest);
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

  // Plan limit check: maxResidents
  const residentCount = await prisma.resident.count({ where: { condominiumId } });
  const check = await checkResourceLimit(session.user.id, "maxResidents", residentCount);
  if (!check.allowed) {
    return NextResponse.json(
      { error: `Limite de ${check.limit} condóminos atingido no plano gratuito. Faça upgrade para Pro.`, code: "PLAN_LIMIT_REACHED" },
      { status: 403 }
    );
  }

  const resident = await prisma.resident.create({
    data: {
      ...validation.data,
      email: validation.data.email || null,
      condominiumId,
    },
  });

  return NextResponse.json(resident, { status: 201 });
}
