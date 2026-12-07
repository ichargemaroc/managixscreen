import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowLeft, ArrowRight, Download, KeyRound, ListVideo } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/theme-toggle';
import { WhatsAppButton } from '@/components/whatsapp-button';
import { LegalFooter } from '@/components/legal-page';
import logo from '@/assets/screenflow-logo.webp.asset.json';

export const Route = createFileRoute('/installation')({
  head: () => ({ meta: [
    { title: 'Installer ScreenFlow sur votre TV en 3 étapes' },
    { name: 'description', content: 'Installez Screenflow Player sur votre TV Android, jumelez-la avec un code à 6 chiffres et diffusez votre première playlist.' },
    { property: 'og:title', content: 'Installer ScreenFlow en 3 étapes' },
    { property: 'og:description', content: 'Installer le player, jumeler la TV, choisir une playlist : votre écran diffuse en quelques minutes.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: InstallationPage,
});

const STEPS = [
  { icon: Download, title: 'Installez Screenflow Player', detail: 'Sur votre TV Android ou Google TV, installez l’application Screenflow Player puis ouvrez-la. Pour une TV Samsung ou LG, branchez un boîtier Android TV.' },
  { icon: KeyRound, title: 'Jumelez la TV à votre compte', detail: 'La TV affiche un code à 6 chiffres et un QR code. Dans ScreenFlow, ouvrez Écrans › Ajouter un écran, saisissez le code ou scannez le QR code.' },
  { icon: ListVideo, title: 'Choisissez une playlist', detail: 'Importez vos images et vidéos dans la médiathèque, créez une playlist et affectez-la à la TV ou à un groupe. La diffusion démarre automatiquement.' },
] as const;

function InstallationPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 border-b border-border px-5 py-5">
        <Link to="/auth"><img src={logo.url} alt="Screenflow" className="h-9 w-auto max-w-32 object-contain" /></Link>
        <div className="flex items-center gap-2"><ThemeToggle /><Button variant="ghost" asChild><Link to="/auth"><ArrowLeft />Accueil</Link></Button></div>
      </header>
      <main className="mx-auto max-w-4xl px-5 py-12">
        <h1 className="text-3xl font-medium sm:text-4xl">Votre TV diffuse en 3 étapes</h1>
        <p className="mt-3 text-muted-foreground">Aucune compétence technique n’est nécessaire.</p>
        <ol className="mt-10 grid gap-5 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="rounded-2xl border border-border bg-card p-6">
              <div className="flex items-center gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-sm font-medium text-primary-foreground">{index + 1}</span>
                <step.icon className="size-5 shrink-0 text-primary" />
              </div>
              <h2 className="mt-4 text-lg font-medium">{step.title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{step.detail}</p>
            </li>
          ))}
        </ol>
        <div className="mt-10 flex flex-wrap gap-3">
          <Button size="lg" className="rounded-full px-7" asChild><Link to="/auth" search={{ signup: true }}>Essayer gratuitement 14 jours<ArrowRight /></Link></Button>
          <Button size="lg" variant="secondary" className="rounded-full px-7" asChild><Link to="/tarifs">Voir les tarifs</Link></Button>
        </div>
      </main>
      <LegalFooter />
      <WhatsAppButton />
    </div>
  );
}
