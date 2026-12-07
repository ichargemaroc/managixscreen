import { describe, expect, it } from 'vitest';
import { invoiceIssueInput, invoiceTotals, INVOICE_TAX_RATE } from '@/lib/invoices';
import { generateInvoicePdf } from '@/lib/invoice-pdf';
import { LEGAL_IDENTITY } from '@/lib/legal-identity';
import { BANK_DETAILS } from '@/lib/bank-details';
import { readFileSync } from 'node:fs';
import { PDFDocument } from 'pdf-lib';

describe('Factures ScreenFlow', () => {
  it('applique la TVA confirmée de 20 % aux prix HT, sans changer le tarif HT', () => {
    expect(INVOICE_TAX_RATE).toBe(20);
    expect(invoiceTotals(19900)).toEqual({ netAmount: 19900, taxRate: 20, taxAmount: 3980, totalAmount: 23880 });
    expect(invoiceTotals(34900).totalAmount).toBe(41880);
  });
  it('arrondit la taxe au centime après la remise, sans perdre le montant HT', () => {
    expect(invoiceTotals(14925)).toEqual({ netAmount: 14925, taxRate: 20, taxAmount: 2985, totalAmount: 17910 });
    expect(invoiceTotals(3).taxAmount).toBe(1);
  });
  it('refuse les montants négatifs, non entiers ou hors borne', () => {
    for (const value of [-1, 1.5, Infinity, NaN, 1_000_000_000_001]) expect(() => invoiceTotals(value)).toThrow();
  });
  it('exige une adresse de facturation et valide un ICE marocain de 15 chiffres', () => {
    const input = { requestId: '11111111-1111-4111-8111-111111111111', interval: 'month', name: 'Client', address: 'Rabat', ice: '', due: '2026-12-31', expectedAmount: 19900 };
    expect(invoiceIssueInput.safeParse(input).success).toBe(true);
    expect(invoiceIssueInput.safeParse({ ...input, address: '' }).success).toBe(false);
    expect(invoiceIssueInput.safeParse({ ...input, ice: '003513324000044' }).success).toBe(true);
    expect(invoiceIssueInput.safeParse({ ...input, ice: '123' }).success).toBe(false);
  });
  it('génère un PDF même avec les coordonnées maximales acceptées', async () => {
    const assets = { regular: new Uint8Array(readFileSync('public/fonts/invoice-regular.ttf')), bold: new Uint8Array(readFileSync('public/fonts/invoice-bold.ttf')), logo: new Uint8Array(readFileSync('public/app-icon-192.png')) };
    const bytes = await generateInvoicePdf({ number: 'TEST-2026-0001', issued_at: '2026-12-07T17:02:00Z', due_date: '2026-12-31', client_name: 'W'.repeat(160), client_address: 'W'.repeat(500), client_ice: null, plan_name: 'W'.repeat(80), plan_capacity: 2, billing_interval: 'month', currency: 'MAD', net_amount: 19900, tax_rate: 20, tax_amount: 3980, total_amount: 23880, discount_percent: 0, seller: LEGAL_IDENTITY, bank: BANK_DETAILS }, assets);
    expect((await PDFDocument.load(bytes)).getPageCount()).toBe(2);
  });
});