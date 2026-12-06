import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Alert } from 'react-native';

import {
  BULLETIN_ATTACHMENT_MIME_TYPES,
  MAX_BULLETIN_ATTACHMENT_BYTES,
} from '@/lib/school-bulletin/constants';
import type { StagedBulletinFile } from '@/lib/school-bulletin/types';

export type PickedBulletinFiles = {
  files: StagedBulletinFile[];
  /** Files left out: too big, wrong type, or past the limit. */
  skipped: number;
};

const EMPTY: PickedBulletinFiles = { files: [], skipped: 0 };

function isAllowed(mimeType: string | null): boolean {
  if (!mimeType) return true;
  return (BULLETIN_ATTACHMENT_MIME_TYPES as readonly string[]).includes(mimeType);
}

/** Keeps files the bulletin accepts (PDFs and images, 10 MB each), up to `slots`. */
export function keepBulletinFiles(
  candidates: StagedBulletinFile[],
  slots: number,
): PickedBulletinFiles {
  const files: StagedBulletinFile[] = [];
  let skipped = 0;
  for (const file of candidates) {
    const tooBig = file.size != null && file.size > MAX_BULLETIN_ATTACHMENT_BYTES;
    if (files.length >= slots || tooBig || !isAllowed(file.mimeType)) {
      skipped += 1;
      continue;
    }
    files.push(file);
  }
  return { files, skipped };
}

function photoName(mimeType: string | null | undefined, index: number): string {
  const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
  return `photo-${Date.now()}-${index + 1}.${ext}`;
}

/** iOS hands back "IMG_0001.HEIC" even when the file was converted to JPEG. */
export function bulletinPhotoName(
  fileName: string | null | undefined,
  mimeType: string | null | undefined,
  index: number,
): string {
  const name = fileName?.trim();
  if (!name) return photoName(mimeType, index);
  return mimeType === 'image/jpeg' ? name.replace(/\.(heic|heif)$/i, '.jpg') : name;
}

/** Photo library or Files, for a community post. Returns nothing when cancelled. */
export async function pickBulletinFiles(
  source: 'photos' | 'files',
  slots: number,
): Promise<PickedBulletinFiles> {
  if (slots <= 0) return EMPTY;

  if (source === 'photos') {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Photo access needed',
        'Allow access to your photo library to add photos to a bulletin post.',
      );
      return EMPTY;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: slots > 1,
      selectionLimit: slots,
      quality: 0.85,
      // iPhone photos are HEIC, which the bulletin (and families' browsers) can't show:
      // ask iOS for the JPEG version, and fetch photos that only live in iCloud.
      preferredAssetRepresentationMode:
        ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
      shouldDownloadFromNetwork: true,
    });
    if (result.canceled) return EMPTY;
    return keepBulletinFiles(
      result.assets.map((asset, index) => ({
        uri: asset.uri,
        name: bulletinPhotoName(asset.fileName, asset.mimeType, index),
        mimeType: asset.mimeType ?? 'image/jpeg',
        size: asset.fileSize ?? null,
      })),
      slots,
    );
  }

  const result = await DocumentPicker.getDocumentAsync({
    multiple: true,
    copyToCacheDirectory: true,
    type: [...BULLETIN_ATTACHMENT_MIME_TYPES],
  });
  if (result.canceled) return EMPTY;
  return keepBulletinFiles(
    result.assets.map((asset) => ({
      uri: asset.uri,
      name: asset.name,
      mimeType: asset.mimeType ?? null,
      size: asset.size ?? null,
    })),
    slots,
  );
}
