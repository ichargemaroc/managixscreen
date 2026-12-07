import { z } from 'zod';

export const INVOICE_TAX_RATE = 20;
export function invoiceTotals(netAmount: number) {
  if (!Number.isSafeInteger(netAmount) || netAmount < 0 || netAmount > 1_000_000_000_000) throw new Error('Montant de facture invalide.');
  const taxAmount = Math.round(netAmount * INVOICE_TAX_RATE / 100);
  return { netAmount, taxRate: INVOICE_TAX_RATE, taxAmount, totalAmount: netAmount + taxAmount };
}

export const invoiceSellerSchema = z.object({ name: z.string(), form: z.string(), address: z.string(), rc: z.string(), if: z.string(), ice: z.string(), taxProfessional: z.string(), email: z.string(), phone: z.string(), site: z.string() });
export const invoiceBankSchema = z.object({ holder: z.string(), bank: z.string(), agency: z.string(), address: z.string(), bankCode: z.string(), cityCode: z.string(), account: z.string(), ribKey: z.string(), swift: z.string() });
export const invoiceSchema = z.object({
  id: z.string().uuid(), request_id: z.string().uuid(), user_id: z.string().uuid(), number: z.string(), issued_at: z.string(), due_date: z.string(),
  client_name: z.string(), client_address: z.string(), client_ice: z.string().nullable(), plan_name: z.string(), plan_capacity: z.number().int(),
  billing_interval: z.enum(['month', 'year']), currency: z.string(), net_amount: z.number().int(), tax_rate: z.literal(20), tax_amount: z.number().int(), total_amount: z.number().int(), discount_percent: z.number(),
  seller: invoiceSellerSchema, bank: invoiceBankSchema,
}).refine(value => value.tax_amount === invoiceTotals(value.net_amount).taxAmount && value.total_amount === value.net_amount + value.tax_amount, 'Totaux incohérents.');
export type Invoice = z.infer<typeof invoiceSchema>;
export const invoiceIssueInput = z.object({ requestId: z.string().uuid(), interval: z.enum(['month', 'year']), name: z.string().trim().min(1).max(160), address: z.string().trim().min(1).max(500), ice: z.string().regex(/^$|^\d{15}$/), due: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), expectedAmount: z.number().int().nonnegative().max(1_000_000_000_000) });
export const invoiceQuoteSchema = z.object({ amount: z.number().int().nonnegative(), currency: z.string(), founder_discount_percent: z.number(), interval: z.enum(['month', 'year']), plan_name: z.string(), plan_capacity: z.number().int(), numbering_ready: z.boolean() });
export const invoiceListSchema = z.object({ invoices: z.array(invoiceSchema), total: z.number().int() });
export function invoiceError(message: string) {
  if (message.includes('INVOICE_NUMBERING_REQUIRED')) return 'La première référence de facture doit être confirmée avant l’émission.';
  if (message.includes('INVOICE_PRICE_CHANGED')) return 'Le tarif a changé. Fermez puis rouvrez la facture pour actualiser le montant.';
  if (message.includes('INVOICE_DETAILS_INVALID')) return 'Vérifiez les coordonnées du client, son ICE et la date limite de règlement.';
  if (message.includes('INVOICE_REQUEST_INVALID')) return 'Cette demande ne permet plus d’émettre une facture.';
  return 'La facture n’a pas pu être émise. Vérifiez vos droits et réessayez.';
}