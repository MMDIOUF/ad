import { useEffect, useRef, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Search, FolderKanban, LayoutDashboard, Settings, HelpCircle, Calendar, ListChecks, Users, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { projectService } from "@/services/api/projectService";

/* ─── Types ───────────────────────────────────────────────────── */
interface SearchResult {
  id: string;
  title: string;
  subtitle?: string;
  category: "Missions" | "Pages" | "Utilisateurs";
  icon: React.ComponentType<{ className?: string }>;
  action: () => void;
}

/* ─── Static pages ─────────────────────────────────────────────── */
const PAGES: Omit<SearchResult, "action">[] = [
  { id: "p-home", title: "Tableau de bord", subtitle: "Accueil", category: "Pages", icon: LayoutDashboard },
  { id: "p-projects", title: "Projets", subtitle: "Gestion des missions", category: "Pages", icon: FolderKanban },
  { id: "p-tasks", title: "Tâches", subtitle: "Suivi des tâches", category: "Pages", icon: ListChecks },
  { id: "p-calendar", title: "Calendrier", subtitle: "Agenda & réunions", category: "Pages", icon: Calendar },
  { id: "p-settings", title: "Paramètres", subtitle: "Réglages du compte", category: "Pages", icon: Settings },
  { id: "p-help", title: "Aide", subtitle: "Documentation & support", category: "Pages", icon: HelpCircle },
];

const PAGE_ROUTES: Record<string, string> = {
  "p-home": "/",
  "p-projects": "/projects",
  "p-tasks": "/tasks",
  "p-calendar": "/calendar",
  "p-settings": "/settings",
  "p-help": "/help",
};

/* ─── Main Component ───────────────────────────────────────────── */
export function SpotlightSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { user } = useAuth();

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setResults([]);
    setSelectedIndex(0);
  }, []);

  /* Ctrl+K / Cmd+K listener */
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  /* Focus input when open */
  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  /* Search logic */
  useEffect(() => {
    if (!open) return;
    const q = query.trim().toLowerCase();

    if (!q) {
      // Default: show all pages
      const nav = navigate;
      const defaultResults: SearchResult[] = PAGES.map((p) => ({
        ...p,
        action: () => { nav(PAGE_ROUTES[p.id]); close(); },
      }));
      setResults(defaultResults);
      setSelectedIndex(0);
      return;
    }

    setLoading(true);
    const nav = navigate;

    const pageResults: SearchResult[] = PAGES.filter(
      (p) => p.title.toLowerCase().includes(q) || (p.subtitle ?? "").toLowerCase().includes(q)
    ).map((p) => ({
      ...p,
      action: () => { nav(PAGE_ROUTES[p.id]); close(); },
    }));

    // Async project search
    let cancelled = false;
    (async () => {
      try {
        const projects = await projectService.getProjects();
        if (cancelled) return;
        const projectResults: SearchResult[] = (projects || [])
          .filter((p) => p.name?.toLowerCase().includes(q) || p.referenceCode?.toLowerCase().includes(q))
          .slice(0, 6)
          .map((p) => ({
            id: `proj-${p.id}`,
            title: p.name,
            subtitle: p.referenceCode ?? undefined,
            category: "Missions" as const,
            icon: FolderKanban,
            action: () => { nav(`/projects/${p.id}`); close(); },
          }));

        if (!cancelled) {
          setResults([...projectResults, ...pageResults]);
          setSelectedIndex(0);
          setLoading(false);
        }
      } catch {
        if (!cancelled) {
          setResults(pageResults);
          setSelectedIndex(0);
          setLoading(false);
        }
      }
    })();

    return () => { cancelled = true; };
  }, [query, open, navigate, close]);

  /* Keyboard navigation */
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((i) => Math.min(i + 1, results.length - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === "Enter") {
        e.preventDefault();
        results[selectedIndex]?.action();
      } else if (e.key === "Escape") {
        close();
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, results, selectedIndex, close]);

  /* Group results by category */
  const grouped = results.reduce<Record<string, SearchResult[]>>((acc, r) => {
    if (!acc[r.category]) acc[r.category] = [];
    acc[r.category].push(r);
    return acc;
  }, {});

  const categoryOrder = ["Missions", "Pages", "Utilisateurs"] as const;

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
            onClick={close}
            aria-hidden="true"
          />

          {/* Modal */}
          <motion.div
            key="modal"
            initial={{ opacity: 0, scale: 0.95, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="fixed left-1/2 top-[15vh] z-50 w-full max-w-[560px] -translate-x-1/2 overflow-hidden rounded-2xl border border-border bg-popover shadow-2xl dark:bg-gray-900 dark:border-gray-700"
            role="dialog"
            aria-label="Recherche rapide"
            aria-modal="true"
          >
            {/* Input */}
            <div className="flex items-center gap-3 border-b border-border px-4 py-3.5 dark:border-gray-700">
              <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher une mission, une page..."
                className="flex-1 bg-transparent text-sm text-foreground placeholder-muted-foreground outline-none dark:text-gray-100"
                aria-label="Rechercher"
                autoComplete="off"
                spellCheck={false}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="rounded p-0.5 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label="Effacer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              <kbd className="hidden rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground sm:block">
                ESC
              </kbd>
            </div>

            {/* Results */}
            <div className="max-h-[420px] overflow-y-auto py-2">
              {results.length === 0 && !loading && query && (
                <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                  Aucun résultat pour « {query} »
                </div>
              )}
              {loading && (
                <div className="px-4 py-4 text-center text-sm text-muted-foreground">
                  Recherche en cours...
                </div>
              )}
              {!loading &&
                categoryOrder.map((cat) => {
                  const items = grouped[cat];
                  if (!items?.length) return null;
                  return (
                    <div key={cat}>
                      <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                        {cat}
                      </div>
                      {items.map((item) => {
                        const flatIndex = results.indexOf(item);
                        const isSelected = flatIndex === selectedIndex;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={item.action}
                            onMouseEnter={() => setSelectedIndex(flatIndex)}
                            className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors ${
                              isSelected
                                ? "bg-primary/10 text-foreground dark:bg-primary/20"
                                : "text-foreground/80 hover:bg-muted dark:hover:bg-gray-800"
                            }`}
                          >
                            <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${isSelected ? "bg-primary text-primary-foreground" : "bg-muted dark:bg-gray-700"}`}>
                              <item.icon className="h-3.5 w-3.5" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-medium">{item.title}</span>
                              {item.subtitle && (
                                <span className="block truncate text-[11px] text-muted-foreground">{item.subtitle}</span>
                              )}
                            </span>
                            {isSelected && (
                              <kbd className="shrink-0 rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
                                ↵
                              </kbd>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
            </div>

            {/* Footer */}
            <div className="border-t border-border px-4 py-2.5 dark:border-gray-700">
              <div className="flex items-center gap-4 text-[10px] text-muted-foreground">
                <span className="flex items-center gap-1">
                  <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-mono">↑↓</kbd>
                  Naviguer
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-mono">↵</kbd>
                  Ouvrir
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-mono">ESC</kbd>
                  Fermer
                </span>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
