import { useState } from "react";
import { Search, Download, Filter, BarChart2, PieChart, LineChart, Table2, Calendar as CalendarIcon, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

// Composant de graphique placeholder (aucune donnée par défaut)
const DemoChart = ({ type, title, className = "" }: { type: 'bar' | 'line' | 'pie', title: string, className?: string }) => {
  return (
    <Card className={className}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium">{title}</CardTitle>
          <div className="flex items-center space-x-2">
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
              <Download className="h-4 w-4" />
              <span className="sr-only">Télécharger</span>
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="h-64 flex items-center justify-center p-6">
        <div className="text-center text-muted-foreground">
          {type === 'bar' && <BarChart2 className="mx-auto h-12 w-12 mb-2 opacity-30" />}
          {type === 'line' && <LineChart className="mx-auto h-12 w-12 mb-2 opacity-30" />}
          {type === 'pie' && <PieChart className="mx-auto h-12 w-12 mb-2 opacity-30" />}
          <p className="text-sm">Aucune donnée disponible</p>
        </div>
      </CardContent>
    </Card>
  );
};

// Pas de données par défaut (page vide tant qu'aucun rapport réel n'est fourni)
const reportData = {
  performance: [] as Array<{ id: number; metric: string; value: string; change: string; trend: 'up' | 'down' }>,
  recentActivities: [] as Array<{ id: number; user: string; action: string; time: string; project: string }>
};

export default function Reports() {
  const [timeRange, setTimeRange] = useState("month");
  const [searchTerm, setSearchTerm] = useState("");
  
  const timeRanges = [
    { value: "day", label: "Aujourd'hui" },
    { value: "week", label: "Cette semaine" },
    { value: "month", label: "Ce mois-ci" },
    { value: "quarter", label: "Ce trimestre" },
    { value: "year", label: "Cette année" },
    { value: "custom", label: "Personnalisé" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Rapports</h2>
          <p className="text-muted-foreground">
            Analysez les performances et générez des rapports détaillés
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Rechercher des rapports..."
              className="w-full pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-[180px]">
              <CalendarIcon className="mr-2 h-4 w-4" />
              <SelectValue placeholder="Sélectionner une période" />
            </SelectTrigger>
            <SelectContent>
              {timeRanges.map((range) => (
                <SelectItem key={range.value} value={range.value}>
                  {range.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button>
            <Download className="mr-2 h-4 w-4" />
            Exporter
          </Button>
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Vue d'ensemble</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="users">Utilisateurs</TabsTrigger>
          <TabsTrigger value="tasks">Tâches</TabsTrigger>
          <TabsTrigger value="custom">Personnalisé</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {reportData.performance.length === 0 ? (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Aucune métrique disponible</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-sm text-muted-foreground">Aucune donnée</div>
                </CardContent>
              </Card>
            ) : reportData.performance.map((item) => (
              <Card key={item.id}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    {item.metric}
                  </CardTitle>
                  <div className={`h-4 w-4 ${item.trend === 'up' ? 'text-green-500' : 'text-red-500'}`}>
                    {item.trend === 'up' ? '↑' : '↓'}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{item.value}</div>
                  <p className="text-xs text-muted-foreground">
                    {item.change} par rapport à la période précédente
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
            <Card className="col-span-4">
              <CardHeader>
                <CardTitle>Activité récente</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {reportData.recentActivities.length === 0 ? (
                    <div className="text-sm text-muted-foreground">Aucune activité récente</div>
                  ) : (
                    reportData.recentActivities.map((activity) => (
                      <div key={activity.id} className="flex items-start pb-4 last:pb-0 border-b last:border-0">
                        <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center mr-3 mt-0.5">
                          <span className="text-sm font-medium">
                            {activity.user.split(' ').map(n => n[0]).join('')}
                          </span>
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-medium">{activity.user}</p>
                            <span className="text-xs text-muted-foreground">{activity.time}</span>
                          </div>
                          <p className="text-sm">
                            <span>{activity.action}</span>
                            <span className="text-muted-foreground"> dans </span>
                            <span className="font-medium">{activity.project}</span>
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
            
            <Card className="col-span-3">
              <CardHeader>
                <CardTitle>Distribution des tâches</CardTitle>
              </CardHeader>
              <CardContent className="h-[300px] flex items-center justify-center">
                <div className="text-center text-muted-foreground">
                  <PieChart className="mx-auto h-12 w-12 mb-2 opacity-30" />
                  <p>Graphique circulaire des tâches</p>
                  <p className="text-xs opacity-50">Données de démonstration</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="performance" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <DemoChart type="bar" title="Performance des équipes" />
            <DemoChart type="line" title="Tendance des performances" />
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <DemoChart type="pie" title="Répartition des tâches" />
            <DemoChart type="bar" title="Taux d'achèvement" />
            <DemoChart type="line" title="Satisfaction client" />
          </div>
        </TabsContent>

        <TabsContent value="users" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <DemoChart type="bar" title="Activité des utilisateurs" />
            <DemoChart type="line" title="Nouveaux utilisateurs" />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <DemoChart type="pie" title="Répartition par département" />
            <DemoChart type="bar" title="Taux d'engagement" />
          </div>
        </TabsContent>

        <TabsContent value="tasks" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <DemoChart type="bar" title="Tâches par statut" />
            <DemoChart type="line" title="Tâches complétées" />
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <DemoChart type="pie" title="Répartition par priorité" />
            <DemoChart type="bar" title="Tâches par utilisateur" />
            <DemoChart type="line" title="Temps moyen par tâche" />
          </div>
        </TabsContent>

        <TabsContent value="custom" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Créer un rapport personnalisé</CardTitle>
              <CardDescription>
                Sélectionnez les données et les visualisations pour votre rapport personnalisé
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Type de rapport</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionner un type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="performance">Performance</SelectItem>
                        <SelectItem value="users">Utilisateurs</SelectItem>
                        <SelectItem value="tasks">Tâches</SelectItem>
                        <SelectItem value="custom">Personnalisé</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Période</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionner une période" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="day">Aujourd'hui</SelectItem>
                        <SelectItem value="week">Cette semaine</SelectItem>
                        <SelectItem value="month">Ce mois-ci</SelectItem>
                        <SelectItem value="quarter">Ce trimestre</SelectItem>
                        <SelectItem value="year">Cette année</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Format</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionner un format" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pdf">PDF</SelectItem>
                        <SelectItem value="excel">Excel</SelectItem>
                        <SelectItem value="csv">CSV</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label>Visualisations</Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    <div className="border rounded-md p-3 flex flex-col items-center justify-center space-y-2 cursor-pointer hover:bg-muted/50">
                      <BarChart2 className="h-8 w-8 text-blue-500" />
                      <span className="text-sm">Graphique à barres</span>
                    </div>
                    <div className="border rounded-md p-3 flex flex-col items-center justify-center space-y-2 cursor-pointer hover:bg-muted/50">
                      <LineChart className="h-8 w-8 text-green-500" />
                      <span className="text-sm">Graphique linéaire</span>
                    </div>
                    <div className="border rounded-md p-3 flex flex-col items-center justify-center space-y-2 cursor-pointer hover:bg-muted/50">
                      <PieChart className="h-8 w-8 text-purple-500" />
                      <span className="text-sm">Graphique circulaire</span>
                    </div>
                    <div className="border rounded-md p-3 flex flex-col items-center justify-center space-y-2 cursor-pointer hover:bg-muted/50">
                      <Table2 className="h-8 w-8 text-amber-500" />
                      <span className="text-sm">Tableau de données</span>
                    </div>
                    <div className="border rounded-md p-3 flex flex-col items-center justify-center space-y-2 cursor-pointer hover:bg-muted/50">
                      <div className="h-8 w-8 flex items-center justify-center">
                        <div className="h-6 w-6 border-2 border-dashed rounded border-gray-400"></div>
                      </div>
                      <span className="text-sm">Personnalisé</span>
                    </div>
                  </div>
                </div>
                
                <div className="flex justify-end space-x-2 pt-4">
                  <Button variant="outline">Annuler</Button>
                  <Button>Générer le rapport</Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
