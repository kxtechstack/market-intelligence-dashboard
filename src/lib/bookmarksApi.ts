import { API_URL } from "../constants";
import { supabase } from "./supabase";

export interface BookmarkItem {
  id: string;
  module: "policy" | "market" | "outlook" | "competitor" | "sustainability" | "vom" | "note" | string;
  itemType: string;
  itemId: string | null;
  label?: string;
  tab?: string | null;
  title?: string;
  summary?: string | null;
  category?: string | null;
  impact?: string | null;
  note: string | null;
  savedAt: string;
  updatedAt?: string;
  item: any;
}

export interface BookmarkModule {
  module: string;
  itemType: string;
  label: string;
  tab: string;
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error || !session || !session.access_token) {
    throw new Error("User not authenticated or session expired");
  }
  return {
    "Authorization": `Bearer ${session.access_token}`,
    "Content-Type": "application/json",
  };
}

function notifyBookmarksUpdated(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("bookmarks-updated"));
  }
}

export async function bookmarkModules(): Promise<BookmarkModule[]> {
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_URL}/bookmarks/modules`, {
    method: "GET",
    headers,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Failed to fetch bookmark modules (${res.status})`);
  }
  return data.modules || [];
}

export async function listBookmarks(module?: string): Promise<BookmarkItem[]> {
  const headers = await getAuthHeaders();
  const url = module
    ? `${API_URL}/bookmarks?module=${encodeURIComponent(module)}`
    : `${API_URL}/bookmarks`;
  const res = await fetch(url, {
    method: "GET",
    headers,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Failed to fetch bookmarks (${res.status})`);
  }
  return data.bookmarks || [];
}

export async function savedItemIds(module?: string): Promise<Map<string, string>> {
  const headers = await getAuthHeaders();
  const url = module
    ? `${API_URL}/bookmarks?idsOnly=1&module=${encodeURIComponent(module)}`
    : `${API_URL}/bookmarks?idsOnly=1`;
  const res = await fetch(url, {
    method: "GET",
    headers,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Failed to fetch bookmark IDs (${res.status})`);
  }
  const map = new Map<string, string>();
  if (Array.isArray(data.itemIds)) {
    for (const item of data.itemIds) {
      if (item && item.itemId) {
        map.set(item.itemId, item.id);
      }
    }
  }
  return map;
}

export async function saveBookmark(module: string, itemId: string, note?: string): Promise<BookmarkItem> {
  const headers = await getAuthHeaders();
  const payload: { module: string; itemId: string; note?: string } = { module, itemId };
  if (note !== undefined && note !== null) {
    payload.note = note;
  }
  const res = await fetch(`${API_URL}/bookmarks`, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Failed to save bookmark (${res.status})`);
  }
  notifyBookmarksUpdated();
  return data.bookmark;
}

export async function removeBookmarkOfItem(module: string, itemId: string): Promise<boolean> {
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_URL}/bookmarks/item`, {
    method: "DELETE",
    headers,
    body: JSON.stringify({ module, itemId }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Failed to delete bookmark (${res.status})`);
  }
  notifyBookmarksUpdated();
  return true;
}

export async function removeBookmark(id: string): Promise<boolean> {
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_URL}/bookmarks/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Failed to remove bookmark (${res.status})`);
  }
  notifyBookmarksUpdated();
  return true;
}

export async function setBookmarkNote(id: string, note: string): Promise<BookmarkItem | null> {
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_URL}/bookmarks/${encodeURIComponent(id)}/note`, {
    method: "PUT",
    headers,
    body: JSON.stringify({ note }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Failed to update note (${res.status})`);
  }
  notifyBookmarksUpdated();
  return data.bookmark || null;
}

export async function addGeneralNote(note: string): Promise<BookmarkItem> {
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_URL}/bookmarks/notes`, {
    method: "POST",
    headers,
    body: JSON.stringify({ note }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Failed to add general note (${res.status})`);
  }
  notifyBookmarksUpdated();
  return data.bookmark;
}

export function cleanupLegacyBookmarkStorage(): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      if (
        key.startsWith("note_policy_risk_") ||
        key.startsWith("note_market_dynamics_") ||
        key.startsWith("note_forward_outlook_") ||
        key.startsWith("note_competitive_") ||
        key.startsWith("sustainability_notes_") ||
        key.startsWith("sustainability_bookmarks_") ||
        key === "user_general_notes"
      ) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      localStorage.removeItem(key);
    }
  } catch {
    // Ignore localStorage errors (e.g. security disabled)
  }
}
