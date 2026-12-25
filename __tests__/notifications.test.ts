import { describe, expect, it } from 'vitest';

import {
  buildReminderDate,
  formatTime12h,
  parseTime12To24,
  splitTime24To12,
} from '@/lib/notifications';

describe('notifications time formatting (12h <-> 24h)', () => {
  it('formats 24h times into 12h AM/PM', () => {
    expect(formatTime12h('00:00')).toBe('12:00 AM');
    expect(formatTime12h('08:05')).toBe('8:05 AM');
    expect(formatTime12h('12:00')).toBe('12:00 PM');
    expect(formatTime12h('18:30')).toBe('6:30 PM');
    expect(formatTime12h('23:59')).toBe('11:59 PM');
    expect(formatTime12h(null)).toBe('');
  });

  it('splits 24h time into time12 and period', () => {
    expect(splitTime24To12('18:30')).toEqual({ time12: '6:30', period: 'PM' });
    expect(splitTime24To12('00:15')).toEqual({ time12: '12:15', period: 'AM' });
    expect(splitTime24To12(null, '09:00')).toEqual({ time12: '9:00', period: 'AM' });
  });

  it('parses 12h AM/PM back into 24h HH:MM', () => {
    expect(parseTime12To24('12:00', 'AM')).toBe('00:00');
    expect(parseTime12To24('8:05', 'AM')).toBe('08:05');
    expect(parseTime12To24('12:00', 'PM')).toBe('12:00');
    expect(parseTime12To24('6:30', 'PM')).toBe('18:30');
    expect(parseTime12To24('18:30', 'AM')).toBe('18:30'); // 24h direct input fallback
    expect(parseTime12To24('13:75', 'PM')).toBeNull();
    expect(parseTime12To24('invalid', 'AM')).toBeNull();
  });

  it('builds valid local Date objects from YYYY-MM-DD and HH:MM', () => {
    const dt = buildReminderDate('2026-12-25', '18:30');
    expect(dt).not.toBeNull();
    expect(dt?.getFullYear()).toBe(2026);
    expect(dt?.getMonth()).toBe(11);
    expect(dt?.getDate()).toBe(25);
    expect(dt?.getHours()).toBe(18);
    expect(dt?.getMinutes()).toBe(30);

    expect(buildReminderDate('bad-date', '18:30')).toBeNull();
    expect(buildReminderDate('2026-12-25', null)).toBeNull();
  });
});
