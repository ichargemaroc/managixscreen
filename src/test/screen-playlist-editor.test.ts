import { describe, expect, it } from 'vitest';
import { canProgramMedia, needsPlaylistCreation, playlistNameForScreen } from '@/lib/screen-playlist-editor';

describe('screen playlist editor defaults', () => {
  it('offers programming directly on a TV without any playlist', () => {
    const state = { hasPlaylist: false, libraryCount: 3, otherPlaylistCount: 0 };
    expect(canProgramMedia(state)).toBe(true);
    expect(needsPlaylistCreation(state)).toBe(true);
  });

  it('offers programming directly when the library is empty but another playlist has media', () => {
    expect(canProgramMedia({ hasPlaylist: false, libraryCount: 0, otherPlaylistCount: 1 })).toBe(true);
  });

  it('shows no picker when there is nothing to add', () => {
    const state = { hasPlaylist: false, libraryCount: 0, otherPlaylistCount: 0 };
    expect(canProgramMedia(state)).toBe(false);
    expect(needsPlaylistCreation(state)).toBe(true);
  });

  it('keeps programming available on a TV that already has a playlist', () => {
    const state = { hasPlaylist: true, libraryCount: 2, otherPlaylistCount: 0 };
    expect(canProgramMedia(state)).toBe(true);
    expect(needsPlaylistCreation(state)).toBe(false);
  });

  it('ignores other playlists that are themselves empty', () => {
    expect(canProgramMedia({ hasPlaylist: false, libraryCount: 0, otherPlaylistCount: 0 })).toBe(false);
  });

  it('names the created playlist after the TV', () => {
    expect(playlistNameForScreen('SALLE')).toBe('Playlist SALLE');
  });
});

import { sharedPlaylists } from '@/lib/store';
test('les playlists propres à une TV sont masquées des listes partagées', () => {
  expect(sharedPlaylists([{ id: 'a', screenId: null }, { id: 'b', screenId: 'tv' }, { id: 'c' }]).map((p) => p.id)).toEqual(['a', 'c']);
});
