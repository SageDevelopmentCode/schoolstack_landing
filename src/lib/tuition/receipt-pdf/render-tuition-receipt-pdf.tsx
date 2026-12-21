import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import { formatFeeAmount } from "@/lib/admissions/application-form-schema";

/**
 * One-page US Letter receipt for a tuition or invoice payment (single or combined checkout).
 * Uses the built-in Helvetica faces so no font files have to ship with the serverless function.
 * Amounts always show cents: a receipt someone files with an FSA or a sponsor must be exact.
 */

export type TuitionReceiptPdfLineItem = {
  studentName: string;
  chargeLabel: string;
  amountCents: number;
  /** "Invoice" / "Tuition prepayment" when the line paid a custom invoice. */
  tagLabel?: string | null;
};

export type TuitionReceiptPdfLogo = { src: string; width: number; height: number };

export type TuitionReceiptPdfInput = {
  schoolName: string;
  logo: TuitionReceiptPdfLogo | null;
  receiptNumber: string;
  paidAtLabel: string;
  payerName: string;
  payerEmail: string | null;
  lineItems: TuitionReceiptPdfLineItem[];
  schoolAmountCents: number;
  processingFeeCents: number;
  totalPaidCents: number;
  paymentMethodLabel: string;
  /** Short footnotes under the totals (lump-sum split, bank payment still settling). */
  notes: string[];
  issuedAtLabel: string;
};

const INK = "#2b241d";
const SOFT = "#6d6257";
const FOREST = "#2e4a3c";
const MINT = "#ddebd5";
const PAPER = "#fffaf4";
const RULE = "#e4dccf";

const LOGO_MAX = { width: 150, height: 56 };

const styles = StyleSheet.create({
  page: {
    paddingTop: 48,
    paddingBottom: 56,
    paddingHorizontal: 54,
    fontFamily: "Helvetica",
    fontSize: 10,
    color: INK,
    lineHeight: 1.35,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  schoolBlock: { flexDirection: "column", maxWidth: 300 },
  schoolName: { fontFamily: "Helvetica-Bold", fontSize: 16, marginTop: 8 },
  receiptBlock: { alignItems: "flex-end" },
  kicker: {
    fontFamily: "Helvetica-Bold",
    fontSize: 8,
    letterSpacing: 1.2,
    color: SOFT,
    textTransform: "uppercase",
  },
  title: { fontFamily: "Helvetica-Bold", fontSize: 18, lineHeight: 1.2, marginBottom: 4 },
  metaRow: { flexDirection: "row", marginTop: 3 },
  metaLabel: { color: SOFT, marginRight: 4 },
  paidBanner: {
    marginTop: 26,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: MINT,
    borderRadius: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  paidLabel: { fontFamily: "Helvetica-Bold", fontSize: 12, color: FOREST },
  paidAmount: { fontFamily: "Helvetica-Bold", fontSize: 16, color: FOREST },
  section: { marginTop: 22 },
  billedTo: { marginTop: 4, fontFamily: "Helvetica-Bold", fontSize: 11 },
  tableHead: {
    marginTop: 6,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: INK,
    flexDirection: "row",
  },
  tableRow: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: RULE,
    flexDirection: "row",
    alignItems: "flex-start",
  },
  colStudent: { width: "28%", paddingRight: 8 },
  colCharge: { flexGrow: 1, flexBasis: 0, paddingRight: 8 },
  colAmount: { width: 90, textAlign: "right" },
  headText: { fontFamily: "Helvetica-Bold", fontSize: 8, color: SOFT, textTransform: "uppercase" },
  bold: { fontFamily: "Helvetica-Bold" },
  tag: { color: SOFT, fontSize: 8.5, marginTop: 2 },
  totals: {
    marginTop: 18,
    marginLeft: "auto",
    width: 250,
    padding: 14,
    backgroundColor: PAPER,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: RULE,
  },
  totalsRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 4 },
  totalsLabel: { color: SOFT },
  totalPaidRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: RULE,
    borderTopStyle: "dashed",
  },
  totalPaidText: { fontFamily: "Helvetica-Bold", fontSize: 12 },
  note: { marginTop: 14, color: SOFT, fontSize: 9 },
  footer: {
    position: "absolute",
    left: 54,
    right: 54,
    bottom: 28,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: RULE,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: SOFT,
  },
});

function fitLogo(logo: TuitionReceiptPdfLogo): { width: number; height: number } {
  const scale = Math.min(LOGO_MAX.width / logo.width, LOGO_MAX.height / logo.height, 1);
  return { width: logo.width * scale, height: logo.height * scale };
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metaRow}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={styles.bold}>{value}</Text>
    </View>
  );
}

function TotalsRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.totalsRow}>
      <Text style={styles.totalsLabel}>{label}</Text>
      <Text>{value}</Text>
    </View>
  );
}

export function TuitionReceiptPdfDocument({ input }: { input: TuitionReceiptPdfInput }) {
  const money = formatFeeAmount;
  return (
    <Document
      title={`Payment receipt ${input.receiptNumber} — ${input.schoolName}`}
      author={input.schoolName}
      subject="Payment receipt"
      creator="MudKitchen"
      producer="MudKitchen"
    >
      <Page size="LETTER" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.schoolBlock}>
            {input.logo ? (
              // eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt prop.
              <Image src={input.logo.src} style={fitLogo(input.logo)} />
            ) : null}
            <Text style={styles.schoolName}>{input.schoolName}</Text>
          </View>
          <View style={styles.receiptBlock}>
            <Text style={styles.title}>Payment receipt</Text>
            <MetaRow label="Receipt no." value={input.receiptNumber} />
            <MetaRow label="Paid" value={input.paidAtLabel} />
          </View>
        </View>

        <View style={styles.paidBanner}>
          <Text style={styles.paidLabel}>Amount paid</Text>
          <Text style={styles.paidAmount}>{money(input.totalPaidCents)}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.kicker}>Paid by</Text>
          <Text style={styles.billedTo}>{input.payerName}</Text>
          {input.payerEmail ? <Text style={{ color: SOFT }}>{input.payerEmail}</Text> : null}
        </View>

        <View style={styles.section}>
          <View style={styles.tableHead}>
            <Text style={[styles.headText, styles.colStudent]}>Student</Text>
            <Text style={[styles.headText, styles.colCharge]}>Description</Text>
            <Text style={[styles.headText, styles.colAmount]}>Amount</Text>
          </View>
          {input.lineItems.map((item, index) => (
            <View key={`${item.chargeLabel}-${index}`} style={styles.tableRow} wrap={false}>
              <Text style={[styles.colStudent, styles.bold]}>{item.studentName}</Text>
              <View style={styles.colCharge}>
                <Text>{item.chargeLabel}</Text>
                {item.tagLabel ? <Text style={styles.tag}>{item.tagLabel}</Text> : null}
              </View>
              <Text style={styles.colAmount}>{money(item.amountCents)}</Text>
            </View>
          ))}
        </View>

        <View style={styles.totals} wrap={false}>
          {input.processingFeeCents > 0 ? (
            <>
              <TotalsRow label="Subtotal" value={money(input.schoolAmountCents)} />
              <TotalsRow label="Processing fee" value={money(input.processingFeeCents)} />
            </>
          ) : null}
          <View style={styles.totalPaidRow}>
            <Text style={styles.totalPaidText}>Total paid</Text>
            <Text style={styles.totalPaidText}>{money(input.totalPaidCents)}</Text>
          </View>
          <TotalsRow label="Payment method" value={input.paymentMethodLabel} />
        </View>

        {input.notes.map((note) => (
          <Text key={note} style={styles.note}>
            {note}
          </Text>
        ))}

        <View style={styles.footer} fixed>
          <Text>{`${input.schoolName} · Receipt ${input.receiptNumber}`}</Text>
          <Text>{`Issued ${input.issuedAtLabel} · Sent with MudKitchen`}</Text>
        </View>
      </Page>
    </Document>
  );
}

export async function renderTuitionReceiptPdf(input: TuitionReceiptPdfInput): Promise<Buffer> {
  return renderToBuffer(<TuitionReceiptPdfDocument input={input} />);
}
