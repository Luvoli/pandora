/* ===== Extras partagés (Paris à deux / Le monde à deux) =====
   carte, tirage « Ce week-end ? », carte du monde, compte à rebours, checklists */
(function(){
"use strict";
const A = () => window.__app, S = () => window.__app.state, X = window.__x = {};
const $ = s => document.querySelector(s);
const esc = UI.esc;
const KIND = (window.CFG && CFG.listId) || "";
const live = () => { const st = S(); return A().allItems().filter(it => !st.removed[it.id] && !st.removedGroups[it.g]); };
const gTitle = id => { const g = A().groups().find(x => x.id === id); return g ? g.t : ""; };
const plural = (n, s, p) => n + " " + (n > 1 ? p : s);
function overlay(id, cls){ let o = document.getElementById(id); if (!o){ o = document.createElement("div"); o.id = id; o.className = "xov " + (cls || ""); o.hidden = true; o.innerHTML = '<div class="xsheet" role="dialog" aria-modal="true"></div>';
  o.addEventListener("click", e => { if (e.target === o) closeOv(o); }); document.body.appendChild(o); } return o; }
function openOv(o){ o.hidden = false; document.documentElement.style.overflow = "hidden"; }
function closeOv(o){ o.hidden = true; if (![...document.querySelectorAll(".xov")].some(x => !x.hidden)) document.documentElement.style.overflow = ""; if (o._onclose) o._onclose(); }
document.addEventListener("keydown", e => { if (e.key !== "Escape") return; if (window.Voeu && Voeu.ouvert()){ Voeu.ferme(); const w = $("#xWk"); if (w) closeOv(w); return; } const lb = $(".xlb"); if (lb){ lb.remove(); return; } const open = [...document.querySelectorAll(".xov")].filter(x => !x.hidden).pop(); if (open) closeOv(open); });
const head = (title, sub) => `<div class="xhead"><h2>${title}</h2><button type="button" class="xx" data-x="close" aria-label="Fermer">×</button></div>${sub ? `<p class="xsub">${sub}</p>` : ""}`;
const sheetOf = o => o.querySelector(".xsheet");

/* ---------- Carte de Paris (Leaflet + fond OpenStreetMap passé en sombre) ---------- */
let Lp = null;
function leaflet(){ if (window.L) return Promise.resolve(); if (Lp) return Lp;
  Lp = new Promise((res, rej) => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "vendor/leaflet/leaflet.css"; document.head.appendChild(l);
    const s = document.createElement("script"); s.src = "vendor/leaflet/leaflet.js"; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); return Lp; }
const ADDR = /\b\d{1,4}\s*(?:bis|ter)?,?\s+(?:rue|bd|boulevard|av\.?|avenue|place|quai|allée|passage|cours|impasse|square|villa|chemin|route)\s+[^,.;()]{2,60}/i;
let mapObj = null, mLayer = null, mDone = false, placing = null, meMk = null, geoBusy = false;
const PARIS = [48.8566, 2.3522];
const dist = (a, b) => { const R = 6371, t = x => x * Math.PI / 180, dl = t(b[0] - a[0]), dg = t(b[1] - a[1]); const h = Math.sin(dl / 2) ** 2 + Math.cos(t(a[0])) * Math.cos(t(b[0])) * Math.sin(dg / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
async function geocodeMissing(){
  if (geoBusy) return; geoBusy = true; const st = S();
  const todo = live().filter(it => !it.geo && st.geo[it.id] === undefined && !it.builtin).slice(0, 15);
  for (const it of todo){
    const m = (it.note || "").match(ADDR) || (it.place || "").match(ADDR), q = m ? m[0] + ", Île-de-France" : it.n + (it.place ? ", " + it.place : "") + ", Île-de-France";
    try { const r = await fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=fr&viewbox=1.4,49.3,3.6,48.1&bounded=1&q=" + encodeURIComponent(q), { headers:{ "Accept-Language":"fr" } });
      const j = r.ok ? await r.json() : []; st.geo[it.id] = j[0] ? [+(+j[0].lat).toFixed(5), +(+j[0].lon).toFixed(5)] : 0; } catch(e) { break; }
    await new Promise(r => setTimeout(r, 1100));
  }
  geoBusy = false; if (todo.length){ A().commit(); if (mapObj) drawPins(); }
}
function pinIcon(done){ return L.divIcon({ className:"", html:`<span class="pin${done ? " done" : ""}"></span>`, iconSize:[18,18], iconAnchor:[9,18], popupAnchor:[0,-16] }); }
function popupHtml(it){
  const done = !!S().done[it.id], free = (it.tags || []).includes("free");
  return `<div class="pp"><b>${esc(it.n)}</b><small>${esc(gTitle(it.g))}</small>${it.note ? `<p>${esc(it.note.length > 150 ? it.note.slice(0, 148) + "…" : it.note)}</p>` : ""}
    ${(free || it.price) ? `<p>${free ? "Gratuit pour vous" : ""}${free && it.price ? " · " : ""}${it.price ? "" + esc(it.price) : ""}</p>` : ""}
    <div class="pa"><button type="button" class="${done ? "" : "y"}" data-p="done" data-id="${esc(it.id)}">${done ? "Remettre à faire" : "C'est fait"}</button><button type="button" data-p="list" data-id="${esc(it.id)}">Voir dans la liste</button><button type="button" data-p="move" data-id="${esc(it.id)}">Déplacer</button></div></div>`;
}
const markers = new Map();
function drawPins(fit){
  if (!mapObj) return; mLayer.clearLayers(); markers.clear();
  const st = S(), all = live(), shown = all.filter(it => it.geo && (mDone || !st.done[it.id]));
  shown.forEach(it => { const mk = L.marker(it.geo, { icon:pinIcon(!!st.done[it.id]), title:it.n, riseOnHover:true }).bindPopup(popupHtml(it)); mk._id = it.id; mLayer.addLayer(mk); markers.set(it.id, mk); });
  if (fit && shown.length){ const near = shown.filter(it => dist(PARIS, it.geo) < 9); mapObj.fitBounds(L.latLngBounds((near.length > 4 ? near : shown).map(it => it.geo)).pad(.08)); }
  const miss = all.filter(it => !it.geo && (mDone || !st.done[it.id]));
  const f = $("#xmapFoot"); if (!f) return;
  f.innerHTML = `<span class="mleg"><span class="pin"></span>à faire</span><span class="mleg"><span class="pin done"></span>déjà fait</span>` +
    (placing ? `<span class="mhint">Touche la carte pour placer « ${esc((all.find(x => x.id === placing) || {}).n || "")} » · <button type="button" data-p="cancel">annuler</button></span>` :
     miss.length ? `<span>Sans position (${miss.length}) :</span>` + miss.slice(0, 12).map(it => `<button type="button" data-p="place" data-id="${esc(it.id)}">${esc(it.n.length > 28 ? it.n.slice(0, 26) + "…" : it.n)}</button>`).join("") : "") +
    (geoBusy ? ` <span>· recherche des adresses…</span>` : "");
}
async function openMap(focusId){
  const o = overlay("xMap", "xmap"), sh = sheetOf(o);
  if (!sh.dataset.ready){
    sh.innerHTML = `<div class="xhead"><h2>La <em>carte</em></h2><div class="mtools"><button type="button" data-p="done">Afficher ce qui est fait</button><button type="button" data-p="me">Autour de moi</button></div><button type="button" class="xx" data-x="close" aria-label="Fermer">×</button></div><div id="xmapc"></div><div class="mfoot" id="xmapFoot"></div>`;
    sh.dataset.ready = 1;
    sh.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.x === "close"){ closeOv(o); return; }
      const p = b.dataset.p, id = b.dataset.id;
      if (p === "done" && !id){ mDone = !mDone; b.classList.toggle("on", mDone); drawPins(); }
      else if (p === "me") locate(b);
      else if (p === "place"){ placing = id; o.classList.add("placing"); drawPins(); }
      else if (p === "cancel"){ placing = null; o.classList.remove("placing"); drawPins(); }
    });
    // boutons des bulles (le contenu des bulles vit hors de la feuille dans le DOM de Leaflet, mais à l'intérieur de #xmapc)
    sh.addEventListener("click", e => { const b = e.target.closest(".pp button"); if (!b) return; e.stopPropagation(); const id = b.dataset.id, st = S();
      if (b.dataset.p === "done"){ const was = st.done[id]; if (was) delete st.done[id]; else st.done[id] = Date.now(); A().commit(); mapObj.closePopup(); drawPins();
        if (!was && window.UI) { const x = live().find(y => y.id === id); if (x) UI.fait("a coché « " + x.n.slice(0, 40) + " »"); } A().toast(was ? "Remis à faire" : "Fait", () => { if (was) st.done[id] = was; else delete st.done[id]; A().commit(); drawPins(); }); }
      else if (b.dataset.p === "list"){ closeOv(o); A().reveal(id); }
      else if (b.dataset.p === "move"){ const mk = markers.get(id); if (!mk) return; mapObj.closePopup(); mk.dragging.enable(); mk.getElement().style.filter = "drop-shadow(0 0 8px #f2c46d)";
        A().toast("Fais glisser le point au bon endroit");
        mk.once("dragend", () => { const ll = mk.getLatLng(); S().geo[id] = [+ll.lat.toFixed(5), +ll.lng.toFixed(5)]; A().commit(); mk.dragging.disable(); drawPins(); A().toast("Position enregistrée"); }); }
    }, true);
  }
  openOv(o);
  try { await leaflet(); } catch(e){ $("#xmapc").textContent = "Impossible de charger la carte."; return; }
  if (!mapObj){
    mapObj = L.map("xmapc", { zoomControl:true, attributionControl:true }).setView(PARIS, 12);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom:19, className:"xdark", attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }).addTo(mapObj);
    mLayer = L.layerGroup().addTo(mapObj);
    mapObj.on("click", e => { if (!placing) return; S().geo[placing] = [+e.latlng.lat.toFixed(5), +e.latlng.lng.toFixed(5)]; const id = placing; placing = null; o.classList.remove("placing"); A().commit(); drawPins(); A().toast("Placé sur la carte"); const mk = markers.get(id); if (mk) mk.openPopup(); });
    drawPins(true);
  } else { mapObj.invalidateSize(); drawPins(!focusId); }
  setTimeout(() => mapObj.invalidateSize(), 60);
  if (focusId){ const it = live().find(x => x.id === focusId); if (it && it.geo){ if (S().done[focusId] && !mDone){ mDone = true; drawPins(); } mapObj.setView(it.geo, 15); const mk = markers.get(focusId); if (mk) setTimeout(() => mk.openPopup(), 250); } }
  geocodeMissing();
}
function locate(b){
  if (!navigator.geolocation){ A().toast("La localisation n'est pas disponible ici"); return; }
  b.textContent = "Localisation…";
  navigator.geolocation.getCurrentPosition(p => {
    b.textContent = "Autour de moi"; const me = [p.coords.latitude, p.coords.longitude];
    if (meMk) meMk.remove(); meMk = L.marker(me, { icon:L.divIcon({ className:"", html:'<span class="pin me"></span>', iconSize:[16,16], iconAnchor:[8,8] }), zIndexOffset:1000 }).addTo(mapObj).bindPopup("Vous êtes ici");
    const st = S(), near = live().filter(it => it.geo && !st.done[it.id]).map(it => [it, dist(me, it.geo)]).sort((a, c) => a[1] - c[1]).slice(0, 5);
    if (near.length) mapObj.fitBounds(L.latLngBounds([me, ...near.map(x => x[0].geo)]).pad(.2)); else mapObj.setView(me, 14);
    const f = $("#xmapFoot"); if (f && near.length) f.innerHTML = `<span><b>Le plus près :</b></span>` + near.map(([it, d]) => `<button type="button" data-near="${esc(it.id)}">${esc(it.n.length > 26 ? it.n.slice(0, 24) + "…" : it.n)} · ${d < 1 ? Math.round(d * 1000) + " m" : d.toFixed(1).replace(".", ",") + " km"}</button>`).join("");
  }, () => { b.textContent = "Autour de moi"; A().toast("Localisation refusée ou indisponible"); }, { enableHighAccuracy:true, timeout:10000, maximumAge:60000 });
}
document.addEventListener("click", e => { const b = e.target.closest("[data-near]"); if (!b || !mapObj) return; const mk = markers.get(b.dataset.near); if (mk){ mapObj.setView(mk.getLatLng(), 16); mk.openPopup(); } });
X.openMap = openMap;

/* ---------- « Ce week-end ? » : tirage au sort parmi les activités à faire ---------- */
const WF = { budget:"all", meteo:"all", where:"all", g:new Set() };
const INDOOR = /musée|science|église|lieux|boutique|manga/i, OUTDOOR = /balade|parc|zoo|jardin|animaux/i, EVENTS = /dates?\s+à\s+bloquer|événement/i;
/* le week-end qui vient (ou celui en cours) : ce qui est fermé les deux jours n'est jamais tiré */
const wJours = () => { const d = new Date(), n = d.getDay(), z = k => new Date(d.getFullYear(), d.getMonth(), d.getDate() + k, 12).toLocaleDateString("sv-SE"); return n ? [z(6 - n), z(7 - n)] : [z(0), z(0)]; };
function wPool(free, skipG){ const st = S(), [sa, di] = wJours();
  return live().filter(it => { if (st.done[it.id] || EVENTS.test(gTitle(it.g)) || UI.clos(it, sa, di)) return false; if (free) return true;
    if (WF.budget === "free" && !(it.tags || []).includes("free")) return false;
    const gt = gTitle(it.g);
    if (WF.meteo === "rain" && OUTDOOR.test(gt)) return false;
    if (WF.meteo === "sun" && INDOOR.test(gt)) return false;
    if (WF.where !== "all"){ if (!it.geo) return false; const d = dist(PARIS, it.geo); if (WF.where === "in" ? d > 6.5 : d <= 6.5) return false; }
    if (!skipG && WF.g.size && !WF.g.has(it.g)) return false;
    return true; }); }
/* prévisions du week-end (Open-Meteo, sans compte ; seule la position « Paris » est envoyée) */
let wMeteo = null, wAsked = 0;
async function wForecast(){
  if (Date.now() - wAsked < 36e5) return; wAsked = Date.now();
  try {
    const r = await fetch("https://api.open-meteo.com/v1/forecast?latitude=48.86&longitude=2.35&daily=weather_code,temperature_2m_max,precipitation_sum&timezone=Europe%2FParis&forecast_days=8", { credentials:"omit", referrerPolicy:"no-referrer" });
    if (!r.ok) throw 0; const d = (await r.json()).daily, days = [];
    d.time.forEach((t, i) => { const wd = new Date(t + "T12:00").getDay(); if ((wd === 6 || wd === 0) && days.length < 2 && !(days.length && days[0].wd === 0)) days.push({ wd, mm:+d.precipitation_sum[i] || 0, c:+d.weather_code[i] || 0, t:Math.round(+d.temperature_2m_max[i]) }); });
    if (!days.length) return;
    days.forEach(x => x.k = x.mm >= 2 ? "rain" : x.c <= 2 && x.mm < .5 ? "sun" : "mid");
    wMeteo = days; if (days.every(x => x.k === days[0].k) && days[0].k !== "mid" && WF.meteo === "all") WF.meteo = days[0].k;
    const o = $("#xWk"); if (o && !Voeu.ouvert()) { const sh = sheetOf(o), y = sh.scrollTop; wDraw(); sh.scrollTop = y; }
  } catch(e) { wAsked = 0; }
}
const wLine = () => wMeteo ? `<small class="wmet">${wMeteo.map(x => `${x.wd ? "Samedi" : "Dimanche"} ${x.k === "rain" ? "☔" : x.k === "sun" ? "☀️" : "⛅"} ${x.t}°`).join(" · ")}</small>` : "";
let wSeen = new Set(), wPick = null, wFree = false;
function wDraw(){
  const o = overlay("xWk"), sh = sheetOf(o), base = wPool(false, true), gc = {};
  base.forEach(it => gc[it.g] = (gc[it.g] || 0) + 1);
  const gs = A().groups().filter(g => !S().removedGroups[g.id] && (gc[g.id] || WF.g.has(g.id)));
  const ch = (k, opts) => `<div class="xch" data-k="${k}">${opts.map(([v, l]) => `<button type="button" data-v="${v}" class="${WF[k] === v ? "on" : ""}">${l}</button>`).join("")}</div>`;
  const n = wPool().length;
  sh.innerHTML = head("Ce week-end, <em>on fait quoi&nbsp;?</em>", "Dites-moi vos envies, je tire une sortie au hasard dans votre liste.") +
    `<button type="button" class="xlucky" data-w="lucky"><span><b>Surprends-nous</b><small>N'importe quelle activité pas encore faite.</small></span></button>
    <div class="xgrp"><span>Budget</span>${ch("budget", [["all","Peu importe"],["free","Gratuit pour nous"]])}</div>
    <div class="xgrp"><span>Météo</span>${ch("meteo", [["all","Peu importe"],["sun","Il fait beau"],["rain","Il pleut"]])}${wLine()}</div>
    <div class="xgrp"><span>Où</span>${ch("where", [["all","Peu importe"],["in","Dans Paris"],["out","Escapade"]])}</div>
    <div class="xgrp"><span>Envie de · plusieurs possibles</span><div class="xch" data-k="g">${gs.map(g => `<button type="button" data-v="${esc(g.id)}" class="${WF.g.has(g.id) ? "on" : ""}">${esc(g.t)}<sup>${gc[g.id] || 0}</sup></button>`).join("")}</div></div>
    <div class="xfoot"><div class="xcount"><b>${plural(n, "sortie", "sorties")}</b>possible${n > 1 ? "s" : ""}</div><button type="button" class="bt fort" data-w="go" ${n ? "" : "disabled"}>Tirer au sort</button></div>`;
}
/* la couleur de l'étoile : or = grande sortie (château, parc, loin de Paris), bleu = balade ou boutique, violet = une visite à Paris */
const wRang = it => { const g = gTitle(it.g); return /château|excursion|parcs? d|attraction|loisir/i.test(g) || (it.geo && dist(PARIS, it.geo) > 12) ? 5 : /balade|boutique/i.test(g) ? 3 : 4; };
/* silhouettes détourées : ligne privée « photo:decoupes », gardée sur l'appareil, effacée à la déconnexion */
let wDec = null, wDecP = null; const DEC = "photo/decoupes@2";
const decoupes = () => wDecP || (wDecP = (async () => { let c = null; const u = new URL(DEC, location.href).href; try { c = await caches.open("pandora-photos"); const h = await c.match(u); if (h) return wDec = await h.json(); } catch(e) {}
  try { const { data } = await sb.from("lists").select("state").eq("id", "photo:decoupes").maybeSingle(), j = data && data.state; if (j && j.m){ wDec = j; if (c) c.put(u, new Response(JSON.stringify(j))).catch(() => {}); } } catch(e) { wDecP = null; } return wDec; })());
const wFiche = it => { const X_ = UI.lieu("paris", it.id), d = wDec && wDec.m[it.id], ok = d && /^data:image\/(webp|png);base64,[A-Za-z0-9+/=]+$/.test(d.a), i = (ok && d.i) || X_.i || "", w = innerWidth < 760 ? [960, 500] : ok ? [d.w > 960 ? d.w : 960, d.w > 960 ? 960 : 500] : [1280, 960];
  return { id:it.id, n:it.n, g:gTitle(it.g), note:it.note || "", rang:wRang(it), src:i ? w.map(z => UI.vue(i, z)) : null, masque:ok ? d.a : null, boite:ok ? d.b : null, forme:ok ? d.f : null, sol:ok && !!d.s, by:(ok && d.by) || X_.by || "",
    tags:[...((it.tags || []).includes("free") ? [["Gratuit pour vous", "free"]] : []), ...(it.price ? [[it.price]] : []), ...(it.geo ? [[dist(PARIS, it.geo) < 6.5 ? "Dans Paris" : "À " + Math.round(dist(PARIS, it.geo)) + " km de Paris"]] : [])] }; };
let wFile = []; // les deux prochaines sorties, déjà choisies pour que leur photo soit prête
function wChoix(pool){ let cand = pool.filter(it => !wSeen.has(it.id) && !wFile.includes(it.id)); if (!cand.length){ wSeen.clear(); cand = pool.filter(it => it.id !== wPick && !wFile.includes(it.id)); if (!cand.length) cand = pool; } return cand[Math.floor(Math.random() * cand.length)]; }
function wSuite(pool){ wFile = wFile.filter(id => id !== wPick && pool.some(x => x.id === id)); while (wFile.length < 2 && pool.length > wFile.length + 1) wFile.push(wChoix(pool).id); return wFile.map(id => wFiche(pool.find(x => x.id === id))); }
function wRoll(free, suite){
  wFree = free; const pool = wPool(free); if (!pool.length) return; const it = pool.find(x => x.id === wFile.find(id => pool.some(y => y.id === id))) || wChoix(pool); wSeen.add(it.id); wPick = it.id;
  Voeu.tire(wFiche(it), { complet:!suite, suivants:wSuite(pool), actions:[["encore", "Retirer au sort", ""], ["note", "C'est noté !", "fort"], ["envies", "Changer les envies", "nu"], ["carte", "Sur la carte", "nu", !!it.geo && KIND === "paris"]],
    choisi:v => { const o = $("#xWk"); if (v === "encore") wRoll(wFree, true); else { if (v !== "envies") closeOv(o); Voeu.ferme(); if (v === "note"){ A().reveal(wPick); A().toast("Bonne sortie !"); } else if (v === "carte") openMap(wPick); } } });
}
function openWeekend(){ const o = overlay("xWk"), sh = sheetOf(o); wDraw(); openOv(o); Voeu.prepare(); decoupes().then(() => { const L = wPool(true); if (L.length) Voeu.avance(wSuite(L)); }); if (KIND === "paris") wForecast();
  if (!sh.dataset.ready){ sh.dataset.ready = 1; sh.addEventListener("click", e => {
    const c = e.target.closest(".xch button"); if (c){ const k = c.parentElement.dataset.k, v = c.dataset.v; if (k === "g"){ WF.g.has(v) ? WF.g.delete(v) : WF.g.add(v); } else WF[k] = v; const y = sh.scrollTop; wDraw(); sh.scrollTop = y; return; }
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.x === "close"){ closeOv(o); return; }
    const w = b.dataset.w;
    if (w === "lucky") wRoll(true); else if (w === "go") wRoll(false);
  }); }
}

/* ---------- Boutons dans la barre d'outils ---------- */
X.init = () => {
  if (KIND === "paris") setTimeout(() => (window.requestIdleCallback || setTimeout)(() => { Voeu.prepare(); decoupes(); }), 1800); // tout est prêt avant le premier tirage
  if (X.initMore) X.initMore((window.CFG && CFG.extras) || {});
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-open]"); if (!b) return; const k = b.dataset.open;
    if (k === "weekend") openWeekend(); else if (k === "map") openMap(); else if (X.openMore) X.openMore(k); });
};
})();
/* ===== Le monde à deux : carte du monde, compte à rebours, checklists ===== */
(function(){
"use strict";
const X = window.__x, A = () => window.__app, S = () => window.__app.state;
const $ = s => document.querySelector(s);
const esc = UI.esc;
const cfg = () => (window.CFG && CFG.extras) || {};
const a2Of = f => { const cps = Array.from((f || "").trim()).map(c => c.codePointAt(0)); if (cps[0] === 0x1F3F4) return "gb";
  return cps.length === 2 && cps.every(c => c >= 0x1F1E6 && c <= 0x1F1FF) ? String.fromCharCode(cps[0] - 0x1F1E6 + 97, cps[1] - 0x1F1E6 + 97) : ""; };
const emojiOf = a2 => a2 && a2.length === 2 ? String.fromCodePoint(...[...a2.toUpperCase()].map(c => 0x1F1E6 + c.charCodeAt(0) - 65)) : "";
const liveGroups = () => A().groups().filter(g => !S().removedGroups[g.id]);
const liveItems = () => { const st = S(); return A().allItems().filter(it => !st.removed[it.id] && !st.removedGroups[it.g]); };
const todayIso = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const days = (a, b) => Math.round((new Date(b + "T12:00") - new Date(a + "T12:00")) / 864e5);
const frDate = (iso, y) => new Date(iso + "T12:00").toLocaleDateString("fr-FR", { day:"numeric", month:"long", ...(y ? { year:"numeric" } : {}) });
const ov = (id, cls) => { let o = document.getElementById(id); if (!o){ o = document.createElement("div"); o.id = id; o.className = "xov " + (cls || ""); o.hidden = true; o.innerHTML = '<div class="xsheet" role="dialog" aria-modal="true"></div>'; o.addEventListener("click", e => { if (e.target === o) close(o); }); document.body.appendChild(o); } return o; };
const open = o => { o.hidden = false; document.documentElement.style.overflow = "hidden"; };
const close = o => { o.hidden = true; if (![...document.querySelectorAll(".xov")].some(x => !x.hidden)) document.documentElement.style.overflow = ""; };
const head = (t, sub) => `<div class="xhead"><h2>${t}</h2><button type="button" class="xx" data-x="close" aria-label="Fermer">×</button></div>${sub ? `<p class="xsub">${sub}</p>` : ""}`;

/* ---------- compte à rebours ---------- */
const trips = () => { const st = S(); if (!Array.isArray(st.trips)) st.trips = []; return st.trips; };
function nextTrip(){ const t = todayIso(), G = liveGroups();
  return trips().filter(x => x.to >= t && G.some(g => g.id === x.g)).sort((a, b) => a.from.localeCompare(b.from))[0] || null; }
X.sumExtra = () => { const n = nextTrip(); if (!n) return { next:null }; const g = liveGroups().find(x => x.id === n.g); return { next:{ t:g ? g.t : "", flag:g ? g.flag : "", from:n.from, to:n.to }, ...rappels() }; };
function cdHtml(){
  const n = nextTrip(), t = todayIso();
  if (!n) return "";
  const g = liveGroups().find(x => x.id === n.g) || { t:"?", flag:"" }, d = days(t, n.from), len = days(n.from, n.to) + 1;
  const big = d > 0 ? `<span class="cdn" data-n="${d}">${d}</span><span class="cdu">jour${d > 1 ? "s" : ""}</span>` : `<span class="cdn">J${days(n.from, t) + 1}</span><span class="cdu">sur ${len}</span>`;
  const r1 = resas(n).find(x => !x.ok && !x.fini && x.o < Date.now() + 30 * 864e5), rz = r1 ? "À réserver : " + r1.t + ", " + quandResa(r1) : "";
  const lab = d > 1 ? "avant de partir" : d === 1 ? "c'est demain !" : d === 0 ? "c'est aujourd'hui ! Bon voyage" : "vous y êtes, profitez !";
  return `<div class="cd" data-open="trip" role="button" tabindex="0"><span class="cdf">${esc(g.flag)}</span><div class="cdt"><small>Prochain voyage</small><b>${esc(g.t)}</b><em>du ${frDate(n.from)} au ${frDate(n.to, true)}</em>${rz ? `<em class="cdr">${esc(rz)}</em>` : ""}</div><div class="cdc">${big}<small>${lab}</small></div></div>`;
}
function drawCd(){ const c = $("#xcd"); if (c){ c.innerHTML = cdHtml(); c.hidden = !c.innerHTML; } }
function openTrips(){
  const o = ov("xTrip"), sh = o.querySelector(".xsheet"), G = liveGroups(), t = todayIso();
  const list = trips().slice().sort((a, b) => a.from.localeCompare(b.from));
  sh.innerHTML = head("Nos <em>voyages</em>", "Ajoutez les dates d'un voyage prévu : le compte à rebours s'affiche ici et sur l'accueil.") +
    (list.length ? `<div class="trl">${list.map(x => { const g = G.find(y => y.id === x.g) || { t:"(pays retiré)", flag:"" }, past = x.to < t;
      return `<div class="tr${past ? " past" : ""}"><span>${esc(g.flag)}</span><b>${esc(g.t)}</b><small>${frDate(x.from)} → ${frDate(x.to, true)}${past ? " · passé" : ""}</small><button type="button" data-del="${esc(x.id)}" aria-label="Supprimer">×</button></div>`; }).join("")}</div>` : "") +
    `<div class="trf"><label><span>Pays</span><select id="trG">${G.map(g => `<option value="${esc(g.id)}">${esc((g.flag ? g.flag + " " : "") + g.t)}</option>`).join("")}</select></label>
     <label><span>Départ</span><input type="date" id="trF" min="${t}"></label><label><span>Retour</span><input type="date" id="trT" min="${t}"></label></div>
     <div class="sacts"><span class="sp" id="trMsg"></span><button type="button" class="bt" data-x="close">Fermer</button><button type="button" class="bt fort" data-x="add">Ajouter</button></div>`;
  sh.onclick = e => { const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.x === "close"){ close(o); return; }
    if (b.dataset.del){ const i = trips().findIndex(x => x.id === b.dataset.del); if (i >= 0){ trips().splice(i, 1); A().commit(); drawCd(); openTrips(); } return; }
    if (b.dataset.x === "add"){ const g = $("#trG").value, f = $("#trF").value, to = $("#trT").value || f;
      if (!g || !f){ $("#trMsg").textContent = "Choisis au moins la date de départ."; return; }
      if (to < f){ $("#trMsg").textContent = "Le retour est avant le départ."; return; }
      trips().push({ id:Date.now().toString(36), g, from:f, to }); A().commit(); drawCd(); openTrips(); const nr = resas(trips()[trips().length - 1]).length; A().toast(nr ? "Voyage ajouté, avec " + nr + " rappel" + (nr > 1 ? "s" : "") + " de réservation" : "Voyage ajouté"); if (window.UI) UI.fait("a ajouté un voyage"); } };
  sh.querySelector("#trF").addEventListener("change", e => { const r = sh.querySelector("#trT"); r.min = e.target.value; if (!r.value || r.value < e.target.value) r.value = e.target.value; });
  open(o);
}

/* ---------- à réserver à l'avance ----------
   Les règles viennent de la base (seed.resa) : n = lieu, t = nom court, z = fuseau, r = la règle en mots, et le calcul :
   k « mois » (m mois avant ; j = jour du mois, sinon le même jour ; f = dernier jour, 31 = fin du mois), « jours » (d jours avant), « lundi » (premier lundi à partir de d jours avant), « tot » (simple conseil, d jours avant). h = heure sur place, absente si elle n'est pas connue.
   Rien n'est calculé sans dates dans « Nos voyages ». La liste part dans summary.resa, lue par supabase/rappels.sql pour prévenir. */
const decal = (z, t) => { const p = {}; new Intl.DateTimeFormat("en-CA", { timeZone:z, hourCycle:"h23", year:"numeric", month:"2-digit", day:"2-digit", hour:"2-digit", minute:"2-digit" }).formatToParts(t).forEach(x => p[x.type] = +x.value); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(t / 6e4) * 6e4; };
const instant = (y, m, d, h, z) => { const [H, M] = (h || "12:00").split(":"), u = Date.UTC(y, m, d, +H, +M); return u - decal(z, u - decal(z, u)); };
const finMois = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
X.ouverture = (r, v) => { // v = jour de la visite, AAAA-MM-JJ → { o, f } en millisecondes
  const [y, m, d] = v.split("-").map(Number), z = r.z || "Europe/Paris";
  if (r.k === "mois"){ const a = new Date(Date.UTC(y, m - 1 - r.m, 1)), Y = a.getUTCFullYear(), M = a.getUTCMonth(), fin = finMois(Y, M); return { o:instant(Y, M, Math.min(r.j || d, fin), r.h, z), f:r.f ? instant(Y, M, Math.min(r.f, fin), "23:59", z) : null }; }
  const a = new Date(Date.UTC(y, m - 1, d - r.d)); if (r.k === "lundi") a.setUTCDate(a.getUTCDate() + (8 - a.getUTCDay()) % 7);
  return { o:instant(a.getUTCFullYear(), a.getUTCMonth(), a.getUTCDate(), r.h, z), f:null }; };
const resas = tr => { const g = liveGroups().find(x => x.id === tr.g), R = g && g.seed && Array.isArray(g.seed.resa) ? g.seed.resa : []; if (!R.length) return [];
  const st = S(), its = liveItems().filter(it => it.g === g.id && !st.done[it.id]), ck = (st.chk || {})[g.id] || {}, len = days(tr.from, tr.to) + 1, now = Date.now();
  return R.map(r => { const it = its.find(i => i.id === r.n); if (!it) return null; const n = A().jourDe(g, it), v = new Date(tr.from + "T12:00"); if (n > 0 && n <= len) v.setDate(v.getDate() + n - 1);
    const jour = v.getFullYear() + "-" + String(v.getMonth() + 1).padStart(2, "0") + "-" + String(v.getDate()).padStart(2, "0"), q = X.ouverture(r, jour), k = "r:" + tr.id + ":" + r.n;
    return { ...r, ...q, key:k, v:jour, ok:!!ck[k], fini:!!q.f && q.f < now }; }).filter(Boolean).sort((a, b) => a.o - b.o); };
const heure = t => { const d = new Date(t), m = d.getMinutes(); return d.getHours() + " h" + (m ? " " + String(m).padStart(2, "0") : ""); }, jourH = t => new Date(t).toLocaleDateString("fr-FR", { day:"numeric", month:"long" }).replace(/^1 /, "1er ");
const quandResa = r => { const now = Date.now(); if (r.k === "tot") return r.o <= now ? "à faire maintenant" : "à faire vers le " + jourH(r.o); if (r.fini) return "inscriptions finies le " + jourH(r.f);
  if (r.o <= now) return r.f ? "ouvert jusqu'au " + jourH(r.f) : "ouvert depuis le " + jourH(r.o); return "le " + jourH(r.o) + (r.h ? " à " + heure(r.o) : "") + (r.f ? ", jusqu'au " + jourH(r.f) : ""); };
const rappels = () => { const t = todayIso(), L = trips().filter(x => x.to >= t).flatMap(x => resas(x).filter(r => !r.ok).map(r => ({ k:x.id + ":" + r.n, t:r.t, o:r.o, f:r.f, h:r.h ? 1 : 0, s:r.k === "tot" ? 1 : 0 }))); return L.length ? { resa:L } : {}; };
const OPENRES = new Set();
function resaExtra(g, sec){
  const R = (g.seed && g.seed.resa) || []; if (!R.length) return; const t = todayIso(), st = S(), tr = trips().filter(x => x.g === g.id && x.to >= t).sort((a, b) => a.from.localeCompare(b.from))[0];
  const ids = new Set(liveItems().filter(it => it.g === g.id && !st.done[it.id]).map(it => it.id)), L = tr ? resas(tr) : R.filter(r => ids.has(r.n)); if (!L.length) return;
  const suiv = tr && L.find(r => !r.ok && !r.fini), d = document.createElement("details"); d.className = "xchk xres"; if (OPENRES.has(g.id)) d.open = true;
  d.addEventListener("toggle", () => { d.open ? OPENRES.add(g.id) : OPENRES.delete(g.id); });
  d.innerHTML = `<summary><span>À réserver à l'avance</span><em class="${suiv && suiv.o < Date.now() + 7 * 864e5 ? "old" : ""}">${!tr ? "rappels dès que vos dates sont mises" : suiv ? esc(suiv.t + " : " + quandResa(suiv)) : "tout est réservé"}</em><small>${tr ? L.filter(r => r.ok).length + "/" : ""}${L.length}</small></summary>
    <div class="xchkb"><p class="xwarn">${tr ? `Dates calculées pour votre voyage du ${frDate(tr.from)} au ${frDate(tr.to, true)}, à l'heure de Paris. Vous êtes prévenus la veille et à l'ouverture.` : `Mettez vos dates dans « Nos voyages » : le jour et l'heure de chaque réservation seront calculés ici, et vous serez prévenus.`} Les règles changent : vérifiez sur le site officiel.</p>
      <ul>${L.map(r => { const lx = window.UI ? UI.lieu("monde", r.n) : {}, u = r.u || lx.u, txt = `<span>${esc(r.t)}${tr ? `<small class="${r.ok ? "" : "q"}">${esc(quandResa(r))}</small>` : ""}<small>${esc(r.r)}${tr ? " Visite le " + frDate(r.v) + "." : ""}</small></span>`;
        return `<li${r.ok ? ' class="ok"' : ""}><label>${tr ? `<input type="checkbox" data-rs="${esc(r.key)}"${r.ok ? " checked" : ""}>` : ""}${txt}</label>${/^https:\/\//.test(u || "") ? `<a href="${esc(u)}" target="_blank" rel="noopener">site officiel ↗</a>` : ""}</li>`; }).join("")}</ul></div>`;
  d.addEventListener("change", e => { const c = e.target.closest("[data-rs]"); if (!c) return; const s = S(), m = (s.chk[g.id] = s.chk[g.id] || {}); if (c.checked) m[c.dataset.rs] = 1; else delete m[c.dataset.rs]; A().commit(); drawCd(); });
  sec.appendChild(d);
}

/* ---------- checklist « Avant de partir » par pays ---------- */
const OPENCHK = new Set();
const GENERIC = [
  { id:"pp", t:"Passeport valide (vérifier la durée de validité exigée après le retour)" },
  { id:"visa", t:"Visa ou autorisation électronique : à vérifier sur France Diplomatie, rubrique « Entrée / séjour »", warn:1 },
  { id:"ass", t:"Assurance voyage (souvent incluse avec la carte bancaire : vérifier les plafonds)" },
  { id:"ariane", t:"S'inscrire sur Ariane (France Diplomatie) pour être prévenus en cas de crise" },
  { id:"cb", t:"Carte bancaire sans frais à l'étranger + prévenir la banque" },
  { id:"prise", t:"Adaptateur de prise si besoin" },
  { id:"copies", t:"Copies des passeports et réservations dans le téléphone" }];
X.groupExtra = (g, sec) => {
  if (!cfg().checklist) return;
  const C = g.seed && g.seed.chk, items = C ? C.items : GENERIC, st = S(); if (!st.chk) st.chk = {};
  const done = st.chk[g.id] || {}, n = items.filter(x => done[x.id]).length;
  const at = C && C.at, age = at ? days(at, todayIso()) : null, stale = age == null || age > 60;
  const d = document.createElement("details"); d.className = "xchk"; if (OPENCHK.has(g.id)) d.open = true;
  d.addEventListener("toggle", () => { d.open ? OPENCHK.add(g.id) : OPENCHK.delete(g.id); });
  d.innerHTML = `<summary><span>Avant de partir</span><em class="${stale ? "old" : ""}">${at ? (stale ? "à revérifier · " : "") + "vérifié le " + frDate(at, true) : "pas encore vérifié pour ce pays"}</em><small>${n}/${items.length}</small></summary>
    <div class="xchkb">
      <p class="xwarn">${at ? `<b>Infos vérifiées le ${frDate(at, true)}.</b> Les règles d'entrée peuvent changer à tout moment : revérifiez sur les sites officiels avant de réserver et avant de partir.` : `<b>Ces infos n'ont pas encore été vérifiées pour ${esc(g.t)}.</b> Voici la liste générale ; demande à Claude de la vérifier et de la compléter pour ce pays.`}</p>
      <ul>${items.map(x => `<li class="${x.warn ? "w" : ""}${done[x.id] ? " ok" : ""}"><label><input type="checkbox" data-ck="${esc(x.id)}" ${done[x.id] ? "checked" : ""}><span>${esc(x.t)}${x.sub ? `<small>${esc(x.sub)}</small>` : ""}</span></label>${x.u ? `<a href="${esc(x.u)}" target="_blank" rel="noopener">site officiel ↗</a>` : ""}</li>`).join("")}</ul>
      ${C && C.src && C.src.length ? `<p class="xsrc">Sources : ${C.src.map(s => `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a>`).join(" · ")}</p>` : ""}
    </div>`;
  d.addEventListener("change", e => { const c = e.target.closest("[data-ck]"); if (!c) return; const m = st.chk[g.id] = st.chk[g.id] || {}; if (c.checked) m[c.dataset.ck] = 1; else delete m[c.dataset.ck]; A().commit(); });
  sec.appendChild(d);
  resaExtra(g, sec);
  budgetExtra(g, sec);
};

/* ---------- budget pour deux, par pays ----------
   Les fourchettes viennent de la base (seed.bud) : bas = confort moyen, haut = on se fait plaisir. Un vrai prix tapé remplace l'estimation. */
const OPENBUD = new Set();
const BUD = [["vol", "✈️", "Trajet aller-retour", "par personne"], ["hot", "🛏️", "Logement", "la nuit"], ["rep", "🍜", "Repas", "par jour et par personne"],
  ["tra", "🚇", "Transports sur place", "par jour et par personne"], ["act", "🎟️", "Activités", "par jour et par personne"]];
const eur = n => Math.round(n).toLocaleString("fr-FR") + " €", r10 = n => Math.round(n / 10) * 10;
X.budget = (B, mine, trip) => { // tout est calculé pour deux
  const real = (mine && mine.r) || {}, ok = v => typeof v === "number" && isFinite(v) && v >= 0;
  const d = trip || (mine && mine.d >= 2 && mine.d <= 60 ? Math.round(mine.d) : 0) || (B && B.d) || 7, nights = Math.max(1, d - 1);
  const mul = { vol:2, hot:nights, rep:2 * d, tra:2 * d, act:2 * d }; let lo = 0, hi = 0, miss = 0;
  const rows = BUD.map(([k]) => { const e = B && B[k] ? [B[k][0] * mul[k], B[k][1] * mul[k]] : null, v = ok(real[k]) ? real[k] : null;
    if (v != null){ lo += v; hi += v; } else if (e){ lo += e[0]; hi += e[1]; } else miss++;
    return { k, est:e, real:v }; });
  const fix = ((B && B.fix) || []).filter(f => ok(f.v)); fix.forEach(f => { lo += f.v; hi += f.v; });
  return { d, nights, rows, fix, lo:r10(lo), hi:r10(hi), mid:r10((lo + hi) / 2), miss };
};
function budgetExtra(g, sec){
  const st = S(), B = g.seed && g.seed.bud, all = st.bud && typeof st.bud === "object" && !Array.isArray(st.bud) ? st.bud : (st.bud = {}), mine = all[g.id] || {};
  const tr = trips().filter(x => x.g === g.id && x.to >= todayIso()).sort((a, b) => a.from.localeCompare(b.from))[0], len = tr ? days(tr.from, tr.to) + 1 : 0;
  const R = X.budget(B, mine, len), at = B && B.at, stale = at && days(at, todayIso()) > 60, none = R.miss === BUD.length;
  const el = document.createElement("details"); el.className = "xchk xbud"; if (OPENBUD.has(g.id)) el.open = true;
  el.addEventListener("toggle", () => { el.open ? OPENBUD.add(g.id) : OPENBUD.delete(g.id); });
  el.innerHTML = `<summary><span>Budget à deux</span><em class="${at && !stale ? "" : "old"}">${at ? (stale ? "à revérifier · " : "") + "prix du " + frDate(at, true) : "pas encore de prix"}</em><small>${none ? "" : "≈ " + eur(R.mid)}</small></summary>
    <div class="xchkb">
      ${none ? `<p class="xwarn">Aucun prix n'a encore été cherché pour ${esc(g.t)}. Note les tiens ici, ou demande à Claude de les chercher.</p>` :
      `<div class="btot"><b>≈ ${eur(R.mid)}</b><span>${R.lo === R.hi ? "prix réels, pour vous deux" : `entre ${eur(R.lo)} et ${eur(R.hi)} pour vous deux`}<br>soit ≈ ${eur(r10(R.mid / 2))} chacun${R.miss ? " · incomplet" : ""}</span></div>`}
      <div class="bdays">${len ? `<span>${R.d} jours, ${R.nights} nuit${R.nights > 1 ? "s" : ""} <small>d'après vos dates</small></span>` :
      `<button type="button" data-bd="-1" aria-label="Un jour de moins"${R.d <= 2 ? " disabled" : ""}>−</button><span aria-live="polite">${R.d} jours, ${R.nights} nuit${R.nights > 1 ? "s" : ""}</span><button type="button" data-bd="1" aria-label="Un jour de plus"${R.d >= 60 ? " disabled" : ""}>+</button>`}</div>
      <ul class="bl">${R.rows.map((r, i) => { const [k, ic, t, u] = BUD[i];
        return `<li${r.real != null ? ' class="real"' : ""}><i aria-hidden="true">${ic}</i><span>${t}<small>${r.real != null ? "prix réel pour vous deux" : r.est ? `${B[k][0].toLocaleString("fr-FR")} à ${B[k][1].toLocaleString("fr-FR")} € ${u}` : "à remplir"}</small>${B && B.n && B.n[k] && r.real == null ? `<small>${esc(B.n[k])}</small>` : ""}</span><label><input type="number" inputmode="decimal" min="0" max="99999" step="any" data-br="${k}" value="${r.real != null ? r.real : ""}" placeholder="${r.est ? "≈ " + r10((r.est[0] + r.est[1]) / 2) : "?"}" aria-label="${t} : prix réel pour deux, en euros"> €</label></li>`; }).join("")}
        ${R.fix.map(f => `<li><i aria-hidden="true">📄</i><span>${esc(f.t)}</span><label>${eur(f.v)}</label></li>`).join("")}</ul>
      <p class="xsrc">Quand vous avez réservé, tapez le vrai prix pour vous deux : il remplace l'estimation. Videz la case pour y revenir.${B ? " Bas de la fourchette : confort moyen. Haut : on se fait plaisir. Les prix changent selon la saison et la date de réservation." : ""}</p>
      ${B && B.src && B.src.length ? `<p class="xsrc">Sources : ${B.src.filter(s => /^https:\/\//.test(s.u)).map(s => `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a>`).join(" · ")}</p>` : ""}
    </div>`;
  const save = f => { const st2 = S(), b = st2.bud = st2.bud || {}, m = b[g.id] = b[g.id] || {}; f(m); if (m.r && !Object.keys(m.r).length) delete m.r; if (!Object.keys(m).length) delete b[g.id]; A().commit(); };
  el.addEventListener("click", e => { const b = e.target.closest("[data-bd]"); if (b) save(m => { m.d = Math.min(60, Math.max(2, R.d + +b.dataset.bd)); }); });
  el.addEventListener("change", e => { const i = e.target.closest("[data-br]"); if (!i) return; const v = i.value.trim() === "" ? null : Math.round(+i.value * 100) / 100;
    if (v != null && !(v >= 0 && v <= 99999)){ i.value = ""; return; }
    save(m => { m.r = m.r || {}; if (v == null) delete m.r[i.dataset.br]; else m.r[i.dataset.br] = v; }); });
  sec.appendChild(el);
}

/* ---------- carte du monde ---------- */
let wMap = null, wLayer = null, wGeo = null;
const loadScript = src => new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
async function worldData(){ if (wGeo) return wGeo;
  if (!window.L){ const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "vendor/leaflet/leaflet.css"; document.head.appendChild(l); await loadScript("vendor/leaflet/leaflet.js"); }
  if (!window.topojson) await loadScript("vendor/topojson/topojson-client.min.js");
  const tj = await (await fetch("vendor/world-50m.json")).json(); wGeo = topojson.feature(tj, tj.objects.countries);
  // carte plane : on retire l'Antarctique et on « déroule » les contours qui traversent l'antiméridien (Russie, Fidji…)
  const unwrap = ring => { let off = 0, prev = null; return ring.map(p => { if (prev !== null){ const d = p[0] - prev; if (d > 180) off -= 360; else if (d < -180) off += 360; } prev = p[0]; return [p[0] + off, p[1]]; }); };
  wGeo.features = wGeo.features.filter(f => f.properties.a2 !== "aq" && f.geometry).map(f => { const g = f.geometry;
    if (g.type === "Polygon") g.coordinates = g.coordinates.map(unwrap); else if (g.type === "MultiPolygon") g.coordinates = g.coordinates.map(pl => pl.map(unwrap)); return f; });
  return wGeo; }
function countryStatus(){ const st = S(), its = liveItems(), m = {};
  liveGroups().forEach(g => { const a2 = a2Of(g.flag); if (!a2) return; const gi = its.filter(it => it.g === g.id), d = gi.filter(it => st.done[it.id]).length;
    const cur = m[a2] || { g:[], d:0, n:0, prio:false }; cur.g.push(g); cur.d += d; cur.n += gi.length; cur.prio = cur.prio || g.status === "prio"; m[a2] = cur; });
  return m; }
const COL = { been:"#6ee7a0", prio:"#f2c46d", maybe:"#b49be0" };
function wDraw(){
  if (!wMap) return; const m = countryStatus(); if (wLayer) wLayer.remove();
  wLayer = L.geoJSON(wGeo, { style:f => { const s = m[f.properties.a2]; const k = !s ? null : s.d ? "been" : s.prio ? "prio" : "maybe";
      return { color:k ? "#1a1430" : "rgba(255,255,255,.12)", weight:k ? 1 : .5, fillColor:k ? COL[k] : "#2b2550", fillOpacity:k ? .85 : .55 }; },
    onEachFeature:(f, l) => { const a2 = f.properties.a2, s = m[a2], nm = f.properties.n || "";
      l.on("mouseover", () => l.setStyle({ weight:2, color:"#fff" })); l.on("mouseout", () => wLayer.resetStyle(l));
      l.bindPopup(() => s ? `<div class="pp"><b>${esc(emojiOf(a2))} ${esc(s.g.map(g => g.t).join(" · "))}</b><small>${s.d ? "déjà visité" : s.prio ? "en priorité" : "un jour, peut-être"}</small><p>${s.d} / ${s.n} envie${s.n > 1 ? "s" : ""} faite${s.d > 1 ? "s" : ""}</p><div class="pa"><button type="button" class="y" data-wg="${esc(s.g[0].id)}">Voir dans la liste</button></div></div>`
        : `<div class="pp"><b>${esc(emojiOf(a2))} ${esc(nm)}</b><small>pas encore sur la liste</small>${a2 ? `<input class="ppin" maxlength="160" placeholder="Une première envie (facultatif)"><div class="pa"><button type="button" class="y" data-wadd="${esc(a2)}" data-wn="${esc(nm)}" data-ws="prio">En priorité</button><button type="button" data-wadd="${esc(a2)}" data-wn="${esc(nm)}" data-ws="maybe">Un jour, peut-être</button></div>` : ""}</div>`); } }).addTo(wMap);
  const st = Object.values(m), been = st.filter(s => s.d).length, f = $("#xwFoot");
  if (f) f.innerHTML = `<span class="mleg"><i style="background:${COL.been}"></i>déjà visité</span><span class="mleg"><i style="background:${COL.prio}"></i>priorité</span><span class="mleg"><i style="background:${COL.maybe}"></i>un jour, peut-être</span><span class="wst"><b>${st.length}</b> pays sur la liste · <b>${been}</b> visité${been > 1 ? "s" : ""}</span>`;
}
async function openWorld(){
  const o = ov("xWorld", "xmap"), sh = o.querySelector(".xsheet");
  if (!sh.dataset.ready){ sh.dataset.ready = 1;
    sh.innerHTML = `<div class="xhead"><h2>Notre <em>carte du monde</em></h2><button type="button" class="xx" data-x="close" aria-label="Fermer">×</button></div><div id="xmapc" class="world"></div><div class="mfoot" id="xwFoot"></div>`;
    sh.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.x === "close"){ close(o); return; }
      if (b.dataset.wg){ close(o); const n = document.querySelector('section.group[data-g="' + CSS.escape(b.dataset.wg) + '"]'); if (n){ n.scrollIntoView({ behavior:"smooth", block:"start" }); n.classList.add("moved"); } }
      if (b.dataset.wadd){ const st = S(), id = "g" + Date.now().toString(36), pr = b.dataset.ws === "prio", inp = b.closest(".pp").querySelector(".ppin"), first = inp ? inp.value.trim().slice(0, 160) : "";
        st.customGroups.push({ id, t:b.dataset.wn, flag:emojiOf(b.dataset.wadd) }); st.status[id] = pr ? "prio" : "maybe";
        if (first) st.custom.push({ id:"c" + Date.now().toString(36), g:id, n:first, note:"", tags:[], place:"", price:"" });
        A().commit(); wMap.closePopup(); wDraw(); A().toast(b.dataset.wn + (pr ? " ajouté en priorité" : " ajouté à « un jour, peut-être »")); }
    }, true); }
  open(o);
  try { await worldData(); } catch(e){ $("#xmapc").textContent = "Impossible de charger la carte."; return; }
  if (!wMap){ wMap = L.map(sh.querySelector("#xmapc"), { worldCopyJump:true, minZoom:1, maxZoom:7, zoomSnap:.5, attributionControl:true }).setView([30, 20], 2);
    wMap.attributionControl.setPrefix(false); wMap.attributionControl.addAttribution("Natural Earth"); }
  setTimeout(() => { wMap.invalidateSize(); wDraw();
    const m = countryStatus(), lay = []; wLayer.eachLayer(l => { if (m[l.feature.properties.a2]) lay.push(l); });
    if (lay.length){ const b = L.featureGroup(lay).getBounds(); wMap.fitBounds(b.pad(.6), { maxZoom:4 }); } }, 60);
}

/* ---------- branchement ---------- */
X.initMore = c => {
  if (KIND === "paris"){ AV = avState(LOC.get("avant")); avLoad(); }
  if (c.countdown){ const d = document.createElement("div"); d.id = "xcd"; $("#haut").append(d); setTimeout(drawCd, 0); }
};
X.openMore = k => { if (k === "world") openWorld(); else if (k === "trip") openTrips(); };
/* ---------- « Avant que ça parte » : en haut, ce qu'on a choisi et qui a une date ;
   dessous, repliées, les annonces de la veille (liste « avant », remplie chaque jour) à ajouter si on veut ---------- */
const KIND = (window.CFG && CFG.listId) || "";
let AV = null, avTab = "now", avAll = false, avOpen = false, avBusy = false;
const AVK = { pop:["🛍","Pop-up"], expo:["🖼","Expo"], conv:["🎪","Convention"], concert:["🎵","Concert"], cine:["🎬","Séance"], food:["🍔","Collab"], cafe:["☕","Café"], even:["🎉","Événement"] };
const AVG = { pop:"Boutiques manga & Japon", food:"Boutiques manga & Japon", cafe:"Boutiques manga & Japon", expo:"Musées" };
const avIso = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const avGap = (a, b) => Math.round((new Date(b + "T12:00") - new Date(a + "T12:00")) / 864e5);
const avDay = s => { const d = new Date(s + "T12:00"), o = { day:"numeric", month:"long" }; if (d.getFullYear() !== new Date().getFullYear()) o.year = "numeric"; return d.toLocaleDateString("fr-FR", o).replace(/^1 /, "1er "); };
const avNorm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const avState = s => s && Array.isArray(s.L) ? { ...s, no: s.no && typeof s.no === "object" ? s.no : {} } : null;
const avLeft = (e, t) => { if (e.d > t){ const n = avGap(t, e.d); return n === 1 ? "Demain" : n <= 21 ? "Dans " + n + " jours" : (e.f && e.f !== e.d ? "Dès le " : "Le ") + avDay(e.d); }
  if (!e.f) return "Fin pas annoncée"; const n = avGap(t, e.f); return n === 0 ? "Dernier jour !" : n === 1 ? "Finit demain" : n <= 21 ? "Plus que " + n + " jours" : "Jusqu'au " + avDay(e.f); };
const avWhen = (e, t) => e.f && e.f < t ? "Terminé" : !e.f ? (e.d > t ? "À partir du " : "Depuis le ") + avDay(e.d) : e.f === e.d ? "Le " + avDay(e.d) : e.d > t ? "Du " + avDay(e.d) + " au " + avDay(e.f) : "Jusqu'au " + avDay(e.f);
const avMine = e => { const k = avNorm(e.n); return A().allItems().find(it => it.id === "av" + e.id || (k.length > 5 && avNorm(it.n) === k)); };
const AVM = ["janvier", "fevrier", "mars", "avril", "mai", "juin", "juillet", "aout", "septembre", "octobre", "novembre", "decembre"];
/* dates d'une fiche : tapées à la main, sinon celles de la veille (à jour si c'est prolongé), sinon les siennes, sinon « jusqu'au 3 janvier 2027 » dans la note */
X.dates = it => {
  if (it.dm) return it.d || it.f ? { d:it.d, f:it.f } : null;
  const k = avNorm(it.n), e = AV && AV.L.find(e => it.id === "av" + e.id || (k.length > 5 && avNorm(e.n) === k)); if (e) return { d:e.d, f:e.f, e };
  if (it.d || it.f) return { d:it.d, f:it.f };
  const m = /jusqu au (\d{1,2})(?:er)? ([a-z]+) (20\d\d)/.exec(avNorm(it.n + " " + it.note)), i = m ? AVM.indexOf(m[2]) : -1;
  return i < 0 || +m[1] < 1 || +m[1] > 31 ? null : { d:"", f:m[3] + "-" + String(i + 1).padStart(2, "0") + "-" + m[1].padStart(2, "0") };
};
X.when = it => { const w = X.dates(it); return w ? avWhen(w, avIso()) : ""; };
const avLink = u => /^https:\/\//.test(u || "") ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">Infos ↗</a>` : "";
const avPill = (e, t) => { const end = e.d > t ? e.d : e.f, n = end ? avGap(t, end) : 99; return `<span class="avd${e.d <= t && n <= 3 ? " hot" : n <= 14 ? " warm" : ""}">${avLeft(e, t)}</span>`; };
function avant(){
  if (KIND !== "paris") return; const t = avIso(), st = S();
  /* en cours : la fin la plus proche d'abord ; à venir : le début ; fin pas annoncée : comme si c'était dans un mois */
  const d30 = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10), key = w => w.d > t ? w.d : w.f || d30;
  const M = liveItems().filter(it => !st.done[it.id]).map(it => ({ it, w:X.dates(it) })).filter(x => x.w && !(x.w.f && x.w.f < t)).sort((a, b) => key(a.w) < key(b.w) ? -1 : key(a.w) > key(b.w) ? 1 : 0);
  const L = AV ? AV.L.filter(e => !AV.no[e.id] && !(e.f && e.f < t) && !avMine(e)) : [];
  let box = $("#avant"); if (!L.length && !M.length){ if (box) box.remove(); return; }
  if (!box){ box = document.createElement("section"); box.id = "avant"; box.setAttribute("aria-label", "Avant que ça parte"); $("#haut").append(box); box.addEventListener("click", avClick); }
  const mine = ({ it, w }) => { const e = w.e, k = AVK[e ? e.k : it.k]; return `<li class="avc" data-item="${esc(it.id)}"><div class="avt">${avPill(w, t)}</div>
      <div class="avk">${k ? k[1] : esc((A().groups().find(g => g.id === it.g) || {}).t)}</div><h3>${esc(it.n)}</h3>${it.note ? `<p class="avs avn">${esc(it.note)}</p>` : ""}<p class="avl">${avWhen(w, t)}${it.price ? " · " + esc(it.price) : ""}</p>
      <div class="ava"><button type="button" data-av="see">Voir la fiche</button>${avLink(e ? e.u : it.u)}</div></li>`; };
  const card = e => { const k = AVK[e.k] || AVK.even; return `<li class="avc sm" data-id="${esc(e.id)}"><div class="avt">${avPill(e, t)}<button type="button" class="x" data-av="no" aria-label="Ne plus proposer ${esc(e.n)}">×</button></div>
      <div class="avk">${k[1]}</div><h3>${esc(e.n)}</h3>${e.s ? `<p class="avs">${esc(e.s)}</p>` : ""}<p class="avl">${esc(e.l)}</p><p class="avl">${avWhen(e, t)}${e.p ? " · " + esc(e.p) : ""}</p>
      <div class="ava"><button type="button" class="avadd" data-av="add">Ajouter</button>${avLink(e.u)}</div></li>`; };
  let h = M.length ? `<h2>Avant que ça parte</h2><ul class="avrow" data-r="m">${M.map(mine).join("")}</ul>` : "", tab = "";
  if (L.length){
    h += `<div class="avh"><button type="button" class="avann" data-av="open" aria-expanded="${avOpen}">Annoncés à Paris <i>${L.length}</i><span aria-hidden="true">▾</span></button>`;
    if (avOpen){
      const now = L.filter(e => e.d <= t).sort((a, b) => (a.f || "9") < (b.f || "9") ? -1 : 1), soon = L.filter(e => e.d > t).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
      tab = !now.length ? "soon" : !soon.length ? "now" : avTab; const T = tab === "now" ? now : soon, near = avAll || tab === "now" ? T : T.filter((e, i) => i < 6 || avGap(t, e.d) <= 75), more = T.length - near.length;
      const b = (id, l, n) => n ? `<button type="button" data-av="${id}" aria-pressed="${tab === id}">${l} <i>${n}</i></button>` : "";
      h += `<div class="avtabs">${b("now", "En ce moment", now.length)}${b("soon", "Bientôt", soon.length)}</div></div><ul class="avrow" data-r="${tab}">${near.map(card).join("")}${more ? `<li class="avmore"><button type="button" data-av="all">Voir ${more} date${more > 1 ? "s" : ""} plus loin</button></li>` : ""}</ul>`;
    } else h += "</div>";
  }
  if (box._h === h) return; const pos = {}; box.querySelectorAll(".avrow").forEach(r => { pos[r.dataset.r] = r.scrollLeft; });
  box._h = h; box.innerHTML = h; box.querySelectorAll(".avrow").forEach(r => { r.scrollLeft = pos[r.dataset.r] || 0; });
}
function avClick(ev){
  const b = ev.target.closest("[data-av]"); if (!b) return; const k = b.dataset.av;
  if (k === "open"){ avOpen = !avOpen; avant(); const n = $("#avant .avann"); if (n) n.focus({ preventScroll:true }); return; }
  if (k === "now" || k === "soon"){ avTab = k; avant(); return; } if (k === "all"){ avAll = true; avant(); return; }
  if (k === "see"){ A().reveal(b.closest(".avc").dataset.item); return; }
  const e = AV && AV.L.find(x => x.id === b.closest(".avc").dataset.id); if (!e) return;
  if (k === "no") avHide(e, true);
  else if (k === "add"){ const G = A().groups().filter(g => !S().removedGroups[g.id]), g = G.find(x => x.id === (AVG[e.k] || "Dates à bloquer")) || G[0], id = "av" + e.id; if (!g || avMine(e)) return;
    const note = [e.l + ".", e.s && e.s.replace(/\.?$/, ".")].filter(Boolean).join(" ").slice(0, 400);
    S().custom.push({ id, g:g.id, n:e.n, note, tags: /^gratuit|entrée libre/i.test(e.p || "") ? ["free"] : /\d/.test(e.p || "") ? ["pay"] : [], place:"", price:e.p || "", d:e.d, f:e.f, u:e.u || "", k:e.k }); A().commit();
    if (S().custom.some(x => x.id === id)) A().toast("Ajouté dans « " + g.t + " »", () => { const s = S(); s.custom = s.custom.filter(x => x.id !== id); A().commit(); }); }
}
/* masquer : on repart toujours de la version fraîche, la liste est aussi remplie par la veille */
async function avHide(e, on){
  if (avBusy) return; avBusy = true;
  try { const r = await window.sb.from("lists").select("state").eq("id", "avant").maybeSingle(), s = !r.error && avState(r.data && r.data.state); if (!s) throw 0;
    if (on) s.no[e.id] = 1; else delete s.no[e.id]; const w = await window.sb.from("lists").upsert({ id:"avant", state:s }); if (w.error) throw 0;
    AV = s; LOC.set("avant", s); avant(); A().toast(on ? "Ne sera plus proposé" : "Remis", on ? () => avHide(e, false) : null);
  } catch(x) { A().toast("Pas enregistré, réessaie dans un instant."); }
  avBusy = false;
}
async function avLoad(){
  if (KIND !== "paris" || avBusy) return;
  try { const { data:{ session } } = await window.sb.auth.getSession(); if (!session) return;
    const { data, error } = await window.sb.from("lists").select("state").eq("id", "avant").maybeSingle(); if (error || avBusy) return;
    const n = avState(data && data.state); if (n && JSON.stringify(n) !== JSON.stringify(AV)){ AV = n; LOC.set("avant", AV); A().render(); } } catch(e) {}
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && AV) avLoad(); });
X.afterRender = () => { if (cfg().countdown) drawCd(); avant(); };
document.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.closest && e.target.closest(".cd")){ e.preventDefault(); openTrips(); } });
})();
