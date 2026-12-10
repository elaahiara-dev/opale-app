#!/usr/bin/env bash
# Lance l'appli compilée dans le simulateur iOS (iPhone puis iPad), avec le vrai serveur d'Opale (opale-bot.com),
# vérifie que le pont natif fonctionne (requêtes, état du serveur, écran d'accueil) et prend des aperçus.
# Usage (vérification GitHub sur Mac) : bash tests/ios-simulator.sh   →  aperçus dans shots-ios/
set -euo pipefail
cd "$(dirname "$0")/.."
APP=$(find build/Build/Products -type d -name "App.app" -path "*iphonesimulator*" | head -n 1)
[ -n "$APP" ] || { echo "Erreur : App.app introuvable (compiler d'abord pour le simulateur)."; exit 1; }
BUNDLE=$(/usr/libexec/PlistBuddy -c "Print :CFBundleIdentifier" "$APP/Info.plist")
mkdir -p shots-ios

# Choisit un simulateur disponible : le nom voulu sur l'iOS le plus récent, sinon le premier de la famille.
pick() {
  xcrun simctl list devices available -j | python3 -c '
import json, re, sys
want, family = sys.argv[1], sys.argv[2]
runtimes = json.load(sys.stdin)["devices"]
def ver(k):
    m = re.search(r"iOS-(\d+)-(\d+)", k)
    return (int(m.group(1)), int(m.group(2))) if m else (0, 0)
fallback = None
for key in sorted((k for k in runtimes if "iOS" in k), key=ver, reverse=True):
    for d in runtimes[key]:
        if d["name"] == want:
            print(d["udid"]); sys.exit(0)
        if fallback is None and d["name"].startswith(family):
            fallback = d["udid"]
if fallback: print(fallback); sys.exit(0)
sys.exit(1)
' "$1" "$2"
}

# Vérification lue dans la console de l'appli (Capacitor recopie console.log du dashboard).
QA="setTimeout(async()=>{let h=null;try{h=await (await fetch('/health')).json()}catch(e){h={erreur:String(e)}}const s=(typeof state!=='undefined'&&state)||{};console.log('OPALE_QA '+JSON.stringify({natif:!!(window.OpaleApp&&OpaleApp.native),onglets:!!document.querySelector('.oa-tabs'),accueil:!document.querySelector('#oaWelcome').hidden,session:s.session?{configured:s.session.configured,user:!!s.session.user}:null,erreur:s.error||'',sante:h&&{state:h.state,version:h.version}}))},9000)"

run_device() {
  local name=$1 family=$2 label=$3 udid
  udid=$(pick "$name" "$family") || { echo "Aucun simulateur $family disponible."; exit 1; }
  echo "== $label : $name ($udid)"
  xcrun simctl boot "$udid" 2>/dev/null || true
  xcrun simctl bootstatus "$udid" -b >/dev/null
  xcrun simctl ui "$udid" appearance light 2>/dev/null || true
  xcrun simctl status_bar "$udid" override --time "9:41" --batteryState charged --batteryLevel 100 --cellularMode active --cellularBars 4 --wifiBars 3 2>/dev/null || true
  xcrun simctl install "$udid" "$APP"
  local container index
  container=$(xcrun simctl get_app_container "$udid" "$BUNDLE" app)
  index="$container/public/index.html"
  cp "$index" "/tmp/opale-index-$label.html"

  # shoot <nom> <script ajouté à la page pour ce lancement> <attente en secondes>
  shoot() {
    cp "/tmp/opale-index-$label.html" "$index"
    if [ -n "$2" ]; then SCRIPT="$2" perl -0pi -e 's#</body>#<script>$ENV{SCRIPT}</script></body>#' "$index"; fi
    xcrun simctl terminate "$udid" "$BUNDLE" 2>/dev/null || true
    xcrun simctl launch --console-pty "$udid" "$BUNDLE" > "shots-ios/$label-$1.log" 2>&1 &
    local pid=$!
    sleep "$3"
    xcrun simctl io "$udid" screenshot "shots-ios/$label-$1.png" >/dev/null
    kill "$pid" 2>/dev/null || true
    wait "$pid" 2>/dev/null || true
  }

  shoot 1-accueil "$QA" 14
  local line
  line=$(grep -a -o "OPALE_QA {.*}" "shots-ios/$label-1-accueil.log" | tail -n 1 || true)
  echo "$line"
  [ -n "$line" ] || { echo "Erreur : pas de rapport de l'appli (console)."; tail -n 40 "shots-ios/$label-1-accueil.log"; exit 1; }
  echo "${line#OPALE_QA }" | python3 -c '
import json, sys
r = json.load(sys.stdin)
problems = []
if not r.get("natif"): problems.append("pont natif absent")
if not r.get("onglets"): problems.append("barre d onglets absente")
if not r.get("session") or r["session"].get("configured") is not True: problems.append("session non lue sur opale-bot.com")
if r.get("erreur"): problems.append("erreur du dashboard : " + r["erreur"])
if not r.get("accueil"): problems.append("écran d accueil non affiché")
if not (r.get("sante") or {}).get("state"): problems.append("état du serveur non lu")
if problems:
    print("Erreur : " + " ; ".join(problems)); sys.exit(1)
print("Appli OK : pont natif, session lue sur opale-bot.com, écran d accueil, état du serveur " + r["sante"]["state"] + " (v" + str(r["sante"].get("version")) + ").")
'
  shoot 2-apercu "sessionStorage.setItem('oa-preview','1')" 12
  shoot 3-modules "sessionStorage.setItem('oa-preview','1');addEventListener('load',()=>setTimeout(()=>document.querySelector('.oa-tab[data-tab=modules]').click(),3000))" 13
  shoot 4-reglages "sessionStorage.setItem('oa-preview','1');addEventListener('load',()=>setTimeout(()=>document.querySelector('.oa-tab[data-tab=settings]').click(),3000))" 15
  cp "/tmp/opale-index-$label.html" "$index"
  xcrun simctl terminate "$udid" "$BUNDLE" 2>/dev/null || true
  xcrun simctl shutdown "$udid" 2>/dev/null || true
}

run_device "iPhone 16 Pro" "iPhone" iphone
run_device "iPad Pro 13-inch (M4)" "iPad" ipad
ls -la shots-ios
