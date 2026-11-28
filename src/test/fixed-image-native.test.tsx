import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import { FixedImage } from '@/components/fixed-image';
import { DEFAULT_OVERLAY } from '@/lib/screen-overlay';

const plugin = vi.hoisted(() => ({ setImageOverlay: vi.fn(), clearImageOverlay: vi.fn() }));
vi.mock('@capacitor/core', () => ({ registerPlugin: () => plugin }));
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.resetAllMocks(); });

function imageMocks() {
  const draw = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage: draw } as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,local-image');
  vi.stubGlobal('Image', class {
    onload: (() => void) | null = null;
    naturalWidth = 640; naturalHeight = 360; crossOrigin = '';
    set src(_value: string) { queueMicrotask(() => this.onload?.()); }
  });
  return draw;
}
describe('Fixed native image layer', () => {
  it('sends one rasterized frame with the saved placement, rotation and opacity', async () => {
    const draw = imageMocks(); plugin.setImageOverlay.mockResolvedValue(undefined); plugin.clearImageOverlay.mockResolvedValue(undefined);
    const view = render(<FixedImage url="blob:cached-local-image" settings={{ ...DEFAULT_OVERLAY, enabled: true, x: 4, y: 72, opacity: 70 }} native rotation={90} />);
    await waitFor(() => expect(plugin.setImageOverlay).toHaveBeenCalledTimes(1));
    expect(draw).toHaveBeenCalledTimes(1);
    expect(plugin.setImageOverlay).toHaveBeenCalledWith({ session: expect.any(String), image: 'data:image/png;base64,local-image', rectangle: { x: 0.04, y: 0.72, width: 0.18, height: 0.24 }, rotation: 90, opacity: 0.7 });
    const session = plugin.setImageOverlay.mock.calls[0]?.[0]?.session;
    view.unmount();
    await waitFor(() => expect(plugin.clearImageOverlay).toHaveBeenCalledWith({ session }));
  });
  it('removes its native session if unmounted while the native image is being installed', async () => {
    imageMocks(); let finish: (() => void) | undefined;
    plugin.setImageOverlay.mockImplementation(() => new Promise<void>(resolve => { finish = resolve; }));
    plugin.clearImageOverlay.mockResolvedValue(undefined);
    const view = render(<FixedImage url="blob:cached-local-image" settings={{ ...DEFAULT_OVERLAY, enabled: true }} native />);
    await waitFor(() => expect(plugin.setImageOverlay).toHaveBeenCalledTimes(1));
    const session = plugin.setImageOverlay.mock.calls[0]?.[0]?.session;
    view.unmount(); finish?.();
    await waitFor(() => expect(plugin.clearImageOverlay).toHaveBeenCalledWith({ session }));
  });
});