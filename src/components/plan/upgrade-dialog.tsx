"use client";

import React, { createContext, useContext, useState, useCallback } from "react";
import Link from "next/link";
import { Crown, ArrowRight, Sparkles, Zap, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { PLAN_PRICES } from "@/types/plans";

// ============================================
// Context + Provider
// ============================================

interface UpgradeDialogState {
  open: boolean;
  title: string;
  description: string;
}

interface UpgradeDialogContextValue {
  showUpgradeDialog: (title: string, description?: string) => void;
}

const UpgradeDialogContext = createContext<UpgradeDialogContextValue>({
  showUpgradeDialog: () => {},
});

export function useUpgradeDialog() {
  return useContext(UpgradeDialogContext);
}

/**
 * Verifica se a resposta da API é um erro de limite de plano.
 * Se sim, abre o diálogo de upgrade e retorna true.
 * Usar nos catch blocks das chamadas API.
 */
export async function handlePlanLimitError(
  res: Response,
  showUpgradeDialog: (title: string, description?: string) => void
): Promise<boolean> {
  if (res.status === 403) {
    try {
      const data = await res.json();
      if (data.code === "PLAN_LIMIT_REACHED") {
        showUpgradeDialog(
          "Limite do plano atingido",
          data.error || "Esta ação requer o plano Pro."
        );
        return true;
      }
    } catch {
      // não é JSON, ignora
    }
  }
  return false;
}

// ============================================
// Provider com o Dialog embutido
// ============================================

export function UpgradeDialogProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [state, setState] = useState<UpgradeDialogState>({
    open: false,
    title: "",
    description: "",
  });

  const showUpgradeDialog = useCallback(
    (title: string, description?: string) => {
      setState({
        open: true,
        title,
        description:
          description ?? "Esta funcionalidade requer o plano Pro.",
      });
    },
    []
  );

  return (
    <UpgradeDialogContext.Provider value={{ showUpgradeDialog }}>
      {children}

      <Dialog
        open={state.open}
        onOpenChange={(open) => setState((s) => ({ ...s, open }))}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-amber-100 to-orange-100 dark:from-amber-900/30 dark:to-orange-900/30">
              <Crown className="h-7 w-7 text-amber-600 dark:text-amber-400" />
            </div>
            <DialogTitle className="text-center text-xl">
              {state.title}
            </DialogTitle>
            <DialogDescription className="text-center">
              {state.description}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            {/* Benefícios rápidos */}
            <div className="rounded-lg bg-muted/50 p-4 space-y-2.5">
              <p className="text-sm font-medium text-foreground">
                Com o plano Pro tem acesso a:
              </p>
              <ul className="space-y-1.5 text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <Sparkles className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                  Frações e condóminos ilimitados
                </li>
                <li className="flex items-center gap-2">
                  <Sparkles className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                  Cotas extraordinárias e avulsas
                </li>
                <li className="flex items-center gap-2">
                  <Sparkles className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                  Relatórios PDF e balanço financeiro
                </li>
                <li className="flex items-center gap-2">
                  <Sparkles className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                  Despesas recorrentes e alertas
                </li>
              </ul>
            </div>

            {/* Preço */}
            <div className="text-center">
              <p className="text-sm text-muted-foreground">
                A partir de{" "}
                <span className="font-semibold text-foreground">
                  {(PLAN_PRICES.PRO.annual / 12)
                    .toFixed(2)
                    .replace(".", ",")}
                  €/mês
                </span>
              </p>
            </div>

            {/* CTAs */}
            <div className="flex flex-col gap-2">
              <Link href="/dashboard/configuracoes/plano">
                <Button className="w-full gap-2" size="lg">
                  <Zap className="h-4 w-4" />
                  Ver planos e fazer upgrade
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Button
                variant="ghost"
                className="w-full text-muted-foreground"
                onClick={() => setState((s) => ({ ...s, open: false }))}
              >
                Agora não
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </UpgradeDialogContext.Provider>
  );
}
