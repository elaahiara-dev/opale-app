/* Opale (appli iOS) — Pont entre le dashboard et l'iPhone. Chargé avant les scripts du dashboard.
   - Requêtes : « /api/… » part vers opale-bot.com par le réseau d'iOS (plugin OpaleNative). La session Discord est le
     cookie « opale », gardé dans le stockage de cookies de l'appli : il est envoyé et renouvelé tout seul.
   - Connexion : « Connexion Discord » ouvre la page de connexion d'Opale dans une fenêtre de l'appli (plugin OpaleNative).
   - Liens vers le site (ajouter le bot, confidentialité…) : ouverts dans Safari sans quitter l'appli.
   - Téléchargements (exports JSON et CSV) : proposés avec la feuille de partage d'iOS.
   - Copie de liens : adresse du site d'Opale, et non l'adresse interne de l'appli.
   Le dashboard lui-même (dossier dashboard/) n'est jamais modifié. */
"use strict";
(() => {
  const CFG = window.OPALE_APP || {}, SERVER = String(CFG.server || "https://opale-bot.com").replace(/\/+$/, "");
  const ORIGIN = location.origin;
  const cap = window.Capacitor;
  const native = !!(cap && typeof cap.isNativePlatform === "function" && cap.isNativePlatform());
  const plugin = name => {
    if (!native) return null;
    if (typeof cap.isPluginAvailable === "function" && !cap.isPluginAvailable(name)) return null;
    if (cap.Plugins && cap.Plugins[name]) return cap.Plugins[name];
    return typeof cap.registerPlugin === "function" ? cap.registerPlugin(name) : null;
  };
  // OpaleNative : plugin de l'appli (plugins/opale-native). CapacitorHttp sert de secours pour les requêtes.
  const NET = plugin("OpaleNative"), HTTP = NET ? null : plugin("CapacitorHttp"), BROWSER = plugin("Browser"), HAPTICS = plugin("Haptics");
  const FILES = plugin("Filesystem"), SHARE = plugin("Share"), CLIP = plugin("Clipboard");
  const webFetch = window.fetch.bind(window);
  const store = {
    get(k) { try { return localStorage.getItem(k) } catch (e) { return null } },
    set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v) } catch (e) { } }
  };

  document.documentElement.classList.add("app");
  if (native) document.documentElement.classList.add("native");
  // Le tutoriel « Installe Opale sur ton iPhone » du site n'a pas de sens dans l'appli.
  store.set("opale-install-hidden", "1");

  // Le dernier serveur ouvert est rouvert au lancement (le dashboard lit ?guild= au démarrage).
  try {
    const q = new URLSearchParams(location.search), saved = store.get("opale-app-guild");
    if (!q.has("guild") && !q.has("invite") && saved && /^\d{17,20}$/.test(saved)) {
      q.set("guild", saved);
      history.replaceState(null, "", location.pathname + "?" + q + location.hash);
    }
  } catch (e) { }

  // ---------- Réseau ----------
  // Adresse sur le serveur d'Opale, ou null si la requête reste dans l'appli (fichiers du dashboard, images…).
  function toServer(url) {
    if (typeof url !== "string") return null;
    if (url.startsWith(ORIGIN + "/")) url = url.slice(ORIGIN.length);
    if (/^\/(api|auth|health)(\/|\?|$)/.test(url)) return SERVER + url;
    if (url.startsWith(SERVER + "/")) return url;
    return null;
  }
  const utf8 = s => new TextEncoder().encode(s);
  function b64ToBytes(b64) {
    const bin = atob(b64), out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  // Secours CapacitorHttp : iOS y renvoie le JSON déjà lu (objet) et le reste en base64 ; on reconstruit le corps.
  function bodyBytes(data, type) {
    if (data == null) return type.includes("json") && data === null ? utf8("null") : new Uint8Array(0);
    if (typeof data !== "string") return utf8(JSON.stringify(data));
    if (!type.includes("json")) { try { return b64ToBytes(data) } catch (e) { return utf8(data) } }
    try { const bytes = b64ToBytes(data); JSON.parse(new TextDecoder().decode(bytes)); return bytes } catch (e) { return utf8(JSON.stringify(data)) }
  }
  async function nativeFetch(url, init) {
    const method = String(init.method || "GET").toUpperCase(), headers = {};
    new Headers(init.headers || {}).forEach((v, k) => { headers[k] = v });
    // Le serveur vérifie l'origine des modifications (protection CSRF) : c'est celle du dashboard.
    headers["origin"] = SERVER;
    headers["x-opale-app"] = String(CFG.version || "");
    if (init.body != null && typeof init.body !== "string") throw new TypeError("Envoi non pris en charge dans l'appli.");
    const body = init.body == null ? undefined : init.body;
    let r, bytes;
    try {
      if (NET) {
        r = await NET.request({ url, method, headers, body, timeout: 45000 });
      } else {
        r = await HTTP.request({ url, method, headers, data: body, responseType: "arraybuffer", connectTimeout: 20000, readTimeout: 45000 });
      }
    } catch (e) {
      throw new TypeError("Pas de connexion à Opale. Vérifie ta connexion internet.");
    }
    const h = new Headers();
    for (const [k, v] of Object.entries(r.headers || {})) { try { h.append(k, String(v)) } catch (e) { } }
    const type = (h.get("content-type") || "").toLowerCase();
    if (NET) { try { bytes = b64ToBytes(r.body || "") } catch (e) { bytes = new Uint8Array(0) } }
    else bytes = bodyBytes(r.data, type);
    const empty = [101, 204, 205, 304].includes(r.status) || method === "HEAD";
    const res = new Response(empty ? null : bytes, { status: r.status, headers: h });
    notify(url, res);
    return res;
  }
  // Prévient l'habillage de l'appli (onglets, réglages) quand la session change.
  function notify(url, res) {
    const path = url.slice(SERVER.length).split("?")[0];
    if (path === "/api/session" && res.ok) res.clone().json().then(s => dispatchEvent(new CustomEvent("opale:session", { detail: s }))).catch(() => { });
    else if (res.status === 401) dispatchEvent(new CustomEvent("opale:unauthorized"));
  }
  window.fetch = function (input, init) {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input && input.url;
    const target = toServer(url);
    if (target && (NET || HTTP)) return nativeFetch(target, init || (input instanceof Request ? { method: input.method, headers: input.headers } : {}));
    return webFetch(input, init);
  };

  // ---------- Petits retours au toucher ----------
  const hapticsOn = () => store.get("opale-app-haptics") !== "0";
  function haptic(kind = "light") {
    if (!HAPTICS || !hapticsOn()) return;
    const p = kind === "success" ? HAPTICS.notification({ type: "SUCCESS" }) : kind === "select" ? HAPTICS.selectionChanged() : HAPTICS.impact({ style: kind === "medium" ? "MEDIUM" : "LIGHT" });
    if (p && p.catch) p.catch(() => { });
  }

  // ---------- Connexion avec Discord ----------
  let busy = false;
  async function login(path = "/auth/login") {
    if (!NET) { say("La connexion avec Discord se fait dans l'appli Opale sur iPhone ou iPad."); return false }
    if (busy) return false;
    busy = true;
    try {
      const r = await NET.signIn({ url: SERVER + path });
      haptic("success");
      // Le serveur renvoie vers « / » (avec ?guild=… ou ?invite=…) : le dashboard de l'appli recharge au même endroit.
      const back = r && typeof r.redirect === "string" ? r.redirect : "/";
      if (back.startsWith("/collaboration")) { openWeb(SERVER + back); location.replace("/") }
      else location.replace(/^\/(\?|$)/.test(back) ? back : "/");
      return true;
    } catch (e) {
      if (!e || e.code !== "CANCELED") say((e && e.message) || "Connexion impossible. Réessaie.");
      return false;
    } finally { busy = false }
  }
  const csrf = () => { try { return (typeof state !== "undefined" && state.session && state.session.csrf) || "" } catch (e) { return "" } };
  async function logout() {
    try { await window.fetch("/api/logout", { method: "POST", headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf() }, body: "{}" }) } catch (e) { }
    try { if (NET) await NET.signOut() } catch (e) { }
    store.set("opale-app-guild", null);
    location.replace("/");
  }

  // ---------- Liens ----------
  function openWeb(url) {
    if (BROWSER) BROWSER.open({ url, presentationStyle: "popover", toolbarColor: "#f5f2ea" }).catch(() => { location.href = url });
    else window.open(url, "_blank", "noopener");
  }
  const isBlob = href => /^(blob:|data:)/.test(href);
  document.addEventListener("click", e => {
    const a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (e.target && e.target.closest && e.target.closest("#logout")) { e.preventDefault(); e.stopImmediatePropagation(); logout(); return }
    if (!a || e.defaultPrevented) return;
    const href = a.getAttribute("href") || "";
    if (href.startsWith("/auth/login")) { e.preventDefault(); e.stopImmediatePropagation(); login(href); return }
    if (a.hasAttribute("download")) { if (isBlob(a.href) && FILES && SHARE) { e.preventDefault(); share(a.href, a.getAttribute("download")) } return }
    // Pages du site (ajouter le bot, collaboration, invitation, confidentialité…) : ouvertes sur opale-bot.com.
    if (/^\/(?!\/)/.test(href) && !/^\/(assets|fonts)\//.test(href) && !/^\/(index\.html)?(\?|#|$)/.test(href)) { e.preventDefault(); openWeb(SERVER + href); return }
    if (/^https?:\/\//i.test(href)) { e.preventDefault(); openWeb(href) }
  }, true);

  // ---------- Téléchargements : feuille de partage ----------
  const blobs = new Map(), createURL = URL.createObjectURL.bind(URL);
  URL.createObjectURL = function (obj) {
    const u = createURL(obj);
    if (obj instanceof Blob) { blobs.set(u, obj); setTimeout(() => blobs.delete(u), 120000) }
    return u;
  };
  const blobToBase64 = blob => new Promise((ok, ko) => { const f = new FileReader(); f.onload = () => ok(String(f.result).split(",")[1] || ""); f.onerror = () => ko(f.error); f.readAsDataURL(blob) });
  async function share(href, name) {
    try {
      const blob = blobs.get(href) || await (await webFetch(href)).blob();
      const safe = String(name || "opale").replace(/[^\w.\- ]+/g, "-").slice(0, 80) || "opale";
      const file = await FILES.writeFile({ path: safe, data: await blobToBase64(blob), directory: "CACHE" });
      await SHARE.share({ title: safe, files: [file.uri] });
    } catch (e) {
      if (!/cancel/i.test(String(e && (e.message || e.code)))) say("Impossible d'enregistrer ce fichier.");
    }
  }
  const nativeClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (FILES && SHARE && this.hasAttribute("download") && isBlob(this.href)) { share(this.href, this.getAttribute("download")); return }
    return nativeClick.call(this);
  };

  // ---------- Copie : liens du site, pas de l'appli ----------
  const siteText = t => String(t).split(ORIGIN).join(SERVER);
  if (CLIP) {
    const writeText = t => CLIP.write({ string: siteText(t) }).then(() => undefined);
    try {
      if (navigator.clipboard) navigator.clipboard.writeText = writeText;
      else Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    } catch (e) { }
  }

  // Message court : celui du dashboard s'il est prêt.
  function say(msg) {
    try { if (typeof toast === "function") return toast(msg) } catch (e) { }
    alert(msg);
  }

  window.OpaleApp = { native, server: SERVER, origin: ORIGIN, version: CFG.version, dashboard: CFG.dashboard, build: CFG.build, login, logout, openWeb, haptic, hapticsOn, siteText, store, toServer };
})();
