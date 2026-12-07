import { createFileRoute } from '@tanstack/react-router';
import { LegalPageShell, LegalSection } from '@/components/legal-page';
import { LEGAL_IDENTITY } from '@/lib/legal-identity';

export const Route = createFileRoute('/confidentialite')({
  head: () => ({ meta: [
    { title: 'Politique de confidentialité — Screenflow' },
    { name: 'description', content: 'Données collectées par Screenflow, finalités, conservation, destinataires, sécurité et droits des personnes concernées.' },
    { property: 'og:title', content: 'Politique de confidentialité — Screenflow' },
    { property: 'og:description', content: 'Quelles données Screenflow conserve, pourquoi, et comment exercer vos droits.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: ConfidentialitePage,
});

function ConfidentialitePage() {
  return (
    <LegalPageShell title="Politique de confidentialité" updated="7 décembre 2026">
      <LegalSection heading="1. Qui traite vos données">
        <p>{LEGAL_IDENTITY.name}, {LEGAL_IDENTITY.address}, est responsable du traitement des données collectées dans le cadre du service Screenflow. Les demandes relatives à la vie privée s’adressent à <a className="underline underline-offset-4" href={`mailto:${LEGAL_IDENTITY.email}`}>{LEGAL_IDENTITY.email}</a>.</p>
      </LegalSection>

      <LegalSection heading="2. Données collectées">
        <p><strong>Compte :</strong> adresse e-mail, mot de passe (stocké sous forme de empreinte, jamais en clair), nom et prénom si indiqués, préférence de thème.</p>
        <p><strong>Écrans :</strong> nom, lieu ou groupe, modèle et version du player, identifiant technique de l’écran, jeton d’accès conservé sous forme hachée.</p>
        <p><strong>Contenus :</strong> fichiers importés (images, vidéos, musique, pages web), playlists, programmations et réglages d’affichage.</p>
        <p><strong>Fonctionnement :</strong> horaires de dernière connexion, de synchronisation et de réception des contenus, commandes envoyées aux écrans et leur accusé de réception.</p>
        <p>Aucune donnée de carte bancaire n’est collectée : le paiement en ligne automatique n’est pas activé.</p>
      </LegalSection>

      <LegalSection heading="3. Finalités et bases légales">
        <p>Les données servent à fournir le service (créer le compte, associer les écrans, diffuser les contenus), à en garantir le bon fonctionnement (surveillance de l’état des TV, diagnostics) et à respecter les obligations légales de l’éditeur.</p>
        <p>La base légale principale est l’exécution du contrat. Les messages de support et les réponses aux demandes reposent sur l’intérêt légitime de l’éditeur à accompagner ses clients.</p>
      </LegalSection>

      <LegalSection heading="4. Conservation">
        <p>Les données du compte et des écrans sont conservées tant que le compte est actif. À la suppression du compte, les médias et les enregistrements associés sont supprimés, hors copies de sauvegarde conservées pour la durée technique prévue par l’hébergeur et les obligations légales de l’éditeur.</p>
      </LegalSection>

      <LegalSection heading="5. Destinataires">
        <p>Seules les personnes habilitées de l’éditeur, et les personnes invitées par le client sur son espace avec le rôle défini par celui-ci, accèdent aux données. Les prestataires techniques nécessaires à l’hébergement, au stockage et à la transmission des contenus interviennent en qualité de sous-traitants, pour la seule exécution du service.</p>
        <p>Les données ne sont ni vendues, ni exploitées à des fins publicitaires.</p>
      </LegalSection>

      <LegalSection heading="6. Transferts hors du Maroc">
        <p>Les données sont hébergées sur l’infrastructure cloud de l’hébergeur, située hors du Maroc. L’éditeur veille à encadrer ces transferts par les mesures de protection prévues par la réglementation applicable.</p>
      </LegalSection>

      <LegalSection heading="7. Sécurité">
        <p>Les échanges sont chiffrés en transit. Les médias sont stockés dans un espace privé, accessibles par des liens temporaires à durée limitée, et chaque écran ne reçoit que les contenus qui lui sont affectés. Les jetons des TV sont conservés sous forme hachée et révoqués à la suppression de l’écran.</p>
        <p>Aucune mesure ne pouvant garantir un risque nul, le client est invité à préserver la confidentialité de ses accès et à ne partager que les autorisations nécessaires.</p>
      </LegalSection>

      <LegalSection heading="8. Vos droits">
        <p>Conformément à la loi marocaine 09-08 relative à la protection des personnes physiques à l’égard du traitement des données à caractère personnel, et au RGPD pour les personnes situées dans l’Union européenne, vous pouvez demander l’accès, la rectification, l’effacement, la limitation ou la portabilité de vos données, et vous opposer à un traitement.</p>
        <p>Ces demandes s’adressent à <a className="underline underline-offset-4" href={`mailto:${LEGAL_IDENTITY.email}`}>{LEGAL_IDENTITY.email}</a>. Une réponse est apportée dans un délai raisonnable ; un justificatif d’identité peut être demandé en cas de doute sur l’identité de l’auteur de la demande.</p>
      </LegalSection>

      <LegalSection heading="9. Stockage local et traceurs">
        <p>Le service enregistre dans votre navigateur des informations de session et d’affichage (connexion conservée jusqu’à la déconnexion volontaire, thème choisi, préférence de forfait). Elles ne sont pas utilisées pour du suivi publicitaire et peuvent être effacées depuis les réglages du navigateur ou en vous déconnectant.</p>
      </LegalSection>

      <LegalSection heading="10. Évolution de cette politique">
        <p>Cette politique peut être mise à jour pour refléter une évolution du service ou de la réglementation. La version en ligne, datée en haut de page, est la version applicable.</p>
      </LegalSection>
    </LegalPageShell>
  );
}
