export const MEDIA_DRAG_TYPE = 'application/x-screenflow-media';
export const PLAYLIST_DRAG_TYPE = 'application/x-screenflow-playlist';

export function readDraggedMedia(transfer: Pick<DataTransfer, 'getData'>, availableIds: readonly string[]): string | null {
  const id = transfer.getData(MEDIA_DRAG_TYPE);
  return availableIds.includes(id) ? id : null;
}

export function readDraggedPlaylist(transfer: Pick<DataTransfer, 'getData'>, availableIds: readonly string[]): string | null {
  const id = transfer.getData(PLAYLIST_DRAG_TYPE);
  return availableIds.includes(id) ? id : null;
}