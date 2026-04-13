import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { 
  CheckCircle, 
  Clock, 
  FileText, 
  MessageSquare, 
  Bell, 
  Calendar, 
  BarChart2 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { formatDateTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { useEffect, useMemo, useState } from "react";
import taskService, { Task } from "@/services/api/taskService";
import ProjectKPIs from "@/components/projects/ProjectKPIs";
import { MobileDashboard } from "@/components/MobileDashboard";
import { MobileKPI, MobileStatsGrid } from "@/components/MobileKPI";
import { MobileCard } from "@/components/MobileCard";
import { MobileGrid } from "@/components/MobileGrid";
import { ResponsiveLayout } from "@/components/ResponsiveLayout";

const UserDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const documents: any[] = [];

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const res = await taskService.getMyTasks({ limit: 50 });
        if (mounted) setTasks(res.tasks);
      } catch {
        if (mounted) setTasks([]);
      }
      try {
        if (!user?.id) { setMessages([]); return; }
        const key = `admin_messages_${user.id}`;
        const saved = localStorage.getItem(key);
        const parsed = saved ? JSON.parse(saved) : null;
        const msgs = parsed && Array.isArray(parsed.messages)
          ? parsed.messages.filter((m: any) => !m.isDeleted && (!m.visibleTo || m.visibleTo.includes(user.id)))
          : [];
        if (mounted) setMessages(msgs);
      } catch { if (mounted) setMessages([]); }
    };
    load();
    return () => { mounted = false; };
  }, [user?.id]);

  // Fonctions utilitaires
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Terminé</Badge>;
      case 'in-progress':
      case 'in_progress':
        return <Badge className="bg-primary/10 text-primary hover:bg-primary/15">En cours</Badge>;
      case 'pending':
        return <Badge variant="outline">À faire</Badge>;
      default:
        return <Badge variant="outline">Inconnu</Badge>;
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'Haute':
        return <Badge variant="destructive">Haute</Badge>;
      case 'Moyenne':
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">Moyenne</Badge>;
      case 'Basse':
        return <Badge variant="secondary">Basse</Badge>;
      default:
        return <Badge variant="outline">Non définie</Badge>;
    }
  };

  // Statistiques
  const completedTasks = useMemo(() => tasks.filter(task => task.status === 'completed').length, [tasks]);
  const inProgressTasks = useMemo(() => tasks.filter(task => task.status === 'in_progress').length, [tasks]);
  const pendingTasks = useMemo(() => tasks.filter(task => task.status === 'pending').length, [tasks]);
  const unreadMessages = useMemo(() => messages.filter((m: any) => !m.read).length, [messages]);

  return (
    <ResponsiveLayout 
      title={`Bienvenue, ${user?.fullName || 'Utilisateur'}`}
      subtitle="Mon espace personnel"
    >
      {/* Cartes de statistiques mobile */}
      <MobileStatsGrid>
        <MobileKPI 
          title="Mes tâches"
          value={tasks.length}
          icon={<BarChart2 />}
          color="blue"
        />
        <MobileKPI 
          title="Messages non lus"
          value={unreadMessages}
          icon={<MessageSquare />}
          color="red"
        />
        <MobileKPI 
          title="Documents"
          value={documents.length}
          icon={<FileText />}
          color="green"
        />
      </MobileStatsGrid>

      {/* Actions rapides mobile */}
      <MobileCard title="Actions rapides">
        <MobileGrid cols={2} gap="small">
          <Button 
            size="lg" 
            className="w-full h-16 text-base"
            onClick={() => navigate('/tasks')}
          >
            <Clock className="w-5 h-5 mr-2" />
            Voir mes tâches
          </Button>
          <Button 
            size="lg" 
            variant="outline"
            className="w-full h-16 text-base"
            onClick={() => navigate('/messages')}
          >
            <MessageSquare className="w-5 h-5 mr-2" />
            Messages
          </Button>
        </MobileGrid>
      </MobileCard>

      {/* Version desktop (masquée sur mobile) */}
      <div className="hidden md:block">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Bienvenue, {user?.fullName || 'Utilisateur'}</h1>
            <p className="text-muted-foreground">Mon espace personnel</p>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Button variant="outline" size="sm" className="relative w-full sm:w-auto" onClick={() => navigate('/notifications')} title="Notifications">
              <Bell className="h-4 w-4 mr-2" />
              Notifications
              {unreadMessages > 0 && (
                <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center">
                  {unreadMessages}
                </span>
              )}
            </Button>
            <Button variant="outline" size="sm" className="w-full sm:w-auto">
              <Calendar className="h-4 w-4 mr-2" />
              Calendrier
            </Button>
          </div>
        </div>

        {/* Cartes de statistiques desktop */}
        <div className="grid grid-cols-1 xs:grid-cols-2 xl:grid-cols-3 gap-3 md:gap-4 xl:gap-6">
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">Mes tâches</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{tasks.length}</div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <span>Terminé: {completedTasks}</span>
                <span>En cours: {inProgressTasks}</span>
                <span>À faire: {pendingTasks}</span>
              </div>
            </CardContent>
          </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium">Messages</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{messages.length}</div>
            <p className="text-sm text-muted-foreground">
              {unreadMessages} non lu{unreadMessages > 1 ? 's' : ''}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium">Documents récents</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{documents.length}</div>
            <p className="text-sm text-muted-foreground">Aucun document récent</p>
          </CardContent>
        </Card>
      </div>
      </div>

      {/* KPIs Projets (compact) */}
      <ProjectKPIs variant="compact" />

      {/* Tâches et messages */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Mes tâches</CardTitle>
          </CardHeader>
          <CardContent>
            {tasks.length === 0 ? (
              <div className="text-sm text-muted-foreground">Aucune tâche</div>
            ) : (
              <div className="space-y-4">
                {tasks.map((task) => (
                  <div key={task.id} className="border rounded-lg p-4 hover:bg-muted/50 transition-colors">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <h3 className="font-medium">{task.title}</h3>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {getStatusBadge(task.status)}
                      </div>
                    </div>
                    <div className="mt-2 flex items-center text-xs text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5 mr-1" />
                      <span>Échéance: {task.dueDate || '—'}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <Button variant="ghost" className="w-full mt-4">
              Voir toutes mes tâches
            </Button>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Messages récents</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {messages.map((message: any) => (
                  <div 
                    key={message.id} 
                    className={`p-3 rounded-lg ${!message.read ? 'bg-primary/5' : ''} hover:bg-slate-50`}
                  >
                    <div className="flex items-start">
                      <div className={`h-2 w-2 rounded-full mt-2 mr-3 ${!message.read ? 'bg-primary' : 'bg-transparent'}`}></div>
                      <div className="flex-1">
                        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                          <p className="text-sm font-medium">Message</p>
                          <p className="text-xs text-muted-foreground">{formatDateTime(message.timestamp)}</p>
                        </div>
                        <p className="text-sm mt-1">{message.content}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <Button variant="ghost" className="w-full mt-4">
                Voir tous les messages
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Documents récents</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm text-muted-foreground">Aucun document récent</div>
              <Button variant="ghost" className="w-full mt-4">
                Voir tous les documents
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </ResponsiveLayout>
  );
};

export default UserDashboard;
