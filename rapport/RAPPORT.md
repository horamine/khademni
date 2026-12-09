# État des lieux de Khademni (9 décembre 2026)

Branches : `corrections-etat-des-lieux`, puis `corrections-points-ouverts`. Sections 1 à 5 : premier passage. Section 6 : corrections et nouveau passage complet. Section 6.9 : correction des derniers points ouverts.

## Résumé

- **Compilation** : les 3 services Spring et le frontend Angular compilent. Aucune correction n'a été nécessaire.
- **Docker** : `docker compose up --build` démarre les 5 conteneurs (Postgres, user-service, project-service, api-gateway, frontend).
- **Parcours complet** : il marche de bout en bout, de l'inscription à la notation. La note est bien enregistrée côté serveur.
- **Bugs trouvés** : 1 bug de données (les dates de contrat sont décalées d'un jour), 1 problème de format de date, et plusieurs défauts d'affichage. Aucun ne bloque le parcours.
- **Corrigés sur cette branche** : les deux bugs de date (section 5), puis les points 2 à 6 et 8 et 11 de la liste ci-dessous, la gateway en Spring Boot 4.0.5 et la suppression d'application-service (section 6). Le parcours rejoué après corrections fonctionne de bout en bout.
- **Corrigés ensuite** (branche `corrections-points-ouverts`, section 6.9) : endpoints actuator exposés, icône manquante dans le dialogue de contrat, statuts en anglais, format des montants, accessibilité des étoiles.
- **Encore ouvert** : la suppression de la colonne `projects.legacy_client_email` (section 6.10).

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

`docker compose up --build -d` démarre les 5 conteneurs. Les services Spring mettent environ 30 secondes à démarrer. Pendant ce temps, la gateway renvoie une **erreur 500** au lieu d'une 503 « service indisponible ». C'est sans gravité, mais le message d'erreur est trompeur. ✅ *Corrigé (6.2).*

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
3. ✅ *Corrigé (6.1).* **Les navigateurs gardent l'ancienne version du site après une mise à jour.** nginx n'envoie aucun en-tête `Cache-Control`, et le build de développement garde le même nom de fichier `main.js` d'une version à l'autre. Pendant le retest, Chrome a réutilisé l'ancien `main.js` sans rien redemander au serveur.
   - Correction possible : ajouter `Cache-Control: no-cache` dans `nginx.conf`, ou passer au build de production, qui donne des noms de fichiers différents à chaque version.
4. ✅ *Corrigé (6.2).* `GET /api/contracts/my` renvoie une erreur 500 au lieu d'une 404 (la bonne route est `/api/contracts/mine`).

### Défauts d'affichage

5. ✅ *Corrigé (6.3).* Des identifiants s'affichent à la place des noms : « Projet #2 » dans les candidatures du freelancer, « Freelancer #5 » et « Client #4 » dans les candidatures et les contrats. Pour les contrats, l'API renvoie `clientName` et `freelancerName` à `null` : c'est le backend qui ne remplit pas les noms.
6. ✅ *Corrigé (6.3).* Après l'acceptation ou la fin d'un contrat, son titre passe de « Site vitrine Angular… » à « Contrat #2 ».
7. ✅ *Corrigé (6.9).* Certains statuts restent en anglais : `OPEN`, `IN_PROGRESS`, `PENDING`, `ACCEPTED` sur la page détail du projet et dans les candidatures. Les contrats, eux, sont bien traduits (« En attente », « Actif », « Terminé »).
8. ✅ *Corrigé (6.4).* Le paiement du contrat est pré-rempli avec le budget du projet (1500 DT) au lieu du montant proposé par le freelancer (1400 DT).
9. ✅ *Corrigé (6.9).* Les montants suivent le format anglais (`1,400 DT`) au lieu du format français (`1 400 DT`).
10. ✅ *Corrigé (6.9).* Les étoiles de la notation sont des icônes `aria-hidden` : elles sont inutilisables au clavier ou avec un lecteur d'écran.

### Cohérence des données

11. ✅ *Corrigé (6.5).* Un projet stocke son `clientId` sous forme d'email (`client.test@khademni.test`), alors que les notes et les contrats utilisent l'id numérique (`4`). Ça marche, mais c'est fragile, par exemple si un utilisateur change d'email.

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

## 6. Corrections et nouveau passage

Chaque point fait l'objet d'un commit séparé sur la branche `corrections-etat-des-lieux`.

### 6.1 Cache et build de production (frontend)

- Le Dockerfile utilise maintenant `ng build --configuration production,docker`. Le code est optimisé et les fichiers JS changent de nom à chaque version, par exemple `main-NDX5G3N4.js`.
- La nouvelle configuration `docker` reprend toute la configuration de production, sauf l'adresse de l'API, qui pointe vers `http://localhost:8080`. La configuration `production` pointe en effet vers `https://api.khademni.com`, ce qui ne fonctionnerait pas en local.
- `nginx.conf` envoie `Cache-Control: no-cache` pour `index.html` (et donc pour toutes les routes Angular) ainsi que pour `assets/i18n/*.json`, dont les noms ne changent pas d'une version à l'autre.
- Vérifié : l'en-tête est présent sur `/`, `/login`, `/index.html` et `/assets/i18n/fr.json`. Le bundle contient `localhost:8080` et pas `api.khademni.com`.
- Le bundle initial pèse 917 kB, au-dessus de l'alerte de 500 kB (simple avertissement) mais sous la limite bloquante de 1 MB.

### 6.2 Erreurs 503 et 404

| Requête | Avant | Après |
|---|---|---|
| Service arrêté (`/api/projects/open`) | 500, corps vide | **503** `Service momentanément indisponible…`, avec les en-têtes CORS |
| Route inconnue (`/api/nexiste-pas`) | 404, corps vide | 404 au format JSON habituel |
| Id non numérique (`/api/contracts/my`, `/api/projects/abc`, `/api/users/abc`) | 500 | **404** `Ressource introuvable.` |

Implémentation :
- côté gateway, `GatewayErrorHandler` reconnaît les erreurs de connexion, les noms d'hôte inconnus, les connexions coupées et les délais dépassés ;
- côté services, une valeur non numérique dans le chemin de l'URL donne une 404, et dans un paramètre de requête, une 400.

### 6.3 Noms et titres côté backend

- user-service : nouvelle route `GET /api/users/names?ids=4,5`, qui renvoie `{"4":"Sami Client","5":"Lina Freelance"}`.
- project-service : `UserNameClient` appelle cette route avec le JWT de la requête en cours, une seule fois par liste.
  - Contrats : `projectTitle`, `clientName` et `freelancerName` sont remplis dans toutes les réponses, y compris après une acceptation, une fin ou une annulation. Le titre ne devient donc plus « Contrat #2 ».
  - Candidatures : deux champs `projectTitle` et `freelancerName`, calculés à la lecture et non stockés.
- Si le user-service est arrêté, les listes se chargent quand même, sans les noms (vérifié). Le frontend retombe alors sur « Client #4 ».

### 6.4 Montant du contrat

Le dialogue pré-remplit le paiement avec le `proposedBudget` de la candidature, et le backend applique le même ordre de repli. Vérifié : 2600 DT proposés pour un projet à 3000 DT, et c'est 2600 qui est pré-rempli ([v2-05](captures/v2-05-contrat-montant-propose.png)).

### 6.5 `clientId` des projets en id numérique

- `Project.clientId` devient un `Long`. Les comparaisons de propriétaire utilisent l'id du JWT, et `GET /api/projects/client/{clientId}` prend maintenant un id (README mis à jour).
- La migration s'exécute automatiquement au démarrage du project-service :
  1. **Schéma**, avant Hibernate, puisque `ddl-auto=update` ne change jamais le type d'une colonne : `client_id` (varchar) est renommée en `legacy_client_email`, puis une nouvelle colonne `client_id` (bigint) est créée.
  2. **Données**, en arrière-plan : les emails sont convertis en ids via `POST /api/users/ids-by-email`. Cette route du user-service est réservée au rôle `SERVICE`, et le project-service s'authentifie avec un jeton d'une minute signé par le secret JWT déjà partagé entre les deux services. En cas d'échec, il réessaie toutes les 20 secondes (30 fois au plus).
- Résultat sur la base locale : les projets 1, 2 et 3 sont liés aux clients 3, 4 et 4. Les emails restent dans `legacy_client_email`, et une copie de la base avant migration a été faite. Un redémarrage ne relance rien. Un client classique reçoit 403 sur `ids-by-email`.
- Un projet dont l'email ne correspond plus à aucun compte garde `client_id = null` (seul un administrateur peut alors le gérer), et le cas est journalisé.

### 6.6 api-gateway en Spring Boot 4.0.5

C'est compatible, moyennant trois changements :
- Spring Cloud 2023.0.1 passe à **2025.1.5**, la série prévue pour Boot 4.0, avec Gateway 5.0.5 ;
- le starter `spring-cloud-starter-gateway` n'existe plus en Gateway 5 : il est remplacé par `spring-cloud-starter-gateway-server-webflux` ;
- les routes et la configuration CORS passent sous le préfixe `spring.cloud.gateway.server.webflux`.

Vérifié : routage vers les deux services, pré-requête CORS depuis `localhost:4200`, erreurs 404 et 503.

### 6.7 application-service

Le dossier a été supprimé en local. Il ne contenait que des fichiers ignorés par Git, donc rien de suivi. `init-db.sql` ne crée plus la base `application_db`, qui ne servait plus. Le vieux conteneur orphelin `application-service` (arrêté) est toujours là : `docker compose up -d --remove-orphans` le supprime.

### 6.8 Nouveau passage complet

Tout a été reconstruit sans cache (`docker compose build --no-cache`), ce qui recompile les 3 services Spring et le frontend, puis le parcours a été rejoué avec deux nouveaux comptes (`client2.test@khademni.test` et `freelancer2.test@khademni.test`, mot de passe `Test@12345`).

| # | Étape | Résultat | Capture |
|---|---|---|---|
| 1 | Inscription client | ✅ | [v2-01](captures/v2-01-client-inscrit.png) |
| 2 | Publication du projet n°4 | ✅ `client_id = 6` (numérique) en base | [v2-02](captures/v2-02-projet-publie.png) |
| 3 | Inscription freelancer et candidature | ✅ « Mes candidatures » affiche le titre du projet | [v2-03](captures/v2-03-candidature-titre-projet.png) |
| 4 | Acceptation de la candidature | ✅ « Karim Freelance » au lieu de « Freelancer #7 » | [v2-04](captures/v2-04-candidature-nom-freelancer.png) |
| 5 | Création du contrat | ✅ 2600 DT pré-remplis, dates du 15/12/2026 au 31/01/2027 enregistrées telles quelles | [v2-05](captures/v2-05-contrat-montant-propose.png), [v2-06](captures/v2-06-contrat-client.png) |
| 6 | Acceptation du contrat | ✅ Le titre du projet et « Yasmine Client » restent affichés | [v2-07](captures/v2-07-contrat-accepte-titre-garde.png) |
| 7 | Fin du contrat | ✅ Contrat COMPLETED, projet COMPLETED | [v2-08](captures/v2-08-contrat-termine.png) |
| 8 | Notation | ✅ 4/5 enregistré (`averageScore 4.0`) | [v2-09](captures/v2-09-apres-notation.png) |

Aucune erreur dans la console du navigateur.

Les tests automatiques des services (`contextLoads`) n'ont pas été lancés. Les Dockerfiles compilent avec `-DskipTests`, et ces tests ont besoin d'une base PostgreSQL.

### 6.9 Derniers points corrigés

Branche `corrections-points-ouverts`, un commit par point. Vérifié avec `docker compose up --build -d`, `ng build --configuration production,docker` et un passage Playwright avec les comptes `client2.test` et `freelancer2.test` (projet n°5, contrat n°5).

| Point | Correction | Vérification | Capture |
|---|---|---|---|
| Actuator de la gateway | `management.endpoints.web.exposure.include: health` | `/actuator/health` → 200 ; `/actuator/env`, `beans`, `mappings`, `configprops` → 404 | — |
| Icône du dialogue de contrat | `MatIconModule` importé dans `create-contract-dialog.ts` | L'icône s'affiche devant le montant, plus de texte `monetization_on` | [v3-03](captures/v3-03-dialogue-contrat-icone.png) |
| Statuts en anglais | Les statuts passent par ngx-translate : `STATUS.*` pour les projets, `APPLICATIONS.*` pour les candidatures (accordé au féminin). Pages : détail et liste des projets, tableau de bord client, candidatures et tableau de bord freelancer. Le filtre de statut de « Mes projets » est traduit aussi. | « Ouvert », « En attente », puis « En cours » et « Acceptée » ; « مقبول » en arabe | [v3-01](captures/v3-01-detail-projet-statuts-montants.png), [v3-02](captures/v3-02-candidature-acceptee.png), [v3-05](captures/v3-05-candidatures-freelancer.png) |
| Format des montants | Nouveau pipe `amount` (`shared/pipes/amount.pipe.ts`, basé sur `Intl.NumberFormat`) qui suit la langue active. Il remplace `number:'1.0-0'` sur les 10 pages qui affichent des DT. | `4 800 DT`, `4 350 DT` en français ; `4.350 DT` en arabe | [v3-01](captures/v3-01-detail-projet-statuts-montants.png), [v3-06](captures/v3-06-candidatures-arabe.png) |
| Étoiles de notation | En mode éditable, chaque étoile est un `<button>` avec `aria-label` (« 4 étoiles sur 5 ») et `aria-pressed`, dans un groupe « Note sur 5 ». La note affichée est annoncée à chaque changement (`aria-live`). En lecture seule (profil), les étoiles forment une seule image « Note : 4,5 sur 5 ». Libellés en français et en arabe. | Au clavier seul : Tab puis Entrée donne 4/5, Tab puis Espace donne 5/5, `aria-pressed` suit la note, le focus est visible. La note 5 est enregistrée (`averageScore 4.5` sur 2 notes). | [v3-04](captures/v3-04-notation-clavier.png) |

Aucune erreur dans la console du navigateur. L'avertissement de ngx-translate sur `defaultLanguage` est toujours là.

### 6.10 Encore ouvert

- La colonne `projects.legacy_client_email` peut être supprimée une fois la migration confirmée en production.
