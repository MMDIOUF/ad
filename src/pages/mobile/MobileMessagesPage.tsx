import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { 
  ChevronLeft,
  Search,
  Send,
  Paperclip,
  MoreVertical,
  Check,
  CheckCheck,
  Archive,
  Trash2,
  Star
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

interface Message {
  id: string;
  content: string;
  timestamp: string;
  isFromMe: boolean;
  read: boolean;
  senderName?: string;
}

const MobileMessagesPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { shouldUseMobileLayout } = useResponsiveLayout();
  const [conversations, setConversations] = useState<any[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<any>(null);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!shouldUseMobileLayout) return;
    
    const loadMessages = async () => {
      try {
        if (user?.id) {
          const key = `admin_messages_${user.id}`;
          const saved = localStorage.getItem(key);
          const parsed = saved ? JSON.parse(saved) : null;
          const msgs = parsed?.messages || [];
          
          // Grouper par conversation
          const convMap = new Map();
          msgs.forEach((m: any) => {
            const otherId = m.isFromMe ? m.receiverId : m.senderId;
            if (!convMap.has(otherId)) {
              convMap.set(otherId, {
                id: otherId,
                name: m.senderName || m.receiverName || 'Inconnu',
                lastMessage: m.content,
                timestamp: m.timestamp,
                unread: !m.read && !m.isFromMe,
                avatar: m.senderName?.[0] || '?'
              });
            }
          });
          
          setConversations(Array.from(convMap.values()));
        }
      } catch { setConversations([]); }
      setLoading(false);
    };
    loadMessages();
  }, [user?.id, shouldUseMobileLayout]);

  if (!shouldUseMobileLayout) return null;

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    
    if (hours < 1) return 'À l\'instant';
    if (hours < 24) return `${hours}h`;
    if (hours < 48) return 'Hier';
    return date.toLocaleDateString('fr');
  };

  // Vue détail conversation
  if (selectedConversation) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        {/* Header */}
        <header className="bg-white shadow-sm sticky top-0 z-40">
          <div className="flex items-center gap-3 px-4 py-3">
            <button onClick={() => setSelectedConversation(null)} className="p-1 -ml-2 hover:bg-gray-100 rounded-full">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <Avatar className="h-8 w-8">
              <AvatarFallback className="bg-primary/10 text-primary text-sm">
                {selectedConversation.avatar}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <h1 className="text-base font-semibold">{selectedConversation.name}</h1>
              <p className="text-xs text-green-600">En ligne</p>
            </div>
            <button className="p-2 hover:bg-gray-100 rounded-full">
              <MoreVertical className="w-5 h-5 text-gray-500" />
            </button>
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <div className="text-center text-xs text-gray-400 py-2">
            Aujourd'hui
          </div>
          <div className="flex justify-end">
            <div className="bg-primary text-primary-foreground rounded-2xl rounded-br-md px-4 py-2 max-w-[80%]">
              <p className="text-sm">Bonjour ! Comment puis-je vous aider ?</p>
              <p className="text-[10px] text-primary-foreground/80 text-right mt-1">10:30</p>
            </div>
          </div>
          <div className="flex justify-start">
            <div className="bg-white border rounded-2xl rounded-bl-md px-4 py-2 max-w-[80%]">
              <p className="text-sm text-gray-800">J'ai une question sur les tâches</p>
              <p className="text-[10px] text-gray-400 text-right mt-1">10:32</p>
            </div>
          </div>
        </div>

        {/* Input */}
        <div className="bg-white border-t p-3 pb-6">
          <div className="flex items-center gap-2">
            <button className="p-2 hover:bg-gray-100 rounded-full">
              <Paperclip className="w-5 h-5 text-gray-500" />
            </button>
            <Input
              placeholder="Message..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              className="flex-1 h-10"
            />
            <button className="p-2.5 bg-primary rounded-full text-primary-foreground">
              <Send className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Vue liste conversations
  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="flex items-center gap-3 px-4 py-4">
          <button onClick={() => navigate('/')} className="p-2 -ml-2 hover:bg-gray-100 rounded-full">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-bold">Messages</h1>
          <span className="ml-auto text-sm text-gray-500">{conversations.length}</span>
        </div>
        
        {/* Search */}
        <div className="px-4 pb-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Rechercher..."
              className="pl-9 bg-gray-100 border-0 h-10"
            />
          </div>
        </div>
      </header>

      {/* Conversations */}
      <div className="px-4 py-2">
        {loading ? (
          <div className="text-center py-8 text-gray-500">Chargement...</div>
        ) : conversations.length === 0 ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-gray-500">Aucune conversation</p>
          </div>
        ) : (
          <div className="space-y-1">
            {conversations.map((conv) => (
              <button
                key={conv.id}
                onClick={() => setSelectedConversation(conv)}
                className="w-full flex items-center gap-3 p-3 bg-white rounded-xl hover:bg-gray-50 active:bg-gray-100 transition-colors"
              >
                <Avatar className="h-12 w-12">
                  <AvatarFallback className="bg-primary/15 text-primary">
                    {conv.avatar}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0 text-left">
                  <div className="flex items-center justify-between">
                    <h3 className={`font-medium ${conv.unread ? 'text-gray-900' : 'text-gray-700'}`}>
                      {conv.name}
                    </h3>
                    <span className="text-xs text-gray-400">{formatTime(conv.timestamp)}</span>
                  </div>
                  <p className={`text-sm truncate ${conv.unread ? 'text-gray-900 font-medium' : 'text-gray-500'}`}>
                    {conv.lastMessage}
                  </p>
                </div>
                {conv.unread && (
                  <div className="w-2.5 h-2.5 bg-primary rounded-full" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg z-50">
        <div className="grid grid-cols-5 gap-1 px-2 py-2">
          {[
            { id: 'home', label: 'Accueil', icon: ChevronLeft, path: '/' },
            { id: 'tasks', label: 'Tâches', icon: Check, path: '/tasks' },
            { id: 'messages', label: 'Messages', icon: Send, path: '/messages' },
            { id: 'docs', label: 'Docs', icon: Archive, path: '/documents' },
            { id: 'more', label: 'Plus', icon: MoreVertical, path: '/settings' },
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
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

export default MobileMessagesPage;
