import { Badge } from '@/components/ui/badge';
import { Circle } from 'lucide-react';

interface DynamicBadgeProps {
  type: 'status' | 'priority' | 'role' | 'online' | 'project' | 'report';
  value: string;
  onlineStatus?: 'online' | 'away' | 'offline';
  showOnlineStatus?: boolean;
}

export function DynamicBadge({ type, value, onlineStatus, showOnlineStatus = false }: DynamicBadgeProps) {
  if (type === 'online' || (showOnlineStatus && onlineStatus)) {
    const status = onlineStatus || value;
    switch (status) {
      case 'online':
        return (
          <Badge className="bg-green-100 text-green-800 flex items-center gap-1">
            <Circle className="h-2 w-2 fill-green-500 text-green-500" />
            En ligne
          </Badge>
        );
      case 'away':
        return (
          <Badge className="bg-yellow-100 text-yellow-800 flex items-center gap-1">
            <Circle className="h-2 w-2 fill-yellow-500 text-yellow-500" />
            Absent
          </Badge>
        );
      case 'offline':
        return (
          <Badge variant="secondary" className="flex items-center gap-1">
            <Circle className="h-2 w-2 fill-gray-400 text-gray-400" />
            Hors ligne
          </Badge>
        );
    }
  }

  if (type === 'status') {
    switch (value) {
      case 'active':
        return <Badge className="bg-green-100 text-green-800">Actif</Badge>;
      case 'inactive':
        return <Badge variant="secondary">Inactif</Badge>;
      case 'pending':
        return <Badge className="bg-yellow-100 text-yellow-800">En attente</Badge>;
      case 'approved':
        return <Badge className="bg-green-100 text-green-800">Approuvé</Badge>;
      case 'rejected':
        return <Badge className="bg-red-100 text-red-800">Rejeté</Badge>;
      case 'completed':
        return <Badge className="bg-green-100 text-green-800">Terminé</Badge>;
      case 'in-progress':
      case 'in_progress':
        return <Badge className="bg-primary/10 text-primary">En cours</Badge>;
      case 'cancelled':
        return <Badge className="bg-red-100 text-red-800">Annulé</Badge>;
      case 'draft':
        return <Badge variant="outline">Brouillon</Badge>;
      case 'pending_review':
        return <Badge className="bg-yellow-100 text-yellow-800">En attente de revue</Badge>;
      default:
        return <Badge variant="outline">Inconnu</Badge>;
    }
  }

  if (type === 'priority') {
    switch (value.toLowerCase()) {
      case 'low':
      case 'basse':
        return <Badge className="bg-primary/10 text-primary">Basse</Badge>;
      case 'medium':
      case 'moyenne':
        return <Badge className="bg-yellow-100 text-yellow-800">Moyenne</Badge>;
      case 'high':
      case 'haute':
        return <Badge className="bg-orange-100 text-orange-800">Haute</Badge>;
      case 'urgent':
      case 'urgente':
        return <Badge className="bg-red-100 text-red-800">Urgente</Badge>;
      case 'normal':
        return <Badge className="bg-gray-100 text-gray-800">Normale</Badge>;
      default:
        return <Badge variant="outline">Non définie</Badge>;
    }
  }

  if (type === 'role') {
    switch (value) {
      case 'Super Admin':
        return <Badge className="bg-red-100 text-red-800">Super Admin</Badge>;
      case 'Admin':
        return <Badge className="bg-purple-100 text-purple-800">Admin</Badge>;
      case 'Superviseur':
        return <Badge className="bg-primary/10 text-primary">Superviseur</Badge>;
      case 'Quality Control':
        return <Badge className="bg-yellow-100 text-yellow-800">Quality Control</Badge>;
      case 'Téléopérateur':
      case 'TA':
        return <Badge className="bg-green-100 text-green-800">Téléopérateur</Badge>;
      case 'Chef de projet':
        return <Badge className="bg-indigo-100 text-indigo-800">Chef de projet</Badge>;
      case 'MSU':
        return <Badge className="bg-pink-100 text-pink-800">MSU</Badge>;
      case 'Field':
        return <Badge className="bg-teal-100 text-teal-800">Field</Badge>;
      case 'DP/Scripting':
        return <Badge className="bg-cyan-100 text-cyan-800">DP/Scripting</Badge>;
      default:
        return <Badge variant="outline">{value}</Badge>;
    }
  }

  if (type === 'project') {
    switch (value) {
      case 'active':
        return <Badge className="bg-success text-success-foreground">En cours</Badge>;
      case 'completed':
        return <Badge className="bg-primary text-primary-foreground">Terminé</Badge>;
      case 'on-hold':
        return <Badge className="bg-warning text-warning-foreground">En pause</Badge>;
      case 'planning':
        return <Badge className="bg-muted text-muted-foreground">Planification</Badge>;
      default:
        return <Badge variant="outline">{value}</Badge>;
    }
  }

  if (type === 'report') {
    switch (value) {
      case 'completed':
        return <Badge className="bg-green-100 text-green-800">Terminé</Badge>;
      case 'draft':
        return <Badge variant="outline">Brouillon</Badge>;
      case 'pending_review':
        return <Badge className="bg-yellow-100 text-yellow-800">En attente de revue</Badge>;
      case 'published':
        return <Badge className="bg-primary/10 text-primary">Publié</Badge>;
      default:
        return <Badge variant="secondary">Inconnu</Badge>;
    }
  }

  return <Badge variant="outline">{value}</Badge>;
}

export default DynamicBadge;
