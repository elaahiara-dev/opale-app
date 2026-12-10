/* Opale (appli iOS) — Habillage de l'appli autour du dashboard, chargé après app.js :
   barre d'onglets (Accueil, Modération, Tickets, Modules, Réglages), recherche dans les modules, réglages de l'appli,
   écran d'accueil pour se connecter. Le dashboard (dossier dashboard/) reste identique à celui du site. */
"use strict";
(() => {
  const A = window.OpaleApp;
  if (!A) return;
  const root = document.documentElement;

  // Accès prudents aux éléments du dashboard (déclarés dans app.js).
  const S = () => (typeof state !== "undefined" ? state : null);
  const PAGES = () => (typeof pages !== "undefined" && pages ? pages : {});
  const SECTIONS = () => (typeof NAV_SECTIONS !== "undefined" && Array.isArray(NAV_SECTIONS) ? NAV_SECTIONS : []);
  const ICON = k => { try { return typeof icon === "function" ? icon(k) : "" } catch (e) { return "" } };
  const NAME = k => { try { if (typeof displayName === "function") return displayName(k) } catch (e) { } return (PAGES()[k] || {}).name || k };
  const ESC = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const NORM = v => String(v || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const $ = sel => document.querySelector(sel);
  const SVG = inner => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
  const GRID = SVG('<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>');
  const SEARCH = SVG('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>');
  const CHEV = SVG('<path d="m9 6 6 6-6 6"/>');
  const OUT = SVG('<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="M10 17l-5-5 5-5"/><path d="M5 12h11"/>');
  const PLUS = SVG('<path d="M12 5v14M5 12h14"/>');
  const MAIL = SVG('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/>');
  const DOC = SVG('<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>');
  const VIBE = SVG('<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M3 9v6M21 9v6"/>');

  // ---------- Structure ----------
  document.body.insertAdjacentHTML("beforeend", `
    <div class="oa-statusbar" aria-hidden="true"></div>
    <nav class="oa-tabs" aria-label="Navigation de l'appli">
      ${[["home", "Accueil", ICON("home")], ["moderation", "Modération", ICON("shield")], ["tickets", "Tickets", ICON("ticket")], ["modules", "Modules", GRID], ["settings", "Réglages", ICON("settings")]]
      .map(([k, label, svg]) => `<button type="button" class="oa-tab" data-tab="${k}">${svg}<span>${label}</span></button>`).join("")}
    </nav>
    <section class="oa-sheet" id="oaModules" role="dialog" aria-modal="true" aria-labelledby="oaModulesTitle" hidden>
      <div class="oa-sheet__panel" tabindex="-1">
        <header class="oa-sheet__head"><div><p class="eyebrow">Console Opale</p><h2 id="oaModulesTitle">Modules</h2><p class="sub" id="oaModulesSub"></p></div><button type="button" class="oa-close" aria-label="Fermer">×</button></header>
        <div class="oa-sheet__body">
          <label class="oa-search">${SEARCH}<input id="oaModSearch" type="search" placeholder="Rechercher un module" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" aria-label="Rechercher un module"></label>
          <div id="oaModList"></div>
        </div>
      </div>
    </section>
    <section class="oa-sheet" id="oaSettings" role="dialog" aria-modal="true" aria-labelledby="oaSettingsTitle" hidden>
      <div class="oa-sheet__panel" tabindex="-1">
        <header class="oa-sheet__head"><div><p class="eyebrow">Opale</p><h2 id="oaSettingsTitle">Réglages</h2></div><button type="button" class="oa-close" aria-label="Fermer">×</button></header>
        <div class="oa-sheet__body" id="oaSettingsBody"></div>
      </div>
    </section>
    <section class="oa-welcome" id="oaWelcome" role="dialog" aria-modal="true" aria-labelledby="oaWelcomeTitle" hidden>
      <div class="oa-welcome__card">
        <img class="oa-welcome__mascot" src="/assets/icon-512.png" alt="">
        <p class="eyebrow">Bot Discord</p>
        <h1 id="oaWelcomeTitle">opale.</h1>
        <p class="sub">Gère ton serveur Discord où que tu sois, avec le même dashboard que sur opale-bot.com.</p>
        <ul class="oa-points">
          <li><span>${ICON("shield")}</span>Modération, sanctions et protection du serveur</li>
          <li><span>${ICON("ticket")}</span>Tickets et support de ta communauté</li>
          <li><span>${GRID}</span>Tous les modules du dashboard, dans ta poche</li>
        </ul>
        <button type="button" class="primary oa-wide" data-act="login">Se connecter avec Discord</button>
        <button type="button" class="oa-wide oa-ghost" data-act="preview">Découvrir sans compte</button>
        <p class="oa-fine">En te connectant, tu acceptes les <a href="/conditions">conditions d'utilisation</a> et la <a href="/confidentialite">politique de confidentialité</a> d'Opale.</p>
      </div>
    </section>`);

  const tabs = $(".oa-tabs"), modules = $("#oaModules"), settings = $("#oaSettings"), welcome = $("#oaWelcome");
  let open = "";

  // ---------- Onglets ----------
  function activeTab() {
    if (open) return open;
    const h = location.hash.slice(1);
    if (!h || h === "home") return "home";
    if (h === "history") return "moderation";
    if (/^ticket/.test(h)) return "tickets";
    if (h === "bugs" || h === "team") return "settings";
    return "modules";
  }
  function updateTabs() {
    const cur = activeTab();
    tabs.querySelectorAll(".oa-tab").forEach(b => {
      if (b.dataset.tab === cur) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
  }
  function closeSidebar() {
    const side = $("#sidebar");
    if (side && side.classList.contains("open")) { side.classList.remove("open"); const m = $("#menu"); if (m) m.setAttribute("aria-expanded", "false") }
  }
  function go(hash) {
    closeSheets();
    if (location.hash === hash || (hash === "#home" && !location.hash)) window.scrollTo({ top: 0, behavior: "smooth" });
    else location.hash = hash;
  }
  tabs.addEventListener("click", e => {
    const b = e.target.closest(".oa-tab");
    if (!b) return;
    A.haptic("select");
    closeSidebar();
    const t = b.dataset.tab;
    if (t === "home") go("#home");
    else if (t === "moderation") go("#history");
    else if (t === "tickets") go("#tickets");
    else if (t === "modules") toggle("modules");
    else if (t === "settings") toggle("settings");
  });

  // ---------- Feuilles (Modules, Réglages) ----------
  function toggle(which) { open === which ? closeSheets() : openSheet(which) }
  function openSheet(which) {
    closeSheets(true);
    open = which;
    const el = which === "modules" ? modules : settings;
    if (which === "modules") renderModules(); else renderSettings();
    el.hidden = false;
    root.classList.add("oa-locked");
    const panel = el.querySelector(".oa-sheet__panel");
    panel.querySelector(".oa-sheet__body").scrollTop = 0;
    panel.focus({ preventScroll: true });
    updateTabs();
  }
  function closeSheets(silent) {
    if (!open && silent) return;
    open = "";
    modules.hidden = true;
    settings.hidden = true;
    root.classList.remove("oa-locked");
    if (document.activeElement && document.activeElement.closest && document.activeElement.closest(".oa-sheet")) document.activeElement.blur();
    if (!silent) updateTabs();
  }
  [modules, settings].forEach(el => el.addEventListener("click", e => {
    if (e.target === el || e.target.closest(".oa-close")) { closeSheets(); return }
    // Un lien interne (#module) ferme la feuille : la page s'ouvre derrière.
    const a = e.target.closest('a[href^="#"]');
    if (a) setTimeout(closeSheets, 0);
  }));
  document.addEventListener("keydown", e => { if (e.key === "Escape" && open) closeSheets() });

  // ---------- Modules ----------
  const search = $("#oaModSearch"), list = $("#oaModList");
  function allKeys() {
    const P = PAGES(), seen = new Set(), out = [];
    for (const s of SECTIONS()) for (const k of s.keys || []) if (P[k] && !seen.has(k)) { seen.add(k); out.push([k, s]) }
    for (const k of Object.keys(P)) if (!seen.has(k) && k !== "home" && P[k] && P[k].name) { seen.add(k); out.push([k, null]) }
    return out;
  }
  function row(href, iconSvg, title, detail) {
    return `<a class="oa-row" href="${ESC(href)}"><span class="oa-row__icon">${iconSvg}</span><span class="oa-row__main"><strong>${ESC(title)}</strong>${detail ? `<small>${ESC(detail)}</small>` : ""}</span><span class="oa-chev">${CHEV}</span></a>`;
  }
  function renderModules() {
    const q = NORM(search.value.trim()), P = PAGES(), sections = SECTIONS(), keys = allKeys();
    $("#oaModulesSub").textContent = "Tous les outils d'Opale, rangés par thème.";
    if (!sections.length) {
      list.innerHTML = '<div class="oa-group"><button type="button" class="oa-row" data-act="sidebar"><span class="oa-row__icon">' + GRID + '</span><span class="oa-row__main"><strong>Ouvrir la navigation</strong></span></button></div>';
      return;
    }
    if (!q) {
      list.innerHTML = '<div class="oa-group">' + sections.map(s => {
        const names = [...new Set((s.keys || []).filter(k => P[k]).map(NAME))];
        return row("#cat-" + s.id, ICON(s.ic), s.label, names.slice(0, 3).join(", ") + (names.length > 3 ? "…" : ""));
      }).join("") + "</div>";
      return;
    }
    const scored = [];
    for (const [k, s] of keys) {
      const p = P[k], own = p.name || NAME(k), family = NAME(k), name = NORM(own + " " + family);
      const text = NORM((p.summary || "") + " " + (p.desc || "") + " " + (s ? s.label : ""));
      const score = NORM(own).startsWith(q) ? 0 : name.includes(q) ? 1 : text.includes(q) ? 2 : -1;
      if (score >= 0) scored.push([score, k, own, family !== own ? family : s ? s.label : (p.group || "")]);
    }
    scored.sort((a, b) => a[0] - b[0] || a[2].localeCompare(b[2], "fr"));
    list.innerHTML = scored.length
      ? '<div class="oa-group">' + scored.slice(0, 60).map(([, k, own, detail]) => row("#" + k, ICON(P[k].icon || "settings"), own, detail)).join("") + "</div>"
      : `<p class="oa-empty">Aucun module ne correspond à « ${ESC(search.value.trim())} ».</p>`;
  }
  search.addEventListener("input", renderModules);
  search.addEventListener("keydown", e => { if (e.key === "Enter") search.blur() });
  list.addEventListener("click", e => { if (e.target.closest('[data-act="sidebar"]')) { closeSheets(); const side = $("#sidebar"); if (side) side.classList.add("open") } });

  // ---------- Réglages ----------
  const body = $("#oaSettingsBody");
  let health = null;
  function avatar(u) {
    if (u && u.avatar && /^\d{17,20}$/.test(String(u.id))) return `<img class="oa-avatar" src="https://cdn.discordapp.com/avatars/${ESC(u.id)}/${ESC(u.avatar)}.png?size=128" alt="">`;
    return `<span class="oa-avatar">${ESC(((u && u.name) || "?").trim().charAt(0).toUpperCase())}</span>`;
  }
  function newer(a, b) {
    const pa = String(a || "").split(".").map(Number), pb = String(b || "").split(".").map(Number);
    for (let i = 0; i < 3; i++) { if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0) }
    return false;
  }
  function statusLine() {
    if (!health) return '<span class="oa-dot"></span>Vérification…';
    if (health.error) return '<span class="oa-dot oa-dot--off"></span>Injoignable pour le moment';
    const on = health.state === "online";
    return `<span class="oa-dot ${on ? "oa-dot--on" : "oa-dot--off"}"></span>${on ? "En ligne" : "Hors ligne"}${typeof health.servers === "number" ? " · " + health.servers + (health.servers > 1 ? " serveurs" : " serveur") : ""}`;
  }
  function renderSettings() {
    const s = S(), sess = s && s.session, user = sess && sess.user, src = $("#servers");
    const options = src ? [...src.options].map(o => `<option value="${ESC(o.value)}"${o.value === src.value ? " selected" : ""}>${ESC(o.textContent)}</option>`).join("") : "";
    const dash = A.dashboard && A.dashboard !== "__DASHBOARD_VERSION__" ? A.dashboard : "";
    let h = "";
    if (user) {
      h += `<div class="oa-group"><div class="oa-account">${avatar(user)}<span class="oa-row__main"><strong>${ESC(user.name)}</strong><small>Connecté avec Discord</small></span></div>
        <button type="button" class="oa-row" data-act="logout"><span class="oa-row__icon oa-row__icon--soft">${OUT}</span><span class="oa-row__main"><strong>Se déconnecter</strong></span></button></div>`;
      h += `<p class="oa-label">Serveur</p><div class="oa-group">
        <label class="oa-field"><span>Serveur ouvert</span><select id="oaServer">${options}</select></label>
        ${s.guild ? row("#team", ICON("users"), "Équipe du serveur", "Inviter des administrateurs") : ""}
        <button type="button" class="oa-row" data-act="add"><span class="oa-row__icon">${PLUS}</span><span class="oa-row__main"><strong>Ajouter Opale à un serveur</strong><small>S'ouvre sur opale-bot.com</small></span><span class="oa-chev">${CHEV}</span></button></div>`;
    } else {
      h += `<div class="oa-group"><div class="oa-account"><img class="oa-avatar oa-avatar--opale" src="/assets/icon-192.png" alt=""><span class="oa-row__main"><strong>Tu n'es pas connecté</strong><small>Connecte-toi avec Discord pour gérer tes serveurs.</small></span></div></div>
        <button type="button" class="primary oa-wide oa-gap" data-act="login"${sess && sess.configured === false ? " disabled" : ""}>Se connecter avec Discord</button>
        <div class="oa-group"><button type="button" class="oa-row" data-act="add"><span class="oa-row__icon">${PLUS}</span><span class="oa-row__main"><strong>Ajouter Opale à un serveur</strong><small>S'ouvre sur opale-bot.com</small></span><span class="oa-chev">${CHEV}</span></button></div>`;
    }
    h += `<p class="oa-label">Appli</p><div class="oa-group">
      ${A.native ? `<label class="oa-row oa-switch"><span class="oa-row__icon oa-row__icon--soft">${VIBE}</span><span class="oa-row__main"><strong>Vibrations</strong><small>Un léger retour au toucher</small></span><input type="checkbox" role="switch" id="oaHaptics"${A.hapticsOn() ? " checked" : ""}></label>` : ""}
      ${row("#bugs", ICON("bug"), "Signaler un bug", "Chaque rapport est lu")}
      <a class="oa-row" href="mailto:contact@elaahiara.com"><span class="oa-row__icon oa-row__icon--soft">${MAIL}</span><span class="oa-row__main"><strong>Nous écrire</strong><small>contact@elaahiara.com</small></span><span class="oa-chev">${CHEV}</span></a></div>`;
    h += `<p class="oa-label">Informations</p><div class="oa-group">
      <button type="button" class="oa-row" data-web="/confidentialite"><span class="oa-row__icon oa-row__icon--soft">${DOC}</span><span class="oa-row__main"><strong>Confidentialité</strong></span><span class="oa-chev">${CHEV}</span></button>
      <button type="button" class="oa-row" data-web="/conditions"><span class="oa-row__icon oa-row__icon--soft">${DOC}</span><span class="oa-row__main"><strong>Conditions d'utilisation</strong></span><span class="oa-chev">${CHEV}</span></button>
      <div class="oa-row oa-row--static"><span class="oa-row__main"><strong>État d'Opale</strong></span><span class="oa-status" id="oaStatus">${statusLine()}</span></div></div>`;
    const later = health && !health.error && dash && newer(health.version, dash);
    h += `<p class="oa-note" id="oaUpdate"${later ? "" : " hidden"}>${later ? `Le site d'Opale est passé en version ${ESC(health.version)}. Les nouveautés arriveront dans l'appli avec sa prochaine mise à jour.` : ""}</p>`;
    h += `<p class="oa-version">Opale pour iPhone et iPad · version ${ESC(A.version || "")}${A.build ? " (" + ESC(A.build) + ")" : ""}${dash ? " · dashboard " + ESC(dash) : ""}</p><p class="oa-version">Une création d'elaahïara.</p>`;
    body.innerHTML = h;
    checkHealth();
  }
  let checking = false;
  async function checkHealth() {
    if (checking) return;
    checking = true;
    try {
      const r = await fetch("/health?t=" + Date.now());
      health = r.ok ? await r.json() : { error: true };
    } catch (e) { health = { error: true } }
    checking = false;
    if (open === "settings") {
      const st = $("#oaStatus");
      if (st) st.innerHTML = statusLine();
      const dash = A.dashboard, up = $("#oaUpdate");
      if (up && health && !health.error && dash && newer(health.version, dash)) {
        up.textContent = `Le site d'Opale est passé en version ${health.version}. Les nouveautés arriveront dans l'appli avec sa prochaine mise à jour.`;
        up.hidden = false;
      }
    }
  }
  body.addEventListener("click", e => {
    const t = e.target.closest("[data-act],[data-web]");
    if (!t) return;
    if (t.dataset.web) { A.openWeb(A.server + t.dataset.web); return }
    const act = t.dataset.act;
    if (act === "logout") {
      if (confirm("Se déconnecter d'Opale sur cet appareil ?")) { A.haptic("medium"); A.logout() }
    } else if (act === "login") A.login(loginPath());
    else if (act === "add") A.openWeb(A.server + "/ajouter");
  });
  body.addEventListener("change", e => {
    if (e.target.id === "oaHaptics") { A.store.set("opale-app-haptics", e.target.checked ? null : "0"); if (e.target.checked) A.haptic("select"); return }
    if (e.target.id === "oaServer") {
      const src = $("#servers"), v = e.target.value;
      if (!v) A.store.set("opale-app-guild", null);
      if (src) { src.value = v; src.dispatchEvent(new Event("change", { bubbles: true })) }
      closeSheets();
      if (location.hash && location.hash !== "#home") location.hash = "#home";
    }
  });

  // ---------- Accueil (non connecté) ----------
  const loginPath = () => { const l = $("#login"); const h = l && l.getAttribute("href"); return h && h.startsWith("/auth/login") ? h : "/auth/login" };
  function showWelcome() {
    welcome.hidden = false;
    root.classList.add("oa-locked");
  }
  function hideWelcome() { welcome.hidden = true; if (!open) root.classList.remove("oa-locked") }
  welcome.addEventListener("click", e => {
    const t = e.target.closest("[data-act]");
    if (!t) return;
    if (t.dataset.act === "login") A.login(loginPath());
    else if (t.dataset.act === "preview") {
      try { sessionStorage.setItem("oa-preview", "1") } catch (err) { }
      const s = S();
      // Session expirée pendant l'utilisation : on repart d'un dashboard propre, en mode aperçu.
      if (s && s.session && s.session.user) location.replace("/"); else hideWelcome();
    }
  });
  // Le serveur ne reconnaît plus la session (expirée ou fermée ailleurs) : proposer de se reconnecter.
  addEventListener("opale:unauthorized", () => {
    const s = S();
    if (!s || !s.session || !s.session.user || !welcome.hidden) return;
    try { if (typeof toast === "function") toast("Ta session Discord a expiré : reconnecte-toi.") } catch (err) { }
    showWelcome();
  });
  const launchedWithInvite = new URLSearchParams(location.search).has("invite");
  addEventListener("opale:session", e => {
    const sess = e.detail || {};
    let preview = false;
    try { preview = sessionStorage.getItem("oa-preview") === "1" } catch (err) { }
    if (!sess.user && sess.configured !== false && !preview && !launchedWithInvite) showWelcome(); else hideWelcome();
    if (open === "settings") renderSettings();
  });

  // ---------- Vie de l'appli ----------
  window.addEventListener("hashchange", () => { closeSheets(true); closeSidebar(); updateTabs() });
  // Clavier ouvert : la barre d'onglets se range.
  const typing = el => el && (el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable || (el.tagName === "INPUT" && !/^(checkbox|radio|button|submit|reset|range|color|file|image)$/i.test(el.type)));
  document.addEventListener("focusin", e => { if (typing(e.target)) root.classList.add("oa-kbd") });
  document.addEventListener("focusout", () => setTimeout(() => { if (!typing(document.activeElement)) root.classList.remove("oa-kbd") }, 60));

  // Rendu du dashboard : garder le dernier serveur ouvert, afficher les liens du site (et non ceux de l'appli).
  const mainEl = $("#main");
  function fixLinks(node) {
    if (!A.origin || A.origin === A.server || !node) return;
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = walker.nextNode())) if (n.nodeValue.indexOf(A.origin) >= 0) n.nodeValue = A.siteText(n.nodeValue);
  }
  if (mainEl) new MutationObserver(records => {
    const s = S();
    if (s && s.guild && s.gid) A.store.set("opale-app-guild", s.gid);
    for (const r of records) r.addedNodes.forEach(n => { if (n.nodeType === 1) fixLinks(n); else if (n.nodeType === 3 && n.nodeValue.indexOf(A.origin) >= 0) n.nodeValue = A.siteText(n.nodeValue) });
  }).observe(mainEl, { childList: true, subtree: true });
  const servers = $("#servers");
  if (servers) servers.addEventListener("change", () => { if (!servers.value) A.store.set("opale-app-guild", null) });

  // Retour dans l'appli après un long moment : on recharge les données du serveur (sauf saisie en cours).
  let hiddenAt = 0, dirty = false;
  document.addEventListener("input", e => { if (e.target.closest && e.target.closest("main")) dirty = true }, true);
  document.addEventListener("submit", () => { dirty = false }, true);
  window.addEventListener("hashchange", () => { dirty = false });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") { hiddenAt = Date.now(); return }
    const s = S();
    if (s && !s.session && s.error) { location.reload(); return }
    if (hiddenAt && Date.now() - hiddenAt > 15 * 60000 && !dirty && s && s.gid && typeof selectServer === "function" && !s.loading) selectServer(s.gid);
    hiddenAt = 0;
  });
  window.addEventListener("online", () => { const s = S(); if (s && !s.session && s.error) location.reload() });

  updateTabs();
})();
