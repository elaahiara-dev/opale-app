require 'json'

package = JSON.parse(File.read(File.join(__dir__, 'package.json')))

Pod::Spec.new do |s|
  s.name = 'OpaleNative'
  s.version = package['version']
  s.summary = 'Opale native bridge: network requests, Discord sign-in, French dialogs (Capacitor 7)'
  s.license = package['license']
  s.homepage = 'https://opale-bot.com'
  s.author = 'elaahiara'
  s.source = { :git => 'https://opale-bot.com', :tag => s.version.to_s }
  s.source_files = 'ios/Plugin/**/*.{swift,h,m}'
  s.ios.deployment_target = '14.0'
  s.dependency 'Capacitor'
  s.frameworks = 'WebKit', 'AuthenticationServices', 'CryptoKit', 'Security'
  s.swift_version = '5.1'
end
