import { useEffect, useRef, useState } from "react";
import { Cast, Maximize, RefreshCw, Wifi, WifiOff, Monitor, Play, Pause, ChevronRight, Settings2 } from "lucide-react";
import { resolveSlideTransition, slideTransitionSchema } from '@/lib/slide-transition';
import { parseTicker, tickerBackground, tickerVisible, type Ticker } from '@/lib/ticker';
import { Button } from "@/components/ui/button";
import { cachedMedia, clearMediaCache, commandReceipt, downloadContent, readContent, saveReceipt, saveEntitlement } from "./cache";
import { installApkUpdate } from "./apk-updater";
import { contentSchema, unchangedSchema, credentialsSchema, commandsSchema, deviceApi, DeviceApiError, imageDuration, missingMediaAction, nextItem, PLAYER_POLL_INTERVALS, BOOT_RETRY_MS, mayAttempt, type Content, type Credentials } from "./protocol";
import { enterPlayerMode, keepAwake, readCredentials, saveCredentials, subscribeNetwork } from "./platform";
import { QRCodeSVG } from "qrcode.react";
import { pairingUrl } from "@/lib/qr-pairing";
// Bundled locally so the logo also shows inside the offline Android app (relative CDN URLs do not resolve there).
import markUrl from "./screenflow-mark.png";
import { WallStage } from "./wall-stage";
import { PositionStage } from "./position-stage";
import { receivedPositionTest, type PositionTest } from "@/lib/position-test";
import { flushSync } from "react-dom";
import { focusPlayerButton, subscribePlayerBack } from "./tv-navigation";
import { vaultError, vaultErrorMessage } from "./vault-errors";
import { WebpageStage } from './webpage-stage';
import { WEBPAGE_ERROR_PREFIX } from '@/lib/webpage-diagnostics';
import { MultiZoneStage } from './multi-zone-stage';
import { BackgroundMusic } from './background-music';
import { isStandby, powerSchema } from '@/lib/screen-power';
import { readDeviceStorage } from './device-storage';
import { itemIsActive } from '@/lib/playlist-item-settings';
import { PlayerImageOverlay } from './image-overlay';
import { syncFailureCode, syncFailureMessage } from './media-download';

const WEBPAGE_FAILURE_DISPLAY_MS = 5000;

/** Bottom scrolling banner: loops forever, or crosses once each time the playlist restarts. */
function PlayerTicker({ ticker, cycle }: { ticker: Ticker; cycle: number }) {
  return <div className="tv-ticker" aria-live="off" style={{ height: `${ticker.height}vh`, background: tickerBackground(ticker), color: ticker.textColor }}><div key={ticker.mode === 'once' ? `${cycle}:${ticker.text}` : ticker.text} className="tv-ticker-text" style={{ animationDuration: `${ticker.seconds}s`, animationIterationCount: ticker.mode === 'loop' ? 'infinite' : 1, fontSize: `${ticker.textSize}vh` }}>{ticker.text}</div></div>;
}

export function TVPlayer() {
  const [positionTest, setPositionTest] = useState<PositionTest | null>(null);
  // Previous image stays underneath while the next slide animates in; ready gates the animation until decode.
  const [prevFrame, setPrevFrame] = useState("");
  const [readyKey, setReadyKey] = useState("");
  const shownImage = useRef("");
  const commandBusy = useRef(false);
  const [identity, setIdentity] = useState<Credentials | null>(null);
  const [content, setContent] = useState<Content | null>(null);
  const [phase, setPhase] = useState<"boot" | "ready" | "pairing" | "playing" | "disabled" | "revoked" | "storage-error">("boot");
  const [nativePlayer, setNativePlayer] = useState(false);
  const playerVersion = import.meta.env['VITE_PLAYER_VERSION_NAME'] || '1.0.0';
  // Short source revision lets support confirm which compilation is installed.
  const playerBuild = String(import.meta.env['VITE_PLAYER_BUILD'] ?? '').slice(0, 7);
  const [error, setError] = useState("");
  const [online, setOnline] = useState(true);
  const [progress, setProgress] = useState("");
  const [index, setIndex] = useState(0);
  const [cycle, setCycle] = useState(0);
  useEffect(() => { if (index === 0) setCycle((c) => c + 1); }, [index]);
  const [source, setSource] = useState("");
  const [webpageReady, setWebpageReady] = useState(false);
  // Failed page stays visible briefly with its reason, and the code is reported in heartbeats for ten minutes.
  const [webpageFailed, setWebpageFailed] = useState('');
  const webpageError = useRef<{ code: string; at: number } | null>(null);
  const [paused, setPaused] = useState(false);
  const [zoneVideoPlaying, setZoneVideoPlaying] = useState(false);
  const [playbackBlocked, setPlaybackBlocked] = useState(false);
  const [controls, setControls] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [now, setNow] = useState(0);
  const controlsOpen = useRef(controls); controlsOpen.current = controls;
  const current = useRef({ identity, content, index, paused }); current.current = { identity, content, index, paused };
  const busy = useRef(false);
  const lastBeat = useRef(0);
  const [startedAt] = useState(() => Date.now());
  const syncProbe = useRef(startedAt); const beatProbe = useRef(startedAt); const commandProbe = useRef(startedAt);
  const expiredCheck = useRef({ id: '', at: 0 });
  // Back-off lives in a ref: a network change restarts the command loop and must not cancel it.
  const commandRetryAfter = useRef(0);
  // Consecutive missing local media: skip each one, stop only when the whole playlist is unavailable offline.
  const missingStreak = useRef(0);
  const playback = useRef<"idle" | "playing" | "paused" | "buffering" | "error">("idle");
  const standbyRef = useRef(false);
  const video = useRef<HTMLVideoElement>(null);
  const items = (content?.playlist?.items ?? []).filter(entry => content?.wall || itemIsActive(entry.schedule, now + (content?.clock_offset ?? 0)));
  const item = items.length ? items[index % items.length] : undefined;
  const displayedMedia = useRef<string | null>(null); displayedMedia.current = item?.media.id ?? null;
  // Une nouvelle playlist plus courte ne doit jamais laisser l'index hors limites (écran « En attente »).
  useEffect(() => { if (items.length && index >= items.length) setIndex(0); }, [items.length, index]);

  const startVideo = () => {
    const element = video.current;
    if (!element) return;
    // Invoke play in the click/key event itself: browsers require that gesture for sound.
    void element.play().catch((reason: unknown) => {
      if (reason instanceof DOMException && reason.name === "AbortError") return;
      setPlaybackBlocked(true); setError("Lecture vidéo bloquée. Appuyez sur Lecture."); setControls(true);
    });
  };
  const togglePlayback = () => {
    if (paused || playbackBlocked) { setPaused(false); startVideo(); }
    else setPaused(true);
  };

  useEffect(() => {
    let active = true; let stopNetwork: (() => void) | undefined; let stopAwake: (() => void) | undefined; let retry: number | undefined;
    // An unattended TV has nobody to press Retry: a storage that is slow right after a reboot is read again on its own.
    const boot = async () => {
      try {
        // A failed identity read blocks enrollment; only the media cache may fall back.
        const { Capacitor } = await import('@capacitor/core');
        if (active) setNativePlayer(Capacitor.isNativePlatform());
        const timeout = <T,>(task: Promise<T>, fallback: T) => Promise.race([task.catch(() => fallback), new Promise<T>((r) => setTimeout(() => r(fallback), 5000))]);
        const stored = await Promise.race([readCredentials(), new Promise<never>((_, reject) => setTimeout(() => reject(vaultError("VAULT_TIMEOUT")), 20000))]);
        const cached = stored?.paired ? await timeout(readContent(), null) : null;
        if (!active) return;
        setNativePlayer(Capacitor.isNativePlatform()); setNow(Date.now()); setError(""); setIdentity(stored); setContent(cached); setPhase(stored?.paired ? cached?.entitlement?.active === false ? 'disabled' : "playing" : stored ? "pairing" : "ready");
        void subscribeNetwork(setOnline).then((stop) => { if (active) stopNetwork = stop; else stop(); }).catch(() => {}); void keepAwake().then((stop) => { if (active) stopAwake = stop; else stop(); }).catch(() => {});
        void navigator.storage?.persist?.();
      } catch (e) { if (active) { setError(vaultErrorMessage(e)); setPhase("storage-error"); retry = window.setTimeout(() => void boot(), BOOT_RETRY_MS); } }
    };
    void boot();
    return () => { active = false; clearTimeout(retry); stopNetwork?.(); stopAwake?.(); };
  }, []);

  const connect = async () => {
    if (requesting) return;
    setRequesting(true); setError(""); void enterPlayerMode();
    try {
      const response = await deviceApi("request", null, { device_name: nativePlayer ? "ScreenFlow TV" : "Lecteur TV web", device_metadata: { platform: nativePlayer ? "android-tv" : "web-player" } });
      const value = response as Record<string, unknown>;
      const creds = credentialsSchema.parse({ ...value, expires_at: Date.now() + Number(value['expires_in']) * 1000, paired: false });
      await saveCredentials(creds); setNow(Date.now()); setIdentity(creds); setPhase("pairing");
    } catch (e) { setError(e instanceof Error ? e.message : "Le jumelage est indisponible."); }
    finally { setRequesting(false); }
  };

  const sync = async (creds: Credentials, force = false) => {
    const sent = Date.now();
    const known = force ? undefined : current.current.content?.fingerprint;
    const raw = await deviceApi("content", creds, known ? { known } : {});
    const same = unchangedSchema.safeParse(raw);
    if (same.success && current.current.content) {
      // Nothing changed: keep playback and offline media untouched, only refresh the clock offset.
      const previous = current.current.content;
      const offset = same.data.server_time ? Date.parse(same.data.server_time) - (sent + Date.now()) / 2 : previous.clock_offset;
      if (offset !== undefined && Math.abs(offset - (previous.clock_offset ?? 0)) > 50) setContent({ ...previous, clock_offset: offset });
      setPhase('playing'); setProgress(""); setError(""); return;
    }
    const manifest = contentSchema.parse(raw);
    if (manifest.entitlement) await saveEntitlement(manifest.screen_id, manifest.entitlement);
    if (manifest.entitlement?.active === false) { setPhase('disabled'); setPositionTest(null); setProgress(''); setError(''); return; }
    if (manifest.server_time) manifest.clock_offset = Date.parse(manifest.server_time) - (sent + Date.now()) / 2;
    await downloadContent(manifest, (done, total) => setProgress(`${done} / ${total}`));
    const previous = current.current.content;
    setContent(manifest);
    setPhase('playing');
    if (previous?.playlist?.id !== manifest.playlist?.id || previous?.playlist?.updated_at !== manifest.playlist?.updated_at) setIndex(0);
    setProgress(""); setError("");
  };

  useEffect(() => {
    if (!identity || phase === "revoked") return;
    let cancelled = false;
    const tick = async () => {
      if (busy.current || !mayAttempt(syncProbe)) return;
      busy.current = true;
      try {
        if (!identity.paired) {
          // An update can interrupt the local confirmation after the server claimed the TV.
          // Expiry prevents new claims, not discovery of an existing server-side pairing.
          if (identity.expires_at <= Date.now()) {
            // Kept in a ref: network or phase changes restart this effect and must not bypass the 30 s bound.
            const last = expiredCheck.current;
            if (last.id === identity.device_id && Date.now() - last.at < 30000) return;
            expiredCheck.current = { id: identity.device_id, at: Date.now() };
          }
          const status = await deviceApi("status", identity) as { status: string; paired: boolean };
          if (status.paired && !cancelled) { const claimed = { ...identity, paired: true }; await saveCredentials(claimed); setIdentity(claimed); setPhase("playing"); }
          else if (status.status === "expired") setNow(identity.expires_at);
          return;
        }
        try { await sync(identity); setOnline(true); } catch (e) { if (e instanceof DeviceApiError && e.status === 401) throw e; setProgress(""); setError(syncFailureMessage(e)); }

      } catch (e) {
        if (e instanceof DeviceApiError && e.status === 401) {
          await saveCredentials(null); await clearMediaCache(); setContent(null); setSource(""); setIdentity(null); setPhase("revoked"); setPositionTest(null);
        }
        if (!cancelled) setError(e instanceof Error ? e.message : "Synchronisation indisponible.");
        setProgress("");
      } finally { busy.current = false; }
    };
    // Content and heartbeat checks every 30 s; manual refresh and command-driven updates remain immediate.
    void tick(); const timer = window.setInterval(() => void tick(), identity.paired ? PLAYER_POLL_INTERVALS.content : PLAYER_POLL_INTERVALS.pairing);
    const resume = () => void tick(); const wake = () => { if (document.visibilityState === "visible") void tick(); };
    window.addEventListener("online", resume); document.addEventListener("visibilitychange", wake);
    return () => { cancelled = true; clearInterval(timer); window.removeEventListener("online", resume); document.removeEventListener("visibilitychange", wake); };
  }, [identity, phase, content?.wall?.id, online]);

  // Presence has its own loop: a long media download or a failed synchronization must not make a connected TV look offline.
  const revoked = phase === "revoked";
  useEffect(() => {
    if (!identity?.paired || revoked) return;
    let beating = false;
    const beat = async () => {
      if (beating || Date.now() - lastBeat.current < PLAYER_POLL_INTERVALS.heartbeat - 1000 || !mayAttempt(beatProbe)) return;
      beating = true; lastBeat.current = Date.now();
      try {
        const storage = await readDeviceStorage();
        await deviceApi("heartbeat", identity, { player_version: `${nativePlayer ? 'android-tv' : 'web'}-${playerVersion}`, ...(storage ? { device_info: storage } : {}), playback_status: { state: standbyRef.current ? 'paused' : playback.current, ...(standbyRef.current ? { standby: true } : {}), playlist_id: current.current.content?.playlist?.id ?? null, media_id: displayedMedia.current, ...(webpageError.current && Date.now() - webpageError.current.at < 600000 ? { error: `${WEBPAGE_ERROR_PREFIX}${webpageError.current.code}` } : {}) } });
        setOnline(true);
      } catch {
        // Retry at the next trigger; a revoked access is confirmed by the content check, which alone erases the pairing.
        lastBeat.current = 0;
      } finally { beating = false; }
    };
    void beat(); const timer = window.setInterval(() => void beat(), PLAYER_POLL_INTERVALS.heartbeat);
    const resume = () => void beat(); const wake = () => { if (document.visibilityState === "visible") void beat(); };
    window.addEventListener("online", resume); document.addEventListener("visibilitychange", wake);
    return () => { clearInterval(timer); window.removeEventListener("online", resume); document.removeEventListener("visibilitychange", wake); };
  }, [identity, revoked, nativePlayer, playerVersion, online]);

  // Independent of media downloads: position commands must also reach a player without content.
  useEffect(() => {
    if (!identity?.paired || phase === "revoked" || phase === 'disabled') return;
    let cancelled = false;
    const poll = async () => {
      if (commandBusy.current || Date.now() < commandRetryAfter.current || !mayAttempt(commandProbe)) return;
      commandBusy.current = true;
      try {
        const sent = Date.now();
        const response = await deviceApi("commands", identity);
        const queue = commandsSchema.parse(response);
        const server = queue.server_time ? Date.parse(queue.server_time) : sent;
        const serverNow = server + (Date.now() - sent) / 2;
        for (const command of queue.commands) {
          if (cancelled || Date.parse(command.expires_at) <= serverNow) continue;
          let receipt = await commandReceipt(command.id);
          let restart = false;
          if (!receipt) {
            try {
              if (command.command === "position_test") {
                const test = receivedPositionTest(command.payload, Date.parse(command.expires_at) - serverNow);
                // Commit the full-screen surface before acknowledging its execution.
                flushSync(() => { setPositionTest(test); setNow(Date.now()); });
                await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
              }
              if (command.command === "stop_position_test") {
                const payload = command.payload as { wall_id?: unknown } | null;
                if (!payload || typeof payload.wall_id !== "string") throw new Error("Commande invalide");
                flushSync(() => setPositionTest(previous => previous?.wall_id === payload.wall_id ? null : previous));
              }
              if (command.command === "clear_cache") { await clearMediaCache(); setContent(null); await sync(identity, true); }
              if (command.command === "refresh_content" || command.command === "reload_playlist") { await sync(identity, true); if (command.command === "reload_playlist") setIndex(0); }
              if (command.command === "update_apk") await installApkUpdate(command.payload);
              restart = command.command === "restart_player";
              receipt = restart ? { status: "completed", restartPending: true } : { status: "completed" };
            } catch (e) { receipt = { status: "failed", error: command.command === "update_apk" && e instanceof Error ? e.message.slice(0, 200) : command.command === "refresh_content" || command.command === "reload_playlist" || command.command === "clear_cache" ? syncFailureCode(e) : "L’opération du lecteur a échoué." }; }
            await saveReceipt(command.id, receipt);
          }
          if (restart) { window.location.reload(); return; }
          if (receipt.restartPending) { receipt = { status: "completed" }; await saveReceipt(command.id, receipt); }
          await deviceApi("commands/ack", identity, { command_id: command.id, status: receipt.status, ...(receipt.error ? { error: receipt.error } : {}) });
        }
      } catch (e) {
        if (e instanceof DeviceApiError && e.status === 429) commandRetryAfter.current = Date.now() + 60000;
        if (e instanceof DeviceApiError && e.status === 401) { setPositionTest(null); setPhase("revoked"); }
      } finally { commandBusy.current = false; }
    };
    void poll(); const timer = window.setInterval(() => void poll(), PLAYER_POLL_INTERVALS.commands);
    window.addEventListener("online", poll);
    return () => { cancelled = true; clearInterval(timer); window.removeEventListener("online", poll); };
  }, [identity, phase, online]);
  useEffect(() => {
    if (!positionTest) return;
    const timer = setTimeout(() => setPositionTest(null), Math.max(0, positionTest.deadline - Date.now()));
    return () => clearTimeout(timer);
  }, [positionTest]);

  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  useEffect(() => {
    let active = true; let url = ""; let skipTimer: number | undefined;
    setPrevFrame(shownImage.current); shownImage.current = ""; setSource(""); setWebpageReady(false); playback.current = "idle";
    if (item?.media.type === 'webpage') { missingStreak.current = 0; setSource(item.media.webpage_url ?? ''); return; }
    if (content && item) void cachedMedia(content, item).then((blob) => {
      if (!active) return;
      if (blob) { missingStreak.current = 0; url = URL.createObjectURL(blob); setSource(url); return; }
      throw new Error("missing");
    }).catch(() => {
      if (!active) return;
      // Hors connexion : ne jamais figer la diffusion sur un fichier local manquant.
      missingStreak.current += 1;
      if (missingMediaAction(missingStreak.current, items.length) === 'stop') setError("Aucun média local disponible hors connexion. Reconnectez l’écran pour resynchroniser.");
      else { setError("Média local manquant ; passage au suivant."); skipTimer = window.setTimeout(() => { if (active) setIndex(value => nextItem(value, items.length)); }, 1500); }
    });
    return () => { active = false; if (skipTimer) clearTimeout(skipTimer); if (url) { const old = url; setTimeout(() => URL.revokeObjectURL(old), 3000); } };
  }, [content?.playlist?.id, content?.playlist?.updated_at, item?.id, item?.media.id, item?.media.type, item?.media.webpage_url]);
  useEffect(() => {
    if (positionTest || content?.wall || !item || !source || !webpageReady || paused || item.media.type !== 'webpage') return;
    const timer = setTimeout(() => setIndex(value => nextItem(value, items.length)), imageDuration(item));
    return () => clearTimeout(timer);
  }, [item?.id, item?.display_duration, source, webpageReady, paused, items.length, content?.wall?.id, positionTest]);
  useEffect(() => {
    if (!item || webpageFailed !== `${index}:${item.id}`) return;
    const timer = setTimeout(() => setIndex(value => nextItem(value, items.length)), WEBPAGE_FAILURE_DISPLAY_MS);
    return () => clearTimeout(timer);
  }, [webpageFailed, index, item?.id, items.length]);
  useEffect(() => {
    if (positionTest || content?.wall || !item || !source || paused || item.media.type !== "image") return;
    playback.current = "playing";
    const timer = setTimeout(() => setIndex((value) => nextItem(value, items.length)), imageDuration(item)); return () => clearTimeout(timer);
  }, [item?.id, item?.display_duration, source, paused, items.length, content?.wall?.id, positionTest]);
  useEffect(() => { if (paused || (positionTest && !content?.wall)) { playback.current = "paused"; video.current?.pause(); } else startVideo(); }, [paused, source, positionTest, content?.wall?.id]);
  useEffect(() => {
    let active = true; let stop: (() => void) | undefined;
    void subscribePlayerBack(() => {
      if (!controlsOpen.current) return false;
      setControls(false); return true;
    }).then(cleanup => { if (active) stop = cleanup; else cleanup(); }).catch(() => {});
    return () => { active = false; stop?.(); };
  }, []);
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key === "BrowserBack") {
        if (controlsOpen.current) { event.preventDefault(); setControls(false); }
        return;
      }
      if (positionTest) return;
      if ((event.key === " " || event.key === "MediaPlayPause") && phase === "playing" && !content?.wall) { event.preventDefault(); togglePlayback(); }
      else if (event.key.startsWith("Arrow")) {
        event.preventDefault();
        if (phase === "playing" && (source || content?.layout) && !controlsOpen.current) setControls(true);
        else focusPlayerButton(event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1);
      } else if (event.key === "Enter" && phase === "playing" && (source || content?.layout) && !controlsOpen.current) {
        event.preventDefault(); setControls(true);
      }
    };
    window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key);
  }, [phase, source, content?.wall?.id,content?.layout?.id, positionTest, paused, playbackBlocked]);
  useEffect(() => {
    if (!controls) return;
    const frame = requestAnimationFrame(() => {
      document.querySelector<HTMLButtonElement>(".tv-controls button:not(:disabled)")?.focus();
    });
    const timer = setTimeout(() => {
      if (!document.activeElement?.closest(".tv-controls")) setControls(false);
    }, 6000);
    return () => { cancelAnimationFrame(frame); clearTimeout(timer); };
  }, [controls]);

  const playlistTicker = parseTicker(content?.playlist?.ticker);
  const itemTransition = item?.transition ?? content?.slide_transition;
  const expired = identity && !identity.paired && now >= identity.expires_at;
  const qrUrl = phase === "pairing" && identity && !expired ? pairingUrl(import.meta.env['VITE_PLAYER_API_ORIGIN'] || window.location.origin, identity.pairing_code) : "";
  // Standby: black screen, every media element (video, webpage, music) unmounted; sync and heartbeats keep running so the TV can be woken remotely.
  const standby = phase === 'playing' && now > 0 && isStandby(powerSchema.nullable().catch(null).parse(content?.power ?? null), now + (content?.clock_offset ?? 0));
  standbyRef.current = standby;
  if (standby) return <main className="tv-player tv-standby" aria-label="Écran en veille" />;
  return <main className="tv-player text-xl" onPointerMove={() => phase === "playing" && setControls(true)}>
    {content && <BackgroundMusic content={content} active={phase === 'playing' && !paused && !positionTest && Boolean(content.layout || items.length) && (!content.wall || content.wall.state === 'playing' && now + (content.clock_offset ?? 0) >= Date.parse(content.wall.epoch))} videoPlaying={content.layout ? zoneVideoPlaying : item?.media.type === 'video'} />}
    <div className="tv-display" data-rotation={content?.display_rotation ?? 0}>
    {phase === 'playing' && content?.layout ? <div className="tv-stage"><MultiZoneStage content={content} paused={paused || !!positionTest} onVideoPlaying={setZoneVideoPlaying} onWebpageError={code => { webpageError.current = { code, at: Date.now() }; }} /></div> : phase === "playing" && source && item ? <>{prevFrame && !content?.wall && <img className="tv-stage-prev" src={prevFrame} alt="" />}<div className="tv-stage" key={content?.wall ? 'wall' : `${index}:${item.id}`} data-ready={content?.wall || item.media.type === 'webpage' || readyKey === `${index}:${item.id}`} onAnimationEnd={() => setPrevFrame("")} data-transition={content?.wall ? 'default' : resolveSlideTransition(slideTransitionSchema.catch('default').parse(itemTransition), `${index}:${item.id}`)}>
      {item.media.type === 'webpage' ? <WebpageStage key={`${item.id}:${content?.playlist?.updated_at}`} url={source} name={item.media.name} rotation={content?.display_rotation ?? 0} fullscreen={item.media.webpage_fullscreen ?? true} refreshMinutes={item.media.refresh_minutes ?? 0} active={!paused && !positionTest && (!content?.wall || content.wall.state === 'playing' && now + (content.clock_offset ?? 0) >= Date.parse(content.wall.epoch))} onState={state => { playback.current = state; setWebpageReady(state === 'playing'); }} onError={code => { webpageError.current = { code, at: Date.now() }; if (!content?.wall) setWebpageFailed(`${index}:${item.id}`); }} /> : content?.wall ? <WallStage wall={content.wall} source={source} type={item.media.type} clockOffset={content.clock_offset ?? 0} onState={(state) => { playback.current = state; }} /> : item.media.type === "image" ? <img src={source} alt={item.media.name} onLoad={() => { shownImage.current = source; setReadyKey(`${index}:${item.id}`); if (resolveSlideTransition(slideTransitionSchema.catch('default').parse(itemTransition), `${index}:${item.id}`) === 'default') setPrevFrame(""); else setTimeout(() => setPrevFrame(""), 1500); }} /> : <video ref={video} src={source} onLoadedData={() => { setReadyKey(`${index}:${item.id}`); setTimeout(() => setPrevFrame(""), 1500); }} autoPlay playsInline loop={items.length === 1} onPlaying={() => { playback.current = "playing"; if (playbackBlocked) { setPlaybackBlocked(false); setError(""); } }} onEnded={() => setIndex((value) => nextItem(value, items.length))} onError={() => { playback.current = "error"; setError("Format vidéo non pris en charge par cet appareil."); setTimeout(() => setIndex((value) => nextItem(value, items.length)), 3000); }} />}
    </div></> : <div className="tv-enrollment">
      <header className="tv-brand"><img src={markUrl} alt="" className="tv-brand-mark" /><span>ScreenFlow <small>TV PLAYER</small></span></header>
      <div className="tv-center">
        {!qrUrl && <Monitor className="tv-display-icon" aria-hidden="true" />}
        <p className="tv-eyebrow">{phase === "playing" ? "APPAREIL JUMELÉ" : "CONNEXION DE L’ÉCRAN"}</p>
        <h1>{phase === 'disabled' ? 'Écran désactivé' : phase === "boot" ? "Démarrage du lecteur" : phase === "storage-error" ? "Stockage sécurisé indisponible" : phase === "playing" ? "En attente de contenu" : phase === "pairing" && !expired ? "Jumeler cet écran" : expired ? "Code expiré" : phase === "revoked" ? "Accès révoqué" : "ScreenFlow TV"}</h1>
        {phase === 'disabled' ? <p>Votre administrateur peut réactiver cet écran. L’association et le contenu local sont conservés.</p> : phase === "storage-error" ? <Button autoFocus size="lg" onClick={() => window.location.reload()}><RefreshCw />Réessayer le démarrage</Button> : phase === "pairing" && !expired ? <><div className="tv-code" aria-label={`Code de jumelage ${identity?.pairing_code}`}>{identity?.pairing_code.split("").map((digit, i) => <span key={i}>{digit}</span>)}</div><p>Code valable encore {Math.max(0, Math.ceil(((identity?.expires_at ?? now) - now) / 60000))} min</p></> : phase === "playing" ? <p>{progress ? `Téléchargement des médias · ${progress}` : content?.playlist?.items.length && !items.length ? "Aucun média prévu à cette heure." : "Aucune playlist disponible sur cet écran."}</p> : phase !== "boot" && <Button autoFocus className="min-h-12 text-lg" size="lg" disabled={requesting || !online} onClick={() => void connect()}><Cast />{requesting ? "Connexion…" : expired ? "Obtenir un nouveau code" : "Connecter cet écran"}</Button>}
        {qrUrl && <div className="tv-qr"><QRCodeSVG value={qrUrl} size={200} level="M" marginSize={4} fgColor="var(--qr-foreground)" bgColor="var(--qr-background)" title="QR code de jumelage" /><p>Appairage par QR code</p></div>}
        {error && <p role="alert" className="tv-error">{error}</p>}
      </div>
      <footer className="tv-footer"><span className="text-base">{online ? <Wifi /> : <WifiOff />}{online ? "Réseau disponible" : "Hors connexion"}</span><span className="text-base">{nativePlayer ? "LECTEUR ANDROID TV" : "LECTEUR WEB"} · {playerVersion}{playerBuild ? ` · ${playerBuild}` : ""}</span><Button className="min-h-12 min-w-12" variant="ghost" size="icon" aria-label="Plein écran" onClick={() => void enterPlayerMode()}><Maximize /></Button></footer>
    </div>}
    {phase === 'playing' && !content?.wall && tickerVisible(playlistTicker) && <PlayerTicker ticker={playlistTicker} cycle={cycle} />}
    {phase === 'playing' && content && !positionTest && <PlayerImageOverlay content={content} native={nativePlayer} />}
    </div>
    {phase === "playing" && (source || content?.layout) && controls && <div className="tv-controls"><span>{online ? <Wifi /> : <WifiOff />}{content?.layout?.name ?? content?.playlist?.name}{!content?.layout && ` · ${index + 1}/${items.length}`}{progress && ` · ${progress}`}</span><div><Button disabled={Boolean(content?.wall)} variant="ghost" size="icon" aria-label={paused || playbackBlocked ? "Lecture" : "Pause"} onClick={togglePlayback}>{paused || playbackBlocked ? <Play /> : <Pause />}</Button><Button disabled={Boolean(content?.wall || content?.layout)} variant="ghost" size="icon" aria-label="Média suivant" onClick={() => setIndex((value) => nextItem(value, items.length))}><ChevronRight /></Button><Button variant="ghost" size="icon" aria-label="Synchroniser" disabled={busy.current || !identity || !online} onClick={() => { if (identity && !busy.current) { busy.current = true; void sync(identity).catch(error => setError(syncFailureMessage(error))).finally(() => { busy.current = false; }); } }}><RefreshCw /></Button><Button variant="ghost" size="icon" aria-label="Plein écran" onClick={() => void enterPlayerMode()}><Maximize /></Button></div>{error && <p role="alert">{error}</p>}</div>}
    {phase === "playing" && (source || content?.layout) && !controls && <Button className="tv-menu" variant="ghost" size="icon" aria-label="Commandes de lecture" onClick={() => setControls(true)}><Settings2 /></Button>}
    {positionTest && <div className="tv-display" data-rotation={content?.display_rotation ?? 0}><PositionStage test={positionTest} now={now} /></div>}
  </main>;
}