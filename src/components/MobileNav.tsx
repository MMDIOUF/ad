import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Home, 
  BarChart2, 
  MessageSquare, 
  Calendar, 
  ListChecks, 
  FileText, 
  Settings, 
  User,
  Bell,
  LogOut
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useMobileOptimization } from '@/hooks/use-mobile-optimization';

interface MobileNavProps {
  currentPath: string;
}

export function MobileNav({ currentPath }: MobileNavProps) {
  const [activeTab, setActiveTab] = useState(currentPath);
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { isMobile, isTablet } = useMobileOptimization();

  if (!isMobile && !isTablet) return null;

  const navItems = [
    { id: 'home', label: 'Accueil', icon: Home, path: '/' },
    { id: 'dashboard', label: 'Tableau', icon: BarChart2, path: '/dashboard' },
    { id: 'messages', label: 'Messages', icon: MessageSquare, path: '/messages' },
    { id: 'tasks', label: 'Tâches', icon: ListChecks, path: '/tasks' },
    { id: 'calendar', label: 'Calendrier', icon: Calendar, path: '/calendar' },
    { id: 'documents', label: 'Docs', icon: FileText, path: '/documents' },
  ];

  const handleNav = (path: string) => {
    setActiveTab(path);
    navigate(path);
  };

  return (
    <>
      {/* Header mobile */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-gray-200 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-sm">MJ</span>
            </div>
            <div>
              <h1 className="text-base font-semibold text-gray-900">Pointage MJ</h1>
              <p className="text-xs text-gray-500">Bonjour {user?.fullName?.split(' ')[0]}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button className="relative p-2 rounded-full hover:bg-gray-100">
              <Bell className="w-5 h-5 text-gray-600" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
            </button>
            <button className="p-2 rounded-full hover:bg-gray-100">
              <User className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>
      </header>

      {/* Navigation principale mobile */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200">
        <div className="grid grid-cols-6 gap-1 px-2 py-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.path;
            
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.path)}
                className={`
                  flex flex-col items-center gap-1 py-2 px-1 rounded-lg transition-all
                  ${isActive 
                    ? 'bg-primary/10 text-primary' 
                    : 'text-gray-500 hover:bg-gray-50'
                  }
                `}
              >
                <Icon className="w-5 h-5" />
                <span className="text-xs font-medium">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Contenu avec padding pour header et nav */}
      <div className="pt-16 pb-20">
        {/* Le contenu sera injecté ici */}
      </div>
    </>
  );
}
