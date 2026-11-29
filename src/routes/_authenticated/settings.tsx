import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut, Save, User, Users, Building2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/app-shell";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { title: "Paramètres — ScreenFlow" },
    { name: "description", content: "Profil, utilisateurs et configuration du compte." },
    { property: "og:title", content: "Paramètres — ScreenFlow" },
    { property: "og:description", content: "Profil, utilisateurs et configuration du compte." },
  ] }),
  component: SettingsPage,
});

function SettingsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [org, setOrg] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setEmail(user.email ?? "");
      const { data } = await supabase.from("profiles").select("full_name, org_name").eq("id", user.id).maybeSingle();
      if (data) {
        setFullName(data.full_name ?? "");
        setOrg(data.org_name ?? "");
      }
    })();
  }, []);

  async function save() {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { error } = await supabase.from("profiles").upsert({ id: user.id, full_name: fullName, org_name: org, email: user.email ?? null });
      if (error) throw error;
      toast.success("Profil enregistré");
    } catch {
      toast.error("L'enregistrement a échoué");
    } finally {
      setSaving(false);
    }
  }

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="mx-auto max-w-7xl min-w-0">
      <PageHeader title="Paramètres" description="Profil, équipe et compte." />
      <Tabs defaultValue="profile" className="min-w-0">
        <div className="overflow-x-auto border-b border-border"><TabsList className="console-content-tabs" aria-label="Sections des paramètres">
          <TabsTrigger value="profile"><User className="mr-2 size-4" />Profil</TabsTrigger>
          <TabsTrigger value="users"><Users className="mr-2 size-4" />Utilisateurs</TabsTrigger>
          <TabsTrigger value="account"><Building2 className="mr-2 size-4" />Compte</TabsTrigger>
        </TabsList></div>
        <TabsContent value="profile" className="py-6">
          <section className="max-w-xl space-y-4"><h2 className="text-lg font-semibold">Profil</h2><p className="text-sm text-muted-foreground">Vos informations personnelles.</p>
            <div className="space-y-2"><Label htmlFor="settings-name">Nom complet</Label><Input id="settings-name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Votre nom" /></div>
            <div className="space-y-2"><Label htmlFor="settings-email">E-mail</Label><Input id="settings-email" type="email" value={email} disabled /></div>
          </section>
          <div className="mt-6 flex justify-end border-t border-border pt-4"><Button onClick={() => void save()} disabled={saving}><Save />{saving ? "Enregistrement…" : "Enregistrer"}</Button></div>
        </TabsContent>
        <TabsContent value="users" className="py-6">
          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-[minmax(0,1fr)_auto]"><div className="min-w-0"><h2 className="text-lg font-semibold">Équipe</h2><p className="mt-1 text-sm text-muted-foreground">Collaborateurs, invitations et propositions de contenus.</p></div><Button asChild><Link to="/team"><Users />Gérer l’équipe</Link></Button></div>
        </TabsContent>
        <TabsContent value="account" className="py-6">
          <div className="grid gap-8 lg:grid-cols-2">
            <section className="min-w-0 space-y-4"><h2 className="text-lg font-semibold">Organisation</h2>
              <div className="space-y-2"><Label htmlFor="settings-org">Nom de l’organisation</Label><Input id="settings-org" value={org} onChange={(e) => setOrg(e.target.value)} placeholder="Nom de votre entreprise" /></div>
            </section>
            <section className="min-w-0 space-y-4 lg:border-l lg:border-border lg:pl-8"><h2 className="text-lg font-semibold">Région</h2>
              <div className="space-y-2"><Label htmlFor="settings-tz">Fuseau horaire</Label><Input id="settings-tz" value={Intl.DateTimeFormat().resolvedOptions().timeZone} disabled readOnly /></div>
            </section>
          </div>
          <div className="mt-6 flex justify-end border-t border-border pt-4"><Button onClick={() => void save()} disabled={saving}><Save />{saving ? "Enregistrement…" : "Enregistrer"}</Button></div>
          <div className="mt-8 grid grid-cols-1 items-center gap-4 border-t border-border pt-8 sm:grid-cols-[minmax(0,1fr)_auto]"><div className="min-w-0"><h3 className="font-medium">Session</h3><p className="mt-1 text-sm text-muted-foreground">Vous restez connecté jusqu’à votre déconnexion.</p></div><Button variant="outline" className="text-destructive" onClick={() => void signOut()}><LogOut /> Se déconnecter</Button></div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
