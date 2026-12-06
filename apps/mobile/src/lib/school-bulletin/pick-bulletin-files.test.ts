jest.mock('expo-image-picker', () => ({}));
jest.mock('expo-document-picker', () => ({}));

import { bulletinPhotoName, keepBulletinFiles } from './pick-bulletin-files';

const MB = 1024 * 1024;

describe('keepBulletinFiles', () => {
  it('keeps PDFs and images up to the free slots and counts the rest as skipped', () => {
    const { files, skipped } = keepBulletinFiles(
      [
        { uri: 'a', name: 'a.jpg', mimeType: 'image/jpeg', size: MB },
        { uri: 'b', name: 'b.heic', mimeType: 'image/heic', size: MB },
        { uri: 'c', name: 'c.pdf', mimeType: 'application/pdf', size: 11 * MB },
        { uri: 'd', name: 'd.pdf', mimeType: 'application/pdf', size: MB },
        { uri: 'e', name: 'e.png', mimeType: 'image/png', size: MB },
      ],
      2,
    );
    expect(files.map((file) => file.uri)).toEqual(['a', 'd']);
    expect(skipped).toBe(3);
  });
});

describe('bulletinPhotoName', () => {
  it('renames converted HEIC photos to .jpg', () => {
    expect(bulletinPhotoName('IMG_0001.HEIC', 'image/jpeg', 0)).toBe('IMG_0001.jpg');
  });

  it('keeps other names and invents one when missing', () => {
    expect(bulletinPhotoName('flyer.png', 'image/png', 0)).toBe('flyer.png');
    expect(bulletinPhotoName(null, 'image/png', 1)).toMatch(/^photo-\d+-2\.png$/);
  });
});
