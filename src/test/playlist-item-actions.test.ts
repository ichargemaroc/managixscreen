import { describe, expect, it } from 'vitest';
import { changePlaylistItem, duplicatePlaylistItem, insertPlaylistItemAt, movePlaylistItem, playlistItemRun } from '@/lib/playlist-item-actions';

describe('playlist item actions', () => {
  const items = [{ mediaId: 'photo-a', duration: 10 }, { mediaId: 'photo-b', duration: 20 }, { mediaId: 'photo-c', duration: 30 }];
  it('moves a photo up without duplicating it or changing durations', () => {
    expect(changePlaylistItem(items, 1, 'up')).toEqual([items[1], items[0], items[2]]);
    expect(items.map((item) => item.mediaId)).toEqual(['photo-a', 'photo-b', 'photo-c']);
  });
  it('moves a photo down', () => {
    expect(changePlaylistItem(items, 1, 'down')).toEqual([items[0], items[2], items[1]]);
  });
  it('does not move beyond playlist boundaries', () => {
    expect(changePlaylistItem(items, 0, 'up')).toEqual(items);
    expect(changePlaylistItem(items, 2, 'down')).toEqual(items);
  });
  it('removes only the selected photo from the playlist', () => {
    expect(changePlaylistItem(items, 1, 'remove')).toEqual([items[0], items[2]]);
  });
  it('moves a standalone medium past a whole playlist block instead of splitting it', () => {
    const block = [{ id: 'a', blockPlaylistId: 'p1' }, { id: 'b', blockPlaylistId: 'p1' }];
    const extra = { id: 'x', blockPlaylistId: null };
    expect(changePlaylistItem([...block, extra], 2, 'up').map(i => i.id)).toEqual(['x', 'a', 'b']);
    expect(changePlaylistItem([extra, ...block], 0, 'down').map(i => i.id)).toEqual(['a', 'b', 'x']);
  });
  it('reports only a contiguous fragment of an already split historical block', () => {
    const split = [{ id: 'a', blockPlaylistId: 'p1' }, { id: 'x', blockPlaylistId: null }, { id: 'b', blockPlaylistId: 'p1' }];
    expect(playlistItemRun(split, 0)).toEqual({ start: 0, end: 1 });
    expect(playlistItemRun(split, 2)).toEqual({ start: 2, end: 3 });
    expect(split.map(i => i.id)).toEqual(['a', 'x', 'b']);
  });
  it('dragging to either member of a block keeps the block whole', () => {
    const rows = [{ id: 'x', blockPlaylistId: null }, { id: 'a', blockPlaylistId: 'p1' }, { id: 'b', blockPlaylistId: 'p1' }, { id: 'y', blockPlaylistId: null }];
    expect(movePlaylistItem(rows, 0, 1).map(i => i.id)).toEqual(['a', 'b', 'x', 'y']);
    expect(movePlaylistItem(rows, 3, 2).map(i => i.id)).toEqual(['x', 'y', 'a', 'b']);
    expect(movePlaylistItem(rows, 2, 0).map(i => i.id)).toEqual(['a', 'b', 'x', 'y']);
  });
  it('duplicates the whole locked playlist as a separate adjacent block', () => {
    const rows = [{ id: 'a', blockPlaylistId: 'p1' }, { id: 'b', blockPlaylistId: 'p1' }, { id: 'c', blockPlaylistId: null }];
    let id = 0;
    const next = duplicatePlaylistItem(rows, 1, () => `copy-${++id}`);
    expect(next.map(i => i.id)).toEqual(['a', 'b', 'copy-1', 'copy-2', 'c']);
    expect(playlistItemRun(next, 0)).toEqual({ start: 0, end: 2 });
    expect(playlistItemRun(next, 2)).toEqual({ start: 2, end: 4 });
    expect(changePlaylistItem(next, 2, 'remove').map(i => i.id)).toEqual(['a', 'b', 'c']);
    expect(changePlaylistItem(next, 2, 'up').map(i => i.id)).toEqual(['copy-1', 'copy-2', 'a', 'b', 'c']);
  });
  it('inserts a dropped medium in front of the frame it was dropped on', () => {
    const rows = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    expect(insertPlaylistItemAt(rows, 1, { id: 'new' }).map(i => i.id)).toEqual(['a', 'new', 'b', 'c']);
    expect(insertPlaylistItemAt(rows, 3, { id: 'new' }).map(i => i.id)).toEqual(['a', 'b', 'c', 'new']);
    expect(insertPlaylistItemAt(rows, -1, { id: 'new' }).map(i => i.id)).toEqual(['new', 'a', 'b', 'c']);
    expect(rows.map(i => i.id)).toEqual(['a', 'b', 'c']);
  });
  it('never inserts a medium inside a locked playlist block', () => {
    const rows: { id: string; blockPlaylistId: string | null }[] = [{ id: 'a', blockPlaylistId: 'p1' }, { id: 'b', blockPlaylistId: 'p1' }];
    const next = insertPlaylistItemAt(rows, 1, { id: 'new', blockPlaylistId: null });
    expect(next.map(i => i.id)).toEqual(['new', 'a', 'b']);
    expect(playlistItemRun(next, 1)).toEqual({ start: 1, end: 3 });
  });
});