import { describe, expect, it } from 'vitest';
import { MEDIA_DRAG_TYPE, PLAYLIST_DRAG_TYPE, readDraggedMedia, readDraggedPlaylist } from '@/lib/media-drag';

describe('library media drag', () => {
  it('accepts an existing library media identifier', () => {
    expect(readDraggedMedia({ getData: type => type === MEDIA_DRAG_TYPE ? 'photo-1' : '' }, ['photo-1'])).toBe('photo-1');
  });
  it('rejects a foreign or removed media identifier', () => {
    expect(readDraggedMedia({ getData: () => 'foreign-media' }, ['photo-1'])).toBeNull();
  });
  it('does not follow text or dragged URLs', () => {
    expect(readDraggedMedia({ getData: type => type === 'text/plain' ? 'https://example.com' : '' }, ['photo-1'])).toBeNull();
  });
});

describe('playlist drag', () => {
  it('accepts an available playlist as one locked block source', () => {
    expect(readDraggedPlaylist({ getData: type => type === PLAYLIST_DRAG_TYPE ? 'playlist-1' : '' }, ['playlist-1'])).toBe('playlist-1');
  });
  it('rejects the assigned playlist and unknown playlists', () => {
    expect(readDraggedPlaylist({ getData: type => type === PLAYLIST_DRAG_TYPE ? 'assigned' : '' }, ['playlist-1'])).toBeNull();
  });
  it('does not confuse a media drag with a playlist drag', () => {
    expect(readDraggedPlaylist({ getData: type => type === MEDIA_DRAG_TYPE ? 'playlist-1' : '' }, ['playlist-1'])).toBeNull();
  });
});