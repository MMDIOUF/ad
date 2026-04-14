import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, ListChecks, FolderKanban, Home } from "lucide-react";
import { Link } from "react-router-dom";

const items = [
  {
    title: "Accueil",
    description: "Vue principale de l'application.",
    to: "/",
    icon: Home,
  },
  {
    title: "Calendrier",
    description: "Planification et suivi journalier.",
    to: "/calendar",
    icon: Calendar,
  },
  {
    title: "Tâches",
    description: "Gestion et exécution des tâches.",
    to: "/tasks",
    icon: ListChecks,
  },
  {
    title: "Projets",
    description: "Projets et documents centralisés.",
    to: "/projects",
    icon: FolderKanban,
  },
];

export default function CoreHome() {
  return (
    <div className="mx-auto max-w-screen-xl px-4 py-6">
      <h1 className="text-2xl font-bold mb-4">Espace Pointage</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((item) => (
          <Link key={item.title} to={item.to}>
            <Card className="hover:bg-accent/30 transition-colors">
              <CardHeader className="flex flex-row items-center gap-3">
                <item.icon className="h-5 w-5" />
                <CardTitle className="text-base">{item.title}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                {item.description}
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
