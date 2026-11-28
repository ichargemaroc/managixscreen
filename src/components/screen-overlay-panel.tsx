import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Save, Trash2, ArrowUpLeft, ArrowUp, ArrowUpRight, ArrowLeft, Circle, ArrowRight, ArrowDownLeft, ArrowDown, ArrowDownRight } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FixedImage } from './fixed-image';
import { DEFAULT_OVERLAY, positionOverlay, type OverlaySettings } from '@/lib/screen-overlay';
import { mediaPreviewOptions, saveScreenOverlay, type Media, type Screen } from '@/lib/store';

const positions = [
  { Icon: ArrowUpLeft, name: 'En haut à gauche' }, { Icon: ArrowUp, name: 'En haut au centre' }, { Icon: ArrowUpRight, name: 'En haut à droite' },
  { Icon: ArrowLeft, name: 'Au milieu à gauche' }, { Icon: Circle, name: 'Au centre' }, { Icon: ArrowRight, name: 'Au milieu à droite' },
  { Icon: ArrowDownLeft, name: 'En bas à gauche' }, { Icon: ArrowDown, name: 'En bas au centre' }, { Icon: ArrowDownRight, name: 'En bas à droite' },
];
function OverlayPreview({ media, settings }: { media: Media; settings: OverlaySettings }) {
  const { data, isError } = useQuery(mediaPreviewOptions(media));
  return isError ? <p className="p-4 text-sm text-player-foreground">Image indisponible</p> : <FixedImage url={data ?? ''} settings={settings} />;
}
export function ScreenOverlayPanel({ screen, media, onChange }: { screen: Screen; media: Media[]; onChange: () => void }) {
  const [mediaId, setMediaId] = useState(screen.overlayMediaId ?? 'none');
  const [settings, setSettings] = useState<OverlaySettings>(screen.overlaySettings ?? DEFAULT_OVERLAY);
  const [busy, setBusy] = useState(false);
  const images = media.filter(m => m.type === 'image');
  const selected = images.find(m => m.id === mediaId);
  const dirty = mediaId !== (screen.overlayMediaId ?? 'none') || JSON.stringify(settings) !== JSON.stringify(screen.overlaySettings ?? DEFAULT_OVERLAY);
  const change = (key: 'width' | 'height' | 'x' | 'y' | 'opacity', value: number) => setSettings(s => {
    const next = { ...s, [key]: value };
    return { ...next, x: Math.min(next.x, 100 - next.width), y: Math.min(next.y, 100 - next.height) };
  });
  return <section aria-label="Image fixe" className="mb-8 border-b border-border pb-8">
    <div className="mb-6 flex items-center justify-between gap-4"><Label htmlFor="screen-overlay-enabled" className="text-lg font-semibold">Image fixe</Label><Switch id="screen-overlay-enabled" checked={settings.enabled} disabled={busy} onCheckedChange={enabled => setSettings(s => ({ ...s, enabled }))} /></div>
    <div className="grid min-w-0 gap-8 lg:grid-cols-2">
      <div className="min-w-0 space-y-5">
        <div className="space-y-2"><Label htmlFor="screen-overlay-image">Logo, QR code ou image</Label><Select value={mediaId} disabled={busy} onValueChange={value => { setMediaId(value); setSettings(s => ({ ...s, enabled: value !== 'none' })); }}><SelectTrigger id="screen-overlay-image" className="w-full"><SelectValue placeholder="Choisir une image" /></SelectTrigger><SelectContent><SelectItem value="none">Aucune image</SelectItem>{images.map(m => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}</SelectContent></Select></div>
        <div className="flex flex-wrap items-center gap-6"><Label>Emplacement</Label><div className="grid grid-cols-3 gap-1">{positions.map(({ Icon, name }, i) => {
          const target = positionOverlay(settings, i % 3, Math.floor(i / 3));
          const active = settings.x === target.x && settings.y === target.y;
          return <Button type="button" key={name} size="icon" variant={active ? 'secondary' : 'outline'} aria-label={name} title={name} aria-pressed={active} disabled={busy} onClick={() => setSettings(target)}><Icon className="size-4" /></Button>;
        })}</div></div>
        <div className="grid gap-5 sm:grid-cols-2">{([
          ['width', 'Largeur', 1, 100], ['height', 'Hauteur', 1, 100], ['x', 'Position horizontale', 0, 100 - settings.width], ['y', 'Position verticale', 0, 100 - settings.height], ['opacity', 'Opacité', 0, 100],
        ] as const).map(([key, label, min, max]) => <div key={key} className="min-w-0 space-y-3"><div className="flex justify-between gap-2 text-sm"><Label>{label}</Label><span className="tabular-nums text-muted-foreground">{Math.round(settings[key])} %</span></div><Slider aria-label={label} value={[settings[key]]} min={min} max={max} step={1} disabled={busy || max === 0} onValueChange={([value]) => { if (value !== undefined) change(key, value); }} /></div>)}</div>
      </div>
      <div className="min-w-0"><div className="screen-overlay-preview" data-orientation={(screen.displayRotation ?? 0) % 180 ? 'portrait' : 'landscape'} aria-label="Emplacement de l’image sur la TV">{selected && <OverlayPreview media={selected} settings={settings} />}</div></div>
    </div>
    <div className="mt-6 flex flex-wrap justify-end gap-3"><Button variant="outline" disabled={busy || mediaId === 'none'} onClick={() => { setMediaId('none'); setSettings(s => ({ ...s, enabled: false })); }}><Trash2 />Retirer</Button><Button variant="outline" disabled={busy || !dirty} onClick={() => { setMediaId(screen.overlayMediaId ?? 'none'); setSettings(screen.overlaySettings ?? DEFAULT_OVERLAY); }}>Annuler</Button><Button disabled={busy || !dirty || settings.enabled && !selected} onClick={async () => {
      setBusy(true); try { await saveScreenOverlay(screen.id, mediaId === 'none' ? null : mediaId, settings); onChange(); toast.success('Image fixe enregistrée'); } catch (error) { toast.error(error instanceof Error ? error.message : 'Enregistrement impossible'); } finally { setBusy(false); }
    }}><Save />{busy ? 'Enregistrement…' : 'Enregistrer l’image fixe'}</Button></div>
  </section>;
}