"use client";

import { useState, type FormEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { MapPin, Phone, School, Send } from "lucide-react";
import type { WebsiteMainApi } from "@/components/sections/WebsiteDashboardDemo";
import DemoWebsiteButton from "@/components/sections/website-demo/DemoWebsiteButton";
import { SITE_CARD, SITE_CONTAINER, SITE_EASE } from "@/components/sections/website-demo/site-garden-theme";
import { SiteReveal } from "@/components/sections/website-demo/garden/SiteKit";
import { Bee } from "../motifs";
import { CONTACT } from "../pages-content";
import HoneycombPageHeader, { pageHeaderProps } from "./HoneycombPageHeader";

const ICONS = [MapPin, Phone, School] as const;
const FIELD =
  "mt-1.5 w-full rounded-2xl border-2 border-[var(--sf-ink)] bg-white px-4 py-3 text-[15px] font-semibold text-[var(--sf-ink)] placeholder:text-[var(--sf-soft)]/60 focus:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sf-clay)]/30";
const LABEL = "text-[13px] font-extrabold text-[var(--sf-ink)]";

/** Their Contact page. The form only thanks you here: nothing is sent from the demo. */
export default function HoneycombContactPage({ api }: { api: WebsiteMainApi }) {
  const reduce = useReducedMotion();
  const [sent, setSent] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSent(true);
  };

  return (
    <>
      <HoneycombPageHeader copy={CONTACT.header} {...pageHeaderProps(api)} />
      <section className={`${SITE_CONTAINER} pb-20 pt-4 @3xl/site:pb-28`}>
        <div className="grid gap-8 @4xl/site:grid-cols-[1.4fr_1fr] @4xl/site:gap-12">
          <SiteReveal>
            <div className={`${SITE_CARD} relative min-h-[420px] overflow-hidden p-6 @3xl/site:p-8`}>
              <AnimatePresence mode="wait" initial={false}>
                {sent ? (
                  <motion.div
                    key="thanks"
                    className="flex min-h-[360px] flex-col items-center justify-center text-center"
                    initial={reduce ? false : { opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.4, ease: SITE_EASE }}
                    role="status"
                  >
                    <motion.span
                      className="w-16"
                      initial={reduce ? false : { x: -80, y: 40, rotate: -25 }}
                      animate={{ x: 0, y: 0, rotate: 6 }}
                      transition={{ type: "spring", stiffness: 120, damping: 12 }}
                      aria-hidden="true"
                    >
                      <Bee className="h-auto w-full" />
                    </motion.span>
                    <p className="sf-display mt-5 text-[2rem] leading-none text-[var(--sf-ink)]">{CONTACT.thanks}</p>
                    <button
                      type="button"
                      onClick={() => setSent(false)}
                      className="mt-6 cursor-pointer rounded-md text-[14px] font-extrabold text-[var(--sf-soft)] underline decoration-[var(--sf-butter)] decoration-[3px] underline-offset-4 hover:text-[var(--sf-ink)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sf-clay)]/30"
                    >
                      Send another message
                    </button>
                  </motion.div>
                ) : (
                  <motion.form
                    key="form"
                    onSubmit={onSubmit}
                    className="grid gap-4 @2xl/site:grid-cols-2"
                    exit={reduce ? { opacity: 0 } : { opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    aria-label="Send us a message"
                  >
                    <label className={LABEL}>
                      First name
                      <input name="first" autoComplete="off" className={FIELD} required />
                    </label>
                    <label className={LABEL}>
                      Last name
                      <input name="last" autoComplete="off" className={FIELD} required />
                    </label>
                    <label className={`${LABEL} @2xl/site:col-span-2`}>
                      Email
                      <input name="email" type="email" autoComplete="off" className={FIELD} required />
                    </label>
                    <label className={`${LABEL} @2xl/site:col-span-2`}>
                      Write a message
                      <textarea name="message" rows={5} className={`${FIELD} resize-none`} required />
                    </label>
                    <div className="@2xl/site:col-span-2">
                      <DemoWebsiteButton variant="primary" type="submit" className="!h-12 !px-7">
                        Submit
                        <Send className="h-4 w-4" strokeWidth={2.6} aria-hidden />
                      </DemoWebsiteButton>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </SiteReveal>

          <SiteReveal delay={0.1}>
            <ul className="flex flex-col gap-4">
              {CONTACT.details.map((d, i) => {
                const Icon = ICONS[i % ICONS.length];
                return (
                  <li
                    key={d.label}
                    className="flex items-center gap-4 rounded-[22px] border-2 border-[var(--sf-ink)] bg-[var(--sf-butter)] p-4 shadow-[0_4px_0_0_var(--sf-ink)]"
                    style={{ rotate: i % 2 ? "0.8deg" : "-0.8deg" }}
                  >
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white ring-2 ring-[var(--sf-ink)]">
                      <Icon className="h-5 w-5 text-[var(--sf-ink)]" strokeWidth={2.3} aria-hidden />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[12px] font-extrabold uppercase tracking-[0.16em] text-[var(--sf-ink)]/65">{d.label}</span>
                      <span className="block text-[16px] font-extrabold text-[var(--sf-ink)]">{d.value}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </SiteReveal>
        </div>
      </section>
    </>
  );
}
