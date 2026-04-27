"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Plus,
  Check,
  Clock,
  AlertTriangle,
  Receipt,
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import {
  FEE_TYPE_LABELS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_COLORS,
  type PaymentStatus,
  type FeeType,
} from "@/types";

interface CotasContentProps {
  condominiumId: string;
  fees: Array<{
    id: string;
    type: string;
    description: string;
    totalAmount: number;
    dueDate: string;
    payments: Array<{
      id: string;
      amount: number;
      dueAmount: number;
      status: string;
      paidAt: string | null;
      unitDesignation: string;
      unitId: string;
    }>;
  }>;
  units: Array<{
    id: string;
    designation: string;
  }>;
}

export function CotasContent({ condominiumId, fees, units }: CotasContentProps) {
  const router = useRouter();
  const [filter, setFilter] = useState<string>("all");
  const [toggling, setToggling] = useState<string | null>(null);

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("pt-PT", {
      style: "currency",
      currency: "EUR",
    }).format(value);

  const ordinaryFees = fees.filter((f) => f.type === "ORDINARY");
  const extraordinaryFees = fees.filter((f) => f.type === "EXTRAORDINARY");
  const customFees = fees.filter((f) => f.type === "CUSTOM");

  const togglePayment = async (paymentId: string) => {
    setToggling(paymentId);
    try {
      const res = await fetch(`/api/fees/payments/${paymentId}`, {
        method: "PATCH",
      });
      if (!res.ok) throw new Error();
      toast.success("Estado do pagamento atualizado");
      router.refresh();
    } catch {
      toast.error("Erro ao atualizar pagamento");
    } finally {
      setToggling(null);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "PAID":
        return <Check className="h-4 w-4" />;
      case "OVERDUE":
        return <AlertTriangle className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const renderFeeTable = (feeList: typeof fees) => {
    const filteredFees = feeList.map((fee) => ({
      ...fee,
      payments:
        filter === "all"
          ? fee.payments
          : fee.payments.filter((p) => p.status === filter),
    }));

    if (filteredFees.length === 0) {
      return (
        <div className="text-center py-12 text-muted-foreground">
          <Receipt className="h-12 w-12 mx-auto mb-3 opacity-20" />
          <p className="text-sm">Ainda não existem cotas.</p>
          <p className="text-xs mt-1">Crie a primeira cota para começar.</p>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {filteredFees.map((fee) => (
          <Card key={fee.id}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base">{fee.description}</CardTitle>
                  <CardDescription>
                    Vencimento:{" "}
                    {format(new Date(fee.dueDate), "d 'de' MMMM 'de' yyyy", {
                      locale: pt,
                    })}{" "}
                    · Total: {formatCurrency(fee.totalAmount)}
                  </CardDescription>
                </div>
                <Badge variant="outline">
                  {FEE_TYPE_LABELS[fee.type as FeeType]}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fração</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead>Data pagamento</TableHead>
                    <TableHead className="w-[100px]">Ação</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {fee.payments.map((payment) => (
                    <TableRow key={payment.id}>
                      <TableCell className="font-medium">
                        {payment.unitDesignation}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(payment.dueAmount)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={
                            PAYMENT_STATUS_COLORS[
                              payment.status as PaymentStatus
                            ]
                          }
                        >
                          {getStatusIcon(payment.status)}
                          <span className="ml-1">
                            {
                              PAYMENT_STATUS_LABELS[
                                payment.status as PaymentStatus
                              ]
                            }
                          </span>
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {payment.paidAt
                          ? format(new Date(payment.paidAt), "dd/MM/yyyy")
                          : "—"}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant={
                            payment.status === "PAID" ? "outline" : "default"
                          }
                          size="sm"
                          disabled={toggling === payment.id}
                          onClick={() => togglePayment(payment.id)}
                        >
                          {payment.status === "PAID"
                            ? "Reverter"
                            : "Marcar pago"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {/* Progress bar for extraordinary and custom fees */}
              {(fee.type === "EXTRAORDINARY" || fee.type === "CUSTOM") && (
                <div className="mt-4">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-muted-foreground">
                      Progresso de cobrança
                    </span>
                    <span className="font-medium">
                      {formatCurrency(
                        fee.payments
                          .filter((p) => p.status === "PAID")
                          .reduce((sum, p) => sum + p.amount, 0)
                      )}{" "}
                      / {formatCurrency(fee.totalAmount)}
                    </span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div
                      className="bg-primary rounded-full h-2 transition-all"
                      style={{
                        width: `${Math.min(
                          100,
                          (fee.payments
                            .filter((p) => p.status === "PAID")
                            .reduce((sum, p) => sum + p.amount, 0) /
                            fee.totalAmount) *
                            100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Cotas</h1>
          <p className="text-muted-foreground">
            Gerir cotas ordinárias, extraordinárias e avulsas
          </p>
        </div>
        <Link href="/dashboard/cotas/nova">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Nova Cota
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <Select value={filter} onValueChange={(val) => setFilter(val || "all")}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filtrar por estado" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os estados</SelectItem>
            <SelectItem value="PENDING">Pendentes</SelectItem>
            <SelectItem value="PAID">Pagos</SelectItem>
            <SelectItem value="OVERDUE">Em atraso</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">
            Todas ({fees.length})
          </TabsTrigger>
          <TabsTrigger value="ordinary">
            Ordinárias ({ordinaryFees.length})
          </TabsTrigger>
          <TabsTrigger value="extraordinary">
            Extraordinárias ({extraordinaryFees.length})
          </TabsTrigger>
          <TabsTrigger value="custom">
            Avulsas ({customFees.length})
          </TabsTrigger>
        </TabsList>
        <TabsContent value="all" className="mt-4">
          {renderFeeTable(fees)}
        </TabsContent>
        <TabsContent value="ordinary" className="mt-4">
          {renderFeeTable(ordinaryFees)}
        </TabsContent>
        <TabsContent value="extraordinary" className="mt-4">
          {renderFeeTable(extraordinaryFees)}
        </TabsContent>
        <TabsContent value="custom" className="mt-4">
          {renderFeeTable(customFees)}
        </TabsContent>
      </Tabs>
    </div>
  );
}
