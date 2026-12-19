import { notFound } from "next/navigation";
import GardenRoot from "@/components/garden/GardenRoot";
import RecapPrintToolbar from "@/components/demo/recaps/RecapPrintToolbar";
import { RECAP_PAGES } from "@/components/demo/recaps/pages";
import { DEMO_ROUTES } from "@/data/school-demos/demo-routes";

// Only tours that end on a meeting recap have this page.
export const dynamicParams = false;

function recapSlugs(): string[] {
  return Object.entries(DEMO_ROUTES)
    .filter(([, demo]) => demo.steps.some((step) => step.preview === "recap") && RECAP_PAGES[demo.config.slug])
    .map(([slug]) => slug);
}

export function generateStaticParams() {
  return recapSlugs().map((slug) => ({ slug }));
}

/** CSS for the PDF: US Letter, backgrounds kept, only the recap printed. */
const PRINT_CSS = `
  .recap-print-area { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  @page { size: Letter; margin: 0.3in 0; background: #F7F1E7; }
  @media print {
    html, body { background: #F7F1E7 !important; }
    body * { visibility: hidden; }
    .recap-print-area, .recap-print-area * { visibility: visible; }
    .recap-print-toolbar { display: none !important; }
    /* 90% so the recap fits three pages; the wider layout also wraps less. */
    .recap-print-area { zoom: 0.9; max-width: none; width: calc(8.5in / 0.9); }
  }
`;

/**
 * The meeting recap as a print-ready page, the source of its PDF (`npm run export:recap-pdf`,
 * and the Save as PDF button). Letter width, so the recap lays out as it does on a desktop.
 */
export default async function DemoRecapPrintPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const demo = DEMO_ROUTES[slug];
  const Recap = demo && recapSlugs().includes(slug) ? RECAP_PAGES[demo.config.slug] : undefined;
  if (!Recap) notFound();

  return (
    <GardenRoot className="min-h-screen bg-[var(--sf-cream)]">
      <style>{PRINT_CSS}</style>
      <RecapPrintToolbar />
      <div className="recap-print-area mx-auto w-full max-w-[8.5in] bg-[var(--sf-cream)] font-[family-name:var(--font-sf-body)] text-[var(--sf-ink)]">
        <Recap print />
      </div>
    </GardenRoot>
  );
}
