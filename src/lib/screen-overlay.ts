import { z } from 'zod';

export const overlaySettingsSchema = z.object({
  enabled: z.boolean(),
  x: z.number().finite().min(0).max(99),
  y: z.number().finite().min(0).max(99),
  width: z.number().finite().min(1).max(100),
  height: z.number().finite().min(1).max(100),
  opacity: z.number().finite().min(0).max(100),
}).strict().refine(s => s.x + s.width <= 100 && s.y + s.height <= 100, 'L’image doit rester dans l’écran.');
export type OverlaySettings = z.infer<typeof overlaySettingsSchema>;
export const DEFAULT_OVERLAY: OverlaySettings = { enabled: false, x: 78, y: 4, width: 18, height: 24, opacity: 100 };
export function overlayRect(settings: OverlaySettings) {
  return { left: `${settings.x}%`, top: `${settings.y}%`, width: `${settings.width}%`, height: `${settings.height}%`, opacity: settings.opacity / 100 };
}
export function positionOverlay(settings: OverlaySettings, column: number, row: number): OverlaySettings {
  const coordinate = (size: number, index: number) => index === 1 ? (100 - size) / 2 : index === 0 ? Math.min(4, 100 - size) : Math.max(0, 96 - size);
  return { ...settings, x: coordinate(settings.width, column), y: coordinate(settings.height, row) };
}