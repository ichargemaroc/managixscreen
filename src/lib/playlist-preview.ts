import type { Media, PlaylistItem } from './store';
import { displayDimensions, type DisplayRotation } from './display-rotation';
import { itemIsActive } from './playlist-item-settings';
import type { SlideTransition } from './slide-transition';

/** Logical content viewport of the TV, viewed upright in its physical orientation. */
export const previewScreenDimensions = (rotation: DisplayRotation) =>
  displayDimensions(1920, 1080, rotation);

export type PreviewEntry = { item: PlaylistItem; media: Media | null };

/**
 * Playlist order exactly as the player walks it: nested playlist blocks are already
 * copied items, so the preview never has to expand them a second time.
 */
export const buildPreviewSequence = (items: PlaylistItem[], media: Media[], now = Date.now()): PreviewEntry[] =>
  items.filter(item => itemIsActive(item.schedule, now)).map((item) => ({ item, media: media.find((m) => m.id === item.mediaId) ?? null }));

/** Copy a locked snapshot without dropping the source item's playback rules. */
export const copyPlaylistBlock = (items: PlaylistItem[], playlistId: string, createId: () => string, sourceTransition?: SlideTransition): PlaylistItem[] => {
  const copies = items.map(item => ({ ...structuredClone(item), id: createId(), blockPlaylistId: playlistId, ...(sourceTransition === undefined ? {} : { transition: item.transition ?? sourceTransition }) }));
  const first = copies[0];
  return first ? copies.map(item => ({ ...item, blockInstanceId: first.id })) : [];
};

/** Total playback time of the sequence, in seconds. */
export const previewTotalSeconds = (entries: PreviewEntry[]) =>
  entries.reduce((total, entry) => total + entry.item.duration, 0);

/** Index of the next entry, wrapping around the end of the list. */
export const nextPreviewIndex = (index: number, length: number) =>
  length <= 0 ? 0 : (index + 1) % length;

/** Index of the previous entry, wrapping around the start of the list. */
export const previousPreviewIndex = (index: number, length: number) =>
  length <= 0 ? 0 : (index - 1 + length) % length;
