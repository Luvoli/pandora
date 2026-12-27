/* Prénoms : rangés dans la base (lists, id « config »), visibles seulement une fois connecté.
   Les éléments [data-nm="s"], [data-nm="w"] et [data-nm="duo"] sont remplis après la connexion. */
window.NAMES = { s: '', w: '', me: '' };
window.duoNames = () => (NAMES.s && NAMES.w) ? NAMES.s + ' & ' + NAMES.w : '';
window.applyNames = () => {
  document.querySelectorAll('[data-nm]').forEach(el => {
    const k = el.dataset.nm, v = k === 'duo' ? duoNames() : NAMES[k];
    if (v) { if (el.dataset.nmAttr) el.setAttribute(el.dataset.nmAttr, v); else el.textContent = v; }
  });
  const base = document.documentElement.dataset.title;
  if (base) document.title = duoNames() ? base + ' · ' + duoNames() : base;
};
/* prénoms de la dernière visite, pour l'affichage immédiat */
window.quickNames = () => { const c = window.LOC && LOC.get('noms'); if (c) { NAMES.s = c.s || ''; NAMES.w = c.w || ''; NAMES.me = c.me || ''; applyNames(); document.dispatchEvent(new Event('names')); } };
window.loadNames = async (client) => {
  try {
    const { data } = await client.from('lists').select('state').eq('id', 'config').maybeSingle();
    if (data && data.state) { NAMES.s = data.state.s || ''; NAMES.w = data.state.w || ''; const m = (data.state.uid || {})[window.LOC ? LOC.uid() : '']; NAMES.me = m === 's' || m === 'w' ? m : ''; if (window.LOC) LOC.set('noms', { s: NAMES.s, w: NAMES.w, me: NAMES.me }); }
  } catch (e) {}
  applyNames();
  document.dispatchEvent(new Event('names'));
  return NAMES;
};
