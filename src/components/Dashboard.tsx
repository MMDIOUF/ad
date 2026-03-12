import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProjectCard } from "@/components/ProjectCard";
import { 
  TrendingUp, 
  Users, 
  FolderOpen, 
  Target,
  Plus,
  Calendar,
  BarChart3,
  Activity
} from "lucide-react";
import { NavLink } from "react-router-dom";

// Mock data
const mockProjects = [
  {
    id: "1",
    name: "Étude Satisfaction Client Q4",
    status: "active" as const,
    progress: 78,
    startDate: "15/09/2024",
    endDate: "30/11/2024",
    totalQuota: 5000,
    completedQuota: 3900,
    agenciesCount: 8,
    manager: "Marie Dubois"
  },
  {
    id: "2", 
    name: "Baromètre Digital Banking",
    status: "active" as const,
    progress: 45,
    startDate: "01/10/2024",
    endDate: "15/12/2024",
    totalQuota: 3200,
    completedQuota: 1440,
    agenciesCount: 5,
    manager: "Jean Martin"
  },
  {
    id: "3",
    name: "Panel Consommateurs Bio",
    status: "completed" as const,
    progress: 100,
    startDate: "10/08/2024", 
    endDate: "25/09/2024",
    totalQuota: 2500,
    completedQuota: 2500,
    agenciesCount: 6,
    manager: "Sophie Laurent"
  },
  {
    id: "4",
    name: "Étude Mobilité Urbaine",
    status: "planning" as const,
    progress: 15,
    startDate: "01/12/2024",
    endDate: "28/02/2025", 
    totalQuota: 4000,
    completedQuota: 600,
    agenciesCount: 10,
    manager: "Pierre Lemoine"
  }
];

const kpiData = [
  {
    title: "Projets Actifs",
    value: "12",
    change: "+2",
    trend: "up",
    icon: FolderOpen,
    color: "primary"
  },
  {
    title: "Quota Total",
    value: "28.5K",
    change: "+12%",
    trend: "up", 
    icon: Target,
    color: "accent"
  },
  {
    title: "Taux Complétion",
    value: "87%",
    change: "+5%",
    trend: "up",
    icon: TrendingUp,
    color: "success"
  },
  {
    title: "Agences Actives",
    value: "47",
    change: "Stable",
    trend: "stable",
    icon: Users,
    color: "secondary"
  }
];

export function Dashboard() {
  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground">
            Vue d'ensemble de vos projets en cours et indicateurs clés.
          </p>
        </div>
        <NavLink to="/create-project">
          <Button className="gradient-primary text-white font-medium">
            <Plus className="mr-2 h-4 w-4" />
            Nouveau Projet
          </Button>
        </NavLink>
      </div>

      {/* KPIs Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {kpiData.map((kpi, index) => {
          const IconComponent = kpi.icon;
          const colorClasses = {
            primary: "text-primary bg-primary/10",
            accent: "text-accent bg-accent/10", 
            success: "text-success bg-success/10",
            secondary: "text-muted-foreground bg-muted"
          };
          
          return (
            <Card key={index} className="shadow-card hover:shadow-elevation transition-smooth">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      {kpi.title}
                    </p>
                    <div className="flex items-baseline gap-2">
                      <p className="text-2xl font-bold text-foreground">
                        {kpi.value}
                      </p>
                      <Badge 
                        variant={kpi.trend === "up" ? "default" : "secondary"}
                        className={
                          kpi.trend === "up" 
                            ? "bg-success/20 text-success hover:bg-success/30" 
                            : "bg-muted text-muted-foreground"
                        }
                      >
                        {kpi.change}
                      </Badge>
                    </div>
                  </div>
                  <div className={`p-3 rounded-full ${colorClasses[kpi.color as keyof typeof colorClasses]}`}>
                    <IconComponent className="h-6 w-6" />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Projects Section */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-foreground">Projets Récents</h2>
            <p className="text-muted-foreground">Suivi de vos projets en cours</p>
          </div>
          <NavLink to="/projects">
            <Button variant="outline" className="font-medium">
              Voir tous les projets
              <BarChart3 className="ml-2 h-4 w-4" />
            </Button>
          </NavLink>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {mockProjects.map((project, index) => (
            <div key={project.id} style={{ animationDelay: `${index * 100}ms` }}>
              <ProjectCard project={project} />
            </div>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-primary" />
            Actions Rapides
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <NavLink to="/create-project">
              <Button variant="outline" className="w-full h-16 flex-col gap-2 hover:border-primary transition-smooth">
                <Plus className="h-5 w-5" />
                <span className="text-sm">Créer un projet</span>
              </Button>
            </NavLink>
            <NavLink to="/reporting">
              <Button variant="outline" className="w-full h-16 flex-col gap-2 hover:border-accent transition-smooth">
                <BarChart3 className="h-5 w-5" />
                <span className="text-sm">Générer un rapport</span>
              </Button>
            </NavLink>
            <NavLink to="/users">
              <Button variant="outline" className="w-full h-16 flex-col gap-2 hover:border-success transition-smooth">
                <Users className="h-5 w-5" />
                <span className="text-sm">Gérer les utilisateurs</span>
              </Button>
            </NavLink>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}