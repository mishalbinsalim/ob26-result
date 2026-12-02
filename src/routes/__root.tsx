import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function searchHasHandoffToken(search: unknown): boolean {
  if (typeof search === "string") {
    const raw = search.startsWith("?") ? search.slice(1) : search;
    const params = new URLSearchParams(raw);
    return params.has("token") || params.has("tenms_token");
  }
  if (search && typeof search === "object") {
    const obj = search as Record<string, unknown>;
    return (
      (obj.token != null && String(obj.token).length > 0) ||
      (obj.tenms_token != null && String(obj.tenms_token).length > 0)
    );
  }
  return false;
}

function stripHandoffParams(search: unknown): Record<string, unknown> {
  const next: Record<string, unknown> = {};
  if (typeof search === "string") {
    const raw = search.startsWith("?") ? search.slice(1) : search;
    new URLSearchParams(raw).forEach((value, key) => {
      if (key !== "token" && key !== "tenms_token") next[key] = value;
    });
    return next;
  }
  if (search && typeof search === "object") {
    for (const [key, value] of Object.entries(search as Record<string, unknown>)) {
      if (key === "token" || key === "tenms_token") continue;
      if (value !== undefined) next[key] = value;
    }
  }
  return next;
}

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Lovable App" },
      { name: "description", content: "Lovable Generated Project" },
      { name: "author", content: "Lovable" },
      { property: "og:title", content: "Lovable App" },
      { property: "og:description", content: "Lovable Generated Project" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@Lovable" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Anek+Bangla:wght@400;500;600;700&family=Poppins:wght@400;500;600;700&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function HandoffGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const location = useRouterState({ select: (s) => s.location });
  const needsHandoff = searchHasHandoffToken(location.search);
  const [ready, setReady] = useState(!needsHandoff);

  useEffect(() => {
    if (!needsHandoff) {
      setReady(true);
      return;
    }

    let cancelled = false;

    (async () => {
      const { completeTokenHandoff } = await import("@/lib/sdk-auth");
      await completeTokenHandoff();
      if (cancelled) return;

      await router.navigate({
        to: location.pathname,
        search: stripHandoffParams(location.search),
        replace: true,
      });

      if (!cancelled) setReady(true);
    })();

    return () => {
      cancelled = true;
    };
    // Run once when a handoff token is present in the initial search.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional one-shot gate
  }, [needsHandoff]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <p className="bn text-sm text-muted-foreground">লগইন সম্পন্ন হচ্ছে...</p>
      </div>
    );
  }

  return children;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <HandoffGate>
        {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
        <Outlet />
      </HandoffGate>
    </QueryClientProvider>
  );
}
