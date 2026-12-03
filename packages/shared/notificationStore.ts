import {
  hydrateSharedJsonFile,
  persistSharedJsonFile,
  readSharedJsonFile,
  writeSharedJsonFile,
} from "./serverJsonStore";
import { redisGetJson, redisSetJson } from "./redisClient";

const REDIS_NOTIFICATIONS_KEY = "qafnest:notifications:store";
const REDIS_NOTIFICATIONS_TTL_SECONDS = 3600;

export type NotificationPortal = "guest" | "host" | "admin";

export type NotificationEventType =
  | "new_booking"
  | "booking_cancelled"
  | "guest_message"
  | "payout"
  | "review"
  | "review_reply"
  | "system_test"
  | "admin_alert";

export interface PushTokenEntry {
  token: string;
  portal: NotificationPortal;
  userId: string;
  userAgent?: string;
  updatedAt: string;
}

export interface ChannelDeliveryStatus {
  inApp: "sent" | "disabled";
  email: "sent" | "skipped_disabled" | "skipped_no_recipient" | "failed";
  push: "sent" | "skipped_disabled" | "skipped_no_tokens" | "skipped_no_fcm_config" | "failed";
  sms: "sent" | "skipped_disabled" | "skipped_no_recipient" | "skipped_no_provider" | "failed";
  whatsapp: "sent" | "skipped_disabled" | "skipped_no_recipient" | "skipped_no_provider" | "failed";
}

export interface PortalNotificationItem {
  id: string;
  portal: NotificationPortal;
  userId: string;
  eventType: NotificationEventType;
  titleEn: string;
  titleAr: string;
  bodyEn: string;
  bodyAr: string;
  url: string;
  read: boolean;
  createdAt: string;
  delivery: ChannelDeliveryStatus;
}

export interface HostNotificationPreferences {
  smsAlerts: boolean;
  emailAlerts: boolean;
  pushAlerts: boolean;
  whatsappAlerts: boolean;
  newBookingAlert: boolean;
  guestMessageAlert: boolean;
  payoutAlert: boolean;
  reviewAlert: boolean;
  pricingReminderAlert: boolean;
  marketingAlert: boolean;
}

interface NotificationStoreData {
  tokens: PushTokenEntry[];
  items: PortalNotificationItem[];
}

const NOTIFICATIONS_FILE = "notifications-store.json";
const HOST_SETTINGS_FILE = "host-settings.json";
const MAX_STORED_NOTIFICATIONS = 400;

export const DEFAULT_HOST_NOTIFICATION_PREFS: HostNotificationPreferences = {
  smsAlerts: true,
  emailAlerts: true,
  pushAlerts: true,
  whatsappAlerts: true,
  newBookingAlert: true,
  guestMessageAlert: true,
  payoutAlert: true,
  reviewAlert: true,
  pricingReminderAlert: false,
  marketingAlert: false,
};

function emptyStore(): NotificationStoreData {
  return { tokens: [], items: [] };
}

function normalizeStore(raw: unknown): NotificationStoreData {
  if (!raw || typeof raw !== "object") return emptyStore();
  const obj = raw as Record<string, unknown>;
  return {
    tokens: Array.isArray(obj.tokens) ? (obj.tokens as PushTokenEntry[]) : [],
    items: Array.isArray(obj.items) ? (obj.items as PortalNotificationItem[]) : [],
  };
}

let storeWriteQueue: Promise<unknown> = Promise.resolve();

function withNotificationStoreWriteLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = storeWriteQueue.then(fn, fn);
  storeWriteQueue = next.catch(() => undefined);
  return next;
}

async function loadNotificationStore(): Promise<NotificationStoreData> {
  const cached = await redisGetJson<NotificationStoreData>(REDIS_NOTIFICATIONS_KEY);
  if (cached && Array.isArray(cached.items) && Array.isArray(cached.tokens)) {
    return normalizeStore(cached);
  }
  const hydrated = await hydrateSharedJsonFile(NOTIFICATIONS_FILE, emptyStore, normalizeStore);
  await redisSetJson(REDIS_NOTIFICATIONS_KEY, hydrated, REDIS_NOTIFICATIONS_TTL_SECONDS);
  return hydrated;
}

async function saveNotificationStore(data: NotificationStoreData): Promise<void> {
  writeSharedJsonFile(NOTIFICATIONS_FILE, data);
  await Promise.all([
    persistSharedJsonFile(NOTIFICATIONS_FILE, data).catch(() => undefined),
    redisSetJson(REDIS_NOTIFICATIONS_KEY, data, REDIS_NOTIFICATIONS_TTL_SECONDS),
  ]);
}

export async function getHostNotificationPreferences(
  hostId: string
): Promise<HostNotificationPreferences> {
  const raw = await hydrateSharedJsonFile<Record<string, unknown>>(
    HOST_SETTINGS_FILE,
    () => ({ notifications: {} }),
    (v) => (v && typeof v === "object" ? (v as Record<string, unknown>) : { notifications: {} })
  );
  const notificationsMap =
    raw.notifications && typeof raw.notifications === "object"
      ? (raw.notifications as Record<string, Partial<HostNotificationPreferences>>)
      : {};
  return {
    ...DEFAULT_HOST_NOTIFICATION_PREFS,
    ...(notificationsMap[hostId] || {}),
  };
}

export async function registerPortalPushToken(params: {
  portal: NotificationPortal;
  userId: string;
  token: string;
  userAgent?: string;
}): Promise<PushTokenEntry[]> {
  const cleanToken = String(params.token || "").trim();
  if (!cleanToken) return [];

  const store = await loadNotificationStore();
  const now = new Date().toISOString();
  const filtered = store.tokens.filter(
    (t) => !(t.token === cleanToken && t.portal === params.portal && t.userId === params.userId)
  );

  filtered.unshift({
    token: cleanToken,
    portal: params.portal,
    userId: params.userId,
    userAgent: params.userAgent,
    updatedAt: now,
  });

  store.tokens = filtered.slice(0, 200);
  await saveNotificationStore(store);
  return store.tokens.filter((t) => t.portal === params.portal && t.userId === params.userId);
}

export async function getPortalPushTokens(
  portal: NotificationPortal,
  userId: string
): Promise<string[]> {
  const store = await loadNotificationStore();
  if (portal === "admin" && userId === "all") {
    return Array.from(new Set(store.tokens.filter((t) => t.portal === "admin").map((t) => t.token)));
  }
  return Array.from(
    new Set(
      store.tokens
        .filter((t) => t.portal === portal && t.userId === userId)
        .map((t) => t.token)
    )
  );
}

export async function appendPortalNotification(
  item: Omit<PortalNotificationItem, "id" | "createdAt" | "read">
): Promise<PortalNotificationItem> {
  return withNotificationStoreWriteLock(async () => {
    const store = await loadNotificationStore();
    const created: PortalNotificationItem = {
      ...item,
      id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      read: false,
      createdAt: new Date().toISOString(),
    };
    store.items = [created, ...store.items].slice(0, MAX_STORED_NOTIFICATIONS);
    await saveNotificationStore(store);
    return created;
  });
}

export async function listPortalNotifications(
  portal: NotificationPortal,
  userId: string,
  limit = 25
): Promise<{ items: PortalNotificationItem[]; unreadCount: number; tokenCount: number }> {
  const store = await loadNotificationStore();
  const matched = store.items.filter(
    (item) => item.portal === portal && (item.userId === userId || (portal === "admin" && item.userId === "all"))
  );
  const tokens = store.tokens.filter(
    (t) => t.portal === portal && (t.userId === userId || (portal === "admin" && userId === "all"))
  );
  return {
    items: matched.slice(0, limit),
    unreadCount: matched.filter((i) => !i.read).length,
    tokenCount: tokens.length,
  };
}

export async function markPortalNotificationsRead(params: {
  portal: NotificationPortal;
  userId: string;
  id?: string;
  markAll?: boolean;
}): Promise<number> {
  return withNotificationStoreWriteLock(async () => {
    const store = await loadNotificationStore();
    let updated = 0;
    store.items = store.items.map((item) => {
      const matchesUser =
        item.portal === params.portal &&
        (item.userId === params.userId || (params.portal === "admin" && item.userId === "all"));
      if (!matchesUser || item.read) return item;
      if (params.markAll || (params.id && item.id === params.id)) {
        updated += 1;
        return { ...item, read: true };
      }
      return item;
    });
    if (updated > 0) {
      await saveNotificationStore(store);
    }
    return updated;
  });
}

export function readNotificationStoreSync(): NotificationStoreData {
  return readSharedJsonFile(NOTIFICATIONS_FILE, emptyStore, normalizeStore);
}
