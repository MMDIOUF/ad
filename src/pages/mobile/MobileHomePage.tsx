import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { 
  Home, 
  BarChart2, 
  MessageSquare, 
  Calendar, 
  ListChecks, 
  FileText,
  Settings,
  Bell,
  User,
  LogOut,
  ChevronRight,
  Clock,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  Users,
  Folder,
  Activity
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import taskService, { Task } from '@/services/api/taskService';

const MobileHomePage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { shouldUseMobileLayout } = useResponsiveLayout();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!shouldUseMobileLayout) return;
    
    const loadData = async () => {
      try {
        const res = await taskService.getMyTasks({ limit: 10 });
        setTasks(res.tasks || []);
      } catch { setTasks([]); }
      
      try {
        if (user?.id) {
          const key = `admin_messages_${user.id}`;
          const saved = localStorage.getItem(key);
          const parsed = saved ? JSON.parse(saved) : null;
          const msgs = parsed?.messages || [];
          setMessages(msgs.filter((m: any) => !m.isDeleted));
        }
      } catch { setMessages([]); }
      setLoading(false);
    };
    
    loadData();
  }, [user?.id, shouldUseMobileLayout]);

  if (!shouldUseMobileLayout) return null;

  const unreadMessages = messages.filter((m: any) => !m.read).length;
  const completedTasks = tasks.filter(t => t.status === 'completed').length;
  const pendingTasks = tasks.filter(t => t.status === 'pending').length;

  const menuItems = [
    { id: 'dashboard', label: 'Tableau de bord', icon: BarChart2, path: '/', color: 'bg-primary' },
    { id: 'tasks', label: 'Mes tâches', icon: ListChecks, path: '/tasks', count: tasks.length, color: 'bg-green-500' },
    { id: 'messages', label: 'Messages', icon: MessageSquare, path: '/messages', count: unreadMessages, color: 'bg-purple-500' },
    { id: 'calendar', label: 'Calendrier', icon: Calendar, path: '/calendar', color: 'bg-orange-500' },
    { id: 'documents', label: 'Documents', icon: FileText, path: '/documents', color: 'bg-yellow-500' },
    { id: 'projects', label: 'Projets', icon: Folder, path: '/projects', color: 'bg-indigo-500' },
    { id: 'settings', label: 'Paramètres', icon: Settings, path: '/settings', color: 'bg-gray-500' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-primary to-emerald-900 rounded-xl flex items-center justify-center shadow-lg">
                <span className="text-primary-foreground font-bold text-lg">MJ</span>
              </div>
              <div>
                <h1 className="text-lg font-bold text-gray-900">Pointage MJ</h1>
                <p className="text-xs text-gray-500">{user?.fullName}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => navigate('/notifications')}
                className="relative p-2.5 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors"
              >
                <Bell className="w-5 h-5 text-gray-700" />
                {unreadMessages > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 h-4 w-4 bg-red-500 rounded-full text-white text-xs flex items-center justify-center">
                    {unreadMessages}
                  </span>
                )}
              </button>
              <button 
                onClick={() => navigate('/profile')}
                className="p-2.5 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors"
              >
                <User className="w-5 h-5 text-gray-700" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Welcome Banner */}
      <div className="px-4 py-5">
        <div className="rounded-2xl bg-gradient-to-r from-primary to-emerald-900 p-5 text-primary-foreground shadow-lg">
          <h2 className="text-xl font-bold mb-1">Bienvenue !</h2>
          <p className="text-primary-foreground/85 text-sm">Voici votre résumé du jour</p>
          
          {/* Quick Stats */}
          <div className="grid grid-cols-3 gap-3 mt-4">
            <div className="bg-white/20 rounded-xl p-3 text-center backdrop-blur-sm">
              <div className="text-2xl font-bold">{tasks.length}</div>
              <div className="text-xs text-primary-foreground/85">Tâches</div>
            </div>
            <div className="bg-white/20 rounded-xl p-3 text-center backdrop-blur-sm">
              <div className="text-2xl font-bold">{unreadMessages}</div>
              <div className="text-xs text-primary-foreground/85">Messages</div>
            </div>
            <div className="bg-white/20 rounded-xl p-3 text-center backdrop-blur-sm">
              <div className="text-2xl font-bold">{completedTasks}</div>
              <div className="text-xs text-primary-foreground/85">Terminées</div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="px-4 mb-4">
        <h3 className="text-sm font-semibold text-gray-600 mb-3">Actions rapides</h3>
        <div className="grid grid-cols-4 gap-2">
          <button onClick={() => navigate('/tasks')} className="flex flex-col items-center gap-1.5 p-3 bg-white rounded-xl shadow-sm">
            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
              <ListChecks className="w-5 h-5 text-green-600" />
            </div>
            <span className="text-xs font-medium text-gray-700">Tâches</span>
          </button>
          <button onClick={() => navigate('/messages')} className="flex flex-col items-center gap-1.5 p-3 bg-white rounded-xl shadow-sm">
            <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
              <MessageSquare className="w-5 h-5 text-purple-600" />
            </div>
            <span className="text-xs font-medium text-gray-700">Messages</span>
          </button>
          <button onClick={() => navigate('/calendar')} className="flex flex-col items-center gap-1.5 p-3 bg-white rounded-xl shadow-sm">
            <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
              <Calendar className="w-5 h-5 text-orange-600" />
            </div>
            <span className="text-xs font-medium text-gray-700">Calendrier</span>
          </button>
          <button onClick={() => navigate('/documents')} className="flex flex-col items-center gap-1.5 p-3 bg-white rounded-xl shadow-sm">
            <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
              <FileText className="w-5 h-5 text-yellow-600" />
            </div>
            <span className="text-xs font-medium text-gray-700">Docs</span>
          </button>
        </div>
      </div>

      {/* Menu Grid */}
      <div className="px-4 mb-4">
        <h3 className="text-sm font-semibold text-gray-600 mb-3">Navigation</h3>
        <div className="grid grid-cols-2 gap-3">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => navigate(item.path)}
                className="flex items-center gap-3 p-4 bg-white rounded-xl shadow-sm hover:shadow-md transition-all active:scale-95"
              >
                <div className={`w-10 h-10 ${item.color} rounded-lg flex items-center justify-center`}>
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1 text-left">
                  <span className="text-sm font-medium text-gray-900">{item.label}</span>
                  {item.count !== undefined && item.count > 0 && (
                    <span className="ml-2 text-xs bg-red-100 text-red-600 px-1.5 py-0.5 rounded-full">
                      {item.count}
                    </span>
                  )}
                </div>
                <ChevronRight className="w-4 h-4 text-gray-400" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Recent Tasks */}
      <div className="px-4 mb-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-gray-600">Tâches récentes</h3>
          <button onClick={() => navigate('/tasks')} className="text-xs font-medium text-primary">
            Voir tout
          </button>
        </div>
        <div className="space-y-2">
          {loading ? (
            <div className="text-center py-4 text-gray-500">Chargement...</div>
          ) : tasks.length === 0 ? (
            <div className="text-center py-4 text-gray-500">Aucune tâche</div>
          ) : (
            tasks.slice(0, 3).map((task) => (
              <div 
                key={task.id}
                className="flex items-center gap-3 p-3 bg-white rounded-xl shadow-sm"
              >
                <div className={`w-2 h-2 rounded-full ${
                  task.status === 'completed' ? 'bg-green-500' :
                  task.status === 'in_progress' ? 'bg-primary' : 'bg-gray-400'
                }`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{task.title}</p>
                  <p className="text-xs text-gray-500">{task.dueDate || 'Sans échéance'}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
              </div>
            ))
          )}
        </div>
      </div>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg z-50">
        <div className="grid grid-cols-5 gap-1 px-2 py-2">
          {[
            { id: 'home', label: 'Accueil', icon: Home, path: '/' },
            { id: 'tasks', label: 'Tâches', icon: ListChecks, path: '/tasks' },
            { id: 'messages', label: 'Messages', icon: MessageSquare, path: '/messages', badge: unreadMessages },
            { id: 'docs', label: 'Docs', icon: FileText, path: '/documents' },
            { id: 'more', label: 'Plus', icon: Settings, path: '/settings' },
          ].map((item) => {
            const Icon = item.icon;
            const isActive = window.location.pathname === item.path;
            return (
              <button
                key={item.id}
                onClick={() => navigate(item.path)}
                className={`flex flex-col items-center gap-1 py-2 px-1 rounded-lg transition-all ${
                  isActive ? 'bg-primary/10 text-primary' : 'text-gray-500'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="absolute -top-1 -right-1.5 h-3.5 w-3.5 bg-red-500 rounded-full text-white text-[10px] flex items-center justify-center">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-medium">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

export default MobileHomePage;
