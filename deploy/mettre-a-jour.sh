#!/usr/bin/env bash
# Met le site en ligne à jour avec la dernière version de main.
#   ssh -t ubuntu@<ip-du-serveur> sudo /opt/khademni/deploy/mettre-a-jour.sh
set -euo pipefail
cd /opt/khademni
git pull --ff-only
COMPOSE="docker compose -f docker-compose.yml -f docker-compose.prod.yml"
for s in user-service project-service api-gateway frontend; do $COMPOSE build "$s"; done
$COMPOSE up -d
docker image prune -f >/dev/null
echo "Mis à jour."
