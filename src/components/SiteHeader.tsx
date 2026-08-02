import { Link } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";
import { Images } from "lucide-react";

export function SiteHeader({ showGallery = true }: { showGallery?: boolean }) {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-card">
      <div className="mx-auto flex h-16 max-w-5xl items-center gap-3 px-6">
        <Link to="/" className="inline-flex items-center">
          <Logo height={30} className="hidden sm:inline-flex" />
          <Logo height={24} className="sm:hidden" />
        </Link>
        {showGallery && (
        <Link
          to="/gallery"
          className="ml-auto inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-text-1 transition hover:border-primary hover:bg-primary-container hover:text-on-primary-container"
          activeProps={{
            className:
              "ml-auto inline-flex items-center gap-2 rounded-full border border-primary bg-primary-container px-4 py-2 text-sm font-semibold text-on-primary-container",
          }}
        >
          <Images className="h-4 w-4" aria-hidden />
          Certificate Gallery
        </Link>
        )}
      </div>
    </header>
  );
}