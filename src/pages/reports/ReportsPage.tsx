import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/use-toast";
import {
  FileText,
  Search,
  Download,
  FileSpreadsheet,
  BarChart,
  PieChart,
  LineChart,
  MoreVertical,
  Eye,
  Share,
  Calendar,
  Users,
  Filter,
  Plus,
} from "lucide-react";
import EmptyStateCard from "@/components/user/EmptyStateCard";
import { userService } from "@/services/api/userService";
import { ADMIN_UI_ROLES } from "@/config/dgapReference";

interface Report {
  id: string;
  title: string;
  type: string;
  category: string;
  createdAt: string;
  status: string;
  author: string;
  sharedWith: string[];
}

const ReportsPage = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showShareDialog, setShowShareDialog] = useState(false);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [newReportFormData, setNewReportFormData] = useState({
    title: "",
    type: "data",
    category: "performance",
    period: "monthly",
  });

  // Rapports (vides par défaut). À remplacer par une source réelle plus tard
  const [reports] = useState<Report[]>([]);

  // Liste réelle des utilisateurs pour le partage
  const [shareUsers, setShareUsers] = useState<any[]>([]);
  useEffect(() => {
    const loadUsers = async () => {
      try {
        const all = await userService.getAssignableUsers();
        setShareUsers(Array.isArray(all) ? all : []);
      } catch {
        setShareUsers([]);
      }
    };
    loadUsers();
  }, []);

  // Filtrer les rapports
  const filteredReports = reports.filter(report => {
    // Filtre textuel
    const matchesSearch = 
      searchQuery === "" || 
      report.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      report.type.toLowerCase().includes(searchQuery.toLowerCase()) ||
      report.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      report.author.toLowerCase().includes(searchQuery.toLowerCase());

    // Filtre par onglet
    const matchesTab = 
      activeTab === "all" || 
      (activeTab === "my" && report.author === user?.fullName) ||
      (activeTab === "shared" && report.sharedWith.length > 0) ||
      (activeTab === "drafts" && report.status === "draft");

    return matchesSearch && matchesTab;
  });

  // Créer un nouveau rapport (simulé)
  const handleCreateReport = () => {
    if (!newReportFormData.title) {
      toast({
        title: "Erreur",
        description: "Le titre du rapport est requis.",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Rapport créé",
      description: "Le rapport a été créé avec succès et est disponible en mode brouillon."
    });

    // Réinitialiser le formulaire et fermer le dialogue
    setNewReportFormData({
      title: "",
      type: "data",
      category: "performance",
      period: "monthly",
    });
    setShowCreateDialog(false);
  };

  // Gérer le partage d'un rapport
  const handleShareReport = () => {
    if (!selectedReport) return;

    toast({
      title: "Rapport partagé",
      description: `Le rapport "${selectedReport.title}" a été partagé avec les utilisateurs sélectionnés.`
    });

    setShowShareDialog(false);
  };

  // Icône basée sur le type de rapport
  const getReportIcon = (type: string) => {
    switch (type) {
      case "performance":
        return <BarChart className="h-5 w-5 text-primary" />;
      case "analytics":
        return <LineChart className="h-5 w-5 text-green-600" />;
      case "data":
        return <FileSpreadsheet className="h-5 w-5 text-yellow-600" />;
      case "statistics":
        return <PieChart className="h-5 w-5 text-purple-600" />;
      case "kpi":
        return <BarChart className="h-5 w-5 text-red-600" />;
      case "activity":
        return <LineChart className="h-5 w-5 text-indigo-600" />;
      default:
        return <FileText className="h-5 w-5 text-gray-600" />;
    }
  };

  // Badge basé sur le statut du rapport
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return <Badge className="bg-green-100 text-green-800">Terminé</Badge>;
      case "draft":
        return <Badge variant="outline">Brouillon</Badge>;
      case "pending_review":
        return <Badge className="bg-yellow-100 text-yellow-800">En attente de revue</Badge>;
      default:
        return <Badge variant="secondary">Inconnu</Badge>;
    }
  };

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Rapports opérationnels DGAP</h1>
          <p className="text-muted-foreground">Consolidez, partagez et exploitez les rapports de suivi des missions</p>
        </div>
        <Button onClick={() => setShowCreateDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Nouveau rapport
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
        <div className="flex justify-between items-center">
          <TabsList>
            <TabsTrigger value="all">Tous les rapports</TabsTrigger>
            <TabsTrigger value="my">Mes rapports DGAP</TabsTrigger>
            <TabsTrigger value="shared">Partages actifs</TabsTrigger>
            <TabsTrigger value="drafts">Brouillons</TabsTrigger>
          </TabsList>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              className="pl-10 w-[300px]"
              placeholder="Rechercher un rapport (mission, type, auteur)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

      <TabsContent value={activeTab} className="mt-0">
        {filteredReports.length === 0 ? (
          <EmptyStateCard
            icon={<FileText className="h-10 w-10" />}
            title="Aucun rapport trouvé"
            description={
              searchQuery
                ? "Essayez de modifier votre recherche."
                : activeTab === "my"
                ? "Vous n'avez pas encore créé de rapports."
                : activeTab === "shared"
                ? "Aucun rapport n'a été partagé avec vous."
                : activeTab === "drafts"
                ? "Vous n'avez pas de rapports en mode brouillon."
                : "Aucun rapport disponible."
            }
            actionLabel={activeTab === "my" || activeTab === "all" ? "Créer un rapport" : undefined}
            onAction={activeTab === "my" || activeTab === "all" ? () => setShowCreateDialog(true) : undefined}
          />
        ) : (
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[400px]">Titre</TableHead>
                    <TableHead className="w-[120px]">Type</TableHead>
                    <TableHead className="w-[120px]">Catégorie</TableHead>
                    <TableHead className="w-[120px]">Date</TableHead>
                    <TableHead className="w-[120px]">Statut</TableHead>
                    <TableHead className="w-[150px]">Auteur</TableHead>
                    <TableHead className="w-[100px]">Partagé</TableHead>
                    <TableHead className="w-[80px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredReports.map((report) => (
                    <TableRow key={report.id} className="animate-fade-in">
                      <TableCell className="font-medium">
                        <div className="flex items-center">
                          {getReportIcon(report.type)}
                          <span className="ml-2 truncate" style={{ maxWidth: "300px" }}>
                            {report.title}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {report.type}
                        </Badge>
                      </TableCell>
                      <TableCell className="capitalize">{report.category}</TableCell>
                      <TableCell>{report.createdAt}</TableCell>
                      <TableCell>{getStatusBadge(report.status)}</TableCell>
                      <TableCell>{report.author}</TableCell>
                      <TableCell>{report.sharedWith.length > 0 ? "Oui" : "Non"}</TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <span className="sr-only">Actions</span>
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem 
                              className="cursor-pointer flex items-center"
                              onClick={() => {
                                // Simulation d'une visualisation
                                toast({
                                  title: "Visualisation",
                                  description: `Visualisation du rapport "${report.title}"`
                                });
                              }}
                            >
                              <Eye className="h-4 w-4 mr-2" />
                              Visualiser
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              className="cursor-pointer flex items-center"
                              onClick={() => {
                                // Simulation de téléchargement
                                toast({
                                  title: "Téléchargement",
                                  description: `Téléchargement du rapport "${report.title}"`
                                });
                              }}
                            >
                              <Download className="h-4 w-4 mr-2" />
                              Télécharger
                            </DropdownMenuItem>
                            {(report.author === user?.fullName || ADMIN_UI_ROLES.includes(String(user?.role || ''))) && (
                              <DropdownMenuItem 
                                className="cursor-pointer flex items-center"
                                onClick={() => {
                                  setSelectedReport(report);
                                  setShowShareDialog(true);
                                }}
                              >
                                <Share className="h-4 w-4 mr-2" />
                                Partager
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </TabsContent>
      </Tabs>

      {/* Dialogue de création de rapport */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Créer un nouveau rapport DGAP</DialogTitle>
            <DialogDescription>
              Renseignez les paramètres du rapport opérationnel à produire.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="title">Intitulé du rapport*</Label>
              <Input
                id="title"
                value={newReportFormData.title}
                onChange={(e) => setNewReportFormData({ ...newReportFormData, title: e.target.value })}
                placeholder="Ex: Suivi mensuel des missions DRAP Dakar"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="type">Type de rapport</Label>
                <Select
                  value={newReportFormData.type}
                  onValueChange={(value) => setNewReportFormData({ ...newReportFormData, type: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="data">Données opérationnelles</SelectItem>
                    <SelectItem value="performance">Performance mission</SelectItem>
                    <SelectItem value="analytics">Analytique</SelectItem>
                    <SelectItem value="statistics">Statistiques institutionnelles</SelectItem>
                    <SelectItem value="kpi">Indicateurs clés (KPI)</SelectItem>
                    <SelectItem value="activity">Activité terrain</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="category">Catégorie DGAP</Label>
                <Select
                  value={newReportFormData.category}
                  onValueChange={(value) => setNewReportFormData({ ...newReportFormData, category: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="performance">Performance</SelectItem>
                    <SelectItem value="quality">Qualité de service</SelectItem>
                    <SelectItem value="technical">Technique / systèmes</SelectItem>
                    <SelectItem value="monthly">Suivi mensuel</SelectItem>
                    <SelectItem value="quarterly">Suivi trimestriel</SelectItem>
                    <SelectItem value="yearly">Bilan annuel</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="period">Période de reporting</Label>
              <Select
                value={newReportFormData.period}
                onValueChange={(value) => setNewReportFormData({ ...newReportFormData, period: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Journalier</SelectItem>
                  <SelectItem value="weekly">Hebdomadaire</SelectItem>
                  <SelectItem value="monthly">Mensuel</SelectItem>
                  <SelectItem value="quarterly">Trimestriel</SelectItem>
                  <SelectItem value="yearly">Annuel</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>Annuler</Button>
            <Button onClick={handleCreateReport}>Créer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialogue de partage de rapport */}
      <Dialog open={showShareDialog} onOpenChange={setShowShareDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Partager le rapport DGAP</DialogTitle>
            <DialogDescription>
              Choisissez les destinataires autorisés pour "{selectedReport?.title}".
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Partager avec des groupes DGAP</Label>
              <div className="flex flex-wrap gap-2">
                {['Direction centrale', 'Inspection/Contrôle', 'DRAP', 'Établissements'].map((group) => (
                  <Badge
                    key={group}
                    variant={selectedReport?.sharedWith.includes(group) ? "default" : "outline"}
                    className="cursor-pointer"
                  >
                    {group}
                  </Badge>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Partager avec des utilisateurs spécifiques</Label>
              <div className="border rounded-md p-4 max-h-60 overflow-y-auto space-y-2">
                {shareUsers.length > 0 ? (
                  shareUsers.map((u) => {
                    const label = `${u.fullName || u.email || u.id} (${u.id})`;
                    const checkboxId = `share-user-${u.id}`;
                    return (
                      <div key={u.id} className="flex items-center space-x-2">
                        <input type="checkbox" id={checkboxId} className="rounded" />
                        <label htmlFor={checkboxId}>{label}</label>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-sm text-muted-foreground">Aucun utilisateur disponible</div>
                )}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Habilitations de partage</Label>
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <input type="checkbox" id="can-view" defaultChecked className="rounded" />
                  <label htmlFor="can-view">Peut visualiser</label>
                </div>
                <div className="flex items-center space-x-2">
                  <input type="checkbox" id="can-edit" className="rounded" />
                  <label htmlFor="can-edit">Peut modifier</label>
                </div>
                <div className="flex items-center space-x-2">
                  <input type="checkbox" id="can-share" className="rounded" />
                  <label htmlFor="can-share">Peut partager</label>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowShareDialog(false)}>Annuler</Button>
            <Button onClick={handleShareReport}>Partager</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ReportsPage;
