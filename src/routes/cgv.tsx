import { createFileRoute, Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { publicPricingOptions } from '@/lib/store';
import { formatPrice, type PublicPricing } from '@/lib/public-pricing';
import { LegalPageShell, LegalSection } from '@/components/legal-page';
import { LEGAL_IDENTITY } from '@/lib/legal-identity';

export const Route = createFileRoute('/cgv')({
  head: () => ({ meta: [
    { title: 'Conditions générales de vente — Screenflow' },
    { name: 'description', content: 'Conditions applicables aux abonnements Screenflow : essai gratuit, forfaits, facturation, durée, obligations et responsabilités.' },
    { property: 'og:title', content: 'Conditions générales de vente — Screenflow' },
    { property: 'og:description', content: 'Ce que couvre votre abonnement Screenflow, comment il est facturé et résilié.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(publicPricingOptions),
  component: CgvPage,
});

function CgvPage() {
  const { data: pricing } = useSuspenseQuery(publicPricingOptions);
  return (
    <LegalPageShell title="Conditions générales de vente" updated="7 décembre 2026">
      <LegalSection heading="1. Objet et champ d’application">
        <p>Les présentes conditions régissent l’abonnement au service Screenflow, un logiciel en ligne de diffusion et de gestion d’écrans : import de médias, composition de playlists, programmation, affectation aux TV et suivi de l’état des écrans.</p>
        <p>En créant un compte ou en souscrivant un forfait, le client déclare accepter ces conditions. Elles s’appliquent à toute souscription, sauf accord écrit particulier signé par l’éditeur.</p>
      </LegalSection>

      <LegalSection heading="2. Définitions">
        <p><strong>Écran :</strong> une TV Android, un boîtier Android TV ou une page de navigateur associée à un compte par un code à 6 chiffres ou un QR code.</p>
        <p><strong>Capacité :</strong> nombre d’écrans qu’un forfait autorise à activer simultanément.</p>
        <p><strong>Playlist :</strong> une séquence de médias, de pages web ou de blocs de playlist, affectée à un écran ou à un groupe.</p>
      </LegalSection>

      <LegalSection heading="3. Essai gratuit">
        <p>L’essai gratuit dure {pricing.trial_days ?? 14} jours et permet d’utiliser jusqu’à {pricing.trial_capacity ?? 2} écrans, sans carte bancaire. À son terme, aucune facturation automatique n’est déclenchée : le compte reste accessible, mais la diffusion s’arrête tant qu’aucun abonnement n’est souscrit.</p>
      </LegalSection>

      <LegalSection heading="4. Forfaits et tarifs">
        <p>Les tarifs ci-dessous sont ceux du catalogue publié, exprimés en dirhams marocains hors taxes, pour un engagement mensuel. Ils peuvent être révisés avec information préalable du client ; les abonnements en cours ne sont pas modifiés rétroactivement.</p>
        <PricingTable pricing={pricing} />
        <p>{annualOfferSentence(pricing.annual_discount_percent)} L’offre Fondateurs est réservée aux nouveaux comptes éligibles, sur le mensuel, et n’est pas cumulable avec la remise annuelle.</p>
        <p>Dépasser la capacité d’un forfait n’interrompt pas la diffusion des écrans déjà actifs : seules les nouvelles activations sont bloquées tant que le forfait n’est pas augmenté.</p>
      </LegalSection>

      <LegalSection heading="5. Souscription et paiement">
        <p>Le paiement en ligne automatique n’est pas encore activé sur Screenflow. La souscription d’un forfait payant donne lieu à une facture émise par l’éditeur, payable par virement bancaire ou selon les modalités convenues à la commande. Aucune somme n’est débitée sans une démarche explicite du client.</p>
        <p>Pour les besoins Enterprise, un devis est établi sur demande avant toute facturation.</p>
      </LegalSection>

      <LegalSection heading="6. Durée, renouvellement et résiliation">
        <p>L’abonnement est souscrit pour la période choisie, mensuelle ou annuelle. Il prend fin à l’échéance de la période payée et n’est pas reconduit automatiquement tant que le paiement automatique n’est pas activé.</p>
        <p>Le client peut cesser d’utiliser le service à tout moment en supprimant ses écrans et ses contenus. L’éditeur peut suspendre un compte en cas de non-paiement, d’usage contraire aux présentes conditions ou de contenu manifestement illicite, après mise en demeure sauf urgence.</p>
      </LegalSection>

      <LegalSection heading="7. Obligations du client">
        <p>Le client garantit disposer des droits sur les médias qu’il importe et assume l’entière responsabilité des contenus diffusés. Il s’interdit de diffuser des contenus illicites, diffamatoires, contrefaisants, ou portant atteinte aux personnes.</p>
        <p>Le client préserve la confidentialité de ses accès et signale sans délai toute utilisation non autorisée de son compte.</p>
      </LegalSection>

      <LegalSection heading="8. Disponibilité, support et maintenance">
        <p>Le service est fourni sans engagement de disponibilité chiffré. L’éditeur veille à sa continuité et informe les clients des interruptions programmées significatives.</p>
        <p>Le player Android conserve les derniers contenus reçus : en cas de coupure réseau, un écran déjà allumé continue de diffuser son dernier contenu disponible hors connexion.</p>
        <p>Le support est assuré par e-mail et par WhatsApp aux coordonnées indiquées dans les mentions légales.</p>
      </LegalSection>

      <LegalSection heading="9. Responsabilité">
        <p>L’éditeur est tenu d’une obligation de moyens. Il ne peut être tenu responsable des dommages indirects, ni des conséquences liées à l’arrêt d’un diffuseur tiers, à une coupure Internet chez le client, à une panne de matériel ou à un contenu importé par le client.</p>
        <p>Les murs d’écrans reposent sur une synchronisation logicielle : ils n’offrent pas de verrouillage image par image entre les TV.</p>
      </LegalSection>

      <LegalSection heading="10. Force majeure">
        <p>L’exécution des obligations de l’éditeur est suspendue en cas d’événement échappant à son contrôle raisonnable : panne d’un hébergeur ou d’un opérateur, blocage réseau, mesure administrative, catastrophe naturelle.</p>
      </LegalSection>

      <LegalSection heading="11. Données personnelles">
        <p>Le traitement des données du compte, des écrans et des médias est décrit dans la <Link className="underline underline-offset-4" to="/confidentialite">politique de confidentialité</Link>.</p>
      </LegalSection>

      <LegalSection heading="12. Réclamations et droit applicable">
        <p>Toute réclamation est adressée à <a className="underline underline-offset-4" href={`mailto:${LEGAL_IDENTITY.email}`}>{LEGAL_IDENTITY.email}</a>. Une solution amiable est recherchée avant toute action judiciaire.</p>
        <p>Les présentes conditions sont régies par le droit marocain, sous réserve des dispositions impératives protectrices du pays du client.</p>
      </LegalSection>
    </LegalPageShell>
  );
}

function annualOfferSentence(discountPercent: number | null) {
  const discount = discountPercent ?? 0;
  return Math.abs(discount - (100 * 2) / 12) < 0.01
    ? "La facturation annuelle comprend 2 mois offerts."
    : `La remise annuelle de ${Math.round(discount * 100) / 100} % s’applique à la facturation sur douze mois.`;
}

function PricingTable({ pricing }: { pricing: PublicPricing }) {
  const currency = pricing.currency ?? 'MAD';
  const plans = pricing.plans.filter(plan => plan.monthly_amount !== null);
  const quotes = pricing.plans.filter(plan => plan.monthly_amount === null);
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full min-w-[420px] text-sm">
        <caption className="sr-only">Forfaits Screenflow et tarifs mensuels hors taxes</caption>
        <thead>
          <tr className="border-b border-border bg-muted/40">
            <th scope="col" className="px-4 py-3 text-left font-medium text-foreground">Forfait</th>
            <th scope="col" className="px-4 py-3 text-left font-medium text-foreground">Écrans</th>
            <th scope="col" className="px-4 py-3 text-left font-medium text-foreground">Tarif mensuel HT</th>
          </tr>
        </thead>
        <tbody>
          {plans.map(plan => <tr key={plan.id} className="border-b border-border last:border-0">
            <th scope="row" className="px-4 py-3 text-left font-medium text-foreground">{plan.name}</th>
            <td className="px-4 py-3">{plan.capacity}{plan.quote_only ? '+' : ''}</td>
            <td className="px-4 py-3">{formatPrice(plan.monthly_amount! / 100, currency)}</td>
          </tr>)}
          {quotes.map(plan => <tr key={plan.id} className="border-b border-border last:border-0">
            <th scope="row" className="px-4 py-3 text-left font-medium text-foreground">{plan.name}</th>
            <td className="px-4 py-3">{plan.capacity}{plan.quote_only ? '+' : ''}</td>
            <td className="px-4 py-3">Sur devis</td>
          </tr>)}
        </tbody>
      </table>
    </div>
  );
}
