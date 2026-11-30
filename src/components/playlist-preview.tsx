import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { WebpagePreview } from '@/components/webpage-preview';
import { mediaPreviewOptions, playlistMusicSettingsOptions, playlistMusicTracksOptions, useStore, type Media, type PlaylistItem } from '@/lib/store';
import { shouldPlayMusic } from '@/lib/background-music';
import { buildPreviewSequence, nextPreviewIndex, previewScreenDimensions } from '@/lib/playlist-preview';
import type { DisplayRotation } from '@/lib/display-rotation';
import { resolveSlideTransition, type SlideTransition } from '@/lib/slide-transition';
import { FixedImage } from './fixed-image';
import type { OverlaySettings } from '@/lib/screen-overlay';

/**
 * Read-only playback of a playlist inside the dashboard: it never talks to the TV and
 * never changes the assigned content.
 */
export function PlaylistPreviewDialog({ open, onOpenChange, name, items, media, rotation = 0, transition = 'default', overlay, playlistId }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  name: string;
  items: PlaylistItem[];
  media: Media[];
  rotation?: DisplayRotation;
  transition?: SlideTransition;
  overlay?: { media: Media; settings: OverlaySettings } | null;
  /** Plays the playlist's music tracks like the TV does. */
  playlistId?: string | null;
}) {
  const [now, setNow] = useState(0);
  const entries = buildPreviewSequence(items, media, now);
  const dimensions = previewScreenDimensions(rotation);
  const portrait = dimensions.height > dimensions.width;
  const [index, setIndex] = useState(0);
  const safeIndex = entries.length ? Math.min(index, entries.length - 1) : 0;
  const current = entries[safeIndex];
  const currentKey = `${safeIndex}:${current?.item.id ?? ''}`;
  const [readyKey, setReadyKey] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setIndex(0); setReadyKey(null); setNow(Date.now());
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, [open]);

  useEffect(() => {
    if (!open || !current || entries.length < 2 || readyKey !== currentKey || current.media?.type === 'video') return;
    const timer = setTimeout(() => setIndex(nextPreviewIndex(safeIndex, entries.length)), Math.max(1, current.item.duration) * 1000);
    return () => clearTimeout(timer);
  }, [open, safeIndex, entries.length, current?.item.duration, current?.media?.type, readyKey, currentKey]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="playlist-preview-dialog max-w-none gap-0 border-0 bg-transparent p-0 shadow-none outline-none [&>button]:hidden">
        <DialogTitle className="sr-only">{name} — Aperçu</DialogTitle>
        <DialogDescription className="sr-only">Écran {portrait ? 'portrait' : 'paysage'}</DialogDescription>
        <div className="playlist-preview-device" data-orientation={portrait ? 'portrait' : 'landscape'}>
          <div className="playlist-preview-screen" role="region" aria-label={`Écran ${portrait ? 'portrait' : 'paysage'}`}>
            {!entries.length ? <p role="status" className="flex h-full items-center justify-center p-6 text-center text-sm">{items.length ? 'Aucun média programmé pour cet horaire.' : 'Cette playlist est vide.'}</p> : current?.media ? (
              <div key={`${safeIndex}-${current.item.id}`} className="tv-stage" data-ready={readyKey === currentKey} data-transition={resolveSlideTransition(current.item.transition ?? transition, currentKey)}><PreviewMedia media={current.media} playing loop={entries.length === 1} onReady={() => setReadyKey(currentKey)} onEnded={() => setIndex(nextPreviewIndex(safeIndex, entries.length))} /></div>
            ) : <p role="alert" className="flex h-full items-center justify-center p-6 text-center text-sm">Ce média n’est plus disponible dans la médiathèque.</p>}
            {open && playlistId && <PreviewMusic playlistId={playlistId} videoPlaying={current?.media?.type === 'video'} />}
            {overlay && <PreviewOverlay media={overlay.media} settings={overlay.settings} />}
          </div>
          <div aria-hidden="true" className="playlist-preview-bezel"><span className="size-1 rounded-full bg-success" /></div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function PreviewMusic({ playlistId, videoPlaying }: { playlistId: string; videoPlaying: boolean }) {
  const { audio } = useStore();
  const { data: tracks = [] } = useQuery(playlistMusicTracksOptions(playlistId));
  const { data: settings } = useQuery(playlistMusicSettingsOptions(playlistId));
  const [position, setPosition] = useState(0);
  const queue = tracks.flatMap(t => { const m = audio.find(a => a.id === t.mediaId); return m ? [m] : []; });
  const track = queue.length ? queue[position % queue.length] : undefined;
  const playing = Boolean(track && settings && shouldPlayMusic(settings, true, videoPlaying));
  const element = useRef<HTMLAudioElement>(null);
  const { data: url } = useQuery({ ...mediaPreviewOptions(track ?? ({ id: '', path: '', type: 'audio' } as Media)), enabled: Boolean(track) });
  useEffect(() => {
    const a = element.current; if (!a || !settings) return;
    a.volume = settings.volume / 100;
    if (playing) void a.play().catch(() => {}); else a.pause();
  }, [playing, url, settings?.volume]);
  if (!track || !url) return null;
  return <audio ref={element} src={url} loop={queue.length < 2} aria-label="Musique de la playlist" onEnded={() => setPosition(p => p + 1)} onError={() => { if (queue.length > 1) setPosition(p => p + 1); }} />;
}

function PreviewOverlay({ media, settings }: { media: Media; settings: OverlaySettings }) {
  const { data } = useQuery(mediaPreviewOptions(media));
  return <FixedImage url={data ?? ''} settings={settings} />;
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
