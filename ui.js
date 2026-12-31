/* Pandora : barre commune, recherche partout, présence et actions en direct. Rien n'est affiché tant qu'on n'est pas connecté. */
window.UI = (() => {
  const P = { index:['Accueil','M4 10.5h16v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5zM3 6.5h18v4H3zM12 10.5v3.2'],
    watchlist:['Films','M3 8.5A1.5 1.5 0 0 1 4.5 7h15A1.5 1.5 0 0 1 21 8.5v1.8a1.8 1.8 0 0 0 0 3.4v1.8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 15.5v-1.8a1.8 1.8 0 0 0 0-3.4zM14.5 7v2.2M14.5 11v2M14.5 14.8V17'],
    univers:['Univers','M12 6.8a5.2 5.2 0 1 0 0 10.400 5.200 5.200 0 0 0 0-10.400M16.700 9.200c2.600-.9 4.500-1 4.900-.1.700 1.600-3.200 4.600-8.700 6.900s-10 2.900-10.600 1.300c-.4-1 .9-2.600 3.100-4.200'],
    paris:['Paris','M12 2.5V6M10.6 6h2.8M10.8 6 9.4 13.5M13.2 6l1.4 7.5M8.4 13.5h7.2M9.4 13.5 6.4 21M14.6 13.5l3 7.5M9 21c.1-2.2 1.3-3.6 3-3.6s2.9 1.4 3 3.6'],
    monde:['Monde','M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3.4 9.5h17.2M3.4 14.5h17.2M12 3c-5 5.4-5 12.6 0 18M12 3c5 5.4 5 12.6 0 18'],
    table:['À table','M3.5 11.5h17a8.5 8.5 0 0 1-5 7.7V21H8.5v-1.8a8.5 8.5 0 0 1-5-7.7zM9 8c-.9-1.1.9-2.2 0-3.5M13.5 8c-.9-1.1.9-2.2 0-3.5'],
    chat:['Chat','M5 4.300v8.700a7 7 0 0 0 14 0V4.300l-4.200 3a10 10 0 0 0-5.600 0zM9.300 12.300v.6M14.700 12.300v.6M10.800 16.200q1.200.9 2.400 0'] };
  const LOUPE = '<svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>';
  const CLOCHE = '<svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.8h-15zM10 21a2.2 2.2 0 0 0 4 0M12 5V3.2"/></svg>';
  const LOGO = '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="lgp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2fffd"/><stop offset=".45" stop-color="#9ff6ec"/><stop offset=".8" stop-color="#6fb6ff"/><stop offset="1" stop-color="#a98bff"/></linearGradient></defs><rect width="100" height="100" rx="24" fill="#0a2338"/><path fill="url(#lgp)" fill-rule="evenodd" d="M30 82 L30 18 L54 18 Q76 18 76 40 Q76 62 54 62 L44 62 L44 82 Z M44 31 L44 49 L53 49 Q62 49 62 40 Q62 31 53 31 Z"/><circle cx="80" cy="76" r="4.5" fill="#7af7ea"/><circle cx="70" cy="86" r="2.6" fill="#7aa8ff"/></svg>';
  const ici = (location.pathname.split('/').pop() || 'index.html').replace('.html', '') || 'index', url = p => p === 'index' ? './' : p + '.html';
  const $ = s => document.querySelector(s), sb = () => window.sb;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const nrm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const ico = p => `<svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><path d="${P[p][1]}"/></svg>`;
  /* le nom de la page du chat est privé : il vient de la copie de l'appareil, jamais du code */
  const nomChat = () => { const c = LOC.get('chat'), n = c && c.state && c.state.nom; P.chat[0] = typeof n === 'string' && n ? n.slice(0, 14) : 'Chat'; document.querySelectorAll('#sh nav a[href="chat.html"],#tb a[href="chat.html"]').forEach(a => { a.lastChild.data = P.chat[0]; }); return P.chat[0]; };
  const lien = p => `<a href="${url(p)}"${p === ici ? ' aria-current="page"' : ''}>${ico(p)}${esc(P[p][0])}</a>`;
  let monte = false, chan = null, ditT = null, eux = [], cle = Math.random().toString(36).slice(2, 8);

  /* ---------- barre du haut, barre du bas ---------- */
  function monter(){
    if (monte || !document.body || !(window.LOC && LOC.uid())) return; monte = true; document.body.classList.add('in'); nomChat();
    const h = document.createElement('header'); h.id = 'sh';
    h.innerHTML = `<div class="in"><a class="logo" href="./" aria-label="Accueil">${LOGO}</a><nav aria-label="Pages">${Object.keys(P).map(lien).join('')}</nav><div class="sp"><span class="dit" role="status"></span></div>
      <button type="button" class="cher" aria-label="Chercher partout">${LOUPE}<span>Chercher partout</span><kbd>Ctrl K</kbd></button><button type="button" class="clo" aria-label="Nouveautés">${CLOCHE}<b hidden></b></button><button type="button" class="duo2" aria-label="Qui est là ?"><i data-k="s"></i><i data-k="w"></i></button></div>`;
    const t = document.createElement('nav'); t.id = 'tb'; t.setAttribute('aria-label', 'Pages'); t.innerHTML = Object.keys(P).map(lien).join('');
    document.body.prepend(h); document.body.append(t);
    h.querySelector('.logo').onclick = logo; h.querySelector('.cher').onclick = () => chercher(); h.querySelector('.clo').onclick = () => annonces(); h.querySelector('.duo2').onclick = e => { e.stopPropagation(); qui(); };
    if (/Mac|iPhone|iPad/.test(navigator.platform)) h.querySelector('kbd').textContent = '⌘ K';
    NV = nvLu(LOC.get('news')); cloche(); nouvelles(); depuisNotif();
    initiales(); presence(); const c = clinLu(); if (c[0] === 5 && Date.now() - c[1] < 4000) clin();
  }
  /* 5 touches rapides sur le logo : un clin d'œil caché, chargé seulement à ce moment-là. Le compte suit d'une page à l'autre, car le logo ramène à l'accueil */
  /* les sons privés (« Hee-hee ! », ouverture de la Poké Ball) : lus dans la base après connexion (lignes « photo:cri », « photo:balle »), gardés sur l'appareil et effacés à la déconnexion comme les photos.
     voix(nom) prépare, dans un toucher ; son(nom) joue ; chut() coupe en douceur. Sur iPhone ils se mêlent à la musique en cours et se taisent en mode silencieux */
  const SONS = { cri:'photo/cri@1', balle:'photo/balle@1' }, prets = {}; let ac = null, joue = null, tourS = 0, dodo = 0;
  const dort = ms => { clearTimeout(dodo); dodo = setTimeout(() => ac.suspend().catch(() => {}), ms); };
  function voix(n = 'cri'){ const C = window.AudioContext || window.webkitAudioContext, ua = navigator.userActivation; if (!C || (ua && !ua.hasBeenActive)) return; try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; ac = ac || new C(); } catch (e) { return; }
    const ouvre = () => ac.resume().catch(() => {}); ouvre(); if (ac.state !== 'running') ['touchend', 'click'].forEach(k => addEventListener(k, ouvre, { once:true, capture:true })); dort(40000);
    prets[n] = prets[n] || litSon(n).catch(() => null).then(b => { if (!b) delete prets[n]; return b; }); }
  async function litSon(n){ let c = null, s = null; const u = new URL(SONS[n], location.href).href; try { c = await caches.open('pandora-photos'); const h = await c.match(u); if (h) s = await h.text(); } catch (e) {}
    if (!s && sb()) { const { data } = await sb().from('lists').select('state').eq('id', 'photo:' + n).maybeSingle(); s = data && data.state && data.state.src; if (s && c) c.put(u, new Response(s)).catch(() => {}); }
    const m = /^data:audio\/mpeg;base64,([A-Za-z0-9+/=]+)$/.exec(s || ''); return m && ac.decodeAudioData(Uint8Array.from(atob(m[1]), x => x.charCodeAt(0)).buffer); }
  function son(n){ if (!ac || !prets[n]) return; chut(); const k = tourS, t = performance.now(); // pas prêt à temps : on se tait plutôt que de sonner en retard
    Promise.all([prets[n], ac.state === 'running' ? 0 : ac.resume()]).then(([b]) => { if (!b || k !== tourS || performance.now() - t > 400) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.connect(g); g.connect(ac.destination); s.start(); joue = { s, g }; dort(b.duration * 1000 + 1200); }).catch(() => {}); }
  function chut(){ tourS++; if (!joue) return; const { s, g } = joue; joue = null; try { g.gain.setTargetAtTime(0, ac.currentTime, .05); s.stop(ac.currentTime + .3); } catch (e) {} }

  /* une image, un film ou un texte privé (ligne « photo:<n> ») : l'appareil d'abord, la base ensuite. v = version ; met = remplace la copie */
  async function prive(n, v = 1, met){ let c = null; const u = new URL('photo/' + n + '@' + v, location.href).href; try { c = await caches.open('pandora-photos'); if (met) { await c.put(u, new Response(met)); return met; } const h = await c.match(u); if (h) return await h.text(); } catch (e) {} if (met || n === 'chat' || !sb()) return met || '';
    const { data } = await sb().from('lists').select('state').eq('id', 'photo:' + n).maybeSingle(), s = data && data.state && data.state.src; if (typeof s !== 'string') return ''; if (c) c.put(u, new Response(s)).catch(() => {}); return s; }

  const CLIN = 'pandora:clin', clinLu = () => { try { return JSON.parse(sessionStorage.getItem(CLIN)) || [0, 0]; } catch (e) { return [0, 0]; } }, clinNote = n => { try { sessionStorage.setItem(CLIN, JSON.stringify([n, Date.now()])); } catch (e) {} };
  function clin(){ setTimeout(() => clinNote(0), 700); if (window.MJ) return MJ(); const s = document.createElement('script'); s.src = 'mj.js'; s.onload = () => MJ(); s.onerror = () => s.remove(); document.head.append(s); }
  function logo(e){ if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; const [n, q] = clinLu(), k = n < 5 && Date.now() - q < 1800 ? n + 1 : 1; clinNote(k); if (k > 2) voix(); if (ici === 'index') { e.preventDefault(); scrollTo({ top:0, behavior:'smooth' }); } if (k === 5) { e.preventDefault(); clin(); } }
  function demonter(){ monte = false; LX = NV = null; nvNeuf.clear(); ['#sh', '#tb', '#pop', '#chd', '#choix', '#nvd'].forEach(s => { const e = $(s); if (e) e.remove(); }); document.body.classList.remove('in'); eux = []; if (chan && sb()) { sb().removeChannel(chan); chan = null; } }
  const moi = () => (window.NAMES && NAMES.me) || '', autre = () => ({ w:'s', s:'w' }[moi()] || '');
  function initiales(){ document.querySelectorAll('#sh .duo2 i').forEach(i => { const k = i.dataset.k, n = (window.NAMES && NAMES[k]) || ''; i.textContent = (n || k).charAt(0).toUpperCase(); const la = k === moi() || eux.some(x => x.k === k); i.className = la ? 'on' + (k !== moi() ? ' eux' : '') : ''; }); }
  document.addEventListener('names', () => { initiales(); if (monte) { presence(); nouvelles(); } });

  /* ---------- direct : seulement des canaux privés, réservés aux deux membres ; on présente sa session avant de s'abonner ---------- */
  const canal = (nom, plus) => sb().channel(nom, { config:{ private:true, ...plus } });
  async function ecouter(c, suite){ try { await sb().realtime.setAuth(); } catch (e) {} if (sb().getChannels().includes(c)) c.subscribe(suite); }
  async function presence(){
    if (chan || !sb() || !moi() || document.visibilityState !== 'visible' || !sb().realtime) return;
    chan = canal('pandora', { presence:{ key:moi() + cle }, broadcast:{ self:false } }); const c = chan;
    const lire = () => { const st = c.presenceState ? c.presenceState() : {}; eux = Object.values(st).flat().filter(x => x && x.k === autre()).map(x => ({ k:x.k, p:P[x.p] ? x.p : 'index' })); initiales(); if ($('#pop')) qui(true); emit('la', eux); };
    c.on('presence', { event:'sync' }, lire);
    c.on('broadcast', { event:'dit' }, m => { const p = m && m.payload; if (p && p.k === autre() && typeof p.t === 'string') dire((NAMES[p.k] || 'L’autre') + ' ' + p.t.slice(0, 120)); });
    c.on('broadcast', { event:'news' }, m => { if (m && m.payload && m.payload.k === moi()) nouvelles(true); });
    ecouter(c, s => { if (s === 'SUBSCRIBED' && c.track) c.track({ k:moi(), p:ici }).catch(() => {}); });
  }
  document.addEventListener('visibilitychange', () => { document.documentElement.classList.toggle('arret', document.visibilityState !== 'visible');
    if (document.visibilityState === 'visible') { if (monte) { presence(); nouvelles(); } } else if (chan) { const c = chan; chan = null; eux = []; sb().removeChannel(c); initiales(); } });
  function dire(t){ const d = $('#sh .dit'); if (!d) return; d.textContent = t; d.classList.add('on'); clearTimeout(ditT); ditT = setTimeout(() => d.classList.remove('on'), 5000); }
  /* « a ajouté Hope » : prévient l'autre tout de suite s'il est sur le site */
  const fait = t => { if (chan && eux.length) chan.send({ type:'broadcast', event:'dit', payload:{ k:moi(), t:String(t).slice(0, 120) } }); };
  function qui(maj){ const old = $('#pop'); if (old) { old.remove(); if (!maj) return; } const d = document.createElement('div'); d.id = 'pop'; const o = eux[0], a = autre();
    d.innerHTML = `<p class="on">${esc(NAMES[moi()] || 'Toi')}<small>toi</small></p>${a ? `<p class="${o ? 'on' : ''}">${esc(NAMES[a] || '')}<small>${o ? 'sur ' + (o.p === 'index' ? 'l’accueil' : esc(P[o.p][0])) : 'pas sur le site'}</small></p>` : ''}${o && o.p !== ici ? `<a class="bt fort" href="${url(o.p)}">Rejoindre</a>` : ''}`;
    document.body.append(d); }
  document.addEventListener('click', e => { const p = $('#pop'); if (p && !p.contains(e.target)) p.remove(); });

  /* ---------- la cloche : tout ce qui a été annoncé (films ajoutés par l'autre, retours au ciné, suites, sorties, soirées, réservations), en entier.
     Le nombre = ce qui n'a pas encore été vu ; ouvrir la cloche le remet à zéro, sur tous les appareils de cette personne (supabase/push.sql) ---------- */
  let NV = null, nvT = 0, nvEn = false, nvEncore = false, nvKo = false; const nvNeuf = new Set();
  const nvLu = d => d && Array.isArray(d.l) ? { n:+d.n || 0, h:+d.h || 0, l:d.l.filter(a => a && Array.isArray(a.x) && a.x.length) } : null, nvOuvert = () => { const d = $('#nvd'); return !!d && d.open; };
  function cloche(){ const b = $('#sh .clo'); if (!b) return; const n = NV ? NV.n : 0, i = b.querySelector('b'), av = i.dataset.n; i.dataset.n = n; i.hidden = !n; i.textContent = n > 99 ? '99+' : n; b.setAttribute('aria-label', n ? 'Nouveautés : ' + n + ' à voir' : 'Nouveautés'); if (av != null && n > +av) { b.classList.remove('sonne'); void b.offsetWidth; b.classList.add('sonne'); } }
  /* le même nombre sur l'icône de Pandora (écran d'accueil du téléphone) ; sw.js le met aussi à jour quand un message arrive */
  const pastille = n => { try { const p = n ? navigator.setAppBadge && navigator.setAppBadge(n) : navigator.clearAppBadge && navigator.clearAppBadge(); if (p) p.catch(() => {}); } catch (e) {} };
  async function nouvelles(vite){ if (!monte || !sb() || (!vite && Date.now() - nvT < 4000)) return; if (nvEn) { nvEncore = nvEncore || !!vite; return; } nvEn = true; nvT = Date.now();
    try { const { data, error } = await sb().rpc('nouvelles'), d = error ? null : nvLu(data); nvKo = !d; if (monte) { if (d) { NV = d; LOC.set('news', d); } if (nvOuvert()) { nvDessin(); nvVues(); } cloche(); if (d) pastille(NV.n); /* sur la page du chat, ses rappels du jour sont déjà sous les yeux */ if (d && d.n && ici === 'chat' && document.visibilityState === 'visible' && NV.l.every(a => !a.neuf || a.k === 'chat')) nvVues(); } } catch (e) { nvKo = true; }
    nvEn = false; if (nvEncore) { nvEncore = false; nouvelles(true); } }
  function nvVues(){ if (!NV || !NV.n || !sb()) return; NV.l.forEach(a => { a.neuf = false; }); NV.n = 0; LOC.set('news', NV); cloche(); pastille(0); sb().rpc('nouvelles_vues', { h:NV.h }).then(r => { if (r && r.error) nvT = 0; }, () => { nvT = 0; }); }
  const nvJour = t => { const d = new Date(t), z = x => new Date(x.getFullYear(), x.getMonth(), x.getDate(), 12), n = Math.round((z(new Date()) - z(d)) / 864e5); return n <= 0 ? 'aujourd’hui' : n === 1 ? 'hier' : d.toLocaleDateString('fr-FR', n < 7 ? { weekday:'long' } : { day:'numeric', month:'long' }); };
  const nvQuand = t => nvJour(t) + ' à ' + new Date(t).toLocaleTimeString('fr-FR', { hour:'numeric', minute:'2-digit' }).replace(':', ' h ').replace(' h 00', ' h');
  /* « demain » ne veut plus rien dire le surlendemain : on écrit la date */
  const nvTitre = a => nvJour(a.at) === 'aujourd’hui' ? a.t : String(a.t).replace('demain', 'le ' + new Date(a.at + 864e5).toLocaleDateString('fr-FR', { day:'numeric', month:'long' }));
  const nvIm = x => `<i>${/^\/[\w-]+\.(jpg|png)$/.test(x.p || '') ? `<img src="https://image.tmdb.org/t/p/w185${x.p}" alt="" loading="lazy">` : esc(String(x.t).charAt(0))}</i><b>${esc(x.t)}</b>`;
  function nvDessin(){ const d = $('#nvd'), R = d && d.querySelector('.res'); if (!R) return; const L = NV ? NV.l : []; L.forEach(a => { if (a.neuf) nvNeuf.add(a.id); });
    let vieux = false; const A = [], bouton = (o, cl, corps) => o ? (A.push(o), `<button type="button" class="${cl}" data-i="${A.length - 1}">${corps}</button>`) : `<span class="${cl}">${corps}</span>`;
    const H = L.map(a => { const neuf = nvNeuf.has(a.id), sep = !neuf && !vieux && nvNeuf.size ? '<h3>Avant</h3>' : ''; if (!neuf) vieux = true;
      const corps = a.k === 'match' ? bouton(['watchlist', { a:'match' }], 'nl', esc(a.x[0].t)) : a.k === 'soiree' ? bouton(nvJour(a.at) === 'aujourd’hui' && ['index', { a:'boite' }], 'nl', esc(a.x.map(x => x.t).join(', '))) : a.k === 'resa' || a.k === 'chat' ? a.x.map(x => bouton(x.m && [a.k === 'chat' ? 'chat' : 'monde', { id:x.m }], 'nl', esc(x.t))).join('')
        : a.k === 'vu' ? '<div class="nvg">' + a.x.map(x => { const v = suivi({ ...x.v, t:x.t, c:x.c }), im = nvIm(x), i = x.i ? A.push(['watchlist', { id:x.i }]) - 1 : -1; return v ? `<a class="nf" href="${esc(v.u)}" target="_blank" rel="noopener noreferrer">${im}<small>${v.n} ↗</small></a>` : i < 0 ? `<span class="nf">${im}</span>` : `<button type="button" class="nf" data-i="${i}">${im}</button>`; }).join('') + '</div>'
        : '<div class="nvg">' + a.x.map(x => bouton(x.i ? ['watchlist', a.k === 'cine' ? { cine:x.i } : { id:x.i }] : x.s && ['watchlist', { su:x.s }], 'nf', `${nvIm(x)}${x.y ? `<small>${esc(x.y)}</small>` : ''}`)).join('') + '</div>';
      return sep + `<section${neuf ? ' class="neuf"' : ''}><h4><span>${esc(nvTitre(a))}</span><small>${esc(nvQuand(a.at))}</small></h4>${corps}</section>`; }).join('') || `<p class="vide">${NV ? 'Rien de nouveau pour l’instant.' : nvKo ? 'Impossible de lire les nouveautés : pas de réseau ?' : 'Un instant…'}</p>`; R._A = A; if (R._h !== H) { R._h = H; R.innerHTML = H; } }
  function annonces(){ if (!monte) return; let d = $('#nvd');
    if (!d) { d = document.createElement('dialog'); d.id = 'nvd'; d.setAttribute('aria-label', 'Nouveautés'); d.innerHTML = '<div class="haut"><h2>Nouveautés</h2><button type="button" class="bt nu" data-x>Fermer</button></div><div class="res"></div>'; document.body.append(d);
      d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-x]')) return d.close(); const b = e.target.closest('[data-i]'), o = b && d.querySelector('.res')._A[+b.dataset.i]; if (o) { d.close(); aller(o[0], o[1]); } });
      d.addEventListener('close', () => nvNeuf.clear()); }
    if (d.open) return; nvDessin(); d.showModal(); d.querySelector('.res').scrollTop = 0; nvVues(); nouvelles(true); }
  /* arrivée par une notification du téléphone (sw.js laisse un mot dans le cache) : la liste entière s'ouvre toute seule */
  async function depuisNotif(){ try { const c = await caches.open('pandora-pages'), u = new URL('cloche', location.href).href, r = await c.match(u); if (!r) return; await c.delete(u); const [t, k] = (await r.text()).split(' '); if (!(Date.now() - t < 60000)) return; if (k === 'match') return aller('watchlist', { a:'match' }); for (let n = 0; !sb() && n < 60; n++) await new Promise(ok => setTimeout(ok, 100)); await nouvelles(true); annonces(); } catch (e) {} }
  if (navigator.serviceWorker && navigator.serviceWorker.addEventListener) navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'news') nouvelles(true); });

  /* ---------- lieux : photo libre (Wikimedia Commons) et site officiel, dans la ligne « lieux » réservée aux membres ---------- */
  let LX = null; const lieu = (p, id) => (((LX || (LX = (window.LOC && LOC.get('lieux')) || {}))[p]) || {})[id] || {};
  const lieux = v => { if (!v || JSON.stringify(v) === JSON.stringify(LX)) return false; LX = v; LOC.set('lieux', v); return true; };
  const vue = (i, w) => /^(en\/)?(thumb\/)?[0-9a-f]\/[0-9a-f]{2}\/[\w%.,~+-]+(\/960px-[\w%.,~+-]+)?$/.test(i || '') ? 'https://upload.wikimedia.org/wikipedia/' + (/^en/.test(i) ? '' : 'commons/') + i.replace('/960px-', '/' + w + 'px-') : '';
  const credit = i => 'https://' + (/^en/.test(i) ? 'en.wikipedia' : 'commons.wikimedia') + '.org/wiki/File:' + i.replace(/^(en\/)?(thumb\/)?/, '').split('/')[2];
  /* lieu fermé du jour « du » au jour « au » (x.ko = [premier jour fermé, dernier jour fermé], vide = sans limite) : jamais proposé au hasard */
  const clos = (x, du, au) => { const k = x && x.ko; return Array.isArray(k) && (!k[0] || k[0] <= du) && (!k[1] || k[1] >= (au || du)); };

  /* où noter un titre vu, avec l'adresse de sa fiche : AniList pour un animé (série ou film), Serializd pour les autres séries, Letterboxd pour les autres films.
     o.al = numéro AniList (watchlist.js le cherche tout seul) ; à défaut, la recherche du site */
  const anime = o => o.c === 'anime' || (o.lg === 'ja' && (o.ge || []).includes(16));
  const suivi = o => { const q = encodeURIComponent(String(o.t || '').replace(/\s+[·–-]\s+Saisons?\s.*$/i, '')), m = /^([mt])(\d+)$/.exec(o.tm || ''), tv = m ? m[1] === 't' : /^a?serie$/.test(o.c);
    if (anime(o)) return { n:'AniList', u:+o.al > 0 ? 'https://anilist.co/anime/' + +o.al + '/' : 'https://anilist.co/search/anime?search=' + q };
    if (tv) return m ? { n:'Serializd', u:'https://www.serializd.com/show/' + (nrm(o.t).replace(/ /g, '-') || 'serie') + '-' + m[2] } : null;
    return { n:'Letterboxd', u:m ? 'https://letterboxd.com/tmdb/' + m[2] + '/' : 'https://letterboxd.com/search/films/' + q + '/' }; };

  /* ordre des films en salle (Films, accueil ; même règle pour le widget, supabase/widget.sql) : carte UGC d'abord, puis ceux qui partent bientôt (dernier jour connu, puis le moins de jours),
     puis les anciens films avant les nouveautés, puis la prochaine séance. x = { k carte, j jours de séance triés, c catégorie } */
  const salle = (a, b) => { const s = (x, y) => x < y ? -1 : x > y ? 1 : 0; return !!b.k - !!a.k || s(a.j[a.j.length - 1], b.j[b.j.length - 1]) || a.j.length - b.j.length || (a.c === 'cine') - (b.c === 'cine') || s(a.j[0], b.j[0]); };

  /* ---------- petit choix multiple : une liste à cocher sous un bouton ---------- */
  function cocher(b, L, sel, fait){ const O = $('#choix'); if (O) { O.remove(); if (O._b === b) return; }
    const d = document.createElement('div'); d.id = 'choix'; d._b = b; d.setAttribute('role', 'group'); d.setAttribute('aria-label', b.getAttribute('aria-label') || b.textContent); b.setAttribute('aria-expanded', 'true');
    const dessin = () => { d.innerHTML = L().map(([v, t, n]) => `<button type="button" role="checkbox" aria-checked="${sel().includes(v)}" data-c="${esc(v)}"><i></i><span>${esc(t)}</span>${n == null ? '' : `<small>${n}</small>`}</button>`).join('') + (sel().length ? '<button type="button" class="tout" data-tout>Tout enlever</button>' : ''); };
    const fin = () => { d.remove(); b.setAttribute('aria-expanded', 'false'); removeEventListener('pointerdown', dehors, true); removeEventListener('keydown', clavier, true); removeEventListener('scroll', place, true); removeEventListener('resize', place); };
    const dehors = e => { if (!d.contains(e.target) && !b.contains(e.target)) fin(); }, clavier = e => { if (e.key === 'Escape') { e.preventDefault(); fin(); b.focus(); } else if (/^Arrow(Up|Down)$/.test(e.key) && d.contains(document.activeElement)) { e.preventDefault(); const K = [...d.querySelectorAll('button')], i = K.indexOf(document.activeElement); K[(i + (e.key === 'ArrowDown' ? 1 : K.length - 1)) % K.length].focus(); } };
    const place = () => { if (!b.isConnected || !d.isConnected) return fin(); const r = b.getBoundingClientRect(), w = d.offsetWidth, bas = innerHeight - r.bottom - 16, haut = r.top - 16, dessus = bas < 220 && haut > bas; d.style.left = Math.max(10, Math.min(r.left, innerWidth - w - 10)) + 'px'; d.style.maxHeight = Math.max(160, dessus ? haut : bas) + 'px'; d.style.top = dessus ? 'auto' : r.bottom + 6 + 'px'; d.style.bottom = dessus ? innerHeight - r.top + 6 + 'px' : 'auto'; };
    d.onclick = e => { const c = e.target.closest('button'); if (!c) return; const v = c.dataset.c, S = sel(); fait(v == null ? [] : S.includes(v) ? S.filter(x => x !== v) : [...S, v]); dessin(); const n = v != null && [...d.querySelectorAll('[data-c]')].find(x => x.dataset.c === v); (n || d.querySelector('button')).focus({ preventScroll:true }); };
    d._fin = fin; dessin(); (b.closest('dialog') || document.body).append(d); place(); addEventListener('pointerdown', dehors, true); addEventListener('keydown', clavier, true); addEventListener('scroll', place, true); addEventListener('resize', place); }

  /* une fenêtre s'ouvre : le clavier part de la fenêtre elle-même, pas du premier bouton (qui se retrouvait entouré sans raison) */
  { const D = HTMLDialogElement.prototype, o = D.showModal; D.showModal = function(){ this.tabIndex = -1; o.call(this); this.focus({ preventScroll:true }); }; }

  /* ---------- d'une page à l'autre : ce qu'il faut ouvrir en arrivant (gardé dans l'onglet, jamais dans l'adresse) ---------- */
  const aller = (p, o) => { try { sessionStorage.setItem('pandora:go', JSON.stringify({ p, at:Date.now(), ...o })); } catch (e) {} if (p === ici) { fermer(); if (!emit('go', prendre())) location.reload(); } else location.href = url(p); };
  const prendre = () => { try { const g = JSON.parse(sessionStorage.getItem('pandora:go')); if (!g || g.p !== ici) return null; sessionStorage.removeItem('pandora:go'); return Date.now() - g.at < 60000 ? g : null; } catch (e) { return null; } };
  const EC = {}; const on = (n, f) => { (EC[n] = EC[n] || []).push(f); }, emit = (n, x) => { (EC[n] || []).forEach(f => f(x)); return !!(EC[n] || []).length; };
  /* la page est prête : elle dit comment ouvrir ce qu'on lui demande */
  const pret = f => { if (!EC.go) on('go', g => g && f(g)); const g = prendre(); if (g) f(g); };

  /* ---------- recherche partout ---------- */
  const CAT = { film:'Film', serie:'Série', afilm:'Film d’animation', aserie:'Série d’animation', anime:'Animé', cine:'Au cinéma', stream:'En streaming' };
  let IDX = null, sel = 0, SAG = null, sagV = ''; // SAG = les sagas déjà lues (plusieurs milliers de titres), relues seulement si une liste a changé
  const fiches = l => { const s = (l && l.state) || {}, z = k => s[k] || {}, G = {}, o = []; ((l && l.seed) || []).concat(s.customGroups || []).forEach(g => { if (!z('removedGroups')[g.id]) G[g.id] = (z('gedits')[g.id] || {}).t || g.t; });
    const add = (x, id, gid) => { if (G[gid] && x.n && !z('removed')[id] && !z('deleted')[id]) o.push({ id, t:x.n, s:[G[gid], x.place].filter(Boolean).join(' · '), n:x.note || '', v:!!z('done')[id] }); };
    ((l && l.seed) || []).forEach(g => (g.items || []).forEach(i => { const e = z('edits')[i.n] || {}; add({ ...i, ...e }, i.n, e.g || g.id); })); (s.custom || []).forEach(i => add(i, i.id, i.g)); return o; };
  async function charger(suite){
    const C = { l:LOC.get('liste'), p:LOC.get('paris'), m:LOC.get('monde'), t:LOC.get('table'), c:LOC.get('chat') };
    const uni = LOC.get('univers');
    const manque = [!C.p && 'paris', !C.m && 'monde', !C.t && 'table', !C.c && 'chat'].filter(Boolean);
    try { if (manque.length) { const { data } = await sb().from('lists').select('id,state,seed').in('id', manque); (data || []).forEach(r => { C[r.id[0]] = r; }); }
      if (!Array.isArray(C.l)) { C.l = []; for (let f = 0;; f += 1000) { const { data, error } = await sb().from('items').select('id,data').range(f, f + 999); if (error) break; C.l.push(...data.map(r => [r.id, r.data])); if (data.length < 1000) break; } } } catch (e) {}
    const A = [], m = (p, x) => A.push({ p, ...x, q:' ' + nrm([x.t, x.s, x.n].join(' ')), k:nrm(x.t) });
    (C.l || []).forEach(([id, o]) => m('watchlist', { id, t:o.t, s:[CAT[o.c] || '', o.se ? 'saison ' + o.se : '', o.y, o.i].filter(Boolean).join(' · '), n:o.g || '', i:/^\/[\w-]+\.(jpg|png)$/.test(o.p || '') ? o.p : '', v:!!o.v }));
    fiches(C.p).forEach(x => m('paris', x)); fiches(C.m).forEach(x => m('monde', x));
    ((C.t && C.t.state && C.t.state.items) || []).forEach(x => x && x.n && m('table', { id:x.id, t:x.n, s:[x.k === 'r' ? 'Resto' : 'Recette', x.c, x.q].filter(Boolean).join(' · '), n:(x.ing || []).join(' '), v:!!x.d }));
    { const s = (C.c && C.c.state) || {}, nu = x => String(x || '').replace(/\*\*/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1'), jj = d => { const x = new Date(d + 'T12:00'); return isNaN(x) ? '' : x.toLocaleDateString('fr-FR', { day:'numeric', month:'long' }); };
      (s.taches || []).forEach(x => x && x.t && m('chat', { id:'t:' + x.id, t:nu(x.t), s:['À faire', jj(x.d), x.p].filter(Boolean).join(' · '), n:nu(x.x), v:!!x.ok }));
      (s.achats || []).forEach(x => x && x.n && m('chat', { id:x.id, t:x.n, s:['Achat', +x.p > 0 ? (+x.p).toLocaleString('fr-FR', { minimumFractionDigits:x.p % 1 ? 2 : 0 }) + ' €' : ''].filter(Boolean).join(' · '), n:nu(x.s), v:x.st === 'recu', w:'reçu' }));
      (s.rubriques || []).forEach(r => (r.blocs || []).forEach(b => b && b.t && m('chat', { id:r.id + '/' + b.id, t:b.t, s:r.t, n:nu([b.x, ...(b.L || []).map(l => typeof l === 'string' ? l : Object.values(l || {}).filter(v => typeof v === 'string').join(' '))].join(' ')) }))); }
    const ver = U => JSON.stringify(((U && U.L) || []).map(u => u && [u.i, u.v, u.t]));
    if (SAG && uni && ver(uni) === sagV) { IDX = A.concat(SAG); return suite(); }
    IDX = A; suite();
    /* les sagas de la page Univers viennent ensuite : leurs listes sont sur l'appareil si on les a déjà ouvertes, sinon lues une fois */
    try { let U = uni; if (!U) { const { data } = await sb().from('lists').select('state').eq('id', 'univers').maybeSingle(); U = data && data.state; if (U) LOC.set('univers', U); }
      const F = ((U && U.L) || []).filter(u => u && /^[a-z]{2,8}$/.test(u.i)).flatMap(u => ['voir', 'lire'].filter(k => u.n && u.n[k] > 0).map(k => [u, k])), T = await Promise.all(F.map(([u, k]) => prive('univers-' + u.i + (k === 'lire' ? '-l' : ''), +U.v || 0).catch(() => '')));
      const souffle = () => new Promise(r => setTimeout(r)); let n = 0; // par petits morceaux : la frappe reste fluide
      for (const [i, [u, k]] of F.entries()) { let f = null; try { f = JSON.parse(T[i]); } catch (e) {} await souffle();
        for (const s of (f && f.S) || []) for (const x of s.L || []) if (x && x.t) { m('univers', { id:u.i + (k === 'lire' ? '-l' : '') + ':' + x.i, t:x.t, s:[u.t, x.k, x.y].filter(Boolean).join(' · '), n:u.t, u:1 }); if (++n % 400 === 0) await souffle(); } } if (T.every(Boolean)) { SAG = A.filter(x => x.p === 'univers'); sagV = ver(U); } } catch (e) {}
    suite(); }
  const RAC = [['index', 'boite', 'Lancer la Poké Ball', 'Une soirée tirée au sort'], ['watchlist', 'nuit', 'Tirer un film', 'Ce soir, on regarde quoi ?'], ['paris', 'week', 'Tirer une sortie', 'Ce week-end à Paris'], ['table', 'r', 'Tirer un resto', 'On va où ?'], ['table', 'c', 'Tirer une recette', 'On cuisine quoi ?']];
  const FAIT = { watchlist:'vu', paris:'fait', monde:'fait', table:'testé', chat:'fait', univers:'vu' };
  function resultats(){
    const d = $('#chd'); if (!d) return; const brut = d.querySelector('input').value.trim(), q = nrm(brut), R = d.querySelector('.res'), L = [];
    let h = '';
    const li = (x, corps) => { L.push(x); return `<button type="button" class="li" role="option" data-i="${L.length - 1}">${corps}</button>`; };
    if (!q) h = '<h3>Raccourcis</h3>' + RAC.map(([p, a, t, s]) => li({ p, a }, `<span class="v">${ico(p)}</span><span><b>${t}</b><small>${s}</small></span>`)).join('');
    else if (!IDX) h = '<p class="vide">Un instant…</p>';
    else { const w = q.split(' '), T = IDX.map(x => { if (!w.every(m => x.q.includes(' ' + m) || (m.length > 3 && x.q.includes(m)))) return null; return { x, n:(x.k === q ? 0 : x.k.startsWith(q) ? 1 : (' ' + x.k).includes(' ' + q) ? 2 : 3) + (x.v ? .5 : x.u ? .6 : 0) }; }).filter(Boolean).sort((a, b) => a.n - b.n);
      const par = Object.keys(P).slice(1).map(p => [p, T.filter(y => y.x.p === p)]).filter(y => y[1].length).sort((a, b) => a[1][0].n - b[1][0].n);
      h = par.map(([p, l]) => `<h3>${esc(P[p][0])}</h3>` + l.slice(0, 6).map(({ x }) => li({ p, id:x.id }, `<span class="v">${x.i ? `<img src="https://image.tmdb.org/t/p/w92${esc(x.i)}" alt="">` : ico(p)}</span><span><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span>${x.v ? `<em>${x.w || FAIT[p]}</em>` : ''}`)).join('')).join('') || `<p class="vide">Rien dans vos listes pour « ${esc(brut)} ».</p>`; }
    R.innerHTML = h; R._L = L; sel = 0; surligner(); R.scrollTop = 0;
    const plus = d.querySelector('.plus'); plus.hidden = !q; if (q) plus.querySelector('span').textContent = 'Ajouter « ' + brut.slice(0, 60) + ' » dans :';
  }
  const surligner = () => { document.querySelectorAll('#chd .li').forEach((b, i) => { b.setAttribute('aria-selected', i === sel); if (i === sel && sel) b.scrollIntoView({ block:'nearest' }); }); };
  const choisir = i => { const x = $('#chd .res')._L[i]; if (x) aller(x.p, x.a ? { a:x.a } : { id:x.id }); };
  const fermer = () => { const d = $('#chd'); if (d && d.open) d.close(); };
  function chercher(){
    if (!monte) return; let d = $('#chd');
    if (!d) { d = document.createElement('dialog'); d.id = 'chd'; d.setAttribute('aria-label', 'Chercher partout');
      d.innerHTML = `<div class="haut">${LOUPE}<input type="search" placeholder="Un film, un lieu, un pays, un plat…" autocomplete="off" aria-label="Chercher partout" enterkeyhint="go"><button type="button" class="bt nu" data-x>Fermer</button></div><div class="res" role="listbox" aria-label="Résultats"></div><div class="plus" hidden><span></span>${[['watchlist', '', 'Films'], ['paris', '', 'Paris'], ['monde', '', 'Monde'], ['table', 'r', 'Restos'], ['table', 'c', 'Recettes'], ['chat', 't', esc(P.chat[0])]].map(([p, k, t]) => `<button type="button" class="bt" data-p="${p}" data-k="${k}">${t}</button>`).join('')}</div>`;
      document.body.append(d); const i = d.querySelector('input'); let t = null;
      i.oninput = () => { clearTimeout(t); t = setTimeout(resultats, 60); };
      i.onkeydown = e => { const n = d.querySelectorAll('.li').length; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (n) { sel = (sel + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; surligner(); } } else if (e.key === 'Enter') { e.preventDefault(); clearTimeout(t); const v = sel; resultats(); choisir(v); } };
      d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-x]')) return d.close(); const l = e.target.closest('.li'), a = e.target.closest('[data-p]'); if (l) choisir(+l.dataset.i); else if (a) aller(a.dataset.p, { n:i.value.trim().slice(0, 120), k:a.dataset.k }); });
      d.addEventListener('pointermove', e => { const l = e.target.closest('.li'); if (l && +l.dataset.i !== sel) { sel = +l.dataset.i; surligner(); } }); }
    if (d.open) return; d.querySelector('input').value = ''; d.showModal(); resultats(); d.querySelector('input').focus(); charger(() => { if (d.open && d.querySelector('input').value.trim()) resultats(); });
  }
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k' && monte) { e.preventDefault(); if ($('#chd') && $('#chd').open) fermer(); else chercher(); } });
  /* clavier du téléphone ouvert : la barre du bas s'efface au lieu de monter sur la page */
  const saisie = () => { const a = document.activeElement; document.body.classList.toggle('saisie', !!a && (a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || (a.tagName === 'INPUT' && !/checkbox|radio|file|button/.test(a.type)))); };
  addEventListener('focusin', saisie); addEventListener('focusout', () => setTimeout(saisie, 60));
  /* la barre est posée dès que la page commence, avant tout le reste : elle ne disparaît jamais pendant un chargement */
  if (document.body) monter(); else new MutationObserver((_, o) => { if (document.body) { o.disconnect(); monter(); } }).observe(document.documentElement, { childList:true });
  addEventListener('load', () => { if (monte) { presence(); nouvelles(); }
    /* un décor sorti de l'écran ne bouge plus (batterie et chaleur du téléphone) */
    if (window.IntersectionObserver) { const o = new IntersectionObserver(L => L.forEach(e => e.target.classList.toggle('dort', !e.isIntersecting)), { rootMargin:'30px' }); document.querySelectorAll('#fx,#sky,.card .poster').forEach(n => o.observe(n)); } });
  /* fondu entre deux pages : si le navigateur y renonce, ce n'est pas une erreur */
  ['pageswap', 'pagereveal'].forEach(n => addEventListener(n, e => { const v = e.viewTransition; if (v) ['ready', 'finished', 'updateCallbackDone'].forEach(k => v[k] && v[k].catch(() => {})); }));
  return { prive, nomChat, voix, son, chut, canal, ecouter, ico, monter, demonter, aller, pret, fait, moi, autre, esc, nrm, lieu, lieux, vue, credit, clos, salle, anime, suivi, cocher };
})();
