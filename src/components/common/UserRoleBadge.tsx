import { Badge } from "@/components/ui/badge";

interface UserRoleBadgeProps {
  role: string;
}

export function UserRoleBadge({ role }: UserRoleBadgeProps) {
  switch (role) {
    case "Super Admin":
      return <Badge className="bg-red-100 text-red-800">Super Admin</Badge>;
    case "Admin":
      return <Badge className="bg-purple-100 text-purple-800">Admin</Badge>;
    case "Superviseur":
      return <Badge className="bg-primary/10 text-primary">Superviseur</Badge>;
    case "Quality Control":
      return <Badge className="bg-yellow-100 text-yellow-800">Quality Control</Badge>;
    case "Téléopérateur":
      return <Badge className="bg-green-100 text-green-800">Téléopérateur</Badge>;
    default:
      return <Badge>{role}</Badge>;
  }
}

export default UserRoleBadge;
