/* Commun à toutes les pages : connexion Supabase partagée */
window.SB_URL = 'https://tyzbletpcxdcrzseffyn.supabase.co';
window.SB_KEY = 'sb_publishable_pyhRVcvG17njHvw3IJ-Obg_2yWfQpPJ';
window.sb = window.supabase ? window.supabase.createClient(window.SB_URL, window.SB_KEY) : null;
/* Renvoie la session, ou redirige vers l'accueil pour se connecter */
window.needAuth = async function(){
  if (!window.sb) throw new Error('supabase');
  const { data: { session } } = await window.sb.auth.getSession();
  if (!session && window.LOC && LOC.uid()) throw new Error('offline'); // connecté, mais pas de réseau pour renouveler la session
  if (!session) { try { sessionStorage.setItem('pandora:next', location.pathname.split('/').pop() || ''); } catch (e) {} location.replace('./'); throw new Error('auth'); }
  return session;
};
