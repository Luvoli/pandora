/* ===== Listes partagées (Paris, Monde) : données, enregistrement à deux, ajout et modification =====
   Chaque page donne ses réglages dans window.CFG ; les suppléments (carte, week-end, voyages, budget) sont dans extras.js. */
(function(){
"use strict";
const C = window.CFG;
const $ = s => document.querySelector(s);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const btn = (cls, txt, title) => { const b = el("button", cls, txt); b.type = "button"; if (title) { b.title = title; b.setAttribute("aria-label", title); } return b; };
const SS = {
  get(k){ try { return JSON.parse(sessionStorage.getItem(k)); } catch(e) { return null; } },
  set(k,v){ try { sessionStorage.setItem(k, JSON.stringify(v)); } catch(e) {} },
};

/* ---------- État ---------- */
const blank = () => ({ v:1, done:{}, removed:{}, removedGroups:{}, custom:[], customGroups:[], edits:{}, gedits:{}, order:[], status:{}, deleted:{}, iorder:{}, geo:{}, trips:[], chk:{}, jours:{}, jtit:{} });
function normalize(s){ const b = blank(); s = s && typeof s === "object" ? s : {}; for (const k in b) if (s[k] == null || typeof s[k] !== typeof b[k] || Array.isArray(b[k]) !== Array.isArray(s[k])) s[k] = b[k]; return s; }
let state = normalize();

/* ---------- Lecture du modèle ---------- */
function groups(){
  const base = C.groups.map(g => ({ id:g.id, t:g.t, flag:g.flag || "", builtin:true, seed:g }));
  state.customGroups.forEach(g => base.push({ id:g.id, t:g.t, flag:g.flag || "", builtin:false, seed:{items:[]} }));
  base.forEach(g => { const e = state.gedits[g.id]; if (e) { if (e.t) g.t = e.t; if (e.flag != null) g.flag = e.flag; } g.status = state.status[g.id] || (g.seed.status || "prio"); });
  const pos = id => { const i = state.order.indexOf(id); return i < 0 ? 1e6 + base.findIndex(g => g.id === id) : i; };
  return base.sort((a,b) => pos(a.id) - pos(b.id));
}
function allItems(){
  const out = [];
  C.groups.forEach(g => g.items.forEach(it => {
    const e = state.edits[it.n] || {};
    out.push({ geo: state.geo[it.n] || it.geo || null, id:it.n, g: e.g || g.id, n: e.n || it.n, note: e.note != null ? e.note : (it.note || ""), tags: e.tags || it.tags || [], place: e.place != null ? e.place : (it.place || ""), price: e.price != null ? e.price : (it.price || ""), d: e.d != null ? e.d : (it.d || ""), f: e.f != null ? e.f : (it.f || ""), dm: e.dm, u: e.u != null ? e.u : it.u, ko: it.ko, builtin:true });
  }));
  state.custom.forEach(it => out.push({ geo: state.geo[it.id] || null, id:it.id, g:it.g, n:it.n, note:it.note || "", tags:it.tags || [], place:it.place || "", price:it.price || "", d:it.d || "", f:it.f || "", dm:it.dm, u:it.u || undefined, k:it.k || "", builtin:false }));
  return out.filter(it => !state.deleted[it.id]);
}

/* ---------- Sauvegarde partagée (Supabase) ---------- */
const sb = window.sb, LIST_ID = C.listId;
let mode = "pending", timer = null, lastSaved = "", SUM = { done: 0, total: 0 }, rowSum = "", me = "";
function setBadge(){
  const b = $("#savestate"); if (!b) return;
  const txt = { cache:"Mise à jour…", offline:"Hors ligne" + (LOC.day(LIST_ID) ? " · copie du " + LOC.day(LIST_ID) : ""), pending:"Synchronisation…", shared:"À jour", saving:"Enregistrement…", error:"Pas enregistré : vérifie ta connexion" }[mode];
  b.textContent = txt; b.className = "etat" + (mode === "error" || mode === "offline" ? " err" : mode === "shared" ? "" : " att"); b.dataset.mode = mode;
}
function toast(msg, undo, extra){ if (Date.now() < quiet) return;
  let t = $("#toast"); if (!t) { t = el("div", "toast"); t.id = "toast"; t.setAttribute("role","status"); document.body.appendChild(t); }
  t.textContent = msg; t.classList.toggle("act", !!(undo || extra));
  if (extra) { const x = el("button", "xtra", extra.label); x.type = "button"; x.addEventListener("click", () => { t.classList.remove("on", "act"); extra.fn(); }); t.appendChild(x); }
  if (undo) { const u = el("button", null, "Annuler"); u.type = "button"; u.addEventListener("click", () => { t.classList.remove("on", "act"); undo(); }); t.appendChild(u); }
  t.classList.add("on"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("on", "act"), extra ? 8000 : undo ? 5000 : 3200);
}
/* tant que la vraie liste n'est pas chargée, rien n'est modifiable : une vieille copie ne doit jamais écraser la base */
let loaded = false, quiet = 0;
function blocked(){
  if (loaded) return false;
  if (lastSaved) { state = normalize(JSON.parse(lastSaved)); render(); }
  quiet = 0; toast(mode === "offline" || mode === "error" ? "Hors ligne : modification impossible pour l'instant" : "Un instant, la page se met à jour"); quiet = Date.now() + 400;
  return true;
}
const keepCopy = () => { if (loaded) LOC.set(LIST_ID, { seed: C.groups, state, sum: SUM }); };
/* Deux personnes en même temps : on ne remplace jamais toute la liste. Chaque enregistrement part de la version de la base et n'y met
   que ce qui a changé ici depuis la dernière version connue (base = avant, moi = ici, eux = dans la base). */
const isObj = x => !!x && typeof x === "object" && !Array.isArray(x);
/* la base range les clés dans un autre ordre : on compare toujours dans l'ordre alphabétique */
const canon = x => JSON.stringify(x, (k, v) => isObj(v) ? Object.fromEntries(Object.keys(v).sort().map(c => [c, v[c]])) : v);
const same = (a, b) => a === b || canon(a) === canon(b);
const byId = L => L.every(isObj), idOf = x => x.id != null ? "#" + x.id : JSON.stringify(x);
function fusion(base, moi, eux){
  if (same(moi, base) || same(moi, eux)) return eux; if (same(eux, base)) return moi;
  if (isObj(moi) && isObj(eux)){ const b = isObj(base) ? base : {}, o = {}; new Set([...Object.keys(eux), ...Object.keys(moi)]).forEach(k => { const v = fusion(b[k], moi[k], eux[k]); if (v !== undefined) o[k] = v; }); return o; }
  if (Array.isArray(moi) && Array.isArray(eux) && byId(moi) && byId(eux)){ const m = L => new Map((Array.isArray(L) ? L : []).map(x => [idOf(x), x])), B = m(base), M = m(moi), E = m(eux), out = [];
    new Set([...E.keys(), ...M.keys()]).forEach(k => { const v = fusion(B.get(k), M.get(k), E.get(k)); if (v !== undefined) out.push(v); }); return out; }
  return moi === undefined ? eux === undefined || base !== undefined ? undefined : eux : moi;
}
const copie = x => JSON.parse(JSON.stringify(x));
/* une version plus récente de la base arrive : on la prend, en gardant ce qui n'est pas encore parti d'ici */
function recevoir(row, sur){
  if (!sur && ver && row.updated_at && row.updated_at < ver) return; // message arrivé en retard
  const eux = normalize(copie(row.state)), s = canon(eux); if (row.updated_at) ver = row.updated_at;
  if (s === lastSaved) return; const avant = canon(state);
  state = lastSaved ? normalize(copie(fusion(JSON.parse(lastSaved), state, eux))) : eux; lastSaved = s;
  if (canon(state) !== avant) render(); keepCopy();
}
let gen = 0; // compte nos enregistrements : une lecture commencée avant l'un d'eux est refaite
const relire = async () => { for (;;) { const g = gen, { data, error } = await sb.from("lists").select("state,updated_at").eq("id", LIST_ID).maybeSingle(); if (error) throw error; if (g !== gen) continue; if (data && data.state) recevoir(data, true); return data; } };
let ver = "", busy = false, again = false;
async function publishNow(){
  timer = null; if (!loaded) return; if (busy) return; // repart tout seul à la fin
  busy = true; mode = "saving"; setBadge(); let ok = false;
  try {
    for (let n = 0; n < 6 && !ok; n++) {
      if (!ver) { const r = await relire(); if (!r) { const x = await sb.from("lists").upsert({ id: LIST_ID, state, summary: SUM, updated_by: me }); if (x.error) throw x.error; lastSaved = canon(state); ok = true; break; } }
      const snap = canon(state), sum = canon(SUM);
      /* accepté seulement si personne n'a enregistré entre-temps */
      const { data, error } = await sb.from("lists").update({ state: JSON.parse(snap), summary: JSON.parse(sum), updated_by: me }).eq("id", LIST_ID).eq("updated_at", ver).select("updated_at");
      if (error) throw error;
      if (data && data.length) { ver = data[0].updated_at || ""; lastSaved = snap; rowSum = sum; ok = true; gen++; } else { ver = ""; }
    }
    if (!ok) throw new Error("conflit");
  } catch(e) { busy = false; mode = "error"; setBadge(); toast("L'enregistrement a échoué, réessaie dans un instant."); clearTimeout(timer); timer = setTimeout(publishNow, 5000); return; }
  busy = false; if (again) { again = false; try { await relire(); } catch(e) {} }
  keepCopy();
  if (canon(state) !== lastSaved) { if (!timer) timer = setTimeout(publishNow, 60); }
  else if (!timer) { mode = "shared"; setBadge(); }
}
function commit(){
  if (blocked()) return;
  render();
  clearTimeout(timer); timer = setTimeout(publishNow, 250);
  if (mode !== "pending") { mode = "saving"; setBadge(); }
}
async function connectDB(){
  let session;
  try { session = await window.needAuth(); } catch(e) { if (e.message === "offline") { mode = "offline"; setBadge(); LOC.retry(); } return; }
  me = (session.user && session.user.email) || "";
  const names = window.loadNames && window.loadNames(sb); // en même temps que la liste
  const { data, error } = await sb.from("lists").select("state,summary,seed,updated_at").eq("id", LIST_ID).maybeSingle();
  if (data && Array.isArray(data.seed)) C.groups = data.seed;
  await names;
  if (error) { mode = "offline"; setBadge(); LOC.retry(); if (!lastSaved) toast("Impossible de charger la liste."); return; }
  sb.from("lists").select("state").eq("id", "lieux").maybeSingle().then(r => { if (r.data && UI.lieux(r.data.state)) render(); }).catch(() => {}); // photos et sites officiels
  if (data && data.state) { state = normalize(data.state); lastSaved = canon(state); ver = data.updated_at || ""; rowSum = canon(data.summary || {}); }
  mode = "shared"; loaded = true; render(); setBadge(); keepCopy();
  if (!data || rowSum !== canon(SUM)) publishNow(); // crée la ligne ou met à jour la progression affichée sur l'accueil
  const direct = UI.canal("list-" + LIST_ID).on("postgres_changes", { event: "*", schema: "public", table: "lists", filter: "id=eq." + LIST_ID }, p => {
    if (!p.new || !p.new.state || busy) { if (busy) again = true; return; } // pendant un enregistrement, la relecture qui suit suffit
    recevoir(p.new);
  }); UI.ecouter(direct);
  const flush = () => { if (timer) { clearTimeout(timer); publishNow(); } };
  addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", async () => {
    if (document.visibilityState === "hidden") { flush(); return; }
    if (busy) return; try { await relire(); } catch(e) {}
  });
}
/* Sauvegarde et retour en arrière (fichier) */
function exportState(){
  const data = JSON.stringify({ app: LIST_ID, v: 1, date: new Date().toISOString(), state }, null, 1);
  const d = new Date(), day = d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0") + "-" + String(d.getDate()).padStart(2,"0");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data], { type: "application/json" })); a.download = LIST_ID + "-" + day + ".json";
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); toast("Sauvegarde téléchargée.");
}
function parseImport(txt){
  let j; try { j = JSON.parse(txt); } catch(e) { return { err:"Ce fichier n'est pas une sauvegarde de Pandora." }; }
  if (j && j.app && j.app !== LIST_ID && /^(paris|monde)$/.test(j.app)) return { err:"Cette sauvegarde est celle de « " + (j.app === "paris" ? "Paris à deux" : "Le monde à deux") + " », pas de cette page." };
  const s = j && j.state ? j.state : j;
  if (!s || typeof s !== "object" || !("done" in s || "custom" in s || "v" in s)) return { err:"Ce n'est pas une sauvegarde de cette page." };
  return { state: normalize(s) };
}
function openImport(){
  const refs = {};
  openSheet("Importer une sauvegarde", f => {
    f.appendChild(el("p", "fl", "Choisis un fichier fait avec « Sauvegarder la liste ». Il remplace le contenu actuel de cette page."));
    refs.f = el("input"); refs.f.type = "file"; refs.f.accept = "application/json,.json"; field(f, "Fichier de sauvegarde", refs.f);
    refs.f.addEventListener("change", async () => { const x = refs.f.files[0]; refs.v = x ? await x.text() : ""; });
  }, () => {
    if (!refs.v) return "Choisis un fichier.";
    const r = parseImport(refs.v); if (r.err) return r.err;
    state = r.state; commit();
    toast("Importé : " + Object.keys(state.done).length + " élément(s) coché(s).");
  });
  modal.querySelector('button[type="submit"]').textContent = "Importer";
}

/* ---------- Filtres (préférence de chaque personne) ---------- */
let ui = { f:"all", g:"all" }; /* rien n'est mémorisé : on rouvre toujours sur la vue de base */
if (!C.filters.some(f => f.id === ui.f)) ui.f = "all";
let view = "todo"; /* "todo" | "done" — remis à « À faire » à chaque ouverture */

/* ---------- Rendu ---------- */
let justId = null;
let Q = "", GHIT = new Set(); /* recherche : cherche partout (à faire + fait, tous les filtres) */
const qn = x => (x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const searchHit = it => { const h = " " + qn([it.n, it.note, it.place].join(" ")) + " "; return qn(Q).split(" ").every(w => h.includes(w)); };
function itemShown(it){
  const isDone = !!state.done[it.id];
  if (Q) return GHIT.has(it.g) || searchHit(it);
  if (isDone !== (view === "done")) return false;
  const f = C.filters.find(x => x.id === ui.f) || C.filters[0];
  return f.test(it, isDone);
}
function render(){
  const G = groups(), items = allItems();
  if (C.groupFilter && ui.g !== "all" && ui.g !== "prio") ui.g = gsel().filter(k => G.some(g => g.id === k && !state.removedGroups[g.id])).join(",") || "all";
  renderFilters(G);
  const root = $("#list");
  let total = 0, ok = 0, zone = null, gi = 0; GHIT = new Set();
  const live = G.filter(g => !state.removedGroups[g.id]);
  const ordered = C.status ? live.filter(g => g.status === "prio").concat(live.filter(g => g.status !== "prio")) : live;
  const frag = document.createDocumentFragment(), y0 = scrollY; ordered.forEach(g => {
    const its = sortItems(g.id, items.filter(it => it.g === g.id && !state.removed[it.id]));
    const d = its.filter(it => state.done[it.id]).length;
    total += its.length; ok += d;
    if (Q) { if (qn(g.t).includes(qn(Q))) GHIT.add(g.id); if (!GHIT.has(g.id) && !its.some(searchHit)) return; }
    else {
    if (C.groupFilter && ui.g !== "all" && (ui.g === "prio" ? g.status !== "prio" : !gsel().includes(g.id))) return;
    if (view === "done" && !its.some(it => state.done[it.id] && itemShown(it))) return;
    }
    if (C.status && zone !== g.status) {
      zone = g.status;
      const z = el("div", "zone " + zone);
      z.appendChild(el("span", "zt", zone === "prio" ? C.zoneLabels.prio : C.zoneLabels.maybe));
      z.appendChild(el("span", "zs", zone === "prio" ? C.zoneLabels.prioSub : C.zoneLabels.maybeSub));
      frag.appendChild(z);
    }
    const peers = ordered.filter(x => !C.status || x.status === g.status);
    const pi = peers.indexOf(g);
    frag.appendChild(renderGroup(g, its, d, gi++, pi, peers));
  });
  if (!frag.children.length) frag.appendChild(el("p", "empty big", Q ? "Rien trouvé pour « " + Q + " »." : view === "done" ? "Rien de coché ici pour l'instant." : "Rien à afficher avec ce filtre."));
  root.replaceChildren(frag); if (Math.abs(scrollY - y0) > 2) scrollTo(0, y0);
  SUM = { done: ok, total }; if (window.__x && __x.sumExtra) Object.assign(SUM, __x.sumExtra()); if (window.__x && __x.afterRender) __x.afterRender();
  $("#count").innerHTML = "<b>" + ok + "</b> sur " + total + " déjà faits";
  $("#fill").style.width = (total ? ok / total * 100 : 0) + "%";
  renderRemoved(G, items);
  if (justId) { const n = document.querySelector('[data-id="' + CSS.escape(justId) + '"] input'); if (n) n.classList.add("just"); justId = null; }
  if (C.afterRender) C.afterRender();
}
/* ---------- Villes : les boutons viennent des fiches, donc chaque pays a les siens, même un pays ajouté demain ---------- */
const VSEL = {}, villesDe = it => String(it.place || "").split(/\s*[,;+\/]\s*/).map(x => x.trim()).filter(Boolean);
function villes(its){ const M = new Map(); its.forEach(it => villesDe(it).forEach(v => { const k = qn(v), x = M.get(k); if (x) x.c++; else M.set(k, { k, t:v, c:1 }); })); return [...M.values()].sort((a, b) => (a.k === "plusieurs villes") - (b.k === "plusieurs villes") || b.c - a.c || a.t.localeCompare(b.t, "fr")); }
const ecrire = (v, L) => { const x = L.find(y => y.k === qn(v)); return x ? x.t : v; }; // « seoul » tapé vite redevient « Séoul »
/* ---------- Jour par jour : le plan de départ est dans la base (seed.plan), vos changements dans state.jours et state.jtit ---------- */
const PLIE = new Set(); // pays affichés sans les jours
const plan = g => (g.seed && g.seed.plan) || [];
const jourDe = (g, it) => { const n = state.jours[it.id]; if (n != null) return n; return plan(g).findIndex(d => d.L.includes(it.id)) + 1; };
const nbJours = (g, its) => Math.max(plan(g).length, ...its.map(it => jourDe(g, it)), 0);
const titreJour = (g, n) => { const t = (state.jtit[g.id] || {})[n]; return t != null ? t : (plan(g)[n - 1] || {}).t || ""; };
const nomJour = (g, n) => (plan(g)[n - 1] || {}).j || "Jour " + n;
// lieu fermé en ce moment ou dans moins de deux semaines : ko = [premier jour, dernier jour, 1 si la réouverture est estimée]
const ferme = it => { const k = it.ko; if (!Array.isArray(k) || !k[1]) return ""; const z = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv-SE"); }, t = z(0); if (k[1] < t || k[0] > z(14)) return "";
  const j = (iso, o) => new Date(iso + "T12:00").toLocaleDateString("fr-FR", o), J = { day:"numeric", month:"long" }; if (k[2]) { const d = new Date(k[1] + "T12:00"); d.setDate(d.getDate() + 1); return (k[0] > t ? "Fermé à partir du " + j(k[0], J) : "Fermé") + ", rouvre vers " + d.toLocaleDateString("fr-FR", { month:"long" }); }
  return k[0] > t ? "Fermé du " + j(k[0], J) + " au " + j(k[1], J) : "Fermé jusqu’au " + j(k[1], J); };
const dateJour = (g, n) => { const t = todayTrip(g); if (!t || (plan(g)[0] || {}).j) return ""; const d = new Date(t.from + "T12:00:00"); d.setDate(d.getDate() + n - 1); return d <= new Date(t.to + "T23:00:00") ? d.toLocaleDateString("fr-FR", { weekday:"long", day:"numeric", month:"long" }) : ""; };
const todayTrip = g => { const t = new Date(), i = t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0"); return state.trips.filter(x => x.g === g.id && x.to >= i).sort((a, b) => a.from.localeCompare(b.from))[0]; };
const enTete = (g, n) => nomJour(g, n) + (titreJour(g, n) ? " · " + titreJour(g, n) : "");
function mettreJour(g, it, n){ const a = state.jours[it.id]; state.jours[it.id] = n; commit(); flash(it.id); toast(n ? "« " + court(it.n) + " » : " + nomJour(g, n).toLowerCase() : "« " + court(it.n) + " » n'est plus dans le planning", () => { if (a == null) delete state.jours[it.id]; else state.jours[it.id] = a; commit(); }); }
function choisirJour(b, g, its, it){ const n = nbJours(g, its), cur = jourDe(g, it), L = []; for (let i = 1; i <= n; i++) if (i !== cur) L.push([enTete(g, i), () => mettreJour(g, it, i)]); L.push(["+ Nouveau jour (jour " + (n + 1) + ")", () => mettreJour(g, it, n + 1)]); if (cur) L.push(["Enlever du planning", () => mettreJour(g, it, 0), "non"]); menu(b, L); }
/* deux jours échangés : leurs idées et leurs titres changent de place, les noms (« Jour 3 », « Samedi ») restent */
function echanger(g, its, a, b){ const ta = titreJour(g, a), tb = titreJour(g, b); its.forEach(it => { const n = jourDe(g, it); if (n === a) state.jours[it.id] = b; else if (n === b) state.jours[it.id] = a; }); state.jtit[g.id] = Object.assign({}, state.jtit[g.id], { [a]:tb, [b]:ta }); commit();
  requestAnimationFrame(() => { const x = document.querySelector('section[data-g="' + CSS.escape(g.id) + '"] [data-j="' + b + '"]'); if (x) { x.classList.add("moved"); x.scrollIntoView({ block:"nearest", behavior:"smooth" }); } }); }
function renommerJour(g, n){ const r = {}; openSheet(nomJour(g, n), f => { r.t = inp("text", titreJour(g, n), "Ex. Shibuya et Harajuku"); r.t.maxLength = 60; field(f, "Titre de la journée", r.t); }, () => { state.jtit[g.id] = Object.assign({}, state.jtit[g.id], { [n]:r.t.value.trim() }); commit(); }); }
function barreVilles(g, its, avecJours){
  const V = villes(its.filter(it => !!state.done[it.id] === (view === "done"))), S = VSEL[g.id] || (VSEL[g.id] = new Set()); [...S].forEach(k => { if (!V.some(v => v.k === k)) S.delete(k); });
  if (V.length < 2 && !avecJours) return null;
  const n = el("div", "villes"); n.setAttribute("role", "group"); n.setAttribute("aria-label", "Villes : " + g.t);
  const mk = (k, t, c, on, fn, cls) => { const b = btn("chv" + (cls ? " " + cls : ""), t); b.dataset.v = k; b.setAttribute("aria-pressed", on ? "true" : "false"); if (c != null) b.appendChild(el("span", "vc", String(c))); b.addEventListener("click", () => { const x = n.scrollLeft; fn(); render(); const m = document.querySelector('section[data-g="' + CSS.escape(g.id) + '"] .villes'); if (m) { m.scrollLeft = x; const y = m.querySelector('[data-v="' + CSS.escape(k) + '"]'); if (y) y.focus({ preventScroll:true }); } }); n.appendChild(b); };
  if (avecJours) mk("@jours", "Jour par jour", null, !PLIE.has(g.id), () => { if (PLIE.has(g.id)) PLIE.delete(g.id); else PLIE.add(g.id); }, "jpj");
  if (V.length > 1) { mk("@tout", "Toutes les villes", null, !S.size, () => S.clear()); V.forEach(v => mk(v.k, v.t, v.c, S.has(v.k), () => { if (S.has(v.k)) S.delete(v.k); else S.add(v.k); })); }
  return n;
}
/* volets repliables : en mémoire seulement, tout se rouvre au rechargement */
const FOLDED = new Set();
function renderGroup(g, its, d, gi, pi, peers){
  const folded = !Q && FOLDED.has(g.id);
  const s = el("section", "group st-" + g.status + (folded ? " folded" : "")); s.dataset.g = g.id;
  const head = el("div", "sechead");
  const fold = btn("fold", "▾", (folded ? "Déplier " : "Replier ") + g.t); fold.setAttribute("aria-expanded", folded ? "false" : "true");
  const toggle = () => { if (FOLDED.has(g.id)) FOLDED.delete(g.id); else FOLDED.add(g.id); render(); const b = document.querySelector('section.group[data-g="' + CSS.escape(g.id) + '"] .fold'); if (b) b.focus(); };
  fold.addEventListener("click", toggle);
  head.appendChild(fold);
  const h = el("h2"); h.addEventListener("click", toggle); h.title = folded ? "Déplier" : "Replier";
  if (C.flags && g.flag) h.appendChild(flagNode(g.flag, "flag"));
  h.appendChild(el("span", "gt", g.t));
  head.appendChild(h);
  const right = el("div", "right");
  right.appendChild(el("small", "gcount", view === "done" ? d + (d > 1 ? " faits" : " fait") : its.length - d + " à faire" + (d ? ", " + d + (d > 1 ? " faits" : " fait") : "")));
  const opt = btn("plus3", "⋯", "Options : " + g.t);
  opt.addEventListener("click", () => menu(opt, [
    ["Ajouter " + C.itemWordArt, () => { if (!blocked()) openItemModal(null, g.id); }],
    ["Modifier " + C.groupWordArt, () => { if (!blocked()) openGroupModal(g); }],
    C.status && [g.status === "prio" ? "Passer en « un jour, peut-être »" : "Passer en priorité", () => { state.status[g.id] = g.status === "prio" ? "maybe" : "prio"; commit(); }],
    pi > 0 && ["Monter", () => move(g.id, peers, -1)], pi < peers.length - 1 && ["Descendre", () => move(g.id, peers, 1)],
    [C.removeGroupLabel, () => { state.removedGroups[g.id] = 1; commit(); toast("« " + g.t + " » retiré", () => { delete state.removedGroups[g.id]; commit(); }); }, "non"]]));
  right.appendChild(opt);
  head.appendChild(right);
  s.appendChild(head);
  if (window.__x && __x.groupExtra) __x.groupExtra(g, s);
  if (C.groupBar) { const gb = el("div", "gbar"); const gi2 = el("i"); gi2.style.width = (its.length ? d / its.length * 100 : 0) + "%"; gb.appendChild(gi2); s.appendChild(gb); }
  const list = view === "done" ? its.map((it, ii) => [it, ii]).sort((a, b) => (state.done[b[0].id] || 0) - (state.done[a[0].id] || 0)) : its.map((it, ii) => [it, ii]);
  const J = C.jours && view === "todo" && !Q && nbJours(g, its.filter(it => !state.done[it.id])) > 0, parJour = J && !PLIE.has(g.id), bv = C.villes && !Q && its.length ? barreVilles(g, its, J) : null, VS = bv ? VSEL[g.id] : null; if (bv) s.appendChild(bv);
  const visible = it => itemShown(it) && (!VS || !VS.size || villesDe(it).some(v => VS.has(qn(v))));
  const tous = list.filter(([it]) => visible(it)).map(([it]) => it), illu = tous.some(it => UI.lieu(LIST_ID, it.id).i);
  const N = parJour ? nbJours(g, its) : 0, uls = new Map(), ulDe = it => { const k = parJour ? jourDe(g, it) : -1; if (!uls.has(k)) uls.set(k, el("ul", "items")); return uls.get(k); };
  list.forEach(([it, ii]) => {
    if (!visible(it)) return;
    const isDone = !!state.done[it.id], shown = parJour ? tous.filter(x => jourDe(g, x) === jourDe(g, it)) : tous;
    const id = "c" + gi + "-" + ii;
    const li = el("li", "item" + (isDone ? " done" : "")), X = UI.lieu(LIST_ID, it.id), im = UI.vue(X.i, innerWidth * devicePixelRatio > 1400 || innerWidth > 699 ? 500 : 330); li.dataset.id = it.id;
    const cb = el("input"); cb.type = "checkbox"; cb.id = id; cb.checked = isDone;
    cb.addEventListener("change", () => {
      const nowDone = cb.checked, prev = state.done[it.id];
      if (!Q) li.classList.add("leaving");
      setTimeout(() => {
        if (nowDone) state.done[it.id] = Date.now(); else delete state.done[it.id];
        commit();
        const nm = court(it.n); if (nowDone && window.UI) UI.fait("a coché « " + nm + " »");
        toast(nowDone ? "« " + nm + " » fait" : "« " + nm + " » remis à faire", () => { if (nowDone) delete state.done[it.id]; else state.done[it.id] = prev || 1; commit(); });
      }, Q ? 0 : 300);
    });
    const lab = el("label", "name", it.n); lab.htmlFor = id;
    const acts = el("div", "acts");
    const o3 = btn("plus3", "⋯", "Options : " + it.n), k = shown.indexOf(it), rang = view === "todo" && !Q && shown.length > 1;
    o3.addEventListener("click", () => menu(o3, [
      ["Modifier", () => { if (!blocked()) openItemModal(it); }],
      !site(it) && ["Chercher le site officiel", () => window.open("https://www.google.com/search?q=" + encodeURIComponent(it.n + " " + (LIST_ID === "paris" ? "Paris" : g.t) + " site officiel"), "_blank", "noopener")],
      X.i && ["Crédit de la photo", () => window.open(UI.credit(X.i), "_blank", "noopener")],
      C.jours && !isDone && [jourDe(g, it) ? "Changer de jour" : "Mettre dans un jour", () => { if (!blocked()) choisirJour(o3, g, its, it); }],
      rang && k > 0 && ["Mettre en premier", () => premier(g.id, its, it.id)],
      rang && k > 0 && ["Monter", () => moveItem(g.id, its, it.id, shown[k - 1].id)], rang && k < shown.length - 1 && ["Descendre", () => moveItem(g.id, its, it.id, shown[k + 1].id)],
      ["Retirer de la liste", () => { state.removed[it.id] = 1; commit(); toast("« " + court(it.n) + " » retiré", () => { delete state.removed[it.id]; commit(); }); }, "non"]]));
    acts.append(o3);
    if (im || illu) { const v = el("div", "phx"); li.classList.add("avec"); if (im) { const i = el("img"); i.alt = ""; i.loading = "lazy"; i.decoding = "async"; i.referrerPolicy = "no-referrer"; i.title = "Photo : " + (X.by || "Wikimedia Commons"); i.onerror = () => { v.classList.add("sans"); v.innerHTML = UI.ico(LIST_ID); }; i.src = im; v.append(i); } else { v.classList.add("sans"); v.innerHTML = UI.ico(LIST_ID); } li.append(v); }
    li.append(cb, lab, acts);
    if (it.note) li.appendChild(el("div", "note", it.note));
    const tg = el("div", "tags");
    if (C.places && it.place) tg.appendChild(el("span", "tag place", it.place));
    it.tags.forEach(t => { const def = C.tagDefs[t]; if (def) tg.appendChild(el("span", "tag " + (def.cls || t), def.label)); });
    if (C.prices && it.price) tg.appendChild(el("span", "tag price", it.price));
    const fe = !isDone && ferme(it); if (fe) tg.appendChild(el("span", "tag ferme", fe));
    if (C.dates && !isDone && window.__x && __x.when) { const w = __x.when(it); if (w) tg.appendChild(el("span", "tag when", w)); }
    if (isDone && state.done[it.id] > 1) tg.appendChild(el("span", "tag when", "fait le " + new Date(state.done[it.id]).toLocaleDateString("fr-FR", { day:"numeric", month:"short", year:"numeric" })));
    const u = !isDone && site(it); if (u) { const a = el("a", "site" + (it.tags.includes("resa") || X.b ? " resa" : ""), it.tags.includes("resa") || X.b ? "Réserver" : it.u ? "Voir le site" : "Site officiel"); a.href = u; a.target = "_blank"; a.rel = "noopener noreferrer"; a.setAttribute("aria-label", a.textContent + " : " + it.n); tg.appendChild(a); }
    if (tg.children.length) li.appendChild(tg);
    if (window.__x && __x.itemExtra) __x.itemExtra(it, li, isDone);
    ulDe(it).appendChild(li);
  });
  if (parJour) for (let n = 1; n <= N + 1; n++) { const k = n > N ? 0 : n, ul = uls.get(k); if (!ul) continue; // un jour vide, ou caché par le filtre, ne prend pas de place
    const w = el("div", "jourb" + (k ? "" : " libre")), h = el("div", "jourh"); w.dataset.j = k; h.appendChild(el("h3", null, k ? nomJour(g, k) : "Pas encore casé"));
    const t = k ? titreJour(g, k) : "à ajouter à un jour si vous avez le temps", dt = k && dateJour(g, k); if (t) h.appendChild(el("span", "jt", t)); if (dt) h.appendChild(el("span", "jd", dt));
    if (k) { const o = btn("plus3", "⋯", "Options : " + enTete(g, k)); o.addEventListener("click", () => menu(o, [["Renommer la journée", () => { if (!blocked()) renommerJour(g, k); }], k > 1 && ["Échanger avec " + nomJour(g, k - 1).toLowerCase(), () => { if (!blocked()) echanger(g, its, k, k - 1); }], k < N && ["Échanger avec " + nomJour(g, k + 1).toLowerCase(), () => { if (!blocked()) echanger(g, its, k, k + 1); }]])); h.appendChild(o); }
    w.append(h, ul); s.appendChild(w); }
  if (uls.size) { if (!parJour) s.appendChild(uls.get(-1)); }
  else if (view === "todo" && its.length && d === its.length) s.appendChild(el("p", "empty alldone", "Tout est fait ici."));
  else s.appendChild(el("p", "empty", its.length ? "Rien ici avec ce filtre." : C.emptyGroup));
  if (view === "todo" && !Q) {
    const add = btn("addhere", "Ajouter " + C.itemWordArt, "Ajouter dans " + g.t);
    add.addEventListener("click", () => openItemModal(null, g.id, "", VS && VS.size === 1 ? (villes(its).find(v => VS.has(v.k)) || {}).t : ""));
    s.appendChild(add);
  }
  return s;
}
/* site officiel : le lien de la fiche d'abord, sinon celui de la ligne « lieux » */
const site = it => { const u = it.u != null ? it.u : UI.lieu(LIST_ID, it.id).u; return /^https:\/\//.test(u || "") ? u : ""; };
const court = s => s.length > 34 ? s.slice(0, 32).trim() + "…" : s;
function premier(gid, its, id){ state.iorder[gid] = [id, ...its.map(x => x.id).filter(x => x !== id)]; commit(); flash(id); }
/* petit menu « ⋯ », le même pour une idée et pour une catégorie */
function menu(b, L){
  fermerMenu(); const m = el("div", "menu3"); m.setAttribute("role", "menu"); L.filter(Boolean).forEach(([t, f, c]) => { const x = btn(c || "", t); x.setAttribute("role", "menuitem"); x.addEventListener("click", () => { fermerMenu(); f(); }); m.appendChild(x); });
  document.body.appendChild(m); const r = b.getBoundingClientRect(), h = m.offsetHeight, bas = innerHeight - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--bas")) || 0);
  m.style.top = (r.bottom + 6 + h > bas ? Math.max(8, r.top - h - 6) : r.bottom + 6) + "px"; m.style.left = Math.max(10, Math.min(innerWidth - m.offsetWidth - 10, r.right - m.offsetWidth)) + "px";
  b.setAttribute("aria-expanded", "true"); m._b = b; m.querySelector("button").focus({ preventScroll:true });
}
function fermerMenu(rend){ const m = document.querySelector(".menu3"); if (!m) return; m._b.removeAttribute("aria-expanded"); if (rend) m._b.focus({ preventScroll:true }); m.remove(); }
document.addEventListener("pointerdown", e => { const m = document.querySelector(".menu3"); if (m && !m.contains(e.target) && !m._b.contains(e.target)) fermerMenu(); });
document.addEventListener("click", e => { const m = document.querySelector(".menu3"); if (m && m._b.contains(e.target) && m._o) fermerMenu(); else if (m) m._o = 1; });
addEventListener("scroll", () => fermerMenu(), { passive:true });
document.addEventListener("keydown", e => { const m = document.querySelector(".menu3"); if (!m) return; if (e.key === "Escape") { e.preventDefault(); fermerMenu(true); return; }
  if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); const B = [...m.querySelectorAll("button")], i = B.indexOf(document.activeElement); B[(i + (e.key === "ArrowDown" ? 1 : B.length - 1)) % B.length].focus(); } });
function sortItems(gid, its){
  let o = state.iorder[gid]; if (!o || !o.length) { const g = C.jours && C.groups.find(x => x.id === gid); if (!g || !g.plan) return its; o = g.plan.flatMap(d => d.L); } // rien déplacé à la main : l'ordre du plan
  const pos = new Map(o.map((id, i) => [id, i])), base = new Map(its.map((it, i) => [it.id, i]));
  return its.slice().sort((a, b) => (pos.has(a.id) ? pos.get(a.id) : 1e6 + base.get(a.id)) - (pos.has(b.id) ? pos.get(b.id) : 1e6 + base.get(b.id)));
}
function moveItem(gid, its, id, otherId){
  const ids = its.map(it => it.id), a = ids.indexOf(id), b = ids.indexOf(otherId);
  if (a < 0 || b < 0) return;
  ids[a] = otherId; ids[b] = id; state.iorder[gid] = ids; commit();
  requestAnimationFrame(() => { const n = document.querySelector('li.item[data-id="' + CSS.escape(id) + '"]'); if (n) { n.classList.add("moved"); n.scrollIntoView({ block:"nearest", behavior:"smooth" }); const f = n.querySelector(".mv" + (b < a ? ".up" : ".dn")); if (f && !f.disabled) f.focus({ preventScroll:true }); } });
}
function move(id, peers, dir){
  const ids = groups().map(g => g.id);
  const i = peers.findIndex(g => g.id === id), j = i + dir;
  if (j < 0 || j >= peers.length) return;
  const a = ids.indexOf(id), b = ids.indexOf(peers[j].id);
  ids[a] = peers[j].id; ids[b] = id;
  state.order = ids; commit();
  requestAnimationFrame(() => { const n = document.querySelector('section[data-g="' + CSS.escape(id) + '"]'); if (n) { n.classList.add("moved"); n.scrollIntoView({ block:"nearest", behavior:"smooth" }); } });
}
(function(){ /* délégation : la page peut être insérée après le chargement du script */
  let t = null;
  const q = () => document.getElementById("q");
  const go = () => { const i = q(); if (!i) return; Q = i.value.trim(); const c = document.getElementById("qclr"); if (c) c.hidden = !Q; render(); };
  document.addEventListener("input", e => { if (e.target && e.target.id === "q") { clearTimeout(t); t = setTimeout(go, 120); } });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && e.target && e.target.id === "q") { e.target.value = ""; go(); } });
  document.addEventListener("click", e => { if (e.target && e.target.id === "qclr") { const i = q(); i.value = ""; go(); i.focus(); } });
})();
const gsel = () => ui.g === "all" || ui.g === "prio" || !ui.g ? [] : ui.g.split(",");
function renderFilters(G){
  const box = $("#filters"); box.innerHTML = "";
  const seg = el("div", "seg"); seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "À faire ou fait");
  const live = allItems().filter(it => !state.removed[it.id] && !state.removedGroups[it.g] && G.some(g => g.id === it.g)), nDone = live.filter(it => state.done[it.id]).length;
  [["todo", "À faire", live.length - nDone], ["done", "Fait", nDone]].forEach(([v, label, c]) => {
    const b = btn("", label); b.dataset.v = v; b.setAttribute("aria-pressed", view === v ? "true" : "false");
    b.appendChild(el("span", "vc", String(Math.max(0, c))));
    b.addEventListener("click", () => { if (view === v) return; view = v; render(); const L = $("#list").getBoundingClientRect().top + scrollY - 130; if (scrollY > L) scrollTo({ top: Math.max(0, L) }); });
    seg.appendChild(b);
  });
  box.appendChild(seg);
  C.filters.filter(f => f.id !== "all").forEach(f => { // un filtre se retire en le touchant de nouveau
    const b = btn("", f.label); b.dataset.f = f.id; b.setAttribute("aria-pressed", ui.f === f.id ? "true" : "false");
    b.addEventListener("click", () => { ui.f = ui.f === f.id ? "all" : f.id; render(); });
    box.appendChild(b);
  });
  if (C.groupFilter) {
    const gb = $("#gfilters"); gb.innerHTML = "";
    const mk = (val, label, flag, n) => { const b = btn("", ""); if (flag) b.appendChild(flagNode(flag, "emo")); b.appendChild(el("span", "gl", label)); if (n != null) b.appendChild(el("span", "vc", String(n))); b.dataset.g = val; const seul = val === "all" || val === "prio"; b.setAttribute("aria-pressed", (seul ? ui.g === val : gsel().includes(val)) ? "true" : "false");
      b.addEventListener("click", () => { const S = gsel(); ui.g = seul ? (ui.g === val ? "all" : val) : (S.includes(val) ? S.filter(k => k !== val) : [...S, val]).join(",") || "all"; /* plusieurs à la fois */ render(); const L = $("#list").getBoundingClientRect().top + scrollY - 150; if (scrollY > L) scrollTo({ top: Math.max(0, L) }); }); gb.appendChild(b); };
    mk("all", C.allGroups);
    if (C.status) mk("prio", "En priorité");
    const nb = {}; live.forEach(it => { if (!!state.done[it.id] === (view === "done")) nb[it.g] = (nb[it.g] || 0) + 1; }); G.filter(g => !state.removedGroups[g.id]).forEach(g => mk(g.id, g.t, g.flag, nb[g.id] || 0));
    const on = gb.querySelector('[aria-pressed="true"]'); if (on && gb.scrollWidth > gb.clientWidth + 4) gb.scrollLeft = on.offsetLeft - gb.clientWidth / 2 + on.offsetWidth / 2;
  }
}
function renderRemoved(G, items){
  const box = $("#removed"); box.innerHTML = "";
  const gs = G.filter(g => state.removedGroups[g.id]);
  const its = items.filter(it => state.removed[it.id] && !state.removedGroups[it.g]);
  if (!gs.length && !its.length) { box.style.display = "none"; return; }
  box.style.display = "";
  const head = el("div", "sechead"); head.appendChild(el("h2", null, "Retirés (" + (gs.length + its.length) + ")"));
  const all = btn("bt", "Tout remettre"); all.addEventListener("click", () => { state.removed = {}; state.removedGroups = {}; commit(); });
  head.appendChild(all); box.appendChild(head);
  const ul = el("ul");
  const row = (label, fn, delFn, flag) => { const li = el("li"); const sp = el("span"); if (flag) sp.appendChild(flagNode(flag, "emo")); sp.appendChild(document.createTextNode(label)); li.appendChild(sp); const w = el("div", "rbtns");
    const b = btn("bt", "Remettre"); b.addEventListener("click", fn); w.appendChild(b);
    if (delFn) { const d = btn("bt nu", "Supprimer"); d.addEventListener("click", delFn); w.appendChild(d); }
    li.appendChild(w); ul.appendChild(li); };
  gs.forEach(g => row(C.groupWordCap + " : " + g.t, () => { delete state.removedGroups[g.id]; commit(); },
    g.builtin ? null : () => { state.customGroups = state.customGroups.filter(x => x.id !== g.id); state.custom = state.custom.filter(x => x.g !== g.id); delete state.removedGroups[g.id]; commit(); }, g.flag));
  its.forEach(it => row(it.n, () => { delete state.removed[it.id]; commit(); },
    it.builtin ? null : () => { state.custom = state.custom.filter(x => x.id !== it.id); delete state.removed[it.id]; delete state.done[it.id]; commit(); }));
  box.appendChild(ul);
}

/* ---------- Fenêtres d'ajout / d'édition ---------- */
let modal = null, lastFocus = null;
function ensureModal(){
  if (modal) return modal;
  modal = el("div", "modal"); modal.id = "modal"; modal.hidden = true;
  modal.innerHTML = '<div class="backdrop" data-close></div><form class="sheet" role="dialog" aria-modal="true" aria-labelledby="mtitle" novalidate><h3 id="mtitle"></h3><div class="fields"></div><p class="merr" role="alert"></p><div class="mbtns"><button type="button" class="bt nu mdel">Retirer</button><span class="sp"></span><button type="button" class="bt" data-close>Annuler</button><button type="submit" class="bt fort">Enregistrer</button></div></form>';
  document.body.appendChild(modal);
  modal.addEventListener("click", e => { if (e.target.closest("[data-close]")) closeModal(); });
  modal.addEventListener("keydown", e => { if (e.key === "Escape") { e.preventDefault(); closeModal(); } });
  return modal;
}
function openSheet(title, build, onSave, onDelete){
  ensureModal(); lastFocus = document.activeElement;
  modal.querySelector("#mtitle").textContent = title;
  modal.querySelector('button[type="submit"]').textContent = "Enregistrer";
  const f = modal.querySelector(".fields"); f.innerHTML = "";
  modal.querySelector(".merr").textContent = "";
  build(f);
  const del = modal.querySelector(".mdel"); del.style.display = onDelete ? "" : "none";
  del.onclick = onDelete ? () => { onDelete(); closeModal(); } : null;
  const form = modal.querySelector("form");
  form.onsubmit = e => { e.preventDefault(); const err = onSave(); if (err) { modal.querySelector(".merr").textContent = err; return; } closeModal(); };
  modal.hidden = false; document.body.classList.add("modal-open");
  requestAnimationFrame(() => { modal.classList.add("on"); const first = f.querySelector("input,select,textarea"); if (first) first.focus(); });
}
function closeModal(){ if (!modal) return; modal.classList.remove("on"); modal.hidden = true; document.body.classList.remove("modal-open"); if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus(); }
function field(parent, label, input, cls){ const w = el("label", "fld" + (cls ? " " + cls : "")); w.appendChild(el("span", "fl", label)); w.appendChild(input); parent.appendChild(w); return w; }
function inp(type, val, ph){ const i = el(type === "textarea" ? "textarea" : "input"); if (type !== "textarea") i.type = type; i.value = val || ""; if (ph) i.placeholder = ph; return i; }
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

function openItemModal(it, gid, nom, ville){
  const G = groups().filter(g => !state.removedGroups[g.id] || (it && g.id === it.g));
  const cur = it ? { n:it.n, note:it.note, tags:it.tags.slice(), place:it.place, price:it.price, g:it.g } : { n:nom || "", note:"", tags:[], place:ville || "", price:"", g: gid || ((C.groupFilter && gsel()[0]) || (G[0] && G[0].id)) };
  let refs = {};
  openSheet(it ? "Modifier" : C.addTitle, f => {
    refs.n = inp("text", cur.n, C.namePh); refs.n.required = true; refs.n.maxLength = 140; field(f, "Nom", refs.n);
    refs.g = el("select");
    G.forEach(g => { const o = el("option", null, g.t); o.value = g.id; refs.g.appendChild(o); });
    const on = el("option", null, "＋ " + C.newGroupLabel); on.value = "__new"; refs.g.appendChild(on);
    refs.g.value = G.some(g => g.id === cur.g) ? cur.g : (G[0] ? G[0].id : "__new");
    field(f, C.groupWordCap, refs.g);
    const nw = el("div", "newg");
    refs.ng = inp("text", "", C.newGroupPh); refs.ng.maxLength = 60; field(nw, "Nom " + C.groupWordDe, refs.ng);
    if (C.flags) { refs.nf = flagField(nw, "", refs.ng); }
    f.appendChild(nw);
    const syncNew = () => { nw.style.display = refs.g.value === "__new" ? "" : "none"; if (refs.dl) fillPlaces(); };
    refs.g.addEventListener("change", syncNew);
    if (C.places) {
      refs.p = inp("text", cur.place, C.placePh); refs.p.maxLength = 60; refs.dl = el("datalist"); refs.dl.id = "placelist"; refs.p.setAttribute("list", "placelist");
      const w = field(f, C.villes ? "Ville" : "Ville / lieu (facultatif)", refs.p); w.appendChild(refs.dl);
      if (C.villes) { refs.p.removeAttribute("list"); refs.pv = el("div", "tagpick vv"); refs.pv.setAttribute("role", "group"); refs.pv.setAttribute("aria-label", "Villes déjà utilisées"); f.appendChild(refs.pv); refs.p.addEventListener("input", syncV); }
      if (C.jours) { refs.j = el("select"); refs.jw = field(f, "Jour du voyage (facultatif)", refs.j); }
    }
    function syncV(){ refs.pv.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", qn(refs.p.value) === qn(b.dataset.v) ? "true" : "false")); }
    function fillPlaces(){ refs.dl.innerHTML = ""; const its = allItems().filter(x => x.g === refs.g.value); refs.V = villes(its);
      if (!C.villes) refs.V.forEach(v => { const o = el("option"); o.value = v.t; refs.dl.appendChild(o); });
      else { refs.pv.innerHTML = ""; [...refs.V.filter(v => v.k !== "plusieurs villes").slice(0, 14).map(v => v.t), "Plusieurs villes"].forEach(t => { const b = btn("tag", t); b.dataset.v = t; b.addEventListener("click", () => { refs.p.value = qn(refs.p.value) === qn(t) ? "" : t; syncV(); }); refs.pv.appendChild(b); }); syncV(); }
      if (refs.j) { const G1 = G.find(x => x.id === refs.g.value) || { id:"", seed:{} }, live = its.filter(x => !state.removed[x.id]), n = nbJours(G1, live), v = it && it.g === G1.id ? jourDe(G1, it) : 0; refs.j.innerHTML = ""; const add = (k, t) => { const o = el("option", null, t); o.value = k; refs.j.appendChild(o); };
        add(0, "Pas encore casé"); for (let i = 1; i <= n; i++) add(i, enTete(G1, i)); add(n + 1, n ? "Nouveau jour (jour " + (n + 1) + ")" : "Jour 1"); refs.j.value = v; refs.j0 = v; } }
    syncNew();
    if (C.prices) { refs.pr = inp("text", cur.price, C.pricePh); refs.pr.maxLength = 60; field(f, "Prix estimé (facultatif)", refs.pr); }
    if (C.dates) { const D = (it && window.__x && __x.dates && __x.dates(it)) || { d:"", f:"" }, w = el("div", "fld2"); refs.d0 = D.d || ""; refs.f0 = D.f || "";
      refs.d = inp("date", refs.d0); refs.f = inp("date", refs.f0); field(w, "Du (facultatif)", refs.d); field(w, "Au (facultatif)", refs.f); f.appendChild(w); }
    refs.u0 = it ? site(it) : ""; refs.u = inp("url", refs.u0, "https://"); refs.u.maxLength = 400; refs.u.inputMode = "url"; field(f, "Site ou billetterie (facultatif)", refs.u);
    refs.note = inp("textarea", cur.note, C.notePh); refs.note.rows = 3; refs.note.maxLength = 400; field(f, "Note (facultatif)", refs.note);
    const tw = el("div", "tagpick"); tw.setAttribute("role", "group"); tw.setAttribute("aria-label", "Étiquettes");
    refs.tags = new Set(cur.tags);
    Object.keys(C.tagDefs).forEach(t => { const d = C.tagDefs[t]; if (d.hidden) return; const b = btn("tag " + (d.cls || t), d.label); b.setAttribute("aria-pressed", refs.tags.has(t) ? "true" : "false");
      b.addEventListener("click", () => { if (refs.tags.has(t)) refs.tags.delete(t); else { (d.excl || []).forEach(x => { refs.tags.delete(x); const o = tw.querySelector('[data-t="' + x + '"]'); if (o) o.setAttribute("aria-pressed", "false"); }); refs.tags.add(t); } b.setAttribute("aria-pressed", refs.tags.has(t) ? "true" : "false"); });
      b.dataset.t = t; tw.appendChild(b); });
    if (tw.children.length) { const w = el("div", "fld"); w.appendChild(el("span", "fl", "Étiquettes")); w.appendChild(tw); f.appendChild(w); }
  }, () => {
    const n = refs.n.value.trim(); if (!n) { refs.n.focus(); return "Donne un nom à " + C.itemWordArt + "."; }
    if (refs.d && refs.d.value && refs.f.value && refs.f.value < refs.d.value) { refs.f.focus(); return "La date de fin est avant le début."; }
    let u = refs.u.value.trim(); if (u && !/^[a-z][a-z0-9+.-]*:/i.test(u)) u = "https://" + u; u = u.replace(/^http:/i, "https:");
    if (u) try { const x = new URL(u); if (x.protocol !== "https:" || !x.hostname.includes(".")) throw 0; } catch (e) { refs.u.focus(); return "Ce lien n'est pas valable."; }
    if (C.villes && !refs.p.value.trim()) { refs.p.focus(); refs.p.scrollIntoView({ block:"center" }); return "Il manque la ville."; }
    let g = refs.g.value;
    if (g === "__new") {
      const t = refs.ng.value.trim(); if (!t) { refs.ng.focus(); return "Donne un nom " + C.groupWordDe + "."; }
      const ex = groups().find(x => x.t.toLowerCase() === t.toLowerCase());
      if (ex) { g = ex.id; delete state.removedGroups[ex.id]; }
      else { g = uid("g"); state.customGroups.push({ id:g, t, flag: refs.nf ? refs.nf.value.trim() : "" }); if (C.status) state.status[g] = "prio"; }
    }
    const rec = { n, note: refs.note.value.trim(), tags: Array.from(refs.tags), place: refs.p ? refs.p.value.split(",").map(v => ecrire(v.trim(), refs.V || [])).filter(Boolean).join(", ") : "", price: refs.pr ? refs.pr.value.trim() : "", g };
    if (refs.d) { const ch = refs.d.value !== refs.d0 || refs.f.value !== refs.f0; /* dm = dates tapées à la main, elles passent avant celles de la veille */
      if (ch || (it && it.dm)) Object.assign(rec, { d: refs.d.value, f: refs.f.value, dm:1 }); else if (it && (it.d || it.f)) Object.assign(rec, { d: it.d, f: it.f }); }
    if (u !== refs.u0) rec.u = u; else if (it && it.u != null) rec.u = it.u;
    const jour = id => { if (!refs.j) return; const n = +refs.j.value; if (n !== refs.j0 || (it && it.g !== g)) state.jours[id] = n; };
    if (!it) { const id = uid("u"); state.custom.push(Object.assign({ id }, rec)); justAdded = id; if (window.UI) UI.fait("a ajouté « " + court(n) + " »"); }
    else if (it.builtin) state.edits[it.id] = rec;
    else { const c = state.custom.find(x => x.id === it.id); Object.assign(c, rec); }
    jour(it ? it.id : justAdded); const vs = VSEL[g]; if (vs && vs.size && !villesDe(rec).some(v => vs.has(qn(v)))) vs.clear(); // la fiche enregistrée reste toujours visible
    if (C.groupFilter && ui.g !== "all" && !gsel().includes(g)) { ui.g = "all"; }
    const f = C.filters.find(x => x.id === ui.f); if (f && !f.test(Object.assign({ id:"" }, rec), false)) { ui.f = "all"; }
    commit(); flash(it ? it.id : justAdded);
    toast(it ? "Modifié." : "Ajouté !");
  }, it ? () => { state.removed[it.id] = 1; commit(); } : null);
}
let justAdded = null;
function flash(id){ requestAnimationFrame(() => { const n = document.querySelector('li[data-id="' + CSS.escape(id) + '"]'); if (n) { n.classList.add("fresh"); n.scrollIntoView({ block:"center", behavior:"smooth" }); } }); }

/* Drapeaux en images (flag-icons, MIT, hébergé dans vendor/flags) : l'emoji sert juste de clé */
const FLAG_FILES = new Set(["ad", "ae", "af", "ag", "ai", "al", "am", "ao", "aq", "ar", "as", "at", "au", "aw", "ax", "az", "ba", "bb", "bd", "be", "bf", "bg", "bh", "bi", "bj", "bl", "bm", "bn", "bo", "bq", "br", "bs", "bt", "bv", "bw", "by", "bz", "ca", "cc", "cd", "cf", "cg", "ch", "ci", "ck", "cl", "cm", "cn", "co", "cp", "cr", "cu", "cv", "cw", "cx", "cy", "cz", "de", "dg", "dj", "dk", "dm", "do", "dz", "ec", "ee", "eg", "eh", "er", "es", "et", "eu", "fi", "fj", "fk", "fm", "fo", "fr", "ga", "gb", "gb-eng", "gb-sct", "gb-wls", "gd", "ge", "gf", "gg", "gh", "gi", "gl", "gm", "gn", "gp", "gq", "gr", "gs", "gt", "gu", "gw", "gy", "hk", "hm", "hn", "hr", "ht", "hu", "ic", "id", "ie", "il", "im", "in", "io", "iq", "ir", "is", "it", "je", "jm", "jo", "jp", "ke", "kg", "kh", "ki", "km", "kn", "kp", "kr", "kw", "ky", "kz", "la", "lb", "lc", "li", "lk", "lr", "ls", "lt", "lu", "lv", "ly", "ma", "mc", "md", "me", "mf", "mg", "mh", "mk", "ml", "mm", "mn", "mo", "mp", "mq", "mr", "ms", "mt", "mu", "mv", "mw", "mx", "my", "mz", "na", "nc", "ne", "nf", "ng", "ni", "nl", "no", "np", "nr", "nu", "nz", "om", "pa", "pc", "pe", "pf", "pg", "ph", "pk", "pl", "pm", "pn", "pr", "ps", "pt", "pw", "py", "qa", "re", "ro", "rs", "ru", "rw", "sa", "sb", "sc", "sd", "se", "sg", "sh", "si", "sj", "sk", "sl", "sm", "sn", "so", "sr", "ss", "st", "sv", "sx", "sy", "sz", "tc", "td", "tf", "tg", "th", "tj", "tk", "tl", "tm", "tn", "to", "tr", "tt", "tv", "tw", "tz", "ua", "ug", "um", "un", "us", "uy", "uz", "va", "vc", "ve", "vg", "vi", "vn", "vu", "wf", "ws", "xk", "xx", "ye", "yt", "za", "zm", "zw"]);
function flagCode(f){
  f = (f || "").trim(); if (!f) return "";
  const cps = Array.from(f).map(c => c.codePointAt(0));
  if (cps[0] === 0x1F3F4 && cps.length > 2) { const tag = cps.slice(1, -1).map(c => String.fromCharCode(c - 0xE0000)).join(""); const m = { gbeng:"gb-eng", gbsct:"gb-sct", gbwls:"gb-wls" }[tag]; return m && FLAG_FILES.has(m) ? m : ""; }
  if (cps.length === 2 && cps.every(c => c >= 0x1F1E6 && c <= 0x1F1FF)) { const c = String.fromCharCode(cps[0] - 0x1F1E6 + 97, cps[1] - 0x1F1E6 + 97); return FLAG_FILES.has(c) ? c : ""; }
  return "";
}
function flagNode(f, cls){
  const s = el("span", cls); const c = flagCode(f);
  if (c) { const i = document.createElement("img"); i.src = "vendor/flags/1x1/" + c + ".svg"; i.alt = ""; i.decoding = "async"; s.appendChild(i); s.classList.add("img"); }
  else s.textContent = f || "";
  return s;
}

/* Drapeau : rempli tout seul d'après le nom (pays ou ville), ou choisi dans une liste avec aperçu */
function flagField(parent, initial, nameInput){
  const FL = window.__flags || { regions: [], of: () => "" };
  const norm = x => (x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  const w = el("div", "fld"); w.appendChild(el("span", "fl", "Drapeau"));
  const wrap = el("div", "fpick");
  const fi = el("input"); fi.type = "hidden"; fi.className = "flagin"; fi.value = initial || "";
  const trig = btn("ftrig", ""); trig.setAttribute("aria-haspopup", "listbox"); trig.setAttribute("aria-expanded", "false");
  const pop = el("div", "fpop"); pop.hidden = true;
  const q = el("input"); q.type = "search"; q.placeholder = "Chercher un pays…"; q.className = "fq"; q.setAttribute("aria-label", "Chercher un pays");
  const list = el("div", "flist"); list.setAttribute("role", "listbox");
  pop.appendChild(q); pop.appendChild(list);
  wrap.appendChild(fi); wrap.appendChild(trig); wrap.appendChild(pop); w.appendChild(wrap); parent.appendChild(w);
  const nameOf = f => { const c = flagCode(f); const r = FL.regions.find(r => r.c.toLowerCase() === c.slice(0, 2) && !c.includes("-")); return c === "gb-eng" ? "Angleterre" : c === "gb-sct" ? "Écosse" : c === "gb-wls" ? "Pays de Galles" : r ? r.fr : ""; };
  const paint = () => { trig.innerHTML = ""; if (fi.value) { trig.appendChild(flagNode(fi.value, "fprev")); trig.appendChild(el("span", "fname", nameOf(fi.value) || "Drapeau choisi")); } else { trig.appendChild(el("span", "fprev empty", "?")); trig.appendChild(el("span", "fname muted", "Choisir un drapeau")); } trig.appendChild(el("span", "fcar", "▾")); };
  let built = false;
  const build = () => { if (built) return; built = true;
    const items = FL.regions.filter(r => FLAG_FILES.has(r.c.toLowerCase())).map(r => ({ c:r.c.toLowerCase(), f:FL.of(r.c), n:r.fr, k:norm(r.fr + " " + (r.en || "")) }));
    [["gb-eng","Angleterre","england"],["gb-sct","Écosse","scotland"],["gb-wls","Pays de Galles","wales"]].forEach(([c,n,en]) => { const tag = c.replace("-", ""); items.push({ c, f:"\u{1F3F4}" + Array.from(tag).map(ch => String.fromCodePoint(0xE0000 + ch.charCodeAt(0))).join("") + "\u{E007F}", n, k:norm(n + " " + en) }); });
    items.sort((a, b) => a.n.localeCompare(b.n, "fr"));
    items.forEach(it => { const o = btn("fopt", ""); o.setAttribute("role", "option"); o.dataset.k = it.k; o.dataset.f = it.f;
      const i = document.createElement("img"); i.src = "vendor/flags/1x1/" + it.c + ".svg"; i.alt = ""; i.loading = "lazy"; o.appendChild(i); o.appendChild(el("span", null, it.n)); list.appendChild(o); }); };
  const filter = () => { const t = norm(q.value); list.querySelectorAll(".fopt").forEach(o => o.hidden = !!t && !o.dataset.k.includes(t)); };
  const open = v => { if (v) build(); pop.hidden = !v; trig.setAttribute("aria-expanded", v ? "true" : "false"); if (v) { q.value = ""; filter(); setTimeout(() => q.focus(), 30); const cur = list.querySelector('.fopt[data-f="' + CSS.escape(fi.value) + '"]'); list.querySelectorAll(".fopt.on").forEach(o => o.classList.remove("on")); if (cur) { cur.classList.add("on"); cur.scrollIntoView({ block:"center" }); } } };
  trig.addEventListener("click", () => open(pop.hidden));
  q.addEventListener("input", filter);
  q.addEventListener("keydown", e => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); open(false); trig.focus(); } if (e.key === "Enter") { e.preventDefault(); const f = [...list.querySelectorAll(".fopt")].find(o => !o.hidden); if (f) f.click(); } });
  list.addEventListener("click", e => { const o = e.target.closest(".fopt"); if (!o) return; fi.value = o.dataset.f; auto = false; paint(); open(false); trig.focus(); });
  document.addEventListener("click", e => { if (!pop.hidden && !wrap.contains(e.target)) open(false); });
  // automatique tant que le drapeau est vide ou qu'il vient de la devinette
  let auto = !initial || initial === C.guessFlag(nameInput.value);
  nameInput.addEventListener("input", () => { if (auto) { fi.value = C.guessFlag(nameInput.value) || ""; paint(); } });
  if (!initial && auto) fi.value = C.guessFlag(nameInput.value) || "";
  paint();
  return fi;
}

function openGroupModal(g){
  const refs = {};
  openSheet(g ? "Modifier " + C.groupWordArt : C.addGroupTitle, f => {
    refs.t = inp("text", g ? g.t : "", C.newGroupPh); refs.t.maxLength = 60; field(f, "Nom", refs.t);
    if (C.flags) { refs.fl = flagField(f, g ? g.flag : "", refs.t); }
    if (C.status) { refs.st = el("select"); [["prio","En priorité"],["maybe","Un jour, peut-être"]].forEach(([v,l]) => { const o = el("option", null, l); o.value = v; refs.st.appendChild(o); }); refs.st.value = g ? g.status : "prio"; field(f, "Statut", refs.st); }
  }, () => {
    const t = refs.t.value.trim(); if (!t) { refs.t.focus(); return "Donne un nom."; }
    const flag = refs.fl ? refs.fl.value.trim() : "";
    if (g) { if (g.builtin) state.gedits[g.id] = { t, flag }; else Object.assign(state.customGroups.find(x => x.id === g.id), { t, flag }); if (refs.st) state.status[g.id] = refs.st.value; commit(); toast("Modifié."); return; }
    const ex = groups().find(x => x.t.toLowerCase() === t.toLowerCase());
    if (ex) { if (state.removedGroups[ex.id]) { delete state.removedGroups[ex.id]; commit(); toast("« " + ex.t + " » remis dans la liste."); return; } return "« " + ex.t + " » existe déjà."; }
    const id = uid("g"); state.customGroups.push({ id, t, flag }); if (refs.st) state.status[id] = refs.st.value;
    commit(); toast("Ajouté !");
    requestAnimationFrame(() => { const n = document.querySelector('section[data-g="' + id + '"]'); if (n) { n.classList.add("moved"); n.scrollIntoView({ block:"center", behavior:"smooth" }); } });
  }, g ? () => { state.removedGroups[g.id] = 1; commit(); } : null);
}

/* ---------- Démarrage ---------- */
function start(){
  const keep = SS.get(C.localKey + "-keep");
  const reloaded = keep && Date.now() - keep.t < 20000;
  if (reloaded) document.body.classList.add("ready", "noanim");
  $("#addBtn").addEventListener("click", () => { if (!blocked()) openItemModal(null); });
  const ag = $("#addGroupBtn"); if (ag) ag.addEventListener("click", () => { if (!blocked()) openGroupModal(null); });
  if (C.decor) C.decor();
  /* les fenêtres de la ville s'allument et s'éteignent une par une */
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setInterval(() => { if (document.hidden) return; const W = document.querySelectorAll("#fx:not(.dort) .win"), E = [...W].filter(f => f.classList.contains("nuit")), L = E.length > W.length / 3 ? E : W; if (L.length) L[Math.floor(Math.random() * L.length)].classList.toggle("nuit"); }, 900);
  if (window.__x && __x.init) __x.init();
  const copy = LOC.get(LIST_ID); // dernière copie : affichée tout de suite, remplacée dès que la base répond
  if (copy && copy.state) { if (Array.isArray(copy.seed)) C.groups = copy.seed; state = normalize(copy.state); lastSaved = canon(state); mode = "cache"; quickNames(); }
  render(); setBadge();
  if (reloaded) { requestAnimationFrame(() => scrollTo(0, keep.y)); SS.set(C.localKey + "-keep", null); }
  else setTimeout(() => document.body.classList.add("ready"), 1400);
  $("#expBtn").addEventListener("click", exportState);
  $("#impBtn").addEventListener("click", openImport);
  $("#logoutBtn").addEventListener("click", async () => { await sb.auth.signOut(); location.replace("./"); });
  LOC.start(sb); connectDB();
  if (window.UI) UI.pret(g => { const go = () => { if (g.n) openItemModal(null, null, g.n); else if (g.id) window.__app.reveal(g.id); else if (g.a) { const b = document.querySelector('[data-open="' + (g.a === "week" ? "weekend" : g.a) + '"]'); if (b) b.click(); } };
    if (loaded) go(); else { let n = 0; const i = setInterval(() => { if (loaded || (++n > 40 && g.id)) { clearInterval(i); go(); } else if (n > 80) clearInterval(i); }, 100); } });
}
window.__app = { get state(){ return state; }, render, groups, allItems, jourDe, commit, toast,
  reveal(id){ const it = allItems().find(x => x.id === id); if (!it) return; Q = ""; const qi = document.getElementById("q"); if (qi) qi.value = ""; const qc = document.getElementById("qclr"); if (qc) qc.hidden = true;
    view = state.done[id] ? "done" : "todo"; FOLDED.delete(it.g); if (VSEL[it.g]) VSEL[it.g].clear(); if (C.groupFilter) ui.g = "all"; render();
    requestAnimationFrame(() => { const n = document.querySelector('li.item[data-id="' + CSS.escape(id) + '"]'); if (n) { n.classList.add("moved"); n.scrollIntoView({ block:"center", behavior:"smooth" }); } }); } };
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
