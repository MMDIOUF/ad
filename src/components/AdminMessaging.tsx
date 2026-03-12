import { useState, useEffect, useMemo, useRef } from "react";
import { format, formatDistanceToNow, isToday, isYesterday, isSameDay, differenceInMinutes } from "date-fns";
import { fr } from "date-fns/locale";
import { Search, PlusCircle, Send, Trash2, Edit, X, MessageSquare, Share2, Check, MoreHorizontal, Paperclip, Mic, Circle, User as UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import mockUserService from "@/services/api/mockUserService";
import {
  initDb,
  listConversationsForUser,
  listMessagesForConversation,
  addMessage as dbAddMessage,
  updateMessageContent as dbUpdateMessageContent,
  deleteMessageById as dbDeleteMessageById,
  deleteConversation as dbDeleteConversation,
  addReadReceipt,
  DbMessage,
  patchMessage,
} from "@/services/db/localDb";

// Types
type UserStatus = 'online' | 'offline' | 'away';

interface User {
  id: string;
  name: string;
  email: string;
  status: UserStatus;
  role: 'admin' | 'supervisor' | 'member';
  roleRaw?: string;
  avatar?: string;
}

type UiMessage = DbMessage & { timestampDate: Date };

interface Conversation {
  id: string; // key: "group:<id>" | "user:<id>"
  receiverType: 'user' | 'role' | 'multiple';
  receiverId: string | string[];
  name: string;
  participants: User[]; // for user convs, contains the other user; for group convs, a single pseudo user with group name
  lastMessage?: DbMessage;
  unreadCount: number;
  isGroup?: boolean; // now means composite (role or multiple)
}

const roleToLocal = (role?: string): User['role'] => {
  if (role === 'Super Admin' || role === 'Admin') return 'admin';
  if (role === 'Superviseur' || role === 'Quality Control') return 'supervisor';
  return 'member';
};

// Clé pour le stockage local - unique par admin
const getStorageKey = (userId: string) => `admin_messages_${userId}`;

export function AdminMessaging() {
  // États de l'interface
  const [search, setSearch] = useState("");
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [isNewChatOpen, setIsNewChatOpen] = useState(false);
  const [taSearch, setTaSearch] = useState("");
  
  // États des données
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  // Broadcast compose (admin)
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [composeTitle, setComposeTitle] = useState("");
  const [composeBody, setComposeBody] = useState("");
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [selectedRolesRaw, setSelectedRolesRaw] = useState<string[]>([]);
  const [selectAllUsers, setSelectAllUsers] = useState(false);
  const uniqueRoles = useMemo(() => {
    const set = new Set<string>();
    users.forEach(u => { if (u.roleRaw) set.add(u.roleRaw); });
    return Array.from(set);
  }, [users]);
  // Mode d'envoi: individuel | groupe | role | all
  const [sendMode, setSendMode] = useState<'individual' | 'multiple' | 'role' | 'all'>('individual');
  
  // Importer le contexte d'authentification
  const { user: authUser } = useAuth();
  
  // Utilisateur actuel basé sur le contexte d'authentification
  // Normaliser le rôle: considérer 'Super Admin' et 'Admin' comme 'admin', 'Superviseur' comme 'supervisor', sinon 'member'
  const normalizedRole: 'admin' | 'supervisor' | 'member' =
    authUser?.role === 'Super Admin' || authUser?.role === 'Admin'
      ? 'admin'
      : authUser?.role === 'Superviseur'
      ? 'supervisor'
      : 'member';

  const currentUser: User = {
    id: authUser?.id || '1',
    name: authUser?.fullName || 'Utilisateur',
    email: authUser?.email || 'utilisateur@ipsos.com',
    status: 'online',
    role: normalizedRole,
  };

  // Context menu et édition inline
  const [contextMenu, setContextMenu] = useState<{visible: boolean; x: number; y: number; messageId: string | null}>({visible: false, x: 0, y: 0, messageId: null});
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState<string>("");

  // Charger les utilisateurs réels
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const all = await mockUserService.getUsers();
        if (!mounted) return;
        const mapped: User[] = (Array.isArray(all) ? all : []).map((u: any) => ({
          id: u.id,
          name: u.fullName || u.email || u.id,
          email: u.email || '',
          status: 'online',
          role: roleToLocal(u.role),
          roleRaw: u.role,
        }));
        setUsers(mapped);
        // Init DB
        initDb();
        refreshConversations(mapped);
      } catch {
        if (mounted) setUsers([]);
      }
    };
    load();
    return () => { mounted = false; };
  }, []);
  
  // Rafraîchir les conversations depuis la DB
  const refreshConversations = (usersSnap?: User[]) => {
    const list = listConversationsForUser(currentUser.id);
    const localUsers = usersSnap || users;
    const convs: Conversation[] = list.map(item => {
      let displayName = item.name;
      let participants: User[] = [];
      let isComposite = item.receiverType !== 'user';
      if (item.receiverType === 'user') {
        const uid = item.receiverId as string;
        const other = localUsers.find(u => u.id === uid);
        displayName = other?.name || uid;
        participants = [other || { id: uid, name: uid, email: '', status: 'online', role: 'member' }];
      } else if (item.receiverType === 'role') {
        const roleId = String(item.receiverId);
        if (!displayName) {
          if (roleId === 'role_ALL') displayName = 'Tous les rôles';
          else displayName = roleId.startsWith('role_') ? `Rôle: ${roleId.slice(5)}` : `Rôle: ${roleId}`;
        }
        participants = [{ id: roleId, name: displayName, email: '', status: 'online', role: 'member' }];
      } else if (item.receiverType === 'multiple') {
        const ids = Array.isArray(item.receiverId) ? item.receiverId : [];
        const names = ids.map(id => localUsers.find(u => u.id === id)?.name || id);
        // join first few names for label
        const preview = names.slice(0, 3).join(', ');
        displayName = names.length > 3 ? `${preview} +${names.length - 3}` : preview || 'Sélection';
        participants = [{ id: 'multi', name: displayName, email: '', status: 'online', role: 'member' }];
      }
      return {
        id: item.key,
        receiverType: item.receiverType,
        receiverId: item.receiverId,
        name: displayName || 'Conversation',
        participants,
        lastMessage: item.lastMessage,
        unreadCount: item.unreadCount,
        isGroup: isComposite,
      } as Conversation;
    });
    setConversations(convs);
    // Auto-sélection si rien
    if (!selectedConversation && convs.length > 0) {
      setSelectedConversation(convs[0].id);
      loadCurrentMessages(convs[0].id);
    }
  };

  // Charger les messages d'une conversation
  const loadCurrentMessages = (convKey: string | null) => {
    if (!convKey) { setMessages([]); return; }
    const list = listMessagesForConversation(currentUser.id, convKey);
    setMessages(list.map(m => ({ ...m, timestampDate: new Date(m.timestamp) })));
  };

  // Rafraîchir les conversations lorsque les utilisateurs sont prêts
  useEffect(() => {
    if (users.length > 0) {
      refreshConversations();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [users.length]);

  // Temps réel: écouter les changements de DB via storage + BroadcastChannel
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key && e.key !== 'app_local_db_v1') return;
      refreshConversations();
      if (selectedConversation) loadCurrentMessages(selectedConversation);
    };
    window.addEventListener('storage', onStorage);

    let bc: BroadcastChannel | null = null;
    try {
      if ((window as any).BroadcastChannel) {
        bc = new BroadcastChannel('app_local_db_channel');
        bc.onmessage = (msg) => {
          if (!msg?.data || msg.data.key !== 'app_local_db_v1') return;
          refreshConversations();
          if (selectedConversation) loadCurrentMessages(selectedConversation);
        };
      }
    } catch {}

    return () => {
      window.removeEventListener('storage', onStorage);
      try { bc && (bc.onmessage = null, bc.close()); } catch {}
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedConversation]);

  // Auto-sélectionner la conversation la plus récente pour éviter l’écran vide
  useEffect(() => {
    if (!selectedConversation && conversations.length > 0) {
      const sorted = [...conversations].sort((a, b) => {
        const at = a.lastMessage ? new Date(a.lastMessage.timestamp as any).getTime() : 0;
        const bt = b.lastMessage ? new Date(b.lastMessage.timestamp as any).getTime() : 0;
        return bt - at;
      });
      if (sorted[0]) setSelectedConversation(sorted[0].id);
    }
  }, [conversations, selectedConversation]);

  // Envoyer un nouveau message (dans la conversation ouverte)
  const sendMessage = () => {
    if (!newMessage.trim() || !selectedConversation) return;
    const conv = conversations.find(c => c.id === selectedConversation);
    if (!conv) return;
    // compute recipients for notifications
    let notifyRecipients: string[] = [];
    if (conv.receiverType === 'user') {
      notifyRecipients = [conv.receiverId as string];
    } else if (conv.receiverType === 'role') {
      const roleId = String(conv.receiverId);
      if (roleId === 'role_ALL') notifyRecipients = users.filter(u => u.id !== currentUser.id).map(u => u.id);
      else {
        const roleName = roleId.startsWith('role_') ? roleId.slice(5) : roleId;
        notifyRecipients = users.filter(u => u.roleRaw === roleName).map(u => u.id);
      }
    } else if (conv.receiverType === 'multiple') {
      const ids = Array.isArray(conv.receiverId) ? conv.receiverId : [];
      notifyRecipients = ids;
    }
    dbAddMessage({ senderId: currentUser.id, receiverType: conv.receiverType, receiverId: conv.receiverId, content: newMessage, notifyRecipients, notificationTitle: 'Nouveau message de l’Admin' });
    setNewMessage('');
    loadCurrentMessages(selectedConversation);
    refreshConversations();
  };

  // Envoyer un message ciblé (par utilisateurs/roles) selon le mode choisi
  const sendBroadcast = () => {
    if (currentUser.role !== 'admin') return;
    const title = composeTitle.trim();
    const body = composeBody.trim();
    if (!title && !body) return;

    const composedContent = `${title ? `【${title}】\n` : ''}${body}`;

    if (sendMode === 'individual') {
      if (selectedUserIds.length !== 1) return;
      const rid = selectedUserIds[0];
      dbAddMessage({ senderId: currentUser.id, receiverType: 'user', receiverId: rid, content: composedContent, notifyRecipients: [rid], notificationTitle: 'Nouveau message de l’Admin' });
      const key = `user:${rid}`;
      setSelectedConversation(key);
      loadCurrentMessages(key);
    } else if (sendMode === 'all') {
      // all roles → notify everyone except the sender
      const recips = users.filter(u => u.id !== currentUser.id).map(u => u.id);
      dbAddMessage({ senderId: currentUser.id, receiverType: 'role', receiverId: 'role_ALL', content: composedContent, notifyRecipients: recips, notificationTitle: 'Nouveau message de l’Admin' });
      const key = 'role:role_ALL';
      setSelectedConversation(key);
      loadCurrentMessages(key);
    } else if (sendMode === 'role') {
      if (selectedRolesRaw.length === 0) return;
      if (selectedRolesRaw.length === 1) {
        const roleRaw = selectedRolesRaw[0];
        const recips = users.filter(u => u.roleRaw === roleRaw).map(u => u.id);
        const roleId = `role_${roleRaw}`;
        dbAddMessage({ senderId: currentUser.id, receiverType: 'role', receiverId: roleId, content: composedContent, notifyRecipients: recips, notificationTitle: 'Nouveau message de l’Admin' });
        const key = `role:${roleId}`;
        setSelectedConversation(key);
        loadCurrentMessages(key);
      } else {
        // multiple roles -> union of users as a multiple selection
        const set = new Set<string>();
        selectedRolesRaw.forEach(r => users.filter(u => u.roleRaw === r).forEach(u => set.add(u.id)));
        const ids = Array.from(set);
        dbAddMessage({ senderId: currentUser.id, receiverType: 'multiple', receiverId: ids, content: composedContent, notifyRecipients: ids, notificationTitle: 'Nouveau message de l’Admin' });
        const key = `multi:${ids.slice().sort().join('_')}`;
        setSelectedConversation(key);
        loadCurrentMessages(key);
      }
    } else if (sendMode === 'multiple') {
      if (selectedUserIds.length === 0) return;
      const ids = selectedUserIds.slice();
      dbAddMessage({ senderId: currentUser.id, receiverType: 'multiple', receiverId: ids, content: composedContent, notifyRecipients: ids, notificationTitle: 'Nouveau message de l’Admin' });
      const key = `multi:${ids.slice().sort().join('_')}`;
      setSelectedConversation(key);
      loadCurrentMessages(key);
    }

    // reset & refresh
    setIsComposeOpen(false);
    setComposeTitle("");
    setComposeBody("");
    setSelectedUserIds([]);
    setSelectedRolesRaw([]);
    setSelectAllUsers(false);
    refreshConversations();
    if (selectedConversation) loadCurrentMessages(selectedConversation);
  };

  // Supprimer un message
  const deleteMessage = (messageId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce message ?')) return;
    // soft delete via patch
    patchMessage(messageId, { isDeleted: true, deletedBy: currentUser.id });
    if (selectedConversation) loadCurrentMessages(selectedConversation);
    refreshConversations();
  };
  
  // Envoyer un message au théâtre
  const sendToTheater = (messageId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir envoyer ce message au théâtre ?')) return;
    // patch message to mark sentToTheater
    patchMessage(messageId, { sentToTheater: true });
    if (selectedConversation) loadCurrentMessages(selectedConversation);
    refreshConversations();
  };

  // Mettre à jour un message
  const updateMessage = (messageId: string, newContent: string) => {
    dbUpdateMessageContent(messageId, newContent);
    if (selectedConversation) loadCurrentMessages(selectedConversation);
    refreshConversations();
  };

  // Suppression d'un message
  const hardDeleteMessageById = (messageId: string) => {
    dbDeleteMessageById(messageId);
    if (selectedConversation) loadCurrentMessages(selectedConversation);
    refreshConversations();
  };

  // Suppression forte d'une conversation (tous les messages)
  const hardDeleteConversation = () => {
    if (!selectedConversation) return;
    if (currentUser.role !== 'admin') return;
    if (!confirm('Supprimer définitivement cette conversation pour tous les participants ?')) return;

    const convObj = conversations.find(c => c.id === selectedConversation);
    if (!convObj) return;
    dbDeleteConversation(convObj.receiverType, convObj.receiverId, currentUser.id);
    setSelectedConversation(null);
    refreshConversations();
    setMessages([]);
  };

  // Sélectionner une conversation
  const selectConversation = (conversationKey: string) => {
    setSelectedConversation(conversationKey);
    loadCurrentMessages(conversationKey);
    // Optionnel: marquer comme lus via read receipts
    messages.forEach(m => addReadReceipt(m.id, currentUser.id));
    // Unread reset in local state
    setConversations(convs => convs.map(c => c.id === conversationKey ? { ...c, unreadCount: 0 } : c));
  };

  // Démarrer une nouvelle conversation
  const startNewConversation = (user: User) => {
    const convKey = `user:${user.id}`;
    setSelectedConversation(convKey);
    loadCurrentMessages(convKey);
    setIsNewChatOpen(false);
    setTaSearch('');
  };

  // Filtrer les conversations
  const filteredConversations = conversations.filter(conv => {
    if (!search) return true;
    const name = conv.name || conv.participants.map(p => p.name).join(' ');
    const lastMessage = conv.lastMessage?.content || '';
    return (
      name.toLowerCase().includes(search.toLowerCase()) ||
      lastMessage.toLowerCase().includes(search.toLowerCase())
    );
  });

  // Liste complète des utilisateurs (sauf moi) pour une nouvelle conversation
  const availableUsers = users.filter(user => 
    user.id !== currentUser.id &&
    user.name.toLowerCase().includes(taSearch.toLowerCase())
  );

  // Désactivé: auto-création de conversation (on ne garde que l'envoi ciblé)

  // Formater la date
  const formatDate = (date: Date) => {
    return formatDistanceToNow(date, { 
      addSuffix: true, 
      locale: fr 
    });
  };

  // Messages courants (déjà filtrés par conversation)
  const currentMessages = messages;

  // Récupérer la conversation/participants sélectionnés
  const currentConversationObj = conversations.find(c => c.id === selectedConversation);
  const currentParticipants = currentConversationObj ? currentConversationObj.participants : [];
  // Bubble color scheme by conversation type
  const convType = currentConversationObj?.receiverType;
  const incomingBubbleBase = convType === 'role'
    ? 'bg-violet-100 text-violet-900'
    : convType === 'multiple'
    ? 'bg-amber-100 text-amber-900'
    : 'bg-sky-100 text-slate-800';
  const outgoingBubbleBase = 'bg-primary text-primary-foreground';

  // iMessage-like: regrouper par jour puis par séquences de l'émetteur
  const daySections = useMemo(() => {
    if (!selectedConversation) return [] as { label: string; groups: { senderId: string; isCurrentUser: boolean; messages: UiMessage[] }[] }[];
    const sorted = [...currentMessages].sort((a, b) => a.timestampDate.getTime() - b.timestampDate.getTime());
    const sections: { label: string; groups: { senderId: string; isCurrentUser: boolean; messages: UiMessage[] }[] }[] = [];
    let lastDay: Date | null = null;
    sorted.forEach((m) => {
      const day = new Date(m.timestampDate);
      const label = isToday(day)
        ? "Aujourd'hui"
        : isYesterday(day)
        ? "Hier"
        : format(day, "EEEE d MMMM yyyy", { locale: fr });
      // Nouvelle section jour
      if (!lastDay || !isSameDay(day, lastDay)) {
        sections.push({ label, groups: [] });
        lastDay = day;
      }
      const sec = sections[sections.length - 1];
      const isMe = m.senderId === currentUser.id;
      const lastGroup = sec.groups[sec.groups.length - 1];
      if (
        lastGroup &&
        lastGroup.isCurrentUser === isMe &&
        lastGroup.senderId === m.senderId &&
        differenceInMinutes(m.timestampDate, lastGroup.messages[lastGroup.messages.length - 1].timestampDate) <= 5
      ) {
        lastGroup.messages.push(m);
      } else {
        sec.groups.push({ senderId: m.senderId, isCurrentUser: isMe, messages: [m] });
      }
    });
    return sections;
  }, [currentMessages, selectedConversation, currentUser.id]);

  // Auto-scroll vers le bas quand une conversation est (re)ouverte ou mise à jour
  const bottomRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedConversation, messages.length]);

  return (
    <div className="flex h-[calc(100vh-3.5rem)] max-w-full overflow-hidden">
      {/* Barre latérale des conversations */}
      <div className="shrink-0 w-64 sm:w-72 lg:w-80 border-r flex flex-col">
        <div className="p-5 border-b">
          <h2 className="text-xl font-semibold mb-4">Messages</h2>
          <div className="mb-4">
            <div className="text-xs text-muted-foreground mb-2">Favorites</div>
            <div className="flex items-center gap-4 overflow-x-auto pb-2">
              {users.slice(0, 12).map(u => (
                <div key={`fav-${u.id}`} className="flex flex-col items-center w-16 shrink-0">
                  <button
                    title={u.name}
                    className="relative h-10 w-10 rounded-full overflow-hidden ring-1 ring-border hover:ring-primary"
                    onClick={() => {
                      const convKey = `user:${u.id}`;
                      setSelectedConversation(convKey);
                      loadCurrentMessages(convKey);
                    }}
                  >
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={u.avatar} />
                      <AvatarFallback><UserIcon className="h-4 w-4" /></AvatarFallback>
                    </Avatar>
                  </button>
                  <span className="mt-1 text-[11px] leading-4 text-foreground/90 text-center truncate w-full" title={u.name}>
                    {u.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="flex space-x-3 mb-3">
            <Input
              placeholder="Rechercher..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1"
            />
          </div>
          {currentUser.role === 'admin' && (
            <Button className="w-full" onClick={() => setIsComposeOpen(true)}>
              <Send className="mr-2 h-4 w-4" /> Nouveau message
            </Button>
          )}
        </div>
        <ScrollArea className="flex-1">
          {filteredConversations.map((conversation) => {
            const otherUser = conversation.participants[0] || { id: 'unknown', name: 'Utilisateur', role: 'member', status: 'online' } as any;
            const lastMessage = conversation.lastMessage;
            const timeLabel = lastMessage ? formatDate(new Date(lastMessage.timestamp)) : '';
            const label = conversation.name || (conversation.isGroup ? 'Groupe' : (otherUser?.name || 'Utilisateur'));
            return (
              <div
                key={conversation.id}
                className={`px-4 py-3 border-b cursor-pointer hover:bg-accent/40 ${selectedConversation === conversation.id ? 'bg-accent' : ''}`}
                onClick={() => selectConversation(conversation.id)}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback><UserIcon className="h-4 w-4" /></AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-medium truncate">{label}</span>
                        {conversation.unreadCount > 0 && (
                          <span className="h-2 w-2 rounded-full bg-primary" />
                        )}
                      </div>
                      {lastMessage && (
                        <div className="text-xs text-muted-foreground truncate">
                          {lastMessage.senderId === currentUser.id ? 'Vous: ' : ''}{lastMessage.content}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="text-[11px] text-muted-foreground whitespace-nowrap">{timeLabel}</div>
                </div>
              </div>
            );
          })}
        </ScrollArea>
      </div>
      
      {/* Zone de conversation */}
      <div className="flex-1 flex flex-col min-w-0">
        {selectedConversation ? (
          <>
            {/* En-tête de la conversation */}
            <div className="p-5 border-b flex items-center justify-between gap-3 min-w-0">
              <div className="flex items-center gap-3 min-w-0">
                {currentParticipants.length > 0 && (
                  <>
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={currentParticipants[0].avatar} />
                      <AvatarFallback><UserIcon className="h-4 w-4" /></AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{currentConversationObj?.name || currentParticipants.map(p => p.name).join(', ')}</div>
                      <div className="flex items-center gap-1 text-xs text-green-600">
                        <span className="h-2 w-2 rounded-full bg-green-500" /> Active
                      </div>
                    </div>
                  </>
                )}
              </div>
              <div className="flex items-center gap-1">
                {currentUser.role === 'admin' && (
                  <Button variant="ghost" size="icon" title="Options" aria-label="Options" onClick={hardDeleteConversation}>
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
            
            {/* Messages (iMessage-like) */}
            <ScrollArea className="flex-1 p-5">
              <div className="space-y-6" onClick={() => contextMenu.visible && setContextMenu({ visible: false, x: 0, y: 0, messageId: null })}>
                {daySections.map((section) => (
                  <div key={section.label + section.groups.length}>
                    <div className="flex justify-center my-1">
                      <span className="text-[11px] text-muted-foreground bg-muted/60 backdrop-blur rounded-full px-3 py-1">
                        {section.label}
                      </span>
                    </div>
                    <div className="space-y-3">
                      {section.groups.map((group, gi) => {
                        const sender: User = group.isCurrentUser
                          ? currentUser
                          : (users.find(u => u.id === group.senderId) || currentParticipants[0] || currentUser);
                        return (
                          <div key={section.label + '-' + gi} className={`flex ${group.isCurrentUser ? 'justify-end' : 'justify-start'}`}>
                            <div className="max-w-[85%] sm:max-w-[75%] md:max-w-[72%]">
                              {group.messages.map((m, mi) => {
                                const isFirst = mi === 0;
                                const isLast = mi === group.messages.length - 1;
                                return (
                                  <div
                                    key={m.id}
                                    className="flex items-end gap-2 mb-1 animate-fade-in"
                                    onContextMenu={(e) => {
                                      if (currentUser.role !== 'admin') return;
                                      e.preventDefault();
                                      setContextMenu({ visible: true, x: e.clientX, y: e.clientY, messageId: m.id });
                                    }}
                                  >
                                    {!group.isCurrentUser && isLast && (
                                      <Avatar className="h-7 w-7">
                                        <AvatarImage src={sender.avatar} />
                                        <AvatarFallback><UserIcon className="h-4 w-4" /></AvatarFallback>
                                      </Avatar>
                                    )}
                                    <div
                                      className={
                                        `px-4 py-2 rounded-2xl shadow-sm ` +
                                        (group.isCurrentUser
                                          ? `${outgoingBubbleBase} ${isLast ? 'rounded-br-md' : ''}`
                                          : `${incomingBubbleBase} ${isLast ? 'rounded-bl-md' : ''}`)
                                      }
                                    >
                                      <div className="flex items-center justify-between gap-3 mb-1">
                                        <div className="text-[12px] opacity-90">
                                          {group.isCurrentUser ? currentUser.name : sender.name}
                                        </div>
                                        <div className="flex items-center gap-2 text-[11px] opacity-70">
                                          {format(m.timestampDate, 'HH:mm')}
                                          <MoreHorizontal className="h-4 w-4 opacity-70" />
                                        </div>
                                      </div>
                                      {editingMessageId === m.id ? (
                                        <div className="flex items-end gap-2">
                                          <Textarea
                                            value={editingContent}
                                            onChange={(e) => setEditingContent(e.target.value)}
                                            className="min-h-[36px] max-h-40 resize-none border-0 bg-transparent shadow-none focus-visible:ring-0 focus-visible:outline-none"
                                          />
                                          <Button
                                            size="icon"
                                            className="h-8 w-8 rounded-full"
                                            onClick={() => {
                                              const content = editingContent.trim();
                                              if (!content) return;
                                              updateMessage(m.id, content);
                                              setEditingMessageId(null);
                                            }}
                                          >
                                            <Check className="h-4 w-4" />
                                          </Button>
                                          <Button
                                            size="icon"
                                            variant="ghost"
                                            className="h-8 w-8 rounded-full"
                                            onClick={() => setEditingMessageId(null)}
                                          >
                                            <X className="h-4 w-4" />
                                          </Button>
                                        </div>
                                      ) : (
                                        <p className="text-[15px] leading-5 whitespace-pre-wrap break-words">{m.content}</p>
                                      )}
                                      {isLast && (
                                        <div className={`text-[11px] mt-1 ${group.isCurrentUser ? 'text-primary-foreground/70 text-right' : 'text-muted-foreground'}`}>
                                          {m.updatedAt && 'modifié'}
                                          {m.sentToTheater && (
                                            <span className="ml-2 text-blue-500 inline-flex items-center">
                                              <Share2 className="h-3 w-3 mr-1" /> théâtre
                                            </span>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
                <div ref={bottomRef} />
                {contextMenu.visible && currentUser.role === 'admin' && (
                  <div
                    className="fixed z-50 bg-popover border rounded-md shadow-md py-1"
                    style={{ left: contextMenu.x, top: contextMenu.y }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      className="w-full px-3 py-2 text-left text-sm hover:bg-accent"
                      onClick={() => {
                        const msg = messages.find(m => m.id === contextMenu.messageId);
                        if (!msg) { setContextMenu({ visible: false, x: 0, y: 0, messageId: null }); return; }
                        setEditingMessageId(msg.id);
                        setEditingContent(msg.content);
                        setContextMenu({ visible: false, x: 0, y: 0, messageId: null });
                      }}
                    >
                      Éditer le message
                    </button>
                    <button
                      className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-accent"
                      onClick={() => {
                        if (contextMenu.messageId) hardDeleteMessageById(contextMenu.messageId);
                        setContextMenu({ visible: false, x: 0, y: 0, messageId: null });
                      }}
                    >
                      Supprimer le message
                    </button>
                  </div>
                )}
              </div>
            </ScrollArea>
            
            {/* Zone de saisie moderne */}
            <div className="p-4 border-t bg-background/80 backdrop-blur">
              <div className="flex items-end gap-2 min-w-0">
                <div className="flex-1 border rounded-2xl bg-muted/40 px-3 py-2">
                  <Textarea
                    placeholder={currentUser.role === 'admin' ? "Écrire un message…" : "Lecture seule"}
                    className="min-h-[44px] max-h-40 resize-none border-0 bg-transparent shadow-none focus-visible:ring-0 focus-visible:outline-none"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyDown={(e) => {
                      if (currentUser.role === 'admin' && e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        sendMessage();
                      }
                    }}
                    disabled={currentUser.role !== 'admin'}
                  />
                </div>
                <Button variant="ghost" size="icon" title="Joindre" aria-label="Joindre" disabled={currentUser.role !== 'admin'}>
                  <Paperclip className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" title="Dictée" aria-label="Dictée" disabled={currentUser.role !== 'admin'}>
                  <Mic className="h-4 w-4" />
                </Button>
                <Button size="icon" className="rounded-full h-10 w-10" disabled={currentUser.role !== 'admin'} onClick={sendMessage} title="Envoyer">
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-muted-foreground">
            <div className="text-center p-8">
              <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-20" />
              <h3 className="text-lg font-medium mb-2">Aucune conversation sélectionnée</h3>
              <p className="text-sm">Sélectionnez une conversation ou créez-en une nouvelle</p>
              {currentUser.role === 'admin' && (
                <Button 
                  className="mt-4"
                  onClick={() => setIsNewChatOpen(true)}
                >
                  <PlusCircle className="mr-2 h-4 w-4" /> Nouvelle conversation
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
      
      {/* Modal de nouvelle conversation (désactivé) */}
      {false && isNewChatOpen && currentUser.role === 'admin' && (<div />)}

      {/* Modal d'envoi ciblé (WhatsApp-like): choisir destinataire(s) puis écrire et envoyer */}
      {isComposeOpen && currentUser.role === 'admin' && (
        <div className="fixed inset-0 bg-black/50 p-4 flex items-center justify-center z-50">
          <div className="bg-background rounded-2xl w-full max-w-[min(100vw-1rem,720px)] sm:max-w-2xl max-h-[90vh] overflow-y-auto shadow-elevation">
            <div className="p-4 sm:p-5 border-b flex justify-between items-center">
              <h3 className="text-lg font-semibold">Nouveau message</h3>
              <Button variant="ghost" size="icon" onClick={() => setIsComposeOpen(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="p-4 sm:p-5 space-y-4 min-w-0">
              <div>
                <div className="text-sm font-medium mb-2">Mode d'envoi</div>
                <div className="flex flex-wrap gap-2">
                  <Button variant={sendMode === 'individual' ? 'default' : 'outline'} size="sm" onClick={() => setSendMode('individual')}>Individuel</Button>
                  <Button variant={sendMode === 'multiple' ? 'default' : 'outline'} size="sm" onClick={() => setSendMode('multiple')}>Sélection multiple</Button>
                  <Button variant={sendMode === 'role' ? 'default' : 'outline'} size="sm" onClick={() => setSendMode('role')}>Par rôle</Button>
                  <Button variant={sendMode === 'all' ? 'default' : 'outline'} size="sm" onClick={() => setSendMode('all')}>Tous les rôles</Button>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Titre</label>
                <Input value={composeTitle} onChange={e => setComposeTitle(e.target.value)} placeholder="Titre du message" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Contenu</label>
                <Textarea value={composeBody} onChange={e => setComposeBody(e.target.value)} placeholder="Contenu du message" className="min-h-[120px]" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Destinataires</label>
                {sendMode === 'all' && (
                  <div className="text-sm text-muted-foreground">Le message sera envoyé à tous les rôles (tous les utilisateurs).</div>
                )}
                {sendMode === 'role' && (
                  <div>
                    <div className="text-xs uppercase text-muted-foreground mb-2">Par rôles</div>
                    <div className="max-h-48 overflow-auto pr-2 space-y-1">
                      {uniqueRoles.map(r => (
                        <label key={r} className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            className="h-4 w-4"
                            checked={selectedRolesRaw.includes(r)}
                            onChange={() => setSelectedRolesRaw(prev => prev.includes(r) ? prev.filter(x => x !== r) : [...prev, r])}
                          />
                          <span>{r}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
                {(sendMode === 'individual' || sendMode === 'multiple') && (
                  <div className="min-w-0">
                    <div className="mb-2">
                      <Input
                        placeholder="Rechercher un utilisateur…"
                        value={taSearch}
                        onChange={(e) => setTaSearch(e.target.value)}
                      />
                    </div>
                    <div className="max-h-56 overflow-auto pr-2 space-y-1">
                      {users.filter(u => u.id !== currentUser.id && (u.name.toLowerCase().includes(taSearch.toLowerCase()) || (u.email||'').toLowerCase().includes(taSearch.toLowerCase()))).map(u => (
                        <label key={u.id} className="flex items-center gap-2 text-sm">
                          <input
                            type={sendMode === 'individual' ? 'radio' : 'checkbox'}
                            name="recipient"
                            className="h-4 w-4"
                            checked={selectedUserIds.includes(u.id)}
                            onChange={() => {
                              if (sendMode === 'individual') {
                                setSelectedUserIds([u.id]);
                              } else {
                                setSelectedUserIds(prev => prev.includes(u.id) ? prev.filter(x => x !== u.id) : [...prev, u.id]);
                              }
                            }}
                          />
                          <span>{u.name} <span className="text-muted-foreground">({u.roleRaw || u.role})</span></span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="p-4 sm:p-5 border-t flex justify-end gap-2">
              <Button variant="outline" onClick={() => setIsComposeOpen(false)}>Annuler</Button>
              <Button onClick={sendBroadcast} disabled={!composeTitle.trim() && !composeBody.trim()}>Envoyer</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminMessaging;
