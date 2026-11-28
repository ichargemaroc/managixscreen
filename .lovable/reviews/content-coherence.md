# Cohérence de la playlist et de la diffusion

## Règle
La liste et son aperçu doivent respecter le même ordre et les mêmes horaires. Le dernier contenu signalé par une TV ne doit pas être présenté comme la playlist actuelle si la TV est déconnectée. Une programmation, un mur ou une composition peut remplacer explicitement la playlist par défaut.

## Contrôles réalisés
| Emplacement | Lecture du code / résultat |
| --- | --- |
| Fiche TV, colonne par défaut | Résout screens.playlist_id ; même source que le dialogue. Corrigé : diagnostic du dernier signal différent ; fragments de blocs comptés selon leur position réelle. |
| Fenêtre Prévisualiser | Corrigé : mêmes règles itemIsActive que le lecteur ; compteur après chargement, fin des vidéos, pause vidéo. Parcours connecté vérifié sur test 2. |
| Store, lectures de playlists | Corrigé : ordre position puis id, identique à manifest_playlist. Liens originaux résolus à l’ouverture seulement. |
| Ajout d’une playlist depuis une fiche TV | Corrigé pour les futurs ajouts : conserve les horaires et transitions de chaque élément dans le bloc copié. Les anciens blocs ne sont pas réécrits. |
| Déplacement depuis une fiche TV | Corrigé : un média passe avant/après tout le bloc voisin, sans le scinder. |
| Éditeur Playlists | Corrigé : déplacement de blocs atomique, affichage verrouillé des blocs plutôt que modification de leurs médias séparément. |
| Médiathèque et menu des médias | Actions via le store ; les ajouts/retraits explicites conservent l’ordre et les champs des éléments conservés. Remplacement garde l’identité du média et utilise une nouvelle clé de fichier. |
| Liste Écrans | Affiche le nom de la playlist affectée. Ce nom n’est pas une preuve de réception par le lecteur. |
| Accueil / ScreenMonitoring | Affiche le média réellement déclaré dans playback_status ; dialogue explicitement indiqué comme dernier signal, non capture live. Pas de modification nécessaire. |
| Programmation | Enregistre des cibles TV/groupes et des créneaux ; remplacement intentionnel de la playlist par défaut. Pas de modification des créneaux. |
| active_schedule_playlist (fonction déployée lue) | Priorité TV puis groupe, dates/jours/heures et fuseau de chaque créneau. Conforme aux règles existantes. |
| device_content / manifest_playlist (fonctions déployées lues) | Résolution du créneau avant la playlist par défaut ; ordre position/id et transmission des horaires/transitions. Pas de modification. |
| Affectation de groupe | Playlist du groupe matérialisée sur la TV lors de l’affectation ; ce n’est pas un second héritage dynamique dans le lecteur. Règle existante conservée. |
| API appareil / device_layout / murs | Droits puis mur, sinon composition, sinon playlist ; les autres modes remplacent volontairement la playlist standard. Chemins lus, pas de modification de droits ou d’affectations. |
| Lecteur standard et multi-zones | Horaires locaux corrigés, vidéos jusqu’à leur fin, pages après chargement. Tests existants de durée et synchronisation réussis. |
| Synchronisation et cache hors connexion | Vérification par empreinte ; téléchargement complet avant bascule ; ancien contenu conservé si le réseau échoue. Aucun effacement de cache ni réenrôlement. |

## Observation réelle
TV test 2 : la colonne et l’aperçu affichent Chocolatalancienne9:16.png. Le dernier signal disponible, à 19:54 UTC, déclare PDMkila9:16.png dans la même playlist. La TV est hors ligne : sa réception de la dernière version ne peut pas être confirmée ici. Aucun média, horaire, réglage, affectation ou compte client n’a été modifié pendant la vérification.

428 tests réussis, compilation correcte, aperçu vérifié en 890 × 536 et 390 × 844 sans erreur navigateur. La réception sur le matériel reste à vérifier après reconnexion.