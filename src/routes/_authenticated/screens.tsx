import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type MouseEvent } from "react";
import { useQueryClient } from '@tanstack/react-query';
import { Monitor, Plus, ScanLine, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, EmptyState, StatusBadge } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useStore, useBillingStore, isValidPairingCode, addScreen, deleteScreen, type Screen } from "@/lib/store";
import { availablePlaces } from '@/lib/billing';
import { PairingScanner } from "@/components/pairing-scanner";
import { TvGroupSelect } from '@/components/tv-group-select';

export const Route = createFileRoute("/_authenticated/screens")({
  head: () => ({ meta: [
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { title: "Écrans — ScreenFlow" },
    { name: "description", content: "Ajoutez, organisez et gérez vos TV Android." },
    { property: "og:title", content: "Écrans — ScreenFlow" },
    { property: "og:description", content: "Ajoutez, organisez et gérez vos TV Android." },
  ] }),
  component: Screens,
  validateSearch: (search: Record<string, unknown>): { new?: "1"; group?: string } => ({
    ...(search["new"] === "1" ? { new: "1" as const } : {}),
    ...(typeof search["group"] === "string" && search["group"].length > 0 ? { group: search["group"] } : {}),
  }),
});

const NONE = "__none";

export function Screens() {
  const { screens, groups, playlists, refresh } = useStore();
  const queryClient = useQueryClient();
  const { data: billing } = useBillingStore();
  const navigate = useNavigate();
  const search = Route.useSearch();
  const addParam = search["new"];
  const filter = search["group"] ?? "all";
  const setFilter = (id: string) => navigate({
    to: "/screens",
    search: (prev) => {
      const next = { ...prev };
      if (id === "all") delete next["group"];
      else next["group"] = id;
      return next;
    },
  });
  const [adding, setAdding] = useState(addParam === "1");
  const [confirmDelete, setConfirmDelete] = useState<Screen | null>(null);
  const [deleting, setDeleting] = useState(false);
  const closeAdd = (open: boolean) => {
    setAdding(open);
    if (!open && addParam === "1") navigate({ to: "/screens", search: (prev) => { const next = { ...prev }; delete next["new"]; return next; }, replace: true });
  };
  useEffect(() => {
    if (addParam === "1") setAdding(true);
  }, [addParam]);
  const list = filter === "all" ? screens : screens.filter((s) => (s.groupId ?? NONE) === filter);

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Écrans" description="Vos téléviseurs et ce qu’ils diffusent en ce moment."
        action={<Button onClick={() => setAdding(true)}><Plus /> Ajouter une TV</Button>} />
      {billing?.subscription.enforce_capacity && <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b pb-4 text-sm"><p>{billing.used} / {billing.subscription.capacity} écrans utilisés · {availablePlaces(billing.subscription.capacity, billing.used)} places disponibles</p><Button variant="outline" asChild><Link to="/subscription">Gérer l’abonnement</Link></Button></div>}
      {screens.length === 0 ? (
        <EmptyState icon={Monitor} title="Aucune TV jumelée" text="Le lecteur Android TV n’est pas encore disponible. Aucun appareil n’est connecté."
          action={<Button onClick={() => setAdding(true)}><Plus /> Ajouter une TV</Button>} />
      ) : (
        <>
          <div className="mb-4 w-56">
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les groupes</SelectItem>
                <SelectItem value={NONE}>Sans groupe</SelectItem>
                {groups.map((g) => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {list.map((s) => {
              const g = groups.find((x) => x.id === s.groupId);
              const playlist = playlists.find((p) => p.id === s.playlistId)?.name;
              const where = [g?.name, s.location || g?.location].filter(Boolean).join(" · ");
              const state = s.revoked ? "Accès retiré" : s.enabled === false ? "Désactivée" : !s.deviceId ? "En attente de connexion" : s.status === "online" ? "Diffuse en ce moment" : s.status === "pending" ? "Connexion en cours" : "Éteinte ou sans internet";
              const openDetail = (event: MouseEvent<HTMLElement>) => {
                if ((event.target as HTMLElement).closest("a, button")) return;
                navigate({ to: "/screens/$screenId", params: { screenId: s.id } });
              };
              return (
                <Card key={s.id} onClick={openDetail} className="group cursor-pointer gap-0 overflow-hidden p-4 transition-shadow hover:shadow-md">
                  <div className="mx-auto w-full">
                    <div className="tv-bezel rounded-lg p-1.5">
                      <div className="tv-panel relative flex aspect-video items-center justify-center overflow-hidden rounded-sm px-3 text-center">
                        {s.status === "online" && s.enabled !== false && !s.revoked && <span className="absolute left-2 top-2 inline-flex items-center gap-1.5 rounded-full bg-background/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"><span className="tv-live-glow size-1.5 rounded-full bg-success" />En direct</span>}
                        <span className={`line-clamp-2 text-sm font-medium ${s.status === "online" ? "" : "opacity-50"}`}>{playlist ?? "Aucun contenu choisi"}</span>
                      </div>
                    </div>
                    <div className="tv-bezel mx-auto h-2 w-10" />
                    <div className="tv-bezel mx-auto h-1 w-20 rounded-full" />
                  </div>
                  <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                    <div className="min-w-0">
                      <Link to="/screens/$screenId" params={{ screenId: s.id }} className="block truncate font-medium hover:underline">{s.name}</Link>
                      <p className="truncate text-xs text-muted-foreground">{where || "Aucun lieu"}</p>
                    </div>
                    <StatusBadge status={s.status} />
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">{state}{s.lastSeen && s.status !== "online" ? ` · vue le ${new Date(s.lastSeen).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}` : ""}</p>
                  <div className="mt-3 flex justify-end border-t pt-2">
                    <Button variant="ghost" size="sm" className="text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => setConfirmDelete(s)}><Trash2 /> Supprimer</Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}
      <AddDialog open={adding} onOpenChange={closeAdd} onAdd={async (name, code, groupId, location) => {
        await addScreen(name, code, groupId, location);
        refresh();
        void queryClient.invalidateQueries({ queryKey: ['billing-account'] });
        toast.success("TV jumelée — en attente de sa première connexion");
      }} />
      <Dialog open={confirmDelete !== null} onOpenChange={(open) => { if (!open && !deleting) setConfirmDelete(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Supprimer cette TV ?</DialogTitle>
            <DialogDescription>{confirmDelete?.name} perdra immédiatement son accès et une place sera libérée dans le forfait.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" disabled={deleting} onClick={() => setConfirmDelete(null)}>Annuler</Button>
            <Button variant="destructive" disabled={deleting} onClick={async () => {
              if (!confirmDelete) return;
              setDeleting(true);
              try {
                await deleteScreen(confirmDelete.id);
                refresh();
                void queryClient.invalidateQueries({ queryKey: ['billing-account'] });
                toast.success("TV supprimée");
                setConfirmDelete(null);
              } catch (err) {
                toast.error(err instanceof Error ? err.message : "La suppression a échoué");
              } finally {
                setDeleting(false);
              }
            }}>{deleting ? "Suppression…" : "Supprimer"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AddDialog({ open, onOpenChange, onAdd }: { open: boolean; onOpenChange: (o: boolean) => void; onAdd: (n: string, c: string, g: string | null, location: string) => Promise<void> }) {
  const [code, setCode] = useState(""); const [name, setName] = useState(""); const [group, setGroup] = useState<string | null>(null);
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [location, setLocation] = useState("");
  const [error, setError] = useState("");
  const [scanning, setScanning] = useState(false);
  const ok = isValidPairingCode(code) && name.trim().length > 0 && !creatingGroup;
  return (
    <Dialog open={open} onOpenChange={(value) => { setScanning(false); if (!value) setCreatingGroup(false); onOpenChange(value); }}>
      <DialogContent className="max-h-[90svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Ajouter une TV</DialogTitle>
          <DialogDescription>Saisissez le code du lecteur TV. Il est valable 10 minutes et utilisable une seule fois.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {scanning ? <PairingScanner onCode={(value) => { setCode(value); setScanning(false); setError(""); toast.success("QR code reconnu"); }} onClose={() => setScanning(false)} /> : <Button type="button" variant="secondary" className="w-full" onClick={() => setScanning(true)}><ScanLine /> Scanner le QR code de la TV</Button>}
          <div className="flex justify-center">
            <InputOTP maxLength={6} value={code} onChange={(v) => setCode(v.replace(/\D/g, ""))}>
              <InputOTPGroup>{[0, 1, 2, 3, 4, 5].map((i) => <InputOTPSlot key={i} index={i} />)}</InputOTPGroup>
            </InputOTP>
          </div>
          <div className="space-y-2"><Label>Nom de la TV</Label><Input maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. Accueil — Hall principal" /></div>
          <div className="space-y-2"><Label>Lieu (facultatif)</Label><Input maxLength={240} value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Ex. Casablanca — Accueil" /></div>
          <div className="space-y-2"><Label>Groupe</Label><TvGroupSelect value={group} onChange={setGroup} onCreatingChange={setCreatingGroup} /></div>
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <DialogFooter>
          <Button disabled={!ok || busy} onClick={async () => { setBusy(true); setError(""); try { await onAdd(name.trim(), code, group, location.trim()); setCode(""); setName(""); setLocation(""); setGroup(null); onOpenChange(false); } catch (err) { const message = err instanceof Error ? err.message : "La TV n’a pas pu être jumelée"; setError(message); toast.error(message); } finally { setBusy(false); } }}>{busy ? "Vérification…" : "Jumeler"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
