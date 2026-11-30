import { describe, expect, it, vi } from 'vitest';
vi.mock('@/player/media-download', () => ({ downloadMediaBlob: vi.fn() }));
import { musicQueue } from '@/player/cache';
import type { Content } from '@/player/protocol';

const track = (id: string) => ({ id, name: id, size: 10, enabled: true, volume: 50, pause_on_video: true, download_url: `https://x.test/${id}` });
const base = { screen_id: '00000000-0000-0000-0000-000000000001', assignment_updated_at: '', last_sync_at: '', playlist: null, display_rotation: 0, slide_transition: 'default' } as unknown as Content;

describe('musicQueue', () => {
  it('plays the library sequence when several tracks are sent', () => {
    expect(musicQueue({ ...base, background_music: track('a'), music_tracks: [track('a'), track('b')] }).map(t => t.id)).toEqual(['a', 'b']);
  });
  it('falls back to the single background track', () => {
    expect(musicQueue({ ...base, background_music: track('a') }).map(t => t.id)).toEqual(['a']);
  });
  it('is empty without music', () => {
    expect(musicQueue(base)).toEqual([]);
  });
});
