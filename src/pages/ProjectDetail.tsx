import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { 
  ArrowLeft,
  Calendar,
  Users,
  Target,
  TrendingUp,
  Settings,
  Download,
  BarChart3,
  PieChart
} from "lucide-react";
import { NavLink, useParams } from "react-router-dom";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart as RechartsPieChart,
  Cell
} from "recharts";

// Mock detailed project data
const projectData = {
  id: "1",
  name: "Étude Satisfaction Client Q4",
  status: "active",
  progress: 78,
  startDate: "15/09/2024",
  endDate: "30/11/2024", 
  totalQuota: 5000,
  completedQuota: 3900,
  manager: "Marie Dubois",
  description: "Étude quantitative sur la satisfaction client pour le trimestre Q4 2024, incluant une analyse détaillée des points de contact et des recommandations d'amélioration.",
  agencies: [
    { name: "Paris Centre", quota: 800, completed: 650, progress: 81 },
    { name: "Lyon", quota: 600, completed: 480, progress: 80 },
    { name: "Marseille", quota: 700, completed: 490, progress: 70 },
    { name: "Toulouse", quota: 500, completed: 425, progress: 85 },
    { name: "Bordeaux", quota: 450, completed: 360, progress: 80 },
    { name: "Lille", quota: 550, completed: 440, progress: 80 },
    { name: "Nantes", quota: 650, completed: 520, progress: 80 },
    { name: "Strasbourg", quota: 750, completed: 535, progress: 71 }
  ]
};

const dailyProgress = [
  { date: '15/09', completed: 120 },
  { date: '16/09', completed: 245 },
  { date: '17/09', completed: 380 },
  { date: '18/09', completed: 520 },
  { date: '19/09', completed: 675 },
  { date: '20/09', completed: 820 },
  { date: '21/09', completed: 965 }
];

const statusDistribution = [
  { name: 'Terminé', value: 3900, color: '#22c55e' },
  { name: 'Restant', value: 1100, color: '#e5e7eb' }
];

const ProjectDetail = () => {
  const { id } = useParams();
  
  return (
    <Layout>
      <div className="space-y-8 animate-fade-in">
        {/* Header */}
        <div className="flex items-center gap-4">
          <NavLink to="/projects">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Retour
            </Button>
          </NavLink>
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-foreground">{projectData.name}</h1>
            <p className="text-muted-foreground mt-1">{projectData.description}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline">
              <Settings className="h-4 w-4 mr-2" />
              Paramètres
            </Button>
            <Button className="gradient-primary text-white">
              <Download className="h-4 w-4 mr-2" />
              Exporter
            </Button>
          </div>
        </div>

        {/* Project Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <Card className="shadow-card">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10 text-primary">
                  <Target className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Statut</p>
                  <Badge className="bg-success text-success-foreground mt-1">
                    En cours
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-accent/10 text-accent">
                  <TrendingUp className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Progression</p>
                  <p className="text-xl font-bold text-foreground">{projectData.progress}%</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-success/10 text-success">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Quota Réalisé</p>
                  <p className="text-xl font-bold text-foreground">
                    {projectData.completedQuota.toLocaleString()} / {projectData.totalQuota.toLocaleString()}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-warning/10 text-warning">
                  <Calendar className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Période</p>
                  <p className="text-sm font-medium text-foreground">
                    {projectData.startDate} - {projectData.endDate}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Progress Chart */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-primary" />
              Évolution Quotidienne
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyProgress}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="completed" fill="hsl(214, 84%, 56%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Agencies Performance */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Performance par Agence</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {projectData.agencies.map((agency, index) => (
                <div key={index} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-smooth">
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium text-foreground">{agency.name}</h4>
                      <div className="flex items-center gap-4">
                        <span className="text-sm text-muted-foreground">
                          {agency.completed} / {agency.quota}
                        </span>
                        <Badge 
                          variant={agency.progress >= 80 ? "default" : "secondary"}
                          className={agency.progress >= 80 ? "bg-success text-success-foreground" : ""}
                        >
                          {agency.progress}%
                        </Badge>
                      </div>
                    </div>
                    <Progress 
                      value={agency.progress} 
                      className="h-2"
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default ProjectDetail;