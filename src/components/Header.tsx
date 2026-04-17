import { useState } from "react";
import { Bell, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { formatRoleLabel } from "@/lib/roleLabels";

interface HeaderProps {
  onMenuClick?: () => void;
  /** Nombre de notifications non lues. Par défaut : 0. */
  unreadCount?: number;
}

export function Header({ onMenuClick, unreadCount = 0 }: HeaderProps) {
  const { user } = useAuth();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  if (!user) return null;

  return (
    <header
      className="
  sticky top-0 z-30 bg-card border-b border-border shadow-sm
  px-3 py-2 md:px-6 md:py-3
  flex items-center justify-between gap-2
  min-h-[56px]
"
    >
      {/* Burger — mobile uniquement */}
      <button
        onClick={onMenuClick}
        className="
    md:hidden flex-shrink-0
    p-2 rounded-lg text-gray-500
    hover:bg-muted hover:text-foreground
    transition-colors focus:outline-none focus:ring-2 focus:ring-primary/40
  "
        aria-label="Ouvrir le menu de navigation"
        aria-expanded={false}
        aria-controls="mobile-sidebar"
      >
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M4 6h16M4 12h16M4 18h16"
          />
        </svg>
      </button>

      {/* Titre + recherche */}
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-bold text-foreground text-base md:text-lg">
            Pointage · Justice
          </span>
        </div>

        {/* Champ de recherche accessible */}
        <div
          role="search"
          className="hidden md:flex items-center gap-2 bg-muted/80 rounded-lg px-3 py-2 min-w-[220px] lg:min-w-[280px] border border-border/60"
        >
          <Search className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <label htmlFor="global-search" className="sr-only">
            Rechercher dans l&apos;application
          </label>
          <input
            id="global-search"
            type="search"
            placeholder="Rechercher..."
            className="bg-transparent border-0 outline-0 text-sm placeholder-muted-foreground flex-1 min-w-0"
          />
        </div>
      </div>

      {/* Actions droites */}
      <div className="flex items-center gap-2 md:gap-4 flex-shrink-0">
        {/* Notifications */}
        <Button
          variant="ghost"
          size="icon"
          className="relative rounded-full h-9 w-9"
          aria-label={
            unreadCount > 0
              ? `${unreadCount} notification${unreadCount > 1 ? "s" : ""} non lue${unreadCount > 1 ? "s" : ""}`
              : "Notifications — aucune nouvelle"
          }
          aria-live="polite"
        >
          <Bell className="h-5 w-5" aria-hidden="true" />
          {unreadCount > 0 && (
            <>
              {/* Indicateur visuel rouge */}
              <span
                className="absolute top-1 right-1 h-2 w-2 bg-red-500 rounded-full"
                aria-hidden="true"
              />
              {/* Texte lisible par les lecteurs d'écran */}
              <span className="sr-only">{unreadCount} non lues</span>
            </>
          )}
          {unreadCount === 0 && (
            /* Badge discret toujours présent pour rétrocompat visuelle */
            <span className="absolute top-1 right-1 h-2 w-2 bg-red-500 rounded-full" aria-hidden="true" />
          )}
        </Button>

        {/* Avatar + infos utilisateur */}
        <div className="flex items-center gap-2 pl-2 md:border-l border-border">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-medium text-foreground truncate max-w-[140px]">
              {user.fullName}
            </p>
            <p className="text-xs text-muted-foreground truncate max-w-[200px]" title={user.role}>
              {formatRoleLabel(user.role)}
            </p>
          </div>

          {/* Avatar — bouton accessible */}
          <button
            type="button"
            role="button"
            aria-label={`Menu profil — ${user.fullName || "utilisateur"}`}
            aria-expanded={profileMenuOpen}
            aria-haspopup="menu"
            onClick={() => setProfileMenuOpen((prev) => !prev)}
            className="
              w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center
              flex-shrink-0 cursor-pointer ring-1 ring-border
              hover:ring-2 hover:ring-primary/50
              focus:outline-none focus:ring-2 focus:ring-primary/60
              transition-shadow
            "
          >
            <span className="text-sm font-medium text-primary" aria-hidden="true">
              {user.fullName ? user.fullName.charAt(0).toUpperCase() : "U"}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
