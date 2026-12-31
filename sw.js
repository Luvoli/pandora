/* Garde les pages, la police et les affiches sur l'appareil. Les données (Supabase) ne passent jamais par ici. */
const PAGES = 'pandora-pages', AFFICHES = 'pandora-affiches', BASE = new URL('./', self.location).pathname;
const SHELL = ['index.html', 'watchlist.html', 'univers.html', 'paris.html', 'monde.html', 'table.html', 'chat.html', 'index.js', 'watchlist.js', 'univers.js', 'univers.css', 'univers-decor.js', 'paris.js', 'monde.js', 'table.js', 'chat.js', 'chat-coeur.js', 'chat-scene.js', 'scene.js', 'balle3d.js', 'mj.js', 'ui.css', 'ui.js', 'liste.css', 'liste.js', 'common.js', 'names.js', 'local.js', 'extras.js', 'extras.css', 'voeu.js', 'voeu.css', 'voeu-puits.webp', 'voeu-bancs.webp', 'voeu-bande.webp', 'vendor/supabase-2.119.0.js', 'vendor/fonts/bricolage.woff2', 'vendor/fonts/bricolage-ext.woff2', 'manifest.webmanifest'];
const key = f => new URL(f, self.location).href, CLES = new Set(SHELL.map(key));

/* tout est téléchargé avant d'être rangé : jamais un mélange de deux versions */
async function load() {
  const L = await Promise.all(SHELL.map(async f => { const r = await fetch(key(f), { cache: 'no-cache' }); if (!r.ok || r.redirected) throw new Error(f); return [key(f), r]; }));
  const c = await caches.open(PAGES); let diff = false;
  for (const [k, r] of L) { const old = await c.match(k); if (!old || await old.text() !== await r.clone().text()) { diff = true; break; } }
  if (diff) await Promise.all(L.map(([k, r]) => c.put(k, r)));
  return diff;
}
let last = 0;
async function check() {
  if (Date.now() - last < 6e4) return; last = Date.now();
  await new Promise(ok => setTimeout(ok, 2500)); // laisse d'abord la page se charger
  try { if (await load()) (await self.clients.matchAll({ type: 'window' })).forEach(c => c.postMessage('maj')); } catch (e) { last = 0; }
}
let dire = false; // une version plus ancienne est peut-être affichée : ses pages proposent « Actualiser »
self.addEventListener('install', e => e.waitUntil((async () => { const avant = await caches.has(PAGES); dire = await load() && avant; await self.skipWaiting(); })()));
self.addEventListener('activate', e => e.waitUntil((async () => { await caches.delete('pandora-polices'); await self.clients.claim();
  for (const [nom, reste] of [[PAGES, /\/essai|\/voeu\.\w+\?/], ['pandora-photos', /decoupes@1$/]]) if (await caches.has(nom)) { const c = await caches.open(nom); for (const r of await c.keys()) if (reste.test(r.url)) await c.delete(r); } // restes des pages d'essai
  if (dire) (await self.clients.matchAll({ type: 'window' })).forEach(c => c.postMessage('maj')); })()));

/* notifications : seulement vers les pages du site */
self.addEventListener('push', e => { let d = {}; try { d = e.data.json(); } catch (x) {}
  const icone = async () => { try { if (Number.isInteger(d.n) && d.n >= 0) await navigator.setAppBadge(d.n); } catch (x) {} }; // le nombre sur l'icône ; raté, le message s'affiche quand même
  const url = /^\.\/(watchlist\.html|univers\.html|paris\.html|monde\.html|table\.html|chat\.html)?$/.test(d.url || '') ? d.url : './';
  e.waitUntil(Promise.all([icone(), self.registration.showNotification(String(d.title || 'Pandora'), { body: String(d.body || ''), tag: String(d.tag || 'pandora'), icon: 'icon-192.png', data: { url } })
    .then(() => self.clients.matchAll({ type: 'window' })).then(L => L.forEach(c => c.postMessage('news')))])); });
/* la toucher ouvre la page avec la cloche déjà ouverte (le mot « cloche » est lu puis effacé par ui.js), ou le match lancé par l'autre ; pour une soirée, la boîte est sur l'accueil ; pour le chat, sa page montre déjà la journée */
self.addEventListener('notificationclick', e => { e.notification.close(); const to = key(e.notification.data.url), liste = /^(cine|ajout|suite|demain|resa|match)/.exec(e.notification.tag);
  e.waitUntil((liste ? caches.open(PAGES).then(c => c.put(key('cloche'), new Response(Date.now() + ' ' + liste[1]))).catch(() => {}) : Promise.resolve()).then(() => self.clients.matchAll({ type: 'window' })).then(async L => { const c = L[0];
    if (c) try { await c.focus(); return await c.navigate(to); } catch (x) {}
    return self.clients.openWindow(to); })); });

const cors = r => new Request(r.url, { mode: 'cors', credentials: 'omit' });
let mises = 0; // compter les affiches gardées coûte cher : seulement une fois de temps en temps
async function keep(name, k, res, max) {
  if (!res.ok || res.redirected) return;
  const c = await caches.open(name); await c.put(k, res);
  if (max && mises++ % 80 === 0) { const ks = await c.keys(); if (ks.length > max) await Promise.all(ks.slice(0, ks.length - max + 50).map(x => c.delete(x))); }
}
/* copie gardée d'abord ; refresh = on la renouvelle en arrière-plan */
async function first(e, name, req, refresh, max) {
  const hit = await caches.open(name).then(c => c.match(req.url));
  const net = () => fetch(req).then(r => { e.waitUntil(keep(name, req.url, r.clone(), max).catch(() => {})); return r; });
  if (!hit) return net();
  if (refresh) e.waitUntil(net().catch(() => {}));
  return hit;
}
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (u.origin === self.location.origin) {
    const k = u.pathname === BASE ? key('index.html') : u.origin + u.pathname; if (k === key('sw.js')) return;
    if (CLES.has(k)) {
      if (r.mode === 'navigate') e.waitUntil(check());
      e.respondWith(caches.open(PAGES).then(c => c.match(k)).then(hit => hit || fetch(r)));
    } else if (r.mode !== 'navigate' && u.pathname.startsWith(BASE)) e.respondWith(first(e, PAGES, r, true));
  }
  /* « reload » : une affiche déjà vue sans cors est inutilisable dans le cache du navigateur ; en dernier recours, la demande d'origine */
  else if (u.hostname === 'image.tmdb.org' || u.hostname === 'upload.wikimedia.org') e.respondWith(first(e, AFFICHES, new Request(r.url, { mode: 'cors', credentials: 'omit', cache: 'reload' }), false, 3600).catch(() => fetch(r)));
});
