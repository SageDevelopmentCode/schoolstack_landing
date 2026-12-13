"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowDown, Users } from "lucide-react";
import type { WebsiteMainApi } from "@/components/sections/WebsiteDashboardDemo";
import DemoWebsiteButton from "@/components/sections/website-demo/DemoWebsiteButton";
import { SITE_BODY, SITE_CONTAINER, SITE_EASE } from "@/components/sections/website-demo/site-garden-theme";
import { SiteReveal } from "@/components/sections/website-demo/garden/SiteKit";
import { Bee, HexShape } from "../motifs";
import { ENROLLMENT } from "../pages-content";
import HoneycombPageHeader, { pageHeaderProps } from "./HoneycombPageHeader";

/** Their Enrollment page: the two steps, with the questionnaire right below. */
export default function HoneycombEnrollmentPage({ api }: { api: WebsiteMainApi }) {
  const reduce = useReducedMotion();
  const [first, second] = ENROLLMENT.steps;

  return (
    <>
      <HoneycombPageHeader copy={ENROLLMENT.header} {...pageHeaderProps(api)} />
      <section className={`${SITE_CONTAINER} pb-20 pt-6 @3xl/site:pb-24`} aria-label="Enrollment steps">
        <ol className="relative grid gap-8 @4xl/site:grid-cols-2 @4xl/site:gap-12">
          {/* A bee flying between the two steps (wide frames). */}
          <motion.span
            className="pointer-events-none absolute left-[46%] top-[30%] z-10 hidden w-12 @4xl/site:block"
            animate={reduce ? undefined : { x: [0, 60, 0], y: [0, -14, 0], rotate: [0, 10, 0] }}
            transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
            aria-hidden="true"
          >
            <Bee className="h-auto w-full" />
          </motion.span>

          {[first, second].map((step, i) => (
            <SiteReveal as="li" key={step.title} delay={i * 0.12}>
              <div
                className={`relative h-full rounded-[28px] border-2 border-[var(--sf-ink)] p-6 shadow-[0_6px_0_0_var(--sf-ink)] @3xl/site:p-8 ${
                  i === 0 ? "bg-[var(--sf-butter)]" : "bg-white"
                }`}
                style={{ rotate: i === 0 ? "-1deg" : "1deg" }}
              >
                <span className="relative flex h-[62px] w-[70px] items-center justify-center" aria-hidden="true">
                  <HexShape className="absolute inset-0 h-full w-full" fill={i === 0 ? "#ffffff" : "var(--sf-butter)"} strokeWidth={2.4} />
                  <span className="sf-display relative text-[1.6rem] leading-none text-[var(--sf-ink)]">{i + 1}</span>
                </span>
                <p className="mt-4 text-[12px] font-extrabold uppercase tracking-[0.18em] text-[var(--sf-clay-deep)]">Step {i + 1}</p>
                <h2 className="sf-display mt-1 text-balance text-[1.7rem] leading-[1.02] text-[var(--sf-ink)] @3xl/site:text-[2rem]">{step.title}</h2>
                <p className={`${SITE_BODY} mt-4 !text-[var(--sf-ink)]/80`}>{step.body}</p>
                {"cta" in step && step.cta ? (
                  <DemoWebsiteButton variant="primary" className="mt-6 !h-12 !px-6" onClick={api.scrollToForm}>
                    {step.cta}
                    <ArrowDown className="h-4 w-4" strokeWidth={2.6} aria-hidden />
                  </DemoWebsiteButton>
                ) : null}
                {"note" in step && step.note ? (
                  <motion.p
                    className="mt-6 flex items-start gap-2.5 rounded-[18px] border-2 border-dashed border-[var(--sf-ink)]/30 bg-[var(--sf-cream)] p-4 text-[14px] font-semibold leading-relaxed text-[var(--sf-soft)]"
                    initial={reduce ? false : { opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.3, duration: 0.6, ease: SITE_EASE }}
                  >
                    <Users className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.4} aria-hidden />
                    {step.note}
                  </motion.p>
                ) : null}
              </div>
            </SiteReveal>
          ))}
        </ol>
      </section>
    </>
  );
}
