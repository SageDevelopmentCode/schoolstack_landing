"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Check, ChevronDown, Mail, MapPin, Menu, Phone, Plus, X } from "lucide-react";
import type { WebsiteChrome, WebsiteChromeApi } from "@/components/sections/WebsiteDashboardDemo";
import { CONTACT } from "./pages-content";
import { MatPhoto, MmButton, Reveal, Scripture } from "./kit";
import { AccreditedSeal, GoldSailboat, Waves } from "./motifs";
import { MM_BODY, MM_CONTAINER, MM_DISPLAY, MM_EASE, MM_EYEBROW, MM_SCOPE_CLASS, MM_SCOPE_STYLE, MM_SECTION } from "./skin";

/**
 * Micah's own nav, application form, FAQ, footer and floating CTA, swapped into the shared
 * shell through its `chrome` slots. They keep the shell's behavior (page nav, the form ref the
 * tour scrolls to) in the Impact Report's look.
 */

type NavProps = Pick<WebsiteChromeApi, "config" | "activeNav" | "onNavLinkClick" | "onCtaClick" | "scrollToTop" | "isWide">;

/** The top bar: logo, spaced-caps links with a gold underline, and Apply. */
export function MicahNav({ config, activeNav, onNavLinkClick, onCtaClick, scrollToTop, isWide, elevated = false }: NavProps & { elevated?: boolean }) {
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const links = config.hero.navLinks;
  return (
    <div
      className={`relative flex h-[68px] items-center justify-between gap-4 rounded-[4px] bg-white/95 px-4 backdrop-blur @3xl/site:px-6 ${
        elevated ? "shadow-[0_14px_40px_-20px_rgba(19,40,64,0.5)]" : "border-b border-[var(--mm-line)]"
      }`}
    >
      <button type="button" onClick={scrollToTop} className="relative h-11 w-[150px] shrink-0 cursor-pointer" aria-label={`${config.schoolName} home`}>
        <Image src={config.logo.src} alt={config.schoolName} fill sizes="150px" className="object-contain object-left" />
      </button>

      {isWide ? (
        <nav aria-label="Site" className="flex items-center gap-1">
          {links.map((label, i) => {
            const active = i === activeNav;
            return (
              <button
                key={label}
                type="button"
                onClick={() => onNavLinkClick(i)}
                aria-current={active ? "page" : undefined}
                className={`relative cursor-pointer px-2.5 py-2 text-[11.5px] font-bold uppercase tracking-[0.18em] transition-colors ${
                  active ? "text-[var(--mm-navy)]" : "text-[var(--mm-ink)]/65 hover:text-[var(--mm-navy)]"
                }`}
              >
                {label}
                <span
                  className={`absolute inset-x-2.5 -bottom-0.5 h-[3px] origin-left bg-[var(--mm-gold)] transition-transform duration-300 ${active ? "scale-x-100" : "scale-x-0"}`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </nav>
      ) : null}

      <div className="flex items-center gap-2">
        <MmButton tone="navy" className="!h-10 !px-4 !text-[11px]" onClick={onCtaClick}>
          {config.hero.navCta}
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.6} aria-hidden />
        </MmButton>
        {!isWide ? (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label="Menu"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-[3px] border-[1.5px] border-[var(--mm-navy)] text-[var(--mm-navy)]"
          >
            {open ? <X className="h-4 w-4" strokeWidth={2.4} aria-hidden /> : <Menu className="h-4 w-4" strokeWidth={2.4} aria-hidden />}
          </button>
        ) : null}
      </div>

      <AnimatePresence>
        {open && !isWide ? (
          <motion.nav
            aria-label="Site"
            className="absolute inset-x-0 top-[calc(100%+8px)] z-50 rounded-[4px] bg-[var(--mm-navy)] p-3 shadow-[0_24px_50px_-20px_rgba(19,40,64,0.7)]"
            initial={reduce ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
          >
            {links.map((label, i) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  setOpen(false);
                  onNavLinkClick(i);
                }}
                className={`flex w-full cursor-pointer items-center justify-between border-b border-white/10 px-3 py-3 text-left last:border-b-0 ${MM_DISPLAY} text-[26px] ${
                  i === activeNav ? "text-[var(--mm-gold)]" : "text-white"
                }`}
              >
                {label}
                <span className={`${MM_EYEBROW} !text-[10px] text-white/50`}>{String(i + 1).padStart(2, "0")}</span>
              </button>
            ))}
          </motion.nav>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

const FIELD =
  "h-12 w-full border-0 border-b-[1.5px] border-[var(--mm-navy)]/35 bg-transparent px-0 text-[16px] text-[var(--mm-ink)] placeholder:text-[var(--mm-soft)] transition-colors focus:border-[var(--mm-navy)] focus:outline-none focus:ring-0";

function Select({ value, onChange, label, options }: { value: string; onChange: (v: string) => void; label: string; options: { value: string; label: string }[] }) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        aria-label={label}
        className={`${FIELD} cursor-pointer appearance-none pr-8 ${value ? "" : "text-[var(--mm-soft)]"}`}
      >
        <option value="" disabled>
          {label}
        </option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-1 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--mm-navy)]" strokeWidth={2.4} aria-hidden />
    </div>
  );
}

const NEXT_STEPS = [
  { title: "Apply online", body: "A few minutes, any hour. No packet to request by email." },
  { title: "Visit Micah's", body: "See a school day at 900 Crawford Street and meet the teachers." },
  { title: "Enroll online", body: "Forms, the agreement and the first payment in one checklist." },
];

/** The application: a harbor panel with "what happens next", and an underlined-field form card. */
export function MicahEnroll({ config, formRef }: WebsiteChromeApi) {
  const form = config.form;
  const reduce = useReducedMotion();
  const [data, setData] = useState({ name: "", email: "", student: "", grade: "", program: "", note: "" });
  const [sent, setSent] = useState(false);
  const set = (key: keyof typeof data) => (value: string) => setData((d) => ({ ...d, [key]: value }));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSent(true);
  };

  return (
    <section id="form" ref={formRef} className={`relative scroll-mt-[88px] overflow-hidden bg-[var(--mm-mist)] ${MM_SECTION}`}>
      <Waves className="pointer-events-none absolute -left-10 top-10 h-8 w-[420px] opacity-60" />
      <div className={`${MM_CONTAINER} relative grid gap-12 @5xl/site:grid-cols-[0.85fr_1.15fr] @5xl/site:gap-16`}>
        <Reveal>
          <p className={`${MM_EYEBROW} text-[var(--mm-navy)]`}>{form.eyebrow}</p>
          <h2 className={`${MM_DISPLAY} mt-3 text-[clamp(2.8rem,6cqw,4.4rem)] text-[var(--mm-navy)]`}>Step out of the boat with us.</h2>
          <p className={`${MM_BODY} mt-4`}>{form.description}</p>
          <ol className="mt-8 space-y-5">
            {NEXT_STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-5">
                <span className={`${MM_DISPLAY} text-[38px] leading-none text-[var(--mm-navy)]`}>0{i + 1}</span>
                <span className="border-l border-[var(--mm-navy)]/20 pl-5">
                  <span className="block text-[15px] font-bold text-[var(--mm-navy)]">{s.title}</span>
                  <span className="mt-1 block text-[14.5px] leading-relaxed text-[var(--mm-soft)]">{s.body}</span>
                </span>
              </li>
            ))}
          </ol>
          <div className="mt-10 hidden items-end gap-6 @3xl/site:flex">
            <MatPhoto src={form.sidebarImage} alt="" className="h-[170px] w-[220px] shrink-0" rotate={-2} />
            <Scripture text={form.sidebarQuote} className="pb-2" />
          </div>
        </Reveal>

        <Reveal delay={0.08}>
          <div id="form-card" className="scroll-mt-[96px] bg-white p-6 shadow-[0_30px_60px_-30px_rgba(19,40,64,0.45)] @3xl/site:p-10">
            <AnimatePresence mode="wait" initial={false}>
              {sent ? (
                <motion.div
                  key="sent"
                  className="flex min-h-[420px] flex-col items-center justify-center text-center"
                  initial={reduce ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease: MM_EASE }}
                >
                  <GoldSailboat className="h-24 w-20" />
                  <p className={`${MM_DISPLAY} mt-4 text-[44px] text-[var(--mm-navy)]`}>{form.successTitle}</p>
                  <p className={`${MM_BODY} mx-auto mt-2 max-w-[400px]`}>{form.successMessage}</p>
                </motion.div>
              ) : (
                <motion.form key="form" onSubmit={submit} className="grid gap-6" exit={reduce ? undefined : { opacity: 0 }}>
                  <div className="flex items-baseline justify-between gap-4">
                    <p className={`${MM_DISPLAY} text-[34px] text-[var(--mm-navy)]`}>{form.heading}</p>
                    <span className={`${MM_EYEBROW} hidden !text-[10px] text-[var(--mm-soft)] @3xl/site:inline`}>Takes 3 minutes</span>
                  </div>
                  <div className="grid gap-6 @2xl/site:grid-cols-2">
                    <input className={FIELD} placeholder="Your name" aria-label="Your name" value={data.name} onChange={(e) => set("name")(e.target.value)} required />
                    <input className={FIELD} type="email" placeholder="Email address" aria-label="Email address" value={data.email} onChange={(e) => set("email")(e.target.value)} required />
                    {form.studentFields ? (
                      <>
                        <input
                          className={FIELD}
                          placeholder={form.studentFields.namePlaceholder}
                          aria-label={form.studentFields.namePlaceholder}
                          value={data.student}
                          onChange={(e) => set("student")(e.target.value)}
                          required
                        />
                        <Select value={data.grade} onChange={set("grade")} label={form.studentFields.gradePlaceholder} options={form.studentFields.gradeOptions} />
                      </>
                    ) : null}
                  </div>
                  <Select value={data.program} onChange={set("program")} label="Select a program" options={form.programOptions} />
                  {form.noteField ? (
                    <label className="block">
                      <span className="block text-[13.5px] font-bold text-[var(--mm-navy)]">{form.noteField.label}</span>
                      <textarea
                        rows={3}
                        value={data.note}
                        onChange={(e) => set("note")(e.target.value)}
                        placeholder={form.noteField.placeholder}
                        className="mt-2 w-full resize-none border-[1.5px] border-[var(--mm-navy)]/25 bg-[var(--mm-paper)] p-3 text-[15px] text-[var(--mm-ink)] placeholder:text-[var(--mm-soft)] focus:border-[var(--mm-navy)] focus:outline-none"
                      />
                    </label>
                  ) : null}
                  <MmButton type="submit" tone="navy" className="!h-14 w-full">
                    {form.submitLabel}
                    <ArrowRight className="h-4 w-4" strokeWidth={2.6} aria-hidden />
                  </MmButton>
                  <div className="space-y-1 text-center">
                    {form.trustNote ? <p className="text-[13px] font-semibold text-[var(--mm-navy)]">{form.trustNote}</p> : null}
                    <p className="text-[12.5px] text-[var(--mm-soft)]">{form.disclaimer}</p>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/** Questions, as a ruled list with plus marks. */
export function MicahFaq({ config }: WebsiteChromeApi) {
  const faq = config.faq;
  const [open, setOpen] = useState(0);
  const reduce = useReducedMotion();
  return (
    <section id="faq" className={`scroll-mt-[88px] bg-[var(--mm-paper)] ${MM_SECTION}`}>
      <div className={`${MM_CONTAINER} grid gap-12 @5xl/site:grid-cols-[0.8fr_1.2fr]`}>
        <Reveal>
          <p className={`${MM_EYEBROW} text-[var(--mm-navy)]`}>{faq.eyebrow}</p>
          <h2 className={`${MM_DISPLAY} mt-3 text-[clamp(2.6rem,5.4cqw,4rem)] text-[var(--mm-navy)]`}>{faq.heading}</h2>
          <p className={`${MM_BODY} mt-4`}>{faq.subtitle}</p>
          <div className="mt-8 flex items-center gap-4 bg-[var(--mm-navy)] p-5 text-white">
            <Phone className="h-5 w-5 shrink-0 text-[var(--mm-gold)]" strokeWidth={2.2} aria-hidden />
            <p className="text-[14.5px] leading-relaxed">
              Still wondering? Call <span className="font-bold">{CONTACT.phone}</span>, Monday to Friday, 7:45 to 4:00.
            </p>
          </div>
        </Reveal>
        <ul className="border-t border-[var(--mm-navy)]/25">
          {faq.items.map((item, i) => {
            const isOpen = open === i;
            return (
              <li key={item.q} className="border-b border-[var(--mm-navy)]/25">
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? -1 : i)}
                  aria-expanded={isOpen}
                  className="flex w-full cursor-pointer items-center justify-between gap-6 py-5 text-left"
                >
                  <span className="text-[17px] font-semibold text-[var(--mm-navy)]">{item.q}</span>
                  <motion.span animate={{ rotate: isOpen ? 45 : 0 }} transition={{ duration: reduce ? 0 : 0.25 }} className="shrink-0 text-[var(--mm-navy)]">
                    <Plus className="h-5 w-5" strokeWidth={2.2} aria-hidden />
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen ? (
                    <motion.div
                      initial={reduce ? false : { height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={reduce ? undefined : { height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: MM_EASE }}
                      className="overflow-hidden"
                    >
                      <p className={`${MM_BODY} pb-6 pr-10 !text-[15.5px]`}>{item.a}</p>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/** A deep-navy footer that ends on "Step out of the boat." */
export function MicahFooter({ config, onNavLinkClick, onCtaClick }: WebsiteChromeApi) {
  return (
    <footer className="relative overflow-hidden bg-[var(--mm-navy-deep)] pb-10 pt-20 text-white">
      <Waves className="absolute inset-x-0 top-6 h-6 w-full" color="#ffffff" />
      <div className={MM_CONTAINER}>
        <div className="flex flex-wrap items-end justify-between gap-8">
          <p className={`${MM_DISPLAY} text-[clamp(3rem,9cqw,7rem)] text-white`}>
            Step out
            <br />
            <span className="text-[var(--mm-gold)]">of the boat.</span>
          </p>
          <div className="flex items-center gap-5">
            <AccreditedSeal className="h-24 w-[72px]" />
            <MmButton tone="gold" onClick={onCtaClick}>
              Apply online
              <ArrowRight className="h-4 w-4" strokeWidth={2.6} aria-hidden />
            </MmButton>
          </div>
        </div>

        <div className="mt-14 grid gap-10 border-t border-white/15 pt-10 @3xl/site:grid-cols-4">
          <div>
            <div className="relative h-12 w-[170px]">
              <Image src={config.logo.src} alt={config.schoolName} fill sizes="170px" className="object-contain object-left [filter:brightness(0)_invert(1)]" />
            </div>
            <p className="mt-4 text-[14px] leading-relaxed text-white/75">Act justly. Love mercy. Walk humbly. A faith-based 501(c)(3) in Vicksburg, Mississippi.</p>
          </div>
          <div>
            <p className={`${MM_EYEBROW} text-[var(--mm-gold)]`}>Visit</p>
            <p className="mt-4 flex gap-2 text-[14.5px] leading-relaxed text-white/85">
              <MapPin className="mt-1 h-4 w-4 shrink-0" strokeWidth={2} aria-hidden />
              <span>
                {CONTACT.address[0]}
                <br />
                {CONTACT.address[1]}
              </span>
            </p>
            <p className="mt-3 text-[14px] text-white/70">Monday to Friday, 7:45 AM to 4:00 PM</p>
          </div>
          <div>
            <p className={`${MM_EYEBROW} text-[var(--mm-gold)]`}>Contact</p>
            <p className="mt-4 flex items-center gap-2 text-[14.5px] text-white/85">
              <Phone className="h-4 w-4" strokeWidth={2} aria-hidden />
              {CONTACT.phone}
            </p>
            <p className="mt-2 flex items-center gap-2 text-[14.5px] text-white/85 [overflow-wrap:anywhere]">
              <Mail className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden />
              {CONTACT.email}
            </p>
            <p className="mt-2 flex items-center gap-2 text-[14.5px] text-white/85">
              <ArrowUpRight className="h-4 w-4" strokeWidth={2} aria-hidden />
              {CONTACT.facebook}
            </p>
          </div>
          <div>
            <p className={`${MM_EYEBROW} text-[var(--mm-gold)]`}>Explore</p>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2">
              {config.footer.links.map((label, i) => (
                <li key={label}>
                  <button type="button" onClick={() => onNavLinkClick(i)} className="cursor-pointer text-[14px] text-white/80 transition-colors hover:text-[var(--mm-gold)]">
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-6 text-[12.5px] text-white/60">
          <p>{config.footer.copyright}</p>
          <p className="inline-flex items-center gap-2">
            <Check className="h-3.5 w-3.5 text-[var(--mm-gold)]" strokeWidth={3} aria-hidden />
            {config.footer.poweredBy}
          </p>
        </div>
      </div>
    </footer>
  );
}

/** The floating Apply bar on narrow screens. */
function MicahFloatingCta({ config, onCtaClick }: WebsiteChromeApi) {
  return (
    <MmButton tone="navy" className="w-full shadow-[0_14px_30px_-12px_rgba(19,40,64,0.6)]" onClick={onCtaClick}>
      {config.hero.primaryCta}
      <ArrowRight className="h-4 w-4" strokeWidth={2.6} aria-hidden />
    </MmButton>
  );
}

/** Plugged into `WebsiteDashboardDemo`'s `chrome`. */
export const MICAH_CHROME: WebsiteChrome = {
  scopeClassName: MM_SCOPE_CLASS,
  scopeStyle: MM_SCOPE_STYLE,
  stickyNav: (api) => <MicahNav {...api} elevated />,
  enroll: (api) => <MicahEnroll {...api} />,
  faq: (api) => <MicahFaq {...api} />,
  closing: () => null,
  footer: (api) => <MicahFooter {...api} />,
  floatingCta: (api) => <MicahFloatingCta {...api} />,
};
