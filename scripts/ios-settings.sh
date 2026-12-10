#!/usr/bin/env bash
# Réglages du projet iOS, juste après « npx cap add ios » : icône, écran de lancement, Info.plist, iOS 15 minimum.
# Utilisé par Codemagic (publication) et par la vérification GitHub sur Mac (compilation et simulateur).
set -euo pipefail
cd "$(dirname "$0")/.."
[ -d ios/App/App ] || { echo "Erreur : projet iOS absent (lancer npx cap add ios)."; exit 1; }

# Icône (1024 × 1024, sans transparence) et écran de lancement.
ICONSET=ios/App/App/Assets.xcassets/AppIcon.appiconset
rm -f "$ICONSET"/*.png
cp assets/icon.png "$ICONSET/AppIcon-1024.png"
cat > "$ICONSET/Contents.json" <<'JSON'
{"images":[{"filename":"AppIcon-1024.png","idiom":"universal","platform":"ios","size":"1024x1024"}],"info":{"author":"xcode","version":1}}
JSON
SPLASH=ios/App/App/Assets.xcassets/Splash.imageset
if [ -d "$SPLASH" ]; then
  for f in "$SPLASH"/*.png; do [ -e "$f" ] && cp assets/splash.png "$f"; done
fi

# Info.plist : appli en français, interface claire (comme le dashboard), pas de chiffrement à déclarer,
# et explications demandées par iOS quand on choisit une image (emoji, sticker, avatar du bot).
PLIST=ios/App/App/Info.plist
plutil -replace ITSAppUsesNonExemptEncryption -bool NO "$PLIST"
plutil -replace CFBundleDevelopmentRegion -string fr "$PLIST"
plutil -replace CFBundleLocalizations -json '["fr"]' "$PLIST"
plutil -replace UIUserInterfaceStyle -string Light "$PLIST"
plutil -replace NSCameraUsageDescription -string "Opale utilise l'appareil photo seulement si tu choisis de prendre une photo, par exemple pour un emoji, un sticker ou l'avatar du bot." "$PLIST"
plutil -replace NSPhotoLibraryUsageDescription -string "Opale ouvre tes photos seulement quand tu choisis une image à envoyer, par exemple pour un emoji, un sticker ou l'avatar du bot." "$PLIST"
plutil -replace NSPhotoLibraryAddUsageDescription -string "Opale enregistre une image dans tes photos seulement si tu le demandes depuis la feuille de partage." "$PLIST"
plutil -lint "$PLIST"

# iOS 15 minimum : les Xcode récents refusent les projets qui visent iOS 14.
perl -pi -e 's/IPHONEOS_DEPLOYMENT_TARGET = 1[0-4]\.0;/IPHONEOS_DEPLOYMENT_TARGET = 15.0;/g' ios/App/App.xcodeproj/project.pbxproj
if [ -f ios/App/Podfile ]; then
  ruby - <<'RUBY'
f = 'ios/App/Podfile'
s = File.read(f)
s.gsub!(/platform :ios, '1[0-4]\.0'/, "platform :ios, '15.0'")
fix = "  installer.pods_project.build_configurations.each { |c| c.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '15.0' }\n" +
      "  installer.pods_project.targets.each { |t| t.build_configurations.each { |c| c.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '15.0' } }\n"
unless s.include?("IPHONEOS_DEPLOYMENT_TARGET'] = '15.0'")
  if s =~ /^\s*assertDeploymentTarget\(installer\)\s*$/
    s.sub!(/^(\s*assertDeploymentTarget\(installer\)[^\n]*\n)/) { $1 + fix }
  elsif s =~ /post_install do \|installer\|[^\n]*\n/
    s.sub!(/(post_install do \|installer\|[^\n]*\n)/) { $1 + fix }
  else
    s << "\npost_install do |installer|\n" + fix + "end\n"
  end
end
File.write(f, s)
puts s
RUBY
fi
grep -h "IPHONEOS_DEPLOYMENT_TARGET" ios/App/App.xcodeproj/project.pbxproj | sort -u
echo "Réglages iOS appliqués."
