export { auth as middleware } from "@/lib/auth";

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
