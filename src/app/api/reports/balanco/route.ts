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
    include: {
      fees: {
        where: {
          dueDate: {
            gte: new Date(startDate),
            lte: new Date(endDate + "T23:59:59"),
          },
        },
        include: {
          payments: true,
        },
      },
    },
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
  });

  // Calculate totals
  let totalReceived = 0;
  let totalDue = 0;
  for (const fee of condominium.fees) {
    for (const payment of fee.payments) {
      totalDue += payment.dueAmount;
      if (payment.status === "PAID") {
        totalReceived += payment.amount;
      }
    }
  }

  let totalExpenses = 0;
  const expenseByCategory: Record<string, number> = {};
  for (const exp of expenses) {
    totalExpenses += exp.amount;
    const cat = exp.category as ExpenseCategory;
    expenseByCategory[cat] = (expenseByCategory[cat] || 0) + exp.amount;
  }

  const balance = totalReceived - totalExpenses;
  const periodStr = `${format(new Date(startDate), "dd/MM/yyyy")} a ${format(new Date(endDate), "dd/MM/yyyy")}`;
  const generatedAt = format(new Date(), "dd/MM/yyyy 'às' HH:mm", { locale: pt });

  const html = `
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; padding: 40px; color: #333; }
        h1 { font-size: 20px; margin-bottom: 4px; }
        h2 { font-size: 16px; color: #666; margin-bottom: 20px; }
        .meta { font-size: 12px; color: #888; margin-bottom: 30px; }
        .section { margin-bottom: 24px; }
        .section-title { font-size: 14px; font-weight: bold; margin-bottom: 12px; }
        table { width: 100%; border-collapse: collapse; margin-top: 8px; }
        th { background: #f5f5f5; text-align: left; padding: 8px 12px; font-size: 12px; border-bottom: 2px solid #ddd; }
        td { padding: 8px 12px; font-size: 12px; border-bottom: 1px solid #eee; }
        .right { text-align: right; }
        .balance-box { margin-top: 24px; padding: 16px; border-radius: 4px; font-size: 18px; font-weight: bold; }
        .positive { background: #dcfce7; color: #16a34a; }
        .negative { background: #fef2f2; color: #dc2626; }
        .summary-row td { font-size: 14px; padding: 12px; }
      </style>
    </head>
    <body>
      <h1>Balanço do Condomínio — ${condominium.name}</h1>
      <h2>Período: ${periodStr}</h2>
      <div class="meta">Gerado em: ${generatedAt}</div>

      <div class="section">
        <div class="section-title">Receitas (Cotas Recebidas)</div>
        <table>
          <tr><th>Descrição</th><th class="right">Valor Previsto</th><th class="right">Valor Recebido</th></tr>
          ${condominium.fees.map((fee) => {
            const received = fee.payments
              .filter((p: { status: string }) => p.status === "PAID")
              .reduce((s: number, p: { amount: number }) => s + p.amount, 0);
            return `<tr><td>${fee.description}</td><td class="right">${fee.totalAmount.toFixed(2)} €</td><td class="right">${received.toFixed(2)} €</td></tr>`;
          }).join("")}
          <tr class="summary-row" style="font-weight:bold;background:#f9f9f9">
            <td>Total</td>
            <td class="right">${totalDue.toFixed(2)} €</td>
            <td class="right">${totalReceived.toFixed(2)} €</td>
          </tr>
        </table>
      </div>

      <div class="section">
        <div class="section-title">Despesas por Categoria</div>
        <table>
          <tr><th>Categoria</th><th class="right">Valor</th></tr>
          ${Object.entries(expenseByCategory).map(([cat, amount]) =>
            `<tr><td>${EXPENSE_CATEGORY_LABELS[cat as ExpenseCategory] || cat}</td><td class="right">${amount.toFixed(2)} €</td></tr>`
          ).join("")}
          <tr class="summary-row" style="font-weight:bold;background:#f9f9f9">
            <td>Total Despesas</td>
            <td class="right">${totalExpenses.toFixed(2)} €</td>
          </tr>
        </table>
      </div>

      <div class="balance-box ${balance >= 0 ? "positive" : "negative"}">
        Saldo: ${balance >= 0 ? "+" : ""}${balance.toFixed(2)} €
      </div>
    </body>
    </html>
  `;

  return new NextResponse(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="balanco.html"`,
    },
  });
}
