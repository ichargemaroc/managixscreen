# ScreenFlow — Documentation de l’API Bandeau défilant

## Périmètre
Cette API permet à une application externe d’envoyer le texte et, facultativement, l’état d’activation du bandeau d’une playlist. Ce n’est pas une API générale de gestion des comptes, médias ou TV.

## Adresse et méthode
POST https://screenflow.live/api/public/ticker
Content-Type: application/json
Authorization: Bearer VOTRE_CLE_API

Utilisez la version publiée de ScreenFlow avec cette API déployée. Une réponse 404 indique notamment une adresse incorrecte ou une version publiée ne contenant pas cette API.

## Obtenir et protéger la clé
Dans Playlists → ouvrir la playlist → Paramètres → Bandeau défilant → Mise à jour par API, cliquez sur Générer une clé API.
La clé contient 64 caractères hexadécimaux et n’est affichée qu’à sa création. Copiez-la immédiatement dans un stockage de secrets côté serveur. Ne l’insérez ni dans une URL, ni dans une page publique, ni dans un dépôt de code.
Chaque clé reste limitée à sa propre playlist. Sans playlist_name, la playlist associée à la clé est modifiée comme auparavant. Avec playlist_name, seul un nom exact autorisé est accepté ; une autre playlist du même compte reste hors périmètre. Régénérer invalide l’ancienne clé ; Désactiver la révoque.

## Corps JSON
| Champ | Type | Obligatoire | Effet |
|---|---|---|---|
| playlist_name | chaîne | Non | Espaces de début/fin ignorés, puis nom exact et sensible à la casse dans le seul périmètre de la clé. Un nom vide est refusé. |
| text | chaîne | Oui | Maximum 500 caractères. Un texte vide ou uniquement composé d’espaces ne s’affiche pas. |
| enabled | booléen | Non | true : activer ; false : masquer. Omission : conserver l’état actuel. |

Les champs supplémentaires sont refusés. Pour masquer le bandeau, envoyez aussi text (il reste obligatoire).

```json
{"playlist_name":"Promotions Founty","text":"Bienvenue • Promotion du jour -20 %","enabled":true}
```

## Intégration Managix
Managix doit conserver la clé côté serveur et envoyer le nom actuel de la playlist dans playlist_name. Ne jamais journaliser la clé ni l’en-tête Authorization. Renommer la playlist impose de mettre à jour le nom envoyé. Ne pas supprimer playlist_name pour contourner un 404/409. Les enregistrements sont atomiques et toutes les réponses portent Cache-Control: no-store. Avec la portée actuelle (une playlist par clé), un nom ambigu est impossible ; le refus 409 reste prévu, sans élargir les droits.

## Exemples
Les variables SCREENFLOW_API_KEY doivent être définies dans l’environnement sécurisé de l’application appelante.

### cURL

```bash
curl --request POST https://screenflow.live/api/public/ticker \
  --header "Authorization: Bearer VOTRE_CLE_API" \
  --header "Content-Type: application/json" \
  --data '{"playlist_name":"Promotions Founty","text":"Bienvenue • Promotion du jour -20 %","enabled":true}'
```

### JavaScript

```javascript
// Exécuter côté serveur : ne pas exposer la clé dans une page publique.
const response = await fetch("https://screenflow.live/api/public/ticker", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${process.env.SCREENFLOW_API_KEY}`,
    "Content-Type": "application/json"
  },
  body: JSON.stringify({ playlist_name: "Promotions Founty", text: "Bienvenue • Promotion du jour -20 %", enabled: true })
});
const result = await response.json();
if (!response.ok) throw new Error(result.error || `HTTP ${response.status}`);
console.log(result); // { ok: true, playlist_name: "Promotions Founty" }
```

### Python

```python
import os
import requests

response = requests.post(
    "https://screenflow.live/api/public/ticker",
    headers={"Authorization": f"Bearer {os.environ['SCREENFLOW_API_KEY']}"},
    json={"playlist_name": "Promotions Founty", "text": "Bienvenue • Promotion du jour -20 %", "enabled": True},
    timeout=15,
)
response.raise_for_status()
print(response.json()) # {"ok": True, "playlist_name": "Promotions Founty"}
```

### PHP

```php
<?php
$ch = curl_init("https://screenflow.live/api/public/ticker");
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST => true,
    CURLOPT_TIMEOUT => 15,
    CURLOPT_HTTPHEADER => [
        "Authorization: Bearer " . getenv("SCREENFLOW_API_KEY"),
        "Content-Type: application/json"
    ],
    CURLOPT_POSTFIELDS => json_encode([
        "playlist_name" => "Promotions Founty",
        "text" => "Bienvenue • Promotion du jour -20 %",
        "enabled" => true
    ])
]);
$result = curl_exec($ch);
if ($result === false) throw new RuntimeException(curl_error($ch));
$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);
if ($status !== 200) throw new RuntimeException("HTTP " . $status . " : " . $result);
echo $result;
```

## Réponses HTTP

| Code | Signification |
|---|---|
| 200 | Succès : {"ok": true, "playlist_name": "Promotions Founty"}. Le texte est enregistré ; cela ne confirme pas son affichage sur une TV. |
| 400 | JSON invalide, champ inconnu, texte absent ou supérieur à 500 caractères, enabled non booléen, playlist_name vide/non textuel ou corps supérieur à 4 096 caractères. |
| 401 | Clé absente, mal formée, inconnue ou révoquée. |
| 404 | Aucune playlist autorisée ne correspond au nom exact ; aucune modification. |
| 409 | Plusieurs playlists autorisées correspondent ; aucune modification. |
| 429 | Limite de 60 demandes par clé sur 60 secondes, ou contrôle de limite indisponible. Attendre une minute. |
| 503 | Service indisponible. Réessayer plus tard avec un délai progressif. |

## Affichage et synchronisation
L’API conserve la hauteur, les couleurs, l’opacité, la taille du texte, le mode et la durée de défilement réglés dans ScreenFlow.
Un signal de rafraîchissement est demandé aux TV concernées après enregistrement. Le délai dépend de leur connexion, de la playlist active et de la version du player ; la réponse 200 ne garantit pas l’affichage immédiat. Un ancien APK sans prise en charge du bandeau doit être mis à jour. Hors connexion, la TV conserve le dernier contenu synchronisé et reçoit le nouveau texte après reconnexion.
