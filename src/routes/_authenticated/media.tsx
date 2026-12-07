import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Image as ImageIcon, Upload, Trash2, FolderInput, FolderPlus, ListPlus, ListX, X, Check, ChevronLeft, ChevronRight, Music2, Film, Globe, Search, SquareCheck, Folder, Play } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, EmptyState } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { mediaKind } from "@/lib/signage-rules";
import { useStore, sharedPlaylists, formatBytes, formatDuration, addMedia, addAudioMedia, appendPlaylistMusicTracks, removeTracksFromAllPlaylists, deleteMedia, renameMedia, savePlaylistItems, mediaPreviewOptions, mediaFoldersOptions, createMediaFolder, moveMediaToFolder, replaceMediaFile, type Media } from "@/lib/store";
import { WebpageEditor } from '@/components/webpage-editor';
import { WebpagePreview } from '@/components/webpage-preview';
import { MediaActionMenu } from '@/components/media-action-menu';
import { addLibraryItems, removeLibraryItems } from '@/lib/media-playlist-items';
import { VideoThumbnail } from '@/components/video-thumbnail';
import { WebpageThumbnail } from '@/components/webpage-thumbnail';
import { MediaThumbnail } from '@/components/media-thumbnail';
import { mediaPage } from '@/lib/media-pagination';
import { MediaFilterMenu } from '@/components/media-filter-menu';
import { emptyMediaFilters, matchesMediaFilters } from '@/lib/media-filters';

export const Route = createFileRoute("/_authenticated/media")({
  head: () => ({ meta: [
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { title: "Médiathèque — ScreenFlow" },
    { name: "description", content: "Organisez vos photos, vidéos, pages web et musiques pour vos écrans ScreenFlow." },
    { property: "og:title", content: "Médiathèque — ScreenFlow" },
    { property: "og:description", content: "Organisez vos photos, vidéos, pages web et musiques pour vos écrans ScreenFlow." },
  ] }),
  component: MediaPage,
});

function readDuration(url: string) {
  return new Promise<number | null>((res) => {
    const v = document.createElement("video");
    v.preload = "metadata"; v.onloadedmetadata = () => res(v.duration); v.onerror = () => res(null); v.src = url;
  });
}

function MediaPage() {
  const { media: visualMedia, audio, playlists: allPlaylists, refresh } = useStore();
  const media = [...visualMedia, ...audio];
  const playlists = sharedPlaylists(allPlaylists);
  const input = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState("all"); const [q, setQ] = useState(""); const [preview, setPreview] = useState<Media | null>(null);
  const [renaming, setRenaming] = useState<Media | null>(null);
  const [name, setName] = useState("");
  const [uploading, setUploading] = useState(false);
  const [managing, setManaging] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [action, setAction] = useState<{ kind: 'add' | 'remove' | 'delete'; media: Media[] } | null>(null);
  const [playlistIds, setPlaylistIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [filters, setFilters] = useState(emptyMediaFilters);
  const grid = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const folders = useQuery(mediaFoldersOptions()).data ?? [];
  const [folder, setFolder] = useState('all');
  const [moving, setMoving] = useState<Media[] | null>(null);
  const [target, setTarget] = useState('none');
  const [newFolder, setNewFolder] = useState('');
  const replaceInput = useRef<HTMLInputElement>(null);
  const [replacing, setReplacing] = useState<Media | null>(null);
  async function addFolder() {
    try { const f = await createMediaFolder(newFolder); await queryClient.invalidateQueries({ queryKey: ['media-folders'] }); setTarget(f.id); setNewFolder(''); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Le dossier n’a pas pu être créé.'); }
  }
  async function applyMove() {
    if (!moving) return; setBusy(true);
    try { await moveMediaToFolder(moving.map(m => m.id), target === 'none' ? null : target); refresh(); setMoving(null); toast.success('Média déplacé'); }
    catch { toast.error('Le déplacement a échoué'); } finally { setBusy(false); }
  }
  async function onReplace(file: File | undefined) {
    const m = replacing; if (!file || !m) return; setBusy(true);
    try {
      const duration = m.type === 'video' ? await readDuration(URL.createObjectURL(file)) : null;
      await replaceMediaFile(m, file, duration); refresh(); toast.success('Fichier remplacé, les écrans vont se mettre à jour');
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Le remplacement a échoué'); } finally { setBusy(false); setReplacing(null); }
  }
  const now = new Date();
  const list = media.filter((m) => (tab === "all" || m.type === tab) && m.name.toLowerCase().includes(q.toLowerCase()) && matchesMediaFilters(m, filters, now) && (folder === 'all' || (folder === 'none' ? !m.folderId : m.folderId === folder)));
  const pagination = mediaPage(list, pageNumber);
  const pageItems = pagination.items;
  function changePage(next: number) {
    setPageNumber(next);
    grid.current?.scrollIntoView({ block: 'start' });
  }
  const selectedMedia = media.filter(m => selected.includes(m.id));
  const affectedPlaylists = allPlaylists.filter(p => p.items.some(item => action?.media.some(m => m.id === item.mediaId)));

  function openAction(kind: 'add' | 'remove' | 'delete', targets: Media[]) {
    setPlaylistIds([]);
    setAction({ kind, media: targets });
  }

  async function applyAction() {
    if (!action || busy) return;
    setBusy(true);
    let completed = 0;
    try {
      if (action.kind === 'delete') {
        for (const item of action.media) { await deleteMedia(item); completed++; }
        setSelected(ids => ids.filter(id => !action.media.some(m => m.id === id)));
        toast.success(`${completed} fichier(s) supprimé(s)`);
      } else {
        const tracks = action.media.filter(m => m.type === 'audio').map(m => m.id);
        const visuals = action.media.filter(m => m.type !== 'audio');
        if (tracks.length) {
          if (action.kind === 'add') for (const id of playlistIds) await appendPlaylistMusicTracks(id, tracks);
          else await removeTracksFromAllPlaylists(tracks);
          await queryClient.invalidateQueries({ queryKey: ['playlist-music-tracks'] });
        }
        const targets = !visuals.length ? (action.kind === 'add' ? playlists.filter(p => playlistIds.includes(p.id)) : []) : action.kind === 'add' ? playlists.filter(p => playlistIds.includes(p.id)) : affectedPlaylists;
        for (const playlist of targets) {
          const next = !visuals.length ? playlist.items : action.kind === 'add'
            ? addLibraryItems(playlist.items, visuals)
            : removeLibraryItems(playlist.items, visuals.map(m => m.id));
          if (next.length !== playlist.items.length) await savePlaylistItems(playlist.id, next);
          completed++;
        }
        toast.success(`${completed} playlist(s) traitée(s)`);
      }
      setAction(null);
    } catch {
      toast.error(completed ? `${completed} opération(s) effectuée(s), puis un échec. Vérifiez avant de réessayer.` : "L’opération a échoué. Réessayez.");
      setAction(null);
    } finally {
      refresh();
      setBusy(false);
    }
  }

  async function onFiles(files: FileList | null) {
    if (!files) return;
    setUploading(true);
    let added = 0;
    try {
      for (const f of Array.from(files)) {
        if (/\.mp3$/i.test(f.name) || f.type === 'audio/mpeg') { await addAudioMedia(f); added++; continue; }
        const type = mediaKind(f.type, f.name);
        if (!type) { toast.error(`Format non pris en charge : ${f.name}`); continue; }
        let duration: number | null = null;
        if (type === "video") {
          const url = URL.createObjectURL(f);
          duration = await readDuration(url);
          URL.revokeObjectURL(url);
        }
        await addMedia(f, type, duration);
        added++;
      }
      refresh();
      if (added) toast.success(`${added} média(s) ajouté(s)`);
    } catch (error) {
      refresh();
      toast.error(error instanceof Error ? error.message : "L'import a échoué, réessayez.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Médiathèque" description={`${media.length} contenu${media.length > 1 ? 's' : ''} · ${formatBytes(media.reduce((total, m) => total + m.size, 0))}`}
        action={<div className="flex flex-wrap gap-2"><WebpageEditor />{media.length > 0 && <Button variant="outline" onClick={() => { setManaging(!managing); setSelected([]); }}><SquareCheck />{managing ? 'Terminer' : 'Sélectionner'}</Button>}</div>} />
      <section aria-label="Import de médias" className="mb-6 flex flex-wrap items-center justify-between gap-4 border-y border-border bg-muted/40 px-4 py-5 sm:px-6"
        onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); if (!uploading) void onFiles(e.dataTransfer.files); }}>
        <div className="flex min-w-0 items-center gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary"><Upload className="size-6" aria-hidden /></span>
          <div className="min-w-0"><h2 className="text-base font-medium">Ajouter des contenus</h2><p className="mt-1 text-sm text-muted-foreground">Photos, vidéos et musique</p></div>
        </div>
        <Button className="max-w-full" onClick={() => input.current?.click()} disabled={uploading}><Upload />{uploading ? 'Compression et import…' : 'Importer des fichiers'}</Button>
      </section>
      <input ref={replaceInput} type="file" accept={replacing?.type === 'video' ? 'video/*,.mp4' : 'image/*'} hidden onChange={(e) => { void onReplace(e.target.files?.[0]); e.target.value = ''; }} />
      <Dialog open={!!moving} onOpenChange={open => { if (!open && !busy) setMoving(null); }}><DialogContent>
        <DialogHeader><DialogTitle>Déplacer vers un dossier</DialogTitle></DialogHeader>
        <p className="break-words text-sm text-muted-foreground">{moving?.length === 1 ? moving[0]?.name : `${moving?.length ?? 0} fichiers sélectionnés`}</p>
        <Select value={target} onValueChange={setTarget}><SelectTrigger aria-label="Dossier de destination"><SelectValue /></SelectTrigger><SelectContent>
          <SelectItem value="none">Sans dossier</SelectItem>{folders.map(f => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}
        </SelectContent></Select>
        <div className="flex gap-2"><Input aria-label="Nom du nouveau dossier" placeholder="Nouveau dossier…" value={newFolder} onChange={e => setNewFolder(e.target.value)} /><Button variant="outline" disabled={!newFolder.trim()} onClick={() => void addFolder()}><FolderPlus />Créer</Button></div>
        <div className="flex justify-end gap-2"><Button variant="outline" disabled={busy} onClick={() => setMoving(null)}>Annuler</Button><Button disabled={busy} onClick={() => void applyMove()}><FolderInput />{busy ? 'En cours…' : 'Déplacer'}</Button></div>
      </DialogContent></Dialog>
      <input ref={input} type="file" accept="image/*,video/*,.mp4,.mp3,audio/mpeg" multiple hidden onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
      {media.length === 0 ? (
        <div onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); onFiles(e.dataTransfer.files); }}>
          <EmptyState icon={ImageIcon} title="Votre premier contenu" text="Vos photos, vidéos et musiques apparaîtront ici."
            action={<Button disabled={uploading} onClick={() => input.current?.click()}><Upload /> Importer des médias</Button>} />
        </div>
      ) : (
        <>
          <div className="mb-5 min-w-0 border-b border-border">
            <Tabs className="min-w-0 overflow-x-auto" value={tab} onValueChange={value => { setTab(value); setPageNumber(1); }}><TabsList className="console-content-tabs" aria-label="Type de média">
              <TabsTrigger value="all">Tous <span className="ml-2 text-xs tabular-nums">{media.length}</span></TabsTrigger><TabsTrigger className="gap-2" value="image"><ImageIcon className="size-4" />Photos</TabsTrigger><TabsTrigger className="gap-2" value="video"><Film className="size-4" />Vidéos</TabsTrigger><TabsTrigger className="gap-2" value="webpage"><Globe className="size-4" />Pages Web</TabsTrigger><TabsTrigger className="gap-2" value="audio"><Music2 className="size-4" />Musique</TabsTrigger>
            </TabsList></Tabs>
          </div>
            <div className="mb-5 flex min-w-0 flex-wrap items-center gap-3">
              <div className="relative min-w-0 basis-full sm:max-w-sm sm:flex-1"><Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" aria-hidden /><Input className="h-10 pl-9" aria-label="Rechercher un média" placeholder="Rechercher un contenu…" value={q} onChange={(e) => { setQ(e.target.value); setPageNumber(1); }} /></div>
              <Select value={folder} onValueChange={v => { setFolder(v); setPageNumber(1); }}><SelectTrigger className="h-10 w-48 min-w-0" aria-label="Dossier"><Folder className="size-4 shrink-0 text-muted-foreground" /><SelectValue /></SelectTrigger><SelectContent>
                <SelectItem value="all">Tous les dossiers</SelectItem><SelectItem value="none">Sans dossier</SelectItem>
                {folders.map(f => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}
              </SelectContent></Select>
              <MediaFilterMenu value={filters} onApply={next => { setFilters(next); setTab('all'); setPageNumber(1); }} />
              <span className="ml-auto text-sm text-muted-foreground">{list.length} contenu{list.length > 1 ? 's' : ''}</span>
            </div>
          {managing && <div className="mb-4 flex flex-wrap items-center gap-2 border-b border-border pb-4">
            <label className="mr-2 flex items-center gap-2 text-sm"><Checkbox aria-label="Sélectionner tous les médias affichés" checked={pageItems.length > 0 && pageItems.every(m => selected.includes(m.id)) ? true : pageItems.some(m => selected.includes(m.id)) ? 'indeterminate' : false} onCheckedChange={checked => setSelected(ids => checked ? [...new Set([...ids, ...pageItems.map(m => m.id)])] : ids.filter(id => !pageItems.some(m => m.id === id)))} />Sélectionner cette page</label>
            <span className="mr-auto text-sm text-muted-foreground">{selectedMedia.length} sélectionné(s)</span>
            <Button variant="outline" size="sm" disabled={busy || !selectedMedia.length} onClick={() => openAction('add', selectedMedia)}><ListPlus />Ajouter aux playlists</Button>
            <Button variant="outline" size="sm" disabled={busy || !selectedMedia.length} onClick={() => openAction('remove', selectedMedia)}><ListX />Retirer des playlists</Button>
            <Button variant="outline" size="sm" disabled={busy || !selectedMedia.length} onClick={() => { setTarget('none'); setMoving(selectedMedia); }}><FolderInput />Déplacer</Button>
            <Button variant="destructive" size="sm" disabled={busy || !selectedMedia.length} onClick={() => openAction('delete', selectedMedia)}><Trash2 />Supprimer</Button>
            <Button variant="ghost" size="icon" aria-label="Terminer la sélection" title="Terminer la sélection" onClick={() => { setManaging(false); setSelected([]); }}><X /></Button>
          </div>}
          <div ref={grid} className="grid scroll-mt-24 grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (!uploading) void onFiles(e.dataTransfer.files); }}>
            {pageItems.map((m) => (
              <Card key={m.id} className={`group gap-0 overflow-hidden p-0 transition-colors hover:border-primary/50 ${managing && selected.includes(m.id) ? 'border-primary ring-1 ring-primary' : ''}`}>
                <div className="relative">
                {managing && <div className="absolute left-2 top-2 z-10 flex rounded bg-background p-2 shadow-sm"><Checkbox aria-label={`Sélectionner ${m.name}`} checked={selected.includes(m.id)} onCheckedChange={checked => setSelected(ids => checked ? [...new Set([...ids, m.id])] : ids.filter(id => id !== m.id))} /></div>}
                <Button variant="ghost" aria-label={`Ouvrir ${m.name}`} className="relative flex h-auto aspect-video w-full items-center justify-center overflow-hidden rounded-none bg-muted p-0" onClick={() => setPreview(m)}>
                  {m.type === 'webpage' ? <WebpageThumbnail url={m.url} name={m.name} /> : m.type === 'audio' ? <span className="flex size-full items-center justify-center bg-secondary text-primary"><Music2 className="size-14!" aria-hidden /></span> : m.type === "image" ? <MediaThumbnail media={m} compact /> : <VideoThumbnail media={m} />}
                  {(m.type === 'video' || m.type === 'audio') && <span className="absolute bottom-3 right-3 flex size-9 items-center justify-center rounded-full bg-background/95 text-foreground"><Play className="size-4" aria-hidden /></span>}
                </Button>
                </div>
                <div className="flex items-start justify-between gap-2 p-4">
                  <div className="min-w-0">
                    <p className="line-clamp-2 min-h-10 break-words text-sm font-medium" title={m.name}>{m.name}</p>
                    <p className="mt-2 text-xs text-muted-foreground">{m.type === 'webpage' ? `Page Web · ${formatDuration(m.duration)}` : `${m.type === "image" ? "Photo" : m.type === 'audio' ? 'Musique' : "Vidéo"} · ${formatBytes(m.size)}`}{m.type === "video" || (m.type === 'audio' && m.duration) ? ` · ${formatDuration(m.duration)}` : ""}</p>
                    {m.folderId && <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground"><Folder className="size-3 shrink-0" aria-hidden /><span className="truncate">{folders.find(f => f.id === m.folderId)?.name ?? 'Dossier'}</span></p>}
                  </div>
                  <div className="flex shrink-0 flex-col">{m.type === 'webpage' && <WebpageEditor key={`${m.id}:${m.url}`} media={m} />}
                  <MediaActionMenu name={m.name} busy={busy} onAdd={() => openAction('add', [m])} onRemove={() => openAction('remove', [m])} onDelete={() => openAction('delete', [m])} onRename={() => { setRenaming(m); setName(m.name); }} onManage={() => { setManaging(true); setSelected([m.id]); }} onMove={() => { setTarget(m.folderId ?? 'none'); setMoving([m]); }} onReplace={m.type === 'webpage' || m.type === 'audio' ? undefined : () => { setReplacing(m); replaceInput.current?.click(); }} /></div>
                </div>
              </Card>
            ))}
          </div>
          {!list.length && <p className="py-10 text-center text-sm text-muted-foreground">Aucun média trouvé.</p>}
          <nav aria-label="Pagination de la médiathèque" className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <span className="text-sm text-muted-foreground">{list.length ? `${pagination.start + 1}–${pagination.start + pageItems.length} sur ${list.length} médias` : '0 média'}</span>
            <div className="flex items-center gap-3">
              <Button variant="outline" size="icon" aria-label="Page précédente" title="Page précédente" disabled={pagination.page === 1} onClick={() => changePage(pagination.page - 1)}><ChevronLeft /></Button>
              <span className="min-w-24 text-center text-sm" aria-live="polite">Page {pagination.page} / {pagination.pages}</span>
              <Button variant="outline" size="icon" aria-label="Page suivante" title="Page suivante" disabled={pagination.page === pagination.pages} onClick={() => changePage(pagination.page + 1)}><ChevronRight /></Button>
            </div>
          </nav>
        </>
      )}
      <Dialog open={!!action} onOpenChange={open => { if (!open && !busy) setAction(null); }}>
        <DialogContent className="max-h-[85svh] overflow-y-auto">
          <DialogHeader><DialogTitle>{action?.kind === 'add' ? 'Ajouter aux playlists' : action?.kind === 'remove' ? 'Retirer de toutes les playlists' : 'Supprimer les fichiers'}</DialogTitle></DialogHeader>
          <p className="break-words text-sm text-muted-foreground">{action?.media.length === 1 ? action.media[0]?.name : `${action?.media.length ?? 0} fichiers sélectionnés`}</p>
          {action?.kind === 'add' ? <div className="space-y-1">
            {playlists.length === 0 ? <p className="py-4 text-sm text-muted-foreground">Aucune playlist disponible.</p> : playlists.map(playlist => <label key={playlist.id} className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-3 hover:bg-accent">
              <Checkbox disabled={busy} checked={playlistIds.includes(playlist.id)} onCheckedChange={checked => setPlaylistIds(ids => checked ? [...ids, playlist.id] : ids.filter(id => id !== playlist.id))} />
              <span className="min-w-0 flex-1 break-words text-sm">{playlist.name}</span>
              {action.media.every(m => playlist.items.some(item => item.mediaId === m.id)) && <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground"><Check className="size-3" />Déjà présent</span>}
            </label>)}
          </div> : action?.kind === 'remove' ? <div className="space-y-3">
            <p className="text-sm">{affectedPlaylists.length ? `Retirer ces médias de ${affectedPlaylists.length} playlist(s) ? Les fichiers restent dans la médiathèque.` : 'Ces médias ne figurent dans aucune playlist.'}</p>
            {affectedPlaylists.length > 0 && <ul className="list-inside list-disc space-y-1 text-sm text-muted-foreground">{affectedPlaylists.map(p => <li className="break-words" key={p.id}>{p.name}</li>)}</ul>}
          </div> : <p className="text-sm">Supprimer définitivement {action?.media.length === 1 ? 'ce fichier' : 'ces fichiers'} ? Ils seront également retirés des playlists qui les utilisent.</p>}
          <div className="flex justify-end gap-2">
            <Button variant="outline" disabled={busy} onClick={() => setAction(null)}>Annuler</Button>
            <Button variant={action?.kind === 'delete' ? 'destructive' : 'default'} disabled={busy || (action?.kind === 'add' && !playlistIds.length) || (action?.kind === 'remove' && !affectedPlaylists.length)} onClick={() => void applyAction()}>
              {action?.kind === 'add' ? <ListPlus /> : action?.kind === 'remove' ? <ListX /> : <Trash2 />}{busy ? 'En cours…' : action?.kind === 'add' ? 'Ajouter' : action?.kind === 'remove' ? 'Retirer' : 'Supprimer'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={!!renaming} onOpenChange={() => setRenaming(null)}><DialogContent><DialogHeader><DialogTitle>Renommer le média</DialogTitle></DialogHeader><Input aria-label="Nom du média" value={name} onChange={(e) => setName(e.target.value)} /><Button disabled={!name.trim()} onClick={async () => { if (!renaming) return; try { await renameMedia(renaming.id, name.trim()); refresh(); setRenaming(null); } catch { toast.error("Le renommage a échoué"); } }}>Enregistrer</Button></DialogContent></Dialog>
      <Dialog open={!!preview} onOpenChange={() => setPreview(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader><DialogTitle className="truncate">{preview?.name}</DialogTitle></DialogHeader>
          {preview && (preview.type === 'webpage' ? <WebpagePreview url={preview.url} name={preview.name} /> : <OriginalMediaPreview media={preview} />)}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function OriginalMediaPreview({ media }: { media: Media }) {
  const { data: url, isError } = useQuery(mediaPreviewOptions(media));
  if (isError) return <p role="alert" className="text-sm text-destructive">Aperçu indisponible.</p>;
  if (!url) return <p role="status" className="text-sm text-muted-foreground">Chargement…</p>;
  if (media.type === 'audio') return <audio src={url} controls autoPlay className="w-full" aria-label={`Écouter ${media.name}`} />;
  return media.type === 'image' ? <img src={url} alt={media.name} className="w-full rounded-md" /> : <video src={url} controls autoPlay className="w-full rounded-md" />;
}
