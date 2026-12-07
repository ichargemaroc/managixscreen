import type { Invoice } from './invoices';
import { minorUnit } from './billing';

export type InvoiceDocument = Omit<Invoice, 'id' | 'request_id' | 'user_id'>;
export type InvoicePdfAssets = { regular: Uint8Array; bold: Uint8Array; logo: Uint8Array };

/** Uses stored invoice snapshots only; downloads never reprice an issued invoice. */
export async function generateInvoicePdf(invoice: InvoiceDocument, assets: InvoicePdfAssets, preview = false) {
  const [{ PDFDocument }, { default: fontkit }] = await Promise.all([import('pdf-lib'), import('@pdf-lib/fontkit')]);
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle(`${preview ? 'Aperçu de facture' : 'Facture ' + invoice.number} — ScreenFlow`);
  doc.setAuthor(invoice.seller.name);
  const regular = await doc.embedFont(assets.regular, { subset: true });
  const bold = await doc.embedFont(assets.bold, { subset: true });
  const logo = await doc.embedPng(assets.logo);
  let page = doc.addPage([595.28, 841.89]);
  const left = 46;
  const right = 549;
  const money = (amount: number) => `${(amount / minorUnit(invoice.currency)).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${invoice.currency}`;
  const date = (value: string) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC' }).format(new Date(value));
  const text = (value: string, x: number, y: number, size = 10, strong = false) => page.drawText(value, { x, y, size, font: strong ? bold : regular });
  const rule = (y: number) => page.drawLine({ start: { x: left, y }, end: { x: right, y }, thickness: 0.6 });
  const wrapped = (value: string, x: number, y: number, width: number, size = 10, strong = false) => {
    const font = strong ? bold : regular;
    let line = '';
    let cursor = y;
    for (const word of value.trim().split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) <= width) { line = next; continue; }
      if (line) { text(line, x, cursor, size, strong); cursor -= size * 1.5; line = ''; }
      for (const char of word) {
        if (font.widthOfTextAtSize(line + char, size) > width && line) { text(line, x, cursor, size, strong); cursor -= size * 1.5; line = ''; }
        line += char;
      }
    }
    if (line) { text(line.trim(), x, cursor, size, strong); cursor -= size * 1.5; }
    return cursor;
  };
  const aligned = (value: string, y: number, size = 10, strong = false) => text(value, right - (strong ? bold : regular).widthOfTextAtSize(value, size), y, size, strong);
  page.drawImage(logo, { x: left, y: 757, width: 40, height: 40 });
  text('ScreenFlow', 98, 771, 22, true);
  text(preview ? 'APERÇU — NON ÉMISE' : 'FACTURE', left, 725, 20, true);
  text(preview ? 'Référence : en attente d’émission' : `N° ${invoice.number}`, left, 703);
  aligned(`Date : ${date(invoice.issued_at)}`, 725);
  aligned(`Règlement avant le ${date(invoice.due_date)}`, 703);
  rule(685);
  text('ÉMETTEUR', left, 663, 9, true);
  text('CLIENT', 310, 663, 9, true);
  let sellerY = wrapped(invoice.seller.name, left, 642, 235, 11, true);
  sellerY = wrapped(invoice.seller.address, left, sellerY - 7, 235, 9);
  sellerY = wrapped(`RC : ${invoice.seller.rc} · IF : ${invoice.seller.if}`, left, sellerY - 7, 235, 9);
  sellerY = wrapped(`ICE : ${invoice.seller.ice}`, left, sellerY, 235, 9);
  sellerY = wrapped(`TP : ${invoice.seller.taxProfessional}`, left, sellerY, 235, 9);
  let clientY = wrapped(invoice.client_name, 310, 642, 239, 11, true);
  clientY = wrapped(invoice.client_address, 310, clientY - 7, 239, 9);
  if (invoice.client_ice) clientY = wrapped(`ICE : ${invoice.client_ice}`, 310, clientY - 7, 239, 9);
  let tableY = Math.min(sellerY, clientY) - 24;
  if (tableY < 340) {
    page = doc.addPage([595.28, 841.89]);
    text('ScreenFlow', left, 777, 22, true);
    aligned(preview ? 'APERÇU — NON ÉMISE' : `Facture ${invoice.number}`, 777, 10, true);
    tableY = 748;
  }
  rule(tableY);
  text('Désignation', left, tableY - 21, 10, true);
  aligned('Montant HT', tableY - 21, 10, true);
  rule(tableY - 34);
  let itemY = wrapped(`Forfait ${invoice.plan_name} · ${invoice.plan_capacity} écrans`, left, tableY - 57, 320, 11, true);
  text(`Abonnement ${invoice.billing_interval === 'year' ? 'annuel — 12 mois' : 'mensuel — 1 mois'}`, left, itemY - 3, 9);
  aligned(money(invoice.net_amount), tableY - 57);
  itemY -= 23;
  if (invoice.discount_percent > 0) itemY = wrapped(`Remise Fondateurs de ${invoice.discount_percent} % incluse dans le montant HT.`, left, itemY, 320, 9);
  const totalsY = itemY - 19;
  rule(totalsY);
  text('Total HT', 330, totalsY - 24); aligned(money(invoice.net_amount), totalsY - 24);
  text(`TVA ${invoice.tax_rate} %`, 330, totalsY - 46); aligned(money(invoice.tax_amount), totalsY - 46);
  text('TOTAL TTC', 330, totalsY - 74, 11, true); aligned(money(invoice.total_amount), totalsY - 74, 13, true);
  let paymentY = totalsY - 110;
  if (paymentY < 250) {
    page = doc.addPage([595.28, 841.89]);
    text('ScreenFlow', left, 777, 22, true);
    aligned(preview ? 'APERÇU — NON ÉMISE' : `Facture ${invoice.number}`, 777, 10, true);
    rule(757);
    paymentY = 728;
  }
  text('RÈGLEMENT PAR VIREMENT', left, paymentY, 10, true);
  let bankY = wrapped(`${invoice.bank.holder} · ${invoice.bank.bank}`, left, paymentY - 20, 503, 9);
  bankY = wrapped(`RIB : ${invoice.bank.bankCode} ${invoice.bank.cityCode} ${invoice.bank.account} ${invoice.bank.ribKey}`, left, bankY - 4, 503, 10, true);
  bankY = wrapped(`SWIFT : ${invoice.bank.swift} · ${invoice.bank.agency}`, left, bankY - 4, 503, 9);
  bankY = wrapped(preview ? 'Document de prévisualisation : ne pas utiliser pour le règlement.' : `Référence du virement : ${invoice.number}. Cette facture ne constitue pas une preuve de paiement.`, left, bankY - 9, 503, 9);
  if (bankY < 83) throw new Error('Les coordonnées sont trop longues pour cette facture. Raccourcissez les lignes du client.');
  for (const documentPage of doc.getPages()) {
    page = documentPage;
    rule(65);
    text(invoice.seller.site, left, 46, 8);
    aligned(`${invoice.seller.email} · ${invoice.seller.phone}`, 46, 8);
  }
  return doc.save();
}

export async function downloadInvoicePdf(invoice: InvoiceDocument, preview = false) {
  const urls = ['/fonts/invoice-regular.ttf', '/fonts/invoice-bold.ttf', '/app-icon-192.png'];
  const assets = await Promise.all(urls.map(async url => {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Les ressources de la facture n’ont pas pu être chargées.');
    return new Uint8Array(await response.arrayBuffer());
  }));
  const [regular, bold, logo] = assets;
  if (!regular || !bold || !logo) throw new Error('Ressources de facture manquantes.');
  const bytes = await generateInvoicePdf(invoice, { regular, bold, logo }, preview);
  const url = URL.createObjectURL(new Blob([new Uint8Array(bytes).buffer], { type: 'application/pdf' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = preview ? 'apercu-facture-screenflow.pdf' : `facture-${invoice.number.replace(/[^a-zA-Z0-9-]/g, '-')}.pdf`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}