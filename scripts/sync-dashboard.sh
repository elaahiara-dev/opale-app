#!/usr/bin/env bash
# Recopie le dashboard web d'Opale (dossier public/ du dépôt opale-bot) dans dashboard/, sans le modifier.
# L'appli l'utilise tel quel : tout ce qui est propre à l'appli est dans src/app/.
# Usage : bash scripts/sync-dashboard.sh /chemin/vers/opale-bot
set -euo pipefail
cd "$(dirname "$0")/.."
BOT="${1:-../opale-bot}"
[ -f "$BOT/public/index.html" ] && [ -f "$BOT/package.json" ] || { echo "Erreur : dépôt opale-bot introuvable ($BOT)."; exit 1; }
rm -rf dashboard && mkdir dashboard
cp -R "$BOT/public/." dashboard/
VERSION=$(node -p "require('$BOT/package.json').version")
COMMIT=$(git -C "$BOT" rev-parse --short HEAD 2>/dev/null || echo "inconnu")
printf '{"version":"%s","commit":"%s","date":"%s"}\n' "$VERSION" "$COMMIT" "$(date -u +%Y-%m-%d)" > dashboard/VERSION.json
echo "Dashboard $VERSION ($COMMIT) recopié dans dashboard/."
