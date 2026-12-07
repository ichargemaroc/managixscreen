import { useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, ListVideo, Lock, Play, Plus, Minus, Search, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MediaThumbnail } from '@/components/media-thumbnail';
import { VideoThumbnail } from '@/components/video-thumbnail';
import { WebpagePreview } from '@/components/webpage-preview';
import { mediaPreviewOptions, type Media, type Playlist, type PlaylistItem } from '@/lib/store';
import { changePlaylistItem, movePlaylistItem, playlistItemRun } from '@/lib/playlist-item-actions';
import { MEDIA_DRAG_TYPE, readDraggedMedia } from '@/lib/media-drag';

/** One visible frame of the storyboard: a single medium, or a whole locked playlist block. */
type Cell = {
  key: string;
  start: number;
  item: PlaylistItem;
  media: Media | null;
  name: string;
  seconds: number;
  block: boolean;
  count: number;
};

const KINDS = [
  { value: 'all', label: 'Tous' },
  { value: 'image', label: 'Images' },
  { value: 'video', label: 'Vidéos' },
  { value: 'webpage', label: 'Pages web' },
] as const;

const typeLabel = (media: Media) =>
  media.type === 'video' ? 'Vidéo' : media.type === 'webpage' ? 'Page web' : media.type === 'audio' ? 'Musique' : 'Image';

/**
 * Visual composition of a playlist: a filmstrip of TV frames on the left, the selected
 * frame shown large on the right. It only edits the playlist it is given.
 */
export function PlaylistStoryboard({
  items, media, playlists, busy, onItemsChange, onAddMedia, onInsertMedia, onPreview,
}: {
  items: PlaylistItem[];
  media: Media[];
  playlists: Playlist[];
  busy: boolean;
  onItemsChange: (next: PlaylistItem[]) => void;
  onAddMedia: (mediaId: string) => void;
  onInsertMedia: (mediaId: string, index: number) => void;
  onPreview: () => void;
}) {
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dropAt, setDropAt] = useState<number | null>(null);
  const [shelfDrop, setShelfDrop] = useState(false);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<(typeof KINDS)[number]['value']>('all');
  const search = useRef<HTMLInputElement>(null);

  const cells = useMemo<Cell[]>(() => {
    const out: Cell[] = [];
    let i = 0;
    while (i < items.length) {
      const item = items[i];
      if (!item) break;
      const run = playlistItemRun(items, i);
      const entries = items.slice(run.start, run.end);
      const first = entries[0];
      if (!first) { i = run.end; continue; }
      const block = Boolean(item.blockPlaylistId);
      const found = media.find((m) => m.id === first.mediaId) ?? null;
      out.push({
        key: first.id,
        start: run.start,
        item: first,
        media: found,
        name: block
          ? (playlists.find((p) => p.id === item.blockPlaylistId)?.name ?? 'Playlist')
          : (found?.name ?? 'Média retiré de la médiathèque'),
        seconds: entries.reduce((total, entry) => total + entry.duration, 0),
        block,
        count: entries.length,
      });
      i = run.end;
    }
    return out;
  }, [items, media, playlists]);

  const selected = cells.find((cell) => cell.key === selectedKey) ?? cells[0];
  const shown = media.filter((m) => (kind === 'all' || m.type === kind) && m.name.toLowerCase().includes(query.trim().toLowerCase()));
  const mediaIds = media.map((m) => m.id);

  const dropOnCell = (cell: Cell) => (event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setDropAt(null);
    const from = dragFrom;
    setDragFrom(null);
    if (from !== null && from !== cell.start) { onItemsChange(movePlaylistItem(items, from, cell.start)); return; }
    const id = readDraggedMedia(event.dataTransfer, mediaIds);
    if (id) onInsertMedia(id, cell.start);
  };

  const dropOnStrip = (event: React.DragEvent) => {
    event.preventDefault();
    setShelfDrop(false);
    const id = readDraggedMedia(event.dataTransfer, mediaIds);
    if (id) onAddMedia(id);
  };

  const focusSearch = () => {
    search.current?.focus();
    search.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };

  return (
    <div className="grid min-w-0 gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
      <div className="min-w-0">
        <section aria-label="Ordre de diffusion" className="min-w-0">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
            <h2 className="min-w-0 truncate text-lg font-semibold">Ordre de diffusion</h2>
            <span className="text-xs text-muted-foreground">{items.length} élément(s) · {cells.reduce((t, c) => t + c.seconds, 0)} s</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Faites glisser une vignette pour changer son passage, ou déposez un média de la bibliothèque à l’endroit voulu.</p>
          <ol
            className="storyboard-strip mt-3 list-none rounded-lg"
            onDragOver={(event) => { if (busy || !event.dataTransfer.types.includes(MEDIA_DRAG_TYPE)) return; event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; setShelfDrop(true); }}
            onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setShelfDrop(false); }}
            onDrop={dropOnStrip}
            data-drop={shelfDrop}
          >
            {cells.length === 0 ? (
              <li className="flex min-h-28 flex-1 items-center justify-center rounded-lg border border-dashed border-border bg-secondary/40 px-4 text-center text-sm text-muted-foreground">
                Cette playlist est vide : glissez un média ici, ou ajoutez-le depuis la bibliothèque.
              </li>
            ) : cells.map((cell) => (
              <li
                key={cell.key}
                className="storyboard-cell"
                data-selected={selected?.key === cell.key}
                data-drop={dropAt === cell.start}
                draggable={!busy}
                onDragStart={(event) => {
                  if (busy) { event.preventDefault(); return; }
                  event.dataTransfer.setData('text/plain', String(cell.start));
                  event.dataTransfer.effectAllowed = 'move';
                  setDragFrom(cell.start);
                }}
                onDragEnd={() => { setDragFrom(null); setDropAt(null); }}
                onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = dragFrom === null ? 'copy' : 'move'; setDropAt(cell.start); }}
                onDrop={dropOnCell(cell)}
              >
                <button type="button" className="block w-full" onClick={() => setSelectedKey(cell.key)} aria-label={`Afficher ${cell.name}`}>
                  <span className="tv-bezel block rounded-lg p-1">
                    <span className="storyboard-frame tv-panel block rounded-sm">
                      <FrameThumb cell={cell} />
                      <span className="absolute left-1.5 top-1.5 rounded-full bg-player-background/85 px-1.5 py-0.5 text-[11px] font-medium text-player-foreground">{cell.start + 1}</span>
                      <span className="absolute bottom-1.5 right-1.5 rounded-full bg-player-background/85 px-1.5 py-0.5 text-[11px] tabular-nums text-player-foreground">{cell.seconds} s</span>
                    </span>
                  </span>
                  <span className="mt-2 flex items-center gap-1.5">
                    {cell.block && <Lock className="size-3 shrink-0 text-muted-foreground" />}
                    <span className="min-w-0 truncate text-xs font-medium">{cell.name}</span>
                  </span>
                </button>
              </li>
            ))}
            <li className="storyboard-add">
              <button type="button" onClick={focusSearch} className="flex h-full min-h-28 w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground transition hover:border-primary hover:text-primary">
                <Plus className="size-5" />
                Ajouter un média
              </button>
            </li>
          </ol>
        </section>

        <section aria-label="Ajouter des médias" className="mt-6 min-w-0 border-t border-border pt-5">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
            <h2 className="min-w-0 truncate text-lg font-semibold">Ajouter des médias</h2>
            <div className="relative w-full max-w-xs">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input ref={search} className="pl-8" placeholder="Rechercher…" aria-label="Rechercher un média" value={query} onChange={(event) => setQuery(event.target.value)} />
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-1" role="group" aria-label="Type de média">
            {KINDS.map((entry) => (
              <Button key={entry.value} size="sm" variant={kind === entry.value ? 'default' : 'outline'} aria-pressed={kind === entry.value} className="h-7 px-2 text-xs" onClick={() => setKind(entry.value)}>
                {entry.label}
              </Button>
            ))}
          </div>
          {media.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">Importez d’abord des médias dans la Médiathèque.</p>
          ) : (
            <ul className="storyboard-shelf mt-2 list-none">
              {shown.length === 0 ? (
                <li className="py-6 text-sm text-muted-foreground">Aucun média trouvé.</li>
              ) : shown.map((m) => {
                const inPlaylist = items.find((it) => it.mediaId === m.id && !it.blockPlaylistId);
                return (
                  <li
                    key={m.id}
                    draggable={!busy && !inPlaylist}
                    onDragStart={(event) => {
                      if (busy || inPlaylist) { event.preventDefault(); return; }
                      event.dataTransfer.setData(MEDIA_DRAG_TYPE, m.id);
                      event.dataTransfer.effectAllowed = 'copy';
                    }}
                    onDragEnd={() => setShelfDrop(false)}
                    className="rounded-md"
                  >
                    <div className={`aspect-video overflow-hidden rounded-md border border-border bg-muted ${!busy && !inPlaylist ? 'cursor-grab active:cursor-grabbing' : ''}`}>
                      {m.type === 'video' ? <VideoThumbnail media={m} /> : <MediaThumbnail media={m} compact />}
                    </div>
                    <p className={`mt-2 truncate text-xs ${inPlaylist ? 'text-muted-foreground' : ''}`} title={m.name}>{m.name}</p>
                    <Button
                      size="sm"
                      variant={inPlaylist ? 'ghost' : 'outline'}
                      className={`mt-1 h-7 w-full px-2 text-xs ${inPlaylist ? 'text-destructive' : ''}`}
                      disabled={busy}
                      aria-label={inPlaylist ? `Retirer ${m.name} de la playlist` : `Ajouter ${m.name} à la playlist`}
                      onClick={() => (inPlaylist ? onItemsChange(items.filter((x) => x.id !== inPlaylist.id)) : onAddMedia(m.id))}
                    >
                      {inPlaylist ? <><Minus className="size-3" /> Retirer</> : <><Plus className="size-3" /> Ajouter</>}
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <aside className="min-w-0 lg:sticky lg:top-4 lg:self-start">
        <div className="tv-bezel rounded-xl p-2">
          <div className="tv-panel relative aspect-video overflow-hidden rounded-md">
            {selected?.media
              ? <StoryboardMedia media={selected.media} />
              : <p role="status" className="flex h-full items-center justify-center p-4 text-center text-xs text-player-foreground/80">{selected ? 'Ce média n’est plus dans la médiathèque.' : 'Ajoutez un média pour voir l’écran.'}</p>}
          </div>
        </div>
        <div aria-hidden="true" className="tv-bezel mx-auto mt-1 h-2 w-10" />
        <div aria-hidden="true" className="tv-bezel mx-auto h-1 w-24 rounded-full" />

        {selected && (
          <div className="mt-4 space-y-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium" title={selected.name}>{selected.name}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {selected.block
                  ? `Playlist insérée · ${selected.count} média(s) · contenu verrouillé`
                  : selected.media ? typeLabel(selected.media) : 'Média indisponible'}
              </p>
            </div>
            {selected.media?.type === 'image' && !selected.block && (
              <label className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                Durée affichée
                <span className="flex items-center gap-1">
                  <Input
                    type="number" min={1} className="h-7 w-16 px-1 text-center text-xs tabular-nums"
                    aria-label={`Durée de ${selected.name} en secondes`}
                    value={selected.item.duration}
                    disabled={busy}
                    onChange={(event) => onItemsChange(items.map((x) => (x.id === selected.item.id ? { ...x, duration: Math.max(1, Number(event.target.value) || 1) } : x)))}
                  />
                  <span>s</span>
                </span>
              </label>
            )}
            <div className="flex gap-1">
              <Button variant="outline" size="icon" className="size-8" disabled={busy || selected.start === 0} aria-label="Déplacer avant" onClick={() => onItemsChange(changePlaylistItem(items, selected.start, 'up'))}><ArrowLeft className="size-4" /></Button>
              <Button variant="outline" size="icon" className="size-8" disabled={busy || selected.start === items.length - selected.count} aria-label="Déplacer après" onClick={() => onItemsChange(changePlaylistItem(items, selected.start, 'down'))}><ArrowRight className="size-4" /></Button>
              <Button variant="outline" size="icon" className="size-8 text-destructive" disabled={busy} aria-label={`Retirer ${selected.name}`} onClick={() => onItemsChange(changePlaylistItem(items, selected.start, 'remove'))}><Trash2 className="size-4" /></Button>
              <Button variant="outline" size="sm" className="ml-auto h-8" disabled={busy || items.length === 0} onClick={onPreview}><Play className="size-4" /> Aperçu</Button>
            </div>
          </div>
        )}
        {cells.length === 0 && <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground"><ListVideo className="size-4" />La frise se remplit dès le premier média ajouté.</p>}
      </aside>
    </div>
  );
}

function FrameThumb({ cell }: { cell: Cell }) {
  if (cell.block) return <span className="flex h-full w-full items-center justify-center"><ListVideo className="size-6 text-player-foreground/70" /></span>;
  if (!cell.media) return <span className="flex h-full w-full items-center justify-center text-[11px] text-player-foreground/70">Indisponible</span>;
  if (cell.media.type === 'video') return <span className="block size-full"><VideoThumbnail media={cell.media} /></span>;
  return <span className="block size-full"><MediaThumbnail media={cell.media} compact /></span>;
}

function StoryboardMedia({ media }: { media: Media }) {
  const { data: url, isPending, isError } = useQuery(mediaPreviewOptions(media));
  if (isPending) return <p role="status" className="flex h-full items-center justify-center text-xs text-player-foreground/80">Chargement de l’aperçu…</p>;
  if (isError || !url) return <p role="alert" className="flex h-full items-center justify-center p-4 text-center text-xs text-player-foreground/80">Aperçu indisponible pour ce média.</p>;
  if (media.type === 'webpage') return <WebpagePreview url={url} name={media.name} screen />;
  if (media.type === 'image') return <img src={url} alt={media.name} className="size-full object-contain" />;
  return <video src={url} autoPlay muted loop playsInline className="size-full object-contain" />;
}
