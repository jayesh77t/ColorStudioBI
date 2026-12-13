import { afterEach, describe, expect, it, vi } from 'vitest';
import { downloadTextFile, sanitizeFilename } from './download';

describe('sanitizeFilename', () => {
  it('keeps simple names and removes a .json suffix', () => {
    expect(sanitizeFilename('My Theme.json')).toBe('My_Theme');
    expect(sanitizeFilename('brand-2025_v1')).toBe('brand-2025_v1');
  });
  it('removes path separators and traversal sequences', () => {
    expect(sanitizeFilename('../../etc/passwd')).toBe('etc_passwd');
    expect(sanitizeFilename('a\\b:c*?"<>|d')).toBe('a_b_c_d');
  });
  it('falls back for empty or fully invalid input', () => {
    expect(sanitizeFilename('')).toBe('ColorStudioBI_Theme');
    expect(sanitizeFilename('***')).toBe('ColorStudioBI_Theme');
    expect(sanitizeFilename('   ', 'x')).toBe('x');
  });
  it('limits the length', () => {
    expect(sanitizeFilename('a'.repeat(300))).toHaveLength(80);
  });
});

describe('downloadTextFile', () => {
  afterEach(() => vi.useRealTimers());

  it('creates, clicks and cleans up a temporary link', () => {
    vi.useFakeTimers();
    const createUrl = vi.fn(() => 'blob:test');
    const revokeUrl = vi.fn();
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: createUrl, revokeObjectURL: revokeUrl }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    downloadTextFile('theme.json', '{}');

    expect(createUrl).toHaveBeenCalledOnce();
    expect(click).toHaveBeenCalledOnce();
    expect(document.querySelector('a[download]')).toBeNull();
    vi.runAllTimers();
    expect(revokeUrl).toHaveBeenCalledWith('blob:test');
  });
});
