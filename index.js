/* spores lumineuses (légères : 16 sur ordi, 9 sur téléphone) */
(() => { const sky=document.getElementById('sky'), R=Math.random, cols=['rgba(95,227,214,.9)','rgba(120,170,255,.85)','rgba(177,139,255,.85)'];
  const n=innerWidth<640?6:11;
  for(let i=0;i<n;i++){ const s=document.createElement('span'), z=3+R()*5; s.className='spore';
    s.style.cssText=`left:${R()*100}%;width:${z}px;height:${z}px;--c:${cols[i%3]};--o:${(.35+R()*.45).toFixed(2)};--d:${(18+R()*20).toFixed(1)}s;--dl:${(-R()*36).toFixed(1)}s;--dx:${(R()*80-40).toFixed(0)}px`;
    sky.appendChild(s); } })();
(() => {
const $ = s => document.querySelector(s), sb = window.sb, esc = UI.esc;
/* Vérification anti-robot (Cloudflare Turnstile) avant chaque connexion */
const TS_KEY = '0x4AAAAAAGGvQ_4r6Vma3LR3'; let tsToken = '', tsId = null;
window.onTsLoad = () => tsRender();
/* le service de Cloudflare n'est chargé que devant l'écran de connexion, jamais une fois connecté */
let tsVu = false;
function tsLoad(){ if (tsVu) return; tsVu = true; const s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTsLoad'; s.async = true;
  s.onerror = () => { tsVu = false; s.remove(); }; document.head.append(s); }
function tsRender(){ if (!window.turnstile) return tsLoad(); if (tsId !== null || !$('#ts')) return;
  tsId = window.turnstile.render('#ts', { sitekey:TS_KEY, language:'fr', appearance:'interaction-only', callback:t => { tsToken = t; }, 'expired-callback':() => { tsToken = ''; }, 'error-callback':() => { tsToken = ''; } }); }
function tsReset(){ tsToken = ''; if (window.turnstile && tsId !== null) window.turnstile.reset(tsId); }
/* page demandée avant connexion : gardée dans l'onglet (jamais dans l'adresse) */
const nextPage = () => { try { const n = sessionStorage.getItem('pandora:next') || ''; return /^(watchlist|univers|paris|monde|table|chat)\.html$/.test(n) ? n : ''; } catch (e) { return ''; } };
if (location.search) history.replaceState(null, '', location.pathname);

/* ---------- données : la copie de l'appareil d'abord, puis la base, puis en direct ---------- */
const D = { items:new Map(), paris:null, monde:null, table:null, seances:null, soiree:null, chat:null };
let dedans = false, t0 = '', chan = null;
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const jours = d => Math.round((new Date(d + 'T12:00') - new Date(t0 + 'T12:00')) / 864e5);
const dans = d => { const n = jours(d); return n <= 0 ? 'aujourd’hui' : n === 1 ? 'demain' : n < 14 ? 'dans ' + n + ' jours' : 'le ' + new Date(d + 'T12:00').toLocaleDateString('fr-FR', { day:'numeric', month:'long' }); };
const UP = c => c === 'cine' || c === 'stream', dateOk = d => /^\d{4}-\d\d-\d\d$/.test(d || '');
/* idées pas encore faites d'une liste (Paris, Monde), avec leurs dates quand elles en ont */
const MOIS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
function idees(l){ const s = (l && l.state) || {}, z = k => s[k] || {}, G = {}, o = []; ((l && l.seed) || []).concat(s.customGroups || []).forEach(g => { if (!z('removedGroups')[g.id]) G[g.id] = { ...g, ...(z('gedits')[g.id] || {}), id:g.id }; });
  const add = (x, id, gid) => { const g = G[gid]; if (!g || !x.n || z('done')[id] || z('removed')[id] || z('deleted')[id]) return; let d = x.d || '', f = x.f || '';
    if (!d && !f && !x.dm) { const m = /jusqu au (\d{1,2})(?:er)? ([a-z]+) (20\d\d)/.exec(UI.nrm(x.n + ' ' + (x.note || ''))), i = m ? MOIS.indexOf(m[2]) : -1; if (i >= 0) f = m[3] + '-' + String(i + 1).padStart(2, '0') + '-' + m[1].padStart(2, '0'); }
    o.push({ id, n:x.n, note:x.note || '', place:x.place || '', d, f, g, ko:x.ko, price:x.price || '', free:(x.tags || []).includes('free') }); };
  ((l && l.seed) || []).forEach(g => (g.items || []).forEach(i => { const e = z('edits')[i.n] || {}; add({ ...i, ...e }, i.n, e.g || g.id); })); (s.custom || []).forEach(i => add(i, i.id, i.g)); return o; }
const plats = () => (((D.table || {}).state || {}).items || []).filter(x => x && x.id && x.n);
/* films qu'on peut proposer : pas vus, sortis, voulus par les deux ; dans une saga le premier pas vu, dans une série la première saison pas vue */
function aVoir(){ const A = [...D.items].map(([id, o]) => ({ id, ...o })).filter(o => o.t && !o.v && !UP(o.c)), an = o => +((o.y || '').match(/\d{4}/) || [9999])[0];
  return A.filter(o => o.w !== false && o.s !== false && !A.some(x => x !== o && ((o.tm && x.tm === o.tm && (x.se || 0) < (o.se || 0)) || ((o.co || o.g) && (x.co || x.g) === (o.co || o.g) && !/^t/.test(o.tm || '') && an(x) < an(o))))); }
const enSalle = () => (((D.seances || {}).state || {}).films || []).map(f => { const o = D.items.get(f.id), J = Object.keys(f.j || {}).filter(d => d >= t0).sort(); return o && !o.v && J.length ? { id:f.id, o, ugc:!!f.k, J } : null; }).filter(Boolean).sort((a, b) => UI.salle({ k:a.ugc, j:a.J, c:a.o.c }, { k:b.ugc, j:b.J, c:b.o.c }) || a.o.t.localeCompare(b.o.t, 'fr'));

/* « Aujourd'hui », « Dim, lun, mar » ou « Dim au mar » */
const quandSalle = J => { const j = d => new Date(d + 'T12:00').toLocaleDateString('fr-FR', { weekday:'short' }).replace('.', ''), M = s => s.replace(/^./, c => c.toUpperCase()); return J.length === 1 ? M(dans(J[0])) : J.length < 4 ? M(J.map(j).join(', ')) : jours(J[J.length - 1]) - jours(J[0]) === J.length - 1 && J.length < 8 ? M(j(J[0])) + ' au ' + j(J[J.length - 1]) : M(dans(J[0])) + ' et ' + (J.length - 1) + ' jours'; };

/* ---------- images ---------- */
const PH = {}; const tm = (p, w) => /^\/[\w-]+\.(jpg|png)$/.test(p || '') ? 'https://image.tmdb.org/t/p/w' + w + p : '';
const phK = x => x.ph ? x.id + '@' + x.ph : '', dess = p => UI.ico(p);
async function photos(L){ const K = [...new Set(L)].filter(k => k && !PH[k]); if (!K.length) return false; let box = null; try { box = await caches.open('pandora-photos'); } catch (e) {} let neuf = false;
  const ok = p => p && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p.src || ''), url = k => new URL('photo/' + encodeURIComponent(k), location.href).href;
  for (const k of K) { let p = null; try { const h = box && await box.match(url(k)); p = h && await h.json(); } catch (e) {}
    if (!ok(p)) { const { data } = await sb.from('lists').select('state').eq('id', 'photo:' + k.split('@')[0]).maybeSingle(); p = data && data.state; if (ok(p) && box && LOC.uid()) box.put(url(k), new Response(JSON.stringify(p))).catch(() => {}); }
    if (ok(p)) { PH[k] = p.src; neuf = true; } }
  return neuf; }

/* ---------- bannière : le même tirage pour les deux, il change chaque jour ---------- */
let UN = [], ui = 0, uT = null, uStop = matchMedia('(prefers-reduced-motion:reduce)').matches, uHold = false;
const graine = () => { let h = 2166136261; for (const c of t0) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const tire = (L, n, sel) => { L = [...L].sort((a, b) => String(a.id) < String(b.id) ? -1 : 1); const o = []; let h = (graine() + sel * 7919) >>> 0; while (L.length && o.length < n) { h = (Math.imul(h, 1103515245) + 12345) >>> 0; o.push(L.splice(h % L.length, 1)[0]); } return o; };
function diapos(){
  const W = [], P = [], T = [], film = (id, o, l, s, c) => ({ k:'w', h:'watchlist', id, l, t:o.t, s, p:o.p || '', c }), lieu = x => ({ k:'p', h:'paris', id:x.id, t:x.n, v:UI.lieu('paris', x.id).i || UI.lieu('paris', 'Tour Eiffel').i || '' });
  const S = enSalle(), deja = new Set(S.map(f => f.id));
  tire(S.filter(f => f.ugc), 3, 1).forEach(f => W.push({ ci:1, ...film(f.id, f.o, 'En salle en ce moment', (f.J[0] === t0 ? 'Séances aujourd’hui' : 'Prochaine séance ' + dans(f.J[0])) + ', carte UGC acceptée', '#f2c46d') }));
  tire(aVoir().filter(o => !deja.has(o.id)), 1, 6).forEach(o => W.push(film(o.id, o, 'Et si on regardait ça ?', [o.y, (o.i || '').split(',')[0]].filter(Boolean).join(' · '), '#ff9dab')));
  const pa = idees(D.paris), fin = pa.filter(x => x.f && x.f >= t0 && (!x.d || x.d <= t0)).sort((a, b) => a.f < b.f ? -1 : 1)[0];
  if (fin) P.push({ ...lieu(fin), l:'Avant que ça parte', s:'Finit ' + dans(fin.f), c:'#ffb0bf' });
  const libres = pa.filter(x => x !== fin && !x.d && !UI.clos(x, t0)), beaux = libres.filter(x => UI.lieu('paris', x.id).i);
  tire(beaux.length > 2 ? beaux : libres, 3, 2).forEach(x => P.push({ ...lieu(x), l:'Et si on allait là ?', s:x.g.t, c:'#ffd992' }));
  const ta = plats().filter(x => !x.d);
  tire(ta.filter(x => x.k === 'r'), 1, 3).forEach(x => T.push({ k:'t', h:'table', id:x.id, l:'Un resto à tester', t:x.n, s:[x.c, x.q].filter(Boolean).join(' · '), ph:phK(x), c:'#ffc787' }));
  tire(ta.filter(x => x.k === 'c'), 1, 4).forEach(x => T.push({ k:'t', h:'table', id:x.id, l:'On cuisine ça ?', t:x.n, s:[x.c, x.mn ? x.mn + ' min' : ''].filter(Boolean).join(' · '), ph:phK(x), c:'#ffc787' }));
  /* prochaine sortie : jamais un film déjà montré « en salle » (avant-premières) */
  const pro = [...D.items].map(([id, o]) => ({ id, ...o })).filter(o => UP(o.c) && !o.v && dateOk(o.d) && o.d >= t0 && !+o.de && !deja.has(o.id)).sort((a, b) => a.d < b.d ? -1 : 1)[0], o = pro ? [film(pro.id, pro, 'Prochaine sortie', dans(pro.d) + (pro.c === 'cine' ? ' au ciné' : ' en streaming'), '#9ff6ec')] : [];
  const Q = o.length ? [P, W, T] : [W, P, T], vus = new Set(); while (Q.some(q => q.length)) Q.forEach(q => { if (q.length) o.push(q.shift()); });
  return o.filter(x => { const c = UI.nrm(x.t); if (vus.has(c)) return false; vus.add(c); return true; }); }
function diapo(x){ const a = document.createElement('a'); a.className = 'us ' + x.k; a.href = x.h + '.html'; a.draggable = false; if (/^#[0-9a-f]{6}$/.test(x.c || '')) a.style.setProperty('--uc', x.c);
  const im = tm(x.p, 342), ph = (x.ph && PH[x.ph]) || UI.vue(x.v, innerWidth < 700 ? 500 : 960); let h = '';
  if (im) h = `<span class="fd" style="background-image:url('${tm(x.p, 185)}')"></span><img class="af" src="${im}" alt="" draggable="false">`; else if (ph) h = `<span class="fd net" style="background-image:url('${ph}')"></span>`; else h = `<span class="gr" aria-hidden="true">${dess({ w:'watchlist', p:'paris', t:'table' }[x.k])}</span>`;
  a.innerHTML = h + `<span class="tx"><small>${esc(x.l)}</small><b>${esc(x.t)}</b><span class="de">${esc((x.s || '').replace(/^./, c => c.toUpperCase()))}</span></span>`; a._x = x; return a; }
function uGo(n, dir){ if (!UN.length) return; const V = $('#une .uv'), old = V.querySelector('.us:not(.ou)'); ui = (n + UN.length) % UN.length; const a = diapo(UN[ui]);
  V.querySelectorAll('.ou').forEach(e => e.remove()); if (old && dir) { V.style.setProperty('--s', dir); old.classList.add('ou'); old.tabIndex = -1; old.setAttribute('aria-hidden', 'true'); setTimeout(() => old.remove(), 380); a.classList.add('in'); } else if (old) old.remove(); V.appendChild(a);
  $('#une .ud').querySelectorAll('[data-u]').forEach((b, i) => b.setAttribute('aria-current', i === ui)); const s = UN[(ui + 1) % UN.length]; const sv = s && (tm(s.p, 342) || UI.vue(s.v, innerWidth < 700 ? 500 : 960)); if (sv) new Image().src = sv; uRun(); }
function uRun(){ clearTimeout(uT); if (!uStop && !uHold && UN.length > 1 && document.visibilityState === 'visible' && dedans && !document.querySelector('dialog[open]')) uT = setTimeout(() => uGo(ui + 1, 1), 6500); }
const uPz = () => { const z = $('#une .pz'); if (z) { z.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${uStop ? 'M7 4.5v15l12-7.5z' : 'M6 5h4v14H6zM14 5h4v14h-4z'}"/></svg>`; z.setAttribute('aria-label', uStop ? 'Faire défiler les idées' : 'Arrêter le défilement'); } };
function uShow(L){ if (!L.length) { $('#une').hidden = true; return; } const cur = UN[ui], same = JSON.stringify(L) === JSON.stringify(UN); $('#une').hidden = false; if (same) { uRun(); return; }
  const k = cur ? L.findIndex(x => x.id === cur.id && x.l === cur.l) : 0; UN = L; const B = $('#une .ud'); B.innerHTML = L.length > 1 ? L.map((x, i) => `<button type="button" data-u="${i}" aria-label="Idée ${i + 1} : ${esc(x.l)}"><i></i></button>`).join('') + '<button type="button" class="pz"></button>' : ''; uPz(); uGo(Math.max(0, k), 0); }
{ const u = $('#une'); let x0 = null, y0 = 0, glisse = false;
  u.addEventListener('click', e => { if (glisse) { e.preventDefault(); glisse = false; return; } const b = e.target.closest('button'), a = e.target.closest('.us'); if (b) { if (b.dataset.u != null) { const n = +b.dataset.u; if (n !== ui) uGo(n, n > ui ? 1 : -1); } else { uStop = !uStop; uPz(); uRun(); } } else if (a && a._x && !e.ctrlKey && !e.metaKey && e.button === 0) { e.preventDefault(); UI.aller(a._x.h, a._x.ci ? { cine:a._x.id } : { id:a._x.id }); } });
  const hold = v => { uHold = v; uRun(); }; u.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hold(true); }); u.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hold(false); }); u.addEventListener('focusin', () => { if (u.querySelector(':focus-visible')) hold(true); }); u.addEventListener('focusout', () => hold(false));
  u.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; glisse = false; }); u.addEventListener('pointerup', e => { if (x0 == null) return; const d = e.clientX - x0; x0 = null; if (Math.abs(d) > 40 && Math.abs(d) > Math.abs(e.clientY - y0)) { glisse = true; setTimeout(() => { glisse = false; }, 350); uGo(ui + (d < 0 ? 1 : -1), d < 0 ? 1 : -1); } }); u.addEventListener('pointercancel', () => { x0 = null; });
  document.addEventListener('visibilitychange', uRun); }

/* ---------- à ne pas louper : sorties, expos qui finissent, événements, voyages ---------- */
const maj = (sel, h) => { const e = $(sel); if (e._h !== h) { e._h = h; e.innerHTML = h; } };
function agenda(){ const A = [], limite = iso(new Date(Date.now() + 75 * 864e5));
  D.items.forEach((o, id) => { if (UP(o.c) && !o.v && dateOk(o.d) && !+o.de && o.d >= t0 && o.d <= limite) A.push({ d:o.d, h:'watchlist', id, t:o.t, s:'Sortie ' + (o.c === 'cine' ? 'au ciné' : 'en streaming') + ' ' + dans(o.d) }); });
  idees(D.paris).forEach(x => { if (x.d > t0 && x.d <= limite) A.push({ d:x.d, h:'paris', id:x.id, t:x.n, s:'Commence ' + dans(x.d) }); else if (x.f >= t0 && x.f && x.f <= limite && x.d <= t0) A.push({ d:x.f, h:'paris', id:x.id, t:x.n, s:x.f === t0 ? 'Dernier jour' : 'Finit ' + dans(x.f), fin:1 }); });
  const mo = (D.monde || {}).state || {}, G = Object.fromEntries((((D.monde || {}).seed) || []).concat(mo.customGroups || []).map(g => [g.id, ((mo.gedits || {})[g.id] || {}).t || g.t]));
  const V = (mo.trips || []).filter(x => dateOk(x.from) && (x.to || x.from) >= t0).sort((a, b) => a.from < b.from ? -1 : 1).slice(0, 1).map(x => ({ d:x.from < t0 ? t0 : x.from, h:'monde', a:'trip', t:G[x.g] || 'Voyage', s:x.from <= t0 ? 'Vous y êtes, profitez !' : 'Départ dans ' + jours(x.from) + ' jour' + (jours(x.from) > 1 ? 's' : ''), v:1 }));
  /* le chat : la prochaine chose à faire et le prochain grand moment, pas plus, pour laisser de la place au reste */
  if (D.chat) { const S = CHAT.suite(D.chat, t0).filter(x => x.d <= limite), nu = x => String(x).replace(/\*\*/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1'); [S[0], S.find((x, i) => i && x.n === 'cle')].filter(Boolean).forEach(x => V.push({ d:x.d < t0 ? t0 : x.d, h:'chat', id:'t:' + x.id, t:nu(x.t), s:[D.chat.nom, dans(x.d < t0 ? t0 : x.d)].filter(Boolean).join(' · ') })); }
  A.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0); return V.concat(A).slice(0, 5).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0); }
const lien = x => `data-h="${x.h}"` + (x.id ? ` data-id="${esc(x.id)}"` : '') + (x.a ? ` data-a="${x.a}"` : '');
function dessine(){ if (!dedans) return; t0 = iso(new Date());
  $('#jour').textContent = new Date().toLocaleDateString('fr-FR', { weekday:'long', day:'numeric', month:'long' }).replace(/^./, c => c.toUpperCase());
  const O = [...D.items.values()], all = O.filter(o => !(UP(o.c) && !o.v)), vus = all.filter(o => o.v).length;
  const barre = (id, p, a, b) => { $('#p' + id).style.width = Math.round(p * 100) + '%'; maj('#t' + id, `<span>${a}</span><span>${b}</span>`); };
  if (all.length) barre('wl', vus / all.length, `<b>${all.length - vus}</b> à voir`, `${vus} vu${vus > 1 ? 's' : ''}`);
  { const u = ((D.univ || {})[UI.moi() || 'w']) || {}; if (u.t) barre('un', u.f / u.t, `<b>${+u.t - +u.f}</b> à découvrir`, `${+u.f} vu${u.f > 1 ? 's' : ''}`); else maj('#tun', '<span>Vos sagas, dans l’ordre</span>'); }
  for (const [k, id] of [['paris', 'pa'], ['monde', 'mo']]) { const s = (D[k] || {}).sum || (D[k] || {}).summary || {}; if (s.total) barre(id, (s.done || 0) / s.total, `<b>${s.total - (s.done || 0)}</b> à faire`, `${s.done || 0} fait${s.done > 1 ? 's' : ''}`); }
  const pl = plats(), fa = pl.filter(x => x.d).length, r = pl.filter(x => !x.d && x.k === 'r').length, c = pl.length - fa - r; if (pl.length) barre('ta', fa / pl.length, `<b>${r}</b> resto${r > 1 ? 's' : ''}, <b>${c}</b> recette${c > 1 ? 's' : ''}`, `${fa} testé${fa > 1 ? 's' : ''}`);
  chat(barre); uShow(diapos());
  const A = agenda(); $('#agenda').hidden = !A.length; maj('#agenda .ag', A.map(x => { const d = new Date(x.d + 'T12:00'); return `<li><button type="button" ${lien(x)}><span class="dt${jours(x.d) <= 3 ? ' vite' : ''}">${d.getDate()}<small>${d.toLocaleDateString('fr-FR', { month:'short' }).replace('.', '')}</small></span><span><b>${esc(x.t)}</b><span>${esc(x.s)}</span></span></button></li>`; }).join(''));
  const S = enSalle(); $('#salle').hidden = !S.length; maj('#salle .file', S.slice(0, 24).map(f => `<button type="button" class="fi" data-h="watchlist" data-cine="${esc(f.id)}"><span class="v">${tm(f.o.p, 342) ? `<img src="${tm(f.o.p, 342)}" alt="" loading="lazy">` : dess('watchlist')}${f.ugc ? '<span class="ug">UGC</span>' : ''}</span><b>${esc(f.o.t)}</b><span>${quandSalle(f.J)}</span></button>`).join(''));
  const N = nouveaux(); $('#ajouts').hidden = !N.length; maj('#ajouts .file', N.map(x => `<button type="button" class="fi" ${lien(x)}><span class="v">${tm(x.p, 342) ? `<img src="${tm(x.p, 342)}" alt="" loading="lazy">` : x.ph && PH[x.ph] ? `<img src="${PH[x.ph]}" alt="">` : dess(x.h)}</span><b>${esc(x.t)}</b><span>${x.q}</span></button>`).join(''));
  soiree(); photos(UN.map(x => x.ph).concat(N.map(x => x.ph))).then(ok => { if (ok && dedans) { $('#une .uv') && uGo(ui, 0); dessine(); } }).catch(() => {}); }
/* la carte du chat : son nom, sa photo et ses dates viennent de la base, jamais du code */
function chat(barre){ const s = D.chat, c = $('.card.ch'); c.hidden = !s; $('#grid').classList.toggle('six', !!s); $('#nfCh').hidden = !s; if (!s) return; const nom = String(s.nom || '').slice(0, 20), auj = CHAT.jour(s, t0), F = s.fait[t0] || {}, la = !s.arrive || s.arrive <= t0; $('#chT').textContent = $('#nfCh b').textContent = nom;
  const fait = la ? auj.gestes.filter(g => F[g.id]).length + auj.taches.filter(t => t.ok).length : CHAT.resume(s).done, tot = la ? auj.gestes.length + auj.taches.length : s.taches.filter(t => t.n !== 'petit' && t.d <= s.arrive).length, avant = la ? fait : s.taches.filter(t => t.n !== 'petit' && t.d <= s.arrive && t.ok).length, n = la ? 0 : jours(s.arrive);
  barre('ch', tot ? avant / tot : 1, la ? (s.arrive === t0 ? '<b>C’est aujourd’hui !</b>' : tot - fait ? `<b>${tot - fait}</b> à faire aujourd’hui` : 'Tout est fait aujourd’hui') : n === 1 ? '<b>Arrive demain !</b>' : `Arrive dans <b>${n}</b> jours`, la ? (tot ? `${fait} fait${fait > 1 ? 's' : ''}` : '') : `${avant} sur ${tot} prêt${avant > 1 ? 's' : ''}`);
  const im = $('#chIm'); if (im.hidden && !im._e) { im._e = 1; UI.prive('chat-carte').then(u => { im._e = 0; if (dedans && /^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(u)) { im.src = u; im.hidden = false; } }).catch(() => { im._e = 0; }); } }
/* derniers ajouts, toutes listes confondues (l'heure d'ajout est dans l'identifiant pour Paris, Monde et À table) */
function nouveaux(){ const depuis = Date.now() - 21 * 864e5, quand = a => { const n = Math.round((new Date(t0 + 'T12:00') - new Date(iso(new Date(a)) + 'T12:00')) / 864e5); return n <= 0 ? 'Aujourd’hui' : n === 1 ? 'Hier' : 'Il y a ' + n + ' jours'; }, A = [];
  const h36 = (id, re) => { const m = re.exec(id || ''), n = m ? parseInt(m[1], 36) : 0; return n > 1.6e12 && n < Date.now() + 864e5 ? n : 0; };
  D.items.forEach((o, id) => { if (+o.a > depuis && !o.v) A.push({ a:+o.a, h:'watchlist', id, t:o.t, p:o.p }); });
  [['paris', D.paris], ['monde', D.monde]].forEach(([h, l]) => idees(l).forEach(x => { const a = h36(x.id, /^c([0-9a-z]{8})/); if (a > depuis) A.push({ a, h, id:x.id, t:x.n }); }));
  plats().forEach(x => { const a = h36(x.id, /^t([0-9a-z]{8})/); if (a > depuis && !x.d) A.push({ a, h:'table', id:x.id, t:x.n, ph:phK(x) }); });
  return A.sort((a, b) => b.a - a.a).slice(0, 14).map(x => ({ ...x, q:quand(x.a) })); }
document.addEventListener('click', e => { const b = e.target.closest('[data-h]'); if (b && dedans) UI.aller(b.dataset.h, b.dataset.cine ? { cine:b.dataset.cine } : { id:b.dataset.id, a:b.dataset.a }); });

/* ---------- la boîte : une soirée tirée au sort ---------- */
let ou = 'in', LOTS = [], roule = null;
const C = { eat:['On mange', '#6d2f33', '#c46a3a', 'table'], go:['On fait', '#2a1b4a', '#a8566a', 'paris'], see:['On regarde', '#3a1420', '#a32540', 'watchlist'] };
/* ce qu'on met dans la soirée : activité, repas, ciné, dans l'ordre où on les fait ; gardé sur l'appareil */
const MIX = { in:[['eat', 'À manger', 'Ce soir on mange'], ['see', 'Film', 'Puis on regarde']], out:[['go', 'Activité', 'On fait'], ['eat', 'Resto', 'On mange'], ['see', 'Ciné', 'Au ciné']] };
let mix = {}; const choisi = k => !((mix[ou] || []).includes(k)), parts = () => MIX[ou].map(x => x[0]).filter(choisi), nomme = (k, o) => ((MIX[o === 'out' ? 'out' : 'in'].find(x => x[0] === k)) || C[k])[2] || C[k][0];
const dMix = () => { $('#mix').innerHTML = MIX[ou].map(([k, t]) => `<button type="button" class="chx" data-m="${k}" aria-pressed="${choisi(k)}">${t}</button>`).join(''); $('#mix').hidden = false; };
function urne(k){
  if (k === 'eat') return plats().filter(x => x.k === (ou === 'out' ? 'r' : 'c') && (ou === 'out' || x.c !== 'Dessert')).map(x => ({ id:x.id, t:x.n, s:[x.c, x.k === 'r' ? x.q : x.mn ? x.mn + ' min' : ''].filter(Boolean).join(' · '), ph:phK(x), z:x.d ? 1 : 0 }));
  if (k === 'go') return idees(D.paris).filter(x => !(x.d > t0) && !(x.f && x.f < t0) && !UI.clos(x, t0) && (x.f || !/dates?\s+à\s+bloquer|événement/i.test(x.g.t))).map(x => ({ id:x.id, t:x.n, s:[x.g.t, x.free ? 'Gratuit pour vous' : x.price].filter(Boolean).join(' · ') }));
  if (ou === 'out') { const A = enSalle().filter(f => f.J[0] === t0), S = A.filter(f => f.ugc); return (S.length ? S : A.length ? A : enSalle()).map(f => ({ id:f.id, t:f.o.t, s:(f.J[0] === t0 ? 'En salle aujourd’hui' : 'En salle ' + dans(f.J[0])) + (f.ugc ? ', carte UGC' : ''), p:f.o.p })); }
  const V = aVoir(), F = V.filter(o => o.c === 'film' || o.c === 'afilm'); return (F.length ? F : V).map(o => ({ id:o.id, t:o.t, s:[o.y, (o.i || '').split(',')[0]].filter(Boolean).join(' · '), p:o.p })); }
function pige(k, sauf){ let U = urne(k); if (k === 'eat' && U.some(x => !x.z)) U = U.filter(x => !x.z); const V = U.filter(x => x.id !== sauf); U = V.length ? V : U; return U.length ? { k, ...U[Math.floor(Math.random() * U.length)] } : { k, vide:1 }; }
const vig = x => { const im = tm(x.p, 342), ph = (x.ph && PH[x.ph]) || (x.k === 'go' && UI.vue(UI.lieu('paris', x.id).i, 500)); return im ? `<img src="${tm(x.p, 185)}" alt="" class="flou"><img src="${im}" alt="" class="aff">` : ph ? `<img src="${ph}" alt="">` : dess(C[x.k][3]); };
function lots(anim){ $('#lots').innerHTML = LOTS.map((x, i) => x.vide ? `<div class="lot vide">Rien à tirer ici pour l’instant.</div>` : `<article class="lot${x.g ? ' garde' : ''}${anim === true ? ' sort' : ''}" data-i="${i}" style="--c1:${C[x.k][1]};--c2:${C[x.k][2]};${anim === true || anim === i ? (anim === true ? `--dl:${.1 + i * .1}s;--i:${i};--tx:${((LOTS.length - 1) / 2 - i) * 100}%` : '') : 'animation:none'}"><div class="v">${vig(x)}</div><div class="c"><small>${nomme(x.k, ou)}</small><b>${esc(x.t)}</b><span>${esc(x.s)}</span></div><div class="a"><button type="button" data-g aria-pressed="${!!x.g}">${x.g ? 'Gardé' : 'Garder'}</button><button type="button" data-c>Changer</button><button type="button" data-v>Voir</button></div></article>`).join('');
  $('#bTout').disabled = LOTS.every(x => x.g || x.vide); $('#bProp').disabled = LOTS.every(x => x.vide);
  photos(LOTS.map(x => x.ph)).then(ok => { if (ok && $('#boiteDlg').open) LOTS.forEach((x, i) => { const v = x.ph && $('#lots [data-i="' + i + '"] .v'); if (v) v.innerHTML = vig(x); }); }).catch(() => {}); }
/* la Poké Ball : lancée à l'ouverture, elle remue (bouton rouge) puis s'ouvre ; un tirage suivant la referme et la fait remuer une fois. La toucher l'ouvre tout de suite. */
const pk = () => $('#poke'), pkEtat = (...k) => { const c = pk(), av = c.classList.contains('ouvert'); c.classList.remove('lance', 'remue', 'ouvert'); if (k.length) { void c.offsetWidth; c.classList.add(...k); }
  if (k[0] !== 'ouvert') { if (av) UI.chut(); } else if (!av) UI.son('balle');
  if (!c.classList.contains('td')) return; if (!B3.pret()) { c.classList.remove('td'); return; }
  if (k[0] === 'lance') B3.lance(); else if (k[0] === 'remue') B3.remue(+c.style.getPropertyValue('--nr') || 1); else if (k[0] === 'ouvert') B3.ouvre(laBalle()[2] >= 7000 ? 3 : 1); else if (av && $('#boiteDlg').open) B3.ferme(); else B3.repos(); };
/* préparée en arrière-plan dès l'arrivée ; impossible sur cet appareil : le dessin prend le relais */
let B3 = null; const troisD = () => { if (!B3 && window.Balle3D) B3 = Balle3D(pk()) || { pret:() => false }; return !!B3 && B3.pret(); };
const lancer = (n = 0) => { if (!$('#boiteDlg').open) return; if (!troisD() && B3 && B3.encours && B3.encours() && n < 20) setTimeout(() => lancer(n + 1), 75); else tirer(true); }; // boîte ouverte avant la fin de la préparation : on attend un instant
/* toutes les balles des jeux : [code, nom, prix en boutique, couleur du dessin de secours]. Une balle deux fois plus chère sort deux fois moins souvent, même prix = même chance.
   Hisui : balles anciennes, cinq fois leur prix d'époque. Jamais en boutique : 3500 (noigrumes, parcs, concours), 7000 pour les légendaires (capture assurée ou pièce unique). Honor : offerte pour dix Poké Balls. */
const BALLES = [['master', 'Master Ball', 7000, ''], ['origine', 'Origine Ball', 7000, '#d51b23'], ['parc', 'Parc Ball', 7000, '#ffcb1f'], ['memoire', 'Mémoire Ball', 7000, '#e2291e'], ['etrange', 'Étrange Ball', 7000, '#43b88c'], ['gs', 'GS Ball', 7000, '#f2af17'],
  ['safari', 'Safari Ball', 3500, '#6f8c58'], ['compet', 'Compét’Ball', 3500, '#e8432f'], ['appat', 'Appât Ball', 3500, '#129db0'], ['copain', 'Copain Ball', 3500, '#2da552'], ['love', 'Love Ball', 3500, '#e23e98'], ['lune', 'Lune Ball', 3500, '#424449'], ['masse', 'Masse Ball', 3500, '#8d959a'], ['niveau', 'Niveau Ball', 3500, '#ffc928'], ['speed', 'Speed Ball', 3500, '#eb4b3c'], ['reve', 'Rêve Ball', 3500, '#f9a9d0'],
  ['luxe', 'Luxe Ball', 3000, '#34343a'], ['hhyper', 'Hyper Ball d’Hisui', 3000, '#35332f'], ['honor', 'Honor Ball', 2000, '#f7f7f9'], ['propulse', 'Propulse Ball', 2000, '#e4f3f9'], ['gigamasse', 'Gigamasse Ball', 1875, '#2b2c31'], ['envol', 'Envol Ball', 1700, '#bfe6f4'], ['megamasse', 'Mégamasse Ball', 1600, '#33343a'], ['hsuper', 'Super Ball d’Hisui', 1500, '#2b4a9c'],
  ['filet', 'Filet Ball', 1000, '#35b4bc'], ['scuba', 'Scuba Ball', 1000, '#58abe2'], ['faiblo', 'Faiblo Ball', 1000, '#7fa763'], ['bis', 'Bis Ball', 1000, '#f04a2a'], ['chrono', 'Chrono Ball', 1000, '#f3f3f5'], ['sombre', 'Sombre Ball', 1000, '#2c2d31'], ['rapide', 'Rapide Ball', 1000, '#ffeb2e'], ['ultra', 'Ultra Ball', 1000, '#2447a8'],
  ['hyper', 'Hyper Ball', 800, ''], ['plume', 'Plume Ball', 700, '#1f93c2'], ['super', 'Super Ball', 600, ''], ['hmasse', 'Masse Ball d’Hisui', 600, '#4c4d51'], ['hpoke', 'Poké Ball d’Hisui', 500, '#d9560c'], ['soin', 'Soin Ball', 300, '#f4b2d8'], ['', 'Poké Ball', 200, '']];
const POIDS = BALLES.reduce((n, b) => n + 1 / b[2], 0), laBalle = () => BALLES.find(b => b[0] === balle);
const tireBalle = () => { let h = Math.random() * POIDS; return (BALLES.find(b => (h -= 1 / b[2]) < 0) || BALLES[BALLES.length - 1])[0]; };
/* le nom s'affiche à l'ouverture ; à partir de 3500, on dit aussi à quel point c'est rare */
let balle = ''; const titreB = v => { const b = v && balle && laBalle(), h = $('#bxT'); h.textContent = b ? 'Une ' + b[1] + ' !' : 'Qu’est-ce qui en sort ?'; h.classList.toggle('rare', !!b && b[2] >= 3500); if (b && b[2] >= 3500) { const s = document.createElement('small'); s.textContent = '1 chance sur ' + Math.round(POIDS * b[2]); h.append(' ', s); } };
function sortir(){ UI.voix('balle'); clearTimeout(roule); roule = 0; pkEtat('ouvert'); titreB(true); lots(true); if (navigator.vibrate) try { navigator.vibrate(laBalle()[2] >= 7000 ? [30, 50, 30, 50, 60] : 12); } catch (e) {} }
function tirer(lance){ UI.voix('balle'); const old = LOTS; LOTS = parts().map(k => { const o = old.find(x => x.k === k); return o && o.g ? o : pige(k, o && o.id); }); clearTimeout(roule); $('#lots').innerHTML = LOTS.map(() => '<div class="lot" style="visibility:hidden"><div class="v"></div><div class="c"><small>·</small><b>·<br>·</b><span>·</span></div><div class="a"><button type="button" tabindex="-1">·</button></div></div>').join('');
  $('#bTout').disabled = $('#bProp').disabled = true;
  if (lance === true) { balle = tireBalle(); pk().dataset.b = balle; pk().style.setProperty('--dome', laBalle()[3]); titreB(false); pk().classList.toggle('td', troisD()); if (B3 && B3.type) { B3.repos(); B3.type(balle); } }
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) { roule = 1; sortir(); return; }
  const remue = n => { const c = pk(); c.style.setProperty('--nr', n); pkEtat('remue'); roule = setTimeout(sortir, n * 500 - 60); };
  if (lance === true) { pkEtat('lance'); roule = setTimeout(() => remue(2), 800); } else { pkEtat(); roule = setTimeout(() => remue(1), 170); } }
function ouvrir(){ const d = $('#boiteDlg'); if (d.open) return; UI.voix('balle'); LOTS = []; $('#bProp').textContent = 'Proposer à ' + (NAMES[UI.autre()] || 'l’autre'); mix = LOC.get('boite') || {}; dMix(); d.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.o === ou)); d.showModal(); clearTimeout(uT); $('#bTout').disabled = $('#bProp').disabled = true; $('#lots').innerHTML = ''; titreB(false); lancer(); }
$('#boiteBtn').onclick = ouvrir;
$('#boiteDlg').addEventListener('close', () => { if ($('#boiteDlg').open) return; clearTimeout(roule); roule = 0; pkEtat(); uRun(); });
$('#boiteDlg').addEventListener('click', async e => { const d = $('#boiteDlg'), b = e.target.closest('button'); if (roule && e.target.closest('#poke')) { sortir(); return; } if (e.target === d || (b && b.hasAttribute('data-x'))) { d.close(); return; } if (!b) return;
  if (b.dataset.o) { if (ou === b.dataset.o) return; ou = b.dataset.o; LOTS = []; d.querySelectorAll('.seg button').forEach(x => x.setAttribute('aria-pressed', x.dataset.o === ou)); dMix(); tirer(); return; }
  if (b.dataset.m) { const k = b.dataset.m, on = choisi(k); if (on && parts().length < 2) { toast('Garde au moins une case.'); return; } mix = { ...mix, [ou]:on ? [...(mix[ou] || []), k] : (mix[ou] || []).filter(x => x !== k) }; LOC.set('boite', mix); dMix();
    clearTimeout(roule); const old = LOTS; LOTS = parts().map(p => old.find(x => x.k === p) || pige(p)); roule = 0; if (!pk().classList.contains('ouvert')) pkEtat('ouvert'); lots(on ? undefined : LOTS.findIndex(x => x.k === k)); const n = $('#mix [data-m="' + k + '"]'); if (n) n.focus({ preventScroll:true }); return; }
  if (b.id === 'bTout') { tirer(); return; }
  if (b.id === 'bProp') { b.disabled = true; const st = { v:1, at:Date.now(), by:UI.moi(), ou, L:LOTS.filter(x => !x.vide).map(({ k, id, t, s, p, ph }) => ({ k, id, t, s, p, ph })), r:'' }, { error } = await sb.from('lists').upsert({ id:'soiree', state:st }); b.disabled = false;
    if (error) { toast('Pas envoyé, réessaie dans un instant.'); return; } D.soiree = { state:st }; UI.fait('te propose une soirée'); d.close(); soiree(); toast('Proposition envoyée'); $('#soir').scrollIntoView({ block:'center', behavior:'smooth' }); return; }
  const i = +(b.closest('.lot') || { dataset:{} }).dataset.i, x = LOTS[i]; if (!x) return;
  if (b.hasAttribute('data-g')) { x.g = !x.g; lots(); } else if (b.hasAttribute('data-c')) { LOTS[i] = pige(x.k, x.id); lots(i); } else UI.aller(C[x.k][3], { id:x.id }); });
/* proposition en cours : visible jusqu'au lendemain 5 h */
function soiree(){ const s = (D.soiree || {}).state, E = $('#soir'), fin = s && s.at ? new Date(s.at) : null; if (fin) { if (fin.getHours() >= 5) fin.setDate(fin.getDate() + 1); fin.setHours(5, 0, 0, 0); }
  const L = s && Array.isArray(s.L) ? s.L.filter(x => x && C[x.k] && x.t) : []; if (!L.length || s.r === 'x' || !fin || Date.now() > fin) { E.hidden = true; return; }
  const mien = s.by === UI.moi(), n = NAMES[s.by] || 'L’autre', a = NAMES[UI.autre()] || 'l’autre'; E.hidden = false;
  maj('#soir', `<h2>${mien ? (s.r === 'oui' ? esc(a) + ' est d’accord !' : 'Soirée proposée à ' + esc(a)) : s.r === 'oui' ? 'C’est décidé pour ce soir' : esc(n) + ' propose une soirée'}</h2><ul>${L.map(x => `<li><button type="button" data-h="${C[x.k][3]}" data-id="${esc(x.id)}"><span class="v">${vig(x)}</span><span><small>${nomme(x.k, s.ou)}</small><b>${esc(x.t)}</b></span></button></li>`).join('')}</ul><div class="actes">${!mien && s.r !== 'oui' ? '<button type="button" class="bt fort" data-r="oui">Ça me va</button><button type="button" class="bt" data-r="autre">Tirer autre chose</button>' : ''}<button type="button" class="bt nu" data-r="x">${mien && s.r !== 'oui' ? 'Annuler' : 'Fermer'}</button></div>`);
  photos(L.map(x => x.ph)).then(ok => { if (ok) { E._h = ''; soiree(); } }).catch(() => {}); }
$('#soir').addEventListener('click', async e => { const b = e.target.closest('[data-r]'); if (!b) return; if (b.dataset.r === 'autre') { ouvrir(); return; }
  const st = { ...D.soiree.state, r:b.dataset.r }, { error } = await sb.from('lists').upsert({ id:'soiree', state:st }); if (error) { toast('Pas enregistré, réessaie.'); return; } D.soiree = { state:st }; soiree(); if (st.r === 'oui') UI.fait('est d’accord pour ce soir'); });
let tt = null; function toast(m){ const t = $('#toast'), d = document.querySelector('dialog[open]'); (d || document.body).append(t); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3200); }

/* ---------- chargement ---------- */
const etat = (c, t) => { const e = $('#etat'); e.className = 'etat ' + c; e.textContent = t; };
function copie(){ const L = LOC.get('liste'); if (Array.isArray(L)) D.items = new Map(L); for (const k of ['paris', 'monde', 'table']) { const c = LOC.get(k); if (c) D[k] = c; } const s = LOC.get('seances'); if (s) D.seances = { state:s }; D.univ = LOC.get('univers-som'); const ch = LOC.get('chat'); if (ch && ch.state) D.chat = CHAT.norm(ch.state); }
let enCours = false;
async function charge(){ if (enCours) return; enCours = true;
  try { const items = new Map(), lire = async () => { for (let f = 0;; f += 1000) { const { data, error } = await sb.from('items').select('id,data').range(f, f + 999); if (error) throw error; data.forEach(r => items.set(r.id, r.data)); if (data.length < 1000) break; } };
    const [, r] = await Promise.all([lire(), sb.from('lists').select('id,state,seed,summary').in('id', ['paris', 'monde', 'table', 'seances', 'soiree', 'lieux', 'chat', 'univers-vu'])]); if (r.error) throw r.error; if (!dedans) return;
    D.items = items; LOC.set('liste', [...items]); const R = Object.fromEntries((r.data || []).map(x => [x.id, x]));
    for (const k of ['paris', 'monde']) if (R[k]) { D[k] = { seed:R[k].seed || [], state:R[k].state || {}, sum:R[k].summary || {} }; if (R[k].seed) LOC.set(k, D[k]); }
    if (R['univers-vu']) { D.univ = R['univers-vu'].summary; LOC.set('univers-som', D.univ); }
    if (R.table) { D.table = { state:R.table.state }; LOC.set('table', D.table); } if (R.seances) { D.seances = R.seances; LOC.set('seances', R.seances.state); } D.soiree = R.soiree || null; if (R.chat) { D.chat = CHAT.norm(R.chat.state); LOC.set('chat', { state:R.chat.state }); UI.nomChat(); } else D.chat = null; if (R.lieux) UI.lieux(R.lieux.state);
    dessine(); etat('', 'À jour'); direct(); } catch (e) { etat('err', 'Hors ligne : dernière copie affichée'); LOC.retry(); } finally { enCours = false; } }
/* tout changement fait par l'autre arrive ici tout seul */
let dT = null; const bientot = () => { clearTimeout(dT); dT = setTimeout(dessine, 150); };
function direct(){ if (chan) return; chan = UI.canal('accueil-live').on('postgres_changes', { event:'*', schema:'public', table:'items' }, p => { if (p.eventType === 'DELETE') D.items.delete((p.old || {}).id); else if (p.new && p.new.id) D.items.set(p.new.id, p.new.data); bientot(); })
  .on('postgres_changes', { event:'*', schema:'public', table:'lists' }, p => { const n = p.new || {}; if (!n.state) return; if (n.id === 'paris' || n.id === 'monde') D[n.id] = { seed:n.seed || (D[n.id] || {}).seed || [], state:n.state, sum:n.summary || {} }; else if (n.id === 'table' || n.id === 'seances' || n.id === 'soiree') D[n.id] = { state:n.state }; else if (n.id === 'univers-vu') D.univ = n.summary; else if (n.id === 'chat') D.chat = CHAT.norm(n.state); else return; bientot(); }); UI.ecouter(chan); }

function show(session, ev){
  if (!session && ev !== 'SIGNED_OUT' && LOC.uid()) { etat('err', 'Hors ligne : dernière copie affichée'); LOC.retry(); return; } // connecté mais hors ligne : on laisse l'accueil affiché
  const on = !!session; document.body.classList.remove('boot'); $('#porte').hidden = on; $('#auth').hidden = on; $('#chez').hidden = !on;
  if (!on) { dedans = false; clearTimeout(uT); UN = []; LOTS = []; for (const k in PH) delete PH[k]; D.items = new Map(); D.paris = D.monde = D.table = D.seances = D.soiree = D.chat = D.univ = null; $('#chIm').hidden = true; $('#chIm').removeAttribute('src'); $('.card.ch').hidden = $('#nfCh').hidden = true; document.querySelectorAll('dialog[open]').forEach(d => d.close()); ['#une .uv', '#une .ud', '#agenda .ag', '#salle .file', '#ajouts .file', '#soir', '#lots', '#who', '#chT', '#nfCh b', '#tch', '#tun'].forEach(s => { $(s).innerHTML = ''; $(s)._h = ''; }); if (chan) { sb.removeChannel(chan); chan = null; } NAMES.s = NAMES.w = NAMES.me = ''; UI.demonter(); document.title = 'Pandora'; tsRender(); return; }
  const nx = nextPage(); if (nx) { try { sessionStorage.removeItem('pandora:next'); } catch (e) {} location.replace(nx); return; }
  $('#who').textContent = 'Connecté : ' + (session.user.email || ''); dedans = true; UI.monter(); setTimeout(troisD, 250); if (ev === 'quick') return; if (ev === 'TOKEN_REFRESHED' || ev === 'USER_UPDATED') return; charge(); loadNames(sb).then(soiree); setTimeout(nfNeuf,4000); }
if (!sb) { document.body.insertAdjacentHTML('beforeend', '<p style="text-align:center">Impossible de charger le service (connexion internet ?).</p>'); document.body.classList.remove('boot'); return; }
/* déjà connecté sur cet appareil : l'accueil s'affiche tout de suite, la session est vérifiée juste après */
if (LOC.uid()) { let em = ''; try { em = JSON.parse(localStorage.getItem('sb-tyzbletpcxdcrzseffyn-auth-token')).user.email || ''; } catch (e) {} show({ user:{ email:em } }, 'quick'); quickNames(); copie(); dessine(); }
sb.auth.onAuthStateChange((ev, session) => show(session, ev)); LOC.start(sb);
UI.pret(g => { let n = 0; const go = () => { if (!dedans || !D.items.size) { if (n++ < 80) setTimeout(go, 100); return; } if (g.a === 'boite') ouvrir(); }; go(); });
$('#auth').onsubmit = async e => { e.preventDefault(); $('#aErr').textContent = '';
  if (!tsToken) { tsRender(); $('#aErr').textContent = 'Vérification anti-robot en cours, réessaie dans 2 secondes.'; return; }
  $('#aGo').disabled = true; const { error } = await sb.auth.signInWithPassword({ email:$('#aEmail').value.trim().toLowerCase(), password:$('#aPass').value, options:{ captchaToken:tsToken } }); $('#aGo').disabled = false; tsReset();
  if (error) $('#aErr').textContent = /Invalid login/i.test(error.message || '') ? 'E-mail ou mot de passe incorrect.' : /captcha/i.test(error.message || '') ? 'La vérification anti-robot a échoué, réessaie.' : 'Ça n’a pas marché : ' + error.message; else $('#aPass').value = ''; };
/* notifications : une inscription par appareil, effacée à la déconnexion */
const NF_KEY='BDht_GohsKkg9hO4seE2O_Hci-D7iR5CCc9urlKVGOrxbCFOC8mueYp8MTTHie8hr8YdN7ajqs0DXs-eadRaKEA';
const nfK=()=>[...document.querySelectorAll('#nfK input')], nfPick=()=>nfK().filter(x=>x.checked).map(x=>x.value);
let nfSub=null;
const nfCall=async(f,a)=>{ const {data,error}=await sb.rpc(f,a); if(error) throw error; return data; };
const nfSw=async()=>{ const ok=await navigator.serviceWorker.getRegistration('./')||await navigator.serviceWorker.register('sw.js'); for(let i=0;i<90&&!ok.active;i++) await new Promise(f=>setTimeout(f,100)); if(!ok.active) throw new Error('sw'); return ok; };
const nfReg=()=>Promise.race([nfSw(),new Promise((_,no)=>setTimeout(()=>no(new Error('sw')),10000))]);
const nfKeys=s=>{ const j=s.toJSON(); return {e:s.endpoint,p:j.keys.p256dh.replace(/=+$/,''),a:j.keys.auth.replace(/=+$/,''),k:nfPick()}; };
function nfShow(msg,on,can=true){ $('#nfMsg').textContent=msg; $('#nfK').hidden=!can; $('#nfGo').hidden=!can; $('#nfGo').disabled=false; $('#nfGo').textContent=on?'Envoyer un essai':'Activer sur cet appareil'; $('#nfOff').hidden=!on; }
async function nfState(){
  const ios=/iPhone|iPad/.test(navigator.userAgent), app=navigator.standalone||matchMedia('(display-mode: standalone)').matches;
  if(!window.PushManager||!window.Notification||!navigator.serviceWorker) return nfShow(ios&&!app?'Sur iPhone, ouvre Pandora depuis son icône sur l’écran d’accueil, puis reviens ici.':'Cet appareil ne gère pas les notifications.',false,false);
  if(Notification.permission==='denied') return nfShow('Les notifications de Pandora sont bloquées. Autorise-les dans les réglages du téléphone, puis reviens ici.',false,false);
  nfShow('Un instant…',false); $('#nfGo').disabled=true;
  try{ nfSub=await (await nfReg()).pushManager.getSubscription(); const k=nfSub?await nfCall('push_mine',{e:nfSub.endpoint}):null;
    if(k) nfK().forEach(x=>x.checked=k.includes(x.value)); else nfSub=null;
    nfShow(nfSub?'Activées sur cet appareil. Décoche ce que tu ne veux pas.':'Choisis ce que tu veux recevoir sur cet appareil.',!!nfSub);
  }catch(e){ nfShow('Impossible de vérifier pour l’instant. Réessaie avec du réseau.',false,false); } }
/* appareils inscrits avant l'arrivée d'une nouvelle sorte : elle est ajoutée une seule fois, on peut la décocher ensuite */
async function nfNeuf(){ try{ const N=[['resa','pandora:nf-resa'],['chat','pandora:nf-chat']].filter(x=>!localStorage.getItem(x[1])); if(!N.length||!window.Notification||Notification.permission!=='granted'||!navigator.serviceWorker) return;
  const r=await navigator.serviceWorker.getRegistration('./'), s=r&&await r.pushManager.getSubscription(); if(!s) return; const k=await nfCall('push_mine',{e:s.endpoint}); if(!k) return;
  const plus=N.map(x=>x[0]).filter(x=>!k.includes(x)); if(plus.length){ const j=nfKeys(s); j.k=[...k,...plus]; await nfCall('push_save',j); } N.forEach(x=>localStorage.setItem(x[1],'1')); }catch(e){} }
$('#nfBtn').onclick=()=>{ $('#nf').showModal(); nfState(); };
$('#nfX').onclick=()=>$('#nf').close();
$('#nf').addEventListener('click',e=>{ if(e.target===$('#nf')) $('#nf').close(); });
$('#nfK').addEventListener('change',async()=>{ if(!nfSub) return; try{ await nfCall('push_save',nfKeys(nfSub)); $('#nfMsg').textContent='Choix enregistré.'; }catch(e){ $('#nfMsg').textContent='Pas enregistré, réessaie.'; } });
$('#nfGo').onclick=async()=>{ const b=$('#nfGo'); b.disabled=true;
  if(nfSub){ try{ await nfCall('push_test',{e:nfSub.endpoint}); fetch(SB_URL+'/functions/v1/push',{method:'POST'}).catch(()=>{}); $('#nfMsg').textContent='Essai envoyé : il arrive dans quelques secondes, une minute au plus.'; }catch(e){ $('#nfMsg').textContent='Essai impossible, réessaie.'; } b.disabled=false; return; }
  let made=null;
  try{ if(await Notification.requestPermission()!=='granted') return nfState();
    const r=await nfReg(), old=await r.pushManager.getSubscription(); if(old) await old.unsubscribe();
    made=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:NF_KEY}); await nfCall('push_save',nfKeys(made)); nfSub=made;
    nfShow('C’est activé ! Envoie un essai pour vérifier.',true);
  }catch(e){ if(made) made.unsubscribe().catch(()=>{}); nfShow('L’activation n’a pas marché, réessaie.',false); } };
$('#nfOff').onclick=async()=>{ const s=nfSub; nfSub=null; try{ await nfCall('push_off',{e:s.endpoint}); }catch(e){} try{ await s.unsubscribe(); }catch(e){} nfShow('Désactivées sur cet appareil.',false); };
$('#logout').onclick = async () => { await sb.auth.signOut(); };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && dedans) { dessine(); charge(); } });
})();
