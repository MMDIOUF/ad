import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { User, Calendar, MessageSquare, FileText, Clock, CheckCircle, Bell, Inbox, FileQuestion, ClipboardList } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { cn, formatDateTime } from "@/lib/utils";
import EmptyStateCard from "@/components/user/EmptyStateCard";
import { useNavigate } from "react-router-dom";
import logService from "@/services/api/logService";
import taskService, { Task } from "@/services/api/taskService";

const UserProfile = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");
  const [userActivity, setUserActivity] = useState({
    tasks: [] as Task[],
    messages: [] as any[],
    documents: [] as any[],
    lastLogin: "",
    loading: true
  });
  const [lastLoginLocal, setLastLoginLocal] = useState("");
  const [lastLogoutLocal, setLastLogoutLocal] = useState("");

  // Fonction pour générer les initiales d'un nom
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(part => part.charAt(0))
      .join('')
      .toUpperCase();
  };
  
  // Charger les données réelles de l'utilisateur
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (!user?.id) return setUserActivity(prev => ({ ...prev, loading: false }));
      try {
        const res = await taskService.getMyTasks({ limit: 100 });
        const key = `admin_messages_${user.id}`;
        const saved = localStorage.getItem(key);
        const parsed = saved ? JSON.parse(saved) : null;
        const msgs = parsed && Array.isArray(parsed.messages)
          ? parsed.messages.filter((m: any) => !m.isDeleted && (!m.visibleTo || m.visibleTo.includes(user.id)))
          : [];
        if (!mounted) return;
        setUserActivity(prev => ({
          ...prev,
          tasks: res.tasks,
          messages: msgs,
          documents: [],
          loading: false
        }));
      } catch {
        if (mounted) setUserActivity(prev => ({ ...prev, tasks: [], messages: [], documents: [], loading: false }));
      }
    };
    load();
    return () => { mounted = false; };
  }, [user?.id]);

  // Récupérer les derniers logs (DB)
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (!user) return;
      try {
        const logs = await logService.list();
        if (!mounted) return;
        const myLogs = logs.filter(l => l.userId === user.id);
        const lastLogin = myLogs.find(l => l.action === 'login');
        const lastLogout = myLogs.find(l => l.action === 'logout');
        setLastLoginLocal(lastLogin ? formatDateTime(lastLogin.timestamp) : "");
        setLastLogoutLocal(lastLogout ? formatDateTime(lastLogout.timestamp) : "");
      } catch (e) {
        // noop
      }
    };
    load();
    return () => { mounted = false; };
  }, [user]);

  if (!user) {
    return (
      <div className="flex items-center justify-center h-[70vh]">
        <p>Veuillez vous connecter pour accéder à votre profil.</p>
      </div>
    );
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-green-100 text-green-800">Terminé</Badge>;
      case 'in-progress':
      case 'in_progress':
        return <Badge className="bg-blue-100 text-blue-800">En cours</Badge>;
      case 'pending':
        return <Badge variant="outline">À faire</Badge>;
      default:
        return <Badge variant="secondary">Inconnu</Badge>;
    }
  };

  const currentDate = new Date();
  const formattedDate = format(currentDate, "EEEE d MMMM yyyy", { locale: fr });
  const unreadCount = userActivity.messages.filter((m: any) => !m.read).length;

  return (
    <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8 py-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold">Bienvenue {user?.fullName}</h1>
          <p className="text-muted-foreground">{formattedDate}</p>
        </div>
        <div className="mt-4 md:mt-0 flex space-x-2">
          <Button className="relative bg-blue-600 hover:bg-blue-700" size="sm" onClick={() => navigate('/messages')} aria-label="Ouvrir les messages">
            <MessageSquare className="h-4 w-4 mr-2" />
            Messages
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 h-5 min-w-5 px-1 rounded-full bg-red-500 text-white text-xs flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        {/* Carte de profil */}
        <Card className="md:col-span-1">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <Avatar className="h-24 w-24">
                <AvatarImage src={`https://ui-avatars.com/api/?name=${user.fullName}&background=random`} />
                <AvatarFallback>{getInitials(user.fullName)}</AvatarFallback>
              </Avatar>
            </div>
            <CardTitle>{user.fullName}</CardTitle>
            <CardDescription>
              {user.role}
              <span className="block mt-2 text-sm">
                ID: {user.id}
              </span>
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <div className="flex flex-col space-y-1 text-sm text-muted-foreground">
              {user.email && <p>Email: {user.email}</p>}
              <p>Dernière connexion: {lastLoginLocal || "Inconnue"}</p>
              <p>Dernière déconnexion: {lastLogoutLocal || "Inconnue"}</p>
            </div>
          </CardContent>
        </Card>

        {/* Contenu principal */}
        <div className="md:col-span-3">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="overview">Vue générale</TabsTrigger>
              <TabsTrigger value="tasks">Mes tâches</TabsTrigger>
              <TabsTrigger value="documents">Mes documents</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-4 mt-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-medium">Tâches</CardTitle>
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {userActivity.loading ? "..." : userActivity.tasks.length}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {userActivity.loading ? "Chargement..." : (
                        <>
                          {userActivity.tasks.filter(t => t.status === "completed").length} terminées, 
                          {" "}{userActivity.tasks.filter(t => t.status === "in-progress").length} en cours
                        </>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-medium">Messages</CardTitle>
                      <MessageSquare className="h-4 w-4 text-blue-500" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {userActivity.loading ? "..." : userActivity.messages.length}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {userActivity.loading ? "Chargement..." : (
                        <>
                          {userActivity.messages.filter(m => !m.read).length} non lus
                        </>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-medium">Documents</CardTitle>
                      <FileText className="h-4 w-4 text-amber-500" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {userActivity.loading ? "..." : userActivity.documents.length}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {userActivity.loading ? "Chargement..." : "Dernière mise à jour: —"}
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Activité récente</CardTitle>
                </CardHeader>
                <CardContent>
                  {userActivity.loading ? (
                    <div className="text-center py-4">Chargement...</div>
                  ) : userActivity.tasks.length > 0 || userActivity.messages.length > 0 ? (
                    <div className="space-y-4">
                      {userActivity.tasks.slice(0, 2).map((task: any) => (
                        <div key={task.id} className="flex items-center justify-between border-b pb-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <CheckCircle className="h-4 w-4 text-blue-500" />
                              <p className="font-medium">{task.title}</p>
                              {getStatusBadge(task.status)}
                            </div>
                            <p className="text-xs text-muted-foreground">Échéance: {task.dueDate || '—'}</p>
                          </div>
                        </div>
                      ))}
                      
                      {userActivity.messages.slice(0, 1).map((message: any) => (
                        <div key={message.id} className="flex items-center justify-between border-b pb-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <MessageSquare className="h-4 w-4 text-green-500" />
                              <p className="font-medium">Message</p>
                              {!message.read && <Badge className="bg-blue-100 text-blue-800">Nouveau</Badge>}
                            </div>
                            <p className="text-sm text-muted-foreground">{message.content}</p>
                            <p className="text-xs text-muted-foreground">Date: {formatDateTime(message.timestamp)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyStateCard 
                      icon={<Inbox className="h-6 w-6" />}
                      title="Bienvenue dans votre tableau de bord"
                      description={"Votre activité récente apparaîtra ici une fois que vous commencerez à travailler sur des tâches ou recevrez des messages."}
                    />
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="tasks" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Mes tâches assignées</CardTitle>
                </CardHeader>
                <CardContent>
                  {userActivity.loading ? (
                    <div className="text-center py-4">Chargement...</div>
                  ) : userActivity.tasks.length > 0 ? (
                    <div className="space-y-4">
                      {userActivity.tasks.map((task: any) => (
                        <div key={task.id} className="flex items-center justify-between border-b pb-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-medium">{task.title}</p>
                              {getStatusBadge(task.status)}
                            </div>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                              <Calendar className="h-3.5 w-3.5" />
                              <span>Échéance: {task.dueDate || '—'}</span>
                            </div>
                          </div>
                          <Button variant="outline" size="sm" onClick={() => navigate('/tasks')} aria-label={`Voir détails de la tâche ${task.title}`}>Détails</Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyStateCard 
                      icon={<ClipboardList className="h-6 w-6" />}
                      title="Aucune tâche pour le moment"
                      description={"Vous n'avez pas encore de tâches assignées."}
                    />
                  )}
                </CardContent>
                <CardFooter>
                  <Button variant="outline" className="w-full" onClick={() => navigate('/tasks')} aria-label="Voir toutes mes tâches">Voir toutes mes tâches</Button>
                </CardFooter>
              </Card>
            </TabsContent>

            <TabsContent value="documents" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Mes documents</CardTitle>
                </CardHeader>
                <CardContent>
                  {userActivity.loading ? (
                    <div className="text-center py-4">Chargement...</div>
                  ) : userActivity.documents.length > 0 ? (
                    <div className="space-y-2">
                      {userActivity.documents.map(doc => (
                        <div key={doc.id} className="flex items-center justify-between p-2 rounded-md hover:bg-slate-50">
                          <div className="flex items-center">
                            <FileText className="h-5 w-5 mr-2 text-blue-500" />
                            <div>
                              <p className="font-medium">{doc.name}</p>
                              <p className="text-xs text-muted-foreground">{doc.size} • Mis à jour le {doc.updatedAt}</p>
                            </div>
                          </div>
                          <Button variant="ghost" size="sm" onClick={() => navigate('/documents')} aria-label={`Voir ${doc.name}`}>Voir</Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyStateCard 
                      icon={<FileQuestion className="h-6 w-6" />}
                      title="Aucun document disponible"
                      description={user?.lastLogin ? "Vous n'avez pas encore de documents." : "Bienvenue ! Vos documents apparaîtront ici dès que vous en recevrez."}
                    />
                  )}
                </CardContent>
                <CardFooter>
                  <Button variant="outline" className="w-full" onClick={() => navigate('/documents')} aria-label="Accéder à tous mes documents">Accéder à tous mes documents</Button>
                </CardFooter>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
};

export default UserProfile;
