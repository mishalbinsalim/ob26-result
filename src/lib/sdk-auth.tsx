/**
 * Sole module that imports @tenminuteschool/auth-react: popup login, logout,
 * the popup callback relay, and token handoff from the 10MS app
 * (?token= / ?tenms_token=).
 */
import { TenMSAuth, TenMSAuthError, type UserInfo } from "@tenminuteschool/auth-react";
import { getTenmsClientId, setTenmsUser, type TenmsUser } from "@/lib/tenms-auth";

// Must be registered (exactly, per origin) as a redirect URI for the client ID.
export const TENMS_CALLBACK_PATH = "/auth/callback";

let tenmsAuth: TenMSAuth | null = null;

function getTenmsAuth(): TenMSAuth | null {
  if (typeof window === "undefined") return null;
  const clientId = getTenmsClientId();
  if (!clientId) return null;
  tenmsAuth ??= new TenMSAuth({
    clientId,
    storage: "localStorage",
    redirectUri: `${window.location.origin}${TENMS_CALLBACK_PATH}`,
  });
  return tenmsAuth;
}

// OAuth userinfo `sub` and the handoff's `/user/me` id are the same 10MS user id,
// so both login paths store the same `external_user_id`.
function toUser(user: UserInfo): TenmsUser {
  return {
    id: user.sub,
    name: user.name,
    phone: user.phone,
    email: user.email,
  };
}

function loginErrorMessage(err: unknown): string {
  if (err instanceof TenMSAuthError) {
    if (err.code === "popup_blocked") return "Popup blocked. Allow popups and try again.";
    if (err.code === "popup_closed") return "Login window closed.";
  }
  return "লগইন সম্পন্ন হয়নি। আবার চেষ্টা করো।";
}

/**
 * Opens the 10MS login popup and resolves with the signed-in student.
 * Call it directly from a click handler: anything awaited before it loses the
 * user gesture and the browser blocks the popup.
 */
export async function loginWithTenms(): Promise<TenmsUser> {
  const auth = getTenmsAuth();
  if (!auth) throw new Error("10MS login is not configured yet.");

  try {
    const response = await auth.loginWithPopup();
    const session = await auth.handleLoginSuccess(response);
    const user = toUser(session.user);
    setTenmsUser(user);
    return user;
  } catch (err) {
    console.error("[tenms] popup login failed:", err);
    throw new Error(loginErrorMessage(err));
  }
}

/**
 * Clears the app and SDK sessions. The SDK revokes only sessions created by the
 * popup login; a 10MS app token is left valid so the user stays logged in there.
 */
export async function logoutTenms(): Promise<void> {
  setTenmsUser(null);
  try {
    await getTenmsAuth()?.logout();
  } catch (err) {
    console.error("[tenms] logout failed:", err);
  }
}

/**
 * Run on the popup callback page: constructing the SDK client inside the popup
 * relays ?code= to the opener before anything can alter the URL.
 */
export function relayTenmsPopupCallback(): void {
  getTenmsAuth();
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
      const auth = getTenmsAuth();
      if (!auth) {
        console.error("[tenms] VITE_TENMS_CLIENT_ID is not set; token handoff skipped.");
        return null;
      }

      const session = await auth.handleTokenHandoff();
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
