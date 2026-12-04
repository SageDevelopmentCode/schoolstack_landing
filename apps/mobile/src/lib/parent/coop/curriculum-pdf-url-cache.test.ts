import {
  clearCurriculumPdfUrlCache,
  getCachedCurriculumPdfUrl,
  getCachedCurriculumPdfUrlExpiry,
  invalidateCachedCurriculumPdfUrl,
  isCurriculumPdfUrlStale,
  setCachedCurriculumPdfUrl,
} from '@/lib/parent/coop/curriculum-pdf-url-cache';

const payload = (expiresInSeconds: number) => ({
  url: 'https://storage.example/book.pdf?token=1',
  fileName: 'book.pdf',
  fileSizeBytes: 1024,
  expiresInSeconds,
});

describe('curriculum-pdf-url-cache', () => {
  beforeEach(() => clearCurriculumPdfUrlCache());

  it('reuses a URL until a minute before it expires', () => {
    setCachedCurriculumPdfUrl('p', 'c', payload(600), 0);
    expect(getCachedCurriculumPdfUrl('p', 'c', 500_000)?.url).toContain('book.pdf');
    expect(getCachedCurriculumPdfUrl('p', 'c', 541_000)).toBeNull();
  });

  it('keys by program and curriculum', () => {
    setCachedCurriculumPdfUrl('p', 'c', payload(600), 0);
    expect(getCachedCurriculumPdfUrl('p', 'other', 1)).toBeNull();
    expect(getCachedCurriculumPdfUrl('other', 'c', 1)).toBeNull();
  });

  it('skips URLs that are about to expire', () => {
    setCachedCurriculumPdfUrl('p', 'c', payload(30), 0);
    expect(getCachedCurriculumPdfUrl('p', 'c', 1)).toBeNull();
  });

  it('reports when the cached URL expires', () => {
    setCachedCurriculumPdfUrl('p', 'c', payload(3600), 1_000);
    expect(getCachedCurriculumPdfUrlExpiry('p', 'c')).toBe(3_601_000);
    expect(getCachedCurriculumPdfUrlExpiry('p', 'other')).toBeNull();
  });

  it('invalidates one guide without touching the others', () => {
    setCachedCurriculumPdfUrl('p', 'c', payload(600), 0);
    setCachedCurriculumPdfUrl('p', 'd', payload(600), 0);
    invalidateCachedCurriculumPdfUrl('p', 'c');
    expect(getCachedCurriculumPdfUrl('p', 'c', 1)).toBeNull();
    expect(getCachedCurriculumPdfUrl('p', 'd', 1)).not.toBeNull();
  });

  it('treats a URL as stale from a minute before it expires (overnight resume)', () => {
    const expiresAt = 3_600_000;
    expect(isCurriculumPdfUrlStale(expiresAt, 3_000_000)).toBe(false);
    expect(isCurriculumPdfUrlStale(expiresAt, 3_541_000)).toBe(true);
    expect(isCurriculumPdfUrlStale(expiresAt, expiresAt + 10 * 3_600_000)).toBe(true);
    expect(isCurriculumPdfUrlStale(null, 0)).toBe(false);
  });
});
