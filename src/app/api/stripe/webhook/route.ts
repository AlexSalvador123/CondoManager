import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import type Stripe from "stripe";

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

/**
 * Obtém a data de fim do período atual a partir dos items da subscrição.
 * No Stripe v22+, current_period_end está nos SubscriptionItems, não na Subscription.
 */
function getPeriodEnd(subscription: Stripe.Subscription): Date | null {
  const firstItem = subscription.items?.data?.[0];
  if (firstItem?.current_period_end) {
    return new Date(firstItem.current_period_end * 1000);
  }
  return null;
}

/**
 * Obtém o subscriptionId a partir de um Invoice (v22: parent.subscription_details.subscription)
 */
function getSubscriptionIdFromInvoice(invoice: Stripe.Invoice): string | null {
  const subDetails = invoice.parent?.subscription_details;
  if (!subDetails) return null;
  if (typeof subDetails.subscription === "string") {
    return subDetails.subscription;
  }
  if (subDetails.subscription?.id) {
    return subDetails.subscription.id;
  }
  return null;
}

export async function POST(req: NextRequest) {
  if (!webhookSecret) {
    console.error("[STRIPE_WEBHOOK] STRIPE_WEBHOOK_SECRET não definido");
    return NextResponse.json(
      { error: "Webhook secret não configurado" },
      { status: 500 }
    );
  }

  const body = await req.text();
  const signature = req.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "Sem assinatura" }, { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (err) {
    console.error("[STRIPE_WEBHOOK] Assinatura inválida:", err);
    return NextResponse.json(
      { error: "Assinatura inválida" },
      { status: 400 }
    );
  }

  try {
    switch (event.type) {
      // ============================================
      // Checkout concluído → ativar PRO
      // ============================================
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;

        if (session.mode === "subscription" && session.subscription) {
          const userId = session.metadata?.userId;
          if (!userId) {
            console.error("[STRIPE_WEBHOOK] checkout.session.completed sem userId");
            break;
          }

          const subscriptionId =
            typeof session.subscription === "string"
              ? session.subscription
              : session.subscription.id;

          const subscription = await stripe.subscriptions.retrieve(subscriptionId);

          const billingCycle =
            session.metadata?.billingCycle === "ANNUAL" ? "ANNUAL" : "MONTHLY";

          const periodEnd = getPeriodEnd(subscription);

          await prisma.user.update({
            where: { id: userId },
            data: {
              plan: "PRO",
              billingCycle,
              stripeCustomerId:
                typeof session.customer === "string"
                  ? session.customer
                  : session.customer?.id ?? null,
              stripeSubscriptionId: subscription.id,
              planExpiresAt: periodEnd,
            },
          });

          console.log(`[STRIPE_WEBHOOK] Utilizador ${userId} atualizado para PRO`);
        }
        break;
      }

      // ============================================
      // Subscrição renovada → atualizar data de expiração
      // ============================================
      case "invoice.payment_succeeded": {
        const invoice = event.data.object as Stripe.Invoice;

        if (invoice.billing_reason === "subscription_cycle") {
          const subscriptionId = getSubscriptionIdFromInvoice(invoice);
          if (!subscriptionId) break;

          const subscription = await stripe.subscriptions.retrieve(subscriptionId);
          const periodEnd = getPeriodEnd(subscription);

          // Tentar encontrar utilizador pela metadata ou pelo customerId
          const userId = subscription.metadata?.userId;
          const customerId =
            typeof invoice.customer === "string"
              ? invoice.customer
              : invoice.customer?.id;

          let user;
          if (userId) {
            user = { id: userId };
          } else if (customerId) {
            user = await prisma.user.findFirst({
              where: { stripeCustomerId: customerId },
              select: { id: true },
            });
          }

          if (user && periodEnd) {
            await prisma.user.update({
              where: { id: user.id },
              data: { planExpiresAt: periodEnd },
            });
            console.log(`[STRIPE_WEBHOOK] Renovação processada para utilizador ${user.id}`);
          }
        }
        break;
      }

      // ============================================
      // Subscrição cancelada → reverter para FREE
      // ============================================
      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;

        const userId = subscription.metadata?.userId;
        let user;

        if (userId) {
          user = { id: userId };
        } else {
          user = await prisma.user.findFirst({
            where: { stripeSubscriptionId: subscription.id },
            select: { id: true },
          });
        }

        if (user) {
          await prisma.user.update({
            where: { id: user.id },
            data: {
              plan: "FREE",
              billingCycle: null,
              stripeSubscriptionId: null,
              planExpiresAt: null,
            },
          });
          console.log(`[STRIPE_WEBHOOK] Utilizador ${user.id} revertido para FREE`);
        }
        break;
      }

      // ============================================
      // Subscrição atualizada (upgrade/downgrade)
      // ============================================
      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;

        // Se marcada para cancelar no fim do período, manter PRO
        if (subscription.cancel_at_period_end) {
          console.log(
            `[STRIPE_WEBHOOK] Subscrição ${subscription.id} marcada para cancelar no fim do período`
          );
          break;
        }

        const periodEnd = getPeriodEnd(subscription);

        const userId = subscription.metadata?.userId;
        let user;

        if (userId) {
          user = { id: userId };
        } else {
          user = await prisma.user.findFirst({
            where: { stripeSubscriptionId: subscription.id },
            select: { id: true },
          });
        }

        if (user) {
          await prisma.user.update({
            where: { id: user.id },
            data: {
              planExpiresAt: periodEnd,
              stripeSubscriptionId: subscription.id,
            },
          });
        }
        break;
      }

      // ============================================
      // Pagamento falhado
      // ============================================
      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId =
          typeof invoice.customer === "string"
            ? invoice.customer
            : invoice.customer?.id;
        console.warn(
          `[STRIPE_WEBHOOK] Pagamento falhado para customer ${customerId}`
        );
        // Stripe gere as retentativas automaticamente
        break;
      }

      default:
        break;
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("[STRIPE_WEBHOOK] Erro ao processar evento:", error);
    return NextResponse.json(
      { error: "Erro ao processar webhook" },
      { status: 500 }
    );
  }
}
