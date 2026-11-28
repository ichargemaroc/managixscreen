/** Contiguous block members form one visible row and must move together. */
const blockId = (item: unknown) => typeof item === 'object' && item !== null && 'blockPlaylistId' in item && typeof item.blockPlaylistId === 'string' ? item.blockPlaylistId : null;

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

export function duplicatePlaylistItem<T extends { id: string }>(items: readonly T[], index: number, newId: string): T[] {
  const item = items[index];
  if (!item || items.some(entry => entry.id === newId)) return [...items];
  return [...items.slice(0, index + 1), { ...item, id: newId }, ...items.slice(index + 1)];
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