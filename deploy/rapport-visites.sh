#!/usr/bin/env bash
# Rapport des visites de khademni.net, tiré du journal de nginx (depuis le dernier démarrage du site).
#   ssh -t ubuntu@<ip> sudo /opt/khademni/deploy/rapport-visites.sh
#   scp ubuntu@<ip>:/tmp/visites.html .
# Ouvre ensuite visites.html dans ton navigateur.
set -euo pipefail

SORTIE=/tmp/visites.html
# Format nginx « main » : la vraie IP du visiteur est la dernière valeur (X-Forwarded-For posé par Caddy).
FORMAT='%^ %^ %^ [%d:%t %^] "%r" %s %b "%R" "%u" "%h"'

docker logs frontend 2>/dev/null \
  | grep -v -E '"(GET|HEAD) /(api|ws)' \
  | docker run --rm -i allinurl/goaccess - \
      --log-format="$FORMAT" --date-format='%d/%b/%Y' --time-format='%T' \
      --ignore-crawlers --html-report-title='Khademni — visites' -o html \
  > "$SORTIE"
chmod 644 "$SORTIE"
echo "Rapport créé : $SORTIE"
echo "Sur ton PC :  scp ubuntu@$(hostname -I | awk '{print $1}'):$SORTIE ."
