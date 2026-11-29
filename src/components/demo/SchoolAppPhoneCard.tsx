import { Bell, CalendarDays, CreditCard, House, MessageCircle } from "lucide-react";
import SchoolDemoWordmark, { type SchoolDemoLogo } from "@/components/demo/SchoolDemoWordmark";
import { buildDemoParentBillingDates } from "@/data/school-demos/demo-parent-portal-fixtures";
import {
  splitIntoPayments,
  type DemoWalkthroughFamily,
  type DemoWalkthroughTuition,
} from "@/data/school-demos/walkthrough-story";

export type SchoolAppBrand = {
  name: string;
  logo: SchoolDemoLogo;
  /** The school's dark brand colour (header ink, active tab, buttons). */
  accent: string;
  /** A light wash of the brand (cards). */
  accentSoft: string;
};

function formatMoney(cents: number): string {
  // Whole dollars, as the parent portal shows them.
  return `$${Math.round(cents / 100).toLocaleString("en-US")}`;
}

function formatShortDate(isoDate: string): string {
  return new Date(`${isoDate}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

/**
 * Walkthrough step 8's first phone: the parent app's home in the school's logo and colours,
 * for the family the walkthrough followed (their child, their next tuition payment). The
 * MudKitchen app-store screenshots follow it.
 */
export default function SchoolAppPhoneCard({
  school,
  family,
  tuition,
}: {
  school: SchoolAppBrand;
  family?: DemoWalkthroughFamily | null;
  tuition?: DemoWalkthroughTuition | null;
}) {
  const guardianFirst = family?.guardianFirstName ?? "there";
  const studentName = family?.studentName ?? "Your child";
  const nextPayment = tuition
    ? splitIntoPayments(tuition.annualCents - (tuition.funding?.amountCents ?? 0), tuition.payments)[0]
    : null;
  const dueDate = formatShortDate(buildDemoParentBillingDates().tuitionDueDate);
  const tabs = [
    { label: "Home", Icon: House },
    { label: "Billing", Icon: CreditCard },
    { label: "Messages", Icon: MessageCircle },
    { label: "Calendar", Icon: CalendarDays },
  ];

  return (
    <figure
      className="relative rounded-[26px] bg-white p-2 shadow-[0_1px_2px_rgba(43,36,29,0.06),0_24px_50px_-24px_rgba(43,36,29,0.5)]"
      data-testid="demo-school-app-phone"
    >
      <div
        className="relative flex aspect-[960/2087] flex-col overflow-hidden rounded-[20px] bg-[#FBFAF6] text-left font-[family-name:var(--font-sf-body)] text-[#2b241d]"
        role="img"
        aria-label={`${school.name} in the MudKitchen parent app`}
      >
        <div className="flex items-center justify-between px-4 pt-2.5 text-[10px] font-extrabold">
          <span>9:41</span>
          <span className="h-1.5 w-8 rounded-full bg-[#2b241d]/80" aria-hidden />
        </div>

        <div className="flex items-center justify-between gap-2 px-3.5 pb-2 pt-2.5">
          <SchoolDemoWordmark logo={school.logo} className="h-7 w-auto max-w-[62%] object-contain" />
          <span
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-black/10 bg-white"
            aria-hidden
          >
            <Bell className="h-3.5 w-3.5" strokeWidth={2.4} />
          </span>
        </div>

        <div className="min-h-0 flex-1 space-y-2.5 overflow-hidden px-3.5 pt-1">
          <div>
            <p className="text-[9px] font-extrabold uppercase tracking-[0.16em]" style={{ color: school.accent }}>
              Parent portal
            </p>
            <p className="sf-display mt-0.5 text-[19px] leading-[1.05]">Good morning, {guardianFirst}</p>
          </div>

          <div className="rounded-2xl p-3" style={{ backgroundColor: school.accentSoft }}>
            <div className="flex items-center gap-2.5">
              <span
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[12px] font-extrabold text-white"
                style={{ backgroundColor: school.accent }}
                aria-hidden
              >
                {initials(studentName)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-extrabold leading-tight">{studentName}</p>
                <p className="truncate text-[10.5px] font-semibold text-[#2b241d]/65">
                  {family?.grade ?? "Student"}
                </p>
              </div>
            </div>
            <p className="mt-2 inline-flex rounded-full bg-white px-2 py-0.5 text-[10px] font-extrabold text-[#2f6b4f]">
              Enrollment complete
            </p>
          </div>

          {nextPayment !== null ? (
            <div className="rounded-2xl border border-black/10 bg-white p-3">
              <p className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-[#2b241d]/55">
                Next payment
              </p>
              <div className="mt-0.5 flex items-end justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[17px] font-extrabold leading-tight tabular-nums">{formatMoney(nextPayment)}</p>
                  <p className="text-[10.5px] font-semibold text-[#2b241d]/65">Due {dueDate}</p>
                </div>
                <span
                  className="shrink-0 rounded-full px-3 py-1 text-[11px] font-extrabold text-white"
                  style={{ backgroundColor: school.accent }}
                >
                  Pay
                </span>
              </div>
              {tuition?.funding ? (
                <p className="mt-1.5 text-[10px] font-semibold leading-snug text-[#2b241d]/60">
                  {`${tuition.funding.name} pays ${formatMoney(tuition.funding.amountCents)} of this year's tuition`}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="rounded-2xl border border-black/10 bg-white p-3">
            <p className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-[#2b241d]/55">
              Messages
            </p>
            <p className="mt-0.5 text-[11.5px] font-bold leading-snug">
              Welcome to {school.name}! Here&apos;s what to bring on day one.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-4 border-t border-black/10 bg-white px-1 pb-3 pt-1.5">
          {tabs.map(({ label, Icon }, index) => (
            <span
              key={label}
              className="flex flex-col items-center gap-0.5 text-[8.5px] font-extrabold"
              style={{ color: index === 0 ? school.accent : "rgba(43,36,29,0.45)" }}
            >
              <Icon className="h-4 w-4" strokeWidth={2.4} aria-hidden />
              {label}
            </span>
          ))}
        </div>
      </div>
    </figure>
  );
}
