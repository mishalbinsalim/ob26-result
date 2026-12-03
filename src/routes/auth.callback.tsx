import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { relayTenmsPopupCallback } from "@/lib/sdk-auth";

export const Route = createFileRoute("/auth/callback")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Signing you in | 10 Minute School" },
      { name: "description", content: "Completing your 10 Minute School sign-in." },
      { property: "og:title", content: "Signing you in | 10 Minute School" },
      { property: "og:description", content: "Completing your 10 Minute School sign-in." },
    ],
  }),
  component: AuthCallback,
});

// The opener's SDK reads ?code= from this popup, exchanges it and closes the popup,
// so this page must not close itself or touch the URL.
function AuthCallback() {
  const [message, setMessage] = useState("লগইন সম্পন্ন হচ্ছে...");

  useEffect(() => {
    relayTenmsPopupCallback();
    if (!window.opener) setMessage("লগইন সম্পন্ন হয়নি। আবার চেষ্টা করো।");
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6">
      <p className="bn text-sm text-text-2">{message}</p>
    </main>
  );
}
