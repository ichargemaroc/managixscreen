import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowLeft, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/theme-toggle';
import { LEGAL_IDENTITY } from '@/lib/legal-identity';
import logo from '@/assets/screenflow-logo.webp.asset.json';

export function LegalPageShell({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 border-b border-border px-5 py-5">
        <Link to="/auth"><img src={logo.url} alt="Screenflow" className="h-9 w-auto max-w-32 object-contain" /></Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button variant="ghost" asChild><Link to="/auth"><ArrowLeft />Accueil</Link></Button>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-12">
        <h1 className="text-3xl font-medium sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">Dernière mise à jour : {updated}</p>
        <div className="mt-10 space-y-10">{children}</div>
        <p className="mt-12 border-t border-border pt-6 text-xs leading-relaxed text-muted-foreground">
          Document informatif fourni en l’état. Il ne remplace pas une consultation juridique :
          faites-le relire par un conseiller avant de le rendre opposable à vos clients.
        </p>
      </main>
      <LegalFooter />
    </div>
  );
}

export function LegalSection({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section aria-labelledby={heading.replace(/\s+/g, '-').toLowerCase()}>
      <h2 id={heading.replace(/\s+/g, '-').toLowerCase()} className="text-xl font-medium">{heading}</h2>
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}

export function LegalFooter() {
  return (
    <footer className="mt-12 border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-7">
        <img src={logo.url} alt="Screenflow" className="h-8 w-auto max-w-28 object-contain" />
        <nav aria-label="Liens légaux" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <Link className="text-muted-foreground underline-offset-4 hover:underline" to="/mentions-legales">Mentions légales</Link>
          <Link className="text-muted-foreground underline-offset-4 hover:underline" to="/cgv">CGV</Link>
          <Link className="text-muted-foreground underline-offset-4 hover:underline" to="/confidentialite">Confidentialité</Link>
          <a className="inline-flex items-center gap-1.5 text-muted-foreground underline-offset-4 hover:underline" href={`mailto:${LEGAL_IDENTITY.email}`}><Mail className="size-4" />Contact</a>
        </nav>
        <span className="text-sm text-muted-foreground">Vos contenus. Tous vos écrans.</span>
      </div>
    </footer>
  );
}
