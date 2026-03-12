import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { listNotificationsForUser, markAllNotificationsRead, markNotificationRead, DbNotification } from "@/services/db/localDb";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { Check, Bell } from "lucide-react";

const Notifications = () => {
  const { user } = useAuth();
  const userId = user?.id || "";
  const [items, setItems] = useState<DbNotification[]>([]);

  const refresh = () => {
    if (!userId) { setItems([]); return; }
    const list = listNotificationsForUser(userId);
    setItems(list);
  };

  useEffect(() => { refresh(); }, [userId]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key && e.key !== 'app_local_db_v1') return;
      refresh();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [userId]);

  const unreadCount = useMemo(() => items.filter(n => !n.read).length, [items]);

  return (
    <div className="flex h-[calc(100vh-3.5rem)] max-w-full overflow-hidden">
      <div className="flex-1 flex flex-col min-w-0">
        <div className="p-5 border-b flex items-center justify-between gap-3 min-w-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-full bg-primary/10 text-primary flex items-center justify-center">
              <Bell className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="font-semibold truncate">Notifications</div>
              <div className="text-xs text-muted-foreground">{unreadCount} non lue{unreadCount > 1 ? 's' : ''}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={refresh}>Rafraîchir</Button>
            <Button size="sm" onClick={() => { markAllNotificationsRead(userId); refresh(); }} disabled={unreadCount === 0}>
              <Check className="h-4 w-4 mr-2" /> Tout marquer comme lu
            </Button>
          </div>
        </div>
        <ScrollArea className="flex-1 p-5">
          <div className="space-y-3">
            {items.length === 0 && (
              <div className="text-center text-muted-foreground py-10">Aucune notification</div>
            )}
            {items.map(n => (
              <div key={n.id} className={`flex items-start gap-3 rounded-xl border p-3 shadow-sm ${n.read ? 'opacity-70' : 'bg-amber-50/40'} animate-fade-in`}>
                <div className={`h-2 w-2 rounded-full mt-2 ${n.read ? 'bg-muted-foreground/40' : 'bg-amber-500 animate-pulse'}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-medium truncate">{n.title}</div>
                    <div className="text-xs text-muted-foreground whitespace-nowrap">
                      {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true, locale: fr })}
                    </div>
                  </div>
                  <div className="text-sm text-foreground/90 whitespace-pre-wrap break-words mt-1">{n.content}</div>
                  {!n.read && (
                    <div className="mt-2">
                      <Button size="sm" variant="secondary" onClick={() => { markNotificationRead(n.id); refresh(); }}>
                        Marquer comme lu
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
};

export default Notifications;
