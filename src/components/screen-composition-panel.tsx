import { Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Volume2, Columns2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useStore, layoutsOptions, assignComposition, type Screen } from '@/lib/store';
import { zoneRect } from '@/lib/multi-zone';

export function ScreenCompositionPanel({ screen }: { screen: Screen }) {
  const { data } = useQuery(layoutsOptions);
  const { playlists, walls } = useStore();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const inWall = walls.some((w) => w.members.some((m) => m.screen_id === screen.id));
  const assigned = data?.assignments.find((a) => a.screen_id === screen.id)?.layout_id ?? 'standard';
  const layout = data?.layouts.find((l) => l.id === assigned);
  return <section className="space-y-4">
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4"><h2 className="min-w-0 text-lg font-semibold">Multi-zones</h2><Button asChild variant="outline" size="sm"><Link to="/multi-zones"><Columns2 className="size-4" />Gérer les compositions</Link></Button></div>
    <div className="space-y-2"><Label htmlFor="screen-composition">Mode d’affichage</Label>
      <Select value={assigned} disabled={busy || !data || inWall || screen.enabled === false} onValueChange={async (value) => { setBusy(true); try { await assignComposition(screen.id, value === 'standard' ? null : value); await qc.invalidateQueries({ queryKey: ['screen-layouts'] }); toast.success('Affectation enregistrée'); } catch (e) { toast.error(e instanceof Error ? e.message : 'Affectation refusée'); } finally { setBusy(false); } }}>
        <SelectTrigger id="screen-composition" className="w-full sm:w-80"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="standard">Playlist standard (plein écran)</SelectItem>{data?.layouts.map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}</SelectContent>
      </Select>
      <p className="text-xs text-muted-foreground">{inWall ? 'Cette TV fait partie d’un mur d’images : la composition n’est pas disponible.' : 'Une composition affiche plusieurs playlists en même temps sur cette TV.'}</p>
    </div>
    {layout && <div aria-label="Aperçu de la composition" className="relative aspect-video max-w-md overflow-hidden rounded-md bg-player-background">{layout.zones.map((z, i) => <div key={z.id} style={zoneRect(z)} className="absolute flex items-center justify-center border border-player-foreground/30 p-2 text-center text-player-foreground"><span className="text-xs">{playlists.find((p) => p.id === z.playlist_id)?.name ?? 'Playlist indisponible'}{z.audio && <Volume2 className="mx-auto mt-1 size-3" />}<small className="block opacity-70">Zone {i + 1}</small></span></div>)}</div>}
  </section>;
}
