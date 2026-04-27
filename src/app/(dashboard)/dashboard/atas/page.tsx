import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import {
  ScrollText,
  Sparkles,
  FileCheck,
  PenTool,
  Shield,
  Clock,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function AtasPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight">Atas</h1>
          <Badge variant="secondary" className="text-xs">
            Em desenvolvimento
          </Badge>
        </div>
        <p className="text-muted-foreground mt-1">
          Validação e melhoria de atas de assembleia com inteligência artificial
        </p>
      </div>

      {/* Coming Soon Hero */}
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center justify-center py-16 text-center">
          <div className="relative mb-6">
            <div className="rounded-full bg-primary/10 p-6">
              <ScrollText className="h-12 w-12 text-primary" />
            </div>
            <div className="absolute -top-1 -right-1 rounded-full bg-background p-1.5 shadow-sm border">
              <Sparkles className="h-5 w-5 text-amber-500" />
            </div>
          </div>
          <h2 className="text-xl font-semibold mb-2">
            Assistente de Atas com IA
          </h2>
          <p className="text-muted-foreground max-w-md mb-8">
            Estamos a desenvolver um assistente inteligente que o vai ajudar a
            criar, validar e melhorar as atas das assembleias do seu
            condomínio.
          </p>

          {/* Feature cards */}
          <div className="grid gap-4 sm:grid-cols-2 w-full max-w-2xl">
            <FeatureCard
              icon={PenTool}
              title="Redação assistida"
              description="Escreva a ata e a IA sugere melhorias de linguagem, clareza e estrutura formal."
            />
            <FeatureCard
              icon={FileCheck}
              title="Validação legal"
              description="Verificação automática dos requisitos legais obrigatórios numa ata de condomínio."
            />
            <FeatureCard
              icon={Shield}
              title="Conformidade"
              description="Garantia de que a ata cumpre o regulamento do condomínio e a legislação portuguesa."
            />
            <FeatureCard
              icon={Clock}
              title="Histórico"
              description="Arquivo digital de todas as atas, pesquisável e organizado por assembleia."
            />
          </div>
        </CardContent>
      </Card>

      {/* Timeline / Roadmap */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Roadmap</CardTitle>
          <CardDescription>
            Fases de desenvolvimento previstas
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <RoadmapItem
              phase="Fase 1"
              title="Upload e arquivo de atas"
              description="Carregar atas em PDF/Word e mantê-las organizadas por data."
              status="planned"
            />
            <RoadmapItem
              phase="Fase 2"
              title="Validação com IA"
              description="A IA analisa a ata e identifica elementos em falta ou incorretos."
              status="planned"
            />
            <RoadmapItem
              phase="Fase 3"
              title="Sugestões de melhoria"
              description="Reescrita automática de parágrafos para maior clareza e formalidade."
              status="planned"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function FeatureCard({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-lg border bg-card p-4 text-left">
      <div className="flex items-start gap-3">
        <div className="rounded-md bg-primary/10 p-2 shrink-0">
          <Icon className="h-4 w-4 text-primary" />
        </div>
        <div>
          <h3 className="text-sm font-medium">{title}</h3>
          <p className="text-xs text-muted-foreground mt-1">{description}</p>
        </div>
      </div>
    </div>
  );
}

function RoadmapItem({
  phase,
  title,
  description,
  status,
}: {
  phase: string;
  title: string;
  description: string;
  status: "done" | "in-progress" | "planned";
}) {
  return (
    <div className="flex gap-4 items-start">
      <div className="flex flex-col items-center">
        <div
          className={`h-3 w-3 rounded-full border-2 mt-1 ${
            status === "done"
              ? "bg-primary border-primary"
              : status === "in-progress"
              ? "bg-amber-500 border-amber-500"
              : "bg-background border-muted-foreground/30"
          }`}
        />
        <div className="w-px flex-1 bg-border mt-1" />
      </div>
      <div className="pb-6">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            {phase}
          </span>
          {status === "in-progress" && (
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
              Em curso
            </Badge>
          )}
        </div>
        <h4 className="text-sm font-medium mt-0.5">{title}</h4>
        <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
      </div>
    </div>
  );
}
