# Règles de travail pour Claude Code

## Git : tout doit être tracé
- Ne jamais travailler directement sur `main`.
- Une branche par tâche, partie de `main` à jour (`git checkout main && git pull`), au nom court et clair.
- Un commit par point logique, avec un message en français qui dit ce qui change.
- Compiler et lancer les tests avant chaque commit.
- Ouvrir une pull request vers `main` à la fin de la tâche, avec un résumé, les vérifications faites et les points restants.
- Ne jamais merger : c'est Amine qui relit et merge.
- Ne jamais faire `git push --force`, ni réécrire l'historique (rebase de branches poussées, amend de commits poussés).
- Si une tâche dépend d'une PR pas encore mergée, le dire en tête de la PR.

## Projet
- Backend : `user-service` (8081), `project-service` (8082), `api-gateway` (8080), Spring Boot 4, PostgreSQL.
- Frontend : Angular dans `frontend/`, servi par nginx sur le port 4200 en Docker.
- Lancer tout : `docker compose up --build -d` (ou `start.bat`).
- Tests : `mvn verify` dans chaque service, `npx ng test --watch=false` dans `frontend/`. La CI GitHub Actions doit rester verte.

## Produit
- Plateforme tunisienne : montants en dinars sans décimales (`4 800 DT`), interface en français et en arabe (droite à gauche).
- Aucun texte en dur dans les templates : tout passe par ngx-translate, avec les mêmes clés dans `fr.json` et `ar.json`.
- Le design suit `docs/design/DESIGN.md` et `docs/design/reference-accueil.html`.
- La feuille de route est dans le doc « Khademni — version finale » (ordre des tâches et lots).
