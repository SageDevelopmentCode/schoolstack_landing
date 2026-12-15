import type {
  EnrollmentAgreementAmendmentBannerItem,
  EnrollmentAgreementIncompleteBannerItem,
  ParentFormAttentionItem,
  ParentInvoiceAttentionItem,
  ResolvedParentOnboardingItem,
} from '@/lib/parent/parent-portal-api';
import type { ParentSignupAttentionItem } from '@/lib/parent/parent-classroom-signups-types';
import type { FamilyChildOverview } from '@/lib/parent/parent-portal-api';
import {
  parentBillingAgreementsRoute,
  parentClassroomSignupDetailRoute,
  parentEnrollmentItemRoute,
  parentFormDetailRoute,
  parseEnrollmentHref,
  resolveParentAttentionNavigation,
} from '@/lib/parent/parent-nav';

export const ENROLLMENT_AGREEMENT_INCOMPLETE_NOTICE =
  'Your enrollment agreement still needs your signature. Please finish signing to complete enrollment.';

export type ParentHomeAttentionItem = {
  key: string;
  title: string;
  subtitle?: string;
  href?: string;
  target?: string;
  formId?: string;
  enrollmentApplicationId?: string;
  enrollmentTemplateItemId?: string;
  enrollmentSectionId?: string;
  iconSlug: string;
  iconBg?: string;
  urgent?: boolean;
};

function firstChildApplicationIdWithStudent(
  familyChildren: FamilyChildOverview[],
): string | null {
  const child = familyChildren.find((entry) => Boolean(entry.studentId));
  return child?.applicationId ?? null;
}

function formatFormDueDate(dueDate: string): string {
  const parsed = new Date(`${dueDate}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return dueDate;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export type BuildPortalAttentionInput = {
  slug: string;
  programSlug?: string;
  enrollmentAmendmentBannerItems: EnrollmentAgreementAmendmentBannerItem[];
  enrollmentIncompleteBannerItems: EnrollmentAgreementIncompleteBannerItem[];
  formAttentionItems?: ParentFormAttentionItem[];
  invoiceAttentionItems?: ParentInvoiceAttentionItem[];
  signupAttentionItems?: ParentSignupAttentionItem[];
};

export function buildPortalAttentionItems(
  input: BuildPortalAttentionInput,
): ParentHomeAttentionItem[] {
  const items: ParentHomeAttentionItem[] = [];

  for (const form of input.formAttentionItems ?? []) {
    const isTuitionAgreement =
      form.formsHref.includes('/billing') && form.formsHref.includes('tab=agreements');
    const nativeRoute = isTuitionAgreement
      ? parentBillingAgreementsRoute(input.slug, form.formId)
      : resolveParentAttentionNavigation(input.slug, {
          formId: form.formId,
          href: form.formsHref,
          programSlug: input.programSlug,
        });
    items.push({
      key: `form-${form.formId}`,
      title: `Sign ${form.formTitle}`,
      subtitle: form.dueDate
        ? `Due ${formatFormDueDate(form.dueDate)}`
        : 'This form needs your signature.',
      href: nativeRoute ? String(nativeRoute) : undefined,
      formId: form.formId,
      iconSlug: 'document-text-outline',
      urgent: true,
    });
  }

  for (const invoice of input.invoiceAttentionItems ?? []) {
    // Billing opens with "From your school" at the top, so no charge param is needed.
    const nativeRoute = resolveParentAttentionNavigation(input.slug, {
      target: 'billing',
      programSlug: input.programSlug,
    });
    items.push({
      key: `invoice-${invoice.chargeId}`,
      title: invoice.title,
      subtitle: invoice.subtitle,
      href: nativeRoute ? String(nativeRoute) : undefined,
      iconSlug: 'credit-card',
      urgent: invoice.overdue,
    });
  }

  for (const signup of input.signupAttentionItems ?? []) {
    items.push({
      key: `signup-${signup.signupId}`,
      title: 'Help in the classroom',
      subtitle: `${signup.teacherName} needs help with ${signup.title}${
        signup.classroomName ? ` (${signup.classroomName})` : ''
      }`,
      href: parentClassroomSignupDetailRoute(input.slug, signup.signupId) as string,
      iconSlug: 'clipboard-list',
      iconBg: '#E9F2EA',
    });
  }

  for (const item of input.enrollmentIncompleteBannerItems) {
    const enrollment = parseEnrollmentHref(item.enrollmentHref);
    const nativeRoute = enrollment
      ? parentEnrollmentItemRoute(
          input.slug,
          enrollment.applicationId,
          enrollment.templateItemId,
          enrollment.sectionId,
        )
      : null;
    items.push({
      key: `incomplete-${item.applicationId}`,
      title: `Sign ${item.studentName.split(' ')[0]}'s enrollment agreement`,
      subtitle: ENROLLMENT_AGREEMENT_INCOMPLETE_NOTICE,
      href: nativeRoute ? String(nativeRoute) : undefined,
      enrollmentApplicationId: item.applicationId,
      enrollmentTemplateItemId: enrollment?.templateItemId,
      enrollmentSectionId: enrollment?.sectionId,
      iconSlug: 'alert-circle',
      urgent: true,
    });
  }

  for (const item of input.enrollmentAmendmentBannerItems) {
    const enrollment = parseEnrollmentHref(item.enrollmentHref);
    const nativeRoute = enrollment
      ? parentEnrollmentItemRoute(
          input.slug,
          enrollment.applicationId,
          enrollment.templateItemId,
          enrollment.sectionId,
        )
      : null;
    items.push({
      key: `amendment-${item.applicationId}`,
      title: `Review ${item.studentName.split(' ')[0]}'s agreement update`,
      subtitle: item.amendmentNotice,
      href: nativeRoute ? String(nativeRoute) : undefined,
      enrollmentApplicationId: item.applicationId,
      enrollmentTemplateItemId: enrollment?.templateItemId,
      enrollmentSectionId: enrollment?.sectionId,
      iconSlug: 'alert-circle',
      urgent: true,
    });
  }

  return items;
}

export function buildAttentionItems(input: {
  slug: string;
  programSlug?: string;
  onboardingItems: ResolvedParentOnboardingItem[];
  enrollmentAmendmentBannerItems: EnrollmentAgreementAmendmentBannerItem[];
  enrollmentIncompleteBannerItems: EnrollmentAgreementIncompleteBannerItem[];
  formAttentionItems?: ParentFormAttentionItem[];
  invoiceAttentionItems?: ParentInvoiceAttentionItem[];
  signupAttentionItems?: ParentSignupAttentionItem[];
  familyChildren?: FamilyChildOverview[];
}): ParentHomeAttentionItem[] {
  const firstChildApplicationId = firstChildApplicationIdWithStudent(
    input.familyChildren ?? [],
  );
  const items = buildPortalAttentionItems(input);

  for (const item of input.onboardingItems) {
    if (item.completed || !item.autoTracked) continue;
    const nativeRoute = resolveParentAttentionNavigation(input.slug, {
      target: item.target,
      href: item.href,
      healthApplicationId: firstChildApplicationId,
      pickupApplicationId: firstChildApplicationId,
      programSlug: input.programSlug,
    });
    items.push({
      key: `onboarding-${item.id}`,
      title: item.label,
      target: item.target,
      href: nativeRoute ? String(nativeRoute) : undefined,
      iconSlug: item.icon ?? 'puzzle',
    });
  }

  return items;
}
