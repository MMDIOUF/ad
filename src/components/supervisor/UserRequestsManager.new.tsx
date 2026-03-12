import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/use-toast";
import { Plus, Copy, AlertCircle } from "lucide-react";
import { formatFrenchDate } from "@/utils/dateUtils";
import UserStatusBadge from "@/components/common/UserStatusBadge";
import UserRequestDetails from "@/components/common/UserRequestDetails";
import mockUserRequestService, { UserCreationRequest } from "@/services/api/mockUserRequestService";
import UserCreationRequestForm from "@/components/supervisor/UserCreationRequestForm";

export default function UserRequestsManager() {
  const { user } = useAuth();
  const [requests, setRequests] = useState<UserCreationRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<UserCreationRequest | null>(null);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);

  // Charger les demandes
  useEffect(() => {
    if (!user?.id) return;
    loadRequests();
  }, [user]);
  
  const loadRequests = async () => {
    setIsLoading(true);
    try {
      // Charger uniquement les demandes du superviseur connecté
      const supervisorRequests = await mockUserRequestService.getRequestsBySupervisor(user?.id || "");
      setRequests(supervisorRequests);
    } catch (error) {
      console.error("Erreur lors du chargement des demandes:", error);
      toast({
        title: "Erreur",
        description: "Impossible de charger vos demandes.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold">Demandes de création d'utilisateurs</h2>
          <p className="text-muted-foreground">
            Suivez vos demandes de création d'utilisateurs
          </p>
        </div>
        <Button onClick={() => setShowCreateDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Nouvelle demande
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-4 border-primary border-t-transparent"></div>
        </div>
      ) : requests.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 border rounded-md bg-muted/10">
          <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
            <AlertCircle className="h-6 w-6 text-primary" />
          </div>
          <h3 className="text-lg font-medium">Aucune demande</h3>
          <p className="text-sm text-muted-foreground text-center mt-2 mb-6">
            Vous n'avez pas encore créé de demande de création d'utilisateur
          </p>
          <Button onClick={() => setShowCreateDialog(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Créer une demande
          </Button>
        </div>
      ) : (
        <div className="border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[250px]">Nom</TableHead>
                <TableHead className="w-[250px]">Email</TableHead>
                <TableHead className="w-[120px]">Rôle</TableHead>
                <TableHead className="w-[150px]">Date demande</TableHead>
                <TableHead className="w-[120px]">Statut</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {requests.map((request) => {
                const fullName = `${request.firstName} ${request.lastName}`;
                return (
                  <TableRow key={request.id}>
                    <TableCell className="font-medium">{fullName}</TableCell>
                    <TableCell>{request.email}</TableCell>
                    <TableCell>{request.role}</TableCell>
                    <TableCell>{formatFrenchDate(request.requestedAt)}</TableCell>
                    <TableCell><UserStatusBadge status={request.status} /></TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedRequest(request);
                          setShowDetailDialog(true);
                        }}
                      >
                        Détails
                      </Button>
                      {request.status === "approved" && request.temporaryPassword && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="ml-2"
                          onClick={() => {
                            navigator.clipboard.writeText(request.temporaryPassword || "");
                            toast({
                              title: "Copié !",
                              description: "Mot de passe copié dans le presse-papier.",
                            });
                          }}
                        >
                          <Copy className="h-4 w-4 mr-2" />
                          Copier MDP
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Dialogue de détails */}
      <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Détails de la demande</DialogTitle>
            <DialogDescription>
              Informations sur la demande de création d'utilisateur
            </DialogDescription>
          </DialogHeader>
          {selectedRequest && <UserRequestDetails request={selectedRequest} />}
          <DialogFooter>
            <Button onClick={() => setShowDetailDialog(false)}>Fermer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialogue de création */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Nouvelle demande de création d'utilisateur</DialogTitle>
            <DialogDescription>
              Cette demande sera envoyée aux administrateurs pour approbation.
            </DialogDescription>
          </DialogHeader>
          <UserCreationRequestForm
            onRequestCreated={() => {
              setShowCreateDialog(false);
              loadRequests();
              toast({
                title: "Demande envoyée",
                description: "La demande de création d'utilisateur a été envoyée avec succès.",
              });
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
