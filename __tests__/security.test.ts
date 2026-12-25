import { afterEach, describe, expect, it, vi } from 'vitest';

import { validateBackupPayload } from '@/lib/googleDriveBackup';
import { checkLeakedPassword, sha1Hex } from '@/lib/passwordSecurity';
import { sanitizeHttpsUrl } from '@/lib/recipes';

describe('security utilities', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('computes RFC 3174 SHA-1 hashes accurately', () => {
    expect(sha1Hex('abc')).toBe('A9993E364706816ABA3E25717850C26C9CD0D89D');
    expect(sha1Hex('password')).toBe('5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8');
  });

  it('detects leaked passwords using k-Anonymity prefix only', async () => {
    const hash = sha1Hex('password');
    const suffix = hash.slice(5);

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      text: async () => `00000000000000000000000000000000000:0\n${suffix}:3861493\n`,
    } as Response);

    const result = await checkLeakedPassword('password');
    expect(result).toEqual({ leaked: true, count: 3861493 });
    expect(fetchSpy).toHaveBeenCalledWith(
      `https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`,
      expect.objectContaining({
        headers: { 'Add-Padding': 'true' },
      })
    );
  });

  it('fails open gracefully when HIBP API is unreachable', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network error'));
    const result = await checkLeakedPassword('MyStrongPass!2026');
    expect(result).toEqual({ leaked: false, count: 0, skipped: true });
  });

  it('validates backup payload schema and rejects unsupported versions', () => {
    expect(() => validateBackupPayload(null)).toThrow(/formato válido/i);
    expect(() => validateBackupPayload({ version: 2, data: {} })).toThrow(/no soportada/i);
    expect(validateBackupPayload({ version: 1, data: { habits: [] } })).toEqual({
      version: 1,
      data: { habits: [] },
    });
  });

  it('allows only valid https:// URLs for community recipe images', () => {
    expect(sanitizeHttpsUrl('https://example.com/meal.jpg')).toBe(
      'https://example.com/meal.jpg'
    );
    expect(sanitizeHttpsUrl('http://insecure.com/meal.jpg')).toBeNull();
    expect(sanitizeHttpsUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeHttpsUrl('not-a-url')).toBeNull();
    expect(sanitizeHttpsUrl('   ')).toBeNull();
  });
});
