/* Ouverture instantanée : dernière copie des listes gardée sur l'appareil, seulement tant qu'on est connecté.
   Tout est effacé à la déconnexion ; une copie de plus de 30 jours n'est plus utilisée. */
window.LOC = (() => {
  /* jamais dans le cadre d'un autre site (piège à clics) */
  if (self !== top) { document.documentElement.style.display = 'none'; location.replace('about:blank'); }
  const TK = 'sb-tyzbletpcxdcrzseffyn-auth-token', P = 'pandora:c:', MAX = 30 * 864e5;
  const uid = () => { try { const t = JSON.parse(localStorage.getItem(TK)); return (t && t.user && t.user.id) || ''; } catch (e) { return ''; } };
  const raw = k => { const u = uid(); if (!u) return null;
    try { const v = JSON.parse(localStorage.getItem(P + k)); return v && v.u === u && Date.now() - v.at < MAX ? v : null; } catch (e) { return null; } };
  const wipe = () => {
    try { Object.keys(localStorage).filter(k => k.startsWith(P)).forEach(k => localStorage.removeItem(k)); } catch (e) {}
    try { if (window.caches) ['pandora-affiches', 'pandora-photos'].forEach(n => caches.delete(n).catch(() => {})); } catch (e) {}
    /* déconnecté = plus de nombre sur l'icône, plus de notifications sur cet appareil */
    try { if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {}); } catch (e) {}
    try { if (window.PushManager) navigator.serviceWorker.getRegistration('./').then(r => r && r.pushManager.getSubscription()).then(s => s && s.unsubscribe()).catch(() => {}); } catch (e) {}
  };
  if (!uid()) { wipe();
    /* pas connecté : retour à l'accueil avant d'avoir montré quoi que ce soit */
    const f = location.pathname.split('/').pop();
    if (/^(watchlist|univers|paris|monde|table|chat)\.html$/.test(f)) { document.documentElement.style.visibility = 'hidden'; try { sessionStorage.setItem('pandora:next', f); } catch (e) {} location.replace('./'); } }
  /* affiche ratée (réseau du téléphone) : nouvel essai après 1 s, 4 s, puis au retour du réseau ou sur la page */
  const TM = 'https://image.tmdb.org/', bad = new Set(), again = i => { const s = i.getAttribute('src'); if (s && s.startsWith(TM)) { i.removeAttribute('src'); i.setAttribute('src', s); } };
  document.addEventListener('error', e => { const i = e.target; if (!i || i.tagName !== 'IMG') return; const s = i.getAttribute('src') || ''; if (!s.startsWith(TM)) return;
    if (i._s !== s) { i._s = s; i._n = 0; }
    if (i._n < 2) setTimeout(() => { if (i.getAttribute('src') === s) again(i); }, i._n++ ? 4000 : 1000); else bad.add(i); }, true);
  const redo = () => { if (document.visibilityState !== 'visible') return; const L = [...bad]; bad.clear(); L.forEach(i => { if (i.isConnected) { i._n = 1; again(i); } }); };
  addEventListener('online', redo); document.addEventListener('visibilitychange', redo);
  let reg = false, back = false;
  /* nouvelle version : un bouton dans la barre du haut, jamais par-dessus la page */
  const pill = () => { if (document.getElementById('majPill')) return; const h = document.querySelector('#sh .in .cher'); if (!h) return;
    const b = document.createElement('button'); b.id = 'majPill'; b.type = 'button'; b.title = 'Une nouvelle version est prête'; b.textContent = 'Actualiser'; b.onclick = () => location.reload(); h.before(b); };
  return {
    uid,
    get: k => { const v = raw(k); return v ? v.d : null; },
    set: (k, d) => { const u = uid(); if (u) try { localStorage.setItem(P + k, JSON.stringify({ u, at: Date.now(), d })); } catch (e) {} },
    day: k => { const v = raw(k); return v ? new Date(v.at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : ''; },
    /* à appeler avec le client de la page : efface à la déconnexion, garde les pages sur l'appareil une fois connecté */
    start: client => client.auth.onAuthStateChange((ev, s) => {
      if (ev === 'SIGNED_OUT') { wipe(); return; }
      if (!s || reg || !navigator.serviceWorker) return; reg = true;
      navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'maj') pill(); });
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }),
    /* hors ligne : on recharge dès que le réseau revient */
    retry: () => { if (back) return; back = true;
      addEventListener('online', () => location.reload());
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && navigator.onLine) location.reload(); }); },
  };
})();
