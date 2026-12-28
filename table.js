(() => {
"use strict";
const ID = "table", sb = window.sb, $ = s => document.querySelector(s);
const esc = UI.esc;
const flat = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const norm = s => ({ ...(s && typeof s === "object" ? s : {}), v:1, items:(s && Array.isArray(s.items) ? s.items : []).filter(x => x && x.id && x.n && (x.k === "r" || x.k === "c")) });
const copyOf = s => JSON.parse(JSON.stringify(s));

/* ---------- données ----------
   base = ce qui est dans la base ; ops = nos changements pas encore enregistrés, rejoués sur la version la plus fraîche */
let base = norm(null), state = base, ops = [], loaded = false, busy = false, timer = null, mode = "pending", me = "";
let tab = "r", view = "todo"; const vierge = () => ({ r:{ c:[], p:[] }, c:{ c:[], p:0, e:[], une:false } }); let F = vierge();
const replay = () => { state = norm(copyOf(base)); ops.forEach(f => f(state)); };
function badge(){ const b = $("#savestate"); if (!b) return;
  b.className = "etat" + ({ shared:"", error:" err", offline:" err" }[mode] ?? " att"); b.textContent = { cache:"Mise à jour…", pending:"Synchronisation…", saving:"Enregistrement…", shared:"À jour", error:"Pas enregistré : vérifie ta connexion", offline:"Hors ligne" + (LOC.day(ID) ? " · copie du " + LOC.day(ID) : "") }[mode]; }
function toast(msg, undo){ const t = $("#toast"); t.textContent = msg;
  if (undo){ const b = document.createElement("button"); b.type = "button"; b.textContent = "Annuler"; b.onclick = () => { t.classList.remove("on"); undo(); }; t.appendChild(b); }
  const d = document.querySelector("dialog[open]"); (d || document.body).appendChild(t); // visible aussi au-dessus d'une fenêtre
  t.classList.add("on"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("on"), undo ? 5000 : 3000); }
const blocked = () => { if (loaded) return false; toast(mode === "offline" ? "Hors ligne : modification impossible pour l'instant" : "Un instant, la page se met à jour"); return true; };
const sum = s => { const n = k => s.items.filter(x => x.k === k && !x.d).length, d = s.items.filter(x => x.d).length; return { done:d, total:s.items.length, r:n("r"), c:n("c") }; };
const keepCopy = () => { if (loaded) LOC.set(ID, { state }); };
function change(f){ if (blocked()) return false; ops.push(f); f(state); render(); mode = "saving"; badge(); clearTimeout(timer); timer = setTimeout(save, 120); return true; }
let ver = "", again = false;
async function save(){
  timer = null; if (!loaded || busy || !ops.length) return; busy = true; const n = ops.length; let bad = false;
  try { let next, ok = false;
    for (let i = 0; i < 6 && !ok; i++){ const r = await sb.from("lists").select("state,updated_at").eq("id", ID).maybeSingle(); if (r.error) throw r.error;
      next = norm(r.data && r.data.state); ops.slice(0, n).forEach(f => f(next)); const row = { state:next, summary:sum(next), updated_by:me };
      const w = r.data ? await sb.from("lists").update(row).eq("id", ID).eq("updated_at", r.data.updated_at).select("updated_at") : await sb.from("lists").upsert({ id:ID, ...row }); if (w.error) throw w.error;
      ok = !r.data || !!(w.data && w.data.length); if (w.data && w.data.length) ver = w.data[0].updated_at || ver; }
    if (!ok) throw 0;
    base = next; ops.splice(0, n); replay(); render(); keepCopy(); mode = "shared";
  } catch (e) { bad = true; mode = "error"; }
  busy = false; badge(); if (again && !bad) { again = false; relire().catch(() => {}); } if (ops.length && !bad) save(); else if (bad){ clearTimeout(timer); timer = setTimeout(save, 5000); }
}
const fresh = row => { if (ver && row.updated_at && row.updated_at < ver) return; ver = row.updated_at || ver; base = norm(row.state); replay(); render(); keepCopy(); };
const relire = async () => { const r = await sb.from("lists").select("state,updated_at").eq("id", ID).maybeSingle(); if (r.data && r.data.state) { if (busy) again = true; else fresh(r.data); } };
async function connect(){
  let s; try { s = await needAuth(); } catch (e) { if (e.message === "offline"){ mode = "offline"; badge(); LOC.retry(); } return; }
  me = s.user.email || ""; loadNames(sb);
  const { data, error } = await sb.from("lists").select("state,updated_at").eq("id", ID).maybeSingle();
  if (error){ mode = "offline"; badge(); LOC.retry(); return; }
  ver = (data && data.updated_at) || ""; base = norm(data && data.state); replay(); loaded = true; mode = "shared"; render(); badge(); keepCopy(); SCENE.start(sb, $("#scene"));
  const direct = UI.canal("list-" + ID).on("postgres_changes", { event:"*", schema:"public", table:"lists", filter:"id=eq." + ID }, p => { if (!p.new || !p.new.state) return; if (busy) again = true; else fresh(p.new); }); UI.ecouter(direct);
  document.addEventListener("visibilitychange", async () => { if (document.visibilityState === "hidden"){ save(); return; }
    if (ops.length){ save(); return; }
    relire().catch(() => {}); });
  addEventListener("online", save); addEventListener("pagehide", save);
}

/* ---------- photos ----------
   une ligne « photo:… » par image dans la base, gardée ensuite sur l'appareil (effacée à la déconnexion) */
const IM = new Map(), asked = new Set(), okIm = u => typeof u === "string" && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u);
const pkey = x => x.id + "@" + x.ph, purl = x => new URL("photo/" + encodeURIComponent(pkey(x)), location.href).href;
const im = x => { const p = x.ph && IM.get(pkey(x)); return p ? `<div class="im"><img src="${p.src}" alt=""></div>` : `<div class="im no" aria-hidden="true">${x.ph ? "" : esc(x.n.charAt(0))}</div>`; };
async function photos(){
  const L = state.items.filter(x => x.ph && !asked.has(pkey(x))).sort((a, b) => (b.k === tab) - (a.k === tab)); if (!L.length) return; L.forEach(x => asked.add(pkey(x)));
  let box = null; try { box = await caches.open("pandora-photos"); } catch (e) {}
  const miss = []; for (const x of L){ let p = null; try { const h = box && await box.match(purl(x)); p = h && await h.json(); } catch (e) {} if (p && okIm(p.src)) IM.set(pkey(x), p); else miss.push(x); }
  if (miss.length < L.length) render();
  for (let i = 0; i < miss.length; i += 6){ const G = miss.slice(i, i + 6), { data, error } = await sb.from("lists").select("id,state").in("id", G.map(x => "photo:" + x.id));
    if (error){ miss.slice(i).forEach(x => asked.delete(pkey(x))); return; }
    G.forEach(x => { const row = (data || []).find(y => y.id === "photo:" + x.id), p = row && row.state; if (!p || !okIm(p.src)) return; IM.set(pkey(x), p); if (box) box.put(purl(x), new Response(JSON.stringify(p))).catch(() => {}); });
    render(); }
}
/* photo choisie sur l'appareil : réduite, et sans les infos cachées (lieu, date) */
async function shrink(file){ const u = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(file); }), i = new Image(); i.src = u; await i.decode(); const k = Math.min(1, 900 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(i.naturalWidth * k)); c.height = Math.max(1, Math.round(i.naturalHeight * k)); c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", .8); }

/* ---------- affichage ---------- */
const PR = { 1:"€", 2:"€€", 3:"€€€" }, CUI = ["Corée", "Japon", "Italie", "France", "Bretagne", "Moyen-Orient", "Inde", "Mexique", "États-Unis", "Royaume-Uni", "Dessert", "Autre"];
const get = id => state.items.find(x => x.id === id), noun = (k, n) => (k === "r" ? "resto" : "recette") + (n > 1 ? "s" : "");
const EQ = ["Airfryer", "Four", "Micro-ondes", "Gaufrier", "Grille-pain", "Appareil à raclette", "Blender", "Fouet électrique", "1 plaque", "2 plaques", "Sans cuisson"], eqs = x => (Array.isArray(x.eq) ? x.eq : []).filter(e => EQ.includes(e));
const meta = x => [x.c, x.k === "r" ? x.q : x.mn ? x.mn + " min" : "", x.k === "r" ? PR[x.p] : ""].filter(Boolean).join(" · ");
/* filtres : plusieurs choix à la fois (€ et €€, Corée et Japon…) ; sauf = un filtre à ignorer, pour compter ce que chaque choix donnerait */
const fits = (x, sauf) => { const f = F[tab]; return x.k === tab && (sauf === "c" || !f.c.length || f.c.includes(x.c)) && (tab === "r" ? sauf === "p" || !f.p.length || f.p.includes(x.p) : (!f.p || (x.mn && x.mn <= f.p)) && (sauf === "e" || !f.e.length || f.e.some(e => eqs(x).includes(e))) && (!f.une || !eqs(x).includes("2 plaques"))); };
const filtre = () => { const f = F[tab]; return [...f.c, ...(tab === "r" ? f.p.map(p => PR[p]) : [f.p ? f.p + " min max" : "", ...f.e, f.une ? "1 plaque max" : ""])].filter(Boolean); };
const srt = L => L.sort((a, b) => view === "done" ? String(b.d).localeCompare(String(a.d)) : a.n.localeCompare(b.n, "fr"));
function render(){
  document.querySelectorAll(".tabs button").forEach(b => b.setAttribute("aria-selected", b.dataset.k === tab));
  const all = state.items.filter(x => x.k === tab), cs = [...new Set(all.map(x => x.c).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr"));
  F[tab].c = F[tab].c.filter(c => cs.includes(c));
  const puce = (b, t, L) => { b.innerHTML = L.length ? `<b>${esc(L.length > 2 ? L.length + " choix" : L.join(", "))}</b>` : t; b.setAttribute("aria-label", t + (L.length ? " : " + L.join(", ") : "")); b.classList.toggle("oui", !!L.length); };
  const act0 = document.activeElement, fpv = act0 && act0.closest && act0.closest("#fp") ? act0.dataset.p : null;
  const hp = (tab === "r" ? [1, 2, 3].map(v => [v, PR[v], F.r.p.includes(v)]) : [20, 30, 45].map(v => [v, v + " min", F.c.p === v])).map(([v, t, on]) => `<button type="button" class="chx" data-p="${v}" aria-pressed="${on}"${tab === "c" ? ` aria-label="${v} minutes maximum"` : ""}>${t}</button>`).join("");
  $("#fp").setAttribute("aria-label", tab === "r" ? "Prix" : "Temps maximum"); if ($("#fp")._h !== hp){ $("#fp")._h = hp; $("#fp").innerHTML = hp; if (fpv) { const b = $(`#fp [data-p="${fpv}"]`); if (b) b.focus({ preventScroll:true }); } }
  puce($("#fc"), "Cuisine", F[tab].c); $("#fe").hidden = tab === "r"; puce($("#fe"), "Appareil", [...F.c.e, ...(F.c.une ? ["1 plaque max"] : [])]); $("#raz").hidden = !filtre().length; $("#quoi").hidden = tab !== "c";
  const q = flat($("#q").value.trim()), hit = all.filter(x => fits(x) && (!q || flat([x.n, x.c, x.q, x.t, ...eqs(x), ...(x.ing || [])].join(" ")).includes(q)));
  const todo = hit.filter(x => !x.d), done = hit.filter(x => x.d), L = srt(view === "done" ? done : todo);
  $('#seg [data-v=todo]').innerHTML = `À tester<span class="vc">${todo.length}</span>`; $('#seg [data-v=done]').innerHTML = `${tab === "r" ? "Testés" : "Testées"}<span class="vc">${done.length}</span>`;
  const R = state.items.filter(x => !x.d), nr = R.filter(x => x.k === "r").length, nc = R.length - nr; $("#compte").innerHTML = `<b>${nr}</b> resto${nr > 1 ? "s" : ""} et <b>${nc}</b> recette${nc > 1 ? "s" : ""} à tester`;
  document.querySelectorAll("#seg button").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === view));
  $("#draw span").textContent = tab === "r" ? "On va où ?" : "On cuisine quoi ?";
  const act = document.activeElement, fid = act && act.closest && act.closest(".it") ? [act.closest(".it").dataset.id, act.className] : null;
  const h = L.map(x => `<li class="it" data-id="${esc(x.id)}"><button type="button" class="op">${im(x)}<b>${esc(x.n)}</b><small>${esc(meta(x))}</small></button><button type="button" class="ck" aria-pressed="${!!x.d}" aria-label="${esc(x.n)} : ${x.d ? "déjà testé" : "marquer comme testé"}"><i></i></button></li>`).join(""); if (h !== $("#list")._h) { $("#list")._h = h; $("#list").innerHTML = h; }
  if (fid){ const n = [...document.querySelectorAll(".it")].find(e => e.dataset.id === fid[0]); if (n) n.querySelector("." + fid[1]).focus({ preventScroll:true }); }
  /* idée du jour : la même pour vous deux, change chaque jour */
  const J = state.items.filter(x => x.k === tab && !x.d).sort((a, b) => a.id < b.id ? -1 : 1), day = Math.floor((new Date(today() + "T12:00") - new Date("2026-01-01T12:00")) / 864e5 + .5), jo = J[((day * 7) % J.length + J.length) % J.length], jb = $("#jour");
  jb.hidden = !jo || !!q || view === "done" || hit.length !== all.length; if (jo && jb._k !== pkey(jo) + IM.has(pkey(jo)) + jo.n){ jb._k = pkey(jo) + IM.has(pkey(jo)) + jo.n; jb.dataset.id = jo.id; jb.innerHTML = `${im(jo)}<div><small>${tab === "r" ? "Le resto du jour" : "La recette du jour"}</small><b>${esc(jo.n)}</b><span>${esc(meta(jo))}</span></div>`; }
  photos().catch(() => {});
  const v = $("#vide"); v.hidden = !!L.length; if (!L.length) v.textContent = !loaded && !state.items.length ? "Chargement…" : hit.length !== all.length || q ? "Rien ne correspond à ces filtres." : view === "done" ? "Rien de testé pour l'instant." : "Tout est testé. Ajoutez une nouvelle idée !";
}
const shut = d => { if ($("#toast").parentNode === d) document.body.appendChild($("#toast")); if (d.open) d.close(); };
const show = (d, html) => { d.innerHTML = '<div class="sheet"><button type="button" class="x" data-x aria-label="Fermer">×</button>' + html + "</div>"; if (!d.open) d.showModal(); };
document.querySelectorAll("dialog").forEach(d => { d.addEventListener("click", e => { if ((e.target === d && d.id !== "dEdit") || e.target.closest("[data-x]")) shut(d); }); d.addEventListener("close", () => { if ($("#toast").parentNode === d) document.body.appendChild($("#toast")); }); });

function tick(id){ const x = get(id); if (!x) return false; const old = x.d || "", nd = old ? "" : today();
  const put = v => s => { const y = s.items.find(z => z.id === id); if (y){ if (v) y.d = v; else delete y.d; } };
  if (!change(put(nd))) return false; if (nd) UI.fait((x.k === "r" ? "a coché le resto « " : "a coché la recette « ") + x.n + " »"); toast(nd ? "C'est noté !" : "Remis dans la liste à tester", () => change(put(old))); return true; }

const https = u => /^https:\/\//i.test(u || "") ? u : "";
function see(id){ const x = get(id); if (!x) return; const d = $("#dSee"), L = https(x.u), when = x.d && /^\d{4}-\d\d-\d\d$/.test(x.d) ? new Date(x.d + "T12:00").toLocaleDateString("fr-FR", { day:"numeric", month:"long", year:"numeric" }) : "";
  const P = x.ph && IM.get(pkey(x)), men = https(x.m);
  show(d, `${P ? `<div class="phot">${im(x)}${P.by ? `<p>${P.ill ? "Photo d'illustration. " : ""}Photo : ${https(P.u) ? `<a href="${esc(P.u)}" target="_blank" rel="noopener noreferrer">${esc(P.by)}</a>` : esc(P.by)}</p>` : ""}</div>` : ""}<h2 id="seeT">${esc(x.n)}</h2><p class="meta">${esc([meta(x), ...eqs(x)].join(" · "))}</p>${x.t ? `<p>${esc(x.t)}</p>` : ""}${when ? `<p>${x.k === "r" ? "Testé" : "Faite"} le ${when}.</p>` : ""}
    ${x.k === "r" ? `${x.a ? `<p>${esc(x.a)}</p>` : ""}<div class="lk">${men ? `<a class="menu" href="${esc(men)}" target="_blank" rel="noopener noreferrer">Voir le menu</a>` : ""}<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(x.n + " " + (x.a || x.q || "") + (/paris/i.test(x.a || "") ? "" : " Paris"))}" target="_blank" rel="noopener noreferrer">Voir sur le plan</a>${L ? `<a href="${esc(L)}" target="_blank" rel="noopener noreferrer">Ouvrir le site</a>` : ""}</div>` :
    `<div class="cols"><div>${(x.ing || []).length ? `<h3>Ingrédients</h3><ul class="ing">${x.ing.map(i => `<li><label><input type="checkbox"><span>${esc(i)}</span></label></li>`).join("")}</ul>` : ""}</div><div>${(x.st || []).length ? `<h3>Préparation</h3><ol class="stp">${x.st.map(i => `<li>${esc(i)}</li>`).join("")}</ol>` : ""}</div></div>${L ? `<div class="lk"><a href="${esc(L)}" target="_blank" rel="noopener noreferrer">Ouvrir la recette</a></div>` : ""}`}
    <div class="row"><button type="button" class="bt fort" data-tick>${x.d ? "Remettre à tester" : x.k === "r" ? "On y est allés" : "On l'a faite"}</button><button type="button" class="bt" data-edit>Modifier</button></div>`);
  d.querySelector("[data-tick]").onclick = () => { if (blocked()) return; shut(d); tick(id); };
  d.querySelector("[data-edit]").onclick = () => { if (blocked()) return; shut(d); edit(id); };
}
function edit(id, nom){ const x = id ? get(id) : null, k = x ? x.k : tab, r = k === "r", d = $("#dEdit"), v = x || (nom && typeof nom === "object" ? { ...nom, c:CUI.find(c => flat(c) === flat(nom.c)) || state.items.map(i => i.c).find(c => c && flat(c) === flat(nom.c)) || "Autre" } : { n:nom || "" }), cs = [...new Set([...CUI, ...state.items.map(i => i.c).filter(Boolean)])];
  show(d, `<h2 id="edT">${x ? "Modifier" : r ? "Nouveau resto" : "Nouvelle recette"}</h2><form novalidate>
    <div class="pic"><div class="im"></div><div><label class="bt">Choisir une photo<input type="file" accept="image/*" name="photo"></label></div></div>
    <label>Nom<input type="text" name="n" maxlength="90" value="${esc(v.n)}"></label>
    <div class="two"><label>Cuisine<select name="c">${cs.map(c => `<option${c === (v.c || "Autre") ? " selected" : ""}>${esc(c)}</option>`).join("")}</select></label>
    ${r ? `<label>Prix<select name="p"><option value="">Je ne sais pas</option>${[1, 2, 3].map(p => `<option value="${p}"${v.p === p ? " selected" : ""}>${PR[p]}</option>`).join("")}</select></label>` : `<label>Temps (min)<input type="number" name="mn" min="1" max="999" inputmode="numeric" value="${esc(v.mn)}"></label>`}</div>
    ${r ? `<div class="two"><label>Quartier<input type="text" name="q" maxlength="40" value="${esc(v.q)}" placeholder="3e"></label><label>Adresse<input type="text" name="a" maxlength="140" value="${esc(v.a)}"></label></div>` : `<label>Ingrédients pour 2, un par ligne<textarea name="ing" rows="5">${esc((v.ing || []).join("\n"))}</textarea></label><label>Étapes, une par ligne<textarea name="st" rows="5">${esc((v.st || []).join("\n"))}</textarea></label>`}
    ${r ? `<label>Lien vers le menu<input type="url" name="m" maxlength="400" value="${esc(v.m)}" placeholder="https://"></label>` : `<fieldset><legend>Appareils</legend><div>${EQ.map(q => `<label class="chk"><input type="checkbox" name="eq" value="${q}"${eqs(v).includes(q) ? " checked" : ""}>${q}</label>`).join("")}</div></fieldset>`}
    <label>Petit mot<textarea name="t" maxlength="400" rows="2">${esc(v.t)}</textarea></label>
    <label>${r ? "Site" : "Lien vers la recette"}<input type="url" name="u" maxlength="400" value="${esc(v.u)}" placeholder="https://"></label>
    <p class="err" role="alert"></p><div class="row"><button type="submit" class="bt fort">${x ? "Enregistrer" : "Ajouter"}</button>${x ? '<span class="sp"></span><button type="button" class="bt" data-del>Supprimer</button>' : ""}</div></form>`);
  const f = d.querySelector("form"), err = (m, el) => { d.querySelector(".err").textContent = m; el.focus(); }, E = n => f.elements.namedItem(n), lines = n => E(n).value.split("\n").map(s => s.trim()).filter(Boolean).slice(0, 60);
  if (!x) E("n").focus();
  let pic = ""; const box = d.querySelector(".pic .im"); if (x && x.ph && IM.get(pkey(x))) box.outerHTML = im(x);
  E("photo").onchange = async e => { const fi = e.target.files[0]; if (!fi) return; try { pic = await shrink(fi); d.querySelector(".pic .im").outerHTML = `<div class="im"><img src="${pic}" alt=""></div>`; d.querySelector(".err").textContent = ""; } catch (z) { pic = ""; err("Cette image ne s'ouvre pas, essaie-en une autre.", E("photo")); } };
  f.onsubmit = async e => { e.preventDefault(); if (blocked()) return; const n = E("n").value.trim(); if (!n) return err("Donne un nom.", E("n"));
    if (state.items.some(i => i.k === k && i.id !== id && flat(i.n) === flat(n))) return err("Déjà dans la liste.", E("n"));
    const web = {}; for (const w of r ? ["m", "u"] : ["u"]){ let u = E(w).value.trim(); if (u && !/^[a-z][a-z0-9+.-]*:/i.test(u)) u = "https://" + u; u = u.replace(/^http:/i, "https:");
      if (u) try { if (new URL(u).protocol !== "https:") throw 0; } catch (z) { return err("Ce lien n'est pas valable.", E(w)); } web[w] = u; }
    const o = { n, c:E("c").value, t:E("t").value.trim(), ...web };
    if (r) Object.assign(o, { p:+E("p").value || 0, q:E("q").value.trim(), a:E("a").value.trim() }); else { const m = Math.round(+E("mn").value); Object.assign(o, { mn:m > 0 && m < 1000 ? m : 0, ing:lines("ing"), st:lines("st"), eq:[...f.querySelectorAll("[name=eq]:checked")].map(i => i.value) }); }
    const nid = id || "t" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    if (pic){ const b = f.querySelector("[type=submit]"); b.disabled = true; const w = await sb.from("lists").upsert({ id:"photo:" + nid, state:{ src:pic }, updated_by:me }); b.disabled = false; if (w.error) return err("La photo n'est pas partie, réessaie.", b); if (!d.open) return;
      o.ph = Date.now().toString(36); IM.set(nid + "@" + o.ph, { src:pic }); }
    if (!change(s => { let y = s.items.find(z => z.id === nid); if (!y){ if (id) return; y = { id:nid, k }; s.items.push(y); } Object.assign(y, o); })) return;
    shut(d); if (!x) UI.fait((r ? "a ajouté le resto « " : "a ajouté la recette « ") + n + " »"); toast(x ? "Modifié" : "Ajouté !"); };
  const del = d.querySelector("[data-del]"); if (del) del.onclick = () => { const old = copyOf(get(id) || x); if (!change(s => { s.items = s.items.filter(z => z.id !== id); })) return; shut(d);
    toast("Supprimé", () => change(s => { if (!s.items.some(z => z.id === id)) s.items.push(copyOf(old)); })); };
}

/* ---------- tirage au sort ---------- */
let last = "", spin = null;
function draw(){ const d = $("#dDraw"), k = tab; let all = false, cur = "";
  const f = filtre().join(", ");
  show(d, `<h2 id="drT">${k === "r" ? "On va où ?" : "On cuisine quoi ?"}</h2><p class="sub"></p><div class="ard" aria-live="polite"><div class="ap"></div><b></b><small></small></div>
    <label class="chk"><input type="checkbox"><span>Avec ce qu'on a déjà testé</span></label><div class="row"><button type="button" class="bt fort" data-ok>${k === "r" ? "On y va" : "On la fait"}</button><button type="button" class="bt" data-re>Un autre</button></div>`);
  const A = d.querySelector(".ard"), B = A.querySelector("b"), M = A.querySelector("small"), ok = d.querySelector("[data-ok]"), re = d.querySelector("[data-re]");
  const pool = () => state.items.filter(x => fits(x) && (all || !x.d));
  function go(){ clearInterval(spin); const P = pool(); cur = ""; A.classList.remove("fini"); A.querySelector(".ap").innerHTML = ""; d.querySelector(".sub").textContent = P.length + " " + noun(k, P.length) + (f ? " · " + f : "");
    ok.disabled = true; re.hidden = P.length < 2; ok.hidden = !P.length;
    if (!P.length){ B.textContent = "Rien à tirer"; M.textContent = "Change les filtres ou ajoute une idée."; return; }
    const C = P.length > 1 ? P.filter(x => x.id !== last) : P, w = C[Math.floor(Math.random() * C.length)];
    const end = () => { clearInterval(spin); last = cur = w.id; B.textContent = w.n; M.textContent = meta(w); A.querySelector(".ap").innerHTML = w.ph ? im(w) : ""; A.classList.add("fini"); ok.disabled = false; };
    if (P.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return end();
    let i = 0; A.setAttribute("aria-busy", "true"); spin = setInterval(() => { if (++i > 11){ A.removeAttribute("aria-busy"); return end(); } B.textContent = P[Math.floor(Math.random() * P.length)].n; M.textContent = "\u00a0"; }, 75); }
  d.querySelector(".chk input").onchange = e => { all = e.target.checked; go(); }; re.onclick = go; ok.onclick = () => { if (!cur) return; shut(d); see(cur); };
  d.addEventListener("close", () => clearInterval(spin), { once:true }); go();
}

/* ---------- « On a quoi ? » : nos recettes possibles avec ce qu'il y a dans la cuisine, puis Claude pour les idées neuves ---------- */
const BASES = ["sel", "poivre", "eau", "huile", "sucre"], plat = s => flat(s).replace(/œ/g, "oe").replace(/[’']/g, " ").replace(/[^a-z0-9%/ ]+/g, " "), rad = m => m.length > 3 ? m.replace(/(x|s)$/, "") : m, mots = s => plat(s).split(/\s+/).filter(Boolean).map(rad);
/* « 2 c. à soupe de gochujang (pâte de piment) » donne « gochujang » */
const nomIng = s => String(s).replace(/\(.*?\)/g, "").split(/,| ou | et /)[0].replace(/^[\d\s,./½¼à%-]+/, "").replace(/^(kg|g|ml|cl|dl|l|litres?|c\. à (soupe|café)|pincées?|gousses?|tranches?|sachets?|cubes?|portions?|morceaux?|pavés?|filets?|disques?|côtes?|hauts de cuisse|pousses|feuilles?|jaunes?|blancs?)(?![\wà-ÿœ])\s*/i, "").replace(/^(de la |de l[’']|du |des |de |d[’'])/i, "").replace(/^(petite?s?|gros(se)?s?|grande?s?|belles?|beaux?) /i, "").replace(/^(filets?|tranches?|pousses|hauts de cuisse|blanc|pâte|poitrine) (de |d[’'])/i, m => /^pâte/i.test(m) ? m : "").replace(/ (nature|râpé|haché|en .*|sans .*|très .*|bien .*|entière.*|liquide.*|mous?|chaud|froid|noirs?|à .*|pour .*|de la veille|fines?)$/i, "").trim();
const a1 = (ing, dispo) => { const M = mots(ing); return dispo.some(d => { const D = mots(d); return D.length && D.every(m => M.includes(m)); }); };
function quoi(){ const d = $("#dQuoi"), G = LOC.get("frigo") || {}; let J = Array.isArray(G.j) ? G.j.filter(x => typeof x === "string") : [], T = +G.t || 0;
  const freq = new Map(); state.items.filter(x => x.k === "c").forEach(x => (x.ing || []).forEach(i => { const n = nomIng(i), c = mots(n).join(" "); if (!c || n.length > 24 || BASES.some(b => c.startsWith(b))) return; const o = freq.get(c) || { n:n.toLowerCase(), k:0 }; o.k++; freq.set(c, o); }));
  const usuels = [...freq.values()].sort((a, b) => b.k - a.k || a.n.localeCompare(b.n, "fr")).map(x => x.n).slice(0, 22);
  show(d, `<h2 id="quT">On a quoi ?</h2><p class="sub">Touche ce que vous avez, ou écris-le. Sel, poivre, huile et sucre sont déjà comptés.</p>
    <form class="qf" novalidate><label class="champ"><input type="text" autocomplete="off" enterkeyhint="done" placeholder="courgette, saumon, feta…" aria-label="Un ingrédient"></label><button type="submit" class="bt">Ajouter</button></form><div class="qi" role="group" aria-label="Ingrédients"></div>
    <div class="qt" role="group" aria-label="Temps maximum">${[[20, "20 min"], [30, "30 min"], [45, "45 min"], [0, "Peu importe"]].map(([v, t]) => `<button type="button" class="chx" data-t="${v}">${t}</button>`).join("")}</div>
    <h3 class="qr"></h3><ul class="ql"></ul>
    <div class="qc"><b>Pas d’idée qui plaît ?</b><p>Claude peut inventer une recette avec ces ingrédients. La question est déjà écrite et copiée.</p><div class="row"><button type="button" class="bt fort" data-claude>Demander à Claude</button><button type="button" class="bt" data-coller>Coller sa recette</button></div></div>`);
  const inp = d.querySelector(".qf input"), garde = () => LOC.set("frigo", { j:J, t:T });
  const dessin = () => { const cle = new Set(J.map(x => mots(x).join(" ")));
    d.querySelector(".qi").innerHTML = J.map(x => `<button type="button" class="chx" aria-pressed="true" data-i="${esc(x)}">${esc(x)}</button>`).join("") + usuels.filter(x => !cle.has(mots(x).join(" "))).map(x => `<button type="button" class="chx" aria-pressed="false" data-i="${esc(x)}">${esc(x)}</button>`).join("");
    d.querySelectorAll("[data-t]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.t === T));
    const poids = j => 1 / Math.sqrt(state.items.filter(x => x.k === "c" && (x.ing || []).some(i => a1(i, [j]))).length || 1);
    const L = state.items.filter(x => x.k === "c" && (x.ing || []).length && (!T || (x.mn && x.mn <= T))).map(x => { const I = x.ing.filter(i => !/facultatif/i.test(i) && !BASES.some(b => mots(nomIng(i))[0] === b && !/sesame/.test(flat(i)))), non = I.filter(i => !a1(i, J)), ai = I.filter(i => !non.includes(i)); /* un ingrédient rare (poulet) compte plus qu'un ingrédient partout (œufs) ; les desserts passent après */
      return { x, non, oui:ai.length, s:(non.length ? 0 : 5) + J.reduce((n, j) => n + (ai.some(i => a1(i, [j])) ? poids(j) : 0), 0) - non.length * .05 - (x.c === "Dessert" && non.length ? .6 : 0) }; }).filter(o => o.oui).sort((a, b) => b.s - a.s).slice(0, 6);
    d.querySelector(".qr").textContent = !J.length ? "" : L.length ? "Dans vos recettes" : "Aucune de vos recettes ne correspond" + (T ? " en " + T + " min." : ".");
    d.querySelector(".ql").innerHTML = J.length ? L.map(({ x, non }) => `<li><button type="button" data-see="${esc(x.id)}">${im(x)}<span><b>${esc(x.n)}</b><small>${x.mn ? x.mn + " min · " : ""}${non.length ? "Il manque : " + esc(non.map(i => nomIng(i).toLowerCase()).slice(0, 4).join(", ")) + (non.length > 4 ? " et " + (non.length - 4) + " autre" + (non.length > 5 ? "s" : "") : "") : "Vous avez tout"}</small></span></button></li>`).join("") : ""; };
  const ajoute = s => { s.split(/[,;\n]+/).map(x => x.trim().toLowerCase().slice(0, 30)).filter(Boolean).forEach(x => { if (!J.some(y => mots(y).join(" ") === mots(x).join(" ")) && mots(x).length) J.push(x); }); J = J.slice(0, 40); garde(); dessin(); };
  d.querySelector(".qf").onsubmit = e => { e.preventDefault(); if (inp.value.trim()) ajoute(inp.value); inp.value = ""; inp.focus(); };
  const demande = () => { const e = [...new Set(state.items.flatMap(eqs))].filter(q => !/plaque|cuisson/i.test(q)).join(", ").toLowerCase(); return `Propose-moi une recette pour 2 personnes${T ? " en " + T + " minutes maximum" : ""}, pour ce soir.\nOn a : ${J.length ? J.join(", ") : "(à compléter)"}. On a aussi sel, poivre, huile et sucre. Tu peux ajouter un ou deux ingrédients faciles à trouver, en le disant.\nPour cuisiner : ${e ? e + ", " : ""}et 2 plaques, une petite et une grande (jamais plus de 2 feux en même temps).\n\nRéponds exactement sous cette forme, sans rien avant ni après :\nNom : …\nCuisine : …\nTemps : … min\nIngrédients :\n- quantité et ingrédient\nÉtapes :\n1. étape courte`; };
  d.onclick = async e => { const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.i != null){ const c = mots(b.dataset.i).join(" "); if (b.getAttribute("aria-pressed") === "true"){ J = J.filter(x => mots(x).join(" ") !== c); garde(); dessin(); } else ajoute(b.dataset.i); }
    else if (b.dataset.t){ T = +b.dataset.t; garde(); dessin(); } else if (b.dataset.see){ shut(d); see(b.dataset.see); }
    else if (b.hasAttribute("data-claude")){ const t = demande(); try { navigator.clipboard.writeText(t).catch(() => {}); } catch (x) {} window.open("https://claude.ai/new?q=" + encodeURIComponent(t), "_blank", "noopener"); toast("Question copiée : colle-la si elle n’apparaît pas"); }
    else if (b.hasAttribute("data-coller")){ if (blocked()) return; shut(d); coller(); } };
  dessin(); }
/* réponse de Claude (ou n'importe quelle recette écrite de la même façon) : lue ligne par ligne, puis relue dans le formulaire avant d'ajouter */
function lireRecette(t){ const o = { ing:[], st:[] }; let z = ""; String(t).replace(/[*#_`]+/g, "").split(/\r?\n/).map(s => s.trim()).filter(Boolean).forEach(l => { const m = /^(nom|titre|recette|cuisine|temps|dur[ée]e|ingr[ée]dients|[ée]tapes|pr[ée]paration|instructions)\b[^:]*:?\s*(.*)$/i.exec(l), k = m && (l.includes(":") || !m[2]) ? flat(m[1]) : "";
    if (/^(nom|titre|recette)$/.test(k)){ o.n = m[2]; z = ""; } else if (k === "cuisine"){ o.c = m[2]; z = ""; } else if (/^(temps|duree)$/.test(k)){ const h = /(\d+)\s*h/.exec(m[2]), n = /(\d+)\s*(?:m|$)/.exec(m[2].replace(/\d+\s*h/, "")); o.mn = (h ? +h[1] * 60 : 0) + (n ? +n[1] : 0); z = ""; } else if (k === "ingredients") z = "ing"; else if (/^(etapes|preparation|instructions)$/.test(k)) z = "st";
    else if (z) o[z].push(l.replace(/^([-•–]|\d+[.)])\s*/, "").slice(0, 300)); else if (!o.n) o.n = l; }); return o.n && (o.ing.length || o.st.length) ? { ...o, n:o.n.slice(0, 90), ing:o.ing.slice(0, 60), st:o.st.slice(0, 60) } : null; }
function coller(){ const d = $("#dQuoi"); show(d, `<h2 id="quT">Coller une recette</h2><p class="sub">Copie la réponse de Claude et colle-la ici. Tu pourras tout relire avant d’ajouter.</p><form novalidate><label>Recette<textarea rows="11" placeholder="Nom : …"></textarea></label><p class="err" role="alert"></p><div class="row"><button type="submit" class="bt fort">Lire la recette</button><button type="button" class="bt" data-x>Annuler</button></div></form>`); d.onclick = null;
  const a = d.querySelector("textarea"); a.focus(); d.querySelector("form").onsubmit = e => { e.preventDefault(); const o = lireRecette(a.value); if (!o){ d.querySelector(".err").textContent = "Je ne reconnais pas de recette : il faut au moins un nom et des ingrédients."; a.focus(); return; } shut(d); if (tab !== "c") vers("c"); edit(null, o); }; }

/* ---------- démarrage ---------- */
document.querySelector(".tabs").onclick = e => { const b = e.target.closest("[data-k]"); if (b && b.dataset.k !== tab){ tab = b.dataset.k; view = "todo"; $("#q").value = ""; try { sessionStorage.setItem("pandora:table", tab); } catch (x) {} render(); } };
$("#seg").onclick = e => { const b = e.target.closest("[data-v]"); if (b){ view = b.dataset.v; render(); } };
$("#q").oninput = render;
$("#fp").onclick = e => { const b = e.target.closest("[data-p]"); if (!b) return; const v = +b.dataset.p; if (tab === "r") F.r.p = F.r.p.includes(v) ? F.r.p.filter(x => x !== v) : [...F.r.p, v].sort(); else F.c.p = F.c.p === v ? 0 : v; render(); };
const compte = (sauf, f) => state.items.filter(x => fits(x, sauf) && !!x.d === (view === "done") && f(x)).length;
$("#fc").onclick = e => UI.cocher(e.currentTarget, () => [...new Set(state.items.filter(x => x.k === tab).map(x => x.c).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr")).map(c => [c, c, compte("c", x => x.c === c)]), () => F[tab].c, L => { F[tab].c = L; render(); });
$("#fe").onclick = e => UI.cocher(e.currentTarget, () => [...EQ.filter(q => !/plaque/.test(q) && state.items.some(x => eqs(x).includes(q))).map(q => [q, q, compte("e", x => eqs(x).includes(q))]), ["1p", "1 plaque max", compte("", x => !eqs(x).includes("2 plaques"))]], () => [...F.c.e, ...(F.c.une ? ["1p"] : [])], L => { F.c.une = L.includes("1p"); F.c.e = L.filter(x => x !== "1p"); render(); });
$("#raz").onclick = () => { F[tab] = vierge()[tab]; render(); $("#fc").focus(); }; $("#quoi").onclick = () => quoi();
$("#jour").onclick = e => see(e.currentTarget.dataset.id);
$("#draw").onclick = draw; $("#add").onclick = () => { if (!blocked()) edit(null); };
$("#list").onclick = e => { const li = e.target.closest(".it"); if (!li) return; if (e.target.closest(".ck")) tick(li.dataset.id); else if (e.target.closest(".op")) see(li.dataset.id); };
$("#logoutBtn").onclick = async () => { await sb.auth.signOut(); location.replace("./"); };
try { if (sessionStorage.getItem("pandora:table") === "c") tab = "c"; } catch (e) {}
if (!sb || !LOC.uid()) { if (sb) needAuth().catch(() => {}); return; }
const c = LOC.get(ID); if (c && c.state){ base = norm(c.state); replay(); mode = "cache"; } quickNames();
render(); badge(); LOC.start(sb); connect();
const vers = k => { tab = k; view = "todo"; $("#q").value = ""; F = vierge(); render(); };
UI.pret(g => { let n = 0; const go = () => { const x = g.id && get(g.id); if (g.id ? !x && !loaded : g.n ? !loaded : !state.items.length){ if (n++ < 80) setTimeout(go, 100); return; }
  if (x){ vers(x.k); if (x.d) view = "done"; render(); see(x.id); } else if (g.a === "r" || g.a === "c"){ vers(g.a); draw(); } else if (g.n){ vers(g.k === "c" ? "c" : "r"); edit(null, g.n); } }; go(); });
})();
