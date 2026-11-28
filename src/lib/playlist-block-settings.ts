import { DEFAULT_ITEM_SCHEDULE, type ItemSettings } from './playlist-item-settings';
import type { PlaylistItem } from './store';

/** Schedule a whole locked snapshot; transition only at its entrance, not between its media. */
export function applyPlaylistRunSettings(items: PlaylistItem[], run: { start: number; end: number }, settings: ItemSettings, mode: 'daily' | 'periodic' | 'transition'): PlaylistItem[] {
  return items.map((item, index) => {
    if (index < run.start || index >= run.end) return item;
    if (mode === 'transition') return index === run.start ? { ...item, transition: settings.transition } : item;
    const previous = item.schedule ?? DEFAULT_ITEM_SCHEDULE;
    const next = settings.schedule ?? DEFAULT_ITEM_SCHEDULE;
    return { ...item, schedule: { ...previous, timezone: next.timezone, [mode]: structuredClone(next[mode]) } };
  });
}