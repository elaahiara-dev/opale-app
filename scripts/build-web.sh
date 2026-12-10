#!/usr/bin/env bash
# Prépare www/ (ce que l'appli iOS affiche) : le dashboard d'Opale tel qu'il est sur le site (dossier dashboard/)
# + l'habillage de l'appli (src/app/). Utilisé par Codemagic et par la vérification GitHub.
# Il faut avoir lancé « npm install » avant (pour capacitor.js), sauf pour un simple aperçu dans un navigateur.
set -euo pipefail
cd "$(dirname "$0")/.."
APP_VERSION="${APP_VERSION:-$(node -p "require('./package.json').version")}"
BUILD_NUMBER="${BUILD_NUMBER:-0}"
DASH_VERSION=$(node -p "require('./dashboard/VERSION.json').version")

rm -rf www && mkdir -p www/app www/licences
cp -R dashboard/. www/
cp src/app/config.js src/app/bridge.js src/app/shell.js src/app/app.css www/app/
perl -pi -e "s#version: \"[^\"]*\"#version: \"$APP_VERSION\"#; s#build: \"[^\"]*\"#build: \"$BUILD_NUMBER\"#; s#__DASHBOARD_VERSION__#$DASH_VERSION#" www/app/config.js
# Version affichée en bas du menu (sur le site, c'est le serveur qui la remplace).
perl -pi -e "s#__OPALE_VERSION__#$DASH_VERSION#g" www/index.html

# Pont natif Capacitor.
if [ -f node_modules/@capacitor/core/dist/capacitor.js ]; then
  cp node_modules/@capacitor/core/dist/capacitor.js www/capacitor.js
elif [ "${REQUIRE_CAPACITOR:-0}" = "1" ]; then
  echo "Erreur : node_modules/@capacitor/core/dist/capacitor.js introuvable (lancer npm install)."; exit 1
else
  echo "Aperçu navigateur : capacitor.js absent, l'appli fonctionnera sans les fonctions de l'iPhone."
  printf '/* Aperçu navigateur : pas de pont natif. */\n' > www/capacitor.js
fi

# Habillage injecté dans la page du dashboard, sans toucher à ses fichiers d'origine :
# - avant ses scripts : styles de l'appli, Capacitor, réglages et pont (réseau, connexion, liens, partage) ;
# - après app.js : barre d'onglets, Modules, Réglages, écran d'accueil ;
# - pas de zoom à deux doigts, comme dans une appli.
perl -0pi -e 's#(<script defer src="/builder\.js"></script>)#<link rel="stylesheet" href="/app/app.css"><script src="/capacitor.js"></script><script src="/app/config.js"></script><script src="/app/bridge.js"></script>$1#; s#(<script defer src="/app\.js"></script>)#$1<script defer src="/app/shell.js"></script>#; s#content="width=device-width,initial-scale=1,viewport-fit=cover"#content="width=device-width,initial-scale=1,viewport-fit=cover,maximum-scale=1,user-scalable=no"#' www/index.html

grep -q '/app/bridge.js' www/index.html || { echo "Erreur : pont de l'appli non ajouté (index.html du dashboard modifié ?)."; exit 1; }
grep -q '/app/shell.js' www/index.html || { echo "Erreur : habillage de l'appli non ajouté."; exit 1; }
grep -q 'user-scalable=no' www/index.html || { echo "Erreur : réglage d'affichage non ajouté."; exit 1; }
grep -q '__OPALE_VERSION__\|__DASHBOARD_VERSION__' www/index.html www/app/config.js && { echo "Erreur : version non remplacée."; exit 1; }
# Le pont doit être chargé avant le premier script du dashboard, et l'habillage après app.js.
node -e '
const h=require("fs").readFileSync("www/index.html","utf8");
const i=s=>h.indexOf(s);
if(!(i("/app/bridge.js")<i("/builder.js")&&i("/app.js\"")<i("/app/shell.js")&&i("/capacitor.js")<i("/app/bridge.js")))process.exit(1);
' || { echo "Erreur : ordre des scripts incorrect."; exit 1; }

# Textes des licences des logiciels libres embarqués.
cp dashboard/fonts/LICENCE.txt www/licences/poppins-licence.txt 2>/dev/null || true
for pkg in @capacitor/core @capacitor/ios @capacitor/browser @capacitor/clipboard @capacitor/filesystem @capacitor/haptics @capacitor/share; do
  for lic in LICENSE LICENSE.md LICENSE.txt; do
    if [ -f "node_modules/$pkg/$lic" ]; then cp "node_modules/$pkg/$lic" "www/licences/$(echo "$pkg" | tr '/@' '-_')-licence.txt"; break; fi
  done
done
echo "www/ prêt : appli $APP_VERSION ($BUILD_NUMBER), dashboard $DASH_VERSION."
