// Opale (appli iOS) — Réglages publics de l'appli : adresse du serveur d'Opale et versions.
// scripts/build-web.sh remplace la version, le numéro de build et la version du dashboard embarqué.
window.OPALE_APP = {
  server: "https://opale-bot.com",
  version: "1.0.0",
  build: "0",
  dashboard: "__DASHBOARD_VERSION__"
};
