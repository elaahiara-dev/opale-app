#!/usr/bin/env bash
# Cycle de vie UIScene (obligatoire avec Xcode 27 et iOS 27) : sans scène, une appli compilée avec Xcode 27
# se ferme dès son ouverture sur iOS 27. Sans effet si le projet Capacitor l'a déjà.
# Utilisé par Codemagic et par la vérification GitHub sur Mac.
set -euo pipefail
cd "$(dirname "$0")/.."
APPDIR=ios/App/App
PLIST=$APPDIR/Info.plist
if [ -f "$APPDIR/SceneDelegate.swift" ] && plutil -extract UIApplicationSceneManifest xml1 -o - "$PLIST" >/dev/null 2>&1; then
  echo "Le projet iOS utilise déjà le cycle de vie UIScene."
else
  cat > "$APPDIR/SceneDelegate.swift" <<'SWIFT'
import UIKit

// La fenêtre et l'écran Capacitor sont créés par le storyboard Main (voir Info.plist).
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
}
SWIFT
  plutil -replace UIApplicationSceneManifest -json '{"UIApplicationSupportsMultipleScenes":false,"UISceneConfigurations":{"UIWindowSceneSessionRoleApplication":[{"UISceneConfigurationName":"Default Configuration","UISceneDelegateClassName":"$(PRODUCT_MODULE_NAME).SceneDelegate","UISceneStoryboardFile":"Main"}]}}' "$PLIST"
  ruby -e "require 'xcodeproj'" 2>/dev/null || gem install xcodeproj --no-document
  ruby <<'RUBY'
require 'xcodeproj'
proj = Xcodeproj::Project.open('ios/App/App.xcodeproj')
target = proj.targets.find { |t| t.name == 'App' }
already = target.source_build_phase.files_references.compact.any? { |f| f.path.to_s.end_with?('SceneDelegate.swift') }
unless already
  group = proj.main_group.children.find { |g| g.isa == 'PBXGroup' && (g.path == 'App' || g.name == 'App') }
  ref = group ? group.new_reference('SceneDelegate.swift') : proj.main_group.new_reference('App/SceneDelegate.swift')
  target.add_file_references([ref])
  proj.save
end
puts 'SceneDelegate.swift ajouté au projet.'
RUBY
fi
plutil -extract UIApplicationSceneManifest xml1 -o - "$PLIST"
grep -c "SceneDelegate.swift" ios/App/App.xcodeproj/project.pbxproj
