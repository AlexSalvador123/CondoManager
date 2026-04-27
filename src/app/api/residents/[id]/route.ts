import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { residentSchema } from "@/lib/validations";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { id } = await params;

  const resident = await prisma.resident.findFirst({
    where: { id },
    include: {
      condominium: { select: { userId: true } },
      units: {
        select: { id: true, designation: true },
        orderBy: { designation: "asc" },
      },
    },
  });

  if (!resident || resident.condominium.userId !== session.user.id) {
    return NextResponse.json({ error: "Não encontrado" }, { status: 404 });
  }

  return NextResponse.json(resident);
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { id } = await params;
  const body = await req.json();
  const validation = residentSchema.safeParse(body);

  if (!validation.success) {
    return NextResponse.json(
      { error: validation.error.issues[0].message },
      { status: 400 }
    );
  }

  const resident = await prisma.resident.findFirst({
    where: { id },
    include: { condominium: { select: { userId: true } } },
  });

  if (!resident || resident.condominium.userId !== session.user.id) {
    return NextResponse.json({ error: "Não encontrado" }, { status: 404 });
  }

  const updated = await prisma.resident.update({
    where: { id },
    data: {
      ...validation.data,
      email: validation.data.email || null,
    },
  });

  return NextResponse.json(updated);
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

  const resident = await prisma.resident.findFirst({
    where: { id },
    include: { condominium: { select: { userId: true } } },
  });

  if (!resident || resident.condominium.userId !== session.user.id) {
    return NextResponse.json({ error: "Não encontrado" }, { status: 404 });
  }

  await prisma.resident.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
