import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, ListChecks, FolderKanban, Home, Clock3, Sparkles, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { ScalesMark } from "@/components/institutional";

const items = [
  {
    title: "Accueil",
    description: "Vue principale, repères de la journée et accès rapides.",
    to: "/",
    icon: Home,
    cta: "Voir mon espace",
  },
  {
    title: "Calendrier",
    description: "Planification, suivi journalier et visibilité des échéances.",
    to: "/calendar",
    icon: Calendar,
    cta: "Ouvrir l'agenda",
  },
  {
    title: "Tâches",
    description: "Pilotage opérationnel de vos actions en cours.",
    to: "/tasks",
    icon: ListChecks,
    cta: "Continuer mes tâches",
  },
  {
    title: "Projets",
    description: "Projets actifs et documents centralisés.",
    to: "/projects",
    icon: FolderKanban,
    cta: "Explorer les projets",
  },
];

export default function CoreHome() {
  const { user } = useAuth();

  const displayName =
    user?.fullName?.trim() ||
    user?.email?.split("@")[0] ||
    "collaborateur";

  const now = new Date();
  const currentHour = now.getHours();
  const greeting =
    currentHour < 12 ? "Bonjour" : currentHour < 18 ? "Bon après-midi" : "Bonsoir";

  const firstLoginTime = user?.lastLogin ? new Date(user.lastLogin) : now;
  const pointageTime = Number.isNaN(firstLoginTime.getTime())
    ? now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
    : firstLoginTime.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

  const fullDate = now.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="mx-auto max-w-screen-2xl px-4 py-4 md:py-6">
      <Card className="border-primary/20 bg-gradient-to-br from-primary/10 via-background to-background shadow-sm">
        <CardContent className="p-5 md:p-7">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
                  <ScalesMark className="h-4 w-4" />
                  Insigne institutionnel
                </div>
                <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-card px-2.5 py-1.5">
                  <span className="text-[11px] font-semibold text-muted-foreground">Drapeau du Sénégal</span>
                  <span className="relative inline-flex overflow-hidden rounded-sm border">
                    <span className="h-3 w-2.5 bg-[#00853f]" />
                    <span className="h-3 w-2.5 bg-[#fcd116]" />
                    <span className="h-3 w-2.5 bg-[#e31b23]" />
                    <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-[7px] leading-none text-[#00853f]">★</span>
                  </span>
                </div>
              </div>
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                <Sparkles className="h-3.5 w-3.5" />
                DGAP — Ministère de la Justice, République du Sénégal
              </div>
              <h1 className="text-2xl font-bold leading-tight text-foreground md:text-3xl">
                {greeting} {displayName}, bienvenue dans l'espace opérationnel de la DGAP.
              </h1>
              <p className="text-sm text-muted-foreground md:text-base">
                En ce {fullDate}, votre prise de service est enregistrée pour soutenir
                l'exécution des décisions judiciaires, la gestion des mesures de détention
                provisoire et le pilotage des actions de préparation à l'insertion et à la
                réinsertion sociale.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:min-w-[360px]">
              <Link to="/tasks" className="group">
                <div className="rounded-xl border bg-card px-4 py-3 transition-colors hover:border-primary/40 hover:bg-primary/5">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Pointage enregistré</p>
                <p className="mt-1 flex items-center gap-2 text-lg font-semibold text-foreground">
                  <Clock3 className="h-4 w-4 text-primary" />
                  {pointageTime}
                </p>
                <p className="mt-1 text-xs font-medium text-primary/90">Consulter mes tâches du jour</p>
              </div>
              </Link>
              <Link to="/calendar" className="group">
                <div className="rounded-xl border bg-card px-4 py-3 transition-colors hover:border-primary/40 hover:bg-primary/5">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Profil actif</p>
                <p className="mt-1 text-lg font-semibold text-foreground">{user?.role || "Utilisateur"}</p>
                <p className="mt-1 text-xs font-medium text-primary/90">Voir la planification du service</p>
              </div>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        {items.map((item) => (
          <Link key={item.title} to={item.to}>
            <Card className="group h-full border-border/80 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-md">
              <CardHeader className="flex flex-row items-center justify-between gap-3 pb-2">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-primary/10 p-2 text-primary">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-lg">{item.title}</CardTitle>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <p>{item.description}</p>
                <p className="font-medium text-primary/90">{item.cta}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Card className="mt-5 border-border/80 bg-card/80">
        <CardContent className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Priorités institutionnelles DGAP
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Ce portail appuie la coordination entre les services juridiques, la planification,
            les statistiques pénitentiaires, la sécurité, les ressources humaines, les finances
            et les actions de réinsertion pour un suivi traçable et conforme aux orientations de la DGAP.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
