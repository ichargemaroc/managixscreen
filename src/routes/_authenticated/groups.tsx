import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { FolderTree, Plus, Trash2, MapPin, Pencil } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { useStore, addGroup, deleteGroup, updateGroup, setGroupMember, type Group } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/groups")({
  validateSearch: (search: Record<string, unknown>): { g?: string; new?: "1"; edit?: "1" } => {
    const out: { g?: string; new?: "1"; edit?: "1" } = {};
    if (typeof search["g"] === "string") out.g = search["g"];
    if (search["new"] === "1") out.new = "1";
    if (search["edit"] === "1") out.edit = "1";
    return out;
  },
  head: () => ({ meta: [
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { title: "Groupes — ScreenFlow" },
    { name: "description", content: "Organisez vos écrans par groupes et par lieux." },
    { property: "og:title", content: "Groupes — ScreenFlow" },
    { property: "og:description", content: "Organisez vos écrans par groupes et par lieux." },
  ] }),
  component: GroupsPage,
});

function GroupsPage() {
  const { groups, screens, refresh } = useStore();
  const navigate = useNavigate();
  const { g: highlight, new: addParam, edit: editParam } = Route.useSearch();
  const [editing, setEditing] = useState<Group | null>(null);
  const [open, setOpen] = useState(addParam === "1");
  const [name, setName] = useState("");
  const [loc, setLoc] = useState("");

  // The popup is the only way to manage a group, so the URL parameters that opened
  // it are cleared as soon as it closes: a reload must not resurrect a stale form.
  const closeDialog = (value: boolean) => {
    setOpen(value);
    if (!value) {
      setEditing(null); setName(""); setLoc("");
      if (addParam === "1" || editParam === "1") navigate({ to: "/groups", search: {}, replace: true });
    }
  };

  const openEdit = (group: Group) => {
    setEditing(group); setName(group.name); setLoc(group.location); setOpen(true);
  };

  useEffect(() => {
    if (addParam === "1") setOpen(true);
  }, [addParam]);

  // Deep link /groups?g=<id>&edit=1 (used by the sidebar and old group URLs) opens
  // the management popup for that group once the store has loaded it.
  useEffect(() => {
    if (editParam !== "1" || !highlight) return;
    const target = groups.find((g) => g.id === highlight);
    if (!target) return;
    setEditing(target); setName(target.name); setLoc(target.location); setOpen(true);
  }, [editParam, highlight, groups.length]);

  useEffect(() => {
    if (!highlight) return;
    document.getElementById(`group-${highlight}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [highlight, groups.length]);

  const save = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    try {
      if (editing) await updateGroup(editing.id, trimmed, loc.trim());
      else await addGroup(trimmed, loc.trim());
      refresh();
      toast.success(editing ? "Groupe enregistré" : "Groupe créé");
      closeDialog(false);
    } catch {
      toast.error("Enregistrement impossible");
    }
  };

  const memberIds = editing ? groups.find((g) => g.id === editing.id)?.screenIds ?? [] : [];

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Groupes" description="Regroupez vos écrans par zone, magasin ou usage." action={<Button onClick={() => setOpen(true)}><Plus /> Nouveau groupe</Button>} />
      {groups.length === 0 ? (
        <EmptyState icon={FolderTree} title="Aucun groupe" text="Créez des groupes pour diffuser une playlist sur plusieurs écrans à la fois." action={<Button onClick={() => setOpen(true)}><Plus /> Créer un groupe</Button>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {groups.map((g) => (
            <Card key={g.id} id={`group-${g.id}`} className={highlight === g.id ? "ring-2 ring-accent" : ""}><CardContent className="flex items-start justify-between p-5">
              <div>
                <p className="font-semibold">{g.name}</p>
                {g.location && <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-3" />{g.location}</p>}
                <p className="mt-3 text-sm">{g.screenIds.length} écran(s)</p>
              </div>
              <div className="flex">
                <Button variant="ghost" size="icon" aria-label="Gérer le groupe" onClick={() => openEdit(g)}><Pencil /></Button>
                <Button variant="ghost" size="icon" aria-label="Supprimer" onClick={async () => { await deleteGroup(g.id); refresh(); }}><Trash2 /></Button>
              </div>
            </CardContent></Card>
          ))}
        </div>
      )}
      <Dialog open={open} onOpenChange={closeDialog}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? "Gérer le groupe" : "Nouveau groupe"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2"><Label htmlFor="g-name">Nom</Label><Input id="g-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. Vitrines" /></div>
            <div className="space-y-2"><Label htmlFor="g-loc">Lieu</Label><Input id="g-loc" value={loc} onChange={(e) => setLoc(e.target.value)} placeholder="Ex. Paris — Rivoli" /></div>
            {editing && (
              <div className="space-y-2">
                <Label>Écrans</Label>
                <div className="max-h-56 space-y-1.5 overflow-y-auto rounded-md border p-3">
                  {screens.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Aucun écran pour le moment.</p>
                  ) : screens.map((screen) => (
                    <label key={screen.id} className="flex items-center gap-2 text-sm">
                      <Checkbox checked={memberIds.includes(screen.id)} onCheckedChange={async (checked) => { try { await setGroupMember(editing.id, screen.id, checked === true); refresh(); } catch { toast.error("La modification a échoué"); } }} />
                      {screen.name}
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
          <DialogFooter><Button disabled={!name.trim()} onClick={save}>{editing ? "Enregistrer" : "Créer"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
