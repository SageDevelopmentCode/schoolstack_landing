"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { CheckoutPaymentMethod } from "@/lib/stripe/processing-fee";

/**
 * Marketing demos only: lets a checklist in `mode="preview"` take a pretend payment. The
 * payment item's Pay button opens the real payment-method popup, and confirming it calls
 * `onPaid` instead of starting a Stripe checkout. Absent (the real portal and the checklist
 * builder's preview), nothing changes.
 */
export type EnrollmentChecklistDemoPayment = {
  onPaid: (itemId: string, method: CheckoutPaymentMethod) => void;
  /**
   * Autoplay: this long after the payment item opens, its Pay button presses itself and
   * the popup opens. `claimAutoOpen` is asked first and says yes only once, so the popup
   * doesn't come back after the viewer closes it.
   */
  autoOpenAfterMs?: number;
  claimAutoOpen?: () => boolean;
};

const EnrollmentChecklistDemoPaymentContext = createContext<EnrollmentChecklistDemoPayment | null>(null);

export function EnrollmentChecklistDemoPaymentProvider({
  value,
  children,
}: {
  value: EnrollmentChecklistDemoPayment;
  children: ReactNode;
}) {
  return (
    <EnrollmentChecklistDemoPaymentContext.Provider value={value}>
      {children}
    </EnrollmentChecklistDemoPaymentContext.Provider>
  );
}

export function useEnrollmentChecklistDemoPayment(): EnrollmentChecklistDemoPayment | null {
  return useContext(EnrollmentChecklistDemoPaymentContext);
}

/** How long the demo shows the popup's "Redirecting…" state before it counts as paid. */
export const DEMO_PAYMENT_PROCESSING_MS = 1200;
