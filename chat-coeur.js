/* La page du chat, sans affichage : ce que la page (chat.js) et l'accès de Claude (supabase/functions/chat) font de la même façon.
   Tout le contenu (nom, dates, textes) est dans la base, lists « chat ». Dates en AAAA-MM-JJ. */
globalThis.CHAT = (() => {
  const okD = d => typeof d === 'string' && /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(d) && midi(d).getDate() === +d.slice(8), midi = d => new Date(d + 'T12:00:00');
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const plus = (d, n) => { const x = midi(d); x.setDate(x.getDate() + n); return iso(x); };
  const mois = (d, n) => { const x = midi(d), j = x.getDate(); x.setDate(1); x.setMonth(x.getMonth() + n); x.setDate(Math.min(j, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate())); return iso(x); };
  const ecart = (a, b) => Math.round((midi(b) - midi(a)) / 864e5);
  const T = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, L = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [], ide = x => typeof x.id === 'string' && /^[\w-]{1,40}$/.test(x.id);
  const LISTES = ['taches', 'achats', 'routine', 'repas', 'poids', 'conso'];

  /* une page incomplète ou abîmée s'affiche quand même */
  function norm(s){ s = { ...T(s) }; s.v = 1; LISTES.forEach(k => { s[k] = L(s[k]).filter(ide); }); s.taches = s.taches.filter(t => okD(t.d) && t.t); s.achats = s.achats.filter(a => a.n);
    /* jours de la semaine et du mois : des nombres, rien d'autre */
    const nb = (x, a, b) => (Array.isArray(x) ? x : []).filter(n => Number.isInteger(n) && n >= a && n <= b); s.routine = s.routine.map(r => ({ ...r, ...(r.j ? { j:nb(r.j, 0, 6) } : {}), ...(r.dm ? { dm:nb(r.dm, 1, 31) } : {}) }));
    s.rubriques = L(s.rubriques).filter(ide).map(r => ({ ...r, blocs:L(r.blocs).filter(ide) })); s.fait = T(s.fait); s.plan = T(s.plan); return s; }

  /* jour d'une chose accrochée à une tâche (jt = [tâche, décalage]) : elle suit la tâche si sa date change */
  const accroche = (s, jt) => { const t = Array.isArray(jt) && s.taches.find(x => x.id === jt[0]); return t ? plus(t.d, +jt[1] || 0) : ''; };
  const gestes = (s, d) => { const j = midi(d).getDay(), n = +d.slice(8); return s.routine.filter(r => !(r.du > d) && !(r.au && r.au < d) && !(s.arrive > d) && (!Array.isArray(r.j) || r.j.includes(j)) && (!Array.isArray(r.dm) || r.dm.includes(n)) && !(Array.isArray(r.sauf) && r.sauf.some(q => accroche(s, [q, 0]) === d))); };
  const repas = (s, d) => s.repas.find(r => (r.jt && accroche(s, r.jt) === d) || r.d === d) || s.repas.filter(r => r.du && !r.jt && r.du <= d).sort((a, b) => a.du < b.du ? 1 : -1)[0] || null;
  /* une journée : ses tâches (celles sur plusieurs jours restent jusqu'au bout tant qu'elles ne sont pas cochées), ses gestes, ses repas */
  const jour = (s, d) => ({ d, taches:s.taches.filter(t => t.d === d || (!t.ok && t.f && t.d < d && d <= t.f)), gestes:gestes(s, d), repas:s.arrive > d ? null : repas(s, d) });
  const rang = { cle:0, petit:2 }, tri = (a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : (rang[a.n] ?? 1) - (rang[b.n] ?? 1);
  const retard = (s, auj) => s.taches.filter(t => !t.ok && t.n !== 'petit' && (t.f || t.d) < auj).sort(tri);
  const suite = (s, auj) => s.taches.filter(t => !t.ok && t.n !== 'petit' && (t.f || t.d) >= auj).sort(tri);

  /* cocher ou décocher : une tâche, une case d'une rubrique. Renvoie ce qui a été touché, ou null */
  function cocher(s, id, on, qui, ts){ const t = s.taches.find(x => x.id === id);
    if (t) { if (!!t.ok === !!on) return t; if (on) { t.ok = ts; if (qui) t.par = qui; } else { delete t.ok; delete t.par; }
      /* tâche qui revient : la suivante est créée quand on coche, et retirée si on se ravise */
      if (t.rep && +t.rep.m > 0) { if (on) { const n = { ...t, id:(t.id.replace(/_\d{6}$/, '') + '_' + mois(t.d, +t.rep.m).slice(2).replace(/-/g, '')).slice(-40), d:mois(t.d, +t.rep.m) }; delete n.ok; delete n.par; if (t.f) n.f = plus(n.d, ecart(t.d, t.f)); if (!s.taches.some(x => x.id === n.id)) { s.taches.push(n); t.suiv = n.id; } } else if (t.suiv) { s.taches = s.taches.filter(x => x.id !== t.suiv || x.ok); delete t.suiv; } }
      /* les achats de cette commande suivent */
      s.achats.forEach(a => { if (a.tk === id) { if (on && a.st === 'prevu') { a.st = 'commande'; a.auto = 1; } else if (!on && a.st === 'commande' && a.auto) { a.st = 'prevu'; delete a.auto; } } });
      return t; }
    for (const r of s.rubriques) for (const b of r.blocs) if (b.k === 'cases') { const c = L(b.L).find(x => x.id === id); if (c) { if (on) { c.ok = ts; if (qui) c.par = qui; } else { delete c.ok; delete c.par; } return c; } }
    return null; }
  /* geste du jour (« repas du matin ») : gardé trois semaines */
  function geste(s, d, id, on, qui, ts){ const F = s.fait, j = { ...T(F[d]) }; if (on) j[id] = [qui || '', ts]; else delete j[id]; if (Object.keys(j).length) F[d] = j; else delete F[d]; const vieux = plus(iso(new Date(ts)), -21); Object.keys(F).forEach(k => { if (k < vieux) delete F[k]; }); }

  /* prix « 31,60 € », et le nombre qu'il contient */
  const euro = n => (Math.round(n * 100) / 100).toLocaleString('fr-FR', { minimumFractionDigits:n % 1 ? 2 : 0, maximumFractionDigits:2 }) + ' €';
  const resume = s => { const V = s.taches.filter(t => t.n !== 'petit'); return { done:V.filter(t => t.ok).length, total:V.length }; };
  /* défaire un changement (page avant, page après) sur la page d'aujourd'hui : seul ce qui n'a pas été retouché depuis revient en arrière */
  const pareil = (a, b) => a === b || (!!a && !!b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b) && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => pareil(a[k], b[k])));
  const parId = v => Array.isArray(v) && v.length && v.every(x => x && typeof x === 'object' && x.id != null), objet = v => !!v && typeof v === 'object' && !Array.isArray(v);
  function defaire(c, av, ap){ if (pareil(av, ap)) return c; if (pareil(c, ap)) return av;
    if ([c, av, ap].every(v => Array.isArray(v) && (!v.length || parId(v)))) { const A = new Map(av.map(x => [x.id, x])), P = new Map(ap.map(x => [x.id, x])), R = [];
      c.forEach(x => { const a = A.get(x.id), p = P.get(x.id); if (a && p) R.push(defaire(x, a, p)); else if (!a && p && pareil(x, p)) return; else R.push(x); });
      av.forEach((x, i) => { if (!P.has(x.id) && !c.some(y => y.id === x.id)) R.splice(Math.min(i, R.length), 0, x); }); return R; }
    if ([c, av, ap].every(objet)) { const R = { ...c }; new Set([...Object.keys(av), ...Object.keys(ap)]).forEach(k => { const v = defaire(c[k], av[k], ap[k]); if (v === undefined) delete R[k]; else R[k] = v; }); return R; }
    return c; }
  return { okD, midi, iso, plus, mois, ecart, norm, jour, gestes, repas, retard, suite, tri, cocher, geste, euro, resume, accroche, defaire, LISTES };
})();
