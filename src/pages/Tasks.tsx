import { useState } from "react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { CheckCircle, Circle, Flag, Plus, Filter, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";

type Priority = "low" | "medium" | "high";

interface Task {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  priority: Priority;
  dueDate: Date;
  labels: string[];
  assignedTo: {
    id: string;
    name: string;
    avatar: string;
  };
}

const priorityColors = {
  low: "bg-blue-100 text-blue-800",
  medium: "bg-yellow-100 text-yellow-800",
  high: "bg-red-100 text-red-800",
};

const priorityIcons = {
  low: <Flag className="h-3 w-3 text-blue-500" />,
  medium: <Flag className="h-3 w-3 text-yellow-500" />,
  high: <Flag className="h-3 w-3 text-red-500" />,
};

const Tasks = () => {
  const [tasks, setTasks] = useState<Task[]>([
    {
      id: "1",
      title: "Finaliser le rapport trimestriel",
      description: "Rédiger la section sur les performances et préparer les graphiques",
      completed: false,
      priority: "high",
      dueDate: new Date(2023, 10, 15),
      labels: ["Rapport", "Important"],
      assignedTo: {
        id: "1",
        name: "Jean Dupont",
        avatar: "",
      },
    },
    {
      id: "2",
      title: "Réunion d'équipe",
      description: "Préparer l'ordre du jour et envoyer les invitations",
      completed: true,
      priority: "medium",
      dueDate: new Date(2023, 10, 10),
      labels: ["Réunion", "Équipe"],
      assignedTo: {
        id: "2",
        name: "Marie Martin",
        avatar: "",
      },
    },
    {
      id: "3",
      title: "Mise à jour du site web",
      description: "Mettre à jour les informations de contact et les témoignages",
      completed: false,
      priority: "low",
      dueDate: new Date(2023, 10, 20),
      labels: ["Site web", "Mise à jour"],
      assignedTo: {
        id: "3",
        name: "Pierre Dubois",
        avatar: "",
      },
    },
  ]);

  const [searchTerm, setSearchTerm] = useState("");
  const [filters, setFilters] = useState({
    priority: "all",
    completed: "all",
  });

  const toggleTaskCompletion = (taskId: string) => {
    setTasks(
      tasks.map((task) =>
        task.id === taskId ? { ...task, completed: !task.completed } : task
      )
    );
  };

  const filteredTasks = tasks.filter((task) => {
    const matchesSearch =
      task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      task.description.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesPriority =
      filters.priority === "all" || task.priority === filters.priority;

    const matchesCompletion =
      filters.completed === "all" ||
      (filters.completed === "completed" && task.completed) ||
      (filters.completed === "pending" && !task.completed);

    return matchesSearch && matchesPriority && matchesCompletion;
  });

  const addNewTask = () => {
    // Logique pour ajouter une nouvelle tâche
    console.log("Ajouter une nouvelle tâche");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Tâches</h2>
          <p className="text-muted-foreground">
            Gérez vos tâches et suivez votre progression
          </p>
        </div>
        <Button onClick={addNewTask}>
          <Plus className="mr-2 h-4 w-4" />
          Nouvelle tâche
        </Button>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Rechercher des tâches..."
            className="w-full pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-2">
                <Filter className="h-4 w-4" />
                Filtres
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56">
              <DropdownMenuLabel>Filtrer par priorité</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem
                checked={filters.priority === "all"}
                onCheckedChange={() =>
                  setFilters({ ...filters, priority: "all" })
                }
              >
                Toutes les priorités
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={filters.priority === "high"}
                onCheckedChange={() =>
                  setFilters({ ...filters, priority: "high" })
                }
              >
                <div className="flex items-center gap-2">
                  <Flag className="h-3 w-3 text-red-500" />
                  Haute priorité
                </div>
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={filters.priority === "medium"}
                onCheckedChange={() =>
                  setFilters({ ...filters, priority: "medium" })
                }
              >
                <div className="flex items-center gap-2">
                  <Flag className="h-3 w-3 text-yellow-500" />
                  Priorité moyenne
                </div>
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={filters.priority === "low"}
                onCheckedChange={() =>
                  setFilters({ ...filters, priority: "low" })
                }
              >
                <div className="flex items-center gap-2">
                  <Flag className="h-3 w-3 text-blue-500" />
                  Basse priorité
                </div>
              </DropdownMenuCheckboxItem>

              <DropdownMenuSeparator />
              <DropdownMenuLabel>Filtrer par statut</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem
                checked={filters.completed === "all"}
                onCheckedChange={() =>
                  setFilters({ ...filters, completed: "all" })
                }
              >
                Toutes les tâches
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={filters.completed === "completed"}
                onCheckedChange={() =>
                  setFilters({ ...filters, completed: "completed" })
                }
              >
                Tâches terminées
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={filters.completed === "pending"}
                onCheckedChange={() =>
                  setFilters({ ...filters, completed: "pending" })
                }
              >
                Tâches en cours
              </DropdownMenuCheckboxItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="rounded-md border">
        {filteredTasks.length > 0 ? (
          <ul className="divide-y">
            {filteredTasks.map((task) => (
              <li key={task.id} className="p-4 hover:bg-muted/50">
                <div className="flex items-start gap-3">
                  <button
                    onClick={() => toggleTaskCompletion(task.id)}
                    className="mt-1 text-muted-foreground hover:text-primary"
                  >
                    {task.completed ? (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3
                        className={`text-sm font-medium leading-none ${
                          task.completed ? "line-through text-muted-foreground" : ""
                        }`}
                      >
                        {task.title}
                      </h3>
                      <Badge
                        variant="outline"
                        className={`text-xs ${priorityColors[task.priority]}`}
                      >
                        {task.priority === "high"
                          ? "Haute"
                          : task.priority === "medium"
                          ? "Moyenne"
                          : "Basse"}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      {task.description}
                    </p>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {task.labels.map((label) => (
                        <span
                          key={label}
                          className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 text-foreground bg-muted hover:bg-muted/80"
                        >
                          {label}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-blue-500"></span>
                        <span>{task.assignedTo.name}</span>
                      </div>
                      <span>•</span>
                      <span>
                        Échéance:{" "}
                        {format(task.dueDate, "PPP", { locale: fr })}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <Flag className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M12 20h9" />
                        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                      </svg>
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="p-8 text-center">
            <p className="text-muted-foreground">Aucune tâche trouvée</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Tasks;
