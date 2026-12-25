import type { MouseEvent } from "react";
import { API_URL } from "../constants";
import { supabase } from "./supabase";

export function getCustomSourceId(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname !== "custom-source.invalid") return null;
    const firstPart = parsed.pathname.split("/").filter(Boolean)[0];
    return firstPart || null;
  } catch {
    return null;
  }
}

export async function openCustomSourceDocument(sourceId: string): Promise<boolean> {
  const win = window.open("about:blank", "_blank");
  try {
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();
    if (error || !session || !session.access_token) {
      throw new Error("Could not open the document");
    }
    const res = await fetch(`${API_URL}/custom-source/open/${encodeURIComponent(sourceId)}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Could not open the document");
    const href = data.url || (data.path ? `${API_URL}${data.path}` : "");
    if (!href) throw new Error("Could not open the document");
    if (win) {
      win.opener = null;
      win.location.href = href;
    } else {
      window.open(href, "_blank", "noopener");
    }
    return true;
  } catch (e) {
    if (win) win.close();
    console.error("[custom-source open document]", e);
    return false;
  }
}

function showCustomSourceErrorToast(): void {
  const existing = document.getElementById("custom-source-error-toast");
  if (existing) existing.remove();

  const el = document.createElement("div");
  el.id = "custom-source-error-toast";
  el.setAttribute("role", "alert");
  el.textContent = "Could not open the document";
  el.className =
    "fixed bottom-5 right-5 z-[9999] px-3.5 py-2 rounded-[6px] bg-zinc-900 text-white text-[12px] font-medium shadow-lg";
  document.body.appendChild(el);

  window.setTimeout(() => {
    el.remove();
  }, 3500);
}

export function handleCustomSourceLinkClick(
  e: MouseEvent<HTMLAnchorElement>,
  rawUrl?: string | null
): boolean {
  const sourceId = getCustomSourceId(rawUrl);
  if (!sourceId) return false;
  e.preventDefault();
  void openCustomSourceDocument(sourceId).then((ok) => {
    if (!ok) showCustomSourceErrorToast();
  });
  return true;
}
