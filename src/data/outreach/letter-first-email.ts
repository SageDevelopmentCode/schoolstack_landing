/**
 * Rules for the first email of a letter plan (school-outreach-research reference.md, "Letter sequence",
 * reworked Dec 14 2026). Shared by `outreach-plans.test.ts` and `scripts/outreach/check-letter-sequences.ts`.
 */

/**
 * Lines from the Dec 12 first-email template that read as generated: two stock link lines and the stock
 * goal question. A letter plan's first email must not use them.
 */
export const OLD_FIRST_EMAIL_TEMPLATE = /^(Your own version of MudKitchen|A one-page look at)|Would something like this help/m;
