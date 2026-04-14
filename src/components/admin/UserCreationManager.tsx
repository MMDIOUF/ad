import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/use-toast";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import userRequestService, { UserCreationRequest } from "@/services/api/userRequestService";
import { userService } from "@/services/api/userService";
import { AlertCircle, CheckCircle, X, Plus, Copy, Search } from "lucide-react";

export default function UserCreationManager() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("pending");
  const [requests, setRequests] = useState<UserCreationRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<UserCreationRequest | null>(null);
  const [showApprovalDialog, setShowApprovalDialog] = useState(false);
  const [showRejectionDialog, setShowRejectionDialog] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  
  // État pour le formulaire de création directe
  const [newUserForm, setNewUserForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    role: "Téléopérateur",
    department: "Opérations",
    position: ""
  });
  
  // Charger les demandes
  useEffect(() => {
    loadRequests();
  }, []);
  
  const loadRequests = async () => {
    setIsLoading(true);
    try {
      const allRequests = await userRequestService.getRequests();
      setRequests(allRequests);
    } catch (error) {
      console.error("Erreur lors du chargement des demandes:", error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les demandes de création d'utilisateurs.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  // Filtrer les demandes en fonction de l'onglet et de la recherche
  const filteredRequests = requests.filter(request => {
    // Filtrer par statut selon l'onglet actif
    const matchesTab = 
      activeTab === "all" || 
      (activeTab === "pending" && request.status === "pending") ||
      (activeTab === "approved" && request.status === "approved") ||
      (activeTab === "rejected" && request.status === "rejected");
    
    // Filtrer par recherche textuelle
    const searchFields = [
      request.firstName,
      request.lastName,
      request.email,
      request.role,
      request.department,
      request.position
    ].filter(Boolean).join(" ").toLowerCase();
    
    const matchesSearch = !searchQuery || searchFields.includes(searchQuery.toLowerCase());
    
    return matchesTab && matchesSearch;
  });
  
  // Approuver une demande
  const handleApproveRequest = async () => {
    if (!selectedRequest) return;
    
    try {
      const approvedRequest = await userRequestService.approveRequest(
        selectedRequest.id,
        user?.id || "unknown"
      );
      
      // Mise à jour de la liste des demandes
      setRequests(prev => 
        prev.map(req => req.id === approvedRequest.id ? approvedRequest : req)
      );
      
      // Ajout de l'utilisateur au système (simulation)
      await createUserFromRequest(approvedRequest);
      
      toast({
        title: "Demande approuvée",
        description: `Un compte a été créé pour ${approvedRequest.firstName} ${approvedRequest.lastName} avec le mot de passe temporaire: ${approvedRequest.temporaryPassword}`,
      });
      
      setShowApprovalDialog(false);
    } catch (error) {
      console.error("Erreur lors de l'approbation:", error);
      toast({
        title: "Erreur",
        description: "Impossible d'approuver la demande.",
        variant: "destructive",
      });
    }
  };
  
  // Rejeter une demande
  const handleRejectRequest = async () => {
    if (!selectedRequest || !rejectionReason.trim()) return;
    
    try {
      const rejectedRequest = await userRequestService.rejectRequest(
        selectedRequest.id,
        user?.id || "unknown",
        rejectionReason
      );
      
      // Mise à jour de la liste des demandes
      setRequests(prev => 
        prev.map(req => req.id === rejectedRequest.id ? rejectedRequest : req)
      );
      
      toast({
        title: "Demande rejetée",
        description: "La demande a été rejetée et le superviseur en sera informé.",
      });
      
      setShowRejectionDialog(false);
      setRejectionReason("");
    } catch (error) {
      console.error("Erreur lors du rejet:", error);
      toast({
        title: "Erreur",
        description: "Impossible de rejeter la demande.",
        variant: "destructive",
      });
    }
  };
  
  // Créer un utilisateur directement (sans demande préalable)
  const handleCreateUser = async () => {
    const { firstName, lastName, email, role, department, position } = newUserForm;
    
    // Validation des champs obligatoires
    if (!firstName || !lastName || !email || !role) {
      toast({
        title: "Champs manquants",
        description: "Veuillez remplir tous les champs obligatoires.",
        variant: "destructive",
      });
      return;
    }
    
    // Validation de l'email
    if (!email.includes('@') || !email.includes('.')) {
      toast({
        title: "Email invalide",
        description: "Veuillez entrer une adresse email valide.",
        variant: "destructive",
      });
      return;
    }
    
    try {
      // Simulation de création directe (création d'une demande approuvée automatiquement)
      const requestData = {
        firstName,
        lastName,
        email,
        role,
        department,
        position,
        requestedBy: user?.id || "unknown",
      };
      
      // Créer la demande
      const newRequest = await userRequestService.createRequest(requestData as any);
      
      // Approuver automatiquement
      const approvedRequest = await userRequestService.approveRequest(
        newRequest.id,
        user?.id || "unknown"
      );
      
      // Ajouter l'utilisateur au système (simulation)
      await createUserFromRequest(approvedRequest);
      
      // Mettre à jour la liste des demandes
      setRequests(prev => [approvedRequest, ...prev]);
      
      toast({
        title: "Utilisateur créé",
        description: `Un compte a été créé pour ${firstName} ${lastName} avec le mot de passe temporaire: ${approvedRequest.temporaryPassword}`,
      });
      
      // Réinitialiser le formulaire et fermer la boîte de dialogue
      setNewUserForm({
        firstName: "",
        lastName: "",
        email: "",
        role: "Téléopérateur",
        department: "Opérations",
        position: ""
      });
      setShowCreateDialog(false);
    } catch (error) {
      console.error("Erreur lors de la création de l'utilisateur:", error);
      toast({
        title: "Erreur",
        description: "Impossible de créer l'utilisateur.",
        variant: "destructive",
      });
    }
  };
  
  // Fonction pour créer un utilisateur à partir d'une demande approuvée
  const createUserFromRequest = async (request: UserCreationRequest) => {
    try {
      const fullName = `${request.firstName} ${request.lastName}`.trim();
      // Création réelle via le service mock (génère ID unique 4 chiffres pour Téléopérateur)
      await userService.createUser({
        fullName,
        email: request.email,
        role: request.role as any,
        department: request.department,
        position: request.position,
        password: request.temporaryPassword || '',
      } as any);
      return true;
    } catch (e) {
      console.error('Erreur création utilisateur depuis demande:', e);
      return false;
    }
  };

  // Générer le badge de statut
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge className="bg-yellow-100 text-yellow-800">En attente</Badge>;
      case "approved":
        return <Badge className="bg-green-100 text-green-800">Approuvé</Badge>;
      case "rejected":
        return <Badge className="bg-red-100 text-red-800">Rejeté</Badge>;
      default:
        return <Badge variant="outline">Inconnu</Badge>;
    }
  };

  // Copier le mot de passe temporaire
  const copyTemporaryPassword = (password: string) => {
    navigator.clipboard.writeText(password);
    toast({
      title: "Copié !",
      description: "Le mot de passe temporaire a été copié dans le presse-papier.",
    });
  };

  // Formater la date
  const formatDate = (dateString: string) => {
    if (!dateString) return "";
    return format(new Date(dateString), "dd MMMM yyyy 'à' HH:mm", { locale: fr });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-2xl font-bold">Gestion des utilisateurs</h2>
          <p className="text-muted-foreground">
            Gérez les demandes de création d'utilisateurs et créez de nouveaux comptes
          </p>
        </div>
        <Button onClick={() => setShowCreateDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Nouvel utilisateur
        </Button>
      </div>

      <Tabs defaultValue="pending" value={activeTab} onValueChange={setActiveTab}>
        <div className="flex justify-between items-center mb-4">
          <TabsList>
            <TabsTrigger value="pending">En attente</TabsTrigger>
            <TabsTrigger value="approved">Approuvées</TabsTrigger>
            <TabsTrigger value="rejected">Rejetées</TabsTrigger>
            <TabsTrigger value="all">Toutes</TabsTrigger>
          </TabsList>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Rechercher..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 w-[250px]"
            />
          </div>
        </div>

        <TabsContent value={activeTab} className="mt-0">
          {isLoading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              {activeTab === "pending" ? (
                <>
                  <CheckCircle className="h-12 w-12 text-muted-foreground/30 mb-4" />
                  <h3 className="text-lg font-medium">Aucune demande en attente</h3>
                  <p className="text-muted-foreground">
                    Toutes les demandes ont été traitées
                  </p>
                </>
              ) : activeTab === "approved" ? (
                <>
                  <AlertCircle className="h-12 w-12 text-muted-foreground/30 mb-4" />
                  <h3 className="text-lg font-medium">Aucune demande approuvée</h3>
                  <p className="text-muted-foreground">
                    Les demandes approuvées apparaîtront ici
                  </p>
                </>
              ) : activeTab === "rejected" ? (
                <>
                  <X className="h-12 w-12 text-muted-foreground/30 mb-4" />
                  <h3 className="text-lg font-medium">Aucune demande rejetée</h3>
                  <p className="text-muted-foreground">
                    Les demandes rejetées apparaîtront ici
                  </p>
                </>
              ) : (
                <>
                  <AlertCircle className="h-12 w-12 text-muted-foreground/30 mb-4" />
                  <h3 className="text-lg font-medium">Aucune demande trouvée</h3>
                  <p className="text-muted-foreground">
                    Modifiez vos critères de recherche ou créez un nouvel utilisateur
                  </p>
                </>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nom complet</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Rôle</TableHead>
                  <TableHead>Demandé par</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRequests.map((request) => {
                  const fullName = `${request.firstName} ${request.lastName}`;
                  return (
                    <TableRow key={request.id}>
                      <TableCell className="font-medium">{fullName}</TableCell>
                      <TableCell>{request.email}</TableCell>
                      <TableCell>{request.role}</TableCell>
                      <TableCell>
                        {/* Dans une application réelle, vous utiliseriez le nom du superviseur */}
                        {request.requestedBy === 'SUP001' ? 'Josiane DIAMACOUNE' : 
                          request.requestedBy === 'SUP002' ? 'Khadim DIOP' : 
                          request.requestedBy}
                      </TableCell>
                      <TableCell>{formatDate(request.requestedAt)}</TableCell>
                      <TableCell>{getStatusBadge(request.status)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end">
                          {request.status === "pending" && (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setSelectedRequest(request);
                                  setShowApprovalDialog(true);
                                }}
                                className="mr-2 text-green-600 hover:text-green-700 hover:bg-green-50"
                              >
                                <CheckCircle className="h-4 w-4 mr-1" />
                                Approuver
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setSelectedRequest(request);
                                  setShowRejectionDialog(true);
                                }}
                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              >
                                <X className="h-4 w-4 mr-1" />
                                Rejeter
                              </Button>
                            </>
                          )}
                          {request.status === "approved" && request.temporaryPassword && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => copyTemporaryPassword(request.temporaryPassword || "")}
                              className="text-primary hover:text-primary/90 hover:bg-primary/5"
                            >
                              <Copy className="h-4 w-4 mr-1" />
                              Copier MDP
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </TabsContent>
      </Tabs>
      
      {/* Dialogue d'approbation */}
      <Dialog open={showApprovalDialog} onOpenChange={setShowApprovalDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approuver la demande</DialogTitle>
            <DialogDescription>
              Voulez-vous approuver cette demande et créer un compte pour cet utilisateur ?
            </DialogDescription>
          </DialogHeader>
          {selectedRequest && (
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Prénom</Label>
                  <p className="font-medium">{selectedRequest.firstName}</p>
                </div>
                <div>
                  <Label>Nom</Label>
                  <p className="font-medium">{selectedRequest.lastName}</p>
                </div>
              </div>
              <div>
                <Label>Email</Label>
                <p className="font-medium">{selectedRequest.email}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Rôle</Label>
                  <p className="font-medium">{selectedRequest.role}</p>
                </div>
                <div>
                  <Label>Département</Label>
                  <p className="font-medium">{selectedRequest.department || "Non spécifié"}</p>
                </div>
              </div>
              <div>
                <Label>Poste</Label>
                <p className="font-medium">{selectedRequest.position || "Non spécifié"}</p>
              </div>
              <div className="bg-green-50 border border-green-200 rounded p-4 mt-4">
                <p className="text-sm text-green-800">
                  <CheckCircle className="h-4 w-4 inline-block mr-1" />
                  Un mot de passe temporaire sera automatiquement généré
                </p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowApprovalDialog(false)}>
              Annuler
            </Button>
            <Button onClick={handleApproveRequest} className="bg-green-600 hover:bg-green-700">
              Approuver et créer le compte
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Dialogue de rejet */}
      <Dialog open={showRejectionDialog} onOpenChange={setShowRejectionDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rejeter la demande</DialogTitle>
            <DialogDescription>
              Veuillez fournir une raison pour le rejet de cette demande.
            </DialogDescription>
          </DialogHeader>
          {selectedRequest && (
            <div className="space-y-4 py-4">
              <div>
                <Label>Demande pour</Label>
                <p className="font-medium">
                  {selectedRequest.firstName} {selectedRequest.lastName} ({selectedRequest.role})
                </p>
              </div>
              <div>
                <Label htmlFor="reason">Raison du rejet*</Label>
                <Input
                  id="reason"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Ex: Informations incomplètes"
                  className="w-full mt-1"
                  required
                />
                {rejectionReason.length === 0 && (
                  <p className="text-sm text-red-500 mt-1">
                    Une raison est requise
                  </p>
                )}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRejectionDialog(false)}>
              Annuler
            </Button>
            <Button
              onClick={handleRejectRequest}
              className="bg-red-600 hover:bg-red-700"
              disabled={!rejectionReason.trim()}
            >
              Rejeter la demande
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Dialogue de création d'utilisateur */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Créer un nouvel utilisateur</DialogTitle>
            <DialogDescription>
              Remplissez les informations pour créer directement un compte utilisateur.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="firstName">Prénom*</Label>
                <Input
                  id="firstName"
                  value={newUserForm.firstName}
                  onChange={(e) => setNewUserForm({ ...newUserForm, firstName: e.target.value })}
                  placeholder="Prénom"
                  required
                />
              </div>
              <div>
                <Label htmlFor="lastName">Nom*</Label>
                <Input
                  id="lastName"
                  value={newUserForm.lastName}
                  onChange={(e) => setNewUserForm({ ...newUserForm, lastName: e.target.value })}
                  placeholder="Nom"
                  required
                />
              </div>
            </div>
            <div>
              <Label htmlFor="email">Adresse email*</Label>
              <Input
                id="email"
                type="email"
                value={newUserForm.email}
                onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                placeholder="prenom.nom@ipsos.com"
                required
              />
            </div>
            <div>
              <Label htmlFor="role">Rôle*</Label>
              <Select
                value={newUserForm.role}
                onValueChange={(value) => setNewUserForm({ ...newUserForm, role: value })}
              >
                <SelectTrigger id="role">
                  <SelectValue placeholder="Sélectionner un rôle" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Téléopérateur">Téléopérateur</SelectItem>
                  <SelectItem value="Quality Control">Quality Control</SelectItem>
                  <SelectItem value="Superviseur">Superviseur</SelectItem>
                  <SelectItem value="Admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="department">Département</Label>
                <Select
                  value={newUserForm.department}
                  onValueChange={(value) => setNewUserForm({ ...newUserForm, department: value })}
                >
                  <SelectTrigger id="department">
                    <SelectValue placeholder="Sélectionner un département" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Opérations">Opérations</SelectItem>
                    <SelectItem value="Qualité">Qualité</SelectItem>
                    <SelectItem value="Direction">Direction</SelectItem>
                    <SelectItem value="IT">IT</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="position">Poste</Label>
                <Input
                  id="position"
                  value={newUserForm.position}
                  onChange={(e) => setNewUserForm({ ...newUserForm, position: e.target.value })}
                  placeholder="Poste occupé"
                />
              </div>
            </div>
            <div className="mt-4 rounded border border-primary/20 bg-primary/5 p-4">
              <p className="text-sm text-primary">
                <CheckCircle className="h-4 w-4 inline-block mr-1" />
                Un mot de passe temporaire sera automatiquement généré
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
              Annuler
            </Button>
            <Button onClick={handleCreateUser}>
              Créer l'utilisateur
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
