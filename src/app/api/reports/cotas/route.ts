import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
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
          payments: {
            include: {
              unit: { select: { designation: true, permilage: true } },
            },
            orderBy: { unit: { designation: "asc" } },
          },
        },
        orderBy: { dueDate: "asc" },
      },
    },
  });

  if (!condominium) {
    return NextResponse.json({ error: "Não encontrado" }, { status: 404 });
  }

  // Generate simple HTML-based PDF-like report
  const periodStr = `${format(new Date(startDate), "dd/MM/yyyy")} a ${format(new Date(endDate), "dd/MM/yyyy")}`;
  const generatedAt = format(new Date(), "dd/MM/yyyy 'às' HH:mm", { locale: pt });

  let html = `
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; padding: 40px; color: #333; }
        h1 { font-size: 20px; margin-bottom: 4px; }
        h2 { font-size: 16px; color: #666; margin-bottom: 20px; }
        .meta { font-size: 12px; color: #888; margin-bottom: 30px; }
        table { width: 100%; border-collapse: collapse; margin-top: 16px; }
        th { background: #f5f5f5; text-align: left; padding: 8px 12px; font-size: 12px; border-bottom: 2px solid #ddd; }
        td { padding: 8px 12px; font-size: 12px; border-bottom: 1px solid #eee; }
        .paid { color: #16a34a; }
        .pending { color: #ca8a04; }
        .overdue { color: #dc2626; font-weight: bold; }
        .right { text-align: right; }
        .total-row { font-weight: bold; background: #f9f9f9; }
      </style>
    </head>
    <body>
      <h1>Mapa de Cotas — ${condominium.name}</h1>
      <h2>Período: ${periodStr}</h2>
      <div class="meta">Gerado em: ${generatedAt}</div>
  `;

  for (const fee of condominium.fees) {
    const statusLabels: Record<string, string> = { PAID: "Pago", PENDING: "Pendente", OVERDUE: "Em atraso" };
    html += `
      <h3>${fee.description} — Vencimento: ${format(fee.dueDate, "dd/MM/yyyy")}</h3>
      <table>
        <tr><th>Fração</th><th>Permilagem</th><th class="right">Valor</th><th>Estado</th><th>Data Pagamento</th></tr>
    `;
    for (const p of fee.payments) {
      const statusClass = p.status === "PAID" ? "paid" : p.status === "OVERDUE" ? "overdue" : "pending";
      html += `
        <tr>
          <td>${p.unit.designation}</td>
          <td>${p.unit.permilage}‰</td>
          <td class="right">${p.dueAmount.toFixed(2)} €</td>
          <td class="${statusClass}">${statusLabels[p.status] || p.status}</td>
          <td>${p.paidAt ? format(p.paidAt, "dd/MM/yyyy") : "—"}</td>
        </tr>
      `;
    }
    const totalPaid = fee.payments.filter((p: { status: string }) => p.status === "PAID").reduce((s: number, p: { amount: number }) => s + p.amount, 0);
    html += `
      <tr class="total-row"><td colspan="2">Total</td><td class="right">${fee.totalAmount.toFixed(2)} €</td><td colspan="2">Cobrado: ${totalPaid.toFixed(2)} €</td></tr>
    </table>`;
  }

  html += `</body></html>`;

  return new NextResponse(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="mapa-cotas.html"`,
    },
  });
}
