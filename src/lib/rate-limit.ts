// ============================================
// Rate Limiter — proteção contra brute-force
// ============================================

import { RateLimiterMemory } from "rate-limiter-flexible";
import { NextResponse } from "next/server";

// Rate limiters por funcionalidade
const limiters = {
  /** Login: 5 tentativas por IP em 15 minutos */
  login: new RateLimiterMemory({
    points: 5,
    duration: 15 * 60, // 15 min
    keyPrefix: "login",
  }),

  /** Registo: 3 contas por IP em 1 hora */
  register: new RateLimiterMemory({
    points: 3,
    duration: 60 * 60, // 1 hora
    keyPrefix: "register",
  }),

  /** API genérica: 60 requests por IP em 1 minuto */
  api: new RateLimiterMemory({
    points: 60,
    duration: 60, // 1 min
    keyPrefix: "api",
  }),

  /** Checkout: 5 tentativas por IP em 10 minutos */
  checkout: new RateLimiterMemory({
    points: 5,
    duration: 10 * 60,
    keyPrefix: "checkout",
  }),
};

export type RateLimitType = keyof typeof limiters;

/**
 * Verifica rate limit. Retorna null se OK, ou NextResponse com 429 se excedido.
 */
export async function checkRateLimit(
  key: string,
  type: RateLimitType = "api"
): Promise<NextResponse | null> {
  try {
    await limiters[type].consume(key);
    return null;
  } catch {
    return NextResponse.json(
      { error: "Demasiados pedidos. Tente novamente mais tarde." },
      {
        status: 429,
        headers: { "Retry-After": "60" },
      }
    );
  }
}

/**
 * Extrai o IP de um request (para usar como chave do rate limiter).
 */
export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return req.headers.get("x-real-ip") ?? "unknown";
}
