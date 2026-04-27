import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import { EXPENSE_CATEGORY_LABELS } from "@/types";
import type { ExpenseCategory } from "@/types";
import { checkFeatureAccess } from "@/lib/plan-guard-server";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  // Plan feature check
  const featureCheck = await checkFeatureAccess(session.user.id, "pdfReports");
  if (!featureCheck.allowed) {
    return NextResponse.json(
      { error: "Relatórios PDF requerem o plano Pro.", code: "PLAN_LIMIT_REACHED" },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(req.url);
  const condominiumId = searchParams.get("condominiumId");
  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");

  if (!condominiumId || !startDate || !endDate) {
    return NextResponse.json({ error: "Parâmetros em falta" }, { status: 400 });
  }

  const condominium = await prisma.condominium.findFirst({
    where: { id: condominiumId, userId: session.user.id },
  });

  if (!condominium) {
    return NextResponse.json({ error: "Não encontrado" }, { status: 404 });
  }

  const expenses = await prisma.expense.findMany({
    where: {
      condominiumId,
      date: {
        gte: new Date(startDate),
        lte: new Date(endDate + "T23:59:59"),
      },
    },
    include: {
      supplier: { select: { name: true } },
    },
    orderBy: { date: "asc" },
  });

  const periodStr = `${format(new Date(startDate), "dd/MM/yyyy")} a ${format(new Date(endDate), "dd/MM/yyyy")}`;
  const generatedAt = format(new Date(), "dd/MM/yyyy 'às' HH:mm", { locale: pt });

  // Group by category
  const byCategory: Record<string, typeof expenses> = {};
  for (const exp of expenses) {
    if (!byCategory[exp.category]) byCategory[exp.category] = [];
    byCategory[exp.category].push(exp);
  }

  const total = expenses.reduce((s, e) => s + e.amount, 0);

  let html = `
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; padding: 40px; color: #333; }
        h1 { font-size: 20px; margin-bottom: 4px; }
        h2 { font-size: 16px; color: #666; margin-bottom: 20px; }
        h3 { font-size: 14px; margin-top: 24px; }
        .meta { font-size: 12px; color: #888; margin-bottom: 30px; }
        table { width: 100%; border-collapse: collapse; margin-top: 8px; }
        th { background: #f5f5f5; text-align: left; padding: 8px 12px; font-size: 12px; border-bottom: 2px solid #ddd; }
        td { padding: 8px 12px; font-size: 12px; border-bottom: 1px solid #eee; }
        .right { text-align: right; }
        .total-row { font-weight: bold; background: #f9f9f9; }
        .grand-total { font-size: 16px; margin-top: 24px; padding: 12px; background: #f5f5f5; border-radius: 4px; }
      </style>
    </head>
    <body>
      <h1>Mapa de Despesas — ${condominium.name}</h1>
      <h2>Período: ${periodStr}</h2>
      <div class="meta">Gerado em: ${generatedAt}</div>
  `;

  for (const [category, catExpenses] of Object.entries(byCategory)) {
    const catTotal = catExpenses.reduce((s, e) => s + e.amount, 0);
    const label = EXPENSE_CATEGORY_LABELS[category as ExpenseCategory] || category;
    html += `
      <h3>${label} — ${catTotal.toFixed(2)} €</h3>
      <table>
        <tr><th>Data</th><th>Descrição</th><th>Fornecedor</th><th class="right">Valor</th></tr>
    `;
    for (const exp of catExpenses) {
      html += `
        <tr>
          <td>${format(exp.date, "dd/MM/yyyy")}</td>
          <td>${exp.description}</td>
          <td>${exp.supplier?.name || "—"}</td>
          <td class="right">${exp.amount.toFixed(2)} €</td>
        </tr>
      `;
    }
    html += `</table>`;
  }

  html += `
    <div class="grand-total">Total de Despesas: <strong>${total.toFixed(2)} €</strong></div>
    </body></html>
  `;

  return new NextResponse(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="mapa-despesas.html"`,
    },
  });
}
