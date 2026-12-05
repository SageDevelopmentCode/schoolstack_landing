import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { mergeFeatures } from "@/lib/organization-settings/merge";
import {
  applyPlanToFeatures,
  isMissingOrganizationPlanColumnError,
  parseOrganizationPlan,
  type OrganizationPlan,
} from "@/lib/organization-settings/plans";
import { revalidateOrganizationSettingsById } from "@/lib/organization-settings/revalidate";
import type { BulletinSubmissionSettings, BulletinSubmitterKind } from "./types";

export type BulletinSubmissionGate = BulletinSubmissionSettings & {
  /** Plan-applied `features.admin.bulletin`. Toggles do nothing while this is off. */
  bulletinEnabled: boolean;
};

function readFeatureRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

async function loadOrganizationPlan(
  admin: SupabaseClient,
  organizationId: string,
): Promise<OrganizationPlan> {
  const { data, error } = await admin
    .from("organizations")
    .select("plan")
    .eq("id", organizationId)
    .maybeSingle();
  if (error) {
    if (isMissingOrganizationPlanColumnError(error)) return "custom";
    throw error;
  }
  return parseOrganizationPlan((data as { plan?: unknown } | null)?.plan);
}

/** The stored toggles, as the admin Settings tab shows them. */
export function readBulletinSubmissionSettings(
  features: { bulletin_family_submissions?: unknown; bulletin_staff_submissions?: unknown },
): BulletinSubmissionSettings {
  return {
    familySubmissions: features.bulletin_family_submissions === true,
    staffSubmissions: features.bulletin_staff_submissions === true,
  };
}

export { bulletinSubmissionsEnabledInFeatures } from "./bulletin-audience";

export function bulletinSubmissionsOpenFor(
  gate: BulletinSubmissionGate,
  kind: BulletinSubmitterKind,
): boolean {
  if (!gate.bulletinEnabled) return false;
  return kind === "family" ? gate.familySubmissions : gate.staffSubmissions;
}

export async function loadBulletinSubmissionGate(
  admin: SupabaseClient,
  organizationId: string,
): Promise<BulletinSubmissionGate> {
  const [{ data, error }, plan] = await Promise.all([
    admin
      .from("organization_settings")
      .select("features")
      .eq("organization_id", organizationId)
      .maybeSingle(),
    loadOrganizationPlan(admin, organizationId),
  ]);
  if (error) throw error;

  const features = applyPlanToFeatures(
    mergeFeatures(readFeatureRecord(data?.features)),
    plan,
  );

  return {
    bulletinEnabled: Boolean(features.admin?.bulletin),
    ...readBulletinSubmissionSettings(features),
  };
}

/**
 * Read-modify-write of the two top-level booleans in `organization_settings.features`,
 * like `saveStaffHoursAdjustmentsRequireApproval`. The admin UI keeps both switches
 * busy while one saves so two quick toggles can't overwrite each other.
 */
export async function saveBulletinSubmissionSettings(
  admin: SupabaseClient,
  organizationId: string,
  patch: Partial<BulletinSubmissionSettings>,
): Promise<BulletinSubmissionSettings> {
  const { data, error } = await admin
    .from("organization_settings")
    .select("features")
    .eq("organization_id", organizationId)
    .maybeSingle();
  if (error) throw error;

  const current = readFeatureRecord(data?.features) ?? {};
  const next: Record<string, unknown> = { ...current };
  if (typeof patch.familySubmissions === "boolean") {
    next.bulletin_family_submissions = patch.familySubmissions;
  }
  if (typeof patch.staffSubmissions === "boolean") {
    next.bulletin_staff_submissions = patch.staffSubmissions;
  }

  if (data) {
    const { error: updateError } = await admin
      .from("organization_settings")
      .update({ features: next })
      .eq("organization_id", organizationId);
    if (updateError) throw updateError;
  } else {
    const { error: insertError } = await admin.from("organization_settings").insert({
      organization_id: organizationId,
      features: next,
    });
    if (insertError) throw insertError;
  }

  await revalidateOrganizationSettingsById(admin, organizationId);
  return readBulletinSubmissionSettings(mergeFeatures(next));
}
