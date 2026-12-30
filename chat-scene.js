/* Le haut de la page du chat : le hublot de son arbre à chat (vrai film), à caresser, un pompon qui se balance, ses photos accrochées à une ficelle, l'album en grand.
   Images et films sont privés : lignes « photo:chat… » de la base, lues après connexion, gardées sur l'appareil, effacées à la déconnexion. */
window.NICHE = (() => {
"use strict";
const $ = s => document.querySelector(s), doux = matchMedia("(prefers-reduced-motion:reduce)"), esc = UI.esc;
const okI = u => typeof u === "string" && /^data:image\/webp;base64,/.test(u) && !/["'<>\s]/.test(u), okV = u => typeof u === "string" && /^data:video\/mp4;base64,/.test(u);
let X = null, nom = "", dedans = false;
const film = async (id, v) => { const s = await UI.prive(id, v); if (!okV(s)) throw 0; const b = atob(s.slice(s.indexOf(",") + 1)), n = b.length, o = new Uint8Array(n); for (let i = 0; i < n; i++) o[i] = b.charCodeAt(i); return URL.createObjectURL(new Blob([o], { type:"video/mp4" })); };

/* ---------- le ronron : fabriqué par le code, une expiration grave puis une inspiration plus douce, environ 26 battements par seconde ---------- */
let ac = null, son = null, dodo = 0;
function ronronBuf(){ const sr = 22050, S = [[1.32, 25.2, 1], [.1, 0, 0], [1.02, 27.6, .62], [.12, 0, 0], [1.4, 24.8, .96], [.1, 0, 0], [.98, 27.2, .6], [.14, 0, 0]], T = S.reduce((n, x) => n + x[0], 0), b = ac.createBuffer(1, Math.round(T * sr), sr), o = b.getChannelData(0); let g = 7; const h = () => (g = (g * 16807) % 2147483647) / 2147483647, F = [[62, 1, 15], [118, .9, 12], [196, .75, 9], [305, .55, 7], [470, .4, 5], [760, .22, 3.4]]; let t0 = 0;
  for (const [d, f, v] of S) { if (f) for (let t = .01; t < d - .02; t += (1 + (h() - .5) * .09) / f) { const e = v * Math.min(1, t / .16, (d - t) / .2) * (.86 + h() * .28), i0 = Math.round((t0 + t) * sr), P = F.map(([q, a, m]) => [2 * Math.PI * q * (1 + (h() - .5) * .08) / sr, a * (.75 + h() * .5), 1000 / (m * sr), h() * 6.3]);
      let br = 0; for (let i = 0; i < 1500 && i0 + i < o.length; i++) { let s = 0; for (const p of P) s += p[1] * Math.exp(-i * p[2]) * Math.sin(p[0] * i + p[3]); br += (h() * 2 - 1 - br) * .22; o[i0 + i] += e * Math.min(1, i / 24) * (s * .16 + br * .34 * Math.exp(-i / 190)); } } t0 += d; }
  let m = 0; for (const x of o) m = Math.max(m, Math.abs(x)); for (let i = 0; i < o.length; i++) o[i] *= .8 / m; return b; }
function ronron(on){ if (on && !son) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; ac = ac || new A(); } catch (e) { return; } clearTimeout(dodo); ac.resume().catch(() => {});
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = ronronBuf._b || (ronronBuf._b = ronronBuf()); s.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(.75, ac.currentTime + .05, .35); s.connect(g); g.connect(ac.destination); s.start(); son = { s, g }; }
  else if (!on && son) { const { s, g } = son; son = null; g.gain.cancelScheduledValues(ac.currentTime); g.gain.setTargetAtTime(0, ac.currentTime, .3); s.stop(ac.currentTime + 1.6); dodo = setTimeout(() => { if (!son) ac.suspend().catch(() => {}); }, 2200); } }

/* ---------- le hublot. Le film tourne en rond : il regarde (0 → a), s'endort (a → b), dort (b → c), se réveille (c → fin). Une caresse l'endort et il dort tant qu'on continue ---------- */
let V = null, fin = 0, horl = 0, der = null, presse = false; const COEUR = '<svg viewBox="0 0 24 24"><path d="M12 21C5 15.500 2 12 2 8a5 5 0 0 1 10-1.500A5 5 0 0 1 22 8c0 4-3 7.500-10 13z"/></svg>', PATTE = '<svg viewBox="0 0 24 24"><path d="M12 11.500c3 0 5.800 3.200 5.800 6 0 2-1.500 2.900-3.200 2.900-1.100 0-1.600-.5-2.600-.5s-1.500.5-2.600.5c-1.700 0-3.200-.9-3.200-2.900 0-2.800 2.800-6 5.800-6z"/><ellipse cx="5" cy="10.800" rx="2" ry="2.700" transform="rotate(-24 5 10.800)"/><ellipse cx="9.300" cy="6.500" rx="2.100" ry="2.900" transform="rotate(-8 9.300 6.500)"/><ellipse cx="14.700" cy="6.500" rx="2.100" ry="2.900" transform="rotate(8 14.700 6.500)"/><ellipse cx="19" cy="10.800" rx="2" ry="2.700" transform="rotate(24 19 10.800)"/></svg>';
function coeur(x, y, N = $("#niche")){ if (N.querySelectorAll(".coeur").length > 13) return; const c = document.createElement("i"), d = (Math.random() - .5) * 70, k = .7 + Math.random() * .7; c.className = "coeur"; c.innerHTML = COEUR; c.style.left = x + "px"; c.style.top = y + "px"; N.append(c);
  c.animate([{ transform:"translate(-50%,-50%) scale(.2)", opacity:0 }, { transform:`translate(-50%,-90%) scale(${k})`, opacity:1, offset:.18 }, { transform:`translate(calc(-50% + ${d}px),-${130 + Math.random() * 70}px) scale(${k * .85}) rotate(${d / 3}deg)`, opacity:0 }], { duration:1500 + Math.random() * 600, easing:"cubic-bezier(.2,.7,.4,1)" }).onfinish = () => c.remove(); }
function caresse(e){ const N = $("#niche"), R = N.getBoundingClientRect(), x = e.clientX - R.left, y = e.clientY - R.top, n = performance.now(); if (!V || !X) return;
  if (!der || Math.hypot(x - der[0], y - der[1]) > 34 || n - der[2] > 420) { der = [x, y, n]; coeur(x, y); } const deja = fin > n; fin = n + (presse ? 2600 : 1500); if (deja) return; N.classList.add("aime"); const [, a, b, , z] = X.hero.t, t = V.currentTime;
  if (doux.matches) V.currentTime = b + .5; else { if (V.paused) V.play().catch(() => {}); if (t < a - .1) V.currentTime = a + .02; else if (t > X.hero.t[3]) V.currentTime = Math.max(a, a + (z - t)); }
  clearInterval(horl); horl = setInterval(() => { const c = X.hero.t[3]; if (presse && performance.now() > fin - 300) fin = performance.now() + 300; if (performance.now() < fin && document.visibilityState === "visible") { if (!doux.matches && V.currentTime > c - .16 && V.currentTime < c + .4) V.currentTime = b + .04; return; } clearInterval(horl); fin = 0; der = null; N.classList.remove("aime"); ronron(false); if (doux.matches) V.currentTime = 0; }, 70); }

/* ses découpes (allongé sur le bord d'un encadré, assis au bout des empreintes) : un câlin = des cœurs et un petit ronron */
const coupe = n => X && X.coupes && okI(X.coupes[n]) ? X.coupes[n] : ""; let calT = 0;
function calin(el, e){ const R = el.getBoundingClientRect(), x = e && e.detail ? e.clientX - R.left : R.width / 2, y = e && e.detail ? e.clientY - R.top : R.height / 3; for (let i = 0; i < 5; i++) setTimeout(() => { if (el.isConnected) coeur(x + (Math.random() - .5) * 40, y + (Math.random() - .5) * 20, el); }, i * 130); ronron(true); clearTimeout(calT); calT = setTimeout(() => { if (!presse) ronron(false); }, 2600); }
document.addEventListener("click", e => { const b = e.target.closest("[data-calin]"); if (b) calin(b, e); });
/* photos en grand dans la page : la petite d'abord, la vraie dès qu'elle est lue, puis gardée en mémoire */
const GR = new Map(); const grand = () => document.querySelectorAll("img[data-grand]").forEach(i => { const k = i.dataset.grand, m = GR.get(k); if (m) { if (i.src !== m) i.src = m; return; } if (i._d) return; i._d = 1; UI.prive("chat-" + k).then(s => { if (!okI(s)) return; GR.set(k, s); grand(); }).catch(() => {}); });
/* les empreintes se posent une à une, à l'ouverture seulement */
const marche = () => { if (!doux.matches) document.querySelectorAll(".piste .pa").forEach((b, i) => b.animate([{ opacity:0, scale:"1.35" }, { opacity:1, scale:"1" }], { duration:260, delay:120 + i * 75, fill:"backwards", easing:"cubic-bezier(.2,1.4,.4,1)" })); };

/* le pompon : un vrai balancier, qu'on pousse au passage */
let an = 0, vit = 0, tic = 0, anT = 0; const pousse = v => { vit = Math.max(-9, Math.min(9, vit + v)); if (!tic) { anT = 0; tic = requestAnimationFrame(bal); } };
function bal(t){ const d = Math.min(.032, anT ? (t - anT) / 1000 : .016); anT = t; vit += (-26 * Math.sin(an) - .55 * vit) * d; an += vit * d; const p = $("#niche .pom"); if (!p) { tic = 0; return; } p.style.transform = `rotate(${(an * 57.3).toFixed(2)}deg)`; if (Math.abs(an) < .004 && Math.abs(vit) < .02) { tic = 0; an = vit = 0; return; } tic = requestAnimationFrame(bal); }

function poser(){ const N = $("#niche"); if (!N || dedans || !X || !X.hero || !okI(X.hero.p)) return; dedans = true; N.hidden = false; N.setAttribute("aria-label", "Caresser " + (nom || "le chat"));
  N.innerHTML = `<span class="fond"><video muted loop playsinline disablepictureinpicture tabindex="-1" aria-hidden="true" poster="${X.hero.p}"></video></span><span class="bord"></span>${okI(X.pompon) ? `<span class="pom"><img src="${X.pompon}" alt="" draggable="false"></span>` : ""}`; V = N.querySelector("video"); V.muted = true;
  film("chat-hero", X.hero.v || 1).then(u => { V.src = u; if (!doux.matches) V.play().catch(() => {}); }).catch(() => {});
  new IntersectionObserver(([e]) => { if (doux.matches || !V.src) return; if (e.isIntersecting) V.play().catch(() => {}); else if (!fin) V.pause(); }).observe(N);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState !== "visible") { presse = false; ronron(false); V.pause(); } else if (!doux.matches && V.src) V.play().catch(() => {}); });
  N.addEventListener("pointerdown", e => { if (e.button) return; if (e.target.closest(".pom")) return pousse(e.clientX < N.getBoundingClientRect().left + N.offsetWidth * .74 ? 6 : -6); presse = true; caresse(e); ronron(true); });
  N.addEventListener("pointermove", e => { if (e.target.closest && e.target.closest(".pom") && e.pointerType === "mouse") pousse(Math.max(-1.5, Math.min(1.5, e.movementX * .09))); else if (presse || e.pointerType === "mouse") caresse(e); });
  addEventListener("pointerup", () => { presse = false; }); addEventListener("pointercancel", () => { presse = false; });
  N.addEventListener("click", e => { if (e.detail) return; const R = N.getBoundingClientRect(); caresse({ clientX:R.left + R.width / 2, clientY:R.top + R.height / 2 }); ronron(true); }); // au clavier
  N.addEventListener("contextmenu", e => e.preventDefault()); setTimeout(() => { if (!doux.matches) pousse(2.4); }, 900); }

/* ---------- ses photos ---------- */
const L = () => (X && Array.isArray(X.L) ? X.L : []).filter(x => x && /^[a-z]\d+$/.test(x.id) && okI(x.m)), jour = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
const tuile = (x, i) => `<button type="button" class="ph1${x.k === "v" ? " film" : ""}" data-vue="${x.id}" aria-label="${x.k === "v" ? "Film" : "Photo"} ${i + 1}"><img src="${x.m}" alt="" draggable="false"></button>`;
/* sur la ficelle : quatre qui changent chaque jour, les mêmes pour tous les deux */
function ficelle(){ const F = $("#ficelle"), A = L(), n = A.length; if (!F || n < 4) return; const d = jour() * 4, Q = [0, 1, 2, 3].map(i => A[(d + i) % n]); F.innerHTML = '<svg viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true"><path d="M0 1Q50 26 100 3" vector-effect="non-scaling-stroke"/></svg>' + Q.map(x => tuile(x, A.indexOf(x))).join(""); F.hidden = false; }
/* l'album : une bande à faire glisser sur téléphone, un mur de deux rangées sur ordinateur (la première photo prend quatre places) */
const bande = () => { const A = L(), n = A.length; if (!n) return ""; const pr = duJour(); let g = 0; for (let i = 0; i < n; i++) { g = (jour() + i) % n; if (A[g].k !== "v" && !(pr && pr[0] === A[g])) break; } const B = [A[g], ...A.filter((x, i) => i !== g)]; return `<section class="bl album"><h2>${esc(nom)} en images</h2><div class="rail" style="--c:${Math.ceil((n + 3) / 2)}">${B.map((x, i) => { const t = tuile(x, A.indexOf(x)); return !i && x.k !== "v" ? t.replace("<img ", `<img data-grand="${x.id}" `) : t; }).join("")}</div></section>`; };
/* une photo où on le voit bien, différente chaque jour : [numéro, endroit à cadrer] */
const duJour = () => { const A = L(), Q = [["p10", 27], ["p9", 42], ["p1", 60], ["p11", 44], ["p0", 33]].map(([k, y]) => [A.find(x => x.id === k), y]).filter(q => q[0]); return Q.length ? Q[jour() % Q.length] : null; };
const portrait = () => { const q = duJour(); if (!q) return ""; const [x, y] = q; return `<button type="button" class="portrait" data-vue="${x.id}" aria-label="Voir la photo en grand"><img src="${x.m}" data-grand="${x.id}" alt="" draggable="false" style="object-position:50% ${y}%"></button>`; };
let vuI = 0, vuU = "", vuN = 0; const dV = () => { let d = $("#dVue"); if (d) return d; d = document.createElement("dialog"); d.id = "dVue"; d.setAttribute("aria-label", "En images"); const fl = n => `<button type="button" class="fl" data-n="${n}" aria-label="${n < 0 ? "Précédente" : "Suivante"}"><svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><path d="${n < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"}"/></svg></button>`;
  d.innerHTML = `<div class="im"></div>${fl(-1)}${fl(1)}<p></p><button type="button" class="bt" data-x>Fermer</button>`; document.body.append(d); let x0 = null, y0 = 0;
  d.addEventListener("click", e => { const b = e.target.closest("button"); if (b && b.dataset.n) return montre(vuI + +b.dataset.n); if ((b && "x" in b.dataset) || (!b && !e.target.closest("img,video"))) d.close(); });
  d.addEventListener("keydown", e => { if (e.key === "ArrowLeft") montre(vuI - 1); else if (e.key === "ArrowRight") montre(vuI + 1); });
  d.addEventListener("pointerdown", e => { x0 = e.clientX; y0 = e.clientY; }); d.addEventListener("pointerup", e => { if (x0 == null) return; const x = e.clientX - x0; x0 = null; if (Math.abs(x) > 46 && Math.abs(x) > Math.abs(e.clientY - y0) * 1.4) { d._gl = Date.now(); montre(vuI + (x < 0 ? 1 : -1)); } });
  d.addEventListener("click", e => { if (Date.now() - (d._gl || 0) < 400) { e.stopImmediatePropagation(); e.preventDefault(); } }, true); d.addEventListener("close", () => { vuN++; d.querySelector(".im").innerHTML = ""; if (vuU) URL.revokeObjectURL(vuU); vuU = ""; }); return d; };
async function montre(i){ const A = L(), n = A.length; if (!n) return; vuI = (i + n) % n; const x = A[vuI], d = dV(), k = ++vuN, B = d.querySelector(".im"), r = +x.r > 0 ? +x.r : .5625; d.querySelector("p").textContent = `${vuI + 1} / ${n}`; if (!d.open) d.showModal(); if (vuU) URL.revokeObjectURL(vuU); vuU = "";
  B.innerHTML = `<div class="cadre" style="--r:${r}"><img src="${x.m}" alt="" class="flou" draggable="false"></div>`; const C = B.firstChild;
  try { if (x.k === "v") { const u = await film("chat-" + x.id); if (k !== vuN) return URL.revokeObjectURL(u); vuU = u; const v = document.createElement("video"); v.muted = v.loop = v.playsInline = true; v.src = u; v.onloadeddata = () => C.classList.add("net"); C.append(v); v.play().catch(() => { v.controls = true; }); }
    else { const s = await UI.prive("chat-" + x.id); if (k !== vuN || !okI(s)) return; const m = new Image(); m.alt = ""; m.draggable = false; m.onload = () => C.classList.add("net"); m.src = s; C.append(m); }
    const s = A[(vuI + 1) % n]; UI.prive("chat-" + s.id).catch(() => {}); } catch (e) { C.classList.add("net"); } }
document.addEventListener("click", e => { const b = e.target.closest("[data-vue]"); if (b) montre(Math.max(0, L().findIndex(x => x.id === b.dataset.vue))); });

/* des empreintes de pattes traversent la page : le jour de son arrivée, et quand tout est coché */
function pattes(){ if (doux.matches || $(".trace")) return; const T = document.createElement("div"), w = innerWidth, n = Math.min(22, Math.round(w / 62)) + 2; T.className = "trace"; T.setAttribute("aria-hidden", "true"); document.body.append(T);
  for (let i = 0; i < n; i++) { const p = document.createElement("i"), f = i / (n - 1), x = -30 + f * (w + 60), y = innerHeight * (.74 - .34 * f + .07 * Math.sin(f * 6)) + (i % 2 ? 17 : -17); p.innerHTML = PATTE; p.style.left = x + "px"; p.style.top = y + "px"; T.append(p); p.animate([{ opacity:0, transform:`translate(-50%,-50%) rotate(${68 + 12 * Math.cos(f * 6)}deg) scale(1.25)` }, { opacity:.95, offset:.1 }, { opacity:.95, offset:.6 }, { opacity:0, transform:`translate(-50%,-50%) rotate(${68 + 12 * Math.cos(f * 6)}deg) scale(1)` }], { duration:2300, delay:i * 105, fill:"both", easing:"ease-out" }); } setTimeout(() => T.remove(), n * 105 + 2500); }

/* départ : la copie de l'appareil d'abord, puis la base si elle a changé */
async function depart(n, maj){ nom = n || nom; const pose = x => { if (!x || !x.hero) return; X = x; poser(); ficelle(); maj(); }; pose(X); const lu = await UI.prive("chat", 1); let c = null; try { c = JSON.parse(lu); } catch (e) {} pose(c);
  try { const { data } = await sb.from("lists").select("updated_at").eq("id", "photo:chat").maybeSingle(); if (data && (!c || c.at !== data.updated_at)) { const r = await sb.from("lists").select("state,updated_at").eq("id", "photo:chat").maybeSingle(); if (r.data && r.data.state) { const x = { ...r.data.state, at:r.data.updated_at }; UI.prive("chat", 1, JSON.stringify(x)); pose(x); } } } catch (e) {} }
return { depart, bande, pattes, PATTE, coupe, grand, marche, portrait };
})();
