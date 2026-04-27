"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  FileText,
  Download,
  Loader2,
  Receipt,
  Wallet,
  BarChart3,
} from "lucide-react";
import { toast } from "sonner";
import { FeatureGate } from "@/components/plan/plan-gates";

interface RelatoriosContentProps {
  condominiumId: string;
  condominiumName: string;
}

export function RelatoriosContent({
  condominiumId,
  condominiumName,
}: RelatoriosContentProps) {
  const [startDate, setStartDate] = useState(
    new Date(new Date().getFullYear(), 0, 1).toISOString().split("T")[0]
  );
  const [endDate, setEndDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [loading, setLoading] = useState<string | null>(null);

  const generateReport = async (type: string) => {
    setLoading(type);
    try {
      const res = await fetch(
        `/api/reports/${type}?condominiumId=${condominiumId}&startDate=${startDate}&endDate=${endDate}`
      );

      if (!res.ok) throw new Error("Erro ao gerar relatório");

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${type}-${condominiumName.replace(/\s+/g, "-")}-${startDate}-a-${endDate}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success("Relatório gerado com sucesso");
    } catch {
      toast.error("Erro ao gerar relatório. Verifique se existem dados para o período selecionado.");
    } finally {
      setLoading(null);
    }
  };

  const reports = [
    {
      id: "cotas",
      title: "Mapa de Cotas",
      description:
        "Tabela com todas as frações e estado de pagamento para o período selecionado.",
      icon: Receipt,
    },
    {
      id: "despesas",
      title: "Mapa de Despesas",
      description:
        "Lista de todas as despesas por categoria para o período selecionado, com totais.",
      icon: Wallet,
    },
    {
      id: "balanco",
      title: "Balanço do Condomínio",
      description:
        "Total de receitas vs despesas por período. Saldo resultante.",
      icon: BarChart3,
    },
  ];

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Relatórios</h1>
        <p className="text-muted-foreground">
          Gerar relatórios em PDF para assembleias
        </p>
      </div>

      <FeatureGate
        feature="pdfReports"
        featureLabel="Relatórios PDF"
        description="Gere relatórios de cotas, despesas e balanço financeiro em PDF. Disponível no plano Pro."
        preview
      >
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Período do Relatório</CardTitle>
          <CardDescription>
            Selecione o período para o qual deseja gerar os relatórios
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 max-w-md">
            <div className="space-y-2">
              <Label>Data de Início</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Data de Fim</Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Report Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        {reports.map((report) => (
          <Card key={report.id} className="flex flex-col">
            <CardHeader className="flex-1">
              <div className="h-10 w-10 rounded-lg bg-primary/5 flex items-center justify-center text-primary mb-2">
                <report.icon className="h-5 w-5" />
              </div>
              <CardTitle className="text-base">{report.title}</CardTitle>
              <CardDescription className="text-sm">
                {report.description}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                className="w-full"
                onClick={() => generateReport(report.id)}
                disabled={loading !== null}
              >
                {loading === report.id ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Download className="h-4 w-4 mr-2" />
                )}
                Gerar PDF
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
      </FeatureGate>
    </div>
  );
}
