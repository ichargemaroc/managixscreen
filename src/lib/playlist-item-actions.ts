/** Contiguous block members form one visible row and must move together. */
const blockId = (item: unknown) => {
  if (typeof item !== 'object' || item === null || !('blockPlaylistId' in item) || typeof item.blockPlaylistId !== 'string') return null;
  return `${item.blockPlaylistId}:${'blockInstanceId' in item && typeof item.blockInstanceId === 'string' ? item.blockInstanceId : 'legacy'}`;
};

export function playlistItemRun<T>(items: readonly T[], index: number) {
  let start = index;
  let end = index + 1;
  const block = blockId(items[index]);
  if (block) {
    while (start > 0 && blockId(items[start - 1]) === block) start--;
    while (end < items.length && blockId(items[end]) === block) end++;
  }
  return { start, end };
}

export function changePlaylistItem<T>(items: readonly T[], index: number, action: 'up' | 'down' | 'remove'): T[] {
  const next = [...items];
  if (index < 0 || index >= next.length) return next;
  const run = playlistItemRun(items, index);
  if (action === 'remove') return [...items.slice(0, run.start), ...items.slice(run.end)];
  if (action === 'up') {
    if (run.start === 0) return next;
    const previous = playlistItemRun(items, run.start - 1);
    return [...items.slice(0, previous.start), ...items.slice(run.start, run.end), ...items.slice(previous.start, run.start), ...items.slice(run.end)];
  }
  if (run.end === items.length) return next;
  const following = playlistItemRun(items, run.end);
  return [...items.slice(0, run.start), ...items.slice(run.end, following.end), ...items.slice(run.start, run.end), ...items.slice(following.end)];
}

export function duplicatePlaylistItem<T extends { id: string }>(items: readonly T[], index: number, newId: string | (() => string)): T[] {
  const item = items[index];
  if (!item) return [...items];
  const run = playlistItemRun(items, index);
  const entries = items.slice(run.start, run.end);
  if (entries.length > 1 && typeof newId === 'string') return [...items];
  const copies = entries.map(entry => ({ ...structuredClone(entry), id: typeof newId === 'function' ? newId() : newId }));
  const ids = copies.map(entry => entry.id);
  if (new Set(ids).size !== ids.length || ids.some(id => items.some(entry => entry.id === id))) return [...items];
  const first = copies[0];
  if (!first) return [...items];
  const next = blockId(item) ? copies.map(entry => ({ ...entry, blockInstanceId: first.id })) : copies;
  return [...items.slice(0, run.end), ...next, ...items.slice(run.end)];
}

/** Dragging across rows must never insert a medium inside a locked block. */
export function movePlaylistItem<T>(items: readonly T[], from: number, to: number): T[] {
  if (from < 0 || to < 0 || from >= items.length || to >= items.length) return [...items];
  const run = playlistItemRun(items, from);
  if (to >= run.start && to < run.end) return [...items];
  const target = playlistItemRun(items, to);
  return from < to
    ? [...items.slice(0, run.start), ...items.slice(run.end, target.end), ...items.slice(run.start, run.end), ...items.slice(target.end)]
    : [...items.slice(0, target.start), ...items.slice(run.start, run.end), ...items.slice(target.start, run.start), ...items.slice(run.end)];
}

/**
 * Drops a new medium in front of the frame it was dropped on. A drop landing inside a
 * locked block is placed before that block instead, so blocks stay contiguous.
 */
export function insertPlaylistItemAt<T>(items: readonly T[], index: number, entry: T): T[] {
  const at = index < 0 ? 0 : index > items.length ? items.length : index;
  if (at >= items.length) return [...items, entry];
  const run = playlistItemRun(items, at);
  return [...items.slice(0, run.start), entry, ...items.slice(run.start)];
}