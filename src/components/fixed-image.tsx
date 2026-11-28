import { useEffect, useRef, useState } from 'react';
import { overlayRect, type OverlaySettings } from '@/lib/screen-overlay';
import type { DisplayRotation } from '@/lib/display-rotation';

// Rasterize a single frame: even an animated image remains a fixed logo.
export function FixedImage({ url, settings, native = false, rotation = 0 }: { url: string; settings: OverlaySettings; native?: boolean; rotation?: DisplayRotation }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [nativeShown, setNativeShown] = useState(false);
  useEffect(() => {
    setNativeShown(false);
    if (!settings.enabled || !url) return;
    let live = true;
    const session = crypto.randomUUID();
    const image = new Image(); image.crossOrigin = 'anonymous';
    const configure = async () => {
      const element = canvas.current;
      if (!live || !element) return;
      const scale = Math.min(1, 2048 / Math.max(image.naturalWidth, image.naturalHeight));
      element.width = Math.max(1, Math.round(image.naturalWidth * scale)); element.height = Math.max(1, Math.round(image.naturalHeight * scale));
      element.getContext('2d')?.drawImage(image, 0, 0, element.width, element.height);
      if (native) {
        const { registerPlugin } = await import('@capacitor/core');
        if (!live) return;
        const plugin = registerPlugin<{ setImageOverlay(options: unknown): Promise<void>; clearImageOverlay(options: { session: string }): Promise<void> }>('WebpagePlayer');
        try {
          await plugin.setImageOverlay({ session, image: element.toDataURL('image/png'), rotation, rectangle: { x: settings.x / 100, y: settings.y / 100, width: settings.width / 100, height: settings.height / 100 }, opacity: settings.opacity / 100 });
          if (live) setNativeShown(true); else await plugin.clearImageOverlay({ session });
        } catch { /* Older APKs keep the web image for ordinary media. */ }
      }
    };
    image.onload = () => { void configure(); }; image.src = url;
    return () => {
      live = false; image.onload = null;
      if (native) void import('@capacitor/core').then(({ registerPlugin }) => registerPlugin<{ clearImageOverlay(options: { session: string }): Promise<void> }>('WebpagePlayer').clearImageOverlay({ session })).catch(() => {});
    };
  }, [url, settings.enabled, settings.x, settings.y, settings.width, settings.height, settings.opacity, native, rotation]);
  if (!settings.enabled || !url) return null;
  return <div className="tv-fixed-image" data-native={nativeShown} style={overlayRect(settings)}><canvas ref={canvas} role="img" aria-label="Image fixe" /></div>;
}