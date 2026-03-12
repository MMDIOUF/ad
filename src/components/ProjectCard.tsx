import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { 
  Calendar, 
  Users, 
  Target, 
  TrendingUp,
  ArrowRight,
  Clock
} from "lucide-react";
import { NavLink } from "react-router-dom";

interface Project {
  id: string;
  name: string;
  status: "active" | "completed" | "on-hold" | "planning";
  progress: number;
  startDate: string;
  endDate: string;
  totalQuota: number;
  completedQuota: number;
  agenciesCount: number;
  manager: string;
}

interface ProjectCardProps {
  project: Project;
}

const getStatusConfig = (status: Project["status"]) => {
  const configs = {
    active: { 
      label: "En cours", 
      variant: "default" as const,
      className: "bg-success text-success-foreground"
    },
    completed: { 
      label: "Terminé", 
      variant: "secondary" as const,
      className: "bg-primary text-primary-foreground"
    },
    "on-hold": { 
      label: "En pause", 
      variant: "destructive" as const,
      className: "bg-warning text-warning-foreground"
    },
    planning: { 
      label: "Planification", 
      variant: "outline" as const,
      className: "bg-muted text-muted-foreground"
    }
  };
  return configs[status];
};

export function ProjectCard({ project }: ProjectCardProps) {
  const statusConfig = getStatusConfig(project.status);
  const progressColor = project.progress >= 80 ? "bg-success" : 
                       project.progress >= 50 ? "bg-warning" : "bg-primary";

  return (
    <Card className="group hover:shadow-elevation transition-smooth cursor-pointer animate-slide-up">
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <CardTitle className="text-lg font-semibold text-foreground group-hover:text-primary transition-smooth">
              {project.name}
            </CardTitle>
            <Badge className={statusConfig.className}>
              {statusConfig.label}
            </Badge>
          </div>
          <NavLink to={`/project/${project.id}`}>
            <Button variant="ghost" size="sm" className="opacity-0 group-hover:opacity-100 transition-smooth">
              <ArrowRight className="h-4 w-4" />
            </Button>
          </NavLink>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Progress Section */}
        <div className="space-y-2">
          <div className="flex justify-between items-center text-sm">
            <span className="text-muted-foreground">Progression</span>
            <span className="font-medium text-foreground">{project.progress}%</span>
          </div>
          <Progress 
            value={project.progress} 
            className="h-2"
          />
        </div>

        {/* Quota Information */}
        <div className="grid grid-cols-2 gap-4 py-3 border-y border-border">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-primary" />
            <div className="text-sm">
              <p className="text-muted-foreground">Quota Total</p>
              <p className="font-semibold text-foreground">{project.totalQuota.toLocaleString()}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-accent" />
            <div className="text-sm">
              <p className="text-muted-foreground">Réalisé</p>
              <p className="font-semibold text-accent">{project.completedQuota.toLocaleString()}</p>
            </div>
          </div>
        </div>

        {/* Meta Information */}
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <span>{project.startDate} - {project.endDate}</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Users className="h-4 w-4" />
            <span>{project.agenciesCount} agences • Manager: {project.manager}</span>
          </div>
        </div>

        {/* Action Button */}
        <NavLink to={`/project/${project.id}`} className="block">
          <Button className="w-full mt-4 gradient-primary text-white font-medium">
            Voir le projet
          </Button>
        </NavLink>
      </CardContent>
    </Card>
  );
}