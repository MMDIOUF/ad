/**
 * Filet tricolore institutionnel (référence visuelle au drapeau du Sénégal).
 * Usage décoratif — ne remplace pas le logo officiel.
 */
export function InstitutionalRibbon({ className = "" }: { className?: string }) {
  return (
    <div
      className={`flex h-1.5 w-full overflow-hidden rounded-none ${className}`}
      role="presentation"
      aria-hidden
    >
      <div className="min-w-0 flex-[1.15] bg-[hsl(152_100%_26%)]" title="" />
      <div className="w-10 shrink-0 bg-[hsl(48_97%_54%)] sm:w-14" />
      <div className="min-w-0 flex-1 bg-[hsl(356_80%_50%)]" />
    </div>
  );
}
