## Jumelage pendant les pannes serveur
- [x] Réserver la révocation à une association réellement invalide ; laisser les erreurs de contenu temporaires conserver le jumelage, sans changer les droits ni la diffusion.
- [x] Fonction appliquée vérifiée avec une TV temporaire autorisée puis révoquée, données annulées ; 37 tests ciblés réussis. Lecteur navigateur : panne 503, reprise et redémarrage avec la même identité, sans nouvel enrôlement. Validation sur TV physique indisponible ici.

## API bandeau — ciblage Managix
- [x] Ajouter playlist_name facultatif, résolution atomique strictement limitée aux droits de la clé, réponses 400/401/404/409 et no-store ; fonction historique conservée pour les versions publiées.
- [x] Actualiser le panneau API et les guides Managix ; 30 tests réussis, transactions et API réelle vérifiées, changements relus dans les paramètres en session connectée et exemples inspectés. Portée actuelle : une playlist par clé, donc ambiguïté autorisée impossible ; réponse 409 couverte au niveau HTTP. Données de test supprimées, revue sans défaut retenu.

## Lecture M3U8
- [x] Corriger les liens copiés avec caractères invisibles, démarrer explicitement la vidéo et borner l’attente ; 37 tests réussis, aperçu connecté et surface du lecteur HLS vérifiés avec vidéo 1920 px et temps avançant, sans modifier les médias du compte.
- [ ] Diffusion du flux TV5 enregistré : le diffuseur retourne HTTP 403 et limite l’origine ; une adresse autorisée est nécessaire. Validation Android physique : nouvel APK et TV indisponibles ici.

## Transitions des playlists insérées
- [x] Conserver la transition générale de la playlist source, respecter les transitions propres aux médias et corriger les blocs déjà insérés ainsi que leur aperçu ; fondu individuel et Zoom hérité vérifiés sur un lecteur web réellement jumelé, ancien bloc puis nouvel ajout, persistance après rechargement, données temporaires supprimées ; 434 tests réussis.

## Actions des blocs de playlists
- [x] Ajouter programmation, transition d’entrée, déplacement, duplication et retrait aux blocs verrouillés ; sept actions vérifiées dans une session connectée, copies indépendantes relues après rechargement, source inchangée, données temporaires supprimées ; 432 tests réussis.

## Prévisualisation épurée
- [x] Ne garder que la TV dans la fenêtre de prévisualisation, sans titres, liste ni commandes visibles ; défilement automatique conservé, paysage/portrait et téléphone vérifiés, fermeture par Échap, réglages et données temporaires restaurés.

## Fiche TV — playlists et alignement
- [x] Permettre le glisser-déposer d’une playlist complète depuis la colonne de droite, en conservant un bloc verrouillé ; ajout relu après rechargement puis bloc de test retiré.
- [x] Aligner précisément les titres « Playlist par défaut » et « Ajouter des médias » ; positions verticales identiques à 951 px, sans débordement.

## Diffusion des pages web
- [x] Corriger le décompte avant chargement et les URL conservées après modification ; tests des lecteurs normal et multi-zones, 50 tests réussis.
- [x] Lecteur web réellement jumelé : carte Carrion ajoutée et affectée dans une playlist temporaire, chargement retardé, carte complète affichée puis passage au suivant ; données temporaires supprimées.
- [x] Code relu : aperçu du formulaire, miniature et aperçu agrandi sans minuterie ; manifeste/RPC de playlist et zones incluent les pages ; cache conserve les URL ; murs sans décompte ; WebView Android signale le chargement au même lecteur. Aucun changement de données existantes ni de permissions.
- [x] TV SALLE (1.0.5) observée 7 min : les 4 photos tournent et la page web est abandonnée en moins de 5 s. Diagnostic ajouté : raison affichée 5 s sur la TV et dans la supervision, nouvelle tentative réseau, certificats refusés signalés.
- [ ] Validation Android physique des deux modes : compiler et installer un nouvel APK, puis vérifier sur les TV ; matériel indisponible ici.

## Réglages individuels des médias
- [x] Enregistrer les horaires quotidiens, périodes/jours et transitions par élément ; duplication explicite sans réimporter le fichier.
- [x] Conserver les identités et réglages lors du tri et des modifications depuis la médiathèque ou les playlists ; les ajouts ordinaires restent sans doublons.
- [x] Lecteur temporaire réellement jumelé : photo affichée avec Zoom, horaires/période/jours relus après rechargement, copie avec transition indépendante puis réordonnée ; arrêt et reprise depuis le cache hors connexion, téléphone sans débordement. Données temporaires supprimées ; règles multi-zones testées.
- [ ] Validation sur Android TV physique : nouvel APK et matériel nécessaires.

## Menu des médias sur la fiche TV
- [x] Ajouter le menu de référence aux médias de la playlist par défaut ; déplacement et retrait avec confirmation de l’impact sur toutes les TV, options individuelles non prises en charge et duplication désactivées.
- [x] Menu connecté vérifié sur une playlist temporaire : déplacement et retrait relus après rechargement, annulation conservant le média, téléphone sans débordement ; affectation initiale restaurée et données temporaires supprimées. Sept tests réussis, compilation correcte.

## Nouveaux tarifs marocains
- [x] Appliquer Starter/Pro/Business, l’essai à deux écrans et l’offre Fondateurs aux nouveaux comptes ; préserver les abonnements existants.
- [x] Relier les demandes de devis Enterprise à karim.gharbi@me.com via un e-mail prérempli.
- [x] Refaire les cartes tarifaires, le sélecteur mensuel/annuel, la comparaison et la FAQ de la page /tarifs et de l’accueil ; mêmes cartes dans l’abonnement des nouveaux comptes, paiement explicitement non activé.
- [x] Catalogue versionné et réservation transactionnelle des places Fondateurs ; essai à 2 écrans pendant 14 jours relu dans un nouveau compte temporaire confirmé, remise relue après rechargement ; données temporaires supprimées et place restituée.
- [x] Conditions des 11 anciens comptes inchangées (empreinte identique), anciens tarifs relus dans un compte connecté ; tarifs mensuels/annuels, inscription et devis vérifiés sur ordinateur et téléphone ; 365 tests réussis et compilation correcte.

## Filtres de la médiathèque
- [x] Ajouter « Filtrer par » : date d’import, types multiples, appliquer et réinitialiser ; orientation et étiquettes indisponibles sans métadonnées.
- [x] Filtres type/date combinés et réinitialisés dans la médiathèque connectée avec une image temporaire supprimée après contrôle ; ordinateur et téléphone vérifiés, 7 tests réussis et compilation correcte.

## Miniatures et pagination de la médiathèque
- [x] Affichage limité à douze médias par page ; miniatures photo/vidéo compressées en 320 × 180, liens résolus par carte et aperçus originaux à la demande.
- [x] Treize images temporaires sur deux pages, recherche, sélection conservée entre pages, aperçu original 960 pixels et miniatures photo/vidéo 320 pixels relus ; téléphone sans débordement, nettoyage effectué, 20 tests réussis et compilation correcte.

## Menu de la médiathèque
- [x] Ajouter le menu de référence, sélection multiple et confirmations en réutilisant les actions existantes ; dossiers et remplacement signalés indisponibles.
- [x] Deux médias ajoutés puis retirés de deux playlists temporaires et relus après navigation ; annulation de suppression, menu sur téléphone sans débordement, nettoyage des données temporaires, 13 tests réussis et compilation correcte.

## Ligne de TV cliquable
- [x] Ouvrir la page détail d'une TV au clic n'importe où sur sa ligne, sans détourner le lien du nom ni le bouton d'actions.
- [x] 3 tests ciblés et 331 tests réussis ; trois TV réelles relues, navigation et bouton d'actions vérifiés, compilation correcte.

## Ergonomie de la fiche TV
- [x] En-tête, résumé et onglets Contenu, Paramètres, Commandes, Accès au style de la page Écrans, sans changer les actions existantes.
- [x] Fiche réelle ouverte, modification locale puis annulation, confirmation de suppression annulée ; téléphone sans débordement, 24 tests réussis et compilation correcte.

## Création de groupe depuis Ajouter une TV
- [x] Proposer la création sans quitter le jumelage, enregistrer et sélectionner automatiquement le groupe.
- [x] Groupe temporaire créé, automatiquement sélectionné et relu après rechargement dans une session connectée, puis supprimé ; téléphone sans débordement, 21 tests ciblés réussis et compilation correcte.

## Graphique et accès Écrans
- [x] Ajouter l’anneau de connexion et la répartition par groupe.
- [x] Ouvrir /screens au clic sur Écrans dans le menu, en conservant les sous-menus.
- [x] 18 tests réussis ; trois TV réelles relues, filtre et navigation vérifiés, téléphone sans débordement et compilation correcte.

# Roadmap — Sauvegarde réelle ScreenFlow

## Stockage des téléviseurs sur l'accueil
- [x] Afficher le total et l'espace disponible dans chaque carte, sans inventer les valeurs absentes ; trois cartes relues sur l'accueil connecté, tablette et téléphone sans débordement.
- [x] Transmettre les relevés réels Android et distinguer le quota navigateur ; 14 tests réussis, compilation correcte ; les lecteurs actuellement installés ne transmettent pas encore de relevé.
- [ ] Validation sur TV physique — nécessite un nouvel APK et une TV.

## Modification des affectations de playlist
- [x] Ajout et retrait des TV et groupes déjà affectés ; couverture par groupe et sélection multiple sans doublons.
- [x] Remplacement transactionnel propriétaire ; les retraits ciblent uniquement cette playlist, actualisation des TV modifiées.
- [x] 15 tests ciblés réussis ; retrait puis remise d’une TV de vérification relus après rechargement, affectation initiale restaurée ; tablette/téléphone sans débordement et compilation correcte.

## Animation des playlists
- [x] Animation enregistrée sur la playlist ; réglages existants repris, transmission compatible aux lecteurs et par zone ; murs sans animation.
- [x] Sélecteur déplacé des fiches Écran au détail de playlist ; Zoom enregistré puis relu après rechargement dans une session réelle, réglage initial restauré ; tablette et téléphone vérifiés.
- [x] Tests ciblés : 53 réussis ; compilation correcte.
- [ ] Validation des animations par zone sur Android TV physique : nouvel APK et matériel nécessaires.

## Aperçu depuis Supervision
- [x] Bouton par TV, aperçu du média réellement signalé, images/vidéos/pages Web et états indisponible/hors ligne ; aucune fausse capture en direct
- [x] Ouverture connectée vérifiée sur trois TV, tablette/téléphone sans débordement ni erreur ; trois tests du store réussis et compilation correcte
- [ ] Vérifier une image réellement signalée : les trois TV accessibles sont hors ligne et leurs médias signalés sont absents ; aucune donnée client modifiée

## Musique de fond par écran
- [x] Import MP3 privé (50 Mo), affectation par écran, volume et coupure optionnelle pendant les vidéos ; accès depuis les actions et détails d’écran
- [x] Manifeste protégé, empreinte des réglages, cache hors connexion atomique et audio continu indépendant des diapositives ; suivi des vidéos multi-zones
- [x] 274 tests réussis ; écran temporaire jumelé, MP3 importé puis relu à 35 %, piste locale décodée et lue avec temps avançant, téléphone sans débordement ; données temporaires supprimées ; continuité entre images et reprise hors connexion couvertes par tests automatisés
- [ ] Validation Android TV physique : nouvel APK signé et matériel nécessaires

## Rotation physique des écrans
- [x] Sélecteur 0°, 90°, 180° et 270° dans Gérer / renommer et les détails d’écran, sauvegarde propriétaire et manifeste compatible
- [x] Rotation du lecteur partagé et des pages Web natives isolées, dimensions portrait et cache sans modifier les fichiers ni le jumelage
- [x] 260 tests Vitest et 11 calculs natifs réussis ; écran temporaire réellement jumelé, image importée/diffusée aux quatre rotations, réglage relu après rechargement et reprise locale avec les accès de synchronisation/stockage coupés ; formats ordinateur/tablette/téléphone vérifiés, données temporaires supprimées
- [ ] Installation et validation sur Android TV physique : nouvel APK signé avec la clé d’origine et matériel nécessaires

## Conservation du jumelage après mise à jour APK
- [x] Signature persistante obligatoire pour les APK publiés ; validation native identifiant/version/signature avant installation, sans effacer le jumelage
- [x] Reprise du même code après commande de mise à jour et redémarrage ; récupération d’une confirmation serveur interrompue même après expiration du code, sans nouvel enrôlement
- [x] 28 tests Vitest et 7 vérifications JVM réussis ; workflow vérifié avec actionlint et application sans erreur de compilation
- [ ] Installation sur TV physique : clé d’origine et matériel nécessaires

## Téléchargement interrompu sur la connexion
- [x] Connexion normale vérifiée ; erreurs réseau simultanées et ancien contenu de démarrage repérés dans les journaux
- [x] Centraliser la récupération des erreurs interceptées, sans rechargement automatique hors ligne ni accès au stockage avant protection
- [x] 21 tests réussis ; téléchargement réellement bloqué puis connexion rouverte avec Réessayer au format téléphone ; onglet personnel indisponible à l’inspection directe
- [x] Vérification étendue : l’entrée du lecteur indépendant ne proposait pas de secours avant démarrage ; injection du même mécanisme ajoutée sans modifier son identité ni son cache
- [x] 17 tests réussis ; sept pages publiques et accueil connecté ouverts sans erreur ; HTML du lecteur indépendant testé avec téléchargement bloqué ; compilation APK et TV physique non vérifiées

## Écran blanc après connexion
- [x] Reproduire l’erreur AuthenticatedLayout avec un ancien module de données sans StoreContent
- [x] Isoler l’affichage de chargement dans son propre module sans changer les accès ni les données
- [x] 16 tests réussis ; accueil connecté → écrans → accueil vérifié sur ordinateur et téléphone sans erreur ; aucune donnée client modifiée
- [x] Pages partageant l’espace connecté et entrées publiques relues ; récupération bornée ajoutée pour les onglets conservant l’ancien affichage
- [x] 24 tests réussis ; treize affichages connectés relus dans le navigateur sans erreur, administration refusée au compte non administrateur ; onglet personnel inaccessible à la vérification directe

## Correction connexion iPhone
- [x] Supprimer la dépendance au helper de connexion et rendre la mise en cache facultative sans modifier la session ni les contrôles d’accès
- [x] 10 tests réussis : redirection après connexion, cache indisponible et refus d’identifiants ; accueil connecté vérifié au format iPhone sans erreur ; aucune donnée client modifiée

## Accueil après authentification
- [x] Réutiliser la réponse de connexion vérifiée pendant 30 secondes sans affaiblir les contrôles d’accès
- [x] Afficher le menu pendant le chargement et limiter l’accueil à quatre lectures utiles, sans signer les médias
- [x] 224 tests réussis ; accueil connecté, médiathèque et écrans relus sur ordinateur et téléphone, menu accessible pendant un chargement volontairement ralenti ; aucune donnée client modifiée

## Multi-zones, intégrations et gestion d’équipe
- [x] Compositions de deux à quatre zones, playlists indépendantes, aperçu, proportions, une zone sonore et affectation ; manifeste et cache atomique vérifiés
- [x] Sources Canva publiées, météo MET Norway réelle et Instagram public ; aucun compte fournisseur fictivement connecté, restrictions de publication documentées
- [x] Invitations expi­rantes, collaborateurs de préparation, propositions, aperçu et validation propriétaire ; copie des médias, révocation et isolation vérifiées sur deux comptes temporaires
- [x] 206 tests réussis ; composition enregistrée/affectée/relue, deux photos diffusées et reprise, météo enregistrée/affichée, droits tiers refusés ; données temporaires nettoyées
- [ ] Multi-zones et pages intégrées sur Android TV physique : nouvelle compilation APK et matériel nécessaires
- [ ] Affichage Canva/Instagram réel du client : liens publiés autorisant l’intégration nécessaires ; aucune connexion OAuth ni flux de compte automatisé

## Vérification ciblée de l’administration — 22 novembre 2026
- [x] Confirmer le rôle du compte administrateur principal et ouvrir son administration avec une session réelle, sans modifier les permissions déjà correctes
- [x] Relire les six clients, leurs écrans, les huit forfaits et les statistiques ; vérifier les formulaires sans enregistrer de changements
- [x] Vérifier le refus des lectures et commandes administratives pour un client normal, et examiner les politiques de protection
- [x] Rapport BILLING_AUDIT.md, 45 tests réussis, refus d’écriture directe et empreintes inchangées ; aucune correction de permissions nécessaire
- [ ] Tests d’écriture commerciale et quota réel : environnement isolé ou autorisation de données de test nécessaires ; hors périmètre non destructif de cet audit

## Abonnements SaaS par écrans
- [ ] Raccorder le kit de paiement personnel ultérieurement, à la demande du client ; fournisseur/documentation et tarifs attendus, Paddle non activé
- [x] Compte administrateur désigné et confirmé : karim.gharbi@me.com
- [x] Examiner le store, les pages, le jumelage transactionnel, les identités Players et les tables Cloud existantes ; contrôle du fournisseur effectué
- [x] Plan approuvé ; pays légal confirmé : Maroc, clientèle mondiale ; Paddle éligible mais non activé, raccordement du kit personnel reporté par le client
- [x] Catalogue centralisé, historique, droits d’écrans et paramètres avec lecture par propriétaire et rôle administrateur séparé ; comptes existants conservés en accès historique
- [x] Quota transactionnel au jumelage et à la réactivation, insertions directes refusées, identité unique et désactivation réversible sans effacer les médias locaux
- [x] Pages Abonnement et Administration, accès depuis le menu/tableau de bord, tarifs et paramètres administrables, annulation/portail explicitement indisponibles sans paiement
- [x] Client temporaire : cinq TV acceptées, sixième refusée dans le formulaire puis acceptée après passage à dix, désactivation/réactivation, concurrence à la dernière place, accès/écriture entre clients refusés, suspension/réactivation sans perte
- [x] Catalogue : paramètres enregistrés, palier de trente créé, prix annuel relu puis données de test retirées ; 191 tests réussis, ordinateur/téléphone sans erreur observée
- [x] Lecteur web : image réellement affectée/diffusée, désactivation et réactivation sans nouveau jumelage, reprise depuis le cache avec API appareil indisponible ; aucun démarrage web totalement hors réseau garanti
- [ ] Paiement, portail, événements signés, renouvellements/remboursements et tests de paiement : kit personnel et prix définitifs attendus, raccordement reporté
- [ ] Désactivation/réactivation et reprise sur Android TV physique : APK mis à jour et matériel nécessaires ; anciens APK/hors ligne peuvent conserver le contenu local

## Rapidité de la Médiathèque
- [x] Aperçus privés compressés 480×270, chargement différé, vidéos téléchargées uniquement à l’ouverture, liens originaux groupés et conservés dans le cache de session
- [x] Import/relecture connectés : aperçu de 19 Ko pour un original de 3,7 Mo, original 2800×1600 conservé, aucune vidéo téléchargée dans la grille ni nouvelle signature au retour ; téléphone sans débordement, fichiers temporaires supprimés et 158 tests réussis

## Actualisation des playlists affectées
- [x] Réutiliser les médias locaux après modification d’ordre/durée, migrer les anciens fichiers locaux et sérialiser les remplacements du cache
- [x] Ne pas bloquer la récupération de contenu en cas d’échec temporaire du suivi de connexion
- [x] Playlist réellement affectée puis modifiée : nouvelle image affichée automatiquement, un seul nouveau téléchargement et conservation hors connexion ; données temporaires supprimées
- [ ] Essai Android TV physique : nouvelle compilation APK et matériel nécessaires

## Fluidité de navigation
- [x] Éviter la vérification réseau répétée à chaque clic avec une vérification serveur partagée pendant 30 secondes, invalidée avec l’identité et effacée à la déconnexion
- [x] Cinq pages du compte réel mesurées : 56–116 ms après correction contre 122–384 ms avant ; six tests réussis, deux écrans réels relus, déconnexion et retour arrière refusé vérifiés

## Déconnexion
- [x] Bouton « Se déconnecter » dans l’en-tête et le bas du menu, avec nettoyage sûr des données protégées
- [x] 140 tests réussis ; parcours connecté vérifié : clic, retour à l’accueil, retour arrière refusé et session effacée

## Accueil Google TV
- [x] Reprendre la référence tv.google : accueil immersif sombre, navigation et grande télévision, sans modifier la connexion
- [x] Vérifier les boutons de création de compte/connexion/mot de passe oublié et quatre formats d’écran ; quatre tests existants réussis
- [x] Refaire l’accueil avant connexion dans le style Google TV, en conservant le logo et les accès existants
- [x] Vérifier l’affichage ordinateur/téléphone et l’ouverture de la connexion

## Diffusion de pages Web
- [x] Sources nommées avec URL validée, durée, plein écran et rafraîchissement ; création, modification, suppression et test
- [x] Playlists mixtes, affectation aux TV et murs via les mécanismes existants ; manifeste et cache compatibles
- [x] WebView Android isolée préparée sans accès au coffre/commandes, délai borné, télécommande/Retour et retour aux médias ; adaptateur et génération testés
- [x] 137 tests réussis ; création/aperçu/relecture, vrai écran jumelé, page Web puis image et page diffusée dans un mur vérifiés ; données temporaires supprimées, rapport WEBPAGE_PLAYER.md
- [ ] Compilation APK/AAB et vérification WebView/télécommande sur TV physique : SDK complet, exécution GitHub et matériel indisponibles

## Son des vidéos diffusées
- [x] Activer le son dans les playlists et les murs, avec reprise explicite si le navigateur bloque la lecture
- [x] 114 tests réussis ; import, jumelage, affectation et lecture réelle avec piste audio décodée vérifiés, y compris après rechargement ; données de vérification supprimées
- [ ] Essai physique TV : nouvelle compilation APK et installation sur le matériel nécessaires

## Blocage du coffre sur TV — version 1.0.1
- [x] Ajouter des diagnostics sûrs distinguant module absent, délai, déchiffrement et identité invalide ; conserver le jumelage
- [x] Reproduire VAULT_TIMEOUT : le proxy Capacitor renvoyé par une fonction async bloque avant la lecture ; remplacer par un adaptateur ordinaire et ajouter un test de régression
- [ ] Valider sur la TV Mi : nouvelle compilation APK et installation sur le matériel nécessaires

## Préparation Google Play TV
- [x] Positionnement de l’image à la souris, recentrage, coordonnées partagées avec le lecteur ; sauvegarde et relecture vérifiées sur un vrai mur
- [x] Manifeste TV, identité graphique embarquée, versionnement et signature de production sans secrets dans le dépôt
- [x] Workflow manuel unique : APK de test, AAB release, vérifications ELF 16 Ko, 64 bits, permissions, signatures et documentation française GOOGLE_PLAY_TV.md
- [x] Navigation télécommande/Retour et protection du coffre natif ; 100 tests Vitest, 8 tests Python, politique JVM Java 21 et actionlint réussis ; jumelage/image/D-pad/reprise en ligne puis hors réseau vérifiés dans le navigateur
- [ ] Compilation signée et tests Android TV physiques : clés de signature, exécution GitHub et TV nécessaires

## Test de position des murs
- [x] Commandes individuelles sécurisées depuis les affectations réelles, durée bornée, arrêt et suivi honnête des accusés
- [x] Écran de test partagé Android/web, grille numérotée et contrôles dans l’administration
- [x] Tests automatisés, parcours connecté avec commande affichée/confirmée, TV hors ligne non envoyée, arrêt et expiration hors réseau ; documentation d’utilisation
- [ ] Compilation APK et essais sur TV physiques : matériel et exécution GitHub indisponibles

## Murs d’images
- [x] Redimensionnement proportionnel du contenu avec curseur et zoom ; taille 150 % enregistrée puis relue, réduction/recentrage et affichage mobile vérifiés ; 28 tests réussis
- [x] Sélecteur détaillé par cellule, remplacement/retrait, erreurs visibles et enregistrement des affectations datées
- [x] Affectation, déplacement et retrait relus après rechargement sur compte réel ; 41 tests du mur, du protocole appareil et du lecteur réussis, sans modifier la transmission existante
- [x] Configuration, grille, affectations uniques et contenu depuis la médiathèque
- [x] Tables isolées par propriétaire, contrôles transactionnels et manifeste appareil sécurisé
- [x] Découpage réel au rendu, cache et horloge commune dans le lecteur partagé Android/web ; fichier global téléchargé, sans transcodage serveur
- [x] 71 tests réussis ; deux lecteurs image, vidéo locale/hors ligne, reprise après rechargement et validations transactionnelles vérifiés ; rapport VIDEO_WALL.md
- [ ] Vérification APK et synchronisation sur TV physiques : matériel et exécution GitHub indisponibles

## Démarrage automatique Android TV
- [x] Receiver natif BOOT_COMPLETED et MY_PACKAGE_REPLACED, permissions et intégration à la préparation Capacitor
- [x] Démarrage limité aux cas autorisés, alternative Accueil Android et plein écran moderne
- [x] Politique native compilée/testée avec Java 21 ; 16 tests réussis, génération idempotente du manifeste réel Capacitor et reprise locale d’un lecteur jumelé vérifiées
- [x] Documentation : limites Android, choix Accueil, mise à jour sans désinstallation, reprise sécurisée et protocole d’essai matériel
- [ ] Compilation complète du nouvel APK et tests boot/mise à jour sur télévision réelle : pas de TV ni d’exécution GitHub disponibles dans cet environnement

## Correction installation SDK Android TV
- [x] Remplacer les packages SDK obsolètes ; SDK 36, build-tools 35.0.0 et Java 21 vérifiés avec Capacitor 8 / Gradle 8.14.3 / AGP 8.13
- [x] YAML validé avec actionlint ; lancement manuel, api_origin et Artifact APK conservés ; nouvelle exécution GitHub non lancée

## Style Google Play Console
- [x] Harmoniser les couleurs, la typographie, le menu et les boutons avec la capture fournie
- [x] Adapter la connexion et le tableau de bord ; navigation connectée vérifiée sur les sept pages, ordinateur et téléphone sans erreur

## Appairage QR code
- [x] Scan caméra et photo depuis Ajouter une TV, saisie manuelle conservée
- [x] Lecture caméra de test et photo QR validées ; jumelage réel mobile, relecture après rechargement et lecteur connecté confirmés ; caméra physique du téléphone non testée
- [x] QR code local sur le lecteur, lien public sans identité secrète
- [x] Connexion et confirmation de jumelage sur téléphone
- [x] QR décodé, jumelage réel confirmé sur téléphone et lecteur, 9 tests réussis ; OAuth externe et caméra physique non testés

## Lecteur TV web et préparation Android
- [x] Lecteur public séparé /player, jumelage réel et synchronisation
- [x] Images, vidéos, cache local et reprise hors connexion, commandes et télécommande
- [x] Modules Android, configuration Capacitor et workflow GitHub Actions préparés ; APK non compilé
- [x] 36 tests réussis ; jumelage web réel, photo, MP4, coupure réseau, reprise et commande confirmée dans l’administration
- [x] Limites documentées : tests Android, signature et lancement kiosk au boot restent à réaliser ; démarrage navigateur à froid hors réseau non garanti

## Communication du futur lecteur Android
- [x] Télémétrie authentifiée, manifeste de contenu et liens privés temporaires
- [x] File de commandes, lecture et accusés de réception isolés par appareil
- [x] Affectation et suivi dans les détails d’écran, documentation du protocole
- [x] 31 tests réussis et pages connectées vérifiées sans simuler de TV ; appels anonymes refusés
- [x] Limite explicitée : aucun appareil jumelé disponible pour vérifier l’affectation, le téléchargement et l’exécution de bout en bout ; lecteur Android à développer et mise à jour à publier

## Jumelage sécurisé
- [x] Sessions expirant en 10 minutes et identité secrète par appareil
- [x] Réclamation atomique, révocation et heartbeat vérifié
- [x] Formulaire de jumelage et détails d’écran
- [x] Protection spécifique approuvée et activée : limites persistantes de demandes, essais par compte et appels par appareil
- [x] Tests des droits et parcours connecté ; documentation du futur lecteur Android

- [x] Cloud, comptes, pages protégées et stockage privé existants
- [x] Compléter les champs demandés et les relations groupes / membres / programmations
- [x] Sécuriser les références entre propriétaires et sauvegarder les playlists atomiquement
- [x] Finaliser profil, écrans, médias, playlists, groupes et programmation sans changer la navigation
- [x] Vérifier les données réelles, les droits et le parcours connecté sur ordinateur et téléphone
- [x] Limites identifiées : lecteur Android natif et diffusion programmée à développer ; protocole de jumelage/heartbeat testé avec un client de test uniquement ; invitations d’équipe non implémentées ; OAuth externe non testé ; publication de cette mise à jour nécessaire

## YouTube en vidéo seule
- [x] Liens YouTube (vidéo, Short, direct) convertis automatiquement en lecture vidéo seule, sans la page autour
- [x] Aperçu du formulaire et lecteur (web + Android) utilisent la même conversion ; 154 tests verts

## Sous-menu latéral Écrans / Groupes
- [x] Icône téléviseur devant chaque nom de téléviseur dans l'accordéon du menu
- [x] Carte « Groupes » menant à la page Groupes ; accordéon ouvrant « Nouveau groupe » en première ligne
- [x] Vérification à l'écran : menu déplié, accordéon Groupes ouvert (groupe temporaire créé puis supprimé sur le compte de test), « Nouveau groupe » en tête, fenêtre de création ouverte puis paramètre d'URL effacé à la fermeture ; trois TV contrôlées avec icône

## Documentation API clients
- [x] Onglet API Développeur, exemples copiables et guide Markdown téléchargeable ; lien depuis les playlists.
- [x] Session connectée : onglets, lien depuis une playlist, copie des en-têtes et téléchargement de 4 952 octets vérifiés ; téléphone sans débordement, 10 tests réussis et aucune erreur observée.
- [x] Page d'accueil refaite (audit fonctionnalités + tarifs + inscription essai)
- [ ] Paiement en ligne (Paddle recommandé) — en attente de l'accord de l'utilisateur

## Disposition des blocs de la fiche TV
- [x] Placer les filtres Tous/Images/Vidéos/Pages web au-dessus des deux blocs, et aligner « Playlist par défaut » et « Ajouter des médias » sur la même ligne.

## Retrait de deux blocs de la fiche TV
- [x] Retirer le bouton « Playlists » et la ligne du nom de playlist sous « Playlist par défaut » ; titres toujours alignés.

## Prévisualisation de la liste de lecture
- [x] Ajouter une prévisualisation de la playlist depuis la fiche TV, sans affecter l'écran diffusé.

## Colonnes de même largeur
- [x] Donner la même largeur aux colonnes « Playlist par défaut » et « Ajouter des médias ».

## Aperçu au format TV
- [x] Encadrer l’aperçu comme une TV et respecter l’orientation enregistrée ; paysage et portrait vérifiés avec une image réelle, sur fenêtre 951 × 536 et téléphone, sans déformation ni erreur. Réglages restaurés et données temporaires supprimées ; sept tests réussis.

## Cohérence du contenu de la fiche TV
- [x] Comparer la colonne et l’aperçu dans le compte de Karim : Chocolatalancienne9:16.png dans les deux ; dernier signal de test 2 à 19:54 avec PDMkila9:16.png, TV hors ligne. Aucune donnée ni affectation modifiée.
- [x] Aligner les horaires et les durées de l’aperçu avec la lecture : attendre le chargement, laisser les vidéos finir, pause réelle de la vidéo ; ordre position/id identique au manifeste.
- [x] Conserver les réglages lors des futurs ajouts de blocs ; déplacement atomique dans la fiche TV et l’éditeur de playlists, fragments historiques affichés sans réécriture.
- [x] Afficher distinctement le dernier contenu signalé par la TV ; vérification connectée ordinateur/téléphone, 428 tests réussis, compilation correcte. Audit dans .lovable/reviews/content-coherence.md.
- [ ] Confirmer la réception sur la TV test 2 : nécessite sa reconnexion ; aucun accès au matériel disponible ici.

## Image fixe par TV
- [x] Enregistrer une image indépendante de la playlist avec activation, position, dimensions et opacité.
- [x] Partager le placement entre aperçu, lecteur web et couche Android au-dessus des pages web ; conserver l’image hors connexion.
- [x] Vérifier les réglages après enregistrement et rechargement, l’aperçu et le lecteur web, la lecture hors connexion et l’absence de débordement mobile ; données temporaires supprimées.
- [ ] Confirmer l’affichage sur Android : nécessite un nouvel APK et une TV physique.

## Catalogue unique
- [x] Catalogue commun aux comptes et aux tarifs publics, sans modifier les abonnements existants ; cinq forfaits relus après rechargement en session connectée, annuel et mobile contrôlés ; 54 tests réussis. Paiement en ligne toujours non raccordé.

## Accueil public plus clair
- [x] Mettre ScreenFlow et ses usages en évidence, alléger les fonctionnalités et conserver le catalogue tarifaire et les formulaires existants.
- [x] Vérifier sur ordinateur et téléphone l’image chargée, les fonctionnalités repliables, les tarifs mensuels/annuels et l’ouverture de l’inscription/connexion ; section suivante visible à 703 px sur téléphone, aucun débordement ni erreur, 49 tests réussis, compilation correcte et revue sans défaut retenu.

## Médiathèque visuelle
- [x] Agrandir les vignettes, rendre les noms lisibles et mettre l’import et la sélection en évidence sans changer le stockage ni la diffusion.
- [x] Vérifier en session connectée quatre fichiers audio : écoute effective, recherche, sélection multiple et menus sur ordinateur et téléphone, sans débordement ni modification des fichiers ; 20 tests réussis, compilation correcte et revue sans défaut retenu.

## Tableau de bord visuel
- [x] Présenter les TV sous forme de cartes avec aperçu du dernier contenu signalé, états simples et informations repliables, sans changer la diffusion.
- [x] Vérifier le tableau de bord connecté sur ordinateur et téléphone : détails, ouverture d’aperçu et accès à la fiche TV ; aucun débordement ni erreur. Tests existants vérifiés.

## Accueil sur fond clair
- [x] Remplacer le fond noir de la bannière d'accueil par un gris très clair, texte sombre, boutons bleus et logo multicolore inchangés ; le mode nuit passe en gris foncé.
- [x] Découper l'image de la TV sur fond transparent et vérifier l'affichage sur ordinateur et téléphone, en mode clair et en mode nuit.

## Capacité de connexion des TV
- [x] Réunir droits, contenu, mur, composition et musique dans une réponse de manifeste unique, sans changer la validation du jeton ni les règles d'accès ; cas de 201 musiques désactivées protégé.
- [x] Espacer les contrôles de contenu à 30 secondes et les commandes à 10 secondes, conserver les signaux de présence à 30 secondes ; 496 tests réussis et vraie TV web temporaire jumelée avec manifeste HTTP 200, puis données techniques supprimées.

## Stockage des médias et flux vidéo
- [x] Mesurer le stockage réel et vérifier tous les usages : 5 fichiers réellement orphelins supprimés via l’API après autorisation, environ 6 Mo récupérés ; 4 autres fichiers conservés, 68 objets restants et aucun orphelin.
- [x] Conserver la compression obligatoire et le cache hors connexion ; flux HLS adapté à la résolution de la TV, mémoire tampon bornée à 30 Mo, 496 tests réussis. Validation sur Android TV physique non exécutée ici.

## Pages légales avant commercialisation
- [x] Ajouter les pages publiques Mentions légales, Conditions générales de vente et Politique de confidentialité, avec un pied de page commun relié depuis l’accueil, les tarifs et l’installation.
- [x] Reprendre les tarifs du catalogue publié dans les CGV (aucun montant codé en dur) et vérifier le rendu sur ordinateur et téléphone ; 496 tests réussis, compilation correcte.
- [ ] Remplacer les champs entre crochets de src/lib/legal-identity.ts par la raison sociale, l’adresse du siège, le RC, l’IF et l’ICE dès que le responsable légal les communique.
- [ ] Faire relire les trois pages par un conseiller juridique avant de les rendre opposables.

## Paiement client (virement + facture)
- [x] Afficher les coordonnées bancaires (banque, titulaire, RIB/IBAN) au client qui demande un forfait
- [x] Facture PDF éditée pour le client (numéro, date, TVA, logo) — émission administrateur, conservation du montant HT et de la TVA de 20 %, téléchargement client ; première référence confirmée : 2026-0001. Émission et téléchargement client non administrateur vérifiés, PDF longs corrigés et inspectés, 54 tests réussis ; données de test supprimées et premier numéro remis à disposition.
- [ ] Relancer le client resté sans preuve de virement
