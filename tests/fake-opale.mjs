// Faux serveur d'Opale pour tester l'appli sans le vrai bot : mêmes adresses et mêmes règles que opale-bot.com
// (session par cookie « opale », modifications refusées sans la bonne origine et le jeton CSRF).
// Il remplace aussi le réseau de l'iPhone : un « bocal » de cookies comme HTTPCookieStorage dans l'appli.
export const SERVER = 'https://opale-bot.com';
export const GUILDS = [
  { id: '100000000000000001', name: 'Serveur de démo', icon: null },
  { id: '100000000000000002', name: 'Communauté test', icon: null }
];
const USER = { id: '200000000000000001', name: 'Elaa', avatar: null };
const iso = d => new Date(Date.UTC(2026, 11, d, 14, 30)).toISOString();

function guildData(g) {
  const id = n => '3000000000000000' + String(n).padStart(2, '0');
  return {
    guild: { id: g.id, name: g.name, members: 128, online: 42 },
    channels: [
      { id: id(1), name: 'Accueil', type: 4, parent: null, position: 0 },
      { id: id(2), name: 'général', type: 0, parent: id(1), position: 1 },
      { id: id(3), name: 'règlement', type: 0, parent: id(1), position: 2 },
      { id: id(4), name: 'annonces', type: 5, parent: id(1), position: 3 },
      { id: id(5), name: 'support', type: 0, parent: null, position: 4 },
      { id: id(6), name: 'Vocal', type: 2, parent: null, position: 5 }
    ],
    roles: [
      { id: g.id, name: '@everyone', color: 0 },
      { id: '400000000000000001', name: 'Modération', color: 0x3f6b57 },
      { id: '400000000000000002', name: 'Membre', color: 0x8a978f }
    ],
    emojis: [],
    config: {
      automod: { enabled: true, activeVersion: 12, updatedAt: iso(8) },
      tickets: { enabled: true, activeVersion: 12, updatedAt: iso(9) },
      welcome: { enabled: true, activeVersion: 12, updatedAt: iso(7) }
    }
  };
}
const HISTORY = {
  cases: [
    { case_number: 7, type: 'warn', reason: 'Spam dans #général', user_id: '200000000000000042', moderator_id: USER.id, created_at: iso(9), active: true },
    { case_number: 6, type: 'timeout', reason: 'Insultes', user_id: '200000000000000043', moderator_id: USER.id, created_at: iso(8), active: false },
    { case_number: 5, type: 'warn', reason: 'Publicité', user_id: '200000000000000044', moderator_id: USER.id, created_at: iso(6), cancelled: true }
  ],
  reports: [{ id: 12, reason: 'Lien suspect', message_author_id: '200000000000000045', channel_id: '300000000000000002', message_id: '500000000000000001', created_at: iso(9), status: 'open' }]
};
const TICKETS = { open: 3, archived: 41, opened: 44, closed: 41, rating: 4.6, ratingCount: 18, firstReplyMinutes: 12, byType: [], recent: [] };

export function createFakeOpale({ guilds = GUILDS } = {}) {
  const sessions = new Map(), jar = new Map(), log = [];
  let offline = false, n = 0;
  const reply = (status, data, headers = {}) => ({
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
    body: Buffer.from(JSON.stringify(data)).toString('base64')
  });
  const current = () => sessions.get(jar.get('opale'));

  function request({ url, method = 'GET', headers = {}, body }) {
    if (offline) return { __error: { message: 'The Internet connection appears to be offline.', code: 'NETWORK' } };
    const u = new URL(url), h = {};
    for (const [k, v] of Object.entries(headers || {})) h[k.toLowerCase()] = v;
    log.push({ method, path: u.pathname + u.search, origin: h.origin, csrf: h['x-csrf-token'], app: h['x-opale-app'], type: h['content-type'], body });
    if (u.origin !== SERVER) return reply(400, { error: 'Adresse inconnue.' });
    const p = u.pathname, s = current();
    if (p === '/health') return reply(200, { state: 'online', servers: 2, version: '1.4.0', dashboardBuild: '0123456789abcdef', modules: 160 });
    if (p === '/api/session') return reply(200, { configured: true, user: s ? s.user : null, csrf: s ? s.csrf : null });
    if (!p.startsWith('/api/')) return reply(404, { error: 'Introuvable.' });
    if (!s) return reply(401, { error: 'Connecte-toi avec Discord.' });
    let data = null;
    if (method !== 'GET') {
      if (h.origin !== SERVER || h['x-csrf-token'] !== s.csrf) return reply(403, { error: 'Requête non autorisée.' });
      if (!String(h['content-type'] || '').startsWith('application/json')) return reply(415, { error: 'JSON requis.' });
      try { data = JSON.parse(body || 'null') } catch { return reply(400, { error: 'JSON invalide.' }) }
    }
    if (p === '/api/logout' && method === 'POST') {
      sessions.delete(jar.get('opale'));
      jar.delete('opale');
      return reply(200, { ok: true });
    }
    if (p === '/api/guilds' && method === 'GET') return reply(200, guilds);
    const m = p.match(/^\/api\/guilds\/(\d{17,20})(?:\/(.+))?$/);
    if (!m) return reply(404, { error: 'Introuvable.' });
    const g = guilds.find(x => x.id === m[1]), rest = m[2] || '';
    if (!g) return reply(403, { error: 'Serveur inaccessible.' });
    if (!rest && method === 'GET') return reply(200, guildData(g));
    if (rest === 'history' && method === 'GET') return reply(200, HISTORY);
    if (rest === 'history/member' && method === 'GET') return reply(200, { cases: HISTORY.cases.slice(0, 1), notes: [] });
    if (rest === 'history/warn' && method === 'POST') return reply(200, { number: 8, delivered: true });
    if (rest === 'extra/tickets' && method === 'GET') return reply(200, TICKETS);
    if (rest.startsWith('config/') && method === 'PUT') return reply(200, { ...data, enabled: data && data.enabled !== false, activeVersion: 12, updatedAt: new Date().toISOString() });
    if (method === 'GET') return reply(200, {});
    return reply(200, { ok: true, message: 'Action effectuée.' });
  }

  // Fenêtre de connexion : Discord accepte, le serveur pose le cookie « opale » et renvoie vers le dashboard.
  function signIn({ url }) {
    const u = new URL(url);
    if (u.origin !== SERVER || u.pathname !== '/auth/login') return { __error: { message: 'Adresse de connexion invalide.', code: 'INVALID_URL' } };
    const sid = 'sid' + (++n);
    sessions.set(sid, { user: USER, csrf: 'csrf-' + n + '-' + Math.random().toString(36).slice(2) });
    jar.set('opale', sid);
    const guild = u.searchParams.get('guild');
    return { redirect: guild ? '/?guild=' + guild : '/' };
  }

  return {
    request, signIn, log, jar, sessions,
    signOut() { jar.delete('opale'); return {} },
    hasSession() { return { value: jar.has('opale') } },
    setOffline(v) { offline = !!v },
    csrf() { const s = current(); return s && s.csrf }
  };
}
