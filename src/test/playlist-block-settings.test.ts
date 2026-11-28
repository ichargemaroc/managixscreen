import { describe, expect, it } from 'vitest';
import { applyPlaylistRunSettings } from '@/lib/playlist-block-settings';
import { DEFAULT_ITEM_SCHEDULE } from '@/lib/playlist-item-settings';
import type { PlaylistItem } from '@/lib/store';

describe('locked playlist block settings', () => {
  const items: PlaylistItem[] = [
    { id: 'a', mediaId: 'photo-a', duration: 10, blockPlaylistId: 'source', transition: 'fade' },
    { id: 'b', mediaId: 'photo-b', duration: 20, blockPlaylistId: 'source', transition: 'zoom' },
    { id: 'c', mediaId: 'photo-c', duration: 30 },
  ];
  it('applies daily hours to every block member, not other media or the source', () => {
    const schedule = { ...DEFAULT_ITEM_SCHEDULE, daily: { enabled: true, start: '09:00', end: '17:00' } };
    const next = applyPlaylistRunSettings(items, { start: 0, end: 2 }, { schedule, transition: null }, 'daily');
    expect(next.slice(0, 2).map(item => item.schedule?.daily)).toEqual([schedule.daily, schedule.daily]);
    expect(next[2]).toBe(items[2]);
    expect(items[0]?.schedule).toBeUndefined();
  });
  it('applies the period to all members while retaining daily settings', () => {
    const periodic = { enabled: true, startDate: '2026-12-01', endDate: '2026-12-31', days: [0, 1] };
    const next = applyPlaylistRunSettings(items, { start: 0, end: 2 }, { schedule: { ...DEFAULT_ITEM_SCHEDULE, periodic }, transition: null }, 'periodic');
    expect(next.slice(0, 2).map(item => item.schedule?.periodic)).toEqual([periodic, periodic]);
    expect(next[0]?.schedule?.daily).toEqual(DEFAULT_ITEM_SCHEDULE.daily);
    expect(next[2]).toBe(items[2]);
  });
  it('sets the entrance transition without altering internal transitions', () => {
    const next = applyPlaylistRunSettings(items, { start: 0, end: 2 }, { schedule: null, transition: 'slide-left' }, 'transition');
    expect(next.map(item => item.transition)).toEqual(['slide-left', 'zoom', undefined]);
    expect(items[0]?.transition).toBe('fade');
  });
});