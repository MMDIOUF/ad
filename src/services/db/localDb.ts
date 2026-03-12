// Lightweight local "DB" using localStorage. Stores messages once with receiverType/receiverId,
// groups and memberships, and read receipts. Acts like a backend for the messaging UI.

export type ReceiverType = 'user' | 'role' | 'multiple';

export interface DbMessage {
  id: string;
  senderId: string;
  receiverType: ReceiverType;
  receiverId: string | string[]; // userId | roleId (e.g. 'role_TA') | array of userIds for multi
  content: string;
  timestamp: string; // ISO string
  isDeleted?: boolean;
  deletedBy?: string;
  updatedAt?: string; // ISO
  sentToTheater?: boolean;
}

export interface DbNotification {
  id: string; // notif-<ts>-<rand>
  receiverId: string; // userId
  title: string;
  content: string;
  read: boolean;
  createdAt: string; // ISO
}

export interface Group {
  id: string; // e.g. 'all', 'role:Superviseur', 'custom:abc123'
  name: string;
}

export interface GroupMember {
  groupId: string;
  userId: string;
}

export interface ReadReceipt {
  id: string; // `${messageId}:${userId}`
  messageId: string;
  userId: string;
  readAt: string; // ISO
}

interface LocalDb {
  messages: DbMessage[];
  groups: Group[];
  groupMembers: GroupMember[];
  readReceipts: ReadReceipt[];
  notifications: DbNotification[];
}

const DB_KEY = 'app_local_db_v1';
const CHANNEL_NAME = 'app_local_db_channel';
let __dbChannel: BroadcastChannel | null = null;
function getDbChannel(): BroadcastChannel | null {
  try {
    // Some environments may not support BroadcastChannel
    if (typeof window === 'undefined' || !(window as any).BroadcastChannel) return null;
    if (!__dbChannel) __dbChannel = new BroadcastChannel(CHANNEL_NAME);
    return __dbChannel;
  } catch {
    return null;
  }
}

function getDb(): LocalDb {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) return { messages: [], groups: [], groupMembers: [], readReceipts: [], notifications: [] };
    const parsed = JSON.parse(raw);
    return {
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      groups: Array.isArray(parsed.groups) ? parsed.groups : [],
      groupMembers: Array.isArray(parsed.groupMembers) ? parsed.groupMembers : [],
      readReceipts: Array.isArray(parsed.readReceipts) ? parsed.readReceipts : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
    };
  } catch {
    return { messages: [], groups: [], groupMembers: [], readReceipts: [], notifications: [] };
  }
}

function setDb(db: LocalDb) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
  try {
    getDbChannel()?.postMessage({ type: 'db_update', key: DB_KEY, ts: Date.now() });
  } catch {}
}

export function initDb() {
  const db = getDb();
  // keep legacy group support minimal; no-op for roles/multiple
  setDb(db);
}

export function upsertGroup(group: Group) {
  const db = getDb();
  const idx = db.groups.findIndex(g => g.id === group.id);
  if (idx >= 0) db.groups[idx] = group; else db.groups.push(group);
  setDb(db);
}

export function ensureAllGroupMembership(userIds: string[]) {
  const db = getDb();
  const setKey = new Set(db.groupMembers.filter(gm => gm.groupId === 'all').map(gm => gm.userId));
  const adds: GroupMember[] = [];
  userIds.forEach(uid => {
    if (!setKey.has(uid)) adds.push({ groupId: 'all', userId: uid });
  });
  if (adds.length) {
    db.groupMembers.push(...adds);
    setDb(db);
  }
}

export function ensureRoleGroup(role: string, userIds: string[]) {
  const id = `role:${role}`;
  const name = `Rôle: ${role}`;
  const db = getDb();
  if (!db.groups.find(g => g.id === id)) db.groups.push({ id, name });
  const existing = new Set(db.groupMembers.filter(gm => gm.groupId === id).map(gm => gm.userId));
  const toAdd = userIds.filter(u => !existing.has(u)).map(u => ({ groupId: id, userId: u }));
  if (toAdd.length) db.groupMembers.push(...toAdd);
  setDb(db);
  return { id, name } as Group;
}

export function ensureMultiRoleGroup(roles: string[], roleToUserIds: Record<string, string[]>) {
  const sorted = [...roles].sort();
  const id = `roles:${sorted.join('|')}`;
  const name = `Rôles: ${sorted.join(', ')}`;
  const db = getDb();
  if (!db.groups.find(g => g.id === id)) db.groups.push({ id, name });
  const wantedUsers = new Set<string>();
  sorted.forEach(r => (roleToUserIds[r] || []).forEach(uid => wantedUsers.add(uid)));
  const existing = new Set(db.groupMembers.filter(gm => gm.groupId === id).map(gm => gm.userId));
  const toAdd = Array.from(wantedUsers).filter(u => !existing.has(u)).map(u => ({ groupId: id, userId: u }));
  if (toAdd.length) db.groupMembers.push(...toAdd);
  setDb(db);
  return { id, name } as Group;
}

export function ensureCustomGroup(memberIds: string[], name?: string) {
  const sorted = [...memberIds].sort();
  const id = `custom:${sorted.join('_')}`; // deterministic
  const groupName = name || `Sélection (${sorted.length})`;
  const db = getDb();
  if (!db.groups.find(g => g.id === id)) db.groups.push({ id, name: groupName });
  const existing = new Set(db.groupMembers.filter(gm => gm.groupId === id).map(gm => gm.userId));
  const toAdd = sorted.filter(u => !existing.has(u)).map(u => ({ groupId: id, userId: u }));
  if (toAdd.length) db.groupMembers.push(...toAdd);
  setDb(db);
  return { id, name: groupName } as Group;
}

export function getGroup(groupId: string): Group | undefined {
  return getDb().groups.find(g => g.id === groupId);
}

export function getGroupMembers(groupId: string): string[] {
  return getDb().groupMembers.filter(gm => gm.groupId === groupId).map(gm => gm.userId);
}

export function addMessage(input: Omit<DbMessage, 'id' | 'timestamp'> & { id?: string; timestamp?: string, notifyRecipients?: string[], notificationTitle?: string }) {
  const db = getDb();
  const msg: DbMessage = {
    id: input.id || `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    senderId: input.senderId,
    receiverType: input.receiverType,
    receiverId: input.receiverId,
    content: input.content,
    timestamp: input.timestamp || new Date().toISOString(),
    isDeleted: input.isDeleted || false,
    updatedAt: input.updatedAt,
  };
  db.messages.push(msg);
  // Create notifications for recipients if provided
  const recips = Array.isArray(input.notifyRecipients) ? input.notifyRecipients : [];
  if (recips.length) {
    const title = input.notificationTitle || 'Nouveau message';
    recips.forEach(uid => {
      if (uid === input.senderId) return;
      db.notifications.push({
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        receiverId: uid,
        title,
        content: input.content,
        read: false,
        createdAt: new Date().toISOString(),
      });
    });
  }
  setDb(db);
  return msg;
}

export function deleteConversation(receiverType: ReceiverType, receiverId: string | string[], requesterId: string) {
  const db = getDb();
  const sameRecipient = (m: DbMessage) => {
    if (receiverType !== m.receiverType) return false;
    if (receiverType === 'user') return m.receiverId === receiverId;
    if (receiverType === 'role') return m.receiverId === receiverId;
    // multiple: compare as sets
    if (Array.isArray(receiverId) && Array.isArray(m.receiverId)) {
      const a = [...receiverId].sort().join('_');
      const b = [...m.receiverId].sort().join('_');
      return a === b;
    }
    return false;
  };
  db.messages = db.messages.filter(m => !sameRecipient(m));
  setDb(db);
}

export function listConversationsForUser(userId: string): { key: string; receiverType: ReceiverType; receiverId: string | string[]; lastMessage?: DbMessage; unreadCount: number; name: string }[] {
  const db = getDb();
  const map = new Map<string, { key: string; receiverType: ReceiverType; receiverId: string | string[]; lastMessage?: DbMessage; unreadCount: number; name: string }>();

  db.messages.forEach(m => {
    if (m.isDeleted) return;
    // For admin threads, we show what the admin sent (role/multiple) and direct DMs
    if (m.receiverType === 'user') {
      if (!(m.senderId === userId || m.receiverId === userId)) return;
      const other = m.senderId === userId ? (m.receiverId as string) : m.senderId;
      const key = `user:${other}`;
      const name = other;
      const item = map.get(key) || { key, receiverType: 'user', receiverId: other, lastMessage: undefined, unreadCount: 0, name };
      if (!item.lastMessage || new Date(m.timestamp) > new Date(item.lastMessage.timestamp)) item.lastMessage = m;
      map.set(key, item);
      return;
    }
    // role/multiple only if admin authored
    if (m.senderId !== userId) return;
    if (m.receiverType === 'role') {
      const roleId = String(m.receiverId);
      const key = `role:${roleId}`;
      const roleName = roleId.startsWith('role_') ? roleId.slice(5) : roleId;
      const name = roleName === 'ALL' ? 'Tous les rôles' : `Rôle: ${roleName}`;
      const item = map.get(key) || { key, receiverType: 'role', receiverId: roleId, lastMessage: undefined, unreadCount: 0, name };
      if (!item.lastMessage || new Date(m.timestamp) > new Date(item.lastMessage.timestamp)) item.lastMessage = m;
      map.set(key, item);
    } else if (m.receiverType === 'multiple') {
      const ids = Array.isArray(m.receiverId) ? m.receiverId : [];
      const sortedKey = ids.slice().sort().join('_');
      const key = `multi:${sortedKey}`;
      const name = `Sélection (${ids.length})`;
      const item = map.get(key) || { key, receiverType: 'multiple', receiverId: ids, lastMessage: undefined, unreadCount: 0, name };
      if (!item.lastMessage || new Date(m.timestamp) > new Date(item.lastMessage.timestamp)) item.lastMessage = m;
      map.set(key, item);
    }
  });

  // Sort by lastMessage desc
  return Array.from(map.values()).sort((a, b) => {
    const at = a.lastMessage ? new Date(a.lastMessage.timestamp).getTime() : 0;
    const bt = b.lastMessage ? new Date(b.lastMessage.timestamp).getTime() : 0;
    return bt - at;
  });
}

export function listMessagesForConversation(userId: string, key: string): DbMessage[] {
  const [type, id] = key.split(':');
  const db = getDb();
  if (type === 'user') {
    return db.messages
      .filter(m => m.receiverType === 'user' && !m.isDeleted && ((m.senderId === userId && m.receiverId === id) || (m.senderId === id && m.receiverId === userId)))
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  }
  if (type === 'role') {
    return db.messages
      .filter(m => m.receiverType === 'role' && String(m.receiverId) === id && !m.isDeleted)
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  }
  if (type === 'multi') {
    const ids = id.split('_');
    return db.messages
      .filter(m => m.receiverType === 'multiple' && Array.isArray(m.receiverId) && m.receiverId.slice().sort().join('_') === ids.slice().sort().join('_') && !m.isDeleted)
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  }
  return [];
}

export function updateMessageContent(messageId: string, content: string) {
  const db = getDb();
  const idx = db.messages.findIndex(m => m.id === messageId);
  if (idx < 0) return false;
  db.messages[idx] = { ...db.messages[idx], content, updatedAt: new Date().toISOString() };
  setDb(db);
  return true;
}

export function deleteMessageById(messageId: string) {
  const db = getDb();
  db.messages = db.messages.filter(m => m.id !== messageId);
  setDb(db);
}

export function patchMessage(messageId: string, patch: Partial<DbMessage>) {
  const db = getDb();
  const idx = db.messages.findIndex(m => m.id === messageId);
  if (idx < 0) return false;
  db.messages[idx] = { ...db.messages[idx], ...patch, updatedAt: new Date().toISOString() };
  setDb(db);
  return true;
}

export function addReadReceipt(messageId: string, userId: string) {
  const db = getDb();
  const id = `${messageId}:${userId}`;
  if (db.readReceipts.some(r => r.id === id)) return;
  db.readReceipts.push({ id, messageId, userId, readAt: new Date().toISOString() });
  setDb(db);
}

export function getReadReceipts(messageId: string): ReadReceipt[] {
  return getDb().readReceipts.filter(r => r.messageId === messageId);
}

// Notifications APIs
export function listNotificationsForUser(userId: string): DbNotification[] {
  return getDb().notifications
    .filter(n => n.receiverId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function countUnreadNotifications(userId: string): number {
  return getDb().notifications.filter(n => n.receiverId === userId && !n.read).length;
}

export function markNotificationRead(notificationId: string) {
  const db = getDb();
  const idx = db.notifications.findIndex(n => n.id === notificationId);
  if (idx >= 0) {
    db.notifications[idx] = { ...db.notifications[idx], read: true };
    setDb(db);
  }
}

export function markAllNotificationsRead(userId: string) {
  const db = getDb();
  db.notifications = db.notifications.map(n => n.receiverId === userId ? { ...n, read: true } : n);
  setDb(db);
}

// Helpers to create notifications from other modules
export function createNotification(receiverId: string, title: string, content: string) {
  const db = getDb();
  db.notifications.push({
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    receiverId,
    title,
    content,
    read: false,
    createdAt: new Date().toISOString(),
  });
  setDb(db);
}

export function createNotificationsForUsers(receiverIds: string[], title: string, content: string) {
  if (!Array.isArray(receiverIds) || receiverIds.length === 0) return;
  const db = getDb();
  const now = new Date().toISOString();
  receiverIds.forEach(uid => {
    db.notifications.push({
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      receiverId: uid,
      title,
      content,
      read: false,
      createdAt: now,
    });
  });
  setDb(db);
}

// "Once" helpers (per-user) without altering DB schema
const NOTIF_ONCE_KEY_PREFIX = 'notif_once_keys_';

function readOnceKeys(userId: string): Set<string> {
  try {
    const raw = localStorage.getItem(NOTIF_ONCE_KEY_PREFIX + userId);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set<string>(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set<string>();
  }
}

function writeOnceKeys(userId: string, keys: Set<string>) {
  try { localStorage.setItem(NOTIF_ONCE_KEY_PREFIX + userId, JSON.stringify(Array.from(keys))); } catch {}
}

export function createNotificationOnce(userId: string, key: string, title: string, content: string): boolean {
  if (!userId || !key) return false;
  const keys = readOnceKeys(userId);
  if (keys.has(key)) return false;
  createNotification(userId, title, content);
  keys.add(key);
  writeOnceKeys(userId, keys);
  return true;
}

export function createNotificationsOnceForUsers(receiverIds: string[], keyPrefix: string, title: string, content: string) {
  if (!Array.isArray(receiverIds) || receiverIds.length === 0) return;
  receiverIds.forEach(uid => {
    const key = `${keyPrefix}:${uid}`;
    createNotificationOnce(uid, key, title, content);
  });
}
