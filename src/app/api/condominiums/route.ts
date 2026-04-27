import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { condominiumSchema } from "@/lib/validations";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const condominiums = await prisma.condominium.findMany({
    where: { userId: session.user.id },
    include: { units: true },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(condominiums);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const body = await req.json();
  const validation = condominiumSchema.safeParse(body);

  if (!validation.success) {
    return NextResponse.json(
      { error: validation.error.issues[0].message },
      { status: 400 }
    );
  }

  const condominium = await prisma.condominium.create({
    data: {
      ...validation.data,
      userId: session.user.id,
    },
  });

  return NextResponse.json(condominium, { status: 201 });
}
