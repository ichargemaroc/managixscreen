import { useState, type FormEvent } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useMutation } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ThemeToggle } from '@/components/theme-toggle';
import { LegalFooter } from '@/components/legal-page';
import { contactSchema } from '@/lib/contact-form';
import { sendContactMessage } from '@/lib/contact.functions';
import logo from '@/assets/screenflow-logo.webp.asset.json';

export const Route = createFileRoute('/contact')({
  head: () => ({ meta: [
    { title: 'Contact — Screenflow' },
    { name: 'description', content: 'Une question sur Screenflow, un devis ou une démonstration ? Écrivez-nous via le formulaire de contact.' },
    { property: 'og:title', content: 'Contactez Screenflow' },
    { property: 'og:description', content: 'Écrivez-nous : nous vous répondons rapidement.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: ContactPage,
});

type Field = 'name' | 'email' | 'company' | 'phone' | 'message';

function ContactPage() {
  const send = useServerFn(sendContactMessage);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [done, setDone] = useState(false);
  const mutation = useMutation({
    mutationFn: send,
    onSuccess: (r) => { if (r.ok) setDone(true); },
  });

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const raw = Object.fromEntries(new FormData(e.currentTarget));
    const parsed = contactSchema.safeParse(raw);
    if (!parsed.success) {
      const next: Partial<Record<Field, string>> = {};
      for (const issue of parsed.error.issues) { const k = issue.path[0] as Field; next[k] ??= issue.message; }
      setErrors(next);
      return;
    }
    setErrors({});
    mutation.mutate({ data: parsed.data });
  }

  const serverError = mutation.data && !mutation.data.ok ? mutation.data.error : mutation.isError ? 'Envoi impossible pour le moment. Réessayez plus tard.' : null;

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 border-b border-border px-5 py-5">
        <Link to="/auth"><img src={logo.url} alt="Screenflow" className="h-9 w-auto max-w-32 object-contain" /></Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button variant="ghost" asChild><Link to="/auth"><ArrowLeft />Accueil</Link></Button>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-5 py-12">
        <h1 className="text-3xl font-medium sm:text-4xl">Contactez-nous</h1>
        <p className="mt-2 text-muted-foreground">Une question, un devis ou une démonstration ? Remplissez ce formulaire, nous vous répondons rapidement.</p>
        {done ? (
          <div role="status" className="mt-10 rounded-xl border border-border bg-card p-8 text-center">
            <CheckCircle2 className="mx-auto size-10 text-primary" />
            <h2 className="mt-4 text-xl font-medium">Message envoyé</h2>
            <p className="mt-2 text-sm text-muted-foreground">Merci ! Nous avons bien reçu votre message et revenons vers vous très vite.</p>
            <Button className="mt-6" variant="outline" asChild><Link to="/auth">Retour à l’accueil</Link></Button>
          </div>
        ) : (
          <form noValidate onSubmit={onSubmit} className="mt-10 grid gap-5 rounded-xl border border-border bg-card p-6 sm:grid-cols-2">
            <FieldBox id="name" label="Nom *" error={errors.name}><Input id="name" name="name" autoComplete="name" maxLength={100} /></FieldBox>
            <FieldBox id="email" label="E-mail *" error={errors.email}><Input id="email" name="email" type="email" autoComplete="email" maxLength={255} /></FieldBox>
            <FieldBox id="company" label="Société" error={errors.company}><Input id="company" name="company" autoComplete="organization" maxLength={120} /></FieldBox>
            <FieldBox id="phone" label="Téléphone" error={errors.phone}><Input id="phone" name="phone" type="tel" autoComplete="tel" maxLength={40} /></FieldBox>
            <FieldBox id="message" label="Message *" error={errors.message} wide><Textarea id="message" name="message" rows={6} maxLength={2000} /></FieldBox>
            {serverError && <p role="alert" className="text-sm text-destructive sm:col-span-2">{serverError}</p>}
            <div className="sm:col-span-2">
              <Button type="submit" disabled={mutation.isPending}><Send />{mutation.isPending ? 'Envoi…' : 'Envoyer le message'}</Button>
            </div>
          </form>
        )}
      </main>
      <LegalFooter />
    </div>
  );
}

function FieldBox({ id, label, error, wide, children }: { id: string; label: string; error?: string | undefined; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className={`grid gap-2 ${wide ? 'sm:col-span-2' : ''}`}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
