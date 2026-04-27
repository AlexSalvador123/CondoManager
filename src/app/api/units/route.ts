import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { unitSchema } from "@/lib/validations";
import { checkResourceLimit } from "@/lib/plan-guard-server";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const body = await req.json();
  const { condominiumId, ...rest } = body;

  const validation = unitSchema.safeParse(rest);
  if (!validation.success) {
    return NextResponse.json(
      { error: validation.error.issues[0].message },
      { status: 400 }
    );
  }

  // Verify ownership
  const condominium = await prisma.condominium.findFirst({
    where: { id: condominiumId, userId: session.user.id },
  });

  if (!condominium) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 403 });
  }

  // Plan limit check: maxUnitsPerCondominium
  const unitCount = await prisma.unit.count({ where: { condominiumId } });
  const check = await checkResourceLimit(session.user.id, "maxUnitsPerCondominium", unitCount);
  if (!check.allowed) {
    return NextResponse.json(
      { error: `Limite de ${check.limit} frações atingido no plano gratuito. Faça upgrade para Pro.`, code: "PLAN_LIMIT_REACHED" },
      { status: 403 }
    );
  }

  const unit = await prisma.unit.create({
    data: {
      ...validation.data,
      residentId: validation.data.residentId || null,
      condominiumId,
    },
  });

  return NextResponse.json(unit, { status: 201 });
}
