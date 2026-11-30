import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Music2, Upload, Trash2, Save, ArrowUp, ArrowDown, Plus } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { screenMusicOptions, saveScreenMusic, removeScreenMusic, playlistMusicOptions, savePlaylistMusic, removePlaylistMusic, formatBytes, formatDuration, useStore, playlistMusicTracksOptions, savePlaylistMusicTracks, playlistMusicSettingsOptions, savePlaylistMusicSettings } from '@/lib/store';
import { defaultMusicSettings, validateMusicFile, type MusicSettings } from '@/lib/background-music';

type Target = { kind: 'screen' | 'playlist'; id: string };

export function ScreenMusicPanel({ screenId }: { screenId: string }) {
  return <MusicPanel target={{ kind: 'screen', id: screenId }} />;
}

export function PlaylistMusicPanel({ playlistId }: { playlistId: string }) {
  return <><LibraryTracks playlistId={playlistId} /><MusicSettingsPanel playlistId={playlistId} /></>;
}

function MusicSettingsPanel({ playlistId }: { playlistId: string }) {
  const query = useQuery(playlistMusicSettingsOptions(playlistId));
  if (query.isPending) return null;
  if (query.isError) return <p role="alert" className="mt-4 text-sm text-destructive">Réglages de la musique indisponibles.</p>;
  return <MusicSettingsForm key={JSON.stringify(query.data)} playlistId={playlistId} initial={query.data} />;
}

function MusicSettingsForm({ playlistId, initial }: { playlistId: string; initial: MusicSettings }) {
  const client = useQueryClient();
  const [settings, setSettings] = useState<MusicSettings>(initial);
  const [busy, setBusy] = useState(false);
  const save = async (next: MusicSettings) => {
    setSettings(next); setBusy(true);
    try { await savePlaylistMusicSettings(playlistId, next); await client.invalidateQueries({ queryKey: ['playlist-music-settings', playlistId] }); toast.success('Réglages de la musique enregistrés'); }
    catch (e) { setSettings(initial); toast.error(e instanceof Error ? e.message : 'Échec de l’enregistrement.'); }
    finally { setBusy(false); }
  };
  return <div className="mt-4 space-y-4 border-t pt-4" aria-label="Réglages de la playlist musicale">
    <div className="flex items-center justify-between gap-4"><Label htmlFor={`pl-music-on-${playlistId}`}>Activer la musique</Label><Switch id={`pl-music-on-${playlistId}`} checked={settings.enabled} disabled={busy} onCheckedChange={enabled => void save({ ...settings, enabled })} /></div>
    <div className="space-y-3"><div className="flex justify-between"><Label>Volume</Label><span className="text-sm tabular-nums">{settings.volume} %</span></div>
      <Slider aria-label="Volume de la musique" value={[settings.volume]} min={0} max={100} step={1} disabled={busy || !settings.enabled} onValueChange={v => { const volume = v[0]; if (volume !== undefined) setSettings(s => ({ ...s, volume })); }} onValueCommit={v => { const volume = v[0]; if (volume !== undefined) void save({ ...settings, volume }); }} /></div>
    <div className="flex items-center justify-between gap-4"><Label htmlFor={`pl-music-video-${playlistId}`}>Couper pendant les vidéos</Label><Switch id={`pl-music-video-${playlistId}`} checked={settings.pause_on_video} disabled={busy || !settings.enabled} onCheckedChange={pause_on_video => void save({ ...settings, pause_on_video })} /></div>
  </div>;
}

function LibraryTracks({ playlistId }: { playlistId: string }) {
  const { audio } = useStore(); const client = useQueryClient();
  const query = useQuery(playlistMusicTracksOptions(playlistId));
  const [busy, setBusy] = useState(false); const [pick, setPick] = useState('');
  const tracks = query.data ?? [];
  const save = async (ids: string[]) => {
    setBusy(true);
    try { await savePlaylistMusicTracks(playlistId, ids); await client.invalidateQueries({ queryKey: ['playlist-music-tracks', playlistId] }); toast.success('Playlist musicale enregistrée'); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Échec de l’enregistrement.'); }
    finally { setBusy(false); }
  };
  const ids = tracks.map(t => t.mediaId);
  const move = (i: number, d: number) => { const next = [...ids]; const [x] = next.splice(i, 1); if (x) next.splice(i + d, 0, x); void save(next); };
  const available = audio.filter(a => !ids.includes(a.id));
  return <section className="mt-8 space-y-4 border-t pt-6" aria-label="Playlist musicale">
    <h2 className="flex items-center gap-2 font-display text-lg font-semibold"><Music2 className="size-5 text-primary" /> Playlist musicale</h2>
    <p className="text-sm text-muted-foreground">Morceaux de la médiathèque joués à la suite et en boucle sur toutes les TV qui affichent cette playlist.</p>
    {query.isError ? <p role="alert" className="text-sm text-destructive">Musiques indisponibles.</p> : tracks.length === 0 ? <p className="text-sm text-muted-foreground">Aucun morceau sélectionné.</p> :
      <ol className="divide-y border-y">{tracks.map((t, i) => <li key={t.mediaId} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-2">
        <span className="w-6 text-right text-sm tabular-nums text-muted-foreground">{i + 1}</span>
        <div className="min-w-0"><p className="truncate text-sm font-medium">{t.name}</p><p className="text-xs text-muted-foreground">{formatBytes(t.size)}{t.duration ? ` · ${formatDuration(t.duration)}` : ''}</p></div>
        <div className="flex shrink-0">
          <Button size="icon" variant="ghost" aria-label={`Monter ${t.name}`} disabled={busy || i === 0} onClick={() => move(i, -1)}><ArrowUp /></Button>
          <Button size="icon" variant="ghost" aria-label={`Descendre ${t.name}`} disabled={busy || i === tracks.length - 1} onClick={() => move(i, 1)}><ArrowDown /></Button>
          <Button size="icon" variant="ghost" aria-label={`Retirer ${t.name}`} disabled={busy} onClick={() => void save(ids.filter(id => id !== t.mediaId))}><Trash2 /></Button>
        </div>
      </li>)}</ol>}
    {audio.length === 0 ? <p className="text-sm text-muted-foreground">Importez des MP3 dans la Médiathèque pour les ajouter ici.</p> :
      <div className="flex flex-wrap gap-2">
        <Select value={pick} onValueChange={setPick} disabled={busy || !available.length}><SelectTrigger className="min-w-0 flex-1 sm:max-w-sm" aria-label="Morceau à ajouter"><SelectValue placeholder={available.length ? 'Choisir un morceau…' : 'Tous les morceaux sont ajoutés'} /></SelectTrigger>
          <SelectContent>{available.map(a => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent></Select>
        <Button type="button" variant="outline" disabled={busy || !pick} onClick={() => { void save([...ids, pick]); setPick(''); }}><Plus />Ajouter</Button>
      </div>}
  </section>;
}

function MusicPanel({ target }: { target: Target }) {
  const screenId = target.id;
  const screenQuery = useQuery({ ...screenMusicOptions(target.id), enabled: target.kind === 'screen' });
  const playlistQuery = useQuery({ ...playlistMusicOptions(target.id), enabled: target.kind === 'playlist' });
  const query = target.kind === 'playlist' ? playlistQuery : screenQuery;
  if (query.isPending) return <section className="mt-8 border-t py-6 text-muted-foreground">Chargement de la musique…</section>;
  if (query.isError) return <section className="mt-8 border-t py-6"><p role="alert">Musique indisponible.</p><Button variant="outline" onClick={() => void query.refetch()}>Réessayer</Button></section>;
  return <MusicForm key={`${screenId}:${query.data?.track_id ?? 'none'}:${query.data?.enabled}:${query.data?.volume}:${query.data?.pause_on_video}`} screenId={screenId} target={target} track={query.data} />;
}

function MusicForm({ screenId, target, track }: { screenId: string; target: Target; track: { name: string; size: number; enabled: boolean; volume: number; pause_on_video: boolean; previewUrl: string } | null }) {
  const client = useQueryClient(); const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | undefined>();
  const [settings, setSettings] = useState<MusicSettings>(track ? { enabled: track.enabled, volume: track.volume, pause_on_video: track.pause_on_video } : defaultMusicSettings);
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const exists = Boolean(track || file);
  const act = async (remove = false) => {
    setBusy(true); setError('');
    try {
      const playlist = target.kind === 'playlist';
      if (remove) await (playlist ? removePlaylistMusic(screenId) : removeScreenMusic(screenId)); else await (playlist ? savePlaylistMusic(screenId, settings, file) : saveScreenMusic(screenId, settings, file));
      await client.invalidateQueries({ queryKey: [playlist ? 'playlist-music' : 'screen-music', screenId] }); setFile(undefined);
      toast.success(remove ? 'Musique retirée' : 'Musique enregistrée');
    } catch (e) { setError(e instanceof Error ? e.message : 'La musique n’a pas pu être enregistrée.'); }
    finally { setBusy(false); }
  };
  return <section className="mt-8 space-y-5 border-t pt-6" aria-label="Musique de fond">
    <h2 className="flex items-center gap-2 font-display text-lg font-semibold"><Music2 className="size-5 text-primary" /> Musique de fond</h2>
    <p className="text-sm text-muted-foreground">{target.kind === 'playlist' ? 'Diffusée sur toutes les TV qui affichent cette playlist.' : 'Utilisée seulement si la playlist de cette TV n’a pas de musique.'}</p>
    <input ref={input} type="file" accept=".mp3,audio/mpeg" className="hidden" aria-label="Fichier MP3" disabled={busy} onChange={async e => {
      const selected = e.target.files?.[0]; e.target.value = ''; if (!selected) return;
      try { await validateMusicFile(selected); setFile(selected); setError(''); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Fichier non reconnu.'); }
    }} />
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0 flex-1"><p className="break-words font-medium">{file?.name ?? track?.name ?? 'Aucune musique'}</p><p className="text-sm text-muted-foreground">{file ? `${formatBytes(file.size)} · Non enregistré` : track ? formatBytes(track.size) : 'MP3 · 50 Mo maximum'}</p></div>
      <Button type="button" variant="outline" disabled={busy} onClick={() => input.current?.click()}><Upload />{exists ? 'Remplacer le MP3' : 'Importer un MP3'}</Button>
    </div>
    {track?.previewUrl && !file && <audio controls preload="none" src={track.previewUrl} className="w-full" aria-label="Aperçu de la musique" />}
    <div className="flex items-center justify-between gap-4"><Label htmlFor={`music-enabled-${screenId}`}>Lecture en boucle</Label><Switch id={`music-enabled-${screenId}`} checked={settings.enabled} disabled={busy || !exists} onCheckedChange={enabled => setSettings(s => ({ ...s, enabled }))} /></div>
    <div className="space-y-3"><div className="flex justify-between"><Label>Volume</Label><span className="text-sm tabular-nums">{settings.volume} %</span></div><Slider aria-label="Volume de la musique" value={[settings.volume]} min={0} max={100} step={1} disabled={busy || !exists} onValueChange={values => { const volume = values[0]; if (volume !== undefined) setSettings(s => ({ ...s, volume })); }} /></div>
    <div className="flex items-center justify-between gap-4"><Label htmlFor={`music-video-${screenId}`}>Couper pendant les vidéos</Label><Switch id={`music-video-${screenId}`} checked={settings.pause_on_video} disabled={busy || !exists} onCheckedChange={pause_on_video => setSettings(s => ({ ...s, pause_on_video }))} /></div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="flex flex-wrap gap-3"><Button type="button" disabled={busy || !exists} onClick={() => void act()}><Save />{busy ? 'Enregistrement…' : 'Enregistrer la musique'}</Button>{track && <Button type="button" variant="outline" aria-label="Retirer la musique" disabled={busy} onClick={() => void act(true)}><Trash2 /></Button>}</div>
  </section>;
}