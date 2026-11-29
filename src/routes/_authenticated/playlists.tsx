import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ListVideo, Plus, GripVertical, Trash2, ArrowLeft, Globe, Users, MonitorPlay, Settings2, Check, Save } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { PageHeader, EmptyState } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MediaThumbnail } from "@/components/media-thumbnail";
import { VideoThumbnail } from "@/components/video-thumbnail";
import { MEDIA_DRAG_TYPE, readDraggedMedia } from '@/lib/media-drag';
import { movePlaylistItem, playlistItemRun } from '@/lib/playlist-item-actions';
import { Checkbox } from "@/components/ui/checkbox";
import { resolveAssignmentTargets, resolvePlaylistAudience, sameAssignmentSelection } from "@/lib/assignment-targets";
import { PlaylistMusicPanel } from "@/components/screen-music-panel";
import { SlideTransitionSelect } from '@/components/slide-transition-select';
import { PlaylistTickerPanel } from '@/components/playlist-ticker-panel';
import { DEFAULT_TICKER } from '@/lib/ticker';
import type { SlideTransition } from '@/lib/slide-transition';
import { useStore, sharedPlaylists, formatDuration, createPlaylist, renamePlaylist, deletePlaylist, savePlaylistItems, savePlaylistTransition, replacePlaylistAssignments, type Playlist, type PlaylistItem } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/playlists")({
  head: () => ({ meta: [
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { title: "Playlists — ScreenFlow" },
    { name: "description", content: "Composez vos playlists et affectez-les à vos écrans." },
    { property: "og:title", content: "Playlists — ScreenFlow" },
    { property: "og:description", content: "Composez vos playlists et affectez-les à vos écrans." },
  ] }),
  component: Playlists,
});

function Playlists() {
  const { playlists: allPlaylists, media, refresh } = useStore();
  const playlists = sharedPlaylists(allPlaylists);
  const [openId, setOpenId] = useState<string | null>(null);
  const open = playlists.find((p) => p.id === openId);
  const create = async () => {
    const id = await createPlaylist(`Nouvelle playlist ${playlists.length + 1}`);
    refresh();
    setOpenId(id);
  };
  if (open) return <Editor key={open.id} playlist={open} onBack={() => setOpenId(null)} />;
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Playlists" description="Séquences de contenus diffusées sur vos écrans." action={<Button onClick={create}><Plus /> Nouvelle playlist</Button>} />
      {playlists.length === 0 ? (
        <EmptyState icon={ListVideo} title="Aucune playlist" text="Créez une playlist puis ajoutez-y des photos et vidéos de votre bibliothèque." action={<Button onClick={create}><Plus /> Créer une playlist</Button>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {playlists.map((p) => {
            const total = p.items.reduce((a, i) => a + i.duration, 0);
            const first = media.find((m) => m.id === p.items[0]?.mediaId);
            return (
              <Card key={p.id} className="cursor-pointer overflow-hidden p-0 transition hover:shadow-md" onClick={() => setOpenId(p.id)}>
                <div className="flex aspect-video items-center justify-center bg-muted">{first && (first.type === 'webpage' ? <Globe className="size-12 text-primary" /> : first.type === "image" ? <img src={first.url} alt="" className="size-full object-cover" /> : <video src={first.url} muted className="size-full object-cover" />)}</div>
                <CardContent className="p-4"><p className="font-semibold">{p.name}</p><p className="text-xs text-muted-foreground">{p.items.length} élément(s) · {formatDuration(total)}</p></CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Editor({ playlist, onBack }: { playlist: Playlist; onBack: () => void }) {
  const { media, screens, groups, playlists, refresh } = useStore();
  const [drag, setDrag] = useState<number | null>(null);
  const [mediaDropActive, setMediaDropActive] = useState(false);
  const audience = resolvePlaylistAudience(groups, screens, playlist.id);
  const assignedGroupIds = audience.groups.map((g) => g.id);
  const audienceScreenIds = [...audience.directScreens, ...audience.inheritedScreens].map((s) => s.id);
  const assignedScreenIds = audience.directScreens.map(s => s.id);
  const [pickedScreens, setPickedScreens] = useState<string[]>(assignedScreenIds);
  const [pickedGroups, setPickedGroups] = useState<string[]>(assignedGroupIds);
  const [assignmentDirty, setAssignmentDirty] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const assignedKey = JSON.stringify([assignedGroupIds, assignedScreenIds]);
  useEffect(() => {
    if (assignmentDirty) return;
    const [groupIds, screenIds] = JSON.parse(assignedKey) as [string[], string[]];
    setPickedGroups(groupIds); setPickedScreens(screenIds);
  }, [assignedKey, assignmentDirty]);
  const resolved = resolveAssignmentTargets(screens, pickedScreens, pickedGroups, groups);
  const saved = resolveAssignmentTargets(screens, assignedScreenIds, assignedGroupIds, groups);
  const assignmentChanged = !sameAssignmentSelection(resolved.groupIds, saved.groupIds) || !sameAssignmentSelection(resolved.screenIds, saved.screenIds);
  const selectedCount = new Set([...resolved.screenIds, ...resolved.coveredScreenIds]).size;
  const toggle = (list: string[], id: string, on: boolean) => on ? [...list, id] : list.filter((x) => x !== id);
  const [name, setName] = useState(playlist.name);
  const [description, setDescription] = useState(playlist.description);
  const [busy, setBusy] = useState(false);
  const [transition, setTransition] = useState<SlideTransition>(playlist.slideTransition ?? 'default');
  const [savingTransition, setSavingTransition] = useState(false);
  const [items, setItems] = useState<PlaylistItem[]>(playlist.items);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<"all" | "image" | "video" | "webpage">("all");
  const shown = media.filter((m) => (kind === "all" || m.type === kind) && m.name.toLowerCase().includes(query.trim().toLowerCase()));
  const persist = async (next: PlaylistItem[]) => {
    if (busy) return;
    setBusy(true);
    try {
      await savePlaylistItems(playlist.id, next);
      setItems(next); refresh();
    } catch { toast.error("La playlist n’a pas pu être enregistrée"); } finally { setBusy(false); }
  };
  const add = (mediaId: string) => {
    const m = media.find((x) => x.id === mediaId);
    if (!m) return;
    if (items.some((it) => it.mediaId === mediaId)) { toast.info("Ce média est déjà dans la playlist"); return; }
    void persist([...items, { id: crypto.randomUUID(), mediaId, duration: m.type === "image" ? 10 : Math.round(m.duration ?? 10) }]);
  };
  const move = (from: number, to: number) => {
    void persist(movePlaylistItem(items, from, to));
  };
  const assign = async () => {
    setAssigning(true);
    try {
      const count = await replacePlaylistAssignments(playlist.id, resolved.groupIds, resolved.screenIds);
      setPickedScreens(resolved.screenIds);
      refresh();
      toast.success(`Affectation enregistrée · ${count} TV`);
    } finally { setAssigning(false); }
  };
  const remove = async () => {
    await deletePlaylist(playlist.id);
    refresh();
    onBack();
  };
  return (
    <div className="mx-auto max-w-7xl">
      <Button variant="ghost" className="mb-4" onClick={onBack}><ArrowLeft /> Playlists</Button>
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4 border-b border-border pb-6 sm:flex sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <div className="hidden aspect-video w-28 shrink-0 items-center justify-center rounded-md border border-border bg-secondary text-accent-foreground sm:flex"><ListVideo className="size-12" strokeWidth={1.25} /></div>
          <div className="min-w-0"><h1 className="break-words font-display text-2xl font-semibold">{playlist.name}</h1><p className="mt-1 text-sm text-muted-foreground">{playlist.description || "Playlist partagée"}</p></div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2"><span className="text-xs text-muted-foreground">{items.length} élément(s) · {formatDuration(items.reduce((a, i) => a + i.duration, 0))}</span></div>
      </header>
      <div className="grid grid-cols-1 gap-4 border-b border-border py-5 sm:grid-cols-3">
        <div className="min-w-0"><p className="text-xs text-muted-foreground">Durée totale</p><p className="mt-1 text-sm font-medium">{formatDuration(items.reduce((a, i) => a + i.duration, 0))}</p></div>
        <div className="min-w-0"><p className="text-xs text-muted-foreground">Groupes</p><p className="mt-1 truncate text-sm font-medium">{audience.groups.length ? audience.groups.map((g) => g.name).join(", ") : "Aucun groupe"}</p></div>
        <div className="min-w-0"><p className="text-xs text-muted-foreground">TV diffusant la playlist</p><p className="mt-1 text-sm font-medium">{audienceScreenIds.length} TV</p></div>
      </div>
      <Tabs defaultValue="content" className="min-w-0">
        <div className="overflow-x-auto border-b border-border">
        <TabsList className="console-content-tabs" aria-label="Sections de la playlist">
          <TabsTrigger value="content"><ListVideo className="mr-2 size-4" /> Contenu</TabsTrigger>
          <TabsTrigger value="diffusion"><MonitorPlay className="mr-2 size-4" /> Diffusion <span className="ml-1 rounded-full bg-background/70 px-1.5 text-xs">{audienceScreenIds.length}</span></TabsTrigger>
          <TabsTrigger value="settings"><Settings2 className="mr-2 size-4" /> Paramètres</TabsTrigger>
        </TabsList>
        </div>
        <TabsContent value="content" className="py-6">
      <div className="grid items-stretch gap-5 md:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)] lg:gap-7">
        <section aria-labelledby="playlist-order-heading" className={`min-w-0 rounded-lg border border-border p-4 transition-colors sm:p-5 lg:p-6 ${mediaDropActive ? 'bg-accent/30 ring-2 ring-primary' : 'bg-card'}`} onDragOver={(event) => { if (busy || !event.dataTransfer.types.includes(MEDIA_DRAG_TYPE)) return; event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; setMediaDropActive(true); }} onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setMediaDropActive(false); }} onDrop={(event) => { if (!event.dataTransfer.types.includes(MEDIA_DRAG_TYPE)) return; event.preventDefault(); setMediaDropActive(false); const id = readDraggedMedia(event.dataTransfer, media.map(m => m.id)); if (id) add(id); }}>
          <h2 id="playlist-order-heading" className="mb-5 text-lg font-semibold">Ordre de diffusion</h2>
          {items.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">Ajoutez des médias depuis le panneau « Ajouter des médias ».</p> : (
            <ul className="space-y-3">
              {items.map((it, i) => {
                if (it.blockPlaylistId) {
                  const run = playlistItemRun(items, i);
                  if (run.start !== i) return null;
                  const block = items.slice(run.start, run.end);
                  const blockName = playlists.find(p => p.id === it.blockPlaylistId)?.name ?? 'Playlist';
                  return <li key={it.id} draggable={!busy} onDragStart={() => setDrag(i)} onDragOver={e => e.preventDefault()} onDrop={() => { if (drag !== null && drag !== i) move(drag, i); setDrag(null); }} className="flex min-h-20 items-center gap-3 rounded-lg border border-border bg-card p-3"><GripVertical className="size-4 shrink-0 cursor-grab text-muted-foreground" /><ListVideo className="size-5 shrink-0 text-primary" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{blockName}</p><p className="text-xs text-muted-foreground">Playlist · {block.length} média(s) · non modifiable ici</p></div><span className="text-xs text-muted-foreground">{formatDuration(block.reduce((total, entry) => total + entry.duration, 0))}</span><Button disabled={busy} variant="ghost" size="icon" aria-label={`Retirer la playlist ${blockName}`} className="shrink-0 text-destructive" onClick={() => void persist([...items.slice(0, run.start), ...items.slice(run.end)])}><Trash2 className="size-5" /></Button></li>;
                }
                const m = media.find((x) => x.id === it.mediaId); if (!m) return null;
                return (
                  <li key={it.id} draggable onDragStart={() => setDrag(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (drag !== null && drag !== i) move(drag, i); setDrag(null); }}
                    className={`grid min-h-20 grid-cols-[16px_72px_minmax(0,1fr)_36px] items-center gap-x-3 gap-y-2 rounded-lg border border-border bg-card p-3 sm:grid-cols-[16px_80px_minmax(0,1fr)_auto_36px] lg:p-4 ${drag === i ? "opacity-50" : ""}`}>
                    <GripVertical className="size-4 cursor-grab text-muted-foreground" />
                    <div className="flex h-12 w-[72px] items-center justify-center overflow-hidden rounded bg-muted sm:h-[52px] sm:w-20">{m.type === 'webpage' ? <Globe className="size-5 text-primary" /> : m.type === "image" ? <MediaThumbnail media={m} compact /> : <VideoThumbnail media={m} />}</div>
                    <span className="min-w-0 break-words text-sm font-medium lg:text-base" title={m.name}>{m.name}</span>
                    {m.type !== "video" ? (
                      <div className="col-start-3 row-start-2 flex items-center gap-1.5 sm:col-start-auto sm:row-start-auto"><Input aria-label={`Durée de ${m.name} en secondes`} type="number" min={1} className="h-10 w-16 text-center text-base" value={it.duration} onChange={(e) => void persist(items.map((x) => (x.id === it.id ? { ...x, duration: Math.max(1, Number(e.target.value) || 1) } : x)))} /><span className="text-sm text-muted-foreground">s</span></div>
                    ) : <span className="col-start-3 row-start-2 text-sm text-muted-foreground sm:col-start-auto sm:row-start-auto">{formatDuration(m.duration)}</span>}
                    <Button variant="ghost" size="icon" className="col-start-4 row-start-1 size-9 text-muted-foreground hover:bg-destructive/10 hover:text-destructive sm:col-start-5" title={`Retirer ${m.name}`} aria-label="Retirer" onClick={() => void persist(items.filter((x) => x.id !== it.id))}><Trash2 className="size-5" /></Button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        <section aria-labelledby="playlist-library-heading" className="min-w-0 rounded-lg border border-border bg-card p-4 sm:p-5 lg:p-6">
            <h2 id="playlist-library-heading" className="mb-4 text-lg font-semibold">Ajouter des médias</h2>
            <Input className="mb-3 h-11 text-base" placeholder="Rechercher…" aria-label="Rechercher un média" value={query} onChange={(e) => setQuery(e.target.value)} />
            <div className="mb-5 flex flex-wrap gap-1.5" role="group" aria-label="Type de média">{(["all","image","video","webpage"] as const).map((t) => <Button key={t} size="sm" variant={kind === t ? "secondary" : "outline"} aria-pressed={kind === t} className={`h-9 rounded-full px-3 text-sm ${kind === t ? "border border-transparent bg-accent text-accent-foreground hover:bg-accent" : "text-accent-foreground"}`} onClick={() => setKind(t)}>{t === "all" ? "Tous" : t === "image" ? "Images" : t === "video" ? "Vidéos" : "Pages web"}</Button>)}</div>
            {media.length === 0 ? <p className="text-sm text-muted-foreground">Importez d'abord des médias dans la Médiathèque.</p> : (
              <ul className="max-h-[36rem] space-y-2 overflow-y-auto">
                {shown.length === 0 ? <li className="p-2 text-sm text-muted-foreground">Aucun média trouvé.</li> : shown.map((m) => (
                  <li key={m.id} draggable={!busy && !items.some(it => it.mediaId === m.id)} onDragStart={(event) => { if (busy || items.some(it => it.mediaId === m.id)) { event.preventDefault(); return; } event.dataTransfer.setData(MEDIA_DRAG_TYPE, m.id); event.dataTransfer.effectAllowed = 'copy'; }} onDragEnd={() => setMediaDropActive(false)}><Button variant="ghost" disabled={busy || items.some((it) => it.mediaId === m.id)} title={items.some((it) => it.mediaId === m.id) ? "Déjà dans la playlist" : m.name} onClick={() => add(m.id)} className="flex min-h-20 h-auto w-full cursor-grab items-center gap-3 rounded-md p-2 text-left text-sm hover:bg-muted active:cursor-grabbing disabled:opacity-60 lg:text-base">
                    <div className="flex h-[52px] w-20 shrink-0 items-center justify-center overflow-hidden rounded bg-muted">
                      {m.type === 'webpage' ? <Globe className="size-5 text-primary" /> : m.type === "image" ? <MediaThumbnail media={m} compact /> : <VideoThumbnail media={m} />}
                    </div>
                    <span className="min-w-0 flex-1 truncate">{m.name}</span>
                    {items.some((it) => it.mediaId === m.id) ? <Check className="size-5 shrink-0 text-muted-foreground" /> : <Plus className="size-5 shrink-0 text-primary" />}
                  </Button></li>
                ))}
              </ul>
            )}
        </section>
      </div>
        </TabsContent>
        <TabsContent value="diffusion" className="py-6">
          <div className="grid gap-8 lg:grid-cols-2">
          <section className="min-w-0 space-y-3">
            <h2 className="text-lg font-semibold">Affectation</h2>
            {groups.length > 0 && <div className="space-y-2"><p className="text-xs font-medium text-muted-foreground">Groupes</p>
              {groups.map((g) => <label key={g.id} className="flex items-center gap-2 text-sm"><Checkbox disabled={assigning} checked={pickedGroups.includes(g.id)} onCheckedChange={(v) => { setAssignmentDirty(true); setPickedGroups((l) => toggle(l, g.id, v === true)); }} /><span className="truncate">{g.name}</span></label>)}
            </div>}
            {screens.length > 0 && <div className="max-h-60 space-y-2 overflow-y-auto"><p className="text-xs font-medium text-muted-foreground">TV</p>
              {screens.map((sc) => { const covered = resolved.coveredScreenIds.includes(sc.id); return <label key={sc.id} className="flex items-center gap-2 text-sm"><Checkbox disabled={covered || assigning} checked={covered || pickedScreens.includes(sc.id)} onCheckedChange={(v) => { setAssignmentDirty(true); setPickedScreens((l) => toggle(l, sc.id, v === true)); }} /><span className="min-w-0 flex-1 truncate">{sc.name}</span>{covered && <span className="shrink-0 text-xs text-muted-foreground">via son groupe</span>}</label>; })}
            </div>}
            <p className="text-xs text-muted-foreground">{selectedCount} TV sélectionnée(s)</p>
            <Button className="w-full" disabled={assigning || !assignmentChanged} onClick={() => { void assign().catch((error) => toast.error(error instanceof Error ? error.message : "L’affectation a échoué")); }}>{assigning ? 'Enregistrement…' : 'Enregistrer l’affectation'}</Button>
            {assignmentChanged && <Button variant="ghost" className="w-full" disabled={assigning} onClick={() => { setPickedGroups(assignedGroupIds); setPickedScreens(assignedScreenIds); setAssignmentDirty(false); }}>Annuler les modifications</Button>}
          </section>
          <section className="min-w-0 space-y-3 lg:border-l lg:border-border lg:pl-8">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold">Diffusée sur</h2>
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{audienceScreenIds.length} TV</span>
            </div>
            {audienceScreenIds.length === 0 && audience.groups.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucune TV ni groupe enregistré sur cette playlist. Cochez ci-dessous pour l’affecter.</p>
            ) : (
              <>
                {audience.groups.length > 0 && <div className="space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground">Groupes ({audience.groups.length})</p>
                  {audience.groups.map((g) => (
                    <div key={g.id} className="flex items-center gap-2 rounded-lg border bg-muted/40 px-2 py-1.5 text-sm">
                      <Users className="size-4 shrink-0 text-primary" />
                      <span className="min-w-0 flex-1 truncate">{g.name}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">{g.screenIds.length} TV</span>
                    </div>
                  ))}
                </div>}
                {audienceScreenIds.length > 0 && <div className="space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground">TV ({audienceScreenIds.length})</p>
                  <div className="max-h-52 space-y-1 overflow-y-auto">
                    {[...audience.directScreens, ...audience.inheritedScreens].map((sc) => (
                      <div key={sc.id} className="flex items-center gap-2 rounded-lg border px-2 py-1.5 text-sm">
                        <MonitorPlay className="size-4 shrink-0 text-primary" />
                        <span className="min-w-0 flex-1 truncate">{sc.name}</span>
                        {audience.inheritedScreens.some((x) => x.id === sc.id) && <span className="shrink-0 text-xs text-muted-foreground">via son groupe</span>}
                        <span className={`shrink-0 text-xs ${sc.status === "online" ? "text-primary" : "text-muted-foreground"}`}>{sc.status === "online" ? "En ligne" : "Hors ligne"}</span>
                      </div>
                    ))}
                  </div>
                </div>}
              </>
            )}
          </section>
          </div>
        </TabsContent>
        <TabsContent value="settings" className="py-6">
          <div className="grid gap-8 lg:grid-cols-2">
            <section className="min-w-0 space-y-4"><h2 className="text-lg font-semibold">Identité</h2>
              <div className="space-y-2"><Label htmlFor="playlist-name">Nom</Label><Input id="playlist-name" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} /></div>
              <div className="space-y-2"><Label htmlFor="playlist-description">Description</Label><Input id="playlist-description" placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} /></div>
              <div className="flex justify-end gap-3"><Button type="button" variant="outline" disabled={name === playlist.name && description === playlist.description} onClick={() => { setName(playlist.name); setDescription(playlist.description); }}>Annuler</Button><Button disabled={!name.trim() || (name === playlist.name && description === playlist.description)} onClick={async () => { try { await renamePlaylist(playlist.id, name.trim(), description); refresh(); toast.success("Playlist enregistrée"); } catch { toast.error("L’enregistrement a échoué"); } }}><Save />Enregistrer</Button></div>
            </section>
            <section className="min-w-0 lg:border-l lg:border-border lg:pl-8">
              <h2 className="mb-3 text-lg font-semibold">Animation entre les diapositives</h2>
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1 sm:max-w-md"><SlideTransitionSelect value={transition} onChange={setTransition} disabled={savingTransition} /></div>
        <Button variant="outline" disabled={savingTransition || transition === (playlist.slideTransition ?? 'default')} onClick={async () => {
          setSavingTransition(true);
          try { await savePlaylistTransition(playlist.id, transition); refresh(); toast.success('Animation enregistrée'); }
          catch (error) { toast.error(error instanceof Error ? error.message : 'L’animation n’a pas pu être enregistrée'); }
          finally { setSavingTransition(false); }
        }}>{savingTransition ? 'Enregistrement…' : 'Enregistrer l’animation'}</Button>
      </section>
            </section>
          </div>
          <div className="mt-8 space-y-8 border-t border-border pt-8 [&>div>section]:mt-0 [&>div>section]:border-t-0 [&>div>section]:pt-0">
            <div><PlaylistMusicPanel playlistId={playlist.id} /></div>
            <div className="border-t border-border pt-8"><PlaylistTickerPanel key={playlist.id} playlistId={playlist.id} initial={playlist.ticker ?? DEFAULT_TICKER} onSaved={refresh} /></div>
            <div className="grid grid-cols-1 items-center gap-4 border-t border-border pt-8 sm:grid-cols-[minmax(0,1fr)_auto]"><div className="min-w-0"><h3 className="font-medium text-destructive">Supprimer la playlist</h3><p className="mt-1 text-sm text-muted-foreground">Les médias restent dans la médiathèque.</p></div><Button variant="outline" className="text-destructive" onClick={() => { if (window.confirm("Supprimer cette playlist ?")) void remove(); }}><Trash2 /> Supprimer la playlist</Button></div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
