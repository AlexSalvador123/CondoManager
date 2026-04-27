import { NextRequest, NextResponse } from "next/server";

export function middleware(req: NextRequest) {
  // Verificar se existe o cookie de sessão do NextAuth
  const token =
    req.cookies.get("authjs.session-token")?.value ||
    req.cookies.get("__Secure-authjs.session-token")?.value;

  if (!token) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", req.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/cotas/:path*",
    "/despesas/:path*",
    "/contactos/:path*",
    "/relatorios/:path*",
    "/configuracoes/:path*",
  ],
};
