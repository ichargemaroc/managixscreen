import { createFileRoute } from '@tanstack/react-router';
import { LegalPageShell, LegalSection } from '@/components/legal-page';
import { LEGAL_IDENTITY } from '@/lib/legal-identity';

export const Route = createFileRoute('/mentions-legales')({
  head: () => ({ meta: [
    { title: 'Mentions légales — Screenflow' },
    { name: 'description', content: 'Éditeur, responsable de la publication, hébergement et propriété intellectuelle du service Screenflow.' },
    { property: 'og:title', content: 'Mentions légales — Screenflow' },
    { property: 'og:description', content: 'Qui édite et héberge Screenflow, et à qui appartiennent les contenus.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: MentionsLegalesPage,
});

function MentionsLegalesPage() {
  return (
    <LegalPageShell title="Mentions légales" updated="7 décembre 2026">
      <LegalSection heading="Éditeur du service">
        <p>Le service Screenflow, accessible depuis {LEGAL_IDENTITY.site} et l’application Screenflow Player, est édité par :</p>
        <p className="rounded-lg border border-border bg-card p-4 text-foreground">
          <strong className="font-medium">{LEGAL_IDENTITY.name}</strong><br />
          {LEGAL_IDENTITY.form}<br />
          {LEGAL_IDENTITY.address}<br />
          RC : {LEGAL_IDENTITY.rc} · IF : {LEGAL_IDENTITY.if} · ICE : {LEGAL_IDENTITY.ice} · Taxe professionnelle : {LEGAL_IDENTITY.taxProfessional}<br />
          Téléphone : {LEGAL_IDENTITY.phone} · E-mail : <a className="underline underline-offset-4" href={`mailto:${LEGAL_IDENTITY.email}`}>{LEGAL_IDENTITY.email}</a>
        </p>
        <p>Entreprise enregistrée au Maroc, commercialisant son service auprès de clients du monde entier.</p>
      </LegalSection>

      <LegalSection heading="Responsable de la publication">
        <p>{LEGAL_IDENTITY.director}, en qualité de représentant légal de l’éditeur. Toute question relative à cette page peut être envoyée à <a className="underline underline-offset-4" href={`mailto:${LEGAL_IDENTITY.email}`}>{LEGAL_IDENTITY.email}</a>.</p>
      </LegalSection>

      <LegalSection heading="Hébergement et infrastructure">
        <p>Le site, la base de données et le stockage des médias sont hébergés sur l’infrastructure cloud de Lovable (États-Unis). Les médias importés sont conservés dans un espace de stockage privé, accessible uniquement au compte qui les a importés et aux écrans qu’il a autorisés, par des liens temporaires.</p>
        <p>L’éditeur peut faire évoluer l’infrastructure technique pour des raisons de performance ou de disponibilité ; cette évolution ne modifie pas la nature du service fourni.</p>
      </LegalSection>

      <LegalSection heading="Propriété intellectuelle">
        <p>La marque Screenflow, son logo, l’interface, la documentation et les développements du service sont la propriété de l’éditeur ou de ses ayants droit. Leur reproduction, diffusion ou utilisation sans autorisation écrite préalable est interdite.</p>
        <p>Les médias, playlists et textes importés par un client restent la propriété de ce client. L’éditeur ne revendique aucun droit sur ces contenus, en dehors de la licence limitée nécessaire à leur diffusion sur les écrans du client.</p>
      </LegalSection>

      <LegalSection heading="Marques de tiers">
        <p>Android TV, Google TV, YouTube, Samsung et LG sont les marques de leurs propriétaires respectifs. Leur mention désigne uniquement la compatibilité ou l’usage de ces environnements, sans partenariat ni endorsement.</p>
      </LegalSection>

      <LegalSection heading="Liens hypertextes">
        <p>Le service peut contenir des liens vers des pages ou des flux appartenant à des tiers, par exemple une page web ou un flux vidéo ajouté par un client. L’éditeur ne maîtrise ni le contenu ni les pratiques de ces tiers et ne saurait en répondre.</p>
      </LegalSection>

      <LegalSection heading="Droit applicable">
        <p>Cette page est régie par le droit marocain. En cas de litige, une recherche de solution amiable est privilégiée avant toute action judiciaire.</p>
      </LegalSection>
    </LegalPageShell>
  );
}
