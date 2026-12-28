/* Pandora : barre commune, recherche partout, présence et actions en direct. Rien n'est affiché tant qu'on n'est pas connecté. */
window.UI = (() => {
  const P = { index:['Accueil','M4 10.5h16v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5zM3 6.5h18v4H3zM12 10.5v3.2'],
    watchlist:['Films','M3 8.5A1.5 1.5 0 0 1 4.5 7h15A1.5 1.5 0 0 1 21 8.5v1.8a1.8 1.8 0 0 0 0 3.4v1.8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 15.5v-1.8a1.8 1.8 0 0 0 0-3.4zM14.5 7v2.2M14.5 11v2M14.5 14.8V17'],
    paris:['Paris','M12 2.5V6M10.6 6h2.8M10.8 6 9.4 13.5M13.2 6l1.4 7.5M8.4 13.5h7.2M9.4 13.5 6.4 21M14.6 13.5l3 7.5M9 21c.1-2.2 1.3-3.6 3-3.6s2.9 1.4 3 3.6'],
    monde:['Monde','M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3.4 9.5h17.2M3.4 14.5h17.2M12 3c-5 5.4-5 12.6 0 18M12 3c5 5.4 5 12.6 0 18'],
    table:['À table','M3.5 11.5h17a8.5 8.5 0 0 1-5 7.7V21H8.5v-1.8a8.5 8.5 0 0 1-5-7.7zM9 8c-.9-1.1.9-2.2 0-3.5M13.5 8c-.9-1.1.9-2.2 0-3.5'] };
  const LOUPE = '<svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>';
  const LOGO = '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="lgp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2fffd"/><stop offset=".45" stop-color="#9ff6ec"/><stop offset=".8" stop-color="#6fb6ff"/><stop offset="1" stop-color="#a98bff"/></linearGradient></defs><rect width="100" height="100" rx="24" fill="#0a2338"/><path fill="url(#lgp)" fill-rule="evenodd" d="M30 82 L30 18 L54 18 Q76 18 76 40 Q76 62 54 62 L44 62 L44 82 Z M44 31 L44 49 L53 49 Q62 49 62 40 Q62 31 53 31 Z"/><circle cx="80" cy="76" r="4.5" fill="#7af7ea"/><circle cx="70" cy="86" r="2.6" fill="#7aa8ff"/></svg>';
  const ici = (location.pathname.split('/').pop() || 'index.html').replace('.html', '') || 'index', url = p => p === 'index' ? './' : p + '.html';
  const $ = s => document.querySelector(s), sb = () => window.sb;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const nrm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const ico = p => `<svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><path d="${P[p][1]}"/></svg>`;
  const lien = p => `<a href="${url(p)}"${p === ici ? ' aria-current="page"' : ''}>${ico(p)}${P[p][0]}</a>`;
  let monte = false, chan = null, ditT = null, eux = [], cle = Math.random().toString(36).slice(2, 8);

  /* ---------- barre du haut, barre du bas ---------- */
  function monter(){
    if (monte || !document.body || !(window.LOC && LOC.uid())) return; monte = true; document.body.classList.add('in');
    const h = document.createElement('header'); h.id = 'sh';
    h.innerHTML = `<div class="in"><a class="logo" href="./" aria-label="Accueil">${LOGO}</a><nav aria-label="Pages">${Object.keys(P).map(lien).join('')}</nav><div class="sp"><span class="dit" role="status"></span></div>
      <button type="button" class="cher" aria-label="Chercher partout">${LOUPE}<span>Chercher partout</span><kbd>Ctrl K</kbd></button><button type="button" class="duo2" aria-label="Qui est là ?"><i data-k="s"></i><i data-k="w"></i></button></div>`;
    const t = document.createElement('nav'); t.id = 'tb'; t.setAttribute('aria-label', 'Pages'); t.innerHTML = Object.keys(P).map(lien).join('');
    document.body.prepend(h); document.body.append(t);
    h.querySelector('.logo').onclick = logo; h.querySelector('.cher').onclick = () => chercher(); h.querySelector('.duo2').onclick = e => { e.stopPropagation(); qui(); };
    if (/Mac|iPhone|iPad/.test(navigator.platform)) h.querySelector('kbd').textContent = '⌘ K';
    initiales(); presence(); const c = clinLu(); if (c[0] === 5 && Date.now() - c[1] < 4000) clin();
  }
  /* 5 touches rapides sur le logo : un clin d'œil caché, chargé seulement à ce moment-là. Le compte suit d'une page à l'autre, car le logo ramène à l'accueil */
  /* le « Hee-hee ! » des clins d'œil : une voix de tête fabriquée ici, note par note (aucun enregistrement). Seulement après un toucher ;
     sur iPhone il se mêle à la musique en cours et se tait en mode silencieux */
  let ac = null, cri = null, dodo = 0;
  function voix(){ const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; ac = ac || new C(); } catch (e) { return; }
    clearTimeout(dodo); const ouvre = () => ac.resume().catch(() => {}); ouvre(); if (ac.state !== 'running') ['touchend', 'click'].forEach(n => addEventListener(n, ouvre, { once:true, capture:true })); dodo = setTimeout(() => ac.suspend(), 40000); cri = cri || chante(ac.sampleRate); }
  function hee(){ if (!ac || !cri || ac.state !== 'running') return false; const b = ac.createBuffer(1, cri.length, ac.sampleRate), s = ac.createBufferSource(); b.getChannelData(0).set(cri); s.buffer = b; s.connect(ac.destination); s.start(); clearTimeout(dodo); dodo = setTimeout(() => ac.suspend(), 2500); return true; }
  function chante(F){ const N = Math.round(F * 1.150), x = new Float32Array(N), doux = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
    const FORM = [[430, 260, 1], [2550, 300, .42], [3350, 380, .27], [4300, 600, .12]], filtre = f => FORM.reduce((s, [c, l, g]) => s + g / (1 + ((f - c) / l) ** 2), .02);
    /* « i » très aigu, précédé d'un souffle : début, durée, note de départ, sommet, fin, force */
    for (const [t0, d, n0, n1, n2, g] of [[.045, .125, 600, 745, 700, .8], [.255, .330, 690, 990, 830, 1]]) { let ph = 0, flou = 0;
      for (let i = Math.floor((t0 - .045) * F); i < (t0 + d + .06) * F && i < N; i++) { const t = i / F - t0, u = t / d, note = u < .35 ? n0 + (n1 - n0) * doux(0, .35, u) : n1 + (n2 - n1) * doux(.45, 1.100, u); flou += (Math.random() * 2 - 1 - flou) * .004;
        const f = note * (1 + .4 * flou + .009 * Math.sin(38 * t) * doux(.3, .7, u)); ph += f / F; const v = doux(0, .022, t) * (1 - doux(d - .05, d + .045, t)), h = doux(-.045, -.012, t) * (1 - doux(0, .05, t)); let s = 0;
        if (v > 0) for (let k = 1; k * f < Math.min(9000, F / 2.200); k++) s += Math.sin(2 * Math.PI * k * ph + k * k * .7) * filtre(k * f) * k ** -.55; x[i] += g * (s * v + souffle(F) * (h * .28 + v * .022)); } }
    for (const [r, g] of [[.043, .2], [.071, .15], [.113, .1], [.167, .065]]) { const n = Math.round(r * F); for (let i = N - 1; i >= n; i--) x[i] += g * x[i - n]; }
    let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); for (let i = 0; i < N; i++) x[i] *= .55 / m * (1 - doux(.86, 1, i / N)); return x; }
  /* le « h » : du bruit gardé seulement autour des aigus */
  let s1 = 0, s2 = 0; function souffle(F){ const w = 2 * Math.PI * 3000 / F, r = Math.exp(-Math.PI * 1500 / F), y = (Math.random() * 2 - 1) + 2 * r * Math.cos(w) * s1 - r * r * s2; s2 = s1; s1 = y; return y * .3; }

  const CLIN = 'pandora:clin', clinLu = () => { try { return JSON.parse(sessionStorage.getItem(CLIN)) || [0, 0]; } catch (e) { return [0, 0]; } }, clinNote = n => { try { sessionStorage.setItem(CLIN, JSON.stringify([n, Date.now()])); } catch (e) {} };
  function clin(){ setTimeout(() => clinNote(0), 700); if (window.MJ) return MJ(); const s = document.createElement('script'); s.src = 'mj.js'; s.onload = () => MJ(); s.onerror = () => s.remove(); document.head.append(s); }
  function logo(e){ if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; const [n, q] = clinLu(), k = n < 5 && Date.now() - q < 1800 ? n + 1 : 1; clinNote(k); if (k > 2) voix(); if (ici === 'index') { e.preventDefault(); scrollTo({ top:0, behavior:'smooth' }); } if (k === 5) { e.preventDefault(); clin(); } }
  function demonter(){ monte = false; LX = null; ['#sh', '#tb', '#pop', '#chd', '#choix'].forEach(s => { const e = $(s); if (e) e.remove(); }); document.body.classList.remove('in'); eux = []; if (chan && sb()) { sb().removeChannel(chan); chan = null; } }
  const moi = () => (window.NAMES && NAMES.me) || '', autre = () => ({ w:'s', s:'w' }[moi()] || '');
  function initiales(){ document.querySelectorAll('#sh .duo2 i').forEach(i => { const k = i.dataset.k, n = (window.NAMES && NAMES[k]) || ''; i.textContent = (n || k).charAt(0).toUpperCase(); const la = k === moi() || eux.some(x => x.k === k); i.className = la ? 'on' + (k !== moi() ? ' eux' : '') : ''; }); }
  document.addEventListener('names', () => { initiales(); if (monte) presence(); });

  /* ---------- direct : seulement des canaux privés, réservés aux deux membres ; on présente sa session avant de s'abonner ---------- */
  const canal = (nom, plus) => sb().channel(nom, { config:{ private:true, ...plus } });
  async function ecouter(c, suite){ try { await sb().realtime.setAuth(); } catch (e) {} if (sb().getChannels().includes(c)) c.subscribe(suite); }
  async function presence(){
    if (chan || !sb() || !moi() || document.visibilityState !== 'visible' || !sb().realtime) return;
    chan = canal('pandora', { presence:{ key:moi() + cle }, broadcast:{ self:false } }); const c = chan;
    const lire = () => { const st = c.presenceState ? c.presenceState() : {}; eux = Object.values(st).flat().filter(x => x && x.k === autre()).map(x => ({ k:x.k, p:P[x.p] ? x.p : 'index' })); initiales(); if ($('#pop')) qui(true); emit('la', eux); };
    c.on('presence', { event:'sync' }, lire);
    c.on('broadcast', { event:'dit' }, m => { const p = m && m.payload; if (p && p.k === autre() && typeof p.t === 'string') dire((NAMES[p.k] || 'L’autre') + ' ' + p.t.slice(0, 120)); });
    ecouter(c, s => { if (s === 'SUBSCRIBED' && c.track) c.track({ k:moi(), p:ici }).catch(() => {}); });
  }
  document.addEventListener('visibilitychange', () => { document.documentElement.classList.toggle('arret', document.visibilityState !== 'visible');
    if (document.visibilityState === 'visible') { if (monte) presence(); } else if (chan) { const c = chan; chan = null; eux = []; sb().removeChannel(c); initiales(); } });
  function dire(t){ const d = $('#sh .dit'); if (!d) return; d.textContent = t; d.classList.add('on'); clearTimeout(ditT); ditT = setTimeout(() => d.classList.remove('on'), 5000); }
  /* « a ajouté Hope » : prévient l'autre tout de suite s'il est sur le site */
  const fait = t => { if (chan && eux.length) chan.send({ type:'broadcast', event:'dit', payload:{ k:moi(), t:String(t).slice(0, 120) } }); };
  function qui(maj){ const old = $('#pop'); if (old) { old.remove(); if (!maj) return; } const d = document.createElement('div'); d.id = 'pop'; const o = eux[0], a = autre();
    d.innerHTML = `<p class="on">${esc(NAMES[moi()] || 'Toi')}<small>toi</small></p>${a ? `<p class="${o ? 'on' : ''}">${esc(NAMES[a] || '')}<small>${o ? 'sur ' + (o.p === 'index' ? 'l’accueil' : P[o.p][0]) : 'pas sur le site'}</small></p>` : ''}${o && o.p !== ici ? `<a class="bt fort" href="${url(o.p)}">Rejoindre</a>` : ''}`;
    document.body.append(d); }
  document.addEventListener('click', e => { const p = $('#pop'); if (p && !p.contains(e.target)) p.remove(); });

  /* ---------- lieux : photo libre (Wikimedia Commons) et site officiel, dans la ligne « lieux » réservée aux membres ---------- */
  let LX = null; const lieu = (p, id) => (((LX || (LX = (window.LOC && LOC.get('lieux')) || {}))[p]) || {})[id] || {};
  const lieux = v => { if (!v || JSON.stringify(v) === JSON.stringify(LX)) return false; LX = v; LOC.set('lieux', v); return true; };
  const vue = (i, w) => /^(thumb\/)?[0-9a-f]\/[0-9a-f]{2}\/[\w%.,~+-]+(\/960px-[\w%.,~+-]+)?$/.test(i || '') ? 'https://upload.wikimedia.org/wikipedia/commons/' + i.replace('/960px-', '/' + w + 'px-') : '';
  const credit = i => 'https://commons.wikimedia.org/wiki/File:' + i.replace(/^thumb\//, '').split('/')[2];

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
  let IDX = null, sel = 0;
  const fiches = l => { const s = (l && l.state) || {}, z = k => s[k] || {}, G = {}, o = []; ((l && l.seed) || []).concat(s.customGroups || []).forEach(g => { if (!z('removedGroups')[g.id]) G[g.id] = (z('gedits')[g.id] || {}).t || g.t; });
    const add = (x, id, gid) => { if (G[gid] && x.n && !z('removed')[id] && !z('deleted')[id]) o.push({ id, t:x.n, s:[G[gid], x.place].filter(Boolean).join(' · '), n:x.note || '', v:!!z('done')[id] }); };
    ((l && l.seed) || []).forEach(g => (g.items || []).forEach(i => { const e = z('edits')[i.n] || {}; add({ ...i, ...e }, i.n, e.g || g.id); })); (s.custom || []).forEach(i => add(i, i.id, i.g)); return o; };
  async function charger(){
    const C = { l:LOC.get('liste'), p:LOC.get('paris'), m:LOC.get('monde'), t:LOC.get('table') };
    const manque = [!C.p && 'paris', !C.m && 'monde', !C.t && 'table'].filter(Boolean);
    try { if (manque.length) { const { data } = await sb().from('lists').select('id,state,seed').in('id', manque); (data || []).forEach(r => { C[r.id[0]] = r; }); }
      if (!Array.isArray(C.l)) { C.l = []; for (let f = 0;; f += 1000) { const { data, error } = await sb().from('items').select('id,data').range(f, f + 999); if (error) break; C.l.push(...data.map(r => [r.id, r.data])); if (data.length < 1000) break; } } } catch (e) {}
    const A = [], m = (p, x) => A.push({ p, ...x, q:' ' + nrm([x.t, x.s, x.n].join(' ')), k:nrm(x.t) });
    (C.l || []).forEach(([id, o]) => m('watchlist', { id, t:o.t, s:[CAT[o.c] || '', o.se ? 'saison ' + o.se : '', o.y, o.i].filter(Boolean).join(' · '), n:o.g || '', i:/^\/[\w-]+\.(jpg|png)$/.test(o.p || '') ? o.p : '', v:!!o.v }));
    fiches(C.p).forEach(x => m('paris', x)); fiches(C.m).forEach(x => m('monde', x));
    ((C.t && C.t.state && C.t.state.items) || []).forEach(x => x && x.n && m('table', { id:x.id, t:x.n, s:[x.k === 'r' ? 'Resto' : 'Recette', x.c, x.q].filter(Boolean).join(' · '), n:(x.ing || []).join(' '), v:!!x.d }));
    IDX = A; }
  const RAC = [['index', 'boite', 'Lancer la Poké Ball', 'Une soirée tirée au sort'], ['watchlist', 'nuit', 'Tirer un film', 'Ce soir, on regarde quoi ?'], ['paris', 'week', 'Tirer une sortie', 'Ce week-end à Paris'], ['table', 'r', 'Tirer un resto', 'On va où ?'], ['table', 'c', 'Tirer une recette', 'On cuisine quoi ?']];
  const FAIT = { watchlist:'vu', paris:'fait', monde:'fait', table:'testé' };
  function resultats(){
    const d = $('#chd'); if (!d) return; const brut = d.querySelector('input').value.trim(), q = nrm(brut), R = d.querySelector('.res'), L = [];
    let h = '';
    const li = (x, corps) => { L.push(x); return `<button type="button" class="li" role="option" data-i="${L.length - 1}">${corps}</button>`; };
    if (!q) h = '<h3>Raccourcis</h3>' + RAC.map(([p, a, t, s]) => li({ p, a }, `<span class="v">${ico(p)}</span><span><b>${t}</b><small>${s}</small></span>`)).join('');
    else if (!IDX) h = '<p class="vide">Un instant…</p>';
    else { const w = q.split(' '), T = IDX.map(x => { if (!w.every(m => x.q.includes(' ' + m) || (m.length > 3 && x.q.includes(m)))) return null; return { x, n:(x.k === q ? 0 : x.k.startsWith(q) ? 1 : (' ' + x.k).includes(' ' + q) ? 2 : 3) + (x.v ? .5 : 0) }; }).filter(Boolean).sort((a, b) => a.n - b.n);
      const par = Object.keys(P).slice(1).map(p => [p, T.filter(y => y.x.p === p)]).filter(y => y[1].length).sort((a, b) => a[1][0].n - b[1][0].n);
      h = par.map(([p, l]) => `<h3>${P[p][0]}</h3>` + l.slice(0, 6).map(({ x }) => li({ p, id:x.id }, `<span class="v">${x.i ? `<img src="https://image.tmdb.org/t/p/w92${esc(x.i)}" alt="">` : ico(p)}</span><span><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span>${x.v ? `<em>${FAIT[p]}</em>` : ''}`)).join('')).join('') || `<p class="vide">Rien dans vos listes pour « ${esc(brut)} ».</p>`; }
    R.innerHTML = h; R._L = L; sel = 0; surligner(); R.scrollTop = 0;
    const plus = d.querySelector('.plus'); plus.hidden = !q; if (q) plus.querySelector('span').textContent = 'Ajouter « ' + brut.slice(0, 60) + ' » dans :';
  }
  const surligner = () => { document.querySelectorAll('#chd .li').forEach((b, i) => { b.setAttribute('aria-selected', i === sel); if (i === sel && sel) b.scrollIntoView({ block:'nearest' }); }); };
  const choisir = i => { const x = $('#chd .res')._L[i]; if (x) aller(x.p, x.a ? { a:x.a } : { id:x.id }); };
  const fermer = () => { const d = $('#chd'); if (d && d.open) d.close(); };
  function chercher(){
    if (!monte) return; let d = $('#chd');
    if (!d) { d = document.createElement('dialog'); d.id = 'chd'; d.setAttribute('aria-label', 'Chercher partout');
      d.innerHTML = `<div class="haut">${LOUPE}<input type="search" placeholder="Un film, un lieu, un pays, un plat…" autocomplete="off" aria-label="Chercher partout" enterkeyhint="go"><button type="button" class="bt nu" data-x>Fermer</button></div><div class="res" role="listbox" aria-label="Résultats"></div><div class="plus" hidden><span></span>${[['watchlist', '', 'Films'], ['paris', '', 'Paris'], ['monde', '', 'Monde'], ['table', 'r', 'Restos'], ['table', 'c', 'Recettes']].map(([p, k, t]) => `<button type="button" class="bt" data-p="${p}" data-k="${k}">${t}</button>`).join('')}</div>`;
      document.body.append(d); const i = d.querySelector('input'); let t = null;
      i.oninput = () => { clearTimeout(t); t = setTimeout(resultats, 60); };
      i.onkeydown = e => { const n = d.querySelectorAll('.li').length; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (n) { sel = (sel + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; surligner(); } } else if (e.key === 'Enter') { e.preventDefault(); clearTimeout(t); const v = sel; resultats(); choisir(v); } };
      d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-x]')) return d.close(); const l = e.target.closest('.li'), a = e.target.closest('[data-p]'); if (l) choisir(+l.dataset.i); else if (a) aller(a.dataset.p, { n:i.value.trim().slice(0, 120), k:a.dataset.k }); });
      d.addEventListener('pointermove', e => { const l = e.target.closest('.li'); if (l && +l.dataset.i !== sel) { sel = +l.dataset.i; surligner(); } }); }
    if (d.open) return; d.querySelector('input').value = ''; IDX = null; d.showModal(); resultats(); d.querySelector('input').focus(); charger().then(() => { if (d.open && d.querySelector('input').value.trim()) resultats(); });
  }
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k' && monte) { e.preventDefault(); if ($('#chd') && $('#chd').open) fermer(); else chercher(); } });
  /* clavier du téléphone ouvert : la barre du bas s'efface au lieu de monter sur la page */
  const saisie = () => { const a = document.activeElement; document.body.classList.toggle('saisie', !!a && (a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || (a.tagName === 'INPUT' && !/checkbox|radio|file|button/.test(a.type)))); };
  addEventListener('focusin', saisie); addEventListener('focusout', () => setTimeout(saisie, 60));
  if (document.body) monter(); else document.addEventListener('DOMContentLoaded', monter);
  addEventListener('load', () => { if (monte) presence(); });
  /* fondu entre deux pages : si le navigateur y renonce, ce n'est pas une erreur */
  ['pageswap', 'pagereveal'].forEach(n => addEventListener(n, e => { const v = e.viewTransition; if (v) ['ready', 'finished', 'updateCallbackDone'].forEach(k => v[k] && v[k].catch(() => {})); }));
  return { voix, hee, canal, ecouter, ico, monter, demonter, aller, pret, fait, moi, autre, esc, nrm, lieu, lieux, vue, credit, cocher };
})();
