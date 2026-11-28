import { describe, expect, it } from 'vitest';
import { DEFAULT_OVERLAY, overlayRect, overlaySettingsSchema, positionOverlay } from '@/lib/screen-overlay';
import { contentItems, contentSchema } from '@/player/protocol';

describe('Fixed screen image', () => {
  it('places the fixed image at the requested corner without exceeding the screen', () => {
    const placed = positionOverlay({ ...DEFAULT_OVERLAY, enabled: true, width: 20, height: 30 }, 0, 2);
    expect(placed.x).toBe(4); expect(placed.y).toBe(66);
    expect(overlayRect(placed)).toEqual({ left: '4%', top: '66%', width: '20%', height: '30%', opacity: 1 });
    for (const width of [1, 18, 95, 100]) for (const height of [1, 24, 95, 100]) for (const row of [0, 1, 2]) for (const col of [0, 1, 2]) {
      expect(overlaySettingsSchema.safeParse(positionOverlay({ ...placed, width, height }, col, row)).success).toBe(true);
    }
  });
  it('rejects placement outside the screen and invalid opacity', () => {
    expect(overlaySettingsSchema.safeParse({ ...DEFAULT_OVERLAY, x: 90, width: 20 }).success).toBe(false);
    expect(overlaySettingsSchema.safeParse({ ...DEFAULT_OVERLAY, opacity: 101 }).success).toBe(false);
  });
  it('adds an enabled image to downloads without adding it to the slideshow', () => {
    const id = 'a67f4500-b2f4-4049-9a31-5433f14aad57';
    const content = contentSchema.parse({ screen_id: id, assignment_updated_at: 'now', last_sync_at: 'now', playlist: null, image_overlay: { settings: { ...DEFAULT_OVERLAY, enabled: true }, media: { id, name: 'QR code', type: 'image', size: 4, duration: null, download_url: 'https://example.test/qr.png' } } });
    expect(contentItems(content).map(i => i.media.name)).toEqual(['QR code']);
    expect(content.playlist).toBeNull();
    if (!content.image_overlay) throw new Error('Missing overlay fixture');
    expect(contentItems({ ...content, image_overlay: { ...content.image_overlay, settings: DEFAULT_OVERLAY } })).toHaveLength(0);
  });
});