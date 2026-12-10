# Publier Opale sur l'App Store

Tout se fait depuis l'iPad ou l'iPhone (Safari), sans Mac. Les mots de passe et clés se mettent uniquement dans les
réglages des services (Apple, Codemagic), jamais dans le code ni dans une conversation.

## 1. Apple Developer : l'identifiant et le profil de l'appli (une seule fois)

Sur [developer.apple.com/account](https://developer.apple.com/account), rubrique **Certificates, Identifiers & Profiles** :

1. **Identifiers** › **+** › **App IDs** › **Continue** › **App** › **Continue**. Description : `Opale`.
   Bundle ID : **Explicit**, `com.elaahiara.opale`. Aucune option à cocher › **Continue** › **Register**.
2. **Profiles** › **+** › dans « Distribution », **App Store Connect** › **Continue** › App ID `com.elaahiara.opale`
   › **Continue** › ton certificat de distribution (le même que pour Petit Nid) › **Continue** › nom
   `Opale App Store` › **Generate**.

## 2. App Store Connect : la fiche de l'appli (une seule fois)

1. [appstoreconnect.apple.com](https://appstoreconnect.apple.com) › **Apps** › **+** › **Nouvelle app**.
2. Plateforme **iOS**, nom **Opale**, langue principale **Français**, identifiant de lot `com.elaahiara.opale`,
   SKU `opale-ios`, accès complet › **Créer**. Si « Opale » est déjà pris, éviter le mot « Discord » dans le nom
   (marque de Discord : Apple peut refuser l'appli, règle 5.2.1) ; par exemple « Opale – Bot & Dashboard ».
   Le nom sous l'icône reste « Opale » dans tous les cas.

## 3. Codemagic : compiler et envoyer

1. Si le dépôt n'apparaît pas dans Codemagic : GitHub › **Settings** › **Applications** › Codemagic › **Configure**
   › « Repository access » › ajouter **opale-app** › **Save**.
2. Codemagic › **Add application** › GitHub › dépôt **elaahiara-dev/opale-app** › type **codemagic.yaml**.
3. Codemagic › **Team settings** › **Code signing identities** › **iOS provisioning profiles** › **Fetch profiles** ›
   choisir `Opale App Store`. Le certificat est déjà là grâce à Petit Nid, et la clé App Store Connect « codemagic »
   sert aussi pour Opale.
4. **Start new build** › branche `appli-ios-v1` pour un premier essai avant la fusion (ensuite `main`) › workflow
   **Opale - App Store** › **Start new build**. Compter environ 15 minutes.
5. Si le build échoue : copier le bloc « ERREURS XCODE » du journal et l'envoyer à Claude.

À chaque nouvelle version : augmenter `APP_VERSION` dans `codemagic.yaml` (1.0.1, 1.1.0…). Le numéro de build
augmente tout seul.

## 4. TestFlight : essayer avant de publier

Le build apparaît dans App Store Connect › **TestFlight** après 10 à 30 minutes de traitement. S'ajouter comme
testeuse interne, installer l'appli **TestFlight** sur l'iPhone et l'iPad, puis installer Opale.

À tester : connexion Discord (et rester connectée après avoir fermé l'appli), choix du serveur, Modération
(avertissement), Tickets (enregistrer, publier le panneau), un export (feuille de partage), les liens « Ajouter Opale »
et « Confidentialité », la déconnexion, l'appli sans réseau (mode avion) puis avec.

## 5. Ce qu'Apple demande pour la vérification

- **Compte de démonstration** (Apple doit pouvoir se connecter) : créer un compte Discord réservé à la vérification
  (sans double authentification), propriétaire d'un serveur de test où Opale est installé. Mettre l'e-mail et le mot
  de passe dans App Store Connect › la version › **Informations de connexion** (case « Connexion requise »). Se
  connecter une fois avec ce compte dans l'appli avant l'envoi, pour que Discord ne demande pas de vérification.
- **Notes pour l'équipe de vérification** (à coller, en anglais) :

  > Opale is the companion app of the Opale Discord bot (opale-bot.com). Users sign in with their existing Discord
  > account to manage the Discord servers where the bot is installed, so Discord login is required to access their
  > content (guideline 4.8 exception: client for a specific third-party service). The app does not create accounts.
  > You can also explore every screen without signing in: tap “Découvrir sans compte” on the welcome screen.
  > Demo account: see the sign-in information.

- **Confidentialité** : URL de la politique `https://opale-bot.com/confidentialite`. Questionnaire « Confidentialité
  de l'app » : pas de suivi publicitaire. Données liées à la personne, pour le fonctionnement de l'appli :
  identifiant utilisateur (compte Discord) et contenus saisis dans le dashboard (réglages de serveur, notes de
  modération). À vérifier avec la politique de confidentialité du site avant d'envoyer.
- **URL d'assistance** : `https://opale-bot.com` (ou une page de contact elaahïara).
- **Âge** : Discord est réservé aux 13 ans et plus ; choisir un classement cohérent avec ça.
- **Chiffrement** : déjà déclaré dans l'appli (connexions HTTPS uniquement), rien à fournir.
- **Captures d'écran** : iPhone 6,9 pouces (1320 × 2868) et iPad 13 pouces (2064 × 2752). Claude peut les préparer
  comme pour Petit Nid.

## 6. Mettre à jour le dashboard dans l'appli

Le dashboard est embarqué dans l'appli : une nouveauté du site arrive dans l'appli à sa prochaine mise à jour.
Demander à Claude « mets à jour le dashboard de l'appli Opale » : il recopie le dashboard du site, vérifie et ouvre
une pull request. Après la fusion, augmenter `APP_VERSION` et relancer Codemagic. Dans Réglages, l'appli indique quand
le site a une version plus récente que la sienne.
