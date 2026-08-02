import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Images } from "lucide-react";
import { toPng } from "html-to-image";
import { supabase } from "@/integrations/supabase/client";
import { Certificate } from "@/components/Certificate";
import { Logo } from "@/components/Logo";

type CertSearch = {
  name: string;
  school: string;
  exam: string;
  position: number;
  marks: string;
  cls?: string;
  view?: number;
  fcls?: string;
  fq?: string;
};

type GalleryRow = {
  id: string;
  certificate_name: string;
  school_name: string;
  exam_name: string;
  class_name: string | null;
  class_position: number;
  total_marks: number;
  created_at: string;
};

export const Route = createFileRoute("/certificate")({
  validateSearch: (search: Record<string, unknown>): CertSearch => ({
    name: String(search.name ?? ""),
    school: String(search.school ?? ""),
    exam: String(search.exam ?? ""),
    position: Number(search.position ?? 1),
    marks: String(search.marks ?? ""),
    cls: search.cls ? String(search.cls) : undefined,
    view: search.view ? Number(search.view) : undefined,
    fcls: search.fcls ? String(search.fcls) : undefined,
    fq: search.fq ? String(search.fq) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Your Certificate | 10 Minute School" },
      {
        name: "description",
        content:
          "View and download your personalised 10 Minute School result achievement certificate as a PDF.",
      },
      { property: "og:title", content: "Your Certificate | 10 Minute School" },
      {
        property: "og:description",
        content: "Download your personalised 10 Minute School achievement certificate as a PDF.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CertificatePage,
});

function CertificatePage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/certificate" });
  const certRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [viewRows, setViewRows] = useState<GalleryRow[]>([]);
  const [viewLoading, setViewLoading] = useState(false);

  useEffect(() => {
    if (!search.view) return;
    setViewLoading(true);
    supabase
      .from("result_submissions")
      .select(
        "id,certificate_name,school_name,exam_name,class_name,class_position,total_marks,created_at",
      )
      .order("created_at", { ascending: false })
      .limit(300)
      .then(({ data }) => {
        setViewRows((data as GalleryRow[]) ?? []);
        setViewLoading(false);
      });
  }, [search.view]);

  const currentIndex = useMemo(() => {
    if (!search.view) return -1;
    return viewRows.findIndex(
      (r) =>
        r.certificate_name === search.name &&
        r.school_name === search.school &&
        r.exam_name === search.exam &&
        r.class_position === search.position &&
        String(r.total_marks) === search.marks &&
        (r.class_name ?? undefined) === search.cls,
    );
  }, [viewRows, search]);

  const prevRow = viewRows[currentIndex - 1];
  const nextRow = viewRows[currentIndex + 1];

  function navigateTo(row: GalleryRow) {
    navigate({
      to: "/certificate",
      search: {
        name: row.certificate_name,
        school: row.school_name,
        exam: row.exam_name,
        position: row.class_position,
        marks: String(row.total_marks),
        cls: row.class_name ?? undefined,
        view: 1,
        fcls: search.fcls,
        fq: search.fq,
      },
    });
  }

  async function downloadPdf() {
    if (!certRef.current) return;
    setBusy(true);
    try {
      const dataUrl = await toPng(certRef.current, { pixelRatio: 3, cacheBust: true });
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
      const w = pdf.internal.pageSize.getWidth();
      const h = pdf.internal.pageSize.getHeight();
      pdf.addImage(dataUrl, "PNG", 0, 0, w, h);
      pdf.save(
        `10ms-certificate-${(search.name || "student").trim().replace(/\s+/g, "-").toLowerCase()}.pdf`,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b border-border bg-card">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-3 px-6">
          <Link to="/" className="inline-flex items-center">
            <Logo height={30} className="hidden sm:inline-flex" />
            <Logo height={24} className="sm:hidden" />
          </Link>
          <Link
            to="/gallery"
            className="ml-auto inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-text-1 transition hover:border-primary hover:bg-primary-container hover:text-on-primary-container"
          >
            {search.view ? (
              <ArrowLeft className="h-4 w-4" aria-hidden />
            ) : (
              <Images className="h-4 w-4" aria-hidden />
            )}
            {search.view ? "গ্যালারিতে ফিরে যাও" : "Certificate Gallery"}
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-xl px-6 py-10">
        <h1 className="bn mb-6 text-center text-2xl font-semibold">
          {search.view ? "তোমার বন্ধুদের সার্টিফিকেট" : "তোমার সার্টিফিকেট"}
        </h1>
        <div className="overflow-hidden rounded-2xl border border-border">
          <Certificate
            ref={certRef}
            data={{
              studentName: search.name,
              schoolName: search.school,
              examName: search.exam,
              position: search.position,
              totalMarks: search.marks,
              className: search.cls,
            }}
          />
        </div>
        {!search.view ? (
          <div className="mt-6 flex justify-center">
            <button
              onClick={downloadPdf}
              disabled={busy}
              className="rounded-full bg-primary px-7 py-4 text-base font-semibold text-primary-foreground transition hover:bg-primary-deep disabled:bg-border disabled:text-muted-foreground"
            >
              {busy ? "তৈরি হচ্ছে..." : "Download PDF"}
            </button>
          </div>
        ) : (
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              onClick={() => prevRow && navigateTo(prevRow)}
              disabled={!prevRow || viewLoading}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-5 py-3 text-sm font-semibold text-text-1 transition hover:border-primary hover:bg-primary-container hover:text-on-primary-container disabled:opacity-50"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden />
              আগের
            </button>
            <button
              onClick={() => nextRow && navigateTo(nextRow)}
              disabled={!nextRow || viewLoading}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-5 py-3 text-sm font-semibold text-text-1 transition hover:border-primary hover:bg-primary-container hover:text-on-primary-container disabled:opacity-50"
            >
              পরের
              <ChevronRight className="h-4 w-4" aria-hidden />
            </button>
          </div>
        )}
      </section>
    </main>
  );
}