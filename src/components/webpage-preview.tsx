import { displayWebpageUrl, youtubeEmbedUrl } from '@/lib/webpage';
import { isScreenflowDisplay,previewDisplayUrl } from '@/lib/integrations';
import { isLiveStreamUrl } from '@/lib/live-stream';
import { LiveStreamVideo } from './live-stream-video';

export function WebpagePreview({ url, name, screen = false, onLoad }: { url: string; name: string; screen?: boolean; onLoad?: () => void }) {
  if (isLiveStreamUrl(url)) return <div className={screen ? 'h-full w-full' : 'space-y-3'}><LiveStreamVideo url={url} muted={!screen} className={screen ? 'relative size-full bg-black' : 'relative h-96 w-full bg-black'} onState={state => { if (state === 'playing') onLoad?.(); }} />{!screen && <p className="text-sm text-muted-foreground">Flux TV en direct (HLS). Certains diffuseurs limitent l’accès par pays ou par site.</p>}</div>;
  let safe: string;let trusted=false;
  try { const origin=typeof window!=='undefined'?window.location.origin:'https://screenflow.live';trusted=isScreenflowDisplay(url,origin);safe=trusted?previewDisplayUrl(url,origin):displayWebpageUrl(url); } catch { return <p role="alert">URL non valide.</p>; }
  const youtube = !!youtubeEmbedUrl(url);
  return <div className={screen ? 'h-full w-full' : 'space-y-3'}><iframe title={name} src={safe} onLoad={onLoad} sandbox={trusted?'allow-scripts allow-same-origin':youtube ? 'allow-scripts allow-same-origin allow-presentation' : typeof window!=='undefined'&&new URL(safe,window.location.href).origin!==window.location.origin ? 'allow-scripts allow-same-origin allow-forms' : 'allow-scripts allow-forms'} allow={youtube ? 'autoplay; encrypted-media; picture-in-picture' : undefined} referrerPolicy="no-referrer" className={screen ? 'block h-full w-full border-0 bg-background' : 'h-96 w-full border bg-background'} />{!screen&&<>{!trusted&&<p className="text-sm text-muted-foreground">Certains sites refusent l’aperçu intégré ; leur affichage sur la TV doit être vérifié séparément.</p>}<a className="text-sm text-primary underline" href={safe} target="_blank" rel="noopener noreferrer">Ouvrir le site dans un nouvel onglet</a></>}</div>;
}