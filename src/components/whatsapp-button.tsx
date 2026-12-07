import { MessageCircle } from 'lucide-react';
import { whatsappUrl } from '@/lib/contact';

export function WhatsAppButton() {
  const url = whatsappUrl('Bonjour, je souhaite en savoir plus sur ScreenFlow.');
  if (!url) return null;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" aria-label="Nous écrire sur WhatsApp"
      className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-medium text-primary-foreground shadow-lg transition hover:opacity-90">
      <MessageCircle className="size-5 shrink-0" />WhatsApp
    </a>
  );
}
