import { supabaseAdmin } from '@/integrations/supabase/client.server';
import { sendTemplateEmail } from '@/lib/email-templates/send-email';
import type { ContactInput } from './contact-form';

export async function submitContactMessage(data: ContactInput): Promise<{ ok: true } | { ok: false; error: string }> {
  const limits = await Promise.all([
    supabaseAdmin.rpc('consume_device_limit', { p_key: `contact-email:${data.email.toLowerCase()}`, p_max: 3, p_seconds: 3600 }),
    supabaseAdmin.rpc('consume_device_limit', { p_key: 'contact-global', p_max: 60, p_seconds: 3600 }),
  ]);
  if (limits.some((l) => l.error || !l.data)) return { ok: false as const, error: 'Trop de messages envoyés. Réessayez plus tard ou contactez-nous sur WhatsApp.' };

  const { data: row, error } = await supabaseAdmin.from('contact_messages')
    .insert({ name: data.name, email: data.email, company: data.company || null, phone: data.phone || null, message: data.message })
    .select('id').single();
  if (error || !row) { console.error('contact insert', error?.message); return { ok: false as const, error: 'Envoi impossible pour le moment. Réessayez plus tard.' }; }

  try {
    await sendTemplateEmail('contact-notification', 'karim.gharbi@me.com', { templateData: { ...data }, idempotencyKey: `contact-notify-${row.id}` });
    await sendTemplateEmail('contact-confirmation', data.email, { templateData: { name: data.name }, idempotencyKey: `contact-confirm-${row.id}` });
  } catch (e) {
    console.error('contact email', e instanceof Error ? e.message : 'error'); // message is stored; email failure is non-blocking
  }
  return { ok: true as const };
}
