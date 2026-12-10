# Opale — l'appli iPhone et iPad

L'appli du bot Discord **Opale** : le dashboard d'[opale-bot.com](https://opale-bot.com), complet, dans une vraie appli iOS.
Tout ce qu'on peut faire sur le site se fait dans l'appli (modération, tickets, accueil, rôles, économie, jeux,
publications, équipe… tous les modules), avec en plus :

- une **barre d'onglets** : Accueil, Modération, Tickets, Modules (recherche dans tous les modules), Réglages ;
- la **connexion avec Discord** dans une fenêtre de l'appli, et une session qui reste ouverte (comme sur le site : 30 jours, renouvelés à chaque visite) ;
- le **dernier serveur ouvert** rouvert au lancement ;
- les **exports** (réglages, sauvegardes, réponses de formulaires) proposés avec la feuille de partage d'iOS ;
- les liens du site (ajouter Opale, confidentialité…) ouverts dans Safari sans quitter l'appli ;
- les confirmations en français, de petites vibrations (réglables), un écran d'accueil pour se connecter.

Le site n'est pas modifié : l'appli parle au même serveur, avec les mêmes règles de sécurité.

## Comment c'est construit

| Dossier | Rôle |
| --- | --- |
| `dashboard/` | Copie **identique** du dashboard du site (dossier `public/` du dépôt `opale-bot`). Ne pas modifier à la main : utiliser `scripts/sync-dashboard.sh`. `VERSION.json` indique la version recopiée. |
| `src/app/` | Ce qui est propre à l'appli : `bridge.js` (réseau, connexion, liens, partage, copie), `shell.js` (onglets, Modules, Réglages, écran d'accueil), `app.css`, `config.js`. |
| `plugins/opale-native/` | Plugin natif Swift : requêtes vers opale-bot.com avec le réseau d'iOS (cookie de session gardé sur l'appareil), connexion Discord dans la fenêtre sécurisée d'iOS (code à usage unique + PKCE, route /auth/app du serveur), boîtes de dialogue en français. |
| `scripts/` | `build-web.sh` assemble `www/` (dashboard + appli) ; `ios-*.sh` règlent le projet iOS ; `sync-dashboard.sh` met à jour la copie du dashboard. |
| `codemagic.yaml` | Compilation et envoi sur App Store Connect depuis Codemagic (pas besoin de Mac). |
| `tests/` | Vérifications automatiques (voir plus bas). |

Comment le dashboard parle au serveur depuis l'appli : ses requêtes `/api/…` passent par le plugin natif, qui les envoie
à `https://opale-bot.com` avec le cookie de session et l'origine du site (la protection CSRF du serveur reste la même).
La connexion ouvre `https://opale-bot.com/auth/login` dans une fenêtre de l'appli ; quand Discord a accepté, le
serveur pose la session et le plugin la garde pour l'appli.

## Mettre à jour le dashboard de l'appli

Quand le dashboard du site change (nouvelle version d'Opale), demander à Claude :
« mets à jour le dashboard de l'appli Opale ». Il lance `bash scripts/sync-dashboard.sh /chemin/vers/opale-bot`,
vérifie, ouvre une pull request, puis il suffit de relancer Codemagic avec un nouveau numéro de version
(`APP_VERSION` dans `codemagic.yaml`). Dans Réglages, l'appli signale quand le site a une version plus récente
que celle qu'elle embarque.

## Vérifications automatiques (GitHub)

- **À chaque pull request** : `www/` est construit comme sur Codemagic, puis un faux iPhone et un faux iPad (moteurs
  Safari WebKit et Chromium) parcourent l'appli avec un faux serveur Opale : écran d'accueil, aperçu, Modules et
  recherche, Réglages, connexion, serveur gardé, Modération (avertissement), Tickets (enregistrement, export), liens,
  hors connexion, session expirée, déconnexion. Aperçus d'écrans dans l'artefact `apercus-appli`.
- **Projet iOS, à la demande** (onglet Actions › « Opale (appli iOS) — projet Xcode et simulateur » › Run workflow) :
  le projet Xcode est créé comme sur Codemagic, le code Swift est compilé, puis l'appli est lancée dans le simulateur
  iPhone et iPad avec le **vrai** serveur opale-bot.com. Utile avant un build Codemagic quand le code natif a changé.

En local : `npm install`, `bash scripts/build-web.sh`, puis `node tests/app-qa.mjs`.

## Publier sur l'App Store

Voir [docs/PUBLICATION.md](docs/PUBLICATION.md).

---
Une création d'elaahïara.
