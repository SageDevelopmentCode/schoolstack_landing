"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { CappedOrganizationPlan } from "@/lib/organization-settings/plans";

type PlanUpgradeContextValue = {
  open: ((label: string) => void) | null;
  plan: CappedOrganizationPlan | null;
};

/**
 * Opens the unlock popup with a feature label (the same label a locked
 * sidebar row sends), and says which capped plan (Free or Enrollment &
 * Billing) the school is on. Both null outside a capped school's admin shell.
 */
const FreePlanUpgradeContext = createContext<PlanUpgradeContextValue>({
  open: null,
  plan: null,
});

export function FreePlanUpgradeProvider({
  value,
  plan,
  children,
}: {
  value: ((label: string) => void) | null;
  plan: CappedOrganizationPlan | null;
  children: ReactNode;
}) {
  const context = useMemo(
    () => ({ open: value, plan: value ? plan : null }),
    [plan, value],
  );
  return (
    <FreePlanUpgradeContext.Provider value={context}>
      {children}
    </FreePlanUpgradeContext.Provider>
  );
}

export function useFreePlanUpgrade(): ((label: string) => void) | null {
  return useContext(FreePlanUpgradeContext).open;
}

/** The capped plan whose locks the page should show, or null. */
export function useLockedPlan(): CappedOrganizationPlan | null {
  return useContext(FreePlanUpgradeContext).plan;
}
