import { createFileRoute } from '@tanstack/react-router';
import { useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ArrowLeft, ArrowRight, Users, Monitor, CreditCard, AlertCircle, Plus, Pencil, Shield, Save, Search, TrendingUp, Clock, Gift, Trash2, Settings2, Inbox, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { billingAdminOptions, billingClientOptions, savePlan, deletePlan, saveBillingConfig, setClientAccess, saveTrialConfig, grantClientAccess, planRequestsOptions, setPlanRequestState } from '@/lib/store';
import { BILLING_LABELS, PLAN_REQUEST_LABELS, billingDate, billingMoney, minorUnit, type BillingPlan, type PlanRequestsAdmin } from '@/lib/billing';
import { PageHeader } from '@/components/app-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { InvoiceHistory, InvoiceRequestDialog } from '@/components/invoices';

export const Route = createFileRoute('/_authenticated/billing-admin')({
  head: () => ({ meta: [{ title: 'Administration des abonnements — ScreenFlow' }, { name: 'description', content: 'Administration réservée des clients, forfaits et droits Screenflow.' }, { property: 'og:title', content: 'Administration des abonnements — ScreenFlow' }, { property: 'og:description', content: 'Gestion sécurisée des forfaits et de la capacité des comptes clients.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(billingAdminOptions(0)),
  errorComponent: () => <div role="alert" className="p-8"><Shield className="mb-4" /><h1 className="text-xl">Administration indisponible</h1><p className="mt-3 text-muted-foreground">Cet espace est réservé aux administrateurs de Screenflow. Si vous êtes autorisé, réessayez le chargement.</p><Button className="mt-5" onClick={() => window.location.reload()}>Réessayer</Button></div>,
  component: BillingAdmin,
});

function BillingAdmin() {
  const [page, setPage] = useState(0);
  const { data } = useSuspenseQuery(billingAdminOptions(page));
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [client, setClient] = useState<string | null>(null);
  const [editing, setEditing] = useState<BillingPlan | 'new' | null>(null);
  const [busy, setBusy] = useState(false);
  const [currency, setCurrency] = useState(data.settings.currency ?? '');
  const [discount, setDiscount] = useState(data.settings.annual_discount_percent?.toString() ?? '');
  const [grace, setGrace] = useState(data.settings.grace_days?.toString() ?? '');
  const refresh = async () => { await Promise.all([queryClient.invalidateQueries({ queryKey: ['billing-admin'] }), queryClient.invalidateQueries({ queryKey: ['billing-account'] }), queryClient.invalidateQueries({ queryKey: ['billing-client'] }), queryClient.invalidateQueries({ queryKey: ['public-pricing'] })]); };
  const stats = [{ name: 'Revenu mensuel récurrent', value: billingMoney(data.mrr, data.settings.currency), icon: TrendingUp }, { name: 'Clients', value: data.total, icon: Users }, { name: 'Essais en cours', value: data.trials, icon: Clock }, { name: 'Écrans autorisés', value: data.screens, icon: Monitor }, { name: 'Abonnements payants actifs', value: data.active, icon: CreditCard }, { name: 'Paiements en retard', value: data.past_due, icon: AlertCircle }, { name: 'Comptes suspendus', value: data.suspended, icon: Shield }];
  return <div className="mx-auto max-w-7xl min-w-0">
    <PageHeader title="Administration" description="Clients, capacités et catalogue Screenflow." />
    <div className="mb-8 grid grid-cols-2 gap-6 border-b pb-8 lg:grid-cols-4">{stats.map((stat) => <div key={stat.name}><stat.icon className="mb-3 size-5 text-primary" /><p className="text-sm text-muted-foreground">{stat.name}</p><p className="mt-2 text-3xl tabular-nums">{stat.value}</p></div>)}</div>
    <Tabs defaultValue="clients" className="min-w-0">
      <div className="overflow-x-auto border-b border-border"><TabsList className="console-content-tabs" aria-label="Sections de l’administration">
        <TabsTrigger value="clients"><Users className="mr-2 size-4" />Clients</TabsTrigger>
        <TabsTrigger value="plans"><CreditCard className="mr-2 size-4" />Forfaits et tarifs</TabsTrigger>
        <TabsTrigger value="settings"><Settings2 className="mr-2 size-4" />Paramètres de facturation</TabsTrigger>
        <TabsTrigger value="trial"><Clock className="mr-2 size-4" />Essai gratuit</TabsTrigger>
        <TabsTrigger value="requests"><Inbox className="mr-2 size-4" />Demandes de forfait</TabsTrigger>
        <TabsTrigger value="invoices"><FileText className="mr-2 size-4" />Factures</TabsTrigger>
      </TabsList></div>
      <TabsContent value="clients" className="py-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4"><h2 className="text-lg font-semibold">Clients</h2><div className="flex items-center gap-2"><Search className="size-4 text-muted-foreground" /><Input aria-label="Rechercher dans cette page" placeholder="Rechercher dans cette page" value={search} onChange={(e) => setSearch(e.target.value)} /></div></div>
        <div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Client</TableHead><TableHead>Forfait</TableHead><TableHead>Écrans</TableHead><TableHead>Statut</TableHead><TableHead>Renouvellement</TableHead><TableHead /></TableRow></TableHeader><TableBody>{data.clients.filter((c) => `${c.email ?? ''} ${c.full_name ?? ''} ${c.org_name ?? ''}`.toLowerCase().includes(search.toLowerCase())).map((c) => <TableRow key={c.user_id}><TableCell><p className="font-medium">{c.full_name || c.org_name || 'Client'}</p><p className="text-xs text-muted-foreground">{c.email ?? 'Adresse non renseignée'}</p></TableCell><TableCell>{c.legacy_access ? 'Accès historique' : data.plans.find((p) => p.id === c.plan_id)?.name ?? 'Non attribué'}</TableCell><TableCell className="tabular-nums">{c.used} / {c.enforce_capacity ? c.capacity + c.complimentary_screens : '—'}</TableCell><TableCell>{c.legacy_access && c.status !== 'suspended' ? 'Non facturé' : c.status === 'trial' && c.trial_ends_at ? (new Date(c.trial_ends_at) > new Date() ? `Essai jusqu’au ${billingDate(c.trial_ends_at)}` : 'Essai terminé') : BILLING_LABELS[c.status]}</TableCell><TableCell>{billingDate(c.current_period_end)}</TableCell><TableCell><Button variant="outline" size="sm" onClick={() => setClient(c.user_id)}>Gérer</Button></TableCell></TableRow>)}</TableBody></Table></div>
        <div className="mt-4 flex items-center justify-end gap-3"><Button variant="outline" size="icon" aria-label="Clients précédents" disabled={page === 0} onClick={() => setPage(page - 1)}><ArrowLeft /></Button><span className="text-sm">Page {page + 1} · {data.total} clients</span><Button variant="outline" size="icon" aria-label="Clients suivants" disabled={(page + 1) * 25 >= data.total} onClick={() => setPage(page + 1)}><ArrowRight /></Button></div>
      </TabsContent>
      <TabsContent value="plans" className="py-6">
        <div className="mb-5 flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">Forfaits et tarifs</h2><Button variant="outline" onClick={() => setEditing('new')}><Plus /> Ajouter un palier</Button></div>
        <div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Forfait</TableHead><TableHead>Capacité</TableHead><TableHead>Mensuel</TableHead><TableHead>Publication</TableHead><TableHead /></TableRow></TableHeader><TableBody>{data.plans.map((plan) => <TableRow key={plan.id}><TableCell className="font-medium">{plan.name}</TableCell><TableCell>{plan.capacity} écrans</TableCell><TableCell>{billingMoney(plan.monthly_amount, data.settings.currency)}</TableCell><TableCell>{plan.published ? 'Visible' : 'Masqué'}</TableCell><TableCell><Button variant="ghost" size="icon" aria-label={`Modifier ${plan.name}`} onClick={() => setEditing(plan)}><Pencil /></Button><Button variant="ghost" size="icon" aria-label={`Supprimer ${plan.name}`} onClick={async () => { if (!confirm(`Supprimer le forfait « ${plan.name} » ?`)) return; try { await deletePlan(plan.id); await refresh(); toast.success('Forfait supprimé'); } catch (error) { toast.error(error instanceof Error ? error.message : 'Suppression refusée'); } }}><Trash2 /></Button></TableCell></TableRow>)}</TableBody></Table></div>
      </TabsContent>
      <TabsContent value="settings" className="py-6">
        <h2 className="mb-5 text-lg font-semibold">Paramètres de facturation</h2>
        <form className="grid gap-5 sm:grid-cols-3" onSubmit={async (e) => { e.preventDefault(); setBusy(true); try { await saveBillingConfig({ currency, discount: Number(discount), grace: Number(grace) }); await refresh(); toast.success('Paramètres enregistrés'); } catch (error) { toast.error(error instanceof Error ? error.message : 'Enregistrement refusé'); } finally { setBusy(false); } }}><div className="space-y-2"><Label htmlFor="billing-currency">Devise (code ISO)</Label><Input id="billing-currency" required minLength={3} maxLength={3} pattern="[A-Z]{3}" placeholder="MAD" value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase())} /></div><div className="space-y-2"><Label htmlFor="billing-discount">Remise annuelle (%)</Label><Input id="billing-discount" required type="number" min={0} max={100} step="0.1" value={discount} onChange={(e) => setDiscount(e.target.value)} /></div><div className="space-y-2"><Label htmlFor="billing-grace">Période de grâce (jours)</Label><Input id="billing-grace" required type="number" min={0} max={90} value={grace} onChange={(e) => setGrace(e.target.value)} /></div><div className="sm:col-span-3"><Button disabled={busy}><Save /> Enregistrer les paramètres</Button></div></form>
        <p className="mt-6 border-t border-border pt-4 text-sm text-muted-foreground">Paiement non configuré. La suspension bloque les nouvelles activations, sans supprimer les données ni couper la diffusion existante.</p>
      </TabsContent>
      <TabsContent value="trial" className="py-6"><TrialSettings settings={data.settings} onSave={refresh} /></TabsContent>
      <TabsContent value="requests" className="py-6"><PlanRequests currency={data.settings.currency} /></TabsContent>
      <TabsContent value="invoices" className="py-6"><InvoiceHistory admin /></TabsContent>
    </Tabs>
    <Dialog open={editing !== null} onOpenChange={(open) => { if (!open) setEditing(null); }}><DialogContent><DialogHeader><DialogTitle>{editing === 'new' ? 'Ajouter un palier' : 'Modifier le forfait'}</DialogTitle><DialogDescription>Les changements du catalogue ne modifient pas les droits déjà attribués.</DialogDescription></DialogHeader>{editing && <PlanEditor key={editing === 'new' ? 'new' : editing.id} plan={editing === 'new' ? null : editing} currency={data.settings.currency} onSave={async () => { await refresh(); setEditing(null); }} />}</DialogContent></Dialog>
    <Dialog open={client !== null} onOpenChange={(open) => { if (!open) setClient(null); }}><DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl"><DialogHeader><DialogTitle>Compte client</DialogTitle><DialogDescription>Écrans, accès et facturation du compte sélectionné.</DialogDescription></DialogHeader>{client && <ClientDetails key={client} userId={client} plans={data.plans} suspended={data.clients.find((c) => c.user_id === client)?.status === 'suspended'} onChange={refresh} />}</DialogContent></Dialog>
  </div>;
}

function PlanEditor({ plan, currency, onSave }: { plan: BillingPlan | null; currency: string | null; onSave: () => Promise<void> }) {
  const [name, setName] = useState(plan?.name ?? 'Enterprise');
  const [capacity, setCapacity] = useState(plan?.capacity ?? 30);
  const [amount, setAmount] = useState(plan?.monthly_amount !== null && plan?.monthly_amount !== undefined && currency ? String(plan.monthly_amount / minorUnit(currency)) : '');
  const [published, setPublished] = useState(plan?.published ?? true);
  const [busy, setBusy] = useState(false);
  return <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); setBusy(true); try { if (amount && !currency) throw new Error('Enregistrez la devise avant de définir un prix.'); await savePlan({ id: plan?.id ?? null, name, capacity, amount: amount && currency ? Math.round(Number(amount) * minorUnit(currency)) : null, published }); await onSave(); toast.success('Forfait enregistré'); } catch (error) { toast.error(error instanceof Error ? error.message : 'Enregistrement refusé'); } finally { setBusy(false); } }}><div className="space-y-2"><Label htmlFor="plan-name">Nom</Label><Input id="plan-name" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></div><div className="space-y-2"><Label htmlFor="plan-capacity">Nombre d’écrans</Label><Input id="plan-capacity" required type="number" min={2} max={100000} step={1} value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} /></div><div className="space-y-2"><Label htmlFor="plan-amount">Prix mensuel{currency ? ` (${currency})` : ''}</Label><Input id="plan-amount" disabled={!currency} type="number" min={0} step={currency ? 1 / minorUnit(currency) : 0.01} value={amount} onChange={(e) => setAmount(e.target.value)} /></div><div className="flex items-center justify-between"><Label htmlFor="plan-published">Visible dans les offres</Label><Switch id="plan-published" checked={published} onCheckedChange={setPublished} /></div><Button disabled={busy}><Save /> Enregistrer le forfait</Button></form>;
}

function ClientDetails({ userId, plans, suspended, onChange }: { userId: string; plans: BillingPlan[]; suspended: boolean; onChange: () => Promise<void> }) {
  const { data, error, isPending } = useQuery(billingClientOptions(userId));
  const [planId, setPlanId] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<'trial_plan' | 'suspend' | 'reactivate' | null>(null);
  if (isPending) return <p role="status">Chargement du client…</p>;
  if (error || !data) return <p role="alert">Les informations n’ont pas pu être chargées.</p>;
  return <div className="space-y-6"><section><h3 className="mb-3 font-medium">Écrans ({data.screens.length})</h3><ul className="divide-y">{data.screens.map((screen) => <li key={screen.id} className="flex justify-between gap-3 py-2 text-sm"><span>{screen.name}</span><span className="text-muted-foreground">{screen.active ? 'Autorisé' : 'Désactivé'}</span></li>)}</ul>{!data.screens.length && <p className="text-sm text-muted-foreground">Aucun écran enregistré.</p>}</section><section><h3 className="mb-3 font-medium">Paiements</h3>{data.payments.length ? <ul className="divide-y">{data.payments.map((p) => <li key={p.id} className="py-2 text-sm">{billingDate(p.created_at)} · {billingMoney(p.amount, p.currency)} · {p.status}</li>)}</ul> : <p className="text-sm text-muted-foreground">Aucun paiement enregistré.</p>}</section><section className="space-y-3 border-t pt-4"><h3 className="font-medium">Accès d’essai, sans paiement</h3><Select value={planId} onValueChange={setPlanId}><SelectTrigger aria-label="Forfait d’essai"><SelectValue placeholder="Choisir un forfait" /></SelectTrigger><SelectContent>{plans.map((p) => <SelectItem key={p.id} value={p.id}>{p.name} · {p.capacity} écrans</SelectItem>)}</SelectContent></Select><div className="flex flex-wrap gap-2"><Button variant="outline" disabled={!planId || busy} onClick={() => setConfirm('trial_plan')}>Accorder cet accès</Button><Button variant="outline" disabled={busy} onClick={() => setConfirm(suspended ? 'reactivate' : 'suspend')}>{suspended ? 'Réactiver le compte' : 'Suspendre les activations'}</Button></div>{confirm && <div className="space-y-3 border-t pt-4"><p className="text-sm">{confirm === 'trial_plan' ? 'Attribuer cette capacité sans enregistrer de paiement ?' : confirm === 'suspend' ? 'Bloquer les nouvelles activations, en conservant les données et les TV actuelles ?' : 'Rétablir les droits précédents de ce compte ?'}</p><div className="flex gap-2"><Button disabled={busy} onClick={async () => { setBusy(true); try { await setClientAccess(userId, confirm, confirm === 'trial_plan' ? planId : null); await onChange(); setConfirm(null); toast.success('Accès mis à jour'); } catch (err) { toast.error(err instanceof Error ? err.message : 'Modification refusée'); } finally { setBusy(false); } }}>Confirmer</Button><Button variant="outline" disabled={busy} onClick={() => setConfirm(null)}>Annuler</Button></div></div>}</section><ClientGrants userId={userId} onChange={onChange} /><section className="border-t pt-4"><h3 className="mb-3 font-medium">Historique des accès</h3><ul className="space-y-2 text-sm text-muted-foreground">{data.history.map((h, index) => <li key={`${h.created_at}:${index}`}>{billingDate(h.created_at)} · {({ trial_plan: 'Accès d’essai attribué', suspend: 'Activations suspendues', reactivate: 'Compte réactivé', screen_deactivated: 'Écran désactivé', screen_reactivated: 'Écran réactivé', free_screens: 'Écrans offerts modifiés', special: 'Abonnement spécial accordé', extend_trial: 'Essai prolongé', downgrade_scheduled: 'Forfait inférieur planifié', downgrade_cancelled: 'Changement annulé', downgrade_applied: 'Forfait inférieur appliqué' } as Record<string, string>)[h.action] ?? 'Droits modifiés'}</li>)}</ul></section></div>;
}

function TrialSettings({ settings, onSave }: { settings: { trial_days: number; trial_capacity: number; trial_one_per_email: boolean }; onSave: () => Promise<void> }) {
  const [days, setDays] = useState(String(settings.trial_days));
  const [capacity, setCapacity] = useState(String(settings.trial_capacity));
  const [onePerEmail, setOnePerEmail] = useState(settings.trial_one_per_email);
  const [busy, setBusy] = useState(false);
  return <div className="space-y-5"><h2 className="text-lg font-semibold">Essai gratuit</h2><form className="grid gap-5 sm:grid-cols-3" onSubmit={async (e) => { e.preventDefault(); setBusy(true); try { await saveTrialConfig({ days: Number(days), capacity: Number(capacity), onePerEmail }); await onSave(); toast.success('Essai enregistré'); } catch (error) { toast.error(error instanceof Error ? error.message : 'Enregistrement refusé'); } finally { setBusy(false); } }}><div className="space-y-2"><Label htmlFor="trial-days">Durée (jours)</Label><Input id="trial-days" required type="number" min={0} max={90} value={days} onChange={(e) => setDays(e.target.value)} /></div><div className="space-y-2"><Label htmlFor="trial-capacity">Écrans maximum</Label><Input id="trial-capacity" required type="number" min={0} max={1000} step={1} value={capacity} onChange={(e) => setCapacity(e.target.value)} /></div><div className="flex items-center justify-between gap-3 sm:pt-7"><Label htmlFor="trial-email">Un seul essai par adresse e-mail</Label><Switch id="trial-email" checked={onePerEmail} onCheckedChange={setOnePerEmail} /></div><div className="sm:col-span-3"><Button disabled={busy}><Save /> Enregistrer l’essai</Button><p className="mt-3 text-sm text-muted-foreground">S’applique aux nouveaux comptes. Aucune carte bancaire n’est demandée.</p></div></form></div>;
}

function ClientGrants({ userId, onChange }: { userId: string; onChange: () => Promise<void> }) {
  const [kind, setKind] = useState<'free_screens' | 'special' | 'extend_trial'>('free_screens');
  const [value, setValue] = useState('5');
  const [until, setUntil] = useState('');
  const [busy, setBusy] = useState(false);
  const labels = { free_screens: 'Nombre total d’écrans offerts', special: 'Capacité de l’abonnement spécial', extend_trial: 'Jours d’essai supplémentaires' };
  return <section className="space-y-3 border-t pt-4"><h3 className="flex items-center gap-2 font-medium"><Gift className="size-4" /> Gestes commerciaux</h3><Select value={kind} onValueChange={(v) => setKind(v as typeof kind)}><SelectTrigger aria-label="Type de geste"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="free_screens">Écrans gratuits</SelectItem><SelectItem value="special">Abonnement spécial (non facturé)</SelectItem><SelectItem value="extend_trial">Prolonger l’essai</SelectItem></SelectContent></Select><div className="grid gap-3 sm:grid-cols-2"><div className="space-y-1"><Label htmlFor="grant-value">{labels[kind]}</Label><Input id="grant-value" type="number" min={0} step={kind === 'special' ? 5 : 1} value={value} onChange={(e) => setValue(e.target.value)} /></div>{kind === 'special' && <div className="space-y-1"><Label htmlFor="grant-until">Fin (optionnelle)</Label><Input id="grant-until" type="date" value={until} onChange={(e) => setUntil(e.target.value)} /></div>}</div><Button variant="outline" disabled={busy} onClick={async () => { setBusy(true); try { await grantClientAccess({ userId, kind, value: Number(value), until: kind === 'special' && until ? new Date(`${until}T23:59:59`).toISOString() : null }); await onChange(); toast.success('Droits mis à jour'); } catch (err) { toast.error(err instanceof Error ? err.message : 'Modification refusée'); } finally { setBusy(false); } }}>Appliquer</Button></section>;
}

function PlanRequests({ currency }: { currency: string | null }) {
  const [page, setPage] = useState(0);
  const { data, error, isPending } = useQuery(planRequestsOptions(page));
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<{ id: string; action: 'activated' | 'declined' } | null>(null);
  const [invoicing, setInvoicing] = useState<PlanRequestsAdmin['requests'][number] | null>(null);
  const refresh = async () => { await Promise.all([queryClient.invalidateQueries({ queryKey: ['plan-requests'] }), queryClient.invalidateQueries({ queryKey: ['billing-admin'] }), queryClient.invalidateQueries({ queryKey: ['billing-account'] })]); };
  if (isPending) return <p role="status">Chargement des demandes…</p>;
  if (error || !data) return <p role="alert">Les demandes n’ont pas pu être chargées.</p>;
  const run = async (id: string, action: 'contacted' | 'declined' | 'activated') => {
    setBusy(id);
    try { await setPlanRequestState(id, action); await refresh(); toast.success(action === 'activated' ? 'Forfait activé' : action === 'declined' ? 'Demande refusée' : 'Demande marquée contactée'); }
    catch (err) { toast.error(err instanceof Error ? err.message : 'Modification refusée'); }
    finally { setBusy(null); setConfirming(null); }
  };
  return <div>
    {invoicing && <InvoiceRequestDialog request={invoicing} onClose={() => setInvoicing(null)} />}
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold">Demandes de forfait</h2><p className="text-sm text-muted-foreground">{data.pending} en attente · {data.total} au total</p></div>
    {data.requests.length ? <div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Client</TableHead><TableHead>Forfait demandé</TableHead><TableHead>Message</TableHead><TableHead>État</TableHead><TableHead>Reçue le</TableHead><TableHead /></TableRow></TableHeader><TableBody>{data.requests.map((r) => <TableRow key={r.id}><TableCell><p className="font-medium">{r.full_name || r.org_name || 'Client'}</p><p className="text-xs text-muted-foreground">{r.email ?? 'Adresse non renseignée'}</p></TableCell><TableCell><p className="font-medium">{r.plan_name}</p><p className="text-xs text-muted-foreground">{r.plan_capacity} écrans · {billingMoney(r.plan_amount, currency)}</p></TableCell><TableCell className="max-w-xs"><p className="text-sm">{r.note ?? '—'}</p></TableCell><TableCell>{PLAN_REQUEST_LABELS[r.status]}</TableCell><TableCell>{billingDate(r.created_at)}</TableCell><TableCell><div className="flex flex-wrap gap-2">{r.status !== 'declined' && <Button variant="outline" size="sm" disabled={busy === r.id} onClick={() => setInvoicing(r)}><FileText />Facture</Button>}{r.status === 'pending' && <Button variant="outline" size="sm" disabled={busy === r.id} onClick={() => run(r.id, 'contacted')}>Marquer contacté</Button>}{(r.status === 'pending' || r.status === 'contacted') && <><Button size="sm" disabled={busy === r.id} onClick={() => setConfirming({ id: r.id, action: 'activated' })}>Activer le forfait</Button><Button variant="outline" size="sm" disabled={busy === r.id} onClick={() => setConfirming({ id: r.id, action: 'declined' })}>Refuser</Button></>}{confirming?.id === r.id && <div className="flex flex-wrap items-center gap-2 border-t pt-2 text-sm"><p>{confirming.action === 'activated' ? `Attribuer ${r.plan_name} (${r.plan_capacity} écrans) à ce compte ?` : 'Refuser cette demande ?'}</p><Button size="sm" disabled={busy === r.id} onClick={() => run(r.id, confirming.action)}>Confirmer</Button><Button variant="outline" size="sm" disabled={busy === r.id} onClick={() => setConfirming(null)}>Annuler</Button></div>}</div></TableCell></TableRow>)}</TableBody></Table></div> : <p className="text-sm text-muted-foreground">Aucune demande enregistrée.</p>}
    <div className="mt-4 flex items-center justify-end gap-3"><Button variant="outline" size="icon" aria-label="Demandes précédentes" disabled={page === 0} onClick={() => setPage(page - 1)}><ArrowLeft /></Button><span className="text-sm">Page {page + 1} · {data.total} demandes</span><Button variant="outline" size="icon" aria-label="Demandes suivantes" disabled={(page + 1) * 25 >= data.total} onClick={() => setPage(page + 1)}><ArrowRight /></Button></div>
  </div>;
}
