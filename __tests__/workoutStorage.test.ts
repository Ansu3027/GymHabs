import { describe, expect, it } from 'vitest';

import {
  formatSecondsToMinSec,
  normalizeDurationInput,
  parseDurationToSeconds,
} from '@/lib/activeWorkoutStorage';

describe('activeWorkoutStorage duration utilities', () => {
  it('parses seconds, MM:SS, and HH:MM:SS formats', () => {
    expect(parseDurationToSeconds('60')).toBe(60);
    expect(parseDurationToSeconds('1:30')).toBe(90);
    expect(parseDurationToSeconds('02:05')).toBe(125);
    expect(parseDurationToSeconds('1:01:05')).toBe(3665);
    expect(parseDurationToSeconds('')).toBeNull();
    expect(parseDurationToSeconds('0')).toBeNull();
    expect(parseDurationToSeconds('-5')).toBeNull();
    expect(parseDurationToSeconds('abc')).toBeNull();
  });

  it('formats total seconds to MM:SS', () => {
    expect(formatSecondsToMinSec(45)).toBe('0:45');
    expect(formatSecondsToMinSec(60)).toBe('1:00');
    expect(formatSecondsToMinSec(90)).toBe('1:30');
    expect(formatSecondsToMinSec(0)).toBe('');
    expect(formatSecondsToMinSec(null)).toBe('');
  });

  it('normalizes raw duration inputs cleanly', () => {
    expect(normalizeDurationInput('90')).toBe('1:30');
    expect(normalizeDurationInput('00:45')).toBe('0:45');
    expect(normalizeDurationInput('invalid')).toBe('');
  });
});
