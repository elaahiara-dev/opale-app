# Journal des versions

## 1.0.0 — connexion Discord par la fenêtre sécurisée d'iOS

- La connexion avec Discord s'ouvre maintenant dans la fenêtre de connexion sécurisée d'iOS (comme Safari) au lieu
  d'une fenêtre de l'appli : les clés d'accès (passkeys) et l'authentification multi-facteurs de Discord y fonctionnent,
  et la session Discord de Safari est reprise.
- Le serveur rend la session par un code à usage unique (opale://connexion?code=…), que l'appli échange avec son secret
  (PKCE, POST /auth/app). Il faut la version du serveur qui contient cette route (opale-bot, pull request
  « Connexion depuis l'appli iPhone/iPad par la fenêtre sécurisée d'iOS »), redéployée sur Hostinger.

## 1.0.0 — correctif du premier essai TestFlight

- Au lancement, une fenêtre « {"type":"CapacitorCookies.isEnabled"} » s'ouvrait : c'était un message interne de
  Capacitor (il passe par prompt()) intercepté par les boîtes de dialogue en français. Ces messages repartent
  maintenant directement vers Capacitor, sans rien afficher.

## 1.0.0 — première version (décembre 2026)

- Le dashboard d'opale-bot.com (Opale 1.3.1) complet dans l'appli : tous les modules, la modération, les tickets,
  l'équipe, les publications, les sauvegardes.
- Barre d'onglets : Accueil, Modération, Tickets, Modules (recherche dans tous les modules), Réglages.
- Connexion avec Discord dans une fenêtre de l'appli ; session gardée sur l'appareil, renouvelée par le serveur.
- Dernier serveur ouvert rouvert au lancement.
- Exports (réglages, sauvegardes, réponses de formulaires) avec la feuille de partage d'iOS ; liens copiés avec
  l'adresse du site.
- Liens du site et de Discord ouverts dans Safari sans quitter l'appli.
- Boîtes de confirmation en français, vibrations réglables, écran d'accueil pour se connecter ou découvrir sans compte.
- Réglages : compte, serveur, état d'Opale, versions, signalement de bug, contact, confidentialité, conditions.
