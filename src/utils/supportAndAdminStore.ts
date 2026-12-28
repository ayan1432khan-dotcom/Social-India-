import {
  AdminControlConfig,
  SupportTicket,
  SupportTicketMessage,
  User,
} from '../types';

const ADMIN_CONFIG_STORAGE_KEY = 'social_india_admin_config_v1';
const SUPPORT_TICKETS_STORAGE_KEY = 'social_india_support_tickets_v1';

export const DEFAULT_ADMIN_CONFIG: AdminControlConfig = {
  bannerEnabled: false,
  bannerText: 'New Social India Update Available! Enjoy faster HD calls & 3D stickers.',
  bannerTone: 'update',
  callMode: 'hd',
  updatedAt: new Date(0).toISOString(),
};

export function isOwnerAccount(user: Partial<User> | null | undefined): boolean {
  if (!user) return false;
  if (user.isAdmin) return true;
  const normalizedName = (user.name ?? '').trim().toLowerCase();
  const normalizedUsername = (user.username ?? '').trim().toLowerCase();
  return (
    normalizedName === 'faiyazul ali' ||
    normalizedUsername === 'faiyazul.ali'
  );
}

export function loadStoredAdminConfig(): AdminControlConfig {
  try {
    const raw = localStorage.getItem(ADMIN_CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_ADMIN_CONFIG;
    const parsed = JSON.parse(raw) as Partial<AdminControlConfig>;
    return {
      bannerEnabled: Boolean(parsed.bannerEnabled),
      bannerText:
        typeof parsed.bannerText === 'string' && parsed.bannerText.trim()
          ? parsed.bannerText.trim()
          : DEFAULT_ADMIN_CONFIG.bannerText,
      bannerTone: parsed.bannerTone === 'maintenance' ? 'maintenance' : 'update',
      callMode: parsed.callMode === 'fallback' ? 'fallback' : 'hd',
      updatedAt:
        typeof parsed.updatedAt === 'string' && parsed.updatedAt
          ? parsed.updatedAt
          : DEFAULT_ADMIN_CONFIG.updatedAt,
    };
  } catch {
    return DEFAULT_ADMIN_CONFIG;
  }
}

export function saveStoredAdminConfig(config: AdminControlConfig): void {
  try {
    localStorage.setItem(ADMIN_CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadStoredSupportTickets(): SupportTicket[] {
  try {
    const raw = localStorage.getItem(SUPPORT_TICKETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SupportTicket[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveStoredSupportTickets(tickets: SupportTicket[]): void {
  try {
    localStorage.setItem(SUPPORT_TICKETS_STORAGE_KEY, JSON.stringify(tickets));
  } catch {
    // Ignore storage quota issues
  }
}

function mergeTicketLists(
  primary: SupportTicket[],
  secondary: SupportTicket[]
): SupportTicket[] {
  const map = new Map<string, SupportTicket>();
  for (const t of secondary) {
    map.set(t.id, t);
  }
  for (const t of primary) {
    const existing = map.get(t.id);
    if (!existing) {
      map.set(t.id, t);
    } else {
      const pTime = Date.parse(t.updatedAt || t.createdAt || '') || 0;
      const eTime = Date.parse(existing.updatedAt || existing.createdAt || '') || 0;
      map.set(t.id, pTime >= eTime ? t : existing);
    }
  }
  return Array.from(map.values()).sort(
    (a, b) =>
      (Date.parse(b.updatedAt || b.createdAt) || 0) -
      (Date.parse(a.updatedAt || a.createdAt) || 0)
  );
}

export async function fetchAdminConfigFromServer(): Promise<AdminControlConfig> {
  const local = loadStoredAdminConfig();
  try {
    const res = await fetch('/api/system/config');
    if (!res.ok) return local;
    const data = (await res.json()) as { config?: AdminControlConfig };
    if (data.config) {
      saveStoredAdminConfig(data.config);
      return data.config;
    }
  } catch {
    // Fallback cleanly to localStorage cache
  }
  return local;
}

export async function updateAdminConfigOnServer(
  patch: Partial<AdminControlConfig>
): Promise<AdminControlConfig> {
  const current = loadStoredAdminConfig();
  const optimistic: AdminControlConfig = {
    ...current,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  saveStoredAdminConfig(optimistic);

  try {
    const res = await fetch('/api/admin/config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(optimistic),
    });
    if (res.ok) {
      const data = (await res.json()) as { config?: AdminControlConfig };
      if (data.config) {
        saveStoredAdminConfig(data.config);
        return data.config;
      }
    }
  } catch {
    // Optimistic local state already persisted
  }
  return optimistic;
}

export async function fetchSupportTicketsFromServer(options: {
  admin?: boolean;
  userId?: string;
  userName?: string;
}): Promise<SupportTicket[]> {
  const localAll = loadStoredSupportTickets();
  const filterForUser = (list: SupportTicket[]) => {
    if (options.admin) return list;
    const uid = (options.userId ?? '').trim();
    const uname = (options.userName ?? '').trim().toLowerCase();
    return list.filter(
      (t) =>
        (uid && t.userId === uid) ||
        (uname && t.userName.trim().toLowerCase() === uname)
    );
  };

  try {
    const params = new URLSearchParams();
    if (options.admin) {
      params.set('admin', 'true');
    } else {
      if (options.userId) params.set('userId', options.userId);
      if (options.userName) params.set('userName', options.userName);
    }
    const res = await fetch(`/api/support-tickets?${params.toString()}`);
    if (!res.ok) return filterForUser(localAll);
    const data = (await res.json()) as { tickets?: SupportTicket[] };
    const serverTickets = Array.isArray(data.tickets) ? data.tickets : [];
    const mergedAll = mergeTicketLists(serverTickets, localAll);
    saveStoredSupportTickets(mergedAll);
    return filterForUser(mergedAll);
  } catch {
    return filterForUser(localAll);
  }
}

export async function createSupportTicket(input: {
  userId: string;
  userName: string;
  userCity?: string;
  topic: string;
  message: string;
  screenshotUrl?: string;
}): Promise<SupportTicket> {
  const now = new Date().toISOString();
  const localTicket: SupportTicket = {
    id: `tkt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    userId: input.userId,
    userName: input.userName,
    userCity: input.userCity || '',
    topic: input.topic || 'General Support',
    message: input.message.trim(),
    screenshotUrl: input.screenshotUrl,
    status: 'open',
    createdAt: now,
    updatedAt: now,
    replies: [],
  };

  const existing = loadStoredSupportTickets();
  saveStoredSupportTickets([localTicket, ...existing]);

  try {
    const res = await fetch('/api/support-tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(localTicket),
    });
    if (res.ok) {
      const data = (await res.json()) as { ticket?: SupportTicket };
      if (data.ticket) {
        const merged = mergeTicketLists([data.ticket], loadStoredSupportTickets());
        saveStoredSupportTickets(merged);
        return data.ticket;
      }
    }
  } catch {
    // Offline fallback already saved
  }
  return localTicket;
}

export async function replyToSupportTicket(input: {
  ticketId: string;
  text: string;
  senderRole: 'user' | 'admin';
  senderName: string;
  screenshotUrl?: string;
}): Promise<SupportTicket | null> {
  const now = new Date().toISOString();
  const reply: SupportTicketMessage = {
    id: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    senderRole: input.senderRole,
    senderName: input.senderName,
    text: input.text.trim(),
    screenshotUrl: input.screenshotUrl,
    createdAt: now,
  };

  const current = loadStoredSupportTickets();
  let updatedLocal: SupportTicket | null = null;
  const nextList = current.map((t) => {
    if (t.id !== input.ticketId) return t;
    updatedLocal = {
      ...t,
      status: input.senderRole === 'admin' ? 'replied' : 'open',
      updatedAt: now,
      replies: [...t.replies, reply],
    };
    return updatedLocal;
  });
  if (updatedLocal) {
    saveStoredSupportTickets(nextList);
  }

  try {
    const res = await fetch(`/api/support-tickets/${encodeURIComponent(input.ticketId)}/reply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: input.text.trim(),
        senderRole: input.senderRole,
        senderName: input.senderName,
        screenshotUrl: input.screenshotUrl,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { ticket?: SupportTicket };
      if (data.ticket) {
        saveStoredSupportTickets(mergeTicketLists([data.ticket], loadStoredSupportTickets()));
        return data.ticket;
      }
    }
  } catch {
    // Offline fallback already updated
  }
  return updatedLocal;
}

export async function updateSupportTicketStatus(
  ticketId: string,
  status: SupportTicket['status']
): Promise<SupportTicket | null> {
  const now = new Date().toISOString();
  const current = loadStoredSupportTickets();
  let updatedLocal: SupportTicket | null = null;
  const nextList = current.map((t) => {
    if (t.id !== ticketId) return t;
    updatedLocal = { ...t, status, updatedAt: now };
    return updatedLocal;
  });
  if (updatedLocal) {
    saveStoredSupportTickets(nextList);
  }

  try {
    const res = await fetch(`/api/support-tickets/${encodeURIComponent(ticketId)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const data = (await res.json()) as { ticket?: SupportTicket };
      if (data.ticket) {
        saveStoredSupportTickets(mergeTicketLists([data.ticket], loadStoredSupportTickets()));
        return data.ticket;
      }
    }
  } catch {
    // Offline fallback already saved
  }
  return updatedLocal;
}
