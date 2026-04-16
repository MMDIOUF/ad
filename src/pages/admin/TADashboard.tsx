import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Filter, Download, Clock, User, Activity, AlertCircle, Mail } from "lucide-react";

// Types
type TAStatus = 'Actif' | 'Inactif' | 'En pause';

interface TAUser {
  id: string;
  fullName: string;
  role: string;
  status: TAStatus;
  lastLogin: string;
  lastLogout?: string;
  projects: {
    name: string;
    timeSpent: string;
    status: 'En cours' | 'Terminé' | 'En retard';
  }[];
  totalTime: string;
}

// Données de démonstration
const mockTAData: TAUser[] = [
  {
    id: '1',
    fullName: 'Jean Dupont',
    role: 'TA',
    status: 'Actif',
    lastLogin: '2023-10-02T14:30:00',
    projects: [
      { name: 'Enquête Consommation', timeSpent: '4h 30m', status: 'En cours' },
      { name: 'Sondage Politique', timeSpent: '2h 15m', status: 'Terminé' },
    ],
    totalTime: '6h 45m'
  },
  // Ajoutez plus d'utilisateurs ici
];

export default function TADashboard() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [dateRange, setDateRange] = useState('today');
  const [taData, setTaData] = useState<TAUser[]>([]);

  useEffect(() => {
    // Simuler un chargement de données
    setTaData(mockTAData);
  }, []);

  const filteredData = taData.filter(ta => {
    const matchesSearch = ta.fullName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || ta.status === statusFilter;
    const matchesProject = projectFilter === 'all' || 
      ta.projects.some(p => p.name.toLowerCase().includes(projectFilter.toLowerCase()));
    
    return matchesSearch && matchesStatus && matchesProject;
  });

  const exportToExcel = () => {
    // Logique d'exportation Excel
    console.log('Exporting to Excel...');
  };

  const exportToPDF = () => {
    // Logique d'exportation PDF
    console.log('Exporting to PDF...');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Tableau de bord — agents opérationnels (DGAP)</h2>
          <p className="text-muted-foreground">
            Suivi et gestion des agents opérationnels
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="outline" size="sm">
            <Download className="mr-2 h-4 w-4" />
            Exporter
          </Button>
        </div>
      </div>

      {/* Filtres */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Rechercher un agent..."
            className="w-full pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger>
            <SelectValue placeholder="Statut" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les statuts</SelectItem>
            <SelectItem value="Actif">Actif</SelectItem>
            <SelectItem value="Inactif">Inactif</SelectItem>
            <SelectItem value="En pause">En pause</SelectItem>
          </SelectContent>
        </Select>

        <Select value={projectFilter} onValueChange={setProjectFilter}>
          <SelectTrigger>
            <SelectValue placeholder="Projet" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les projets</SelectItem>
            <SelectItem value="Enquête">Enquête Consommation</SelectItem>
            <SelectItem value="Sondage">Sondage Politique</SelectItem>
          </SelectContent>
        </Select>

        <Select value={dateRange} onValueChange={setDateRange}>
          <SelectTrigger>
            <SelectValue placeholder="Période" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="today">Aujourd'hui</SelectItem>
            <SelectItem value="week">Cette semaine</SelectItem>
            <SelectItem value="month">Ce mois-ci</SelectItem>
            <SelectItem value="custom">Personnalisé</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Cartes de synthèse */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Agents actifs</CardTitle>
            <User className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">24</div>
            <p className="text-xs text-muted-foreground">+2 depuis hier</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Temps moyen/jour</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">6h 24m</div>
            <p className="text-xs text-muted-foreground">+12% vs semaine dernière</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Projets en cours</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">8</div>
            <p className="text-xs text-muted-foreground">2 en retard</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Alertes</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">3</div>
            <p className="text-xs text-muted-foreground">Nouvelles alertes</p>
          </CardContent>
        </Card>
      </div>

      {/* Tableau des agents */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Liste des agents</CardTitle>
            <div className="flex space-x-2">
              <Button variant="outline" size="sm" onClick={exportToExcel}>
                <Download className="mr-2 h-4 w-4" />
                Excel
              </Button>
              <Button variant="outline" size="sm" onClick={exportToPDF}>
                <Download className="mr-2 h-4 w-4" />
                PDF
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nom / Prénom</TableHead>
                  <TableHead>Rôle</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Dernière activité</TableHead>
                  <TableHead>Projets</TableHead>
                  <TableHead>Temps passé</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredData.map((ta) => (
                  <TableRow key={ta.id} className="hover:bg-muted/50">
                    <TableCell className="font-medium">{ta.fullName}</TableCell>
                    <TableCell>{ta.role}</TableCell>
                    <TableCell>
                      <Badge 
                        variant={ta.status === 'Actif' ? 'default' : 'secondary'}
                        className={ta.status === 'Inactif' ? 'bg-red-100 text-red-800' : ''}
                      >
                        {ta.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        <div>Dernière connexion: {formatDateTime(ta.lastLogin)}</div>
                        {ta.lastLogout && (
                          <div className="text-xs text-muted-foreground mt-0.5">
                            Déconnexion: {formatDateTime(ta.lastLogout)}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        {ta.projects.map((project, i) => (
                          <div key={i} className="flex items-center space-x-2">
                            <div className="h-2 w-2 rounded-full bg-green-500" />
                            <span className="text-sm">{project.name}</span>
                            <Badge variant="outline" className="ml-auto">
                              {project.status}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        {ta.projects.map((project, i) => (
                          <div key={i} className="text-sm">
                            {project.timeSpent}
                          </div>
                        ))}
                        <div className="font-medium">Total: {ta.totalTime}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                        <Mail className="h-4 w-4" />
                        <span className="sr-only">Contacter</span>
                      </Button>
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0 ml-1">
                        <User className="h-4 w-4" />
                        <span className="sr-only">Profil</span>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
