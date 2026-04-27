import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { id } = await params;

  // Verify ownership
  const expense = await prisma.expense.findFirst({
    where: { id },
    include: { condominium: { select: { userId: true } } },
  });

  if (!expense || expense.condominium.userId !== session.user.id) {
    return NextResponse.json({ error: "Não encontrado" }, { status: 404 });
  }

  const formData = await req.formData();
  const file = formData.get("file") as File | null;

  if (!file) {
    return NextResponse.json({ error: "Ficheiro não fornecido" }, { status: 400 });
  }

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  // Create uploads directory
  const uploadDir = path.join(process.cwd(), "public", "uploads", "expenses");
  await mkdir(uploadDir, { recursive: true });

  // Generate unique filename
  const ext = path.extname(file.name);
  const fileName = `${id}-${Date.now()}${ext}`;
  const filePath = path.join(uploadDir, fileName);

  await writeFile(filePath, buffer);

  const document = await prisma.expenseDocument.create({
    data: {
      fileName: file.name,
      filePath: `/uploads/expenses/${fileName}`,
      fileType: file.type,
      expenseId: id,
    },
  });

  return NextResponse.json(document, { status: 201 });
}
