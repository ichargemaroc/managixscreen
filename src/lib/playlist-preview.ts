import type { Media, PlaylistItem } from './store';

export type PreviewEntry = { item: PlaylistItem; media: Media | null };

/**
 * Playlist order exactly as the player walks it: nested playlist blocks are already
 * copied items, so the preview never has to expand them a second time.
 */
export const buildPreviewSequence = (items: PlaylistItem[], media: Media[]): PreviewEntry[] =>
  items.map((item) => ({ item, media: media.find((m) => m.id === item.mediaId) ?? null }));

/** Total playback time of the sequence, in seconds. */
export const previewTotalSeconds = (entries: PreviewEntry[]) =>
  entries.reduce((total, entry) => total + entry.item.duration, 0);

/** Index of the next entry, wrapping around the end of the list. */
export const nextPreviewIndex = (index: number, length: number) =>
  length <= 0 ? 0 : (index + 1) % length;

/** Index of the previous entry, wrapping around the start of the list. */
export const previousPreviewIndex = (index: number, length: number) =>
  length <= 0 ? 0 : (index - 1 + length) % length;
