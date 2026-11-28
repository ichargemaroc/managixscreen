import { Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { StatusBadge } from "@/components/app-shell";
import { useStore, type Screen } from "@/lib/store";
import { formatStorageBytes, parseStorageReport } from "@/lib/device-storage";
import { reportedWebpageFailure } from "@/lib/webpage-diagnostics";

const playback: Record<string, string> = { idle: "Inactive", playing: "En lecture", paused: "En pause", buffering: "Chargement", error: "Erreur" };
const date = (iso: string | null) => (iso ? new Date(iso).toLocaleString("fr-FR") : "Jamais");

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)] gap-3 py-3"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="min-w-0 break-words text-sm">{children}</dd></div>;
}

export function PlayerInfoSheet({ screen }: { screen: Screen }) {
  const { playlists, media } = useStore();
  const info = (screen.deviceInfo ?? {}) as { manufacturer?: string; model?: string; android_version?: string };
  const pb = (screen.playbackStatus ?? {}) as { state?: string; standby?: boolean; playlist_id?: string | null; media_id?: string | null };
  const storage = parseStorageReport(screen.deviceInfo);
  const failure = reportedWebpageFailure(screen.playbackStatus);
  const current = media.find((m) => m.id === pb.media_id);
  const playing = playlists.find((p) => p.id === (pb.playlist_id ?? screen.playlistId));
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="link" size="sm" className="h-auto px-0"><Info className="size-4" />Informations du lecteur</Button>
      </SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader><SheetTitle>Informations du lecteur</SheetTitle><SheetDescription>{screen.name}</SheetDescription></SheetHeader>
        <h3 className="mt-6 text-sm font-semibold">Connexion</h3>
        <dl className="divide-y divide-border border-y border-border">
          <Row label="État"><span className="inline-flex items-center gap-2"><StatusBadge status={screen.status} />{screen.status === "online" && pb.standby && <span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground">En veille</span>}</span></Row>
          <Row label="Dernier signal">{date(screen.lastSeen)}</Row>
          <Row label="Dernière synchronisation">{date(screen.lastSyncAt)}</Row>
        </dl>
        <h3 className="mt-6 text-sm font-semibold">Lecture</h3>
        <dl className="divide-y divide-border border-y border-border">
          <Row label="État de lecture">{pb.state ? playback[pb.state] ?? "Non communiqué" : "Non communiqué"}</Row>
          <Row label="Playlist en cours">{playing?.name ?? "Aucune"}</Row>
          <Row label="Média en cours">{current?.name ?? "Non communiqué"}</Row>
          {failure && <Row label="Page web"><span className="text-destructive">{failure}</span></Row>}
        </dl>
        <h3 className="mt-6 text-sm font-semibold">Appareil</h3>
        <dl className="divide-y divide-border border-y border-border">
          <Row label="Version du lecteur">{screen.playerVersion || "Non communiquée"}</Row>
          <Row label="Fabricant">{info.manufacturer || "Non communiqué"}</Row>
          <Row label="Modèle">{info.model || "Non communiqué"}</Row>
          <Row label="Android">{info.android_version || "Non communiqué"}</Row>
          <Row label="Stockage total">{storage ? formatStorageBytes(storage.storage_total_bytes) : "Non communiqué"}</Row>
          <Row label="Stockage disponible">{storage ? formatStorageBytes(storage.storage_available_bytes) : "Non communiqué"}</Row>
          <Row label="Orientation">{(screen.displayRotation ?? 0) % 180 === 0 ? "Paysage" : "Portrait"} · {screen.displayRotation ?? 0}°</Row>
          <Row label="Identifiant">{screen.deviceId ? <span className="break-all font-mono text-xs">{screen.deviceId}</span> : "Non jumelé"}</Row>
        </dl>
      </SheetContent>
    </Sheet>
  );
}
