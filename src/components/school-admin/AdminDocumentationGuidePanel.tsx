"use client";

import { useState } from "react";
import { ArrowUpRight, ExternalLink } from "lucide-react";
import { GDialog } from "@/components/school-parent/garden/GDialog";
import GSidePanel from "@/components/school-parent/garden/GSidePanel";
import { gBtnOutlineSm } from "@/components/school-parent/garden/ui";
import { HelpShotFigure, HelpShotZoomImage } from "@/components/school-admin/help-center/HelpShot";
import type { AdminDocGuide } from "@/lib/school-admin/admin-documentation";
import type { HelpShot } from "@/lib/school-admin/help-center/shots";
import type { ParentThemeTokens } from "@/lib/organization-settings/parent-theme";

const noop = () => {};

type AdminDocumentationGuidePanelProps = {
  theme: ParentThemeTokens;
  guide: AdminDocGuide | null;
  open: boolean;
  onClose: () => void;
};

/**
 * One guide's steps in a Garden drawer. Shared by the How-to guides page and
 * the Dashboard's Guides tab. Mount it outside ParentGardenFrame.
 */
export default function AdminDocumentationGuidePanel({
  theme,
  guide,
  open,
  onClose,
}: AdminDocumentationGuidePanelProps) {
  const [zoomed, setZoomed] = useState<HelpShot | null>(null);
  const hasWebShot = guide?.steps.some((step) => step.shot?.platform === "web") ?? false;
  const platformLabel = guide?.platform === "mobile" ? "Mobile app" : "Web portal";

  return (
    <>
      <GSidePanel
        theme={theme}
        open={open && guide != null}
        // While a screenshot is enlarged, Escape closes only the zoom dialog.
        onClose={zoomed ? noop : onClose}
        title={guide?.title ?? "Guide"}
        kicker={guide ? `${platformLabel} · ${guide.category}` : undefined}
        subtitle={guide?.summary}
        size={hasWebShot ? "xl" : "md"}
        testId="admin-guide-panel"
        panelId="admin-guide-panel"
        closeLabel="Close guide"
      >
        {guide ? (
          <ol className="m-0 flex list-none flex-col gap-6 p-0" aria-label={`Steps for ${guide.title}`}>
            {guide.steps.map((step, index) => (
              <li key={`${guide.id}-${index}`} className="flex gap-3.5" data-testid="admin-guide-step">
                <span
                  className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--sf-accent-wash)] text-[13px] font-extrabold tabular-nums text-[var(--sf-clay-deep)] ring-1 ring-[var(--sf-clay)]/25"
                  aria-hidden
                >
                  {index + 1}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <h3 className="m-0 text-[15px] font-extrabold leading-snug text-[var(--sf-ink)]">
                    <span className="sr-only">Step {index + 1}: </span>
                    {step.title}
                  </h3>
                  <p className="m-0 text-[13.5px] leading-relaxed text-[var(--sf-ink)]/72">{step.description}</p>
                  {step.shot ? (
                    <div className="mt-1">
                      <HelpShotFigure shot={step.shot} onZoom={setZoomed} />
                    </div>
                  ) : null}
                  {step.action ? (
                    <a
                      href={step.action.href}
                      target="_blank"
                      rel={step.action.external ? "noopener noreferrer" : undefined}
                      className={`${gBtnOutlineSm} mt-1 self-start !px-3.5 !py-2 !text-[13px]`}
                    >
                      {step.action.label}
                      {step.action.external ? (
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                      ) : (
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
                      )}
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        ) : null}
      </GSidePanel>
      <GDialog
        theme={theme}
        open={zoomed != null}
        onClose={() => setZoomed(null)}
        title={zoomed?.caption ?? "Screenshot"}
        size={zoomed?.platform === "mobile" ? "lg" : "2xl"}
        data-testid="admin-guide-shot-zoom"
      >
        {zoomed ? <HelpShotZoomImage shot={zoomed} /> : null}
      </GDialog>
    </>
  );
}
