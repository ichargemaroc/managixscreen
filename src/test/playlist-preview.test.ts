import { describe, expect, it } from 'vitest';
import { buildPreviewSequence, copyPlaylistBlock, nextPreviewIndex, previewTotalSeconds, previousPreviewIndex, previewScreenDimensions } from '@/lib/playlist-preview';
import { DEFAULT_ITEM_SCHEDULE } from '@/lib/playlist-item-settings';
import type { Media, PlaylistItem } from '@/lib/store';

const image = { id: 'm1', name: 'photo.jpg', type: 'image', size: 10, duration: null, url: '', path: 'photo.jpg', createdAt: '' } as Media;
const video = { id: 'm2', name: 'clip.mp4', type: 'video', size: 10, duration: 12, url: '', path: 'clip.mp4', createdAt: '' } as Media;

const item = (id: string, mediaId: string, duration: number, blockPlaylistId?: string): PlaylistItem =>
  ({ id, mediaId, duration, blockPlaylistId: blockPlaylistId ?? null });

describe('preview sequence', () => {
  it('previews only the same time-eligible entries as TV playback', () => {
    const scheduled: PlaylistItem = { ...item('timed', 'm2', 60), schedule: { ...DEFAULT_ITEM_SCHEDULE, timezone: 'UTC', daily: { enabled: true, start: '08:00', end: '09:00' } } };
    expect(buildPreviewSequence([item('always', 'm1', 10), scheduled], [image, video], Date.parse('2026-11-28T08:30:00Z')).map(e => e.item.id)).toEqual(['always', 'timed']);
    expect(buildPreviewSequence([item('always', 'm1', 10), scheduled], [image, video], Date.parse('2026-11-28T09:00:00Z')).map(e => e.item.id)).toEqual(['always']);
  });

  it('retains scheduling and transitions when a playlist is copied as a locked block', () => {
    const source: PlaylistItem = { ...item('source', 'm1', 60), schedule: DEFAULT_ITEM_SCHEDULE, transition: 'fade' };
    expect(copyPlaylistBlock([source], 'playlist-source', () => 'copied')).toEqual([{ ...source, id: 'copied', blockPlaylistId: 'playlist-source', blockInstanceId: 'copied' }]);
    expect(source.id).toBe('source');
  });
  it('inherits the inserted playlist transition instead of the TV playlist transition', () => {
    const source = [item('a', 'm1', 10), { ...item('b', 'm2', 20), transition: null }];
    let id = 0;
    expect(copyPlaylistBlock(source, 'source', () => `copy-${++id}`, 'zoom').map(i => i.transition)).toEqual(['zoom', 'zoom']);
    expect(source.map(i => i.transition)).toEqual([undefined, null]);
  });
  it('preserves custom media transitions including an explicit no-animation choice', () => {
    const source: PlaylistItem[] = [{ ...item('a', 'm1', 10), transition: 'fade' }, { ...item('b', 'm2', 20), transition: 'default' }];
    let id = 0;
    expect(copyPlaylistBlock(source, 'source', () => `copy-${++id}`, 'zoom').map(i => i.transition)).toEqual(['fade', 'default']);
  });
  it('uses a landscape viewport for 0° and 180° TV orientations', () => {
    expect(previewScreenDimensions(0)).toEqual({ width: 1920, height: 1080 });
    expect(previewScreenDimensions(180)).toEqual({ width: 1920, height: 1080 });
  });

  it('uses a portrait viewport for 90° and 270° TV orientations', () => {
    expect(previewScreenDimensions(90)).toEqual({ width: 1080, height: 1920 });
    expect(previewScreenDimensions(270)).toEqual({ width: 1080, height: 1920 });
  });

  it('keeps the playlist order, copied blocks included', () => {
    const items = [item('a', 'm1', 10), item('b', 'm2', 25, 'pl1'), item('c', 'm2', 8, 'pl1')];
    const entries = buildPreviewSequence(items, [image, video]);
    expect(entries.map((e) => e.item.id)).toEqual(['a', 'b', 'c']);
    expect(entries[0]?.media?.name).toBe('photo.jpg');
    expect(entries[1]?.media?.name).toBe('clip.mp4');
  });

  it('marks a removed media as unavailable instead of dropping it', () => {
    const entries = buildPreviewSequence([item('a', 'gone', 10)], [image]);
    expect(entries).toHaveLength(1);
    expect(entries[0]?.media).toBeNull();
    expect(entries[0]?.item.duration).toBe(10);
  });

  it('sums the durations of every entry', () => {
    const entries = buildPreviewSequence([item('a', 'm1', 10), item('b', 'm2', 25)], [image, video]);
    expect(previewTotalSeconds(entries)).toBe(35);
  });

  it('wraps around the ends of the list', () => {
    expect(nextPreviewIndex(1, 3)).toBe(2);
    expect(nextPreviewIndex(2, 3)).toBe(0);
    expect(previousPreviewIndex(0, 3)).toBe(2);
    expect(previousPreviewIndex(2, 3)).toBe(1);
  });

  it('stays at zero when there is nothing to preview', () => {
    expect(nextPreviewIndex(0, 0)).toBe(0);
    expect(previousPreviewIndex(0, 0)).toBe(0);
    expect(previewTotalSeconds([])).toBe(0);
  });
});
