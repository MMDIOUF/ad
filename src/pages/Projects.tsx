import { Layout } from "@/components/Layout";
import { ProjectCard } from "@/components/ProjectCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  Search, 
  Filter,
  Plus,
  BarChart3,
  Users,
  Calendar
} from "lucide-react";
import { NavLink } from "react-router-dom";

// Extended mock data for projects page
const allProjects = [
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
  },
  {
    id: "5",
    name: "Sondage Élections Municipales",
    status: "active" as const,
    progress: 92,
    startDate: "20/08/2024",
    endDate: "20/10/2024",
    totalQuota: 1800,
    completedQuota: 1656,
    agenciesCount: 4,
    manager: "Lucie Moreau"
  },
  {
    id: "6",
    name: "Étude Impact COVID Retail",
    status: "on-hold" as const,
    progress: 35,
    startDate: "05/09/2024",
    endDate: "30/11/2024",
    totalQuota: 2800,
    completedQuota: 980,
    agenciesCount: 7,
    manager: "Thomas Bernard"
  }
];

const Projects = () => {
  const activeProjects = allProjects.filter(p => p.status === 'active').length;
  const completedProjects = allProjects.filter(p => p.status === 'completed').length;
  const totalQuota = allProjects.reduce((sum, p) => sum + p.totalQuota, 0);

  return (
    <Layout>
      <div className="space-y-8 animate-fade-in">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Gestion des missions</h1>
            <p className="text-muted-foreground">
              Administrez et suivez toutes vos missions d'études Ipsos.
            </p>
          </div>
          <NavLink to="/create-project">
            <Button className="gradient-primary text-white font-medium">
              <Plus className="mr-2 h-4 w-4" />
              Nouvelle mission
            </Button>
          </NavLink>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="shadow-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Missions actives</p>
                  <p className="text-2xl font-bold text-foreground">{activeProjects}</p>
                </div>
                <div className="p-3 rounded-full bg-primary/10 text-primary">
                  <BarChart3 className="h-6 w-6" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="shadow-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Missions terminées</p>
                  <p className="text-2xl font-bold text-foreground">{completedProjects}</p>
                </div>
                <div className="p-3 rounded-full bg-success/10 text-success">
                  <Calendar className="h-6 w-6" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="shadow-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Quota Total</p>
                  <p className="text-2xl font-bold text-foreground">{totalQuota.toLocaleString()}</p>
                </div>
                <div className="p-3 rounded-full bg-accent/10 text-accent">
                  <Users className="h-6 w-6" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Recherche et Filtres</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                  <Input 
                    placeholder="Rechercher par nom de mission, manager..." 
                    className="pl-10"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className="flex items-center gap-2">
                  <Filter className="h-4 w-4" />
                  Statut
                </Button>
                <Button variant="outline" className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Date
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Projects Grid */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-foreground">Toutes les missions</h2>
            <div className="flex gap-2">
              <Badge variant="secondary">{allProjects.length} missions</Badge>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {allProjects.map((project, index) => (
              <div key={project.id} style={{ animationDelay: `${index * 50}ms` }}>
                <ProjectCard project={project} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Projects;