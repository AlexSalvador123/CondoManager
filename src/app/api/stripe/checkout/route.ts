import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { stripe, STRIPE_PRICE_IDS, getOrCreateStripeCustomer } from "@/lib/stripe";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    // Rate limit: 5 tentativas por IP em 10 minutos
    const ip = getClientIp(req);
    const rateLimited = await checkRateLimit(ip, "checkout");
    if (rateLimited) return rateLimited;

    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
    }

    const { billingCycle } = await req.json();

    if (!["MONTHLY", "ANNUAL"].includes(billingCycle)) {
      return NextResponse.json(
        { error: "Ciclo de faturação inválido" },
        { status: 400 }
      );
    }

    const priceId =
      billingCycle === "ANNUAL"
        ? STRIPE_PRICE_IDS.PRO_ANNUAL
        : STRIPE_PRICE_IDS.PRO_MONTHLY;

    if (!priceId) {
      return NextResponse.json(
        { error: "Price ID do Stripe não configurado" },
        { status: 500 }
      );
    }

    // Buscar utilizador
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        plan: true,
        stripeCustomerId: true,
        stripeSubscriptionId: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: "Utilizador não encontrado" }, { status: 404 });
    }

    // Se já é PRO, redirecionar para portal
    if (user.plan === "PRO" && user.stripeSubscriptionId) {
      return NextResponse.json(
        { error: "Já possui o plano Pro. Use o portal para gerir a subscrição." },
        { status: 400 }
      );
    }

    // Criar/obter customer
    const customerId = await getOrCreateStripeCustomer(
      user.id,
      user.email,
      user.name,
      user.stripeCustomerId
    );

    // Guardar customerId se ainda não existia
    if (!user.stripeCustomerId) {
      await prisma.user.update({
        where: { id: user.id },
        data: { stripeCustomerId: customerId },
      });
    }

    // Criar checkout session
    const checkoutSession = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: "subscription",
      payment_method_types: ["card"],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      success_url: `${process.env.NEXTAUTH_URL}/dashboard/configuracoes/plano?success=true`,
      cancel_url: `${process.env.NEXTAUTH_URL}/dashboard/configuracoes/plano?canceled=true`,
      subscription_data: {
        metadata: {
          userId: user.id,
        },
      },
      metadata: {
        userId: user.id,
        billingCycle,
      },
      allow_promotion_codes: true,
    });

    return NextResponse.json({ url: checkoutSession.url });
  } catch (error) {
    console.error("[STRIPE_CHECKOUT]", error);
    return NextResponse.json(
      { error: "Erro ao criar sessão de pagamento" },
      { status: 500 }
    );
  }
}
