import { describe, expect, it } from 'vitest';
import { MEDIA_DRAG_TYPE, readDraggedMedia } from '@/lib/media-drag';

describe('library media drag', () => {
  it('accepts an existing library media identifier', () => {
    expect(readDraggedMedia({ getData: type => type === MEDIA_DRAG_TYPE ? 'photo-1' : '' }, ['photo-1'])).toBe('photo-1');
  });
  it('rejects a foreign or removed media identifier', () => {
    expect(readDraggedMedia({ getData: () => 'foreign-media' }, ['photo-1'])).toBeNull();
  });
  it('does not follow text or dragged URLs', () => {
    expect(readDraggedMedia({ getData: type => type === 'text/plain' ? 'https://example.com' : '' }, ['photo-1'])).toBeNull();
  });
});