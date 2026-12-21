import {
  EncodingType,
  StorageAccessFramework,
  cacheDirectory,
  deleteAsync,
  downloadAsync,
  moveAsync,
  readAsStringAsync,
  writeAsStringAsync,
} from 'expo-file-system/legacy';
import { Platform, Share } from 'react-native';

import { getApiAuthHeaders } from '@/lib/auth/auth-session';
import { parentPaymentReceiptPdfUrl } from '@/lib/parent/parent-portal-api';

export type ShareReceiptPdfResult =
  | { outcome: 'shared' }
  | { outcome: 'saved' }
  | { outcome: 'dismissed' };

/** `receipt-willow-creek-2026-12-18.pdf` from the route's Content-Disposition header. */
export function receiptPdfFileNameFromHeaders(
  headers: Record<string, string> | undefined,
  fallback: string,
): string {
  const header =
    Object.entries(headers ?? {}).find(([key]) => key.toLowerCase() === 'content-disposition')?.[1] ??
    '';
  const encoded = header.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  let name = header.match(/filename="([^"]+)"/i)?.[1] ?? fallback;
  if (encoded) {
    try {
      name = decodeURIComponent(encoded);
    } catch {
      // keep the plain filename
    }
  }
  const safe = name.replace(/[/\\]/g, '_').replace(/[^\w.\- ()]/g, '_');
  return safe.toLowerCase().endsWith('.pdf') ? safe : `${safe}.pdf`;
}

/**
 * Downloads the receipt PDF and hands it to the system: the iOS share sheet (Save to Files,
 * Mail, Print…), or on Android the folder picker (Android's share sheet can't take a local file
 * without a native module).
 */
export async function shareParentPaymentReceiptPdf(input: {
  organizationId: string;
  familyId: string;
  paymentId: string;
}): Promise<ShareReceiptPdfResult> {
  const base = cacheDirectory ?? '';
  const tempPath = `${base}receipt-${input.paymentId.replace(/[^\w-]/g, '')}.download`;
  await deleteAsync(tempPath, { idempotent: true });

  const download = await downloadAsync(
    parentPaymentReceiptPdfUrl(input.organizationId, input.familyId, input.paymentId),
    tempPath,
    { headers: await getApiAuthHeaders() },
  );
  if (download.status < 200 || download.status >= 300) {
    await deleteAsync(tempPath, { idempotent: true });
    throw new Error(
      download.status === 404 ? 'This receipt is no longer available.' : "We couldn't make the PDF.",
    );
  }

  const fileName = receiptPdfFileNameFromHeaders(download.headers, 'receipt.pdf');

  try {
    if (Platform.OS === 'android') {
      const permission = await StorageAccessFramework.requestDirectoryPermissionsAsync();
      if (!permission.granted) return { outcome: 'dismissed' };
      const base64 = await readAsStringAsync(download.uri, { encoding: EncodingType.Base64 });
      const target = await StorageAccessFramework.createFileAsync(
        permission.directoryUri,
        fileName.replace(/\.pdf$/i, ''),
        'application/pdf',
      );
      await writeAsStringAsync(target, base64, { encoding: EncodingType.Base64 });
      return { outcome: 'saved' };
    }

    const sharePath = `${base}${fileName}`;
    await deleteAsync(sharePath, { idempotent: true });
    await moveAsync({ from: download.uri, to: sharePath });
    const result = await Share.share({ url: sharePath });
    return result.action === Share.dismissedAction ? { outcome: 'dismissed' } : { outcome: 'shared' };
  } finally {
    await deleteAsync(tempPath, { idempotent: true }).catch(() => undefined);
  }
}
