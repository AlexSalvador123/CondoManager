"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { residentSchema } from "@/lib/validations";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Plus,
  Users,
  Loader2,
  Trash2,
  Pencil,
  Search,
  Phone,
  Mail,
} from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { useUpgradeDialog, handlePlanLimitError } from "@/components/plan/upgrade-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface CondominosContentProps {
  condominiumId: string;
  residents: Array<{
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    notes: string | null;
    units: Array<{ id: string; designation: string }>;
  }>;
}

export function CondominosContent({
  condominiumId,
  residents,
}: CondominosContentProps) {
  const router = useRouter();
  const { showUpgradeDialog } = useUpgradeDialog();
  const [isLoading, setIsLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const form = useForm({
    resolver: zodResolver(residentSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      notes: "",
    },
  });

  const filteredResidents = residents.filter(
    (r) =>
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.units.some((u) =>
        u.designation.toLowerCase().includes(search.toLowerCase())
      )
  );

  const onSubmit = async (data: Record<string, unknown>) => {
    setIsLoading(true);
    try {
      const url = editingId
        ? `/api/residents/${editingId}`
        : "/api/residents";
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

      toast.success(editingId ? "Condómino atualizado" : "Condómino adicionado");
      setDialogOpen(false);
      setEditingId(null);
      form.reset();
      router.refresh();
    } catch {
      toast.error("Erro ao guardar condómino");
    } finally {
      setIsLoading(false);
    }
  };

  const onDelete = async (id: string) => {
    if (!confirm("Tem a certeza que deseja eliminar este condómino?")) return;
    try {
      const res = await fetch(`/api/residents/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast.success("Condómino eliminado");
      router.refresh();
    } catch {
      toast.error("Erro ao eliminar condómino");
    }
  };

  const openEdit = (resident: (typeof residents)[0]) => {
    setEditingId(resident.id);
    form.reset({
      name: resident.name,
      email: resident.email || "",
      phone: resident.phone || "",
      notes: resident.notes || "",
    });
    setDialogOpen(true);
  };

  const openNew = () => {
    setEditingId(null);
    form.reset({ name: "", email: "", phone: "", notes: "" });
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

      <Tabs defaultValue="condominos">
        <TabsList>
          <TabsTrigger value="condominos">Condóminos</TabsTrigger>
          <TabsTrigger value="fornecedores" onClick={() => router.push("/dashboard/contactos/fornecedores")}>
            Fornecedores
          </TabsTrigger>
        </TabsList>
        <TabsContent value="condominos" className="mt-4 space-y-4">
          <div className="flex items-center gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Pesquisar por nome ou fração..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Button onClick={openNew}>
              <Plus className="h-4 w-4 mr-2" />
              Novo Condómino
            </Button>
          </div>

          <Card>
            <CardContent className="p-0">
              {filteredResidents.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Users className="h-12 w-12 mx-auto mb-3 opacity-20" />
                  <p className="text-sm">Nenhum condómino encontrado.</p>
                  <p className="text-xs mt-1">
                    Adicione os condóminos do seu prédio.
                  </p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome</TableHead>
                      <TableHead>Fração(ões)</TableHead>
                      <TableHead>Contacto</TableHead>
                      <TableHead>Notas</TableHead>
                      <TableHead className="w-[100px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredResidents.map((resident) => (
                      <TableRow key={resident.id}>
                        <TableCell className="font-medium">
                          {resident.name}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1 flex-wrap">
                            {resident.units.length > 0 ? (
                              resident.units.map((u) => (
                                <Badge
                                  key={u.id}
                                  variant="secondary"
                                  className="text-xs"
                                >
                                  {u.designation}
                                </Badge>
                              ))
                            ) : (
                              <span className="text-muted-foreground text-sm">
                                —
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {resident.phone && (
                              <a
                                href={`tel:${resident.phone}`}
                                className="text-primary hover:underline flex items-center gap-1 text-sm"
                              >
                                <Phone className="h-3 w-3" />
                                {resident.phone}
                              </a>
                            )}
                            {resident.email && (
                              <a
                                href={`mailto:${resident.email}`}
                                className="text-primary hover:underline flex items-center gap-1 text-sm"
                              >
                                <Mail className="h-3 w-3" />
                              </a>
                            )}
                            {!resident.phone && !resident.email && (
                              <span className="text-muted-foreground text-sm">
                                —
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-muted-foreground truncate max-w-[200px] block">
                            {resident.notes || "—"}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEdit(resident)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => onDelete(resident.id)}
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
              {editingId ? "Editar Condómino" : "Novo Condómino"}
            </DialogTitle>
            <DialogDescription>
              Preencha os dados do condómino
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>Nome</Label>
              <Input placeholder="Nome completo" {...form.register("name")} />
              {form.formState.errors.name && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.name.message}
                </p>
              )}
            </div>
            <div className="grid gap-4 grid-cols-2">
              <div className="space-y-2">
                <Label>Email (opcional)</Label>
                <Input
                  type="email"
                  placeholder="email@exemplo.pt"
                  {...form.register("email")}
                />
              </div>
              <div className="space-y-2">
                <Label>Telefone (opcional)</Label>
                <Input
                  placeholder="+351 912 345 678"
                  {...form.register("phone")}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Notas (opcional)</Label>
              <Textarea
                placeholder="Notas adicionais sobre o condómino"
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
