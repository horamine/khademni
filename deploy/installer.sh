#!/usr/bin/env bash
# Installe Khademni sur un serveur Ubuntu 24.04 neuf (Hetzner ou autre).
# À lancer une seule fois, connecté en root :
#   curl -fsSL https://raw.githubusercontent.com/horamine/khademni/main/deploy/installer.sh | bash
set -euo pipefail

DOSSIER=/opt/khademni
DEPOT=https://github.com/horamine/khademni.git

echo "==> 1/6 Mise à jour du système"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq && apt-get upgrade -y -qq
apt-get install -y -qq git curl ufw openssl

echo "==> 2/6 Mémoire d'appoint (swap 2 Go) pour compiler les services Java"
if ! swapon --show | grep -q swapfile; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "==> 3/6 Pare-feu : seulement SSH, HTTP et HTTPS"
ufw allow OpenSSH >/dev/null && ufw allow 80/tcp >/dev/null && ufw allow 443/tcp >/dev/null
ufw --force enable >/dev/null

echo "==> 4/6 Docker"
if ! command -v docker >/dev/null; then
  curl -fsSL https://get.docker.com | sh >/dev/null
fi

echo "==> 5/6 Code de Khademni"
if [ -d "$DOSSIER/.git" ]; then
  git -C "$DOSSIER" pull --ff-only
else
  git clone "$DEPOT" "$DOSSIER"
fi
cd "$DOSSIER"

if [ ! -f .env ]; then
  echo
  read -rp "Ton nom de domaine (ex. khademni.tn) : " DOMAIN </dev/tty
  read -rp "E-mail du compte admin : " ADMIN_EMAIL </dev/tty
  ADMIN_PASSWORD=$(openssl rand -base64 18 | tr -d '/+=' | cut -c1-20)
  cat > .env <<EOT
DOMAIN=$DOMAIN
ADMIN_EMAIL=$ADMIN_EMAIL
ADMIN_PASSWORD=$ADMIN_PASSWORD
POSTGRES_PASSWORD=$(openssl rand -hex 24)
JWT_SECRET=$(openssl rand -hex 32)
EOT
  chmod 600 .env
  echo
  echo "Mot de passe admin généré : $ADMIN_PASSWORD"
  echo "Note-le dans ton gestionnaire de mots de passe. Il reste aussi dans $DOSSIER/.env"
fi

echo "==> 6/6 Construction et démarrage (10 à 20 minutes la première fois)"
COMPOSE="docker compose -f docker-compose.yml -f docker-compose.prod.yml"
# Un service à la fois : moins de mémoire pendant la compilation
for s in user-service project-service api-gateway frontend; do $COMPOSE build "$s"; done
$COMPOSE up -d

echo
echo "C'est en ligne. Ouvre https://$(grep ^DOMAIN= .env | cut -d= -f2) dans 2 à 3 minutes,"
echo "le temps que Caddy obtienne le certificat HTTPS."
