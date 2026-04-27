import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

// Toggle payment status (PENDING/PAID)
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { id } = await params;

  const payment = await prisma.feePayment.findFirst({
    where: { id },
    include: {
      fee: {
        include: { condominium: { select: { userId: true } } },
      },
    },
  });

  if (!payment || payment.fee.condominium.userId !== session.user.id) {
    return NextResponse.json({ error: "Não encontrado" }, { status: 404 });
  }

  const newStatus = payment.status === "PAID" ? "PENDING" : "PAID";

  const updated = await prisma.feePayment.update({
    where: { id },
    data: {
      status: newStatus,
      amount: newStatus === "PAID" ? payment.dueAmount : 0,
      paidAt: newStatus === "PAID" ? new Date() : null,
    },
  });

  return NextResponse.json(updated);
}
