import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { invoiceError, invoiceIssueInput, invoiceListSchema, invoiceQuoteSchema, invoiceSchema } from './invoices';
import { LEGAL_IDENTITY } from './legal-identity';
import { BANK_DETAILS } from './bank-details';

export const listInvoices = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ page: z.number().int().min(0).max(100000), admin: z.boolean().default(false), requestId: z.string().uuid().optional() })).handler(async ({ context, data }) => {
  let query = context.supabase.from('billing_invoices').select('*', { count: 'exact' }).order('issued_at', { ascending: false }).order('id').range(data.page * 25, data.page * 25 + 24);
  if (data.requestId) query = query.eq('request_id', data.requestId);
  if (!data.admin) query = query.eq('user_id', context.userId);
  const result = await query;
  if (result.error) throw new Error('Les factures n’ont pas pu être chargées.');
  return invoiceListSchema.parse({ invoices: result.data, total: result.count ?? 0 });
});

export const quoteInvoice = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ requestId: z.string().uuid(), interval: z.enum(['month', 'year']) })).handler(async ({ context, data }) => {
  const result = await context.supabase.rpc('billing_invoice_quote', { p_request: data.requestId, p_interval: data.interval });
  if (result.error) throw new Error('Le montant de la facture n’a pas pu être calculé. Vérifiez le forfait et vos droits.');
  return invoiceQuoteSchema.parse(result.data);
});

export const issueInvoice = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(invoiceIssueInput).handler(async ({ context, data }) => {
  const result = await context.supabase.rpc('billing_invoice_issue', { p_request: data.requestId, p_interval: data.interval, p_name: data.name, p_address: data.address, p_ice: data.ice, p_due: data.due, p_expected: data.expectedAmount, p_seller: { ...LEGAL_IDENTITY }, p_bank: { ...BANK_DETAILS } });
  if (result.error) throw new Error(invoiceError(result.error.message));
  return invoiceSchema.parse(result.data);
});