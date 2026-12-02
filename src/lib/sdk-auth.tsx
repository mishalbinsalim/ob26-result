/**
 * Sole module that imports @tenminuteschool/auth-react.
 * Token handoff for links opened from the 10MS app (?token= / ?tenms_token=).
 */
import { TenMSAuth, type UserInfo } from "@tenminuteschool/auth-react";
import { setTenmsUser, type TenmsUser } from "@/lib/tenms-auth";

/**
 * Bracket access so Vite does not statically replace + dead-code-eliminate the
 * handoff path when VITE_TENMS_CLIENT_ID is unset at build time.
 */
function readClientId(): string {
  const value = (import.meta.env as ImportMetaEnv & Record<string, string | undefined>)[
    "VITE_TENMS_CLIENT_ID"
  ];
  return typeof value === "string" ? value.trim() : "";
}

let tenmsAuth: TenMSAuth | null = null;

function getTenmsAuth(clientId: string): TenMSAuth {
  if (!tenmsAuth) {
    tenmsAuth = new TenMSAuth({
      clientId,
      storage: "localStorage",
      redirectUri:
        typeof window !== "undefined" ? `${window.location.origin}/auth/callback` : undefined,
    });
  }
  return tenmsAuth;
}

function toUser(user: UserInfo): TenmsUser {
  return {
    id: user.sub,
    name: user.name,
    phone: user.phone,
    email: user.email,
  };
}

/** In-flight handoff so React Strict Mode / repeated calls share one run. */
let handoffPromise: Promise<TenmsUser | null> | null = null;

/**
 * Reads ?token= / ?tenms_token=, validates with 10MS, stores the app session.
 * Returns null when there is no handoff param or validation fails.
 */
export async function completeTokenHandoff(): Promise<TenmsUser | null> {
  if (handoffPromise) return handoffPromise;

  handoffPromise = (async () => {
    try {
      const clientId = readClientId();
      if (!clientId) {
        console.error("[tenms] VITE_TENMS_CLIENT_ID is not set; token handoff skipped.");
        return null;
      }

      const session = await getTenmsAuth(clientId).handleTokenHandoff();
      if (!session) return null;

      const user = toUser(session.user);
      setTenmsUser(user);
      return user;
    } catch (err) {
      console.error("[tenms] token handoff failed:", err);
      return null;
    }
  })();

  return handoffPromise;
}
