import { useState } from "react";
import { Moon, Power, CalendarClock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { setScreenPower, type Screen } from "@/lib/store";
import { DEFAULT_POWER_SCHEDULE, isStandby, type PowerSchedule } from "@/lib/screen-power";

const DAY_LABELS = [[1, "Lun"], [2, "Mar"], [3, "Mer"], [4, "Jeu"], [5, "Ven"], [6, "Sam"], [0, "Dim"]] as const;
const browserZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch { return "UTC"; } };

/** Expected TV state from the saved settings (the TV applies the same rule locally). */
export function screenStandby(screen: Screen) { return isStandby({ override: screen.powerOverride ?? null, schedule: screen.powerSchedule ?? null }, Date.now()); }

export function ScreenPowerButtons({ screen, onChange }: { screen: Screen; onChange: () => void }) {
  const [busy, setBusy] = useState(false);
  const standby = screenStandby(screen);
  const run = async (override: "standby" | "awake" | null, message: string) => {
    setBusy(true);
    try { await setScreenPower(screen.id, { override }); onChange(); toast.success(message); }
    catch (error) { toast.error(error instanceof Error ? error.message : "La commande a échoué"); }
    finally { setBusy(false); }
  };
  const scheduled = Boolean(screen.powerSchedule?.enabled);
  return <div className="flex flex-wrap items-center justify-end gap-2">
    <span className="text-xs text-muted-foreground">{standby ? "En veille" : "Allumé"}{screen.powerOverride ? " · manuel" : scheduled ? " · horaires" : ""}</span>
    {standby
      ? <Button size="sm" disabled={busy} onClick={() => void run(scheduled ? "awake" : null, "Écran rallumé")}><Power className="size-4" />Rallumer</Button>
      : <Button size="sm" variant="outline" disabled={busy} onClick={() => void run("standby", "Écran mis en veille")}><Moon className="size-4" />Mettre en veille</Button>}
    {screen.powerOverride && scheduled && <Button size="sm" variant="ghost" disabled={busy} onClick={() => void run(null, "Retour aux horaires automatiques")}><CalendarClock className="size-4" />Suivre les horaires</Button>}
  </div>;
}

export function ScreenPowerSchedule({ screen, onChange }: { screen: Screen; onChange: () => void }) {
  const initial: PowerSchedule = screen.powerSchedule ?? { ...DEFAULT_POWER_SCHEDULE, timezone: browserZone() };
  const [draft, setDraft] = useState<PowerSchedule>(initial);
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial) || !screen.powerSchedule;
  const save = async () => {
    setBusy(true);
    // A manual override is cleared so the newly saved hours take effect right away.
    try { await setScreenPower(screen.id, { schedule: draft, override: null }); onChange(); toast.success("Horaires enregistrés"); }
    catch (error) { toast.error(error instanceof Error ? error.message : "L’enregistrement a échoué"); }
    finally { setBusy(false); }
  };
  return <section className="space-y-4 rounded-lg border border-border p-4" aria-labelledby="power-schedule-title">
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
      <div className="min-w-0"><h3 id="power-schedule-title" className="font-semibold">Horaires de fonctionnement</h3><p className="mt-1 text-sm text-muted-foreground">En dehors de ces horaires, la TV affiche un écran noir sans son. Elle reste joignable pour être rallumée.</p></div>
      <Switch aria-label="Activer les horaires de fonctionnement" checked={draft.enabled} onCheckedChange={(enabled) => setDraft({ ...draft, enabled })} />
    </div>
    <fieldset disabled={!draft.enabled} className="space-y-4 disabled:opacity-60">
      <div className="grid grid-cols-2 gap-3 sm:max-w-sm">
        <div className="space-y-1.5"><Label htmlFor="power-start">Allumage</Label><Input id="power-start" type="time" value={draft.start} onChange={(e) => e.target.value && setDraft({ ...draft, start: e.target.value.slice(0, 5) })} /></div>
        <div className="space-y-1.5"><Label htmlFor="power-end">Mise en veille</Label><Input id="power-end" type="time" value={draft.end} onChange={(e) => e.target.value && setDraft({ ...draft, end: e.target.value.slice(0, 5) })} /></div>
      </div>
      <div className="space-y-1.5"><p className="text-sm font-medium">Jours d’ouverture</p><div className="flex flex-wrap gap-2">{DAY_LABELS.map(([day, label]) => {
        const on = draft.days.includes(day);
        return <Button key={day} type="button" size="sm" variant={on ? "default" : "outline"} aria-pressed={on} onClick={() => setDraft({ ...draft, days: on ? draft.days.filter((d) => d !== day) : [...draft.days, day].sort() })}>{label}</Button>;
      })}</div></div>
      <p className="text-xs text-muted-foreground">Fuseau horaire : {draft.timezone}{draft.end < draft.start ? " · la plage continue après minuit" : ""}</p>
    </fieldset>
    <div className="flex justify-end"><Button type="button" disabled={busy || !dirty} onClick={() => void save()}>Enregistrer les horaires</Button></div>
  </section>;
}
