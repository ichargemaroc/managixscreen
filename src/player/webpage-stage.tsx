import { useEffect, useRef, useState } from 'react';
import { displayWebpageUrl, webpageRefreshMs, youtubeEmbedUrl, WEBPAGE_TIMEOUT_MS } from '@/lib/webpage';
import { nativeWebpage } from './webpage-native';
import { isScreenflowDisplay } from '@/lib/integrations';
import type { DisplayRotation } from '@/lib/display-rotation';
import { webpageFailureCode, webpageFailureLabel } from '@/lib/webpage-diagnostics';
import { isLiveStreamUrl } from '@/lib/live-stream';
import { LiveStreamVideo } from '@/components/live-stream-video';

export function WebpageStage(props: Parameters<typeof PageStage>[0]) {
  if (isLiveStreamUrl(props.url)) return <LiveStage {...props} />;
  return <PageStage {...props} />;
}

/** Live TV (HLS) plays in a video element; a stream counts as shown once playing, so later stalls never cut its slot. */
function LiveStage({ url, fullscreen = true, active = true, muted = false, onError, onState }: Parameters<typeof PageStage>[0]) {
  const shown = useRef(false);
  useEffect(() => { if (!active) onState('paused'); }, [active]);
  return <div className={fullscreen ? 'tv-webpage' : 'tv-webpage tv-webpage-inset'}>{active && <LiveStreamVideo url={url} muted={muted} onState={(state, code) => { if (state === 'playing') shown.current = true; if (state === 'error') { if (shown.current) return; onState('error'); onError(webpageFailureCode(code ?? 'webpage_stream')); } else onState(state); }} />}</div>;
}

function PageStage({ url, name, fullscreen = true, refreshMinutes = 0, active = true, rectangle, rotation = 0, muted=false,onError, onState }: { url: string; name: string; fullscreen?: boolean; refreshMinutes?: number; active?: boolean; rotation?: DisplayRotation; muted?:boolean;rectangle?: {x:number;y:number;width:number;height:number}; onError: (code: string) => void; onState: (state: 'buffering' | 'playing' | 'paused' | 'error') => void }) {
  const [web, setWeb] = useState(false); const [revision, setRevision] = useState(0); const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState<string | null>(null);
  const handlers = useRef({ onError, onState }); handlers.current = { onError, onState };
  const completed = useRef(false); const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const rejected = useRef(false); const nativeClose = useRef<(() => void) | undefined>(undefined);
  // Once a page has been shown, later native/frame errors (late redirects, stalled reloads) must not cut its display slot short.
  const shown = useRef(false);
  const fail = (reason: unknown = 'open_failed', force = false) => { if (rejected.current) return; if (shown.current && !force) { clearTimeout(timeout.current); setLoading(false); return; } const code = webpageFailureCode(reason); rejected.current = true; completed.current = true; clearTimeout(timeout.current); nativeClose.current?.(); setLoading(false); setFailed(code); handlers.current.onState('error'); handlers.current.onError(code); };
  const loaded = () => { if (rejected.current) return; shown.current = true; completed.current = true; clearTimeout(timeout.current); setLoading(false); handlers.current.onState('playing'); };
  useEffect(() => {
    if (!active) { handlers.current.onState('paused'); return; }
    let cancelled = false; let close: (() => void) | undefined; let refresh: ReturnType<typeof setInterval> | undefined;
    const session = crypto.randomUUID(); completed.current = false; rejected.current = false; shown.current = false; setLoading(true); setFailed(null); setWeb(false); handlers.current.onState('buffering');
    timeout.current = setTimeout(() => fail('timeout'), WEBPAGE_TIMEOUT_MS);
    void (async () => {
      try {
        const safeUrl = displayWebpageUrl(url); const native = await nativeWebpage();
        if (cancelled) return;
        if (native) {
          const listener = await native.listen(event => { if (cancelled || event.session !== session) return; if (event.state === 'loaded') loaded(); else { completed.current = false; if (event.state === 'back') fail('open_failed', true); else fail(event.code ?? 'open_failed'); } });
          close = () => { void listener.remove(); void native.close(session).catch(() => {}); };
          nativeClose.current = close;
          if (cancelled) { close(); return; }
          await native.open({ url: safeUrl, session, fullscreen, timeoutMs: WEBPAGE_TIMEOUT_MS, ...(rotation ? {rotation} : {}), ...(muted?{muted:true}:{}),...(rectangle ? {rectangle} : {}) });
          if (cancelled) { close(); return; }
          const interval = webpageRefreshMs(refreshMinutes);
          if (interval) refresh = setInterval(() => { if (rejected.current) return; completed.current = false; setLoading(true); timeout.current = setTimeout(() => fail('timeout'), WEBPAGE_TIMEOUT_MS); void native.reload(session).catch(() => fail('open_failed')); }, interval);
        } else {
          setWeb(true);
          const interval = webpageRefreshMs(refreshMinutes);
          if (interval) refresh = setInterval(() => { if (rejected.current) return; completed.current = false; setLoading(true); timeout.current = setTimeout(() => fail('timeout'), WEBPAGE_TIMEOUT_MS); setRevision(value => value + 1); }, interval);
        }
      } catch (e) { if (!cancelled) fail(e instanceof Error ? e.message : 'open_failed'); }
    })();
    return () => { cancelled = true; clearTimeout(timeout.current); clearInterval(refresh); close?.(); nativeClose.current = undefined; };
  }, [url, refreshMinutes, fullscreen, active, muted, rotation, rectangle?.x, rectangle?.y, rectangle?.width, rectangle?.height]);
  const youtube = !!youtubeEmbedUrl(url);
  const trusted=isScreenflowDisplay(url,typeof window!=='undefined'?window.location.origin:'https://screenflow.live');
  // Modern sites load module scripts with CORS; an opaque (null) origin blanks them. A different origin keeps its own isolation.
  const crossOrigin=(()=>{try{return typeof window!=='undefined'&&new URL(displayWebpageUrl(url),window.location.href).origin!==window.location.origin;}catch{return false;}})();
  return <div className={fullscreen ? 'tv-webpage' : 'tv-webpage tv-webpage-inset'}>
    {active && web && !failed && <iframe key={revision} title={name} src={displayWebpageUrl(url)} sandbox={trusted?'allow-scripts allow-same-origin':youtube ? 'allow-scripts allow-same-origin allow-presentation' : crossOrigin ? 'allow-scripts allow-same-origin allow-forms' : 'allow-scripts allow-forms'} allow={muted?'autoplay \'none\'; encrypted-media':youtube ? 'autoplay; encrypted-media; picture-in-picture' : undefined} referrerPolicy="no-referrer" onLoad={loaded} onError={() => fail('frame_error')} />}
    {active && loading && <p role="status" className="tv-webpage-status">Chargement de la page…</p>}
    {active && failed && <p role="alert" className="tv-webpage-status">Page Web indisponible : {webpageFailureLabel(failed)}.</p>}
  </div>;
}