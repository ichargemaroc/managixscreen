import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ArrowLeft, ArrowRight, Download, FileCheck, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { createInvoice, invoiceListOptions, invoiceQuoteOptions } from '@/lib/store';
import { billingDate, billingMoney, type PlanRequestsAdmin } from '@/lib/billing';
import { invoiceTotals, type Invoice } from '@/lib/invoices';
import { LEGAL_IDENTITY } from '@/lib/legal-identity';
import { BANK_DETAILS } from '@/lib/bank-details';
import type { InvoiceDocument } from '@/lib/invoice-pdf';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

async function download(document: InvoiceDocument, preview = false) {
  const { downloadInvoicePdf } = await import('@/lib/invoice-pdf');
  await downloadInvoicePdf(document, preview);
}

function InvoiceDownload({ invoice }: { invoice: Invoice }) {
  const [busy, setBusy] = useState(false);
  return <Button variant="outline" size="sm" disabled={busy} onClick={async () => {
    setBusy(true);
    try { await download(invoice); }
    catch (error) { toast.error(error instanceof Error ? error.message : 'Téléchargement impossible.'); }
    finally { setBusy(false); }
  }}><Download />{busy ? 'Préparation…' : 'Télécharger le PDF'}</Button>;
}

export function InvoiceHistory({ admin = false }: { admin?: boolean }) {
  const [page, setPage] = useState(0);
  const { data, error, isPending, refetch } = useQuery(invoiceListOptions(page, admin));
  return <section className="border-t py-7">
    <h2 className="mb-4 flex items-center gap-2 text-xl font-medium"><FileText className="size-5" />Factures</h2>
    {isPending ? <p role="status" className="text-sm text-muted-foreground">Chargement des factures…</p> : error ? <div role="alert"><p className="text-sm text-destructive">Les factures n’ont pas pu être chargées.</p><Button className="mt-3" variant="outline" onClick={() => refetch()}>Réessayer</Button></div> : data?.invoices.length ? <ul className="divide-y">{data.invoices.map(invoice => <li key={invoice.id} className="flex flex-wrap items-center justify-between gap-4 py-4"><div className="min-w-0"><p className="break-words font-medium">{invoice.number}{admin && ` · ${invoice.client_name}`}</p><p className="mt-1 text-sm text-muted-foreground">{invoice.plan_name} · {billingDate(invoice.issued_at)} · {billingMoney(invoice.total_amount, invoice.currency)} TTC</p><p className="mt-1 text-xs text-muted-foreground">Règlement par virement · échéance {billingDate(invoice.due_date)}</p></div><InvoiceDownload invoice={invoice} /></li>)}</ul> : <p className="text-sm text-muted-foreground">Aucune facture émise.</p>}
    {data && data.total > 25 && <div className="mt-4 flex items-center justify-end gap-3"><Button variant="outline" size="icon" aria-label="Factures précédentes" disabled={page === 0} onClick={() => setPage(page - 1)}><ArrowLeft /></Button><span className="text-sm">Page {page + 1}</span><Button variant="outline" size="icon" aria-label="Factures suivantes" disabled={(page + 1) * 25 >= data.total} onClick={() => setPage(page + 1)}><ArrowRight /></Button></div>}
  </section>;
}

type Request = PlanRequestsAdmin['requests'][number];
export function InvoiceRequestDialog({ request, onClose }: { request: Request; onClose: () => void }) {
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}><DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl"><DialogHeader><DialogTitle>Facture · {request.plan_name}</DialogTitle><DialogDescription>{request.email ?? 'Compte client'} · règlement par virement</DialogDescription></DialogHeader><InvoiceRequestForm request={request} onClose={onClose} /></DialogContent></Dialog>;
}

function InvoiceRequestForm({ request, onClose }: { request: Request; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [interval, setInterval] = useState<'month' | 'year'>('month');
  const [name, setName] = useState(request.org_name || request.full_name || '');
  const [address, setAddress] = useState('');
  const [ice, setIce] = useState('');
  const [due, setDue] = useState(new Date().toISOString().slice(0, 10));
  const [busy, setBusy] = useState(false);
  const existing = useQuery(invoiceListOptions(0, true, request.id));
  const quote = useQuery({ ...invoiceQuoteOptions(request.id, interval), enabled: existing.isSuccess && existing.data.invoices.length === 0 });
  const invoice = existing.data?.invoices[0];
  if (existing.isPending) return <p role="status">Chargement de la facture…</p>;
  if (existing.error) return <p role="alert" className="text-destructive">La facture n’a pas pu être chargée.</p>;
  if (invoice) return <div className="space-y-4"><p className="font-medium">Facture {invoice.number}</p><p className="text-sm">{invoice.client_name} · {billingMoney(invoice.total_amount, invoice.currency)} TTC</p><InvoiceDownload invoice={invoice} /></div>;
  const totals = quote.data ? invoiceTotals(quote.data.amount) : null;
  const makePreview = (): InvoiceDocument | null => {
    if (!quote.data || !totals) return null;
    return { number: '', issued_at: new Date().toISOString(), due_date: due, client_name: name, client_address: address, client_ice: ice || null, plan_name: quote.data.plan_name, plan_capacity: quote.data.plan_capacity, billing_interval: interval, currency: quote.data.currency, net_amount: totals.netAmount, tax_rate: 20, tax_amount: totals.taxAmount, total_amount: totals.totalAmount, discount_percent: quote.data.founder_discount_percent, seller: LEGAL_IDENTITY, bank: BANK_DETAILS };
  };
  return <form className="space-y-4" onSubmit={async event => {
    event.preventDefault();
    if (!quote.data || !quote.data.numbering_ready || busy) return;
    setBusy(true);
    try {
      await createInvoice({ requestId: request.id, interval, name, address, ice, due, expectedAmount: quote.data.amount });
      await queryClient.invalidateQueries({ queryKey: ['billing-invoices'] });
      toast.success('Facture émise et disponible dans le compte client.');
      onClose();
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Émission impossible.'); }
    finally { setBusy(false); }
  }}>
    <Tabs value={interval} onValueChange={value => { if (value === 'month' || value === 'year') setInterval(value); }}><TabsList><TabsTrigger value="month" disabled={busy}>Mensuel</TabsTrigger><TabsTrigger value="year" disabled={busy}>Annuel</TabsTrigger></TabsList></Tabs>
    <div className="space-y-2"><Label htmlFor="invoice-name">Nom ou raison sociale du client</Label><Input id="invoice-name" required maxLength={160} value={name} disabled={busy} onChange={event => setName(event.target.value)} /></div>
    <div className="space-y-2"><Label htmlFor="invoice-address">Adresse de facturation</Label><Textarea id="invoice-address" required maxLength={500} rows={3} value={address} disabled={busy} onChange={event => setAddress(event.target.value)} /></div>
    <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="invoice-ice">ICE du client (facultatif)</Label><Input id="invoice-ice" inputMode="numeric" pattern="[0-9]{15}" maxLength={15} value={ice} disabled={busy} onChange={event => setIce(event.target.value)} /></div><div className="space-y-2"><Label htmlFor="invoice-due">Date limite de règlement</Label><Input id="invoice-due" required type="date" min={new Date().toISOString().slice(0, 10)} value={due} disabled={busy} onChange={event => setDue(event.target.value)} /></div></div>
    {quote.isPending ? <p role="status" className="text-sm">Calcul du montant…</p> : quote.error ? <p role="alert" className="text-sm text-destructive">{quote.error.message}</p> : quote.data && totals && <dl className="space-y-2 border-y py-4 text-sm"><div className="flex justify-between gap-3"><dt>Total HT</dt><dd>{billingMoney(totals.netAmount, quote.data.currency)}</dd></div>{quote.data.founder_discount_percent > 0 && <p className="text-xs text-muted-foreground">Remise Fondateurs de {quote.data.founder_discount_percent} % incluse.</p>}<div className="flex justify-between gap-3"><dt>TVA 20 %</dt><dd>{billingMoney(totals.taxAmount, quote.data.currency)}</dd></div><div className="flex justify-between gap-3 font-medium"><dt>Total TTC</dt><dd>{billingMoney(totals.totalAmount, quote.data.currency)}</dd></div></dl>}
    {quote.data && !quote.data.numbering_ready && <p role="status" className="text-sm text-muted-foreground">Première référence de facture en attente de confirmation.</p>}
    <div className="flex flex-wrap gap-3"><Button type="button" variant="outline" disabled={busy || !quote.data || !name.trim() || !address.trim() || !due} onClick={async () => {
      const preview = makePreview();
      if (!preview) return;
      setBusy(true);
      try { await download(preview, true); }
      catch (error) { toast.error(error instanceof Error ? error.message : 'Aperçu impossible.'); }
      finally { setBusy(false); }
    }}><Download />Aperçu PDF</Button><Button type="submit" disabled={busy || !quote.data?.numbering_ready}><FileCheck />Émettre la facture</Button></div>
  </form>;
}