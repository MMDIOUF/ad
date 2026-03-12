import { Badge } from "@/components/ui/badge";

interface UserStatusBadgeProps {
  status: string;
}

export function UserStatusBadge({ status }: UserStatusBadgeProps) {
  switch (status) {
    case "active":
      return <Badge className="bg-green-100 text-green-800">Actif</Badge>;
    case "inactive":
      return <Badge variant="secondary">Inactif</Badge>;
    case "pending":
      return <Badge className="bg-yellow-100 text-yellow-800">En attente</Badge>;
    case "approved":
      return <Badge className="bg-green-100 text-green-800">Approuvé</Badge>;
    case "rejected":
      return <Badge className="bg-red-100 text-red-800">Rejeté</Badge>;
    default:
      return <Badge variant="outline">Inconnu</Badge>;
  }
}

export default UserStatusBadge;
