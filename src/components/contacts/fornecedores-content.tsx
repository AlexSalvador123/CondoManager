"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { supplierSchema } from "@/lib/validations";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Plus,
  Loader2,
  Trash2,
  Pencil,
  Search,
  Phone,
  Mail,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { useUpgradeDialog, handlePlanLimitError } from "@/components/plan/upgrade-dialog";

interface FornecedoresContentProps {
  condominiumId: string;
  suppliers: Array<{
    id: string;
    name: string;
    service: string | null;
    phone: string | null;
    email: string | null;
    fiscalNumber: string | null;
    notes: string | null;
  }>;
}

export function FornecedoresContent({
  condominiumId,
  suppliers,
}: FornecedoresContentProps) {
  const router = useRouter();
  const { showUpgradeDialog } = useUpgradeDialog();
  const [isLoading, setIsLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const form = useForm({
    resolver: zodResolver(supplierSchema),
    defaultValues: {
      name: "",
      service: "",
      phone: "",
      email: "",
      fiscalNumber: "",
      notes: "",
    },
  });

  const filteredSuppliers = suppliers.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      (s.service && s.service.toLowerCase().includes(search.toLowerCase()))
  );

  const onSubmit = async (data: Record<string, unknown>) => {
    setIsLoading(true);
    try {
      const url = editingId
        ? `/api/suppliers/${editingId}`
        : "/api/suppliers";
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, condominiumId }),
      });

      if (!res.ok) {
        const handled = await handlePlanLimitError(res, showUpgradeDialog);
        if (handled) {
          setIsLoading(false);
          return;
        }
        throw new Error("Erro ao guardar");
      }

      toast.success(
        editingId ? "Fornecedor atualizado" : "Fornecedor adicionado"
      );
      setDialogOpen(false);
      setEditingId(null);
      form.reset();
      router.refresh();
    } catch {
      toast.error("Erro ao guardar fornecedor");
    } finally {
      setIsLoading(false);
    }
  };

  const onDelete = async (id: string) => {
    if (!confirm("Tem a certeza que deseja eliminar este fornecedor?")) return;
    try {
      const res = await fetch(`/api/suppliers/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast.success("Fornecedor eliminado");
      router.refresh();
    } catch {
      toast.error("Erro ao eliminar fornecedor");
    }
  };

  const openEdit = (supplier: (typeof suppliers)[0]) => {
    setEditingId(supplier.id);
    form.reset({
      name: supplier.name,
      service: supplier.service || "",
      phone: supplier.phone || "",
      email: supplier.email || "",
      fiscalNumber: supplier.fiscalNumber || "",
      notes: supplier.notes || "",
    });
    setDialogOpen(true);
  };

  const openNew = () => {
    setEditingId(null);
    form.reset({
      name: "",
      service: "",
      phone: "",
      email: "",
      fiscalNumber: "",
      notes: "",
    });
    setDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Contactos</h1>
          <p className="text-muted-foreground">
            Condóminos e fornecedores do condomínio
          </p>
        </div>
      </div>

      <Tabs defaultValue="fornecedores">
        <TabsList>
          <TabsTrigger
            value="condominos"
            onClick={() => router.push("/dashboard/contactos/condominos")}
          >
            Condóminos
          </TabsTrigger>
          <TabsTrigger value="fornecedores">Fornecedores</TabsTrigger>
        </TabsList>
        <TabsContent value="fornecedores" className="mt-4 space-y-4">
          <div className="flex items-center gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Pesquisar por nome ou serviço..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Button onClick={openNew}>
              <Plus className="h-4 w-4 mr-2" />
              Novo Fornecedor
            </Button>
          </div>

          <Card>
            <CardContent className="p-0">
              {filteredSuppliers.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Wrench className="h-12 w-12 mx-auto mb-3 opacity-20" />
                  <p className="text-sm">Nenhum fornecedor encontrado.</p>
                  <p className="text-xs mt-1">
                    Adicione os fornecedores do seu condomínio.
                  </p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome</TableHead>
                      <TableHead>Serviço</TableHead>
                      <TableHead>Contacto</TableHead>
                      <TableHead>NIF</TableHead>
                      <TableHead className="w-[100px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredSuppliers.map((supplier) => (
                      <TableRow key={supplier.id}>
                        <TableCell className="font-medium">
                          {supplier.name}
                        </TableCell>
                        <TableCell>
                          {supplier.service || (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {supplier.phone && (
                              <a
                                href={`tel:${supplier.phone}`}
                                className="text-primary hover:underline flex items-center gap-1 text-sm"
                              >
                                <Phone className="h-3 w-3" />
                                {supplier.phone}
                              </a>
                            )}
                            {supplier.email && (
                              <a
                                href={`mailto:${supplier.email}`}
                                className="text-primary hover:underline flex items-center gap-1 text-sm"
                              >
                                <Mail className="h-3 w-3" />
                              </a>
                            )}
                            {!supplier.phone && !supplier.email && (
                              <span className="text-muted-foreground text-sm">
                                —
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          {supplier.fiscalNumber || (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEdit(supplier)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => onDelete(supplier.id)}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Editar Fornecedor" : "Novo Fornecedor"}
            </DialogTitle>
            <DialogDescription>
              Preencha os dados do fornecedor
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-4 grid-cols-2">
              <div className="space-y-2">
                <Label>Nome</Label>
                <Input placeholder="Nome da empresa" {...form.register("name")} />
                {form.formState.errors.name && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.name.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label>Tipo de Serviço</Label>
                <Input
                  placeholder='Ex: "Limpeza", "Elevadores"'
                  {...form.register("service")}
                />
              </div>
            </div>
            <div className="grid gap-4 grid-cols-2">
              <div className="space-y-2">
                <Label>Telefone</Label>
                <Input
                  placeholder="+351 912 345 678"
                  {...form.register("phone")}
                />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input
                  type="email"
                  placeholder="email@empresa.pt"
                  {...form.register("email")}
                />
              </div>
            </div>
            <div className="space-y-2 max-w-xs">
              <Label>NIF (opcional)</Label>
              <Input
                placeholder="123456789"
                {...form.register("fiscalNumber")}
              />
            </div>
            <div className="space-y-2">
              <Label>Notas (opcional)</Label>
              <Textarea
                placeholder="Notas sobre o fornecedor, contrato, etc."
                {...form.register("notes")}
              />
            </div>
            <DialogFooter>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : null}
                {editingId ? "Guardar" : "Adicionar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
