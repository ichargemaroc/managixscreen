import { useEffect, useRef, useState } from 'react';
import { Play, Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cleanStreamUrl } from '@/lib/live-stream';
import { webpageFailureLabel } from '@/lib/webpage-diagnostics';

type State = 'buffering' | 'playing' | 'error';
/** Plays an HLS live stream; hls.js is loaded only in the browser, native HLS (Safari) is used when available. */
export function LiveStreamVideo({ url, muted = false, className, onState }: { url: string; muted?: boolean; className?: string; onState?: (state: State, code?: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState('');
  const [needsGesture, setNeedsGesture] = useState(false);
  const [silenced, setSilenced] = useState(false);
  const notify = useRef(onState); notify.current = onState;
  useEffect(() => {
    const element = video.current; if (!element) return;
    let destroyed = false; let hls: { destroy(): void } | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let deadline: ReturnType<typeof setTimeout> | undefined;
    setError(''); setNeedsGesture(false); setSilenced(false); notify.current?.('buffering');
    const fail = (code: string) => { if (destroyed) return; clearTimeout(deadline); setError(`Flux TV indisponible : ${webpageFailureLabel(code)}.`); notify.current?.('error', code); };
    const start = async () => {
      try { await element.play(); }
      catch (reason: unknown) {
        if (destroyed) return;
        if (typeof reason !== 'object' || reason === null || !('name' in reason) || reason.name !== 'NotAllowedError') return;
        clearTimeout(deadline);
        element.muted = true;
        setSilenced(true);
        try { await element.play(); } catch { if (!destroyed) setNeedsGesture(true); }
      }
    };
    const playing = () => { clearTimeout(deadline); setError(''); setNeedsGesture(false); notify.current?.('playing'); };
    const ready = () => { void start(); };
    element.addEventListener('playing', playing);
    element.addEventListener('loadedmetadata', ready);
    deadline = setTimeout(() => fail('webpage_stream'), 20000);
    void (async () => {
      const source = cleanStreamUrl(url);
      if (element.canPlayType('application/vnd.apple.mpegurl')) { element.src = source; return; }
      const { default: Hls } = await import('hls.js');
      if (destroyed) return;
      if (Hls.isSupported()) {
        const instance = new Hls({
          lowLatencyMode: true,
          // Match the variant to the actual TV resolution and bound buffered media memory.
          capLevelToPlayerSize: true,
          maxBufferLength: 20,
          maxMaxBufferLength: 60,
          backBufferLength: 15,
          maxBufferSize: 30 * 1024 * 1024,
          manifestLoadPolicy: { default: { maxTimeToFirstByteMs: 8000, maxLoadTimeMs: 10000, timeoutRetry: null, errorRetry: null } },
        });
        hls = instance;
        let recoveries = 0;
        instance.on(Hls.Events.ERROR, (_event, data) => {
          if (!data.fatal) return;
          if (data.response?.code === 401 || data.response?.code === 403 || data.response?.code === 404) { fail(`http_${data.response.code}`); return; }
          if (recoveries < 3 && data.type === Hls.ErrorTypes.NETWORK_ERROR) { recoveries++; retry = setTimeout(() => { if (!destroyed) instance.startLoad(); }, 3000); return; }
          if (recoveries < 3 && data.type === Hls.ErrorTypes.MEDIA_ERROR) { recoveries++; instance.recoverMediaError(); return; }
          fail(data.response?.code ? `http_${data.response.code}` : 'webpage_stream');
        });
        instance.on(Hls.Events.MANIFEST_PARSED, () => { void start(); });
        instance.loadSource(source); instance.attachMedia(element);
      }
      else fail('webpage_stream');
    })().catch(() => fail('webpage_stream'));
    return () => { destroyed = true; clearTimeout(retry); clearTimeout(deadline); element.removeEventListener('playing', playing); element.removeEventListener('loadedmetadata', ready); hls?.destroy(); element.removeAttribute('src'); element.load(); };
  }, [url]);
  return <div className={className ?? 'relative size-full bg-player-background'}>
    <video ref={video} className="size-full object-contain" autoPlay muted={muted || silenced} playsInline
      onError={() => { setError('Flux TV en direct illisible ou refusé.'); notify.current?.('error', 'webpage_stream'); }} />
    {(needsGesture || silenced && !muted) && !error && <Button className="absolute bottom-4 right-4" onClick={() => {
      const element = video.current; if (!element) return;
      element.muted = muted; setSilenced(false);
      void element.play().then(() => setNeedsGesture(false)).catch(() => { setSilenced(true); setNeedsGesture(true); });
    }}>{needsGesture ? <Play /> : <Volume2 />}{needsGesture ? 'Lancer le direct' : 'Activer le son'}</Button>}
    {error && <p role="alert" className="absolute inset-x-0 bottom-4 text-center text-sm text-player-foreground">{error}</p>}
  </div>;
}
