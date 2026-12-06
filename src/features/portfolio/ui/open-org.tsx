"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { switchOrgAction } from "@/app/app/shell-actions";
import { buttonVariants } from "@/design-system/components/button-variants";
import { useToast } from "@/design-system/components/toast";

/** Ouvre l'espace d'un client du portefeuille (change l'organisation active, contrôle serveur). */
export function OpenOrgButton({ orgId, name }: { orgId: string; name: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      aria-busy={pending}
      aria-label={`Ouvrir l'espace de ${name}`}
      className={buttonVariants({ variant: "secondary", size: "sm" })}
      onClick={() =>
        start(async () => {
          const res = await switchOrgAction(orgId);
          if (!res.ok) {
            toast({
              kind: "error",
              title: "Accès refusé",
              description: "Ce client n'est plus dans votre portefeuille.",
            });
            return;
          }
          router.push("/app");
        })
      }
    >
      Ouvrir
      <ArrowRight aria-hidden />
    </button>
  );
}
