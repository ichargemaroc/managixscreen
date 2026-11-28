export const MEDIA_DRAG_TYPE = 'application/x-screenflow-media';

export function readDraggedMedia(transfer: Pick<DataTransfer, 'getData'>, availableIds: readonly string[]): string | null {
  const id = transfer.getData(MEDIA_DRAG_TYPE);
  return availableIds.includes(id) ? id : null;
}