import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { id } = await params;

  const fee = await prisma.fee.findFirst({
    where: { id },
    include: {
      condominium: { select: { userId: true, name: true } },
      payments: {
        include: {
          unit: {
            select: { id: true, designation: true, permilage: true, resident: true },
          },
        },
        orderBy: { unit: { designation: "asc" } },
      },
    },
  });

  if (!fee || fee.condominium.userId !== session.user.id) {
    return NextResponse.json({ error: "Não encontrado" }, { status: 404 });
  }

  return NextResponse.json(fee);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { id } = await params;

  const fee = await prisma.fee.findFirst({
    where: { id },
    include: { condominium: { select: { userId: true } } },
  });

  if (!fee || fee.condominium.userId !== session.user.id) {
    return NextResponse.json({ error: "Não encontrado" }, { status: 404 });
  }

  await prisma.fee.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
