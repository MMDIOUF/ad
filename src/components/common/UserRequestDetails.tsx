import { Button } from "@/components/ui/button";
import { Copy } from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import UserStatusBadge from "./UserStatusBadge";
import { formatFrenchDate } from "@/utils/dateUtils";
import { getAdminNameById } from "@/utils/userUtils";
import { UserCreationRequest } from "@/services/api/mockUserRequestService";

interface UserRequestDetailsProps {
  request: UserCreationRequest;
}

export function UserRequestDetails({ request }: UserRequestDetailsProps) {
  // Copier le mot de passe temporaire
  const copyTemporaryPassword = (password: string) => {
    navigator.clipboard.writeText(password);
    toast({
      title: "Copié !",
      description: "Mot de passe copié dans le presse-papier."
    });
  };

  return (
    <div className="space-y-4 py-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-sm font-medium text-muted-foreground">Prénom</p>
          <p className="font-medium">{request.firstName}</p>
        </div>
        <div>
          <p className="text-sm font-medium text-muted-foreground">Nom</p>
          <p className="font-medium">{request.lastName}</p>
        </div>
      </div>
      
      <div>
        <p className="text-sm font-medium text-muted-foreground">Email</p>
        <p className="font-medium">{request.email}</p>
      </div>
      
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-sm font-medium text-muted-foreground">Rôle</p>
          <p className="font-medium">{request.role}</p>
        </div>
        <div>
          <p className="text-sm font-medium text-muted-foreground">Département</p>
          <p className="font-medium">{request.department || "Non spécifié"}</p>
        </div>
      </div>
      
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-sm font-medium text-muted-foreground">Statut</p>
          <div className="flex items-center space-x-2">
            <UserStatusBadge status={request.status} />
          </div>
        </div>
        <div>
          <p className="text-sm font-medium text-muted-foreground">Date demande</p>
          <p className="font-medium">{formatFrenchDate(request.requestedAt)}</p>
        </div>
      </div>
      
      {request.status === "approved" && (
        <>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Approuvé par</p>
              <p className="font-medium">{getAdminNameById(request.approvedBy)}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Date d'approbation</p>
              <p className="font-medium">{formatFrenchDate(request.approvedAt)}</p>
            </div>
          </div>
          {request.temporaryPassword && (
            <div className="bg-green-50 border border-green-200 rounded p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-800">Mot de passe temporaire</p>
                  <code className="bg-green-100 px-2 py-1 rounded text-green-900 font-mono">
                    {request.temporaryPassword}
                  </code>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-green-700"
                  onClick={() => copyTemporaryPassword(request.temporaryPassword || "")}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-xs text-green-700 mt-2">
                L'utilisateur devra changer ce mot de passe lors de sa première connexion.
              </p>
            </div>
          )}
        </>
      )}
      
      {request.status === "rejected" && (
        <>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Rejeté par</p>
              <p className="font-medium">{getAdminNameById(request.rejectedBy)}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Date de rejet</p>
              <p className="font-medium">{formatFrenchDate(request.rejectedAt)}</p>
            </div>
          </div>
          <div className="bg-red-50 border border-red-200 rounded p-4">
            <p className="text-sm font-medium text-red-800">Motif du rejet</p>
            <p className="text-red-700 mt-1">{request.rejectionReason}</p>
          </div>
        </>
      )}
    </div>
  );
}

export default UserRequestDetails;
