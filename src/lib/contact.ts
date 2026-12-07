/** Numéro WhatsApp commercial au format international sans « + » ; vide = bouton masqué. */
export const WHATSAPP_NUMBER = '212661292913';

export function whatsappUrl(message: string): string | null {
  const digits = WHATSAPP_NUMBER.replace(/\D/g, '');
  return digits ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}` : null;
}
