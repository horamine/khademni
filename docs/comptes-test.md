# Comptes de test (développement local uniquement)

Ces comptes n'existent que dans la base PostgreSQL locale (Docker). Ne jamais réutiliser
ces mots de passe ailleurs, ni sur un serveur en ligne.

Site : http://localhost:4200

## Comptes au mot de passe connu

| Rôle | Nom affiché | E-mail | Mot de passe | Remarques |
|---|---|---|---|---|
| Admin | Admin | `admin@khademni.com` | `Admin@123` | Créé au démarrage (`DEFAULT_ADMIN_EMAIL` / `DEFAULT_ADMIN_PASSWORD`). Peut examiner les dossiers. |
| Entreprise | Sami Client | `client.test@khademni.test` | `Test@12345` | Propriétaire du projet n° 19 « Test Claude : landing page restaurant Sousse » ; a invité Ines Gharbi (n° 34). |
| Entreprise | Yasmine Client | `client2.test@khademni.test` | `Test@12345` | |
| Freelance (fondateur) | — | `freelancer.test@khademni.test` | `Test@12345` | Membre fondateur : peut postuler, ne peut pas examiner. |
| Freelance (fondateur) | — | `freelancer2.test@khademni.test` | `Test@12345` | |
| Freelance (candidate) | Salma Testeuse | `salma.claude@khademni.test` | `Test@12345` | Créée le 14/12/2026. Dossier n° 4 (Développeur front-end, promotion Djerba) : examinateurs Admin + Ines Gharbi, avis de l'admin envoyé (Admettre), avis d'Ines en attente. |

## Comptes créés par les tests automatiques (mot de passe inconnu)

Créés par Claude Code pendant les parcours Playwright ou en SQL. Leur mot de passe n'a pas
été noté : pour les utiliser, il faut un jeu de données de démo avec des mots de passe connus.

| Nom | E-mail | Statut |
|---|---|---|
| Ines Gharbi (n° 34) | `ines.e2e@khademni.test` | Membre admise, front-end, examinatrice possible |
| Mehdi Jaziri (n° 33) | `mehdi.e2e@khademni.test` | Membre admis, front-end, examinateur possible |
| Yasmine Trabelsi (n° 31) | `yasmine.e2e@khademni.test` | Membre admise (KH-2026-0036) |
| Karim Ben Salah (n° 32) | `karim.e2e@khademni.test` | Dossier « Pas encore » |
| Ines, Mehdi, Yasmine | `*.mxhoy7fm@khademni.test` | Comptes de tests plus anciens |

## Comptes des parcours guidés (branche guide-et-portfolio)

Créés le 15/12/2026 par la vérification Playwright du guide en bulles, mot de passe `Test@12345`.
Guides déjà vus (mémorisés côté serveur), portfolios vides.

| Rôle | Langue | E-mail |
|---|---|---|
| Freelance (Nour Guide) | FR | `guide.fr.freelance.mxp2dq9r@khademni.test` |
| Entreprise (Atelier Guide) | FR | `guide.fr.entreprise.mxp2dq9r@khademni.test` |
| Freelance (Nour Guide) | AR | `guide.ar.freelance.mxp2dq9r@khademni.test` |
| Entreprise (Atelier Guide) | AR | `guide.ar.entreprise.mxp2dq9r@khademni.test` |
