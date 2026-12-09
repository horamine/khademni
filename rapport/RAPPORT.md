# État des lieux de Khademni (9 décembre 2026)

Branche : `etat-des-lieux`

## Résumé

- **Compilation** : les 3 services Spring et le frontend Angular compilent. Aucune correction n'a été nécessaire.
- **Docker** : `docker compose up --build` démarre les 5 conteneurs (Postgres, user-service, project-service, api-gateway, frontend).
- **Parcours complet** : il marche de bout en bout, de l'inscription à la notation. La note est bien enregistrée côté serveur.
- **Bugs trouvés** : 1 bug de données (les dates de contrat sont décalées d'un jour), 1 problème de format de date, et plusieurs défauts d'affichage. Aucun ne bloque le parcours.
- **Corrigés sur cette branche** : les deux bugs de date (voir section 5).

## 1. Compilation

| Élément | Outil | Résultat |
|---|---|---|
| api-gateway | Maven + JDK 17 (conteneur `maven:3.9-eclipse-temurin-17`) | ✅ `api-gateway-0.0.1-SNAPSHOT.jar` |
| user-service | idem | ✅ `user-service-0.0.1-SNAPSHOT.jar` |
| project-service | idem | ✅ `project-service-0.0.1-SNAPSHOT.jar` |
| frontend | `ng build --configuration development` (Node 24) | ✅ Avertissements seulement (voir plus bas) |

Remarques :
- Java n'est pas installé dans le PATH de la machine. Seuls un JDK 26 (`~/.jdks`) et celui d'IntelliJ sont présents. J'ai donc compilé en JDK 17 dans Docker, comme le font les Dockerfiles.
- Les versions de Spring Boot diffèrent : 3.2.5 pour l'api-gateway, 4.0.5 pour le project-service.
- Le dossier `application-service/` n'est qu'un reste d'un ancien module supprimé : il ne contient que `.idea` et `target`. Docker signale aussi un vieux conteneur orphelin `application-service`, que `docker compose up --remove-orphans` permet de nettoyer.
- Avertissements Angular, sans conséquence sur le fonctionnement :
  - `RouterLink` est importé mais inutilisé (admin/projects, freelancer/projects) ;
  - des `?.` sont inutiles (NG8107) ;
  - une icône n'est pas projetée dans un bouton à cause d'un `@else` (NG8011).

## 2. Lancement Docker

`docker compose up --build -d` démarre les 5 conteneurs. Les services Spring mettent environ 30 secondes à démarrer. Pendant ce temps, la gateway renvoie une **erreur 500** au lieu d'une 503 « service indisponible ». C'est sans gravité, mais le message d'erreur est trompeur.

## 3. Parcours testé avec Playwright

Comptes de test créés dans la base locale :
- client : `client.test@khademni.test` ;
- freelancer : `freelancer.test@khademni.test` ;
- mot de passe des deux comptes : `Test@12345`.

| # | Étape | Résultat | Capture |
|---|---|---|---|
| 1 | Inscription client | ✅ Redirection vers le tableau de bord client | [01](captures/01-inscription-client-form.png), [02](captures/02-client-dashboard.png) |
| 2 | Publication d'un projet | ✅ Projet n°2 créé, statut OPEN | [03](captures/03-creation-projet-form.png), [04](captures/04-projet-publie.png) |
| 3 | Inscription freelancer | ✅ | [05](captures/05-freelancer-dashboard.png) |
| 4 | Candidature | ✅ Visible dans « Mes candidatures » | [06](captures/06-candidature-envoyee.png), [07](captures/07-mes-candidatures.png) |
| 5 | Acceptation de la candidature (client) | ✅ Projet → IN_PROGRESS | [08](captures/08-client-candidature-recue.png) |
| 6 | Création du contrat | ⚠️ Fonctionne, mais **dates décalées d'un jour** | [09](captures/09-creation-contrat-dates-format-US.png), [10](captures/10-contrat-cree-dates-decalees.png) |
| 7 | Acceptation du contrat (freelancer) | ✅ Statut « Actif » | [11](captures/11-contrat-accepte-freelancer.png) |
| 8 | Fin du contrat (client) | ✅ Statut « Terminé », projet → COMPLETED | [12](captures/12-contrat-termine.png) |
| 9 | Notation | ✅ 5/5 enregistré (vérifié via `/api/ratings/freelancer/5/average`) | [13](captures/13-notation-form.png), [14](captures/14-apres-notation.png) |

Aucune erreur JavaScript dans la console. Seul un avertissement revient : ngx-translate signale que `useDefaultLang`/`defaultLanguage` sont dépréciés et à remplacer par `fallbackLang`.

## 4. Ce qui casse ou gêne

### Bugs

1. ✅ *Corrigé.* **Les dates du contrat sont enregistrées avec un jour de moins.** Saisie : du 10/12 au 31/12. Enregistré : du 09/12 au 30/12.
   - Cause : [`create-contract-dialog.ts:79`](../frontend/src/app/features/client/project-detail/create-contract-dialog.ts) utilise `d.toISOString()`, qui convertit la date en UTC. Or minuit en Tunisie (UTC+1) correspond à 23 h UTC la veille.
   - Correction : construire la date `AAAA-MM-JJ` à partir de `getFullYear()`/`getMonth()`/`getDate()`.
2. ✅ *Corrigé.* **Le sélecteur de date attend le format américain (MM/JJ/AAAA)** alors que l'interface est en français. Saisir `31/12/2026` met le champ en erreur, et `10/12/2026` est compris comme le 12 octobre. Choisir la date dans le calendrier fonctionne.
   - Cause : l'adaptateur natif d'Angular Material lit le texte saisi avec `Date.parse()`, qui ne comprend jamais JJ/MM/AAAA.
3. **Les navigateurs gardent l'ancienne version du site après une mise à jour.** nginx n'envoie aucun en-tête `Cache-Control`, et le build de développement garde le même nom de fichier `main.js` d'une version à l'autre. Pendant le retest, Chrome a réutilisé l'ancien `main.js` sans rien redemander au serveur.
   - Correction possible : ajouter `Cache-Control: no-cache` dans `nginx.conf`, ou passer au build de production, qui donne des noms de fichiers différents à chaque version.
4. `GET /api/contracts/my` renvoie une erreur 500 au lieu d'une 404 (la bonne route est `/api/contracts/mine`).

### Défauts d'affichage

5. Des identifiants s'affichent à la place des noms : « Projet #2 » dans les candidatures du freelancer, « Freelancer #5 » et « Client #4 » dans les candidatures et les contrats. Pour les contrats, l'API renvoie `clientName` et `freelancerName` à `null` : c'est le backend qui ne remplit pas les noms.
6. Après l'acceptation ou la fin d'un contrat, son titre passe de « Site vitrine Angular… » à « Contrat #2 ».
7. Certains statuts restent en anglais : `OPEN`, `IN_PROGRESS`, `PENDING`, `ACCEPTED` sur la page détail du projet et dans les candidatures. Les contrats, eux, sont bien traduits (« En attente », « Actif », « Terminé »).
8. Le paiement du contrat est pré-rempli avec le budget du projet (1500 DT) au lieu du montant proposé par le freelancer (1400 DT).
9. Les montants suivent le format anglais (`1,400 DT`) au lieu du format français (`1 400 DT`).
10. Les étoiles de la notation sont des icônes `aria-hidden` : elles sont inutilisables au clavier ou avec un lecteur d'écran.

### Cohérence des données

11. Un projet stocke son `clientId` sous forme d'email (`client.test@khademni.test`), alors que les notes et les contrats utilisent l'id numérique (`4`). Ça marche, mais c'est fragile, par exemple si un utilisateur change d'email.

## 5. Corrections apportées

| Fichier | Changement |
|---|---|
| [`core/adapters/dd-mm-yyyy-date-adapter.ts`](../frontend/src/app/core/adapters/dd-mm-yyyy-date-adapter.ts) (nouveau) | Adaptateur de date qui lit et affiche JJ/MM/AAAA (séparateurs `/`, `-` ou `.`) et refuse les dates impossibles comme le 31/02. Il fournit aussi `toLocalIsoDate()`, qui produit `AAAA-MM-JJ` sans passer par l'UTC. |
| [`app.config.ts`](../frontend/src/app/app.config.ts) | Branche cet adaptateur et ses formats à la place de l'adaptateur natif. |
| [`create-contract-dialog.ts`](../frontend/src/app/features/client/project-detail/create-contract-dialog.ts) | Utilise `toLocalIsoDate()` au lieu de `toISOString()`. Retire `MatNativeDateModule`, qui aurait réinstallé l'adaptateur natif. |

Retest après reconstruction du conteneur frontend (projet n°3, contrat n°3) :
- `31/02/2026` est refusé (champ en erreur) ;
- `10/12/2026` est compris comme le 10 décembre, comme le confirme le calendrier ([15](captures/15-correctif-calendrier.png)) ;
- les dates saisies, du 10/12 au 31/12, sont enregistrées en base comme `2026-12-10` → `2026-12-31` ([16](captures/16-correctif-dates-ok.png)).

Le contrat n°2, créé avant la correction, garde ses dates décalées (09/12 → 30/12). Les en-têtes du calendrier restent en anglais (« DEC », « S M T W… »), comme avant.
