/**
 * The app's 10 Minute School session (who is logged in). SDK-free so any page can
 * read it cheaply; login/logout/handoff live in `@/lib/sdk-auth`.
 *
 * Set in `.env` (public, client-side): VITE_TENMS_CLIENT_ID=<client id>
 */
import { useEffect, useState } from "react";

/**
 * Bracket access so Vite does not statically replace + dead-code-eliminate the
 * login paths when VITE_TENMS_CLIENT_ID is unset at build time.
 */
export function getTenmsClientId(): string {
  const value = (import.meta.env as ImportMetaEnv & Record<string, string | undefined>)[
    "VITE_TENMS_CLIENT_ID"
  ];
  return typeof value === "string" ? value.trim() : "";
}

export const isTenmsAuthConfigured = () => Boolean(getTenmsClientId());

export type TenmsUser = {
  id: string;
  name?: string;
  phone?: string;
  email?: string;
};

const STORAGE_KEY = "tenms.session";
const EVENT = "tenms-session-change";

export function getTenmsUser(): TenmsUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as TenmsUser) : null;
  } catch {
    return null;
  }
}

export function setTenmsUser(user: TenmsUser | null) {
  if (typeof window === "undefined") return;
  if (user) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  else window.localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event(EVENT));
}

export function useTenmsUser() {
  const [user, setUser] = useState<TenmsUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => setUser(getTenmsUser());
    sync();
    setReady(true);
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return { user, ready };
}
