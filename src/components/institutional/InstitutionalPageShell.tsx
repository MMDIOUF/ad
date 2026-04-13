import type { ReactNode } from "react";
import { InstitutionalRibbon } from "./InstitutionalRibbon";
import { ScalesMark } from "./ScalesMark";

type Props = {
  children: ReactNode;
  /** Titre court affiché sous le ruban (ex. « Réinitialisation ») */
  kicker?: string;
  showSeal?: boolean;
  /** `wide` pour les écrans avec listes ou formulaires longs */
  size?: "default" | "wide";
};

/**
 * Enveloppe visuelle commune aux écrans « hors session » (mot de passe, contact, erreurs).
 * Ton : administration publique, sobre.
 */
export function InstitutionalPageShell({ children, kicker, showSeal = true, size = "default" }: Props) {
  const maxW = size === "wide" ? "max-w-3xl" : "max-w-lg";

  return (
    <div className="relative min-h-screen overflow-hidden bg-[hsl(40_25%_97%)]">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_120%_80%_at_50%_-20%,hsl(152_45%_92%/0.35),transparent_55%)]" />
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.04]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80' viewBox='0 0 80 80'%3E%3Cg fill='none' stroke='%23000' stroke-width='0.35'%3E%3Cpath d='M0 40h80M40 0v80'/%3E%3C/g%3E%3C/svg%3E")`,
        }}
      />

      <div className={`relative z-10 mx-auto flex min-h-screen ${maxW} flex-col justify-center px-4 py-10 sm:px-6`}>
        <div className="mb-6 overflow-hidden rounded-2xl border border-border/80 bg-card shadow-[0_20px_50px_-12px_hsl(215_40%_8%/0.12)]">
          <InstitutionalRibbon />
          <div className="flex flex-col items-center gap-2 border-b border-border/60 bg-gradient-to-b from-primary/[0.04] to-transparent px-6 py-5 text-center">
            {showSeal && <ScalesMark className="h-11 w-11 text-primary" />}
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">
              République du Sénégal
            </p>
            <p className="text-sm font-bold text-foreground">Ministère de la Justice</p>
            {kicker && (
              <p className="text-xs font-medium text-primary">{kicker}</p>
            )}
          </div>
          <div className="p-6 sm:p-8">{children}</div>
        </div>
        <p className="mt-6 text-center text-[11px] leading-relaxed text-muted-foreground">
          Service numérique de gestion du pointage et des accès. Données traitées dans le respect
          des obligations de confidentialité.
        </p>
      </div>
    </div>
  );
}
