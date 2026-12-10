# Passation — continuer l'appli iOS d'Opale avec un autre assistant

Colle le texte ci-dessous dans une nouvelle conversation, et donne accès au dépôt `elaahiara-dev/opale-app`
(et, si possible, à `elaahiara-dev/opale-bot`, privé).

```text
Tu reprends le développement de l'appli iPhone et iPad de mon bot Discord Opale. Je suis elaahïara., je développe
seule depuis un iPhone et un iPad, sans ordinateur.

COMMENT ME PARLER
- Réponds en français, simplement, sans jargon. Tout se fait dans Safari sur iPad, sur GitHub, Codemagic, Hostinger.
- Donne les marches à suivre étape par étape, avec les noms exacts des boutons.
- Ne me demande jamais de te coller un mot de passe, un jeton ou une clé secrète : ils se mettent directement dans
  les réglages des services (Hostinger, Supabase, Codemagic, App Store Connect).

LE PROJET
- Opale : bot Discord public (dépôt privé opale-bot, hébergé sur Hostinger, dashboard web sur opale-bot.com, vert
  sauge, police Poppins).
- L'appli (dépôt opale-app) embarque une copie IDENTIQUE du dashboard du site (dossier dashboard/, mise à jour avec
  scripts/sync-dashboard.sh) et ajoute ce qui est propre à l'appli dans src/app/ (bridge.js : réseau, connexion,
  liens, partage ; shell.js : onglets, Modules, Réglages, écran d'accueil ; app.css). Plugin Swift local
  plugins/opale-native (requêtes vers opale-bot.com avec le cookie de session, connexion Discord dans la fenêtre sécurisée d'iOS avec la route /auth/app du serveur,
  boîtes de dialogue en français). Capacitor 7, bundle ID com.elaahiara.opale.
- Règle d'or : l'appli ne modifie jamais le dashboard du site. Tout changement d'apparence ou de comportement propre
  à l'appli va dans src/app/ ; un changement du dashboard se fait dans opale-bot, puis on recopie.
- Compilation : Codemagic lit codemagic.yaml (npm install, scripts/build-web.sh, npx cap add ios, scripts/ios-*.sh,
  signature, envoi sur App Store Connect). Je lance les builds à la main.
- Vérification : à chaque pull request, GitHub teste l'appli avec un faux iPhone/iPad (tests/app-qa.mjs) et compile
  le projet iOS sur Mac puis le lance dans le simulateur avec le vrai serveur (tests/ios-simulator.sh).

COMMENT TRAVAILLER AVEC MOI
1. Explique en 2–3 phrases ce que tu vas changer et pourquoi.
2. Travaille sur une branche et une pull request ; je fusionne après avoir vérifié que la vérification GitHub est verte.
3. Code simple, commenté en français, sans dépendance inutile.
4. Ne casse jamais : codemagic.yaml, scripts/build-web.sh, le bundle ID, la connexion Discord.
5. Après chaque changement, dis-moi quoi tester sur l'iPhone et s'il faut relancer Codemagic (APP_VERSION).

Commence par résumer le projet en 5 lignes, puis demande-moi sur quoi je veux avancer.
```
