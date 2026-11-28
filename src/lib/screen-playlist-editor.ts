export type PlaylistEditorState = {
  /** True when the TV already has a playlist assigned. */
  hasPlaylist: boolean;
  /** Number of media files in the library. */
  libraryCount: number;
  /** Other playlists that still have at least one media. */
  otherPlaylistCount: number;
};

/**
 * Media can always be programmed as soon as something exists to add: an empty or
 * missing playlist never requires an extra click to start.
 */
export const canProgramMedia = (state: PlaylistEditorState) =>
  state.libraryCount > 0 || state.otherPlaylistCount > 0;

/** The TV's own playlist is created on the first add, not when the page opens. */
export const needsPlaylistCreation = (state: PlaylistEditorState) => !state.hasPlaylist;

export const playlistNameForScreen = (screenName: string) => `Playlist ${screenName}`;
