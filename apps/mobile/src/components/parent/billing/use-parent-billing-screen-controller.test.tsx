import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import {
  useParentBillingScreenController,
  type ParentBillingEvent,
  type ParentBillingScreenController,
  type ParentBillingView,
} from '@/components/parent/billing/use-parent-billing-screen-controller';
import type { ParentBillingData, ParentTuitionPaymentRecord } from '@/lib/parent/parent-portal-api';
import type { ShareReceiptPdfResult } from '@/lib/tuition/share-payment-receipt-pdf';

const mockEnsureLoaded = jest.fn();
const mockRefresh = jest.fn(async () => null);
const mockReportError = jest.fn();
const mockShareParentPaymentReceiptPdf = jest.fn();

const mockBilling = {
  data: null as ParentBillingData | null,
  isLoading: false,
  isRefreshing: false,
  error: null as string | null,
};

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
  useFocusEffect: () => undefined,
}));

jest.mock('@/contexts/parent-billing-context', () => ({
  useParentBilling: () => ({
    data: mockBilling.data,
    isLoading: mockBilling.isLoading,
    isRefreshing: mockBilling.isRefreshing,
    error: mockBilling.error,
    refresh: mockRefresh,
    ensureLoaded: mockEnsureLoaded,
  }),
}));

jest.mock('@/lib/use-mobile-error-reporter', () => ({
  useMobileErrorReporter: () => ({ reportError: mockReportError }),
}));

jest.mock('@/lib/platform-admin/preview-session-store', () => ({
  isPreviewSessionActive: () => false,
}));

jest.mock('@/lib/tuition/share-payment-receipt-pdf', () => ({
  shareParentPaymentReceiptPdf: (...args: unknown[]) => mockShareParentPaymentReceiptPdf(...args),
}));

jest.mock('@/lib/parent/open-stripe-checkout', () => ({
  openStripeCheckout: jest.fn(),
  waitBeforeStripeCheckout: jest.fn(),
}));

jest.mock('@/lib/parent/parent-nav', () => ({
  parentEnrollmentItemRoute: jest.fn(),
  parentFormDetailRoute: jest.fn(),
  parseEnrollmentHref: jest.fn(),
}));

jest.mock('@/lib/parent/parent-portal-api', () => ({
  createCombinedTuitionCheckout: jest.fn(),
  createPaymentMethodSetup: jest.fn(),
  createTuitionCheckout: jest.fn(),
  setAutopayEnabled: jest.fn(),
}));

jest.mock('@/lib/parent/stripe-checkout-return-handoff', () => ({
  consumeCheckoutReturn: jest.fn(() => null),
  stageCheckoutBaseline: jest.fn(),
  wasCheckoutReturnConsumed: jest.fn(() => false),
}));

function payment(id: string): ParentTuitionPaymentRecord {
  return {
    id,
    organizationId: 'org-1',
    familyId: 'family-1',
    tuitionChargeId: `charge-${id}`,
    label: 'Tuition',
    amountCents: 10000,
    chargedAmountCents: 10000,
    processingFeeCents: 0,
    paymentMethodType: 'card',
    stripeCheckoutSessionId: null,
    status: 'succeeded',
    paidAt: '2026-12-01T12:00:00.000Z',
    createdAt: '2026-12-01T12:00:00.000Z',
    stripeProviderStatus: null,
    studentFirstName: 'Ada',
    enrollmentId: 'child-1',
  };
}

function billingData(): ParentBillingData {
  return {
    branding: {} as ParentBillingData['branding'],
    schoolSlug: 'rooted-meadows',
    schoolName: 'Rooted Meadows',
    organizationId: 'org-1',
    familyId: 'family-1',
    charges: [],
    allFamilyCharges: [],
    payments: [payment('pay-a'), payment('pay-b')],
    adjustments: [],
    readiness: { state: 'ready', enrollmentChecklistHref: null, childrenNames: ['Ada'] },
    familySummary: {
      balanceDueCents: 0,
      totalRemainingCents: 0,
      familyTotalRemainingCents: 0,
      annualTuitionCents: 0,
      nextCharge: null,
      hasPendingSchedule: false,
      children: [],
    },
    autopayEnabled: false,
    savedPaymentMethod: null,
    recentAutopayFailure: null,
    guardianId: 'guardian-1',
    hasBillingSplit: false,
    initialChildKey: null,
    showTaxCreditPaymentBanner: false,
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const latest: { controller: ParentBillingScreenController | null } = { controller: null };
const events: ParentBillingEvent[] = [];

function Harness() {
  latest.controller = useParentBillingScreenController('rooted-meadows', {
    onEvent: (event) => events.push(event),
  });
  return null;
}

async function renderReady(): Promise<ReactTestRenderer> {
  let renderer!: ReactTestRenderer;
  await act(async () => {
    renderer = create(<Harness />);
  });
  return renderer;
}

function readyView(): ParentBillingView {
  const controller = latest.controller;
  if (!controller || controller.status !== 'ready') {
    throw new Error('Expected billing controller to be ready');
  }
  return controller.view;
}

beforeEach(() => {
  mockEnsureLoaded.mockClear();
  mockRefresh.mockClear();
  mockReportError.mockClear();
  mockShareParentPaymentReceiptPdf.mockReset();
  mockBilling.data = billingData();
  mockBilling.isLoading = false;
  mockBilling.isRefreshing = false;
  mockBilling.error = null;
  latest.controller = null;
  events.length = 0;
});

describe('useParentBillingScreenController receipt PDF save', () => {
  it('ignores a finished save after the parent opens a different receipt', async () => {
    const saveA = deferred<ShareReceiptPdfResult>();
    mockShareParentPaymentReceiptPdf.mockReturnValueOnce(saveA.promise);

    await renderReady();

    await act(async () => {
      readyView().openReceipt('pay-a');
    });
    await act(async () => {
      readyView().saveReceiptPdf();
    });
    expect(readyView().receiptPdf).toEqual({ status: 'saving' });

    await act(async () => {
      readyView().closeReceipt();
    });
    await act(async () => {
      readyView().openReceipt('pay-b');
    });
    expect(readyView().receiptPdf).toEqual({ status: 'idle' });

    await act(async () => {
      saveA.resolve({ outcome: 'saved' });
      await saveA.promise;
    });

    expect(readyView().receipt?.lineItems[0]?.studentName).toBe('Ada');
    expect(readyView().receiptOpen).toBe(true);
    expect(readyView().receiptPdf).toEqual({ status: 'idle' });
    expect(events).toEqual([]);
  });

  it('does not let receipt A overwrite receipt B after B starts its own save', async () => {
    const saveA = deferred<ShareReceiptPdfResult>();
    const saveB = deferred<ShareReceiptPdfResult>();
    mockShareParentPaymentReceiptPdf
      .mockReturnValueOnce(saveA.promise)
      .mockReturnValueOnce(saveB.promise);

    await renderReady();

    await act(async () => {
      readyView().openReceipt('pay-a');
    });
    await act(async () => {
      readyView().saveReceiptPdf();
    });
    await act(async () => {
      readyView().closeReceipt();
    });
    await act(async () => {
      readyView().openReceipt('pay-b');
    });
    await act(async () => {
      readyView().saveReceiptPdf();
    });
    expect(readyView().receiptPdf).toEqual({ status: 'saving' });

    await act(async () => {
      saveA.resolve({ outcome: 'saved' });
      await saveA.promise;
    });
    expect(readyView().receiptPdf).toEqual({ status: 'saving' });
    expect(events).toEqual([]);

    await act(async () => {
      saveB.resolve({ outcome: 'saved' });
      await saveB.promise;
    });
    expect(readyView().receiptPdf).toEqual({ status: 'saved' });
    expect(events).toEqual([{ type: 'receipt_pdf_finished', outcome: 'saved' }]);
  });

  it('still reports a stale save failure without showing it on the next receipt', async () => {
    const saveA = deferred<ShareReceiptPdfResult>();
    mockShareParentPaymentReceiptPdf.mockReturnValueOnce(saveA.promise);

    await renderReady();

    await act(async () => {
      readyView().openReceipt('pay-a');
    });
    await act(async () => {
      readyView().saveReceiptPdf();
    });
    await act(async () => {
      readyView().closeReceipt();
    });
    await act(async () => {
      readyView().openReceipt('pay-b');
    });

    const failure = new Error("We couldn't make the PDF.");
    await act(async () => {
      saveA.reject(failure);
      await saveA.promise.catch(() => undefined);
    });

    expect(mockReportError).toHaveBeenCalledWith('parent_billing_receipt_pdf', failure);
    expect(readyView().receiptPdf).toEqual({ status: 'idle' });
    expect(events).toEqual([]);
  });
});
