// Vérification de l'appli Opale (dashboard embarqué + habillage iPhone/iPad) avec un faux iPhone :
// le réseau, la connexion Discord, Safari, le partage et le presse-papiers d'iOS sont simulés, le reste est réel.
// Usage : node tests/app-qa.mjs [dossier=www]   (ENGINES=chromium,webkit ; CHROME_PATH pour un Chromium installé)
// Échoue à la moindre erreur JavaScript ; écrit des aperçus d'écrans dans shots/.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import { once } from 'node:events';
import * as pw from 'playwright';
import { createFakeOpale, SERVER, GUILDS } from './fake-opale.mjs';

const root = resolve(process.argv[2] || 'www');
const engines = (process.env.ENGINES || 'chromium,webkit').split(',').map(s => s.trim()).filter(Boolean);
const out = resolve('shots');
mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.ttf': 'font/ttf', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };

// L'appli est servie comme Capacitor le fait sur l'iPhone (capacitor://localhost). Le pont natif est simulé.
const server = createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/capacitor.js') { res.setHeader('content-type', types['.js']); return res.end('/* pont natif simulé par le test */') }
  if (p === '/') p = '/index.html';
  const f = join(root, p);
  if (!f.startsWith(root + sep) || !existsSync(f) || !statSync(f).isFile()) { res.writeHead(404); return res.end() }
  res.setHeader('content-type', types[extname(f)] || 'application/octet-stream');
  res.end(readFileSync(f));
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const APP = 'http://127.0.0.1:' + server.address().port;

const DEVICES = {
  iphone: { viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, sat: 62, sab: 34, island: true },
  ipad: { viewport: { width: 1032, height: 1376 }, deviceScaleFactor: 2, sat: 24, sab: 20 },
  ipadLandscape: { viewport: { width: 1376, height: 1032 }, deviceScaleFactor: 2, sat: 24, sab: 20 }
};

// Plugins d'iOS simulés. Les appels sont transmis au test (window.__opale, window.__nlog).
function nativeInit({ sat, sab }) {
  const call = async (method, opts) => {
    const r = await window.__opale(method, opts || {});
    if (r && r.__error) { const e = new Error(r.__error.message); e.code = r.__error.code; throw e }
    return r;
  };
  const log = (name, data) => { window.__nlog(name, data || {}); return Promise.resolve() };
  window.Capacitor = {
    isNativePlatform: () => true,
    getPlatform: () => 'ios',
    isPluginAvailable: n => ['OpaleNative', 'Browser', 'Haptics', 'Filesystem', 'Share', 'Clipboard'].includes(n),
    Plugins: {
      OpaleNative: { request: o => call('request', o), signIn: o => call('signIn', o), signOut: () => call('signOut'), hasSession: () => call('hasSession') },
      Browser: { open: o => log('Browser.open', o) },
      Haptics: { impact: o => log('Haptics.impact', o), notification: o => log('Haptics.notification', o), selectionChanged: () => log('Haptics.selectionChanged') },
      Filesystem: { writeFile: o => log('Filesystem.writeFile', o).then(() => ({ uri: 'file:///var/mobile/Caches/' + o.path })) },
      Share: { share: o => log('Share.share', o).then(() => ({})) },
      Clipboard: { write: o => log('Clipboard.write', o) }
    }
  };
  // Encoche et barre d'accueil : sur l'iPhone, iOS donne ces valeurs (env(safe-area-inset-*)).
  document.addEventListener('DOMContentLoaded', () => {
    const st = document.createElement('style');
    st.textContent = `html.app{--sat:${sat}px!important;--sab:${sab}px!important}`;
    document.head.appendChild(st);
  });
}

// Heure, Dynamic Island et barre d'accueil dessinées pour les aperçus (sans effet sur les tests).
async function deviceChrome(page, dev) {
  await page.evaluate(({ sat, sab, island }) => {
    if (document.getElementById('qa-chrome')) return;
    const d = document.createElement('div');
    d.id = 'qa-chrome';
    d.innerHTML = `<div style="position:fixed;left:0;right:0;top:0;height:${sat}px;z-index:99999;pointer-events:none;display:flex;align-items:center;justify-content:space-between;padding:0 ${island ? 34 : 22}px;font:600 ${island ? 17 : 13}px -apple-system,system-ui,sans-serif;color:#111">
      <span>9:41</span>${island ? '<span style="position:absolute;left:50%;top:11px;width:124px;height:36px;margin-left:-62px;border-radius:20px;background:#000"></span>' : ''}<span style="letter-spacing:2px">▮▮▮ ◔</span></div>
      <div style="position:fixed;left:50%;bottom:8px;width:${island ? 140 : 300}px;height:5px;margin-left:-${island ? 70 : 150}px;border-radius:3px;background:#111;z-index:99999;pointer-events:none"></div>`;
    document.body.appendChild(d);
  }, dev);
}

async function launch(engineName) {
  const exe = engineName === 'chromium' && process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {};
  return pw[engineName].launch(exe);
}

async function newDevice(browser, devName, fake, nlog) {
  const dev = DEVICES[devName];
  const context = await browser.newContext({ viewport: dev.viewport, deviceScaleFactor: dev.deviceScaleFactor, isMobile: true, hasTouch: true, locale: 'fr-FR', timezoneId: 'Europe/Paris', reducedMotion: 'reduce' });
  // Rien ne sort vers internet : seules l'appli et les adresses simulées répondent.
  await context.route('**/*', r => {
    const url = r.request().url();
    if (url.startsWith(APP)) return r.continue();
    if (url.startsWith('https://cdn.discordapp.com/')) return r.fulfill({ status: 404, body: '' });
    return r.abort();
  });
  await context.exposeFunction('__opale', (method, opts) => {
    if (method === 'request') return fake.request(opts);
    nlog.push([method, opts]);
    if (method === 'signIn') return fake.signIn(opts);
    if (method === 'signOut') return fake.signOut();
    if (method === 'hasSession') return fake.hasSession();
    return { __error: { message: 'Méthode inconnue', code: 'UNKNOWN' } };
  });
  await context.exposeFunction('__nlog', (name, data) => { nlog.push([name, data]) });
  await context.addInitScript(nativeInit, { sat: dev.sat, sab: dev.sab });
  const page = await context.newPage(), errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()) });
  page.on('dialog', d => d.accept());
  return { context, page, errors, dev };
}

const shot = async (page, dev, name) => {
  await deviceChrome(page, dev);
  await page.waitForTimeout(150);
  await page.screenshot({ path: join(out, name + '.png') });
  await page.evaluate(() => document.getElementById('qa-chrome')?.remove());
};
const visible = (page, sel) => page.locator(sel).first().isVisible();
const activeTab = page => page.evaluate(() => document.querySelector('.oa-tab[aria-current="page"]')?.dataset.tab || '');
const tab = (page, name) => page.locator(`.oa-tab[data-tab="${name}"]`).click();
const lastNative = (nlog, name) => [...nlog].reverse().find(([n]) => n === name)?.[1];
const toastText = page => page.locator('#toast').innerText();
const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
const waitGuild = (page, gid) => page.waitForFunction(id => typeof state !== 'undefined' && state.guild && state.gid === id && !state.loading, gid);

async function iphone(engineName) {
  const browser = await launch(engineName), fake = createFakeOpale(), nlog = [];
  const tag = engineName + '-iphone';
  try {
    const { page, errors, dev } = await newDevice(browser, 'iphone', fake, nlog);

    // 1. Premier lancement, sans compte : écran d'accueil.
    await page.goto(APP + '/');
    await page.locator('.oa-tabs').waitFor();
    await page.locator('#oaWelcome:not([hidden])').waitFor();
    assert.match(await page.locator('#oaWelcome').innerText(), /Se connecter avec Discord/);
    assert.equal(await page.evaluate(() => localStorage.getItem('opale-install-hidden')), '1', 'tutoriel d\'installation du site masqué');
    await shot(page, dev, tag + '-01-accueil');

    // 2. Découvrir sans compte : le dashboard en mode aperçu, avec la barre d'onglets.
    await page.locator('#oaWelcome [data-act="preview"]').click();
    assert.equal(await page.locator('#oaWelcome').isHidden(), true);
    await page.locator('#main .module, #main .catcard').first().waitFor();
    assert.equal(await activeTab(page), 'home');
    assert.equal(await visible(page, '.card.install'), false, 'pas de tutoriel d\'installation dans l\'appli');
    assert.equal(await noOverflow(page), true, 'pas de défilement horizontal');
    const top = await page.locator('.top').boundingBox();
    assert.ok(top.y >= dev.sat, `l'en-tête doit passer sous l'heure (y=${top.y})`);
    const bar = await page.locator('.oa-tabs').boundingBox();
    assert.ok(bar.y + bar.height <= dev.viewport.height - 20, 'la barre d\'onglets laisse la place à la barre d\'accueil');
    await shot(page, dev, tag + '-02-apercu');

    // 3. Modules : catégories, recherche, ouverture d'un module.
    await tab(page, 'modules');
    await page.locator('#oaModules:not([hidden])').waitFor();
    assert.equal(await activeTab(page), 'modules');
    const sections = await page.evaluate(() => NAV_SECTIONS.length);
    assert.equal(await page.locator('#oaModList .oa-row').count(), sections, 'une ligne par catégorie');
    assert.doesNotMatch(await page.locator('#oaModules').innerText(), /\b\d+\s+(modules?|fonctionnalités)\b/i, 'pas de compteur de modules (choix du dashboard)');
    await shot(page, dev, tag + '-03-modules');
    await page.locator('#oaModSearch').fill('ticket');
    await page.locator('#oaModList .oa-row').first().waitFor();
    assert.match(await page.locator('#oaModList').innerText(), /Tickets/);
    await page.locator('#oaModSearch').blur();
    await shot(page, dev, tag + '-04-recherche');
    await page.locator('#oaModList .oa-row[href="#tickets"]').click();
    await page.waitForFunction(() => location.hash === '#tickets');
    await page.locator('#oaModules').waitFor({ state: 'hidden', timeout: 3000 }).catch(() => assert.fail('la feuille se ferme en ouvrant un module'));
    assert.equal(await activeTab(page), 'tickets');
    await page.locator('#oaModSearch').evaluate(i => { i.value = '' });

    // 4. Réglages sans compte : état d'Opale et version du site plus récente.
    await tab(page, 'settings');
    await page.locator('#oaSettings:not([hidden])').waitFor();
    assert.match(await page.locator('#oaSettings').innerText(), /Tu n'es pas connecté/);
    await page.locator('#oaStatus .oa-dot--on').waitFor();
    assert.match(await page.locator('#oaStatus').innerText(), /En ligne · 2 serveurs/);
    await page.locator('#oaUpdate:not([hidden])').waitFor();
    assert.match(await page.locator('.oa-version').first().innerText(), /version 1\.0\.0.*dashboard 1\.3\.1/);
    await shot(page, dev, tag + '-05-reglages-sans-compte');

    // 5. Connexion avec Discord (fenêtre native simulée) : retour dans le dashboard, connecté.
    await page.locator('#oaSettings [data-act="login"]').click();
    await page.waitForFunction(() => typeof state !== 'undefined' && state.session && state.session.user);
    assert.equal(lastNative(nlog, 'signIn').url, SERVER + '/auth/login');
    assert.equal(fake.jar.has('opale'), true);
    assert.ok(nlog.some(([n, d]) => n === 'Haptics.notification' && d.type === 'SUCCESS'), 'vibration de réussite');
    await page.locator('#logout:not([hidden])').waitFor();
    assert.equal(await page.locator('#oaWelcome').isHidden(), true);
    await page.waitForFunction(() => document.querySelectorAll('#servers option').length === 3);

    // 6. Choisir un serveur dans Réglages : il est gardé pour le prochain lancement.
    const gid = GUILDS[0].id;
    await tab(page, 'settings');
    await page.locator('#oaServer').selectOption(gid);
    await waitGuild(page, gid);
    assert.equal(await page.locator('#oaSettings').isHidden(), true);
    await page.waitForFunction(id => localStorage.getItem('opale-app-guild') === id, gid);
    await page.goto(APP + '/');
    await waitGuild(page, gid);
    assert.equal(new URL(page.url()).searchParams.get('guild'), gid, 'serveur rouvert au lancement');
    await page.locator('#main .module, #main .catcard').first().waitFor();
    await shot(page, dev, tag + '-06-accueil-connecte');
    await tab(page, 'settings');
    await page.locator('#oaSettings .oa-account').waitFor();
    assert.match(await page.locator('#oaSettings').innerText(), /Elaa[\s\S]*Connecté avec Discord[\s\S]*Équipe du serveur/);
    await shot(page, dev, tag + '-07-reglages');
    await tab(page, 'settings');
    assert.equal(await page.locator('#oaSettings').isHidden(), true, 'toucher l\'onglet actif ferme la feuille');

    // 7. Modération : dossiers et avertissement (requête avec origine et jeton CSRF, comme sur le site).
    await tab(page, 'moderation');
    await page.waitForFunction(() => location.hash === '#history');
    await page.locator('#historyData .listrow').first().waitFor();
    assert.equal(await activeTab(page), 'moderation');
    await shot(page, dev, tag + '-08-moderation');
    await page.locator('#warnID').fill('200000000000000042');
    await page.locator('#warnReason').fill('Spam répété');
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains('oa-kbd')), true, 'la barre d\'onglets se range pendant la saisie');
    await page.locator('#warnForm button[type="submit"]').click();
    await page.waitForFunction(() => /Avertissement #8/.test(document.querySelector('#toast').textContent));
    const warn = fake.log.find(r => r.path.endsWith('/history/warn'));
    assert.equal(warn.origin, SERVER);
    assert.equal(warn.csrf, fake.csrf());
    assert.deepEqual(JSON.parse(warn.body), { user: '200000000000000042', reason: 'Spam répété' });
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await page.waitForFunction(() => !document.documentElement.classList.contains('oa-kbd'));

    // 8. Tickets : réglages, enregistrement et export partagé avec la feuille de partage d'iOS.
    await tab(page, 'tickets');
    await page.waitForFunction(() => location.hash === '#tickets');
    await page.locator('#moduleForm').waitFor();
    await page.waitForTimeout(400);
    await shot(page, dev, tag + '-09-tickets');
    await page.locator('#exportModule').click();
    await page.waitForFunction(() => true);
    await new Promise(r => setTimeout(r, 300));
    const file = lastNative(nlog, 'Filesystem.writeFile');
    assert.equal(file.path, 'opale-tickets.json');
    assert.equal(file.directory, 'CACHE');
    assert.doesNotThrow(() => JSON.parse(Buffer.from(file.data, 'base64').toString('utf8')), 'export JSON lisible');
    assert.deepEqual(lastNative(nlog, 'Share.share').files, ['file:///var/mobile/Caches/opale-tickets.json']);
    await page.locator('#moduleForm button[type="submit"]').click();
    await page.waitForFunction(() => /Réglages enregistrés|Brouillon/.test(document.querySelector('#toast').textContent));
    const put = fake.log.find(r => r.method === 'PUT' && r.path.endsWith('/config/tickets'));
    assert.ok(put && put.csrf === fake.csrf() && put.origin === SERVER, 'enregistrement accepté par le serveur');

    // 9. Liens : site d'Opale et Discord ouverts dans Safari, liens copiés avec l'adresse du site.
    await page.evaluate(() => navigator.clipboard.writeText(location.origin + '/collaboration?guild=1'));
    assert.equal(lastNative(nlog, 'Clipboard.write').string, SERVER + '/collaboration?guild=1');
    await page.locator('#menu').click();
    await page.locator('#sidebar.open').waitFor();
    await page.waitForTimeout(350);
    await shot(page, dev, tag + '-10-menu');
    await page.locator('#sidebar .addbot').click();
    assert.equal(lastNative(nlog, 'Browser.open').url, SERVER + '/ajouter');
    await tab(page, 'home');
    assert.equal(await page.locator('#sidebar.open').count(), 0, 'un onglet ferme le menu');
    await page.evaluate(() => document.querySelector('#main').insertAdjacentHTML('beforeend', `<p id="qaLink"><code>${location.origin}/api/v1/me</code></p>`));
    await page.waitForFunction(s => document.querySelector('#qaLink').textContent === s + '/api/v1/me', SERVER);
    await page.evaluate(() => document.querySelector('#qaLink').remove());

    // 10. Hors connexion au lancement : message clair, puis reprise dès le retour du réseau.
    fake.setOffline(true);
    await page.reload();
    // Message du pont (« Pas de connexion à Opale ») ou, depuis le dashboard du site de décembre 2026, son propre message.
    await page.waitForFunction(() => /Pas de connexion à Opale|Connexion au serveur impossible/.test(document.querySelector('#main').innerText));
    fake.setOffline(false);
    await Promise.all([page.waitForNavigation(), page.evaluate(() => window.dispatchEvent(new Event('online')))]);
    await waitGuild(page, gid);

    // 11. Session expirée sur le serveur : l'appli propose de se reconnecter, puis on se reconnecte depuis l'en-tête.
    fake.sessions.clear();
    await tab(page, 'moderation');
    await page.locator('#oaWelcome:not([hidden])').waitFor();
    await Promise.all([page.waitForNavigation(), page.locator('#oaWelcome [data-act="preview"]').click()]);
    await page.waitForFunction(() => typeof state !== 'undefined' && state.session && !state.session.user);
    assert.equal(await page.locator('#oaWelcome').isHidden(), true);
    assert.match(await page.locator('#login').getAttribute('href'), /^\/auth\/login\?guild=/);
    await page.locator('#login').click();
    await waitGuild(page, gid);
    assert.equal(new URL(lastNative(nlog, 'signIn').url).searchParams.get('guild'), gid, 'reconnexion vers le même serveur');

    // 12. Déconnexion depuis l'en-tête du dashboard : session révoquée sur le serveur puis effacée de l'iPhone.
    const before = fake.log.length;
    await Promise.all([page.waitForNavigation(), page.locator('#logout').click()]);
    await page.waitForFunction(() => typeof state !== 'undefined' && state.session && !state.session.user);
    const out = fake.log.slice(before).find(r => r.path === '/api/logout');
    assert.ok(out && out.csrf && out.origin === SERVER, 'déconnexion envoyée avec le jeton CSRF');
    assert.ok(nlog.some(([n]) => n === 'signOut'), 'session effacée de l\'appareil');
    assert.equal(fake.jar.has('opale'), false);
    assert.equal(await page.evaluate(() => localStorage.getItem('opale-app-guild')), null);
    assert.equal(await page.locator('#login').isVisible(), true);

    assert.deepEqual(errors, [], 'aucune erreur JavaScript');
    console.log(`${tag} : accueil, aperçu, modules, réglages, connexion, serveur gardé, modération, tickets, export, liens, hors ligne, session expirée et déconnexion OK`);
  } finally { await browser.close() }
}

async function ipad(engineName) {
  const browser = await launch(engineName), fake = createFakeOpale(), nlog = [];
  try {
    for (const devName of ['ipad', 'ipadLandscape']) {
      const tag = engineName + '-' + (devName === 'ipad' ? 'ipad' : 'ipad-paysage');
      const { context, page, errors, dev } = await newDevice(browser, devName, fake, nlog);
      fake.signIn({ url: SERVER + '/auth/login' });
      await page.goto(APP + '/?guild=' + GUILDS[0].id);
      await waitGuild(page, GUILDS[0].id);
      await page.locator('#main .module, #main .catcard').first().waitFor();
      assert.equal(await noOverflow(page), true, 'pas de défilement horizontal');
      if (devName === 'ipadLandscape') {
        const side = await page.locator('#sidebar').boundingBox(), bar = await page.locator('.oa-tabs').boundingBox();
        assert.ok(bar.x >= side.x + side.width, 'la barre d\'onglets ne passe pas sur le menu');
        assert.ok(side.y >= dev.sat, 'le menu passe sous l\'heure');
      }
      await shot(page, dev, tag + '-01-accueil');
      await tab(page, 'modules');
      await page.locator('#oaModules:not([hidden])').waitFor();
      await shot(page, dev, tag + '-02-modules');
      await tab(page, 'tickets');
      await page.locator('#moduleForm').waitFor();
      await page.waitForTimeout(400);
      await shot(page, dev, tag + '-03-tickets');
      assert.deepEqual(errors, [], 'aucune erreur JavaScript');
      await context.close();
      console.log(`${tag} : accueil, modules et tickets OK`);
    }
  } finally { await browser.close() }
}

try {
  for (const e of engines) {
    await iphone(e);
    await ipad(e);
  }
  console.log('Aperçus : ' + out);
} finally {
  server.close();
}
