import { useEffect, useRef, useState } from 'react';

type State = 'buffering' | 'playing' | 'error';
/** Plays an HLS live stream; hls.js is loaded only in the browser, native HLS (Safari) is used when available. */
export function LiveStreamVideo({ url, muted = false, className, onState }: { url: string; muted?: boolean; className?: string; onState?: (state: State, code?: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState('');
  const notify = useRef(onState); notify.current = onState;
  useEffect(() => {
    const element = video.current; if (!element) return;
    let destroyed = false; let hls: { destroy(): void } | undefined;
    setError(''); notify.current?.('buffering');
    const fail = (code: string) => { if (destroyed) return; setError('Flux TV en direct indisponible.'); notify.current?.('error', code); };
    void (async () => {
      const { default: Hls } = await import('hls.js');
      if (destroyed) return;
      if (Hls.isSupported()) {
        const instance = new Hls({ lowLatencyMode: true, backBufferLength: 30 });
        hls = instance;
        let recoveries = 0;
        instance.on(Hls.Events.ERROR, (_event, data) => {
          if (!data.fatal) return;
          if (recoveries < 3 && data.type === Hls.ErrorTypes.NETWORK_ERROR) { recoveries++; setTimeout(() => instance.startLoad(), 3000); return; }
          if (recoveries < 3 && data.type === Hls.ErrorTypes.MEDIA_ERROR) { recoveries++; instance.recoverMediaError(); return; }
          fail(data.response?.code ? `http_${data.response.code}` : 'webpage_stream');
        });
        instance.loadSource(url); instance.attachMedia(element);
      } else if (element.canPlayType('application/vnd.apple.mpegurl')) element.src = url;
      else fail('webpage_stream');
    })().catch(() => fail('webpage_stream'));
    return () => { destroyed = true; hls?.destroy(); element.removeAttribute('src'); element.load(); };
  }, [url]);
  return <div className={className ?? 'relative size-full bg-black'}>
    <video ref={video} className="size-full object-contain" autoPlay muted={muted} playsInline
      onPlaying={() => { setError(''); notify.current?.('playing'); }}
      onError={() => notify.current?.('error', 'webpage_stream')} />
    {error && <p role="alert" className="absolute inset-x-0 bottom-4 text-center text-sm text-white">{error}</p>}
  </div>;
}
