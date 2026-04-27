import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Building2,
  BarChart3,
  Receipt,
  Users,
  FileText,
  CheckCircle2,
} from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="h-6 w-6 text-primary" />
            <span className="text-xl font-bold">CondoManager</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost">Entrar</Button>
            </Link>
            <Link href="/register">
              <Button>Criar conta</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1">
        <section className="container mx-auto px-4 py-24 text-center">
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="inline-flex items-center gap-2 bg-primary/5 border border-primary/10 rounded-full px-4 py-1.5 text-sm text-primary">
              <CheckCircle2 className="h-4 w-4" />
              Simples. Moderno. Para si.
            </div>
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
              Gerir o seu condomínio
              <br />
              <span className="text-muted-foreground">nunca foi tão simples</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
              Esqueça os ficheiros Excel, os papéis no dossier e os contactos
              espalhados. Organize tudo num único lugar, com uma interface
              pensada para administradores como você.
            </p>
            <div className="flex items-center justify-center gap-3 pt-4">
              <Link href="/register">
                <Button size="lg" className="text-base px-8">
                  Começar gratuitamente
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="container mx-auto px-4 py-16">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">
              Tudo o que precisa, nada do que não precisa
            </h2>
            <p className="text-muted-foreground text-lg">
              Funcionalidades essenciais para uma gestão eficiente
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <FeatureCard
              icon={<Receipt className="h-6 w-6" />}
              title="Gestão de Cotas"
              description="Crie cotas ordinárias e extraordinárias. Distribua automaticamente por permilagem. Acompanhe pagamentos com um clique."
            />
            <FeatureCard
              icon={<BarChart3 className="h-6 w-6" />}
              title="Controlo de Despesas"
              description="Registe despesas pontuais e recorrentes. Anexe comprovativos. Veja totais por categoria."
            />
            <FeatureCard
              icon={<Users className="h-6 w-6" />}
              title="Diretório de Contactos"
              description="Condóminos e fornecedores organizados. Contacto rápido por telefone ou email. Histórico completo."
            />
            <FeatureCard
              icon={<FileText className="h-6 w-6" />}
              title="Relatórios para Assembleias"
              description="Gere mapas de cotas, despesas e balanços em PDF. Pronto para apresentar na assembleia."
            />
            <FeatureCard
              icon={<Building2 className="h-6 w-6" />}
              title="Gestão de Frações"
              description="Configure as frações do seu prédio com permilagens. Associe condóminos às respetivas frações."
            />
            <FeatureCard
              icon={<CheckCircle2 className="h-6 w-6" />}
              title="Dashboard Intuitivo"
              description="Visão geral do estado do condomínio. Saldo, cotas em atraso e próximas despesas num relance."
            />
          </div>
        </section>

        {/* CTA */}
        <section className="container mx-auto px-4 py-24">
          <div className="bg-primary rounded-2xl p-12 text-center text-primary-foreground max-w-3xl mx-auto">
            <h2 className="text-3xl font-bold mb-4">
              Pronto para simplificar a gestão?
            </h2>
            <p className="text-primary-foreground/80 mb-8 text-lg">
              Crie a sua conta em segundos e comece já a organizar o seu
              condomínio.
            </p>
            <Link href="/register">
              <Button
                size="lg"
                variant="secondary"
                className="text-base px-8"
              >
                Criar conta gratuita
              </Button>
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t py-8">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>© 2026 CondoManager. Feito com ❤️ para administradores de condomínios.</p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="border rounded-xl p-6 space-y-3 hover:shadow-md transition-shadow">
      <div className="h-12 w-12 rounded-lg bg-primary/5 flex items-center justify-center text-primary">
        {icon}
      </div>
      <h3 className="font-semibold text-lg">{title}</h3>
      <p className="text-muted-foreground text-sm leading-relaxed">
        {description}
      </p>
    </div>
  );
}
