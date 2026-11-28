import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, ListVideo, Pause, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { MediaThumbnail } from '@/components/media-thumbnail';
import { WebpagePreview } from '@/components/webpage-preview';
import { mediaPreviewOptions, type Media, type PlaylistItem } from '@/lib/store';
import { buildPreviewSequence, nextPreviewIndex, previewTotalSeconds, previousPreviewIndex, previewScreenDimensions } from '@/lib/playlist-preview';
import type { DisplayRotation } from '@/lib/display-rotation';

/**
 * Read-only playback of a playlist inside the dashboard: it never talks to the TV and
 * never changes the assigned content.
 */
export function PlaylistPreviewDialog({ open, onOpenChange, name, items, media, rotation = 0 }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  name: string;
  items: PlaylistItem[];
  media: Media[];
  rotation?: DisplayRotation;
}) {
  const [now, setNow] = useState(0);
  const entries = buildPreviewSequence(items, media, now);
  const dimensions = previewScreenDimensions(rotation);
  const portrait = dimensions.height > dimensions.width;
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const safeIndex = entries.length ? Math.min(index, entries.length - 1) : 0;
  const current = entries[safeIndex];
  const currentKey = `${safeIndex}:${current?.item.id ?? ''}`;
  const [readyKey, setReadyKey] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setIndex(0); setPlaying(true); setReadyKey(null); setNow(Date.now());
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, [open]);

  useEffect(() => {
    if (!open || !playing || !current || entries.length < 2 || readyKey !== currentKey || current.media?.type === 'video') return;
    const timer = setTimeout(() => setIndex(nextPreviewIndex(safeIndex, entries.length)), Math.max(1, current.item.duration) * 1000);
    return () => clearTimeout(timer);
  }, [open, playing, safeIndex, entries.length, current?.item.duration, current?.media?.type, readyKey, currentKey]);

  const total = previewTotalSeconds(entries);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={`max-h-[94dvh] overflow-y-auto ${portrait ? 'sm:max-w-lg' : 'sm:max-w-4xl'}`}>
        <DialogHeader className="min-w-0 pr-6">
          <DialogTitle className="break-words">{name} — Aperçu</DialogTitle>
          <DialogDescription>Playlist par défaut · {portrait ? 'Portrait · 9:16' : 'Paysage · 16:9'} · {rotation}°</DialogDescription>
        </DialogHeader>
        {!entries.length ? (
          <div className="flex flex-col items-center gap-3 border-y border-border py-12 text-muted-foreground">
            <ListVideo className="size-9" strokeWidth={1.25} />
            <p className="text-sm">{items.length ? 'Aucun média programmé pour cet horaire.' : 'Cette playlist est vide.'}</p>
          </div>
        ) : (
          <div className="min-w-0">
            <div className="playlist-preview-device" data-orientation={portrait ? 'portrait' : 'landscape'}>
            <div key={`${safeIndex}-${current?.item.id ?? 'x'}`} className="playlist-preview-screen" role="region" aria-label={`Écran ${portrait ? 'portrait' : 'paysage'}`}>
              {current?.media ? <PreviewMedia media={current.media} playing={playing} loop={entries.length === 1} onReady={() => setReadyKey(currentKey)} onEnded={() => setIndex(nextPreviewIndex(safeIndex, entries.length))} /> : (
                <p role="alert" className="flex h-full items-center justify-center p-6 text-center text-sm">Ce média n’est plus disponible dans la médiathèque.</p>
              )}
            </div>
            <div aria-hidden="true" className="playlist-preview-bezel"><span className="size-1 rounded-full bg-success" /></div>
            </div>
            <p className="mt-3 break-words text-sm font-medium">{current?.media?.name ?? 'Média indisponible'}</p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1">
                <Button size="icon" variant="outline" className="size-9" aria-label="Média précédent" disabled={entries.length < 2} onClick={() => setIndex(previousPreviewIndex(safeIndex, entries.length))}><ChevronLeft className="size-4" /></Button>
                <Button size="icon" variant="outline" className="size-9" aria-label={playing ? 'Mettre en pause' : 'Reprendre la lecture'} onClick={() => setPlaying((p) => !p)}>{playing ? <Pause className="size-4" /> : <Play className="size-4" />}</Button>
                <Button size="icon" variant="outline" className="size-9" aria-label="Média suivant" disabled={entries.length < 2} onClick={() => setIndex(nextPreviewIndex(safeIndex, entries.length))}><ChevronRight className="size-4" /></Button>
              </div>
              <p className="text-sm tabular-nums text-muted-foreground">
                {safeIndex + 1} / {entries.length} · {total} s
              </p>
            </div>
            {entries.length > 1 && (
              <ul aria-label="Médias de la playlist" className="mt-4 flex gap-2 overflow-x-auto border-t border-border pt-3">
                {entries.map((entry, i) => (
                  <li key={entry.item.id}>
                    <Button
                      variant="ghost"
                      onClick={() => { setIndex(i); setPlaying(false); }}
                      aria-label={`Aller au média ${i + 1}`}
                      aria-current={i === safeIndex}
                      className={`shrink-0 rounded border p-1 transition-colors ${i === safeIndex ? 'border-primary' : 'border-border hover:border-primary/50'}`}
                    >
                      <span className="block h-10 w-16 overflow-hidden rounded bg-muted">
                        {entry.media ? <MediaThumbnail media={entry.media} /> : <ListVideo className="size-4 text-muted-foreground" />}
                      </span>
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function PreviewMedia({ media, playing, loop, onReady, onEnded }: { media: Media; playing: boolean; loop: boolean; onReady: () => void; onEnded: () => void }) {
  const [failed, setFailed] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const { data: url, isPending, isError } = useQuery(mediaPreviewOptions(media));
  useEffect(() => {
    if (!video.current) return;
    if (playing) void video.current.play().catch(() => {});
    else video.current.pause();
  }, [playing, url]);
  if (isPending) return <div role="status" className="flex h-full items-center justify-center text-sm">Chargement de l’aperçu…</div>;
  if (failed || isError || !url) return <p role="alert" className="flex h-full items-center justify-center p-6 text-center text-sm">Impossible de charger ce média. Réessayez dans un instant.</p>;
  if (media.type === 'webpage') return <WebpagePreview url={url} name={media.name} screen onLoad={onReady} />;
  return <div className="flex h-full w-full items-center justify-center overflow-hidden">
    {media.type === 'image'
      ? <img src={url} alt={media.name} onLoad={onReady} onError={() => setFailed(true)} className="h-full w-full object-contain" />
      : <video ref={video} src={url} autoPlay={playing} loop={loop} muted playsInline onLoadedData={onReady} onEnded={onEnded} onError={() => setFailed(true)} className="h-full w-full object-contain" />}
  </div>;
}
