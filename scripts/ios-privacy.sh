#!/usr/bin/env bash
# Manifeste de confidentialité Apple (PrivacyInfo.xcprivacy) : pas de pistage ; API « UserDefaults » déclarée
# (utilisée par Capacitor). Utilisé par Codemagic.
set -euo pipefail
cd "$(dirname "$0")/.."
PB=/usr/libexec/PlistBuddy
PI=$(find ios/App -name PrivacyInfo.xcprivacy -not -path "*/Pods/*" -not -path "*/build/*" | head -n 1)
if [ -z "$PI" ]; then
  PI=ios/App/App/PrivacyInfo.xcprivacy
  cat > "$PI" <<'XML'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>NSPrivacyTracking</key>
  <false/>
  <key>NSPrivacyTrackingDomains</key>
  <array/>
  <key>NSPrivacyCollectedDataTypes</key>
  <array/>
  <key>NSPrivacyAccessedAPITypes</key>
  <array>
    <dict>
      <key>NSPrivacyAccessedAPIType</key>
      <string>NSPrivacyAccessedAPICategoryUserDefaults</string>
      <key>NSPrivacyAccessedAPITypeReasons</key>
      <array>
        <string>CA92.1</string>
      </array>
    </dict>
  </array>
</dict>
</plist>
XML
  ruby -e "require 'xcodeproj'" 2>/dev/null || gem install xcodeproj --no-document
  ruby <<'RUBY'
require 'xcodeproj'
proj = Xcodeproj::Project.open('ios/App/App.xcodeproj')
target = proj.targets.find { |t| t.name == 'App' }
already = target.resources_build_phase.files_references.compact.any? { |f| f.path.to_s.end_with?('PrivacyInfo.xcprivacy') }
unless already
  group = proj.main_group.children.find { |g| g.isa == 'PBXGroup' && (g.path == 'App' || g.name == 'App') }
  ref = group ? group.new_reference('PrivacyInfo.xcprivacy') : proj.main_group.new_reference('App/PrivacyInfo.xcprivacy')
  target.add_resources([ref])
  proj.save
end
puts 'PrivacyInfo.xcprivacy ajouté au projet.'
RUBY
elif ! grep -q NSPrivacyAccessedAPICategoryUserDefaults "$PI"; then
  $PB -c "Print :NSPrivacyAccessedAPITypes" "$PI" >/dev/null 2>&1 || $PB -c "Add :NSPrivacyAccessedAPITypes array" "$PI"
  n=$($PB -c "Print :NSPrivacyAccessedAPITypes" "$PI" | grep -c "NSPrivacyAccessedAPIType = " || true)
  $PB -c "Add :NSPrivacyAccessedAPITypes:$n dict" "$PI"
  $PB -c "Add :NSPrivacyAccessedAPITypes:$n:NSPrivacyAccessedAPIType string NSPrivacyAccessedAPICategoryUserDefaults" "$PI"
  $PB -c "Add :NSPrivacyAccessedAPITypes:$n:NSPrivacyAccessedAPITypeReasons array" "$PI"
  $PB -c "Add :NSPrivacyAccessedAPITypes:$n:NSPrivacyAccessedAPITypeReasons:0 string CA92.1" "$PI"
  echo "Déclaration UserDefaults ajoutée à $PI."
else
  echo "Manifeste déjà complet : $PI"
fi
