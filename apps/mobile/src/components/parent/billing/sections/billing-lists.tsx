import { StyleSheet, Text, View } from 'react-native';

import type { BillingCtx } from '@/components/parent/billing/billing-ctx';
import { BillingChargeTicket, BillingPaymentRow } from '@/components/parent/billing/sections/billing-rows';
import { Garden, GardenFonts } from '@/components/parent/garden/tokens';
import { GCard, GChip, GHand, GLink } from '@/components/parent/garden/ui';
import type { ParentTuitionPaymentRecord, TuitionCharge } from '@/lib/parent/parent-portal-api';
import { childFirstNameFromFullName } from '@/lib/tuition/billing-helpers';

export const BILLING_VISIBLE_ROW_LIMIT = 3;

export function BillingChargeList({
  ctx,
  charges,
  surface,
}: {
  ctx: BillingCtx;
  charges: TuitionCharge[];
  surface?: string;
}) {
  const { view } = ctx;
  return (
    <View style={styles.tickets}>
      {charges.map((charge) => (
        <BillingChargeTicket
          key={charge.id}
          charge={charge}
          studentName={view.studentNameForCharge(charge)}
          autopayEnabled={view.data.autopayEnabled}
          paying={view.payingChargeId === charge.id}
          onPay={() => view.payCharge(charge.id)}
          surface={surface}
        />
      ))}
    </View>
  );
}

export function BillingPaymentList({
  payments,
  onOpenReceipt,
}: {
  payments: ParentTuitionPaymentRecord[];
  onOpenReceipt: (paymentId: string) => void;
}) {
  return (
    <View style={styles.notebook}>
      {payments.map((payment, i) => (
        <BillingPaymentRow
          key={payment.id}
          payment={payment}
          first={i === 0}
          onPress={() => onOpenReceipt(payment.id)}
        />
      ))}
    </View>
  );
}

/**
 * "From your school": custom invoices still owed (a field trip, a tuition
 * prepayment), family-wide and above the tab, so they aren't lost among the
 * monthly installments. Hidden when there are none.
 */
export function BillingInvoicesSection({ ctx, index = 0 }: { ctx: BillingCtx; index?: number }) {
  const { view } = ctx;
  const invoices = view.data.charges
    .filter(
      (charge) =>
        charge.chargeType === 'invoice' &&
        ['scheduled', 'sent', 'overdue'].includes(charge.status) &&
        charge.amountCents - charge.paidCents > 0,
    )
    .sort(
      (a, b) =>
        Number(b.status === 'overdue') - Number(a.status === 'overdue') ||
        a.dueDate.localeCompare(b.dueDate),
    );
  if (invoices.length === 0) return null;

  const nameFor = (charge: TuitionCharge) => {
    if (view.childViews.length < 2) return null;
    const child = view.childViews.find((row) => row.assignmentId === charge.assignmentId);
    return child ? childFirstNameFromFullName(child.studentName) : null;
  };

  return (
    <GCard
      index={index}
      testID="parent-billing-invoices-card"
      title={invoices.length === 1 ? 'An invoice to pay' : `${invoices.length} invoices to pay`}
      action={<GChip tone="info" label="From your school" />}>
      <Text style={styles.invoiceIntro}>
        {invoices.length === 1 ? "It's" : 'These are'} separate from your tuition schedule.
      </Text>
      <View style={styles.tickets}>
        {invoices.map((charge) => (
          <BillingChargeTicket
            key={charge.id}
            charge={charge}
            studentName={nameFor(charge)}
            autopayEnabled={false}
            paying={view.payingChargeId === charge.id}
            onPay={() => view.payCharge(charge.id)}
            variant="invoice"
          />
        ))}
      </View>
    </GCard>
  );
}

/**
 * Open charges for the Upcoming / Payment schedule list and its sheet. Custom
 * invoices are left out: the "From your school" card above already lists them.
 */
export function listScheduleCharges(charges: TuitionCharge[]): TuitionCharge[] {
  return charges.filter(
    (charge) =>
      charge.chargeType !== 'invoice' && ['scheduled', 'sent', 'overdue'].includes(charge.status),
  );
}

/** Upcoming charges (family) or "Payment schedule" (child): first 3, then the full list in a sheet. */
export function BillingChargesSection({ ctx, index = 0 }: { ctx: BillingCtx; index?: number }) {
  const { view, model } = ctx;
  const charges = listScheduleCharges(view.displayedCharges);
  const visible = charges.slice(0, BILLING_VISIBLE_ROW_LIMIT);
  const more = charges.length > BILLING_VISIBLE_ROW_LIMIT;
  const title = view.activeChild ? 'Payment schedule' : 'Upcoming charges';

  return (
    <GCard
      index={index}
      title={title}
      action={charges.length > 0 ? <GChip label={`${charges.length} open`} /> : undefined}>
      {charges.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No open charges</Text>
          <GHand>nothing on the calendar ✿</GHand>
        </View>
      ) : (
        <>
          <BillingChargeList ctx={ctx} charges={visible} />
          {more ? (
            <GLink
              label={`View full schedule (${charges.length})`}
              accessibilityLabel={`Show all ${charges.length}`}
              onPress={() => model.setChargesOpen(true)}
              style={styles.more}
            />
          ) : null}
        </>
      )}
    </GCard>
  );
}

/** Payment history: first 3, then everything in a sheet. Each row opens its receipt. */
export function BillingPaymentsSection({ ctx, index = 0 }: { ctx: BillingCtx; index?: number }) {
  const { view, model } = ctx;
  const payments = view.displayedPayments;
  const visible = payments.slice(0, BILLING_VISIBLE_ROW_LIMIT);
  const title = view.activeChild
    ? `Payments for ${childFirstNameFromFullName(view.activeChild.studentName)}`
    : 'All family payments';

  return (
    <GCard
      index={index}
      title={title}
      action={payments.length > 0 ? <GChip tone="success" label={`${payments.length} on file`} /> : undefined}>
      {payments.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No payments yet</Text>
        </View>
      ) : (
        <>
          <BillingPaymentList payments={visible} onOpenReceipt={view.openReceipt} />
          {payments.length > BILLING_VISIBLE_ROW_LIMIT ? (
            <GLink
              label={`See all payments (${payments.length})`}
              accessibilityLabel={`Show all ${payments.length}`}
              onPress={() => model.setPaymentsOpen(true)}
              style={styles.more}
            />
          ) : null}
        </>
      )}
    </GCard>
  );
}

const styles = StyleSheet.create({
  tickets: {
    marginTop: 12,
    gap: 10,
  },
  notebook: {
    marginTop: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Garden.ink10,
    backgroundColor: Garden.notebook,
    overflow: 'hidden',
  },
  more: {
    marginTop: 10,
  },
  invoiceIntro: {
    marginTop: 4,
    fontFamily: GardenFonts.bodySemi,
    fontSize: 13,
    lineHeight: 18,
    color: Garden.soft,
  },
  empty: {
    marginTop: 8,
    gap: 2,
  },
  emptyText: {
    fontFamily: GardenFonts.bodySemi,
    fontSize: 14,
    color: Garden.soft,
  },
});
