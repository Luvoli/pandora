(() => {
const SB_URL='https://tyzbletpcxdcrzseffyn.supabase.co', SB_KEY='sb_publishable_pyhRVcvG17njHvw3IJ-Obg_2yWfQpPJ';
const sb = window.sb = window.supabase ? window.supabase.createClient(SB_URL, SB_KEY) : null;
const CATS = [['all','Tout'],['film','Films'],['serie','Séries'],['afilm',"Films d'anim"],['aserie',"Séries d'anim"],['anime','Animés'],['cine','Au cinéma'],['stream','En streaming']];
const CATL = Object.fromEntries(CATS);
const CAT1 = {film:'Film',serie:'Série',afilm:"Film d'animation",aserie:"Série d'animation",anime:'Animé',cine:'Cinéma',stream:'Streaming'};
const UP=c=>c==='cine'||c==='stream';
const CATORDER = Object.keys(CAT1);
const $ = s => document.querySelector(s);
const esc = UI.esc;

let items = new Map(), mode='loading', sorting=false, curTm='', curP='', chan=null;
const st = {cat:'all', who:'all', status:'todo', q:'', upf:'all'};
/* rien n'est mémorisé : on rouvre toujours sur Tout · Les deux · À voir */

let wall=false; try{ wall=localStorage.getItem('pandora:vue')==='mur'; }catch(e){}
/* ---------- stockage (Supabase) ---------- */
function clean(o){
  return {t:String(o.t||'').slice(0,160), c:CAT1[o.c]?o.c:'film', w:!!o.w, s:!!o.s,
    r:Number.isFinite(+o.r)?+o.r:Date.now(), d:/^\d{4}(-\d{2}(-\d{2})?)?$/.test(o.d||'')?fullD(o.d):'', de:(o.de||/^\d{4}(-\d{2})?$/.test(o.d||''))?1:0,
    n:String(o.n||'').slice(0,200), y:String(o.y||'').slice(0,20), i:String(o.i||'').slice(0,120), g:String(o.g||'').slice(0,60), v:!!o.v, vt:Number(o.vt)||0, a:Number.isFinite(+o.a)?+o.a:Date.now(),
    ck:Number(o.ck)||0, ge:Array.isArray(o.ge)?o.ge.filter(x=>Number.isInteger(x)).slice(0,10):[], oc:Array.isArray(o.oc)?o.oc.filter(x=>/^[A-Z]{2}$/.test(x)).slice(0,5):[],
    lg:/^[a-z]{2,3}$/.test(o.lg||'')?o.lg:'', rt:(Number.isInteger(+o.rt)&&+o.rt>0&&+o.rt<2000)?+o.rt:0, ns:(Number.isInteger(+o.ns)&&+o.ns>0&&+o.ns<500)?+o.ns:0, mx:Number(o.mx)||0, co:(Number.isInteger(+o.co)&&+o.co>0)?+o.co:0, rd:/^\d{4}-\d{2}-\d{2}$/.test(o.rd||'')?o.rd:'', mv:Number(o.mv)||0, se:(Number.isInteger(+o.se)&&+o.se>0&&+o.se<200)?+o.se:0, k:(o.k==='s'||o.k==='c'||o.k==='n')?o.k:'', tm:/^[mt]\d{1,9}$/.test(o.tm||'')?o.tm:'', al:(Number.isInteger(+o.al)&&+o.al>=-1&&+o.al<1e8)?+o.al:0, p:/^\/[\w\-.]{1,80}$/.test(o.p||'')?o.p:''};
}
/* tant que la vraie liste n'est pas chargée, rien n'est modifiable : une vieille copie ne doit jamais écraser la base */
let quiet=0, off=false;
function blocked(){ if(mode==='db') return false; quiet=0; toast(off?'Hors ligne : modification impossible pour l’instant':'Un instant, la liste se met à jour'); quiet=Date.now()+400; return true; }
const keepCopy=()=>{ if(mode==='db') LOC.set('liste',[...items]); };
function offline(){ off=true; LOC.retry(); const d=LOC.day('liste'); setSync('err',d?'Hors ligne · copie du '+d:'Hors ligne'); }
addEventListener('pagehide',keepCopy); document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='hidden') keepCopy(); });
async function put(id,o,silent){
  if(blocked()) return;
  o=clean(o); items.set(id,o); if(!silent) render();
  // les mises à jour en arrière-plan ('bg') ne font pas clignoter la bulle de synchro
  const bg=silent==='bg'; if(!bg){ saving++; setSync('wait','Enregistrement…'); }
  const {error}=await sb.from('items').upsert({id,data:o}); if(!bg) saving--;
  if(error){ setSync('err','Pas enregistré : vérifie ta connexion'); dbFail(error); } else if(!bg&&!saving) setSync('on',SYNC_OK);
}
let saving=0;
(function(){ const chk=()=>{ document.querySelectorAll('.top').forEach(t=>{ const h=parseFloat(getComputedStyle(t).top); t.classList.toggle('stuck', scrollY>40 && getComputedStyle(t).position==='sticky' && t.getBoundingClientRect().top<=h+.5); }); }; addEventListener('scroll',chk,{passive:true}); addEventListener('resize',chk); setTimeout(chk,0); })();
const patch=(id,p,silent)=>{ const cur=items.get(id); if(cur) return put(id,{...cur,...p},silent); };
async function remove(id){
  if(blocked()) return;
  items.delete(id); render();
  const {error}=await sb.from('items').delete().eq('id',id); if(error) dbFail(error);
}
function dbFail(e){ console.warn(e); toast(e&&/JWT|auth/i.test(e.message||'')?'Session expirée, reconnecte-toi':'Pas enregistré, réessaie dans un instant'); }
const SYNC_OK='À jour';
document.addEventListener('names',()=>{ const el=$('#sync'); if(el&&el.className.trim()==='etat') setSync('on',SYNC_OK); });
function setSync(c,t){ const el=$('#sync'); el.className='etat '+({wait:'att',err:'err'}[c]||''); el.querySelector('span').textContent=t; }

async function loadAll(){
  const m=new Map(); let from=0;
  for(;;){ const {data,error}=await sb.from('items').select('id,data').range(from,from+999);
    if(error) throw error; data.forEach(r=>m.set(r.id,clean(r.data))); if(data.length<1000) break; from+=1000; }
  items=m; mode='db'; render(); keepCopy();
}
let liveT=null;
// ce qui se voit à l'écran ; le reste (méta pour le tirage, horodatages de vérif) ne doit pas faire clignoter la liste
const HIDDEN=new Set(['ge','oc','lg','rt','ns','mx','co','rd','mv','ck']);
const visSig=o=>JSON.stringify(Object.keys(o).sort().filter(k=>!HIDDEN.has(k)).map(k=>[k,o[k]]));
async function startSync(){
  setSync('wait','Synchronisation…'); loadNames(sb).then(()=>render());
  try{ await loadAll(); }catch(e){ offline(); return; }
  loadSeances().catch(()=>{}); lireSuites().catch(()=>{}); dvLire().then(render).catch(()=>{});
  whoAmI().then(loadMatch).then(()=>{ subMatch(); matchDot(); }).catch(()=>{});
  setTimeout(async()=>{ await graduateCine(); await refreshFromTMDB(); render(); whoAmI().then(m=>{ $('#widBtn').hidden=m!=='w'; }).catch(()=>{}); await enrichMeta(); await dvTout().catch(()=>{}); checkSuites().catch(()=>{}); },1500);
  if(chan) sb.removeChannel(chan);
  chan=UI.canal('items-live').on('postgres_changes',{event:'*',schema:'public',table:'items'},p=>{
    if(p.eventType==='DELETE'){ if(p.old&&p.old.id) items.delete(p.old.id); }
    else if(p.new&&p.new.id){ const nv=clean(p.new.data), old=items.get(p.new.id); items.set(p.new.id,nv);
      if(old&&visSig(old)===visSig(nv)) return; } // seules des infos invisibles ont changé (genres, durée, vérif des dates…) : on ne redessine pas
    clearTimeout(liveT); liveT=setTimeout(render,120);
  });
  UI.ecouter(chan,stt=>{
    if(stt==='SUBSCRIBED') setSync('on',SYNC_OK);
    else if(stt==='CHANNEL_ERROR'||stt==='TIMED_OUT') setSync('err','Synchronisation interrompue, recharge la page');
  });
}
/* ---------- sorties : un film pas vu passe dans les films (ou séries) à voir
   1 mois après la sortie au cinéma, 2 semaines après la sortie en streaming ---------- */
let graduating=false;
const isoOf=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
function monthAfter(iso){ const [y,m,d]=iso.split('-').map(Number), x=new Date(y,m,d); if(x.getDate()!==d) x.setDate(0); return isoOf(x); }
function daysAfter(iso,n){ const [y,m,d]=iso.split('-').map(Number); return isoOf(new Date(y,m-1,d+n)); }
const leaveDate=o=>o.c==='stream'?daysAfter(fullD(o.d),14):monthAfter(fullD(o.d));
async function graduateCine(){
  if(graduating||mode!=='db') return; graduating=true;
  const due=[...items.entries()].filter(([,o])=>UP(o.c)&&!o.v&&o.d&&leaveDate(o)<=today()).sort((a,b)=>a[1].d<b[1].d?-1:1);
  const names=[];
  for(const [id,o] of due){
    let c=o.al>0?'anime':'film';
    try{
      if(/^m\d+$/.test(o.tm)){ const d=await tmdb('/movie/'+o.tm.slice(1)); const anim=(d.genres||[]).some(g=>g.id===16), jp=d.original_language==='ja'; c=anim?(jp?'anime':'afilm'):'film'; }
      else if(/^t\d+$/.test(o.tm)){ c='serie'; const d=await tmdb('/tv/'+o.tm.slice(1)); const anim=(d.genres||[]).some(g=>g.id===16), jp=d.original_language==='ja'||(d.origin_country||[]).includes('JP'); c=anim?(jp?'anime':'aserie'):'serie'; }
    }catch(e){ if(/^t/.test(o.tm)) c='serie'; }
    const cur=items.get(id); if(!cur||!UP(cur.c)||cur.v) continue;
    await patch(id,{c, k:'n', r:lastRank(c)+1000, y:cur.y||cur.d.slice(0,4)},true); names.push(cur.t);
  }
  graduating=false;
  if(names.length){ render(); toast(names.length===1?'« '+names[0]+' » est sorti : passé dans les titres à voir':names.length+' sorties passées dans les titres à voir'); }
}
/* ---------- complète tout seul les fiches incomplètes (affiche, date, année, réalisateur) ---------- */
let refreshing=false;
function streamOnly(rd){ const res=(rd&&rd.results)||[], so=l=>l.some(r=>r.type===4)&&!l.some(r=>r.type===2||r.type===3);
  // la France d'abord : un film en salles aux États-Unis mais directement sur Netflix chez nous compte comme streaming
  const fr=((res.find(x=>x.iso_3166_1==='FR')||{}).release_dates||[]).filter(r=>r.type>=2&&r.type<=4);
  return fr.length?so(fr):so(res.flatMap(x=>x.release_dates||[])); }
function digitalDate(rd){ const res=(rd&&rd.results)||[], pick=x=>((x&&x.release_dates||[]).find(r=>r.type===4)||{}).release_date||'';
  const fr=pick(res.find(x=>x.iso_3166_1==='FR')); if(fr) return fr.slice(0,10);
  return res.map(pick).filter(Boolean).map(x=>x.slice(0,10)).sort()[0]||''; }
/* pas encore de date française : une sortie mondiale du jeudi ou du vendredi arrive chez nous le mercredi de la même semaine (sauf films japonais, souvent des mois plus tard) */
const mercredi=(iso,d)=>{ if(!iso||iso<=today()||iso.endsWith('-12-31')||d.original_language==='ja'||streamOnly(d.release_dates)) return iso; const j=new Date(iso+'T12:00').getDay(); return j===4||j===5?daysAfter(iso,3-j):iso; };
async function movieInfo(id){
  const d=await tmdb('/movie/'+id,{append_to_response:'credits,release_dates'});
  const fr=((d.release_dates&&d.release_dates.results)||[]).find(x=>x.iso_3166_1==='FR');
  const frDate=fr?((fr.release_dates.find(x=>x.type===3)||{}).release_date||'').slice(0,10):'';
  return {d,frDate,date:frDate||mercredi(d.release_date||'',d),dirs:noms(((d.credits&&d.credits.crew)||[]).filter(c=>c.job==='Director'))};
}
async function refreshFromTMDB(){
  if(refreshing) return; refreshing=true;
  const now=Date.now(), DAY=864e5, TV=['serie','aserie','anime'];
  const yNow=+today().slice(0,4);
  // titre peut-être pas encore sorti (année ≥ cette année) mais rangé dans une catégorie normale
  // (année inconnue = peut-être pas encore annoncée : on vérifie aussi) ; chaque titre n'est vérifié qu'une fois (k='n' ensuite)
  const maybeUp=o=>{ if(!o.tm||o.v||UP(o.c)||o.k==='n') return false; const yy=((o.y||'').match(/(19|20)\d\d/g)||[]); return !yy.length||+yy[0]>=yNow; };
  const todo=[...items.entries()].filter(([,o])=>{
    if(maybeUp(o)) return true; // à vérifier tout de suite, sans attendre 3 jours
    if(o.ck&&now-o.ck<(UP(o.c)?.8:3)*DAY) return false;
    if(o.tm) return !o.p||!o.y||!o.i||(UP(o.c)&&!o.v&&(!o.d||o.de||o.d>=today()))||maybeUp(o);
    return !o.p&&!!o.t;
  }).sort((a,b)=>maybeUp(b[1])-maybeUp(a[1])).slice(0,25);
  let changed=0;
  for(const [id,o] of todo){
    const up={ck:Date.now()};
    try{
      let tmid=o.tm;
      if(!tmid){ // relie le titre à TMDB seulement si la correspondance est sûre (titre exact, une seule fiche)
        const tv=TV.includes(o.c), y=(o.y.match(/(19|20)\d\d/)||[])[0];
        const j=await tmdb('/search/'+(tv?'tv':'movie'),{query:o.t});
        let ex=(j.results||[]).filter(r=>snorm(r.title||r.name)===snorm(o.t)||snorm(r.original_title||r.original_name)===snorm(o.t));
        if(y) ex=ex.filter(r=>yearOf(r.release_date||r.first_air_date)===y);
        if(ex.length===1){ tmid=(tv?'t':'m')+ex[0].id; up.tm=tmid; }
      }
      if(tmid){
        if(tmid[0]==='t'){
          const d=await tmdb('/tv/'+tmid.slice(1));
          const sx=o.se?(d.seasons||[]).find(x=>x.season_number===o.se):null;
          if(!o.p&&((sx&&sx.poster_path)||d.poster_path)) up.p=(sx&&sx.poster_path)||d.poster_path;
          if(sx&&o.c==='stream'&&!o.v&&sx.air_date&&(sx.air_date!==o.d||o.de)){ up.d=sx.air_date; up.de=0; }
          const y1=yearOf(d.first_air_date), y2=yearOf(d.last_air_date), ended=d.status==='Ended'||d.status==='Canceled';
          if(!o.y&&o.se&&sx&&sx.air_date) up.y=yearOf(sx.air_date);
          else if(!o.y&&y1) up.y=ended?(y2&&y2!==y1?y1+'–'+y2:y1):y1+'–';
          if(!o.i){ const cr=noms(d.created_by); if(cr) up.i=cr; }
          if(!o.se&&o.c==='stream'&&!o.v&&(!o.d||o.de)&&d.first_air_date&&d.first_air_date>today()){ up.d=d.first_air_date; up.de=0; }
          if(maybeUp(o)){ // pas encore sortie : la série (ou la saison choisie) part dans « À venir »
            let fut=false, dd='';
            if(o.se){ const last=Math.max(0,...(d.seasons||[]).filter(x=>x.season_number>0&&x.air_date&&x.air_date<=today()).map(x=>x.season_number));
              dd=(sx&&sx.air_date)||''; fut=dd?dd>today():o.se>last; }
            else { dd=d.first_air_date||''; fut=dd?dd>today():['In Production','Planned','Pilot'].includes(d.status); }
            if(fut){ up.c='stream'; up.k=''; up.d=dd>today()?dd:''; up.r=lastRank('stream')+1000; } else up.k='n'; }
        } else {
          const m=await movieInfo(tmid.slice(1));
          if(!o.p&&m.d.poster_path) up.p=m.d.poster_path;
          if(!o.y&&(m.d.release_date||m.date)) up.y=yearOf(m.d.release_date||m.date);
          if(!o.i&&m.dirs) up.i=m.dirs;
          // ciné : date vide → date TMDB ; date déjà mise → remplacée seulement par la date officielle de sortie en France
          if(UP(o.c)&&!o.v){ const so=o.c==='stream'||(o.k!=='c'&&streamOnly(m.d.release_dates)); if(so&&o.c!=='stream'){ up.c='stream'; up.k=''; up.r=lastRank('stream')+1000; }
            const dd=so?digitalDate(m.d.release_dates):'';
            if(dd){ if(dd!==o.d||o.de){ up.d=dd; up.de=0; } } else if((!o.d||o.de)&&m.date&&!m.date.endsWith('-12-31')){ up.d=m.date; up.de=0; } else if(!so&&m.frDate&&(m.frDate!==o.d||o.de)){ up.d=m.frDate; up.de=0; } }
          if(maybeUp(o)){ // pas encore sorti : le film part dans « À venir » (ciné, ou streaming si sortie numérique seulement)
            const so=streamOnly(m.d.release_dates), rel=(so&&digitalDate(m.d.release_dates))||m.frDate||m.date||m.d.release_date||'';
            const fut=rel?rel>today():(m.d.status&&m.d.status!=='Released');
            if(fut){ const c=so?'stream':'cine'; up.c=c; up.k=''; up.d=rel>today()?rel:''; up.de=up.d.endsWith('-12-31')?1:0; up.r=lastRank(c)+1000; } else up.k='n'; }
        }
      }
    }catch(e){ break; } // relais indisponible : on réessaiera à la prochaine visite
    if(Object.keys(up).length>1) changed++;
    if(items.has(id)) await patch(id,up,'bg');
  }
  refreshing=false; if(changed) render();
}
document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible'&&mode==='db') loadAll().then(()=>{ dvLire().then(render).catch(()=>{}); return loadSeances(); }).then(graduateCine).then(()=>{ if(Date.now()-vuTM>6*36e5){ vuTM=Date.now(); return refreshFromTMDB().then(checkSuites); } }).catch(()=>{}); });
let vuTM=Date.now();

let started=false;
async function init(){
  render();
  const copy=LOC.get('liste'); // dernière copie : affichée tout de suite, remplacée dès que la base répond
  if(Array.isArray(copy)&&copy.length){ items=new Map(copy.map(([id,o])=>[id,clean(o)])); mode='cache'; SEANCES=LOC.get('seances')||SEANCES; SUITES=suState(LOC.get('suites'))||SUITES; dvMettre(dvState(LOC.get('dejavu'))); quickNames(); render(); setSync('wait','Mise à jour…'); }
  if(!sb){ setSync('err','Impossible de charger le service (connexion internet ?)'); return; }
  sb.auth.onAuthStateChange((ev,session)=>{
    if(session){ if(!started){ started=true; startSync(); } }
    else if(ev!=='SIGNED_OUT'&&LOC.uid()) offline(); // connecté, mais pas de réseau pour renouveler la session
    else { /* pas connecté : même écran de connexion que les autres pages (accueil) */
      if(chan){ sb.removeChannel(chan); chan=null; } if(ev!=='SIGNED_OUT'){ try{ sessionStorage.setItem('pandora:next','watchlist.html'); }catch(e){} } location.replace('./'); }
  });
  LOC.start(sb);
}
/* ---------- helpers ---------- */
// AniList, Serializd ou Letterboxd selon le titre (UI.suivi, dans ui.js)
const lienSuivi=(o,cl='')=>{ const v=UI.suivi(o); return v?`<a${cl?' class="'+cl+'"':''} href="${esc(v.u)}" target="_blank" rel="noopener noreferrer">${v.n} ↗</a>`:''; };
const tmdbUrl=(tm,se)=>'https://www.themoviedb.org/'+(tm[0]==='t'?'tv':'movie')+'/'+tm.slice(1)+(tm[0]==='t'&&se?'/season/'+se:'')+'?language=fr-FR';
/* dates de sortie : précise (2027-02-14), au mois (2027-02) ou à l'année (2027) */
const isoToFr=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'')?s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4):/^\d{4}-\d{2}$/.test(s||'')?s.slice(5,7)+'/'+s.slice(0,4):/^\d{4}$/.test(s||'')?s:'';
const approx=s=>!!s&&s.length<10;
// dernier jour possible de la période (sert à savoir si c'est sorti)

function frToIso(s){ const m=(s||'').trim().match(/^(\d{1,2})[\/.\- ](\d{1,2})[\/.\- ](\d{4})$/);
  if(!m){ const g=(s||'').replace(/\D/g,'');
    if(g.length===6&&+g.slice(0,2)>=1&&+g.slice(0,2)<=12&&/^(19|20)/.test(g.slice(2))) return g.slice(2)+'-'+g.slice(0,2); // mm/aaaa
    if(g.length===4&&/^(19|20)/.test(g)) return g; // aaaa
    return ''; }
  const d=+m[1], mo=+m[2], y=+m[3], dt=new Date(y,mo-1,d); if(dt.getFullYear()!==y||dt.getMonth()!==mo-1||dt.getDate()!==d) return '';
  return y+'-'+String(mo).padStart(2,'0')+'-'+String(d).padStart(2,'0'); }
function fullD(s){ if(!s) return ''; if(s.length===4) return s+'-12-31'; if(s.length===7){ const [y,m]=s.split('-').map(Number); return s+'-'+String(new Date(y,m,0).getDate()).padStart(2,'0'); } return s; }
const today=()=>{ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
const DI=new Map(); let diJ=''; function dinfo(s){ const j=today(); if(j!==diJ){ DI.clear(); diJ=j; } let r=DI.get(s); if(!r) DI.set(s,r=dcalc(s)); return r; }
function dcalc(s){
  if(approx(s)){ const [y,m]=s.split('-').map(Number), t=new Date(); t.setHours(0,0,0,0);
    const end=new Date(...fullD(s).split('-').map((v,i)=>i===1?+v-1:+v)), start=m?new Date(y,m-1,1):new Date(y,0,1);
    const mo=m?start.toLocaleDateString('fr-FR',{month:'short'}).replace('.',''):'';
    const months=(start.getFullYear()-t.getFullYear())*12+start.getMonth()-t.getMonth();
    return {day:m?mo:String(y), mon:m?String(y):'', full:m?start.toLocaleDateString('fr-FR',{month:'long',year:'numeric'}):'en '+y,
      rel: end<t?'déjà sorti':start<=t?(m?'ce mois-ci':'cette année'):months<=1?'le mois prochain':m?`dans ${months} mois`:`dans ${y-t.getFullYear()} an${y-t.getFullYear()>1?'s':''}`,
      out:end<t, approx:true}; }
  const [y,m,d]=s.split('-').map(Number); const dt=new Date(y,m-1,d); const t=new Date(); t.setHours(0,0,0,0);
  const diff=Math.round((dt-t)/86400000);
  return {day:d, mon:dt.toLocaleDateString('fr-FR',{month:'short'}).replace('.',''), full:dt.toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'}),
    rel: diff>1?`dans ${diff} jours`:diff===1?'demain':diff===0?'aujourd’hui':'déjà sorti', out:diff<=0};
}
function cmp(a,b){
  const A=a[1],B=b[1];
  if(UP(A.c)&&A.c===B.c){ const x=!A.d?'9999':A.d.length===4?A.d+'-13':A.d, y=!B.d?'9999':B.d.length===4?B.d+'-13':B.d; if(x!==y) return x<y?-1:1; }
  return A.r-B.r || A.a-B.a;
}
const todoOf=c=>[...items.entries()].filter(([,o])=>o.c===c&&!o.v).sort(cmp);
function rankMap(){ const m=new Map(),n={}; [...items.entries()].filter(([,o])=>!o.v).sort((a,b)=>(CATORDER.indexOf(a[1].c)-CATORDER.indexOf(b[1].c))||cmp(a,b)).forEach(([id,o])=>{ n[o.c]=(n[o.c]||0)+1; m.set(id,n[o.c]); }); return m; }
function whoOk(o){ return st.who==='all' || (st.who==='ws'&&o.w&&o.s) || (st.who==='w'&&o.w&&!o.s) || (st.who==='s'&&o.s&&!o.w); }
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const canSort=()=>st.cat!=='all' && st.cat!=='up' && !UP(st.cat) && st.status==='todo';
function lastRank(c){ let m=0; items.forEach(o=>{ if(o.c===c&&o.r>m) m=o.r; }); return m; }
function moveTo(id,pos){
  const o=items.get(id); if(!o) return;
  const arr=todoOf(o.c).filter(([k])=>k!==id);
  pos=Math.max(1,Math.min(pos,arr.length+1));
  const b=arr[pos-2], a=arr[pos-1];
  const r = !b&&!a?1000 : !b? a[1].r-1000 : !a? b[1].r+1000 : (b[1].r+a[1].r)/2;
  lastMoved=id; return patch(id,{r});
}
let lastMoved=null;

/* volets repliables (en mémoire : tout se rouvre au rechargement) */
const FOLDED=new Set();

/* ---------- sorties à venir : frise et mois ---------- */
function monthLabel(iso){ if(iso.length===4) return iso+' · mois à préciser'; const [y,m]=iso.split('-').map(Number); const t=new Date(y,m-1,1).toLocaleDateString('fr-FR',{month:'long',year:'numeric'}); return t.charAt(0).toUpperCase()+t.slice(1); }
/* les quatre listes du ciné, sous la même forme : a = ce que le toucher ouvre, p affiche, t titre, b = [couleur, quand], s = où */
const LISTES={salle:'En salle',rec:'Récents',up:'Bientôt',suites:'Suites'};
function fiches(k){ const t=today();
  if(k==='salle') return enSalle().map(({f,o,j})=>({a:'data-cine="'+esc(f.id)+'"',p:o.p,t:o.t,b:[f.k?'seance':'sans',jourLab(j[0])],s:j.length+(j.length>1?' jours':' jour')}));
  if(k==='rec') return recents().map(([id,o])=>{ const n=Math.round((new Date(t)-new Date(o.d))/864e5); return {a:'data-goto="'+esc(id)+'"',p:o.p,t:o.t,b:['new',n===0?'aujourd’hui':n===1?'hier':'il y a '+n+' j'],s:o.c==='cine'?'au ciné':'en streaming'}; });
  if(k==='suites') return suites().map(p=>{ const di=p.date?dinfo(p.date):null, y=(p.date||'').slice(0,4), pr=di&&p.date<=t; return {a:'data-suite="'+esc(suKey(p))+'"',su:suKey(p),p:p.poster,t:p.title,b:[pr?'dj':'su',pr?'déjà sorti':di?(p.flou===1?y:(p.flou?'':di.day+' ')+di.mon+(y!==t.slice(0,4)||p.flou?' '+y:'')):'sans date'],s:''}; });
  const cle=o=>!o.d?'9999':o.d.length===4?o.d+'-13':o.d;
  return [...items.entries()].filter(([,o])=>UP(o.c)&&!o.v&&whoOk(o)&&(!o.d||fullD(o.d)>t)).sort((a,b)=>cle(a[1])<cle(b[1])?-1:cle(a[1])>cle(b[1])?1:0).map(([id,o])=>{ const di=o.d?dinfo(o.d):null;
    return {a:'data-goup="'+esc(id)+'"',p:o.p,t:o.t,b:[o.c,!di?'date à venir':di.out?(di.rel==='aujourd’hui'?'aujourd’hui':'sorti'):di.rel.replace(' jours',' j')],s:[di?di.day+' '+di.mon:'',o.c==='cine'?'ciné':'streaming'].filter(Boolean).join(' · ')}; }); }
const affi=x=>x.p?`<img src="https://image.tmdb.org/t/p/w185${esc(x.p)}" alt="" loading="lazy">`:`<span class="ph">${esc((x.t||'?').charAt(0))}</span>`;
/* téléphone : une bande d'affiches à faire glisser */
function bandeHtml(k){ return `<div class="stripw"><button class="sarr l" data-sarr="-1" aria-label="Défiler vers la gauche" hidden>‹</button><button class="sarr r" data-sarr="1" aria-label="Défiler vers la droite">›</button><div class="strip${k==='up'?'':' sm'}">`+fiches(k).map(x=>x.su
    ?`<div class="scw"><button class="sc sm" ${x.a}>${affi(x)}<b>${esc(x.t)}</b><small class="${x.b[0]}">${esc(x.b[1])}</small></button><button class="scx" data-suno="${esc(x.su)}" aria-label="Ne plus proposer ${esc(x.t)}">✕</button><button class="sca" data-suadd="${esc(x.su)}"${suAdding.has(x.su)?' disabled':''} aria-label="Ajouter ${esc(x.t)} à la liste">+ Ajouter</button></div>`
    :`<button class="sc${k==='up'?'':' sm'}" ${x.a}>${affi(x)}<span class="cd ${x.b[0]}">${esc(x.b[1])}</span><b>${esc(x.t)}</b><small>${esc(x.s)}</small></button>`).join('')+`</div></div>`; }

/* ---------- en salle : séances des films de la liste (relevées une fois par semaine, rangées dans lists « seances ») ---------- */
let SEANCES=null, seLu=false; // seLu : le relevé de la base a été demandé (sinon, c'est peut-être encore la copie de l'appareil)
async function loadSeances(){ const {data,error}=await sb.from('lists').select('state').eq('id','seances').maybeSingle(); seLu=true; if(error||!data||!data.state||!Array.isArray(data.state.films)) return; SEANCES=data.state; LOC.set('seances',SEANCES); render();
  const d=$('#ficheDlg'); if(d.open&&auCine().has(d.dataset.id)&&!d.querySelector('[data-f=cine]')) openFiche(d.dataset.id); }
const hhmm=()=>{ const d=new Date(); return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); };
const hPad=h=>String(h).padStart(5,'0');
// jours où il reste au moins une séance
function joursDe(f){ const t=today(), now=hhmm(); return Object.keys(f.j||{}).filter(d=>/^\d{4}-\d\d-\d\d$/.test(d)&&d>=t&&(d>t||f.j[d].some(x=>x.h.some(h=>hPad(h)>now)))).sort(); }
const JOURS={}; // écrire une date en toutes lettres est lent : une seule fois par jour
function jourLab(d,long){ const n=Math.round((new Date(d+'T12:00')-new Date(today()+'T12:00'))/864e5); if(n===0) return 'aujourd’hui'; if(n===1) return 'demain';
  const k=d+!!long; if(!JOURS[k]) JOURS[k]=new Date(d+'T12:00').toLocaleDateString('fr-FR',long?{weekday:'long',day:'numeric',month:'long'}:{weekday:'short',day:'numeric'}); return JOURS[k]; }
function enSalle(){ if(!SEANCES) return [];
  return SEANCES.films.map(f=>({f,o:items.get(f.id),j:joursDe(f)})).filter(x=>x.o&&!x.o.v&&whoOk(x.o)&&x.j.length)
    .sort((a,b)=>UI.salle({k:a.f.k,j:a.j,c:a.o.c},{k:b.f.k,j:b.j,c:b.o.c})||cmp([a.f.id,a.o],[b.f.id,b.o])); }
/* films de la liste qui passent en ce moment : id → {ugc, j: jours où il reste une séance} ; pastille sur l'affiche, dans la liste et sur la fiche */
const auCine=()=>new Map(!SEANCES?[]:SEANCES.films.map(f=>[f.id,{ugc:!!f.k,j:joursDe(f)}]).filter(([id,x])=>x.j.length&&items.has(id)&&!items.get(id).v));
function cineMot(x){ const n=Math.round((new Date(x.j[0]+'T12:00')-new Date(today()+'T12:00'))/864e5); return n<2?'En ce moment au ciné':'Au ciné '+jourLab(x.j[0],1); }
function openCine(id){ const f=SEANCES&&SEANCES.films.find(y=>y.id===id), o=f&&items.get(id), j=f?joursDe(f):[], t=today(), now=hhmm(); if(!o||!j.length) return false;
  const url=/^https:\/\/www\.offi\.fr\/cinema\/[a-z0-9\/-]+\.html$/.test(f.u||'')?f.u:'', maj=new Date(SEANCES.at).toLocaleDateString('fr-FR',{day:'numeric',month:'long'});
  $('#cineBody').innerHTML=`<div class="cihead">${o.p?`<img src="https://image.tmdb.org/t/p/w185${esc(o.p)}" alt="">`:''}<div><h3>${esc(o.t)}</h3><p>${esc([o.i,o.y].filter(Boolean).join(' · '))}</p><span class="cicard${f.k?'':' no'}">${f.k?'Carte UGC acceptée':'Pas avec la carte UGC'}</span><button type="button" class="cib sans" id="ciFiche" data-id="${esc(id)}">Voir la fiche${chev(1)}</button></div></div>`
    +j.map(d=>`<div class="ciday">${esc(jourLab(d,1).replace(/^./,c=>c.toUpperCase()))}</div>`+f.j[d].filter(s=>d>t||s.h.some(h=>hPad(h)>now)).map(s=>`<div class="cirow"><div><b>${esc(s.n)}</b><small>${esc([s.l,s.v].filter(Boolean).join(' · '))}</small></div><div class="hs">${s.h.map(h=>d===t&&hPad(h)<=now?`<i>${esc(h)}</i>`:esc(h)).join(' · ')}</div></div>`).join('')).join('')
    +`<div class="cifoot">${url?`<a href="${esc(url)}" target="_blank" rel="noopener">Toutes les salles ↗</a>`:'<span></span>'}<button type="button" class="btn primary" id="ciClose">Fermer</button></div><p style="color:var(--dim);font-size:12px;margin:12px 0 0">Relevé le ${esc(maj)}. Vérifie l’horaire avant de partir.</p>`;
  $('#cineDlg').showModal(); $('#cineBody').scrollTop=0; return true; }
$('#cineDlg').addEventListener('click',e=>{ const f=e.target.closest('#ciFiche'); if(f){ $('#cineDlg').close(); openFiche(f.dataset.id); return; } if(e.target===$('#cineDlg')||e.target.closest('#ciClose')) $('#cineDlg').close(); });

/* sorties récentes : déjà sorties mais encore dans À venir (1 mois pour le ciné, 2 semaines pour le streaming) */
const recents=()=>{ const t=today(); return [...items.entries()].filter(([,o])=>UP(o.c)&&!o.v&&whoOk(o)&&o.d&&!approx(o.d)&&o.d<=t).sort((a,b)=>a[1].d<b[1].d?1:a[1].d>b[1].d?-1:0); };

/* ---------- render ---------- */
// remplace le contenu en gardant les affiches déjà chargées (sinon chaque image refait un flash noir) et la position des bandeaux
/* rien n'a changé : on ne touche pas à la page (chaque retouche réveille les extensions du navigateur) */
const ecrire=(el,html,garde)=>{ if(el._h===html&&el.firstChild) return; if(garde) swapHtml(el,html); else el.innerHTML=html; el._h=html; };
function swapHtml(el,html){
  const old=new Map(); el.querySelectorAll('img').forEach(i=>{ const k=i.getAttribute('src'); if(k){ if(!old.has(k)) old.set(k,[]); old.get(k).push(i); } });
  const sl=[...el.querySelectorAll('.strip')].map(x=>x.scrollLeft);
  el.innerHTML=html;
  el.querySelectorAll('img').forEach(n=>{ const L=old.get(n.getAttribute('src')); if(!L||!L.length) return; const o=L.shift();
    [...o.attributes].forEach(at=>{ if(!n.hasAttribute(at.name)) o.removeAttribute(at.name); });
    [...n.attributes].forEach(at=>{ if(o.getAttribute(at.name)!==at.value) o.setAttribute(at.name,at.value); });
    n.replaceWith(o); });
  el.querySelectorAll('.strip').forEach((x,i)=>{ if(sl[i]) x.scrollLeft=sl[i]; });
}
/* On ne pose d'abord que les titres proches de l'écran ; la suite s'ajoute en descendant. Le vide sous la liste garde la bonne hauteur de page.
   (tout poser d'un coup bloquait la page 4 secondes sur le PC : plus de 9 000 éléments, relus en plus par chaque extension du navigateur) */
const PAS=40; let morceaux=[], poses=0, cleListe='', vide=0;
function mesure(){ const el=$('#list'), k=morceaux.length-poses, a=k?el.querySelector('.row'):null; vide=0;
  if(a){ const mur=el.classList.contains('mur'), n=mur?getComputedStyle(el).gridTemplateColumns.split(' ').length:1; vide=Math.ceil(k/n)*(a.offsetHeight+(mur?18:0)); }
  el.style.paddingBottom=vide?vide+'px':''; }
function poser(n){ const el=$('#list'), p=poses; poses=Math.min(morceaux.length,n); if(poses<=p) return; el.insertAdjacentHTML('beforeend',morceaux.slice(p,poses).join('')); el._h=morceaux.slice(0,poses).join(''); mesure(); }
/* assez de titres pour l'écran et un écran et demi plus bas, même après un grand saut */
function suite(){ for(let t=0;t<6&&poses<morceaux.length;t++){ const r=$('#list').getBoundingClientRect(), m=innerHeight*2.5-(r.bottom-vide); if(m<=0) return; poser(poses+Math.max(PAS,vide?Math.ceil(m/vide*(morceaux.length-poses)):PAS)); } }
/* la ligne d'un titre, posée si elle ne l'était pas encore */
function ligne(id){ const q=()=>$('#list').querySelector(`.row[data-id="${CSS.escape(id)}"]`); let r=q(); if(!r&&poses<morceaux.length){ const i=morceaux.findIndex(h=>h.includes(`data-id="${esc(id)}"`)); if(i>=0){ poser(i+PAS); r=q(); } } return r; }
addEventListener('scroll',suite,{passive:true}); addEventListener('resize',()=>{ mesure(); suite(); });
function render(){ pellicule();
  if(!canSort()) sorting=false;
  document.body.classList.toggle('sorting',sorting);
  viFaire(); const cnt={all:0,up:0}, LS=st.status==='seen'?[...vusListe(),...dvRangs()]:[...items].filter(([,o])=>!o.v);
  LS.forEach(([,o])=>{ if(!whoOk(o)) return; cnt[o.c]=(cnt[o.c]||0)+1; if(UP(o.c)) cnt.up++; else cnt.all++; });
  ecrire($('#tabs'),CATS.filter(([k])=>!UP(k)).map(([k,l])=>`<button class="tab${st.cat===k?' on':''}" data-k="${k}">${l}<sup>${cnt[k]||0}</sup></button>`).join(''));
  $('#upTab').classList.toggle('on',st.cat==='up'); ecrire($('#upTab'),`<span class="cal" aria-hidden="true"></span>À venir<sup>${cnt.up}</sup>`);
  document.querySelectorAll('#who button').forEach(b=>b.classList.toggle('on',b.dataset.v===st.who));
  document.querySelectorAll('#status button').forEach(b=>b.classList.toggle('on',b.dataset.v===st.status));
  const mur=wall&&!sorting; $('#list').classList.toggle('mur',mur); $('#wallBtn').hidden=sorting; $('#wallBtn').setAttribute('aria-label',mur?'Afficher en liste':'Afficher en affiches'); ecrire($('#wallBtn'),mur?'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1 3h14M1 8h14M1 13h14" fill="none" stroke="currentColor" stroke-width="2"/></svg><span>Liste</span>':'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1 1h6v6H1zM9 1h6v6H9zM1 9h6v6H1zM9 9h6v6H9z" fill="currentColor"/></svg><span>Affiches</span>');
  $('#sortBtn').hidden=sorting; $('#sortBtn').classList.toggle('off',!canSort());

  const rk=rankMap(), q=norm(st.q.trim()), nbc={}; items.forEach(o=>{ if(!o.v) nbc[o.c]=(nbc[o.c]||0)+1; });
  const isUp=st.cat==='up', inCat=o=>isUp ? UP(o.c)&&(st.upf==='all'||o.c===st.upf) : st.cat==='all' ? (!UP(o.c)||!!q) : o.c===st.cat;
  let rows=LS.filter(([,o])=>whoOk(o)&&inCat(o)&&(!q||norm(o.t+' '+o.n+' '+o.y+' '+o.i+' '+o.g).includes(q)));
  const sk=d=>!d?'9999':d.length===4?d+'-13':d; const upCmp=(a,b)=>{ const x=sk(a[1].d), y=sk(b[1].d); return x<y?-1:x>y?1:cmp(a,b); };
  rows.sort((a,b)=> isUp ? upCmp(a,b) : st.cat==='all' ? (CATORDER.indexOf(a[1].c)-CATORDER.indexOf(b[1].c))||(UP(a[1].c)?upCmp(a,b):cmp(a,b)) : cmp(a,b));
  if(st.status==='seen') rows.sort((a,b)=>(st.cat==='all'?CATORDER.indexOf(a[1].c)-CATORDER.indexOf(b[1].c):0)||(b[1].vt||0)-(a[1].vt||0)||a[1].t.localeCompare(b[1].t,'fr',{numeric:true}));
  let html='', last=null; const SAL=auCine(), M=[];
  const gkey=o=> isUp ? 'm:'+(o.d?(o.d.length===4?o.d+'-zz':o.d.slice(0,7)):'zz') : (UP(o.c)?'up':o.c);
  const gcnt={}; if(st.cat==='all'||(isUp&&st.status==='todo')) rows.forEach(([,o])=>{ const k=gkey(o); gcnt[k]=(gcnt[k]||0)+1; });
  const ghead=(k,label)=>{ const f=FOLDED.has(k); return `<div class="grp${f?' folded':''}" data-fold="${k}"><button class="fold" aria-expanded="${!f}" aria-label="${f?'Déplier':'Replier'} ${esc(label)}">▾</button><span class="gl">${esc(label)}</span><span class="gn">${gcnt[k]||0}</span></div>`; };
  if(isUp){ const uc={all:0,cine:0,stream:0}; items.forEach(o=>{ if(UP(o.c)&&o.v===(st.status==='seen')&&whoOk(o)){ uc.all++; uc[o.c]++; } });
    html+=`<div class="upf">${[['all','Tout'],['cine','Cinéma'],['stream','Streaming']].map(([k,l])=>`<button class="${st.upf===k?'on':''}" data-upf="${k}">${l}<sup>${uc[k]}</sup></button>`).join('')}</div>`; }
  else if(st.cat==='all'&&st.status==='todo'&&!q) {}
  else if(st.status==='seen'&&!q&&(st.cat==='all')) html+=recapBanner();
  rows.forEach(([id,o],i)=>{ M.push(html); html='';
    let gk=null;
    if(isUp&&st.status==='todo'){ gk=gkey(o); if(gk!==last){ html+=ghead(gk,o.d?monthLabel(o.d.length===4?o.d:o.d.slice(0,7)):'Date à venir'); last=gk; } }
    else if(st.cat==='all'&&!isUp){ gk=gkey(o); if(gk!==last){ html+=ghead(gk,gk==='up'?'À venir':CATL[o.c]); last=gk; } }
    if(gk&&FOLDED.has(gk)) return;
    let rkHtml, meta=[]; const sa=SAL.get(id), cin=sa?`<button type="button" class="bdg salle${sa.ugc?'':' sans'}" data-cine="${esc(id)}" aria-label="${esc(cineMot(sa)+', voir les séances : '+o.t)}">Au ciné</button>`:''; if(cin) meta.push(cin);
    if(o.v) rkHtml=`<div class="rk check">✓</div>`;
    else if(UP(o.c)&&o.d){ const di=dinfo(o.d); rkHtml=`<div class="rk date">${di.day}<small>${di.mon}</small></div>`;
      if(!cin||o.c!=='cine') meta.push(`<span class="bdg ${o.c}">${o.c==='cine'?'Ciné':'Streaming'}</span>`);
      if(di.out){ const ld=dinfo(leaveDate(o)); meta.push(`<span class="out">${di.rel==='aujourd’hui'?'Sort aujourd’hui':'Sorti'}</span> · passe dans ${/^t/.test(o.tm)?'les séries':'les films'} le ${ld.day} ${ld.mon}`); }
      else meta.push(`<span class="soon">${di.full} · ${di.rel}${o.de?' · date estimée':''}</span>`); }
    else if(UP(o.c)){ rkHtml=`<div class="rk date">?</div>`; if(!cin||o.c!=='cine') meta.push(`<span class="bdg ${o.c}">${o.c==='cine'?'Ciné':'Streaming'}</span>`); }
    else { const r=rk.get(id)||''; rkHtml=`<div class="rk${r&&r<=3?' podium':''}" data-pos="${r}">${r}</div>`; }
    if(o.g) meta.push(`<span class="saga">saga ${esc(o.g)}</span>`);
    const yi=[(UP(o.c)&&o.d)?'':o.y,o.i].filter(Boolean).map(esc).join(' · '); if(yi) meta.push(`<span class="yi">${yi}</span>`);
    if(o.n) meta.push(esc(o.n));
    if(o.dv) meta.push(esc(dvMot(o))); else { if(!o.w||!o.s) meta.push('Seulement '+esc(o.w?(NAMES.w||'W'):(NAMES.s||'S'))); if(!o.v){ const x=dvDe(o); if(x) meta.push(esc(x)); } }
    if(mur){ const di=!o.v&&UP(o.c)&&o.d?dinfo(o.d):null, no=!o.v&&UP(o.c)&&o.d&&!approx(o.d)&&o.d>today();
      html+=`<div class="row${o.v?' seen':''}${lastMoved===id?' moved':''}" data-id="${esc(id)}"><button type="button" class="aff" aria-label="${esc(o.t)}">${o.p?`<img src="https://image.tmdb.org/t/p/w342${esc(o.p)}" alt="" loading="lazy">`:`<span class="ph">${esc((o.t||'?').charAt(0))}</span>`}${sa?`<span class="cd${sa.ugc?'':' sans'}">Au ciné</span>`:''}<b>${esc(o.t)}</b><small>${di?(di.out?'Sorti':esc(di.rel)):esc([o.se?'Saison '+o.se:o.dv?dvSous(o):'',yearNum(o)||''].filter(Boolean).join(' · '))}${!o.w||!o.s?' · '+esc(o.w?(NAMES.w||'W'):(NAMES.s||'S')):''}${!o.v&&dvCourt(o)?' · '+esc(dvCourt(o)):''}</small></button>${no||o.dv?'':`<button class="seen-btn" data-seen aria-label="${o.v?'Remettre à voir':'Marquer comme vu'} : ${esc(o.t)}">✓</button>`}</div>`; return; }
    const r=rk.get(id), n=nbc[o.c]||0;
    html+=`<div class="row${o.v?' seen':''}${lastMoved===id?' moved':''}" data-id="${esc(id)}">
      ${rkHtml}
      ${o.p?`<img class="pst" src="https://image.tmdb.org/t/p/w92${esc(o.p)}" alt="" loading="lazy">`:`<div class="pst none">${esc((o.t||'?').charAt(0))}</div>`}
      <div class="main"><div class="ttl">${esc(o.t)}</div>${meta.length?`<div class="meta">${meta.join(' · ')}</div>`:''}</div>
      <div class="who"><button class="${o.s?'on':''}" data-p="s" aria-label="${esc(NAMES.s||'S')}">S</button><button class="${o.w?'on':''}" data-p="w" aria-label="${esc(NAMES.w||'W')}">W</button></div>
      ${o.dv?'':`<button class="seen-btn" data-seen aria-label="${o.v?'Remettre à voir':'Marquer comme vu'}" ${(!o.v&&UP(o.c)&&o.d&&!approx(o.d)&&o.d>today())?'disabled title="Pas encore sorti"':''}>✓</button>`}
      <button class="dots" aria-label="Options">⋯</button>
      <div class="arrows"><button data-mv="-1" aria-label="Monter" ${r===1?'disabled':''}>↑</button><button data-mv="1" aria-label="Descendre" ${r===n?'disabled':''}>↓</button></div>
    </div>`;
  });
  if(!rows.length) html+=mode==='loading'?'<div class="empty">Chargement…</div>' : items.size===0?'<div class="empty">La liste est vide. Appuie sur « Ajouter ».</div>' : isUp?'<div class="empty">Aucune sortie à venir ici.</div>':'<div class="empty">Rien ici avec ces filtres.</div>';
  { const el=$('#list'), cle=[st.cat,st.who,st.status,q,st.upf,mur].join('|'); if(cle!==cleListe){ cleListe=cle; poses=0; } M.push(html);
    morceaux=M.filter(Boolean); poses=sorting?morceaux.length:Math.min(morceaux.length,Math.max(poses,PAS)); html=morceaux.slice(0,poses).join('');
    if(sorting||el._h!==html||!el.firstChild){ swapHtml(el,html); el._h=html; } mesure(); suite(); }
  dessinCine(); tenir();
  document.querySelectorAll('.cols .stripw .strip').forEach(sw=>{ const upd=()=>{ const w=sw.parentNode; w.querySelector('.sarr.l').hidden=sw.scrollLeft<4; w.querySelector('.sarr.r').hidden=sw.scrollLeft+sw.clientWidth>=sw.scrollWidth-4; };
    if(!sw._u){ sw._u=1; sw.addEventListener('scroll',upd,{passive:true}); } requestAnimationFrame(upd); });
  if(lastMoved){ const el=ligne(lastMoved); if(el&&sorting){ const r=el.getBoundingClientRect(); if(r.top<170||r.bottom>innerHeight-20) el.scrollIntoView({block:'center'}); } lastMoved=null; }
}

/* ---------- events ---------- */
const tabScroll={};
function goTab(cat,keep){ if(cat===st.cat&&!keep){ return; } tabScroll[st.cat]=scrollY; st.cat=cat; render(); if(!keep) scrollTo({top:tabScroll[cat]||0}); }
$('#tabs').onclick=e=>{ const b=e.target.closest('.tab'); if(b) goTab(b.dataset.k); };
$('#upTab').onclick=()=>goTab('up');
const onStrips=e=>{
  const fo=e.target.closest('[data-fold]'); if(fo){ const k=fo.dataset.fold; if(FOLDED.has(k)) FOLDED.delete(k); else FOLDED.add(k); const y=fo.getBoundingClientRect().top; render(); const n=$('#list').querySelector(`[data-fold="${k}"]`); if(n){ scrollBy(0,n.getBoundingClientRect().top-y); n.querySelector('.fold').focus({preventScroll:true}); } return; }
  const f=e.target.closest('[data-upf]'); if(f){ st.upf=f.dataset.upf; render(); return; }
  const a=e.target.closest('[data-sarr]'); if(a){ e.stopPropagation(); const sc=a.parentNode.querySelector('.strip'); sc.scrollBy({left:+a.dataset.sarr*Math.max(240,sc.clientWidth*.8),behavior:'smooth'}); return; }
  const sn=e.target.closest('[data-suno]'); if(sn){ e.stopPropagation(); noSuite(sn.dataset.suno); return; }
  const gb=e.target.closest('[data-gl]'); if(gb){ e.stopPropagation(); const b=$('#cine .bs'); b.scrollBy({left:+gb.dataset.gl*Math.floor(b.clientWidth/(b.firstElementChild.offsetWidth+10))*(b.firstElementChild.offsetWidth+10),behavior:'smooth'}); return; }
  const pb=e.target.closest('[data-pg]'); if(pb){ e.stopPropagation(); const k=pb.closest('[data-q]').dataset.q, d=+pb.dataset.pg; const q=tourne(k,d), f=q.querySelector(`[data-pg="${d}"]:not(:disabled)`)||q.querySelector('[data-pg]:not(:disabled)'); if(f) f.focus({preventScroll:true}); return; }
  const xb=e.target.closest('[data-extra]'); if(xb){ e.stopPropagation(); const k=xb.dataset.extra; extra=k; render(); $('#cine').querySelector(`[data-extra="${k}"]`).focus({preventScroll:true}); return; }
  const sa=e.target.closest('[data-suadd]'); if(sa){ e.stopPropagation(); addSuite(sa.dataset.suadd); return; }
  const su=e.target.closest('[data-suite]'); if(su){ e.stopPropagation(); openSuite(su.dataset.suite); return; }
  const ci=e.target.closest('[data-cine]'); if(ci){ e.stopPropagation(); openCine(ci.dataset.cine); return; }
  const go=e.target.closest('[data-goto]'); if(go){ e.stopPropagation(); const id=go.dataset.goto, o=items.get(id); if(!o) return; if(UP(o.c)) st.upf='all'; goTab(UP(o.c)?'up':o.c,true); scrollTo({top:0});
    requestAnimationFrame(()=>{ const r=ligne(id); if(r){ r.classList.add('moved'); r.scrollIntoView({block:'center',behavior:'smooth'}); } }); return; }
  const g=e.target.closest('[data-goup]'); if(g){ e.stopPropagation(); st.upf='all'; goTab('up',true); scrollTo({top:0}); const id=g.dataset.goup; if(id){ lastMoved=null; requestAnimationFrame(()=>{ const r=ligne(id); if(r){ r.classList.add('moved'); r.scrollIntoView({block:'center',behavior:'smooth'}); } }); } }
};
['#cine','#list'].forEach(s=>$(s).addEventListener('click',onStrips,true));
$('#who').onclick=e=>{ const b=e.target.closest('button'); if(b){ st.who=b.dataset.v; render(); } };
$('#status').onclick=e=>{ const b=e.target.closest('button'); if(b){ st.status=b.dataset.v; render(); } };
$('#q').oninput=e=>{ st.q=e.target.value; render(); };
$('#sortBtn').onclick=()=>{ if(!canSort()){ toast(st.status==='seen'?'Repasse sur « À voir » pour classer':(st.cat==='up'||UP(st.cat))?'Les sorties à venir sont triées par date':'Choisis une catégorie pour classer'); return; } sorting=true; render(); };
$('#wallBtn').onclick=()=>{ wall=!wall; try{ localStorage.setItem('pandora:vue',wall?'mur':'liste'); }catch(e){} render(); };
$('#doneBtn').onclick=()=>{ sorting=false; render(); };

$('#list').onclick=e=>{
  const row=e.target.closest('.row'); if(!row) return; const id=row.dataset.id, o=items.get(id); if(id.startsWith('dv:')){ dvOuvrir(id); return; } if(!o) return;
  if(e.target.closest('.aff')){ openFiche(id); return; }
  if(e.target.closest('img.pst')){ $('#posterImg').src='https://image.tmdb.org/t/p/w500'+o.p; $('#posterImg').alt=o.t;
    const yr=yearNum(o);
    $('#posterCap').innerHTML=`<b>${esc(o.t)}</b>${yr?`<small>${yr}</small>`:''}<div class="plinks">${o.tm?`<button type="button" class="ptr" data-tr="${id}">▶ Bande-annonce</button>`:''}${o.tm?`<a href="${tmdbUrl(o.tm,o.se)}" target="_blank" rel="noopener">TMDB ↗</a>`:''}${lienSuivi(o)}</div>`; $('#posterDlg').showModal(); return; }
  const p=e.target.closest('.who button');
  if(p){ basculeQui(id,p.dataset.p); return; }
  if(e.target.closest('[data-seen]')){ toggleSeen(id); return; }
  if(e.target.closest('.dots')){ openMenu(id); return; }
  const mv=e.target.closest('.arrows button');
  if(mv){ const cur=rankMap().get(id); moveTo(id,cur+Number(mv.dataset.mv)); return; }
  if(sorting && e.target.closest('.rk')) openPos(id);
};

/* fiche d'un titre, ouverte depuis les affiches */
function openFiche(id){ const o=items.has(id)&&vuPar(items.get(id)); if(!o) return; const d=$('#ficheDlg'), r=rankMap().get(id), up=UP(o.c), no=!o.v&&up&&o.d&&!approx(o.d)&&o.d>today(), sa=auCine().get(id);
  const L=[CAT1[o.c]+(o.se?' · saison '+o.se:'')+(yearNum(o)?' · '+yearNum(o):''),o.i,o.g?'Saga '+o.g:'',up&&o.d?dinfo(o.d).full+(o.de?' (date estimée)':''):'',o.v?dvSaisons(o):dvDe(o),!o.v&&!up&&r?'N° '+r+' de la liste':'',o.n].filter(Boolean);
  $('#ficheBody').innerHTML=`<div class="fi">${o.p?`<img src="https://image.tmdb.org/t/p/w342${esc(o.p)}" alt="">`:''}<div><h2 id="ficheT">${esc(o.t)}</h2>${L.map(x=>`<p>${esc(x)}</p>`).join('')}${sa?`<button type="button" class="cib${sa.ugc?'':' sans'}" data-f="cine">${esc(cineMot(sa))}${chev(1)}</button>`:''}<div class="who">${['s','w'].map(k=>`<button type="button" class="${o[k]?'on':''}" data-p="${k}" aria-pressed="${!!o[k]}" aria-label="${esc(NAMES[k]||k.toUpperCase())}">${k.toUpperCase()}</button>`).join('')}</div></div></div>
    <div class="fa">${no?'':`<button type="button" class="btn primary" data-f="seen">${o.v?'Remettre à voir':'On l’a vu'}</button>`}${o.v?lienSuivi(o,'btn'):''}${o.tm?'<button type="button" class="btn" data-f="tr">Bande-annonce</button>':''}<button type="button" class="btn" data-f="menu">Options</button><button type="button" class="btn link" data-f="x">Fermer</button></div>`;
  d.dataset.id=id; if(!d.open) d.showModal(); }
$('#ficheDlg').addEventListener('click',e=>{ const d=$('#ficheDlg'), id=d.dataset.id||''; if(id.startsWith('dv:')){ if(e.target!==d) dvClic(e,id); return; } const o=items.get(id), p=e.target.closest('[data-p]'), f=e.target.closest('[data-f]'); if(!o){ d.close(); return; }
  if(p){ if(basculeQui(id,p.dataset.p)) openFiche(id); return; }
  if(!f) return; d.close(); if(f.dataset.f==='seen') toggleSeen(id); else if(f.dataset.f==='cine') openCine(id); else if(f.dataset.f==='tr') openTrailer(id); else if(f.dataset.f==='menu') openMenu(id); });
/* menu */
let menuId=null;
function openMenu(id){
  const o=items.get(id); menuId=id;
  $('#menuTitle').textContent=o.t;
  $('#mSeen').textContent=o.v?'Remettre dans « À voir »':'Marquer comme vu';
  $('#mTop').style.display=(o.v||UP(o.c))?'none':'';
  $('#menuDlg').showModal();
}
$('#mClose').onclick=()=>$('#menuDlg').close();
$('#mSeen').onclick=()=>{ $('#menuDlg').close(); toggleSeen(menuId); };
$('#mTop').onclick=()=>{ $('#menuDlg').close(); moveTo(menuId,1); toast('Mis en n°1'); };
$('#mEdit').onclick=()=>{ $('#menuDlg').close(); openEdit(menuId); };
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{ if(e.target===d) d.close(); }));
$('#posterDlg').addEventListener('click',e=>{ const t=e.target.closest('[data-tr]'); if(t){ $('#posterDlg').close(); openTrailer(t.dataset.tr); return; } if(!e.target.closest('a')) $('#posterDlg').close(); });

/* position dialog */
let posId=null;
function openPos(id){
  posId=id; const o=items.get(id), n=todoOf(o.c).length;
  $('#posTitle').textContent=o.t; $('#posLabel').textContent=`Nouvelle place (1 à ${n})`;
  $('#posIn').max=n; $('#posIn').value=rankMap().get(id)||''; $('#posDlg').showModal(); setTimeout(()=>$('#posIn').select(),50);
}
$('#posCancel').onclick=()=>$('#posDlg').close();
$('#posForm').onsubmit=e=>{ e.preventDefault(); const v=parseInt($('#posIn').value,10); $('#posDlg').close(); if(v) moveTo(posId,v); };

/* edit dialog */
let editId=null, fSe=0, tvInfo=null, fCat='film', fW=true, fS=true, delArmed=false;
function drawForm(){
  $('#fC').innerHTML=Object.entries(CAT1).map(([k,l])=>`<button type="button" class="chip${fCat===k?' on':''}" data-k="${k}">${l}</button>`).join('');
  $('#fDWrap').style.display=UP(fCat)?'':'none';
  $('#fDLbl').textContent=fCat==='stream'?'Date de sortie en streaming':'Date de sortie au cinéma';
  $('#fPosWrap').style.display=UP(fCat)?'none':'';
  document.querySelectorAll('#fWho .chip').forEach(b=>b.classList.toggle('on', b.dataset.p==='w'?fW:fS));
  const n=todoOf(fCat).filter(([k])=>k!==editId).length+1; $('#fPos').max=n;
  $('#fPos').placeholder=`à la fin (${n})`;
}
$('#fC').onclick=e=>{ const b=e.target.closest('.chip'); if(b){ fCat=b.dataset.k; drawForm(); } };
$('#fWho').onclick=e=>{ const b=e.target.closest('.chip'); if(!b) return;
  if(b.dataset.p==='w'){ if(fW&&!fS) return toast('Il faut au moins une personne'); fW=!fW; } else { if(fS&&!fW) return toast('Il faut au moins une personne'); fS=!fS; } drawForm(); };
function openEdit(id){ curColl=0; curAni=null;
  editId=id||null; const o=id?items.get(id):null;
  fCat=o?o.c:(st.cat==='up'?(st.upf==='stream'?'stream':'cine'):st.cat!=='all'?st.cat:'film'); fW=o?o.w:true; fS=o?o.s:true;
  $('#editTitle').textContent=o?'Modifier':'Ajouter un titre'; $('#saveBtn').textContent=o?'Enregistrer':'Ajouter';
  $('#delBtn').style.display=o?'':'none'; delArmed=false; $('#delBtn').textContent='Supprimer';
  curTm=o?o.tm:''; curP=o?o.p:''; fSe=o?o.se:0; tvInfo=null; drawSeasons(); if(o&&/^t\d+$/.test(o.tm)) loadSeasons(o.tm.slice(1),o.t,o.se);
  $('#fT').value=o?o.t:''; $('#fN').value=o?o.n:''; $('#fY').value=o?o.y:''; $('#fI').value=o?o.i:''; $('#fG').value=o?o.g:''; hideSug(); $('#fD').value=o?(o.de&&o.d?(o.d.endsWith('-12-31')?o.d.slice(0,4):o.d.slice(5,7)+'/'+o.d.slice(0,4)):isoToFr(o.d)):'';
  $('#fPos').value=o&&!o.v?(rankMap().get(id)||''):'';
  drawForm(); $('#editDlg').showModal(); if(!o) setTimeout(()=>$('#fT').focus(),50);
}
$('#addBtn').onclick=()=>{ if(!blocked()) openEdit(null); };

/* ---------- suggestions (titre, saga, réalisateur) : TMDB en direct ---------- */
const snorm=x=>(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').normalize('NFC').replace(/[^\p{L}\p{N}]+/gu,' ').trim(); // garde le coréen, le japonais, etc.
const IMG='https://image.tmdb.org/t/p/';
const tmCache=new Map(), latin=t=>/[a-zà-ÿ]/i.test(t);
/* pas de titre français : TMDB répond en coréen, en thaï, en japonais… On prend alors le titre anglais (une seule demande de plus, et seulement dans ce cas) */
async function lisible(j,path,params){ const L=j&&(j.results||j.parts)||(j&&j.id?[j]:[]), n=x=>x.title||x.name||'', k=x=>(x.media_type||'')+x.id;
  if(params.language||!/^\/(search\/(multi|movie|tv)|(movie|tv|collection)\/\d+)$/.test(path)||!L.some(x=>n(x)&&!latin(n(x))&&x.media_type!=='person')) return j;
  try{ const e=await tmdb(path,{...params,language:'en-US'}), E=new Map((e.results||e.parts||[e]).map(x=>[k(x),n(x)])); L.forEach(x=>{ const t=E.get(k(x)); if(n(x)&&!latin(n(x))&&t&&latin(t)) x[x.title?'title':'name']=t; }); }catch(e){} return j; }
/* des noms de personnes qu'on peut lire */
const noms=L=>(L||[]).map(c=>c.name).filter(n=>n&&latin(n)).join(', ');
async function tmdb(path,params={}){
  const qs=new URLSearchParams({path,...params}).toString();
  if(tmCache.has(qs)) return tmCache.get(qs);
  const p=(async()=>{
    let {data:{session}}=await sb.auth.getSession();
    const call=tok=>fetch(SB_URL+'/functions/v1/tmdb?'+qs,{headers:{Authorization:'Bearer '+tok,apikey:SB_KEY}});
    let r=await call(session&&session.access_token);
    if(r.status===401){ const {data}=await sb.auth.refreshSession(); if(data&&data.session) r=await call(data.session.access_token); }
    if(!r.ok) throw new Error('tmdb '+r.status);
    return lisible(await r.json(),path,params);
  })();
  tmCache.set(qs,p); p.catch(()=>tmCache.delete(qs)); return p;
}
function hideSug(){ $('#sugT').hidden=true; $('#sugG').hidden=true; $('#sugI').hidden=true; }
function sagas(){ const m=new Map(); for(const o of items.values()) if(o.g){ const k=snorm(o.g); const e=m.get(k)||{g:o.g,n:0}; e.n++; m.set(k,e);} return [...m.values()]; }
function canonSaga(g){ if(!g) return ''; const k=snorm(g); const e=sagas().find(x=>snorm(x.g)===k); return e?e.g:g.charAt(0).toUpperCase()+g.slice(1); }
function cleanSaga(n){ return String(n||'').replace(/\s*[-–:]\s*(la\s+)?(saga|collection|trilogie|franchise)$/i,'').replace(/^(la\s+)?(saga|collection|trilogie)\s+(de\s+|d['’])?/i,'').replace(/\s*\((saga|collection)\)$/i,'').replace(/\s+007$/,'').trim(); }
function drawSugG(){
  const q=snorm($('#fG').value), box=$('#sugG'); let list=sagas();
  list=q?list.filter(x=>snorm(x.g).includes(q)).sort((a,b)=>(snorm(a.g).startsWith(q)?0:1)-(snorm(b.g).startsWith(q)?0:1)||a.g.localeCompare(b.g)):list.sort((a,b)=>b.n-a.n||a.g.localeCompare(b.g));
  const exact=list.some(x=>snorm(x.g)===q);
  let h=list.slice(0,8).map(x=>`<button type="button" data-g="${esc(x.g)}"><span class="st"><b>${esc(x.g)}</b></span><span class="cnt">${x.n} titre${x.n>1?'s':''}</span></button>`).join('');
  if(q&&!exact) h+=`<button type="button" data-g="${esc($('#fG').value.trim())}"><span class="st"><b>Nouvelle saga « ${esc($('#fG').value.trim())} »</b></span></button>`;
  if(!h){ box.hidden=true; return; }
  box.innerHTML=(q?'':'<h6>Sagas déjà dans la liste</h6>')+h; box.hidden=false;
}
$('#fG').addEventListener('focus',()=>{ $('#sugT').hidden=true; $('#sugI').hidden=true; drawSugG(); });
$('#fG').addEventListener('input',drawSugG);
$('#sugG').addEventListener('mousedown',e=>e.preventDefault());
$('#sugG').onclick=e=>{ const b=e.target.closest('button'); if(!b) return; $('#fG').value=b.dataset.g; $('#sugG').hidden=true; };

const CATTAG={film:'Film',serie:'Série',afilm:'Film anim.',aserie:'Série anim.',anime:'Animé',cine:'Ciné',stream:'Streaming'};
const yearOf=d=>(d||'').slice(0,4);
function guessCat(r){
  const tv=r.media_type==='tv', anim=(r.genre_ids||[]).includes(16), jp=r.original_language==='ja'||(r.origin_country||[]).includes('JP');
  if(tv) return (r.first_air_date||'')>today()?'stream':anim?(jp?'anime':'aserie'):'serie';
  if((r.release_date||'')>today()) return 'cine';
  return anim?(jp?'anime':'afilm'):'film';
}
let tmFirst=false, tmQ='', tmRes=null, tmErr='', tmBusy=false, tmTimer=null, tmSaga=null;
let pendingSe=0;
function searchTMDB(raw){
  clearTimeout(tmTimer);
  const sm=raw.match(SEASON_RE); if(sm&&baseTitle(raw).length>=2) raw=baseTitle(raw);
  const all=raw.trim().split(/\s+/), yrs=all.filter(t=>/^(19|20)\d\d$/.test(t)), qtxt=all.filter(t=>!yrs.includes(t)).join(' ');
  const key=snorm(raw);
  // lien ou identifiant TMDB collé : on va chercher directement la fiche
  const lk=raw.match(/(?:themoviedb\.org\/)?\b(tv|movie)\/(\d+)/i);
  if(lk){ if(key===tmQ) return; tmQ=key; tmRes=null; tmErr=''; tmBusy=true; tmSaga=null;
    tmTimer=setTimeout(async()=>{ try{ const t=lk[1].toLowerCase(), d=await tmdb('/'+t+'/'+lk[2]); if(tmQ!==key) return;
        tmRes=[{...d,media_type:t,genre_ids:(d.genres||[]).map(g=>g.id)}]; }
      catch(e){ if(tmQ===key){ tmRes=[]; tmErr='Fiche TMDB introuvable avec ce lien.'; } }
      if(tmQ===key){ tmBusy=false; if($('#editDlg').open) drawSugT(); } },150); return; }
  if(snorm(qtxt).length<2){ tmQ=''; tmRes=null; return; }
  if(key===tmQ) return; tmQ=key; tmRes=null; tmErr=''; tmBusy=true; tmSaga=null;
  tmTimer=setTimeout(async()=>{
    try{
      const [multi,coll,tvs,mvs]=await Promise.all([tmdb('/search/multi',{query:qtxt,include_adult:'false'}),tmdb('/search/collection',{query:qtxt}),
        tmdb('/search/tv',{query:qtxt,include_adult:'false'}).catch(()=>({})),tmdb('/search/movie',{query:qtxt,include_adult:'false'}).catch(()=>({}))]);
      if(tmQ!==key) return;
      // on fusionne : recherche globale + séries + films
      const seen=new Set(), pool=[];
      [...(multi.results||[]),...(tvs.results||[]).map(r=>({...r,media_type:'tv'})),...(mvs.results||[]).map(r=>({...r,media_type:'movie'}))].forEach(r=>{
        if(!(r.media_type==='movie'||r.media_type==='tv')||!(r.title||r.name)) return; const k=r.media_type+r.id; if(seen.has(k)) return; seen.add(k); pool.push(r); });
      const qn=snorm(qtxt), exact=r=>[r.title,r.name,r.original_title,r.original_name].some(x=>x&&snorm(x)===qn);
      let res=[...pool.filter(exact),...pool.filter(r=>!exact(r))];
      // saga : si le texte tapé correspond au nom d'une collection, on montre ses films dans l'ordre de sortie
      const q=snorm(qtxt), c=(coll.results||[]).find(c=>{ const n=snorm(cleanSaga(c.name)); return n&&(n.startsWith(q)||q.startsWith(n)); });
      if(c&&q.length>=3){
        const full=await tmdb('/collection/'+c.id);
        if(tmQ!==key) return;
        const parts=(full.parts||[]).filter(p=>p.title).map(p=>({...p,media_type:'movie'})).sort((a,b)=>(a.release_date||'9999').localeCompare(b.release_date||'9999'));
        if(parts.length>1){ tmSaga={name:cleanSaga(full.name||c.name),parts}; const ids=new Set(parts.map(p=>p.id)); res=res.filter(r=>!(r.media_type==='movie'&&ids.has(r.id))); }
      }
      if(yrs.length){ const f=res.filter(r=>yrs.includes(yearOf(r.release_date||r.first_air_date))); if(f.length) res=f;
        if(tmSaga){ const fs=tmSaga.parts.filter(r=>yrs.includes(yearOf(r.release_date))); if(fs.length) tmSaga.parts=fs; } }
      tmRes=res.slice(0,14);
      const top=tmRes[0]; tmFirst=!!(top&&tmSaga&&snorm(top.title||top.name)===q&&(top.vote_count||0)>Math.max(...tmSaga.parts.map(x=>x.vote_count||0)));
    }catch(e){ if(tmQ===key){ tmRes=[]; tmErr='La recherche n’a pas marché, réessaie dans un instant.'; } }
    if(tmQ===key){ tmBusy=false; if($('#editDlg').open) drawSugT(); }
  },280);
}
/* doublons : même fiche TMDB (et même saison), ou même titre */
function findDup(tm,se,t,exceptId){ const k=snorm(t);
  for(const [id,o] of items){ if(id===exceptId) continue;
    if(!exceptId&&vuSeul(o)) continue; // vu par un seul : l'autre peut le mettre dans « À voir »
    if(tm&&o.tm===tm&&(o.se||0)===(se||0)) return o;
    if(k&&snorm(o.t)===k&&!(tm&&o.tm&&o.tm!==tm)) return o; } // même titre mais autre fiche TMDB : pas un doublon
  return null; }
function ownedTm(r){ const tm=(r.media_type==='tv'?'t':'m')+r.id; return [...items.values()].find(o=>o.tm===tm&&!(o.se>0)&&!vuSeul(o)); }
function resBtn(r,k,src){
  const tv=r.media_type==='tv', t=tv?r.name:r.title, o=tv?r.original_name:r.original_title, y=yearOf(tv?r.first_air_date:r.release_date);
  const img=r.poster_path?`<img class="sp" src="${IMG}w92${esc(r.poster_path)}" alt="" loading="lazy">`:'<span class="sp"></span>';
  const own=ownedTm(r), q=vuQui({tm:(tv?'t':'m')+r.id,se:0}), vu=own?'':dvDe({tm:(tv?'t':'m')+r.id,se:0});
  return `<button type="button" data-src="${src}" data-k="${k}"${own?' class="own"':''}>${img}<span class="st"><b>${esc(t)}</b><small>${esc([y||'à venir',vu||(o&&o!==t?o:'')].filter(Boolean).join(' · '))}</small></span><span class="tag">${own?(own.v?'déjà vu':'déjà ajouté'):q.w&&q.s?'déjà vu':CATTAG[guessCat(r)]}</span></button>`;
}
function drawSugT(){
  const raw=$('#fT').value.trim(), q=snorm(raw), box=$('#sugT');
  if(q.length<2||editId){ box.hidden=true; return; }
  searchTMDB(raw);
  const loc=[...items.values()].filter(o=>snorm(o.t).includes(q)&&!vuSeul(o)).slice(0,4);
  let h='';
  if(loc.length) h+='<h6>Déjà dans la liste</h6>'+loc.map(o=>`<button type="button" data-own="1">${o.p?`<img class="sp" src="${IMG}w92${esc(o.p)}" alt="">`:'<span class="sp"></span>'}<span class="st"><b>${esc(o.t)}</b><small>${esc([o.y,o.i,o.v?'déjà vu':CATTAG[o.c]].filter(Boolean).join(' · '))}</small></span></button>`).join('');
  if(tmBusy||!tmRes) h+='<div class="msg" style="display:flex;gap:10px;align-items:center"><span class="spin"></span>Recherche…</div>';
  else {
    const hs=tmSaga&&tmSaga.parts.length?`<h6>Saga ${esc(tmSaga.name)}</h6>`+tmSaga.parts.slice(0,10).map((r,k)=>resBtn(r,k,'s')).join(''):'';
    const hr=tmRes.length?'<h6>Films et séries</h6>'+tmRes.map((r,k)=>resBtn(r,k,'r')).join(''):'';
    h+=tmFirst?hr+hs:hs+hr;
    if(!tmRes.length&&!(tmSaga&&tmSaga.parts.length)) h+=`<div class="msg">${esc(tmErr||'Rien trouvé sur TMDB. Tu peux remplir à la main : le titre tapé sera gardé.')}</div>`;
  }
  h+='<div class="msg tmdbn">Recherche fournie par TMDB · pas trouvé ? colle le lien de la fiche TMDB</div>';
  box.innerHTML=h; box.hidden=false;
}
/* ---------- saisons : ajouter une série entière ou une seule saison ---------- */
const SEASON_RE=/\s*(?:[·:\-–]\s*)?(?:saison|season|s)\s*0*(\d{1,3})\s*$/i;
const baseTitle=t=>(t||'').replace(SEASON_RE,'').trim();
function drawSeasons(){
  const w=$('#fSeWrap'), ss=(/^t/.test(curTm||'')&&tvInfo&&tvInfo.seasons)||[];
  if(!ss.length){ w.hidden=true; $('#fSe').innerHTML=''; return; } w.hidden=false;
  $('#fSe').innerHTML=`<button type="button" class="chip${fSe?'':' on'}" data-se="0">Toute la série</button>`+ss.map(x=>`<button type="button" class="chip${fSe===x.n?' on':''}" data-se="${x.n}" title="${esc(x.name)}">S${x.n}${x.date>today()||!x.date?' <small>· à venir</small>':''}</button>`).join('');
}
function tvCat(){ return tvInfo.anim?(tvInfo.jp?'anime':'aserie'):'serie'; }
function applySeason(n){
  fSe=n; const b=tvInfo; if(!b) return;
  const x=b.seasons.find(x=>x.n===n);
  $('#fT').value=x?b.name+' · Saison '+n:b.name;
  curP=(x&&x.poster)||b.poster||curP;
  const dt=x?x.date:b.first;
  $('#fY').value=x?(yearOf(x.date)||''):b.years;
  if(dt&&dt>today()){ fCat='stream'; $('#fD').value=isoToFr(dt); }
  else if(!dt&&x){ fCat='stream'; $('#fD').value=''; }
  else { fCat=tvCat(); $('#fD').value=''; }
  drawSeasons(); drawForm();
}
function setTvInfo(d,name){
  const y1=yearOf(d.first_air_date), y2=yearOf(d.last_air_date), ended=d.status==='Ended'||d.status==='Canceled';
  tvInfo={name:baseTitle(name||d.name), poster:d.poster_path||'', first:d.first_air_date||'', years:!y1?'':ended?(y2&&y2!==y1?y1+'–'+y2:y1):y1+'–',
    anim:(d.genres||[]).some(g=>g.id===16), jp:d.original_language==='ja'||(d.origin_country||[]).includes('JP'),
    seasons:(d.seasons||[]).filter(x=>x.season_number>0).map(x=>({n:x.season_number,name:x.name||'',date:x.air_date||'',poster:x.poster_path||''}))};
  // saison annoncée mais pas encore listée par TMDB : on propose la suivante
  const last=d.next_episode_to_air&&d.next_episode_to_air.season_number;
  if(last&&!tvInfo.seasons.some(x=>x.n===last)) tvInfo.seasons.push({n:last,name:'',date:d.next_episode_to_air.air_date||'',poster:''});
  // série encore en production : on propose toujours la saison suivante, même si TMDB ne l'a pas encore créée
  if((d.in_production||d.status==='Returning Series')&&!tvInfo.seasons.some(x=>!x.date||x.date>today())){ const mx=Math.max(0,...tvInfo.seasons.map(x=>x.n)); tvInfo.seasons.push({n:mx+1,name:'',date:'',poster:''}); }
}
async function loadSeasons(id,title,se){ try{ const d=await tmdb('/tv/'+id); if(!$('#editDlg').open||curTm!=='t'+id) return; setTvInfo(d,title); fSe=se||0; drawSeasons(); }catch(e){} }
$('#fSe').onclick=e=>{ const b=e.target.closest('.chip'); if(b) applySeason(+b.dataset.se); };
let curColl=0, curAni=null;
async function pickTMDB(r){
  const tv=r.media_type==='tv'; curColl=0; curAni=null;
  if(!editId&&!tv){ const own=ownedTm(r); if(own){ toast('« '+own.t+' » est déjà dans la liste'+(own.v?' (déjà vu)':'')); return; } }
  $('#fT').value=tv?r.name:r.title; hideSug();
  try{
    if(tv){
      const d=await tmdb('/tv/'+r.id);
      setTvInfo(d,r.name); fSe=0;
      const y1=yearOf(d.first_air_date), y2=yearOf(d.last_air_date), ended=d.status==='Ended'||d.status==='Canceled';
      $('#fY').value=!y1?'':ended?(y2&&y2!==y1?y1+'–'+y2:y1):y1+'–';
      $('#fI').value=noms(d.created_by)||((d.production_companies||[])[0]||{}).name||((d.networks||[])[0]||{}).name||'';
      $('#fG').value='';
      const anim=(d.genres||[]).some(g=>g.id===16), jp=d.original_language==='ja'||(d.origin_country||[]).includes('JP');
      if(anim&&jp) curAni={tv:true,title:d.name||r.name,orig:d.original_name||'',year:+yearOf(d.first_air_date)||0};
      const fa=d.first_air_date||''; if(fa>today()){ fCat='stream'; $('#fD').value=isoToFr(fa); } else { fCat=anim?(jp?'anime':'aserie'):'serie'; $('#fD').value=''; }
    } else {
      const d=await tmdb('/movie/'+r.id,{append_to_response:'credits,release_dates'});
      const fr=((d.release_dates&&d.release_dates.results)||[]).find(x=>x.iso_3166_1==='FR');
      const frDate=fr?((fr.release_dates.find(x=>x.type===3)||fr.release_dates.find(x=>x.type===2)||{}).release_date||'').slice(0,10):'';
      const so=streamOnly(d.release_dates);
      const date=(so&&digitalDate(d.release_dates))||frDate||d.release_date||'';
      $('#fY').value=yearOf(d.release_date)||yearOf(date);
      $('#fI').value=((d.credits&&d.credits.crew)||[]).filter(c=>c.job==='Director').map(c=>c.name).join(', ');
      $('#fG').value=d.belongs_to_collection?canonSaga(cleanSaga(d.belongs_to_collection.name)):''; curColl=d.belongs_to_collection?d.belongs_to_collection.id:0;
      const anim=(d.genres||[]).some(g=>g.id===16), jp=d.original_language==='ja';
      if(anim&&jp&&!d.belongs_to_collection) curAni={tv:false,title:d.title||r.title,orig:d.original_title||'',year:+yearOf(d.release_date)||0};
      if(date&&date>today()){ fCat=so?'stream':'cine'; $('#fD').value=isoToFr(date); } else { fCat=anim?(jp?'anime':'afilm'):'film'; $('#fD').value=''; }
    }
    curTm=(tv?'t':'m')+r.id; curP=r.poster_path||'';
    if(tv){ const want=pendingSe&&tvInfo.seasons.some(x=>x.n===pendingSe)?pendingSe:0; if(want) applySeason(want); else drawSeasons(); } else { tvInfo=null; fSe=0; drawSeasons(); }
    pendingSe=0; drawForm();
    const ownTv=tv&&[...items.values()].find(o=>o.tm==='t'+r.id&&!vuSeul(o));
    if(ownTv&&!fSe) toast('Déjà dans la liste : choisis la saison à ajouter à part');
  }catch(e){ pendingSe=0; curTm=(tv?'t':'m')+r.id; curP=r.poster_path||''; drawForm(); toast('Détails indisponibles, complète à la main'); }
}
$('#fT').addEventListener('input',drawSugT);
$('#fT').addEventListener('focus',()=>{ $('#sugG').hidden=true; $('#sugI').hidden=true; drawSugT(); });
$('#fT').addEventListener('keydown',e=>{ if(e.key==='Enter'&&!$('#sugT').hidden){ const f=$('#sugT').querySelector('[data-src]'); if(f){ e.preventDefault(); f.click(); } } if(e.key==='Escape') $('#sugT').hidden=true; });
$('#sugT').addEventListener('mousedown',e=>e.preventDefault());
$('#sugT').onclick=e=>{ const b=e.target.closest('button'); if(!b) return;
  if(b.dataset.own){ toast('Ce titre est déjà dans la liste'); return; }
  const r=b.dataset.src==='s'?tmSaga&&tmSaga.parts[+b.dataset.k]:tmRes&&tmRes[+b.dataset.k];
  const sm=$('#fT').value.match(SEASON_RE); pendingSe=sm&&baseTitle($('#fT').value).length>=2?+sm[1]:0; if(r) pickTMDB(r); };

// réalisateurs / créateurs : ceux de la liste d'abord, puis TMDB
let piQ='', piRes=null, piTimer=null;
function drawSugI(){
  const box=$('#sugI'), last=$('#fI').value.split(/,\s*/).pop(), q=snorm(last);
  if(q.length<2){ box.hidden=true; return; }
  const toks=q.split(' '), m=new Map();
  for(const o of items.values()) if(o.i) o.i.split(/, | & | · /).forEach(n=>{ n=n.trim(); const k=snorm(n); if(k.length<2||!toks.every(t=>(' '+k).includes(' '+t))) return; const e=m.get(k)||{n,c:0}; e.c++; m.set(k,e); });
  const loc=[...m.values()].sort((a,b)=>b.c-a.c).slice(0,4);
  if(q!==piQ){ piQ=q; piRes=null; clearTimeout(piTimer);
    piTimer=setTimeout(async()=>{ try{ const j=await tmdb('/search/person',{query:last.trim()}); if(piQ===q){ piRes=(j.results||[]).filter(p=>p.name).sort((a,b)=>b.popularity*(b.known_for_department==='Directing'?3:1)-a.popularity*(a.known_for_department==='Directing'?3:1)).slice(0,6); if(document.activeElement===$('#fI')) drawSugI(); } }catch(e){ piRes=[]; } },280); }
  const seen=new Set(loc.map(e=>snorm(e.n)));
  const tm=(piRes||[]).filter(p=>!seen.has(snorm(p.name)));
  const DEP={Directing:'Réalisation',Acting:'Acteur·rice',Writing:'Scénario',Production:'Production',Creator:'Création'};
  let h=loc.map(e=>`<button type="button" data-n="${esc(e.n)}"><span class="st"><b>${esc(e.n)}</b></span><span class="cnt">${e.c} dans la liste</span></button>`).join('');
  h+=tm.map(p=>`<button type="button" data-n="${esc(p.name)}"><span class="st"><b>${esc(p.name)}</b><small>${esc([DEP[p.known_for_department]||p.known_for_department,(p.known_for||[]).slice(0,2).map(k=>k.title||k.name).join(', ')].filter(Boolean).join(' · '))}</small></span></button>`).join('');
  if(!piRes&&!h) h='<div class="msg" style="display:flex;gap:10px;align-items:center"><span class="spin"></span>Recherche…</div>';
  if(!h||(loc.length===1&&!tm.length&&snorm(loc[0].n)===q)){ box.hidden=true; return; }
  box.innerHTML=h; box.hidden=false; }
$('#fI').addEventListener('input',drawSugI);
$('#fI').addEventListener('focus',()=>{ $('#sugT').hidden=true; $('#sugG').hidden=true; drawSugI(); });
$('#fI').addEventListener('blur',()=>setTimeout(()=>{ $('#sugI').hidden=true; },150));
$('#fI').addEventListener('keydown',e=>{ if(e.key==='Enter'&&!$('#sugI').hidden){ const f=$('#sugI').querySelector('button'); if(f){ e.preventDefault(); f.click(); } } if(e.key==='Escape') $('#sugI').hidden=true; });
$('#sugI').addEventListener('mousedown',e=>e.preventDefault());
$('#sugI').onclick=e=>{ const b=e.target.closest('button'); if(!b) return; const parts=$('#fI').value.split(/,\s*/); parts[parts.length-1]=b.dataset.n; $('#fI').value=parts.join(', '); $('#sugI').hidden=true; };
$('#editDlg').addEventListener('close',hideSug);
document.addEventListener('pointerdown',e=>{ if(!e.target.closest('#sugT,#fT')) $('#sugT').hidden=true; if(!e.target.closest('#sugG,#fG')) $('#sugG').hidden=true; });

$('#fD').addEventListener('input',e=>{ if(e.inputType&&e.inputType.startsWith('delete')) return;
  const v=$('#fD').value.replace(/\D/g,'').slice(0,8), yr=x=>/^(19|20)\d\d$/.test(x);
  // aaaa seule, ou mm/aaaa, sinon jj/mm/aaaa
  $('#fD').value=v.length===4&&yr(v)?v : v.length===6&&+v.slice(0,2)>=1&&+v.slice(0,2)<=12&&yr(v.slice(2))?v.slice(0,2)+'/'+v.slice(2)
    : v.length>4?v.slice(0,2)+'/'+v.slice(2,4)+'/'+v.slice(4):v.length>2?v.slice(0,2)+'/'+v.slice(2):v; });
$('#cancelBtn').onclick=()=>$('#editDlg').close();
$('#delBtn').onclick=()=>{
  const o=items.get(editId); if(!o) return;
  if(!delArmed){ delArmed=true; $('#delBtn').textContent='Sûr ? Retouche pour supprimer'; return; }
  $('#editDlg').close(); remove(editId); toast('« '+o.t+' » supprimé');
};
$('#editForm').onsubmit=async e=>{
  e.preventDefault();
  const t=$('#fT').value.trim(); if(!t) return $('#fT').focus();
  const dRaw=$('#fD').value.trim(), dIso=UP(fCat)?frToIso(dRaw):'', d=fullD(dIso), de=dIso&&dIso.length<10?1:0;
  if(UP(fCat)&&dRaw&&!d){ toast('Date invalide : jj/mm/aaaa, ou mm/aaaa si on ne connaît que le mois, ou aaaa'); $('#fD').focus(); return; }
  const n=$('#fN').value.trim(), y=$('#fY').value.trim(), inf=$('#fI').value.trim(), g=$('#fG').value.trim(), pos=parseInt($('#fPos').value,10);
  const dup=findDup(curTm,/^t/.test(curTm)?fSe:0,t,editId);
  if(dup){ toast('« '+dup.t+' » est déjà dans la liste'+(dup.v?' (déjà vu)':'')+(/^t/.test(curTm)&&!editId?' : choisis une autre saison':'')); return; }
  $('#editDlg').close();
  if(editId){
    const o=items.get(editId); if(!o) return;
    const moved=o.c!==fCat, old=rankMap().get(editId);
    await put(editId,{...o,t,se:/^t/.test(curTm)?fSe:0,c:fCat,k:(o.c==='stream'&&fCat==='cine')?'c':(fCat==='stream'?'':(UP(o.c)&&!UP(fCat))?'n':o.k),w:fW,s:fS,d,de,n,y,i:inf,g,tm:curTm,p:curP,r:moved?lastRank(fCat)+1000:o.r});
    if(!UP(fCat)&&!o.v&&pos&&(moved||pos!==old)) moveTo(editId,pos);
    toast('Modifié');
  } else {
    const id='i'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
    await put(id,{t,se:/^t/.test(curTm)?fSe:0,c:fCat,k:'',w:fW,s:fS,d,de,n,y,i:inf,g,tm:curTm,p:curP,r:lastRank(fCat)+1000,v:false,a:Date.now()},true);
    if(!UP(fCat)&&pos) await moveTo(id,pos);
    if(st.cat!=='all') st.cat=UP(fCat)?'up':fCat; st.status='todo'; st.q=''; $('#q').value='';
    lastMoved=id; render(); toast('« '+t+' » ajouté'); UI.fait('a ajouté « '+t+' »');
    if(curColl&&/^m/.test(curTm)) offerSaga(curColl,id,{c:fCat,w:fW,s:fS,g,keepPos:!!pos});
    else {
      // série ajoutée saison par saison : on propose les saisons suivantes, chacune sur sa ligne
      const tvId=/^t/.test(curTm)?+curTm.slice(1):0, b=tvInfo, extra=[];
      const split=tvId&&!fSe&&b&&b.seasons.length>1, few=split&&b.seasons.length<=10;
      if(tvId&&b&&(fSe>0||split)) for(const x of b.seasons) if(x.n>fSe&&![...items.values()].some(o=>o.tm===curTm&&(o.se||0)===x.n))
        extra.push({kind:'t',id:tvId,se:x.n,title:b.name+' · Saison '+x.n,date:x.date||'',poster:x.poster||b.poster||'',off:split&&!few});
      const sctx={w:fW,s:fS,keepPos:!!pos,inf,tvb:b?{anim:b.anim,jp:b.jp}:null,split:!!split};
      if(curAni&&curTm) offerAnime({...curAni,...sctx},id,extra); else if(extra.length) offerSeasons(id,sctx,extra);
    }
  }
};

/* titres liés proposés juste après un ajout : reste d'une saga (collection TMDB) ou, pour un animé, suites/films/spin-offs (AniList) */
let sagaCtx=null;
const REL_FR={SEQUEL:'suite',PREQUEL:'préquelle',SIDE_STORY:'histoire parallèle',SPIN_OFF:'spin-off',PARENT:'œuvre principale',ALTERNATIVE:'autre version',SUMMARY:'résumé'};
function sugOpen(title,sub,entries,ctx){
  const t=today(), SL=ctx.split?'Une ligne par saison':'Saisons suivantes', grpOf=p=>p.se?SL:p.kind==='t'?'Séries':'Films', ORD=[SL,'Séries','Films'];
  entries=[...entries].sort((a,b)=>ORD.indexOf(grpOf(a))-ORD.indexOf(grpOf(b))||(a.date||'9999').localeCompare(b.date||'9999')||(a.se||0)-(b.se||0));
  sagaCtx={entries,ctx}; const groups=ORD.filter(g=>entries.some(p=>grpOf(p)===g));
  $('#sagaTitle').textContent=title; $('#sagaSub').textContent=sub;
  $('#sagaList').innerHTML=groups.map(g=>(groups.length>1?`<div class="sgh"><span>${g}</span><button type="button" data-grp="${g}">tout / rien</button></div>`:'')+entries.map((p,k)=>{ if(grpOf(p)!==g) return ''; const fut=!p.date||p.date>t;
    return `<label class="sgi"><input type="checkbox" data-k="${k}" data-g="${g}"${p.off?'':' checked'}>${p.poster?`<img src="${IMG}w92${esc(p.poster)}" alt="">`:'<span class="ph"></span>'}<span><b>${esc(p.title||'')}</b><small>${[p.date?p.date.slice(0,4):'date inconnue',fut?'à venir':'',p.note||''].filter(Boolean).map(esc).join(' · ')}</small></span></label>`; }).join('')).join('');
  sagaCount(); $('#sagaDlg').showModal();
}
async function offerSaga(cid,addedId,ctx){
  let col; try{ col=await tmdb('/collection/'+cid); }catch(e){ return; }
  const added=items.get(addedId); if(!added) return;
  const have=new Set([...items.values()].map(o=>o.tm));
  // les films de cette saga déjà dans la liste mais sans saga notée la reçoivent (utile pour l'ordre des tirages)
  const ids=new Set((col.parts||[]).map(p=>'m'+p.id)), gname=ctx.g||cleanSaga(col.name);
  for(const [iid,o] of items) if(ids.has(o.tm)&&!o.g&&gname) patch(iid,{g:gname},true);
  const parts=(col.parts||[]).filter(p=>p&&p.id&&!have.has('m'+p.id)).sort((a,b)=>(a.release_date||'9999').localeCompare(b.release_date||'9999'));
  if(!parts.length){ render(); return; }
  sugOpen('Le reste de la saga '+gname+' ?','« '+added.t+' » est ajouté. Coche les autres films à mettre dans la liste (ils seront rangés dans l\'ordre de sortie).',
    parts.map(p=>({kind:'m',id:p.id,title:p.title,date:p.release_date||'',poster:p.poster_path||''})),{...ctx,g:gname,addedId});
}
/* ---------- déjà vu : ce que chacun avait vu avant Pandora (AniList, Letterboxd, Serializd) ----------
   Rangé à part, dans lists « dejavu » { v, L:{ clé:{ t, c, y, tm, p, w, s, sw, ss, al, ns, lg, ge, ck } } } : ne compte pas dans « Notre année » (vu chacun, pas forcément ensemble).
   sw / ss = saisons vues par chacun ; ck = fiche TMDB déjà lue (titre français, affiche). */
let DV=new Map(), DVT=new Map(), dvLu=false;
const dvNum=L=>Array.isArray(L)?[...new Set(L.filter(n=>Number.isInteger(n)&&n>0&&n<200))].sort((a,b)=>a-b).slice(0,60):[];
const dvClean=o=>({...clean({...o,v:true,vt:0,n:'',se:0}),c:UP(o.c)||!CAT1[o.c]?'film':o.c,co:Number.isInteger(o.co)&&o.co>=-1&&o.co<1e9?o.co:0,sw:dvNum(o.sw),ss:dvNum(o.ss),dv:1});
const dvPack=o=>{ const r={t:o.t,c:o.c,y:o.y,w:o.w?1:0,s:o.s?1:0}; if(o.w&&o.sw.length) r.sw=o.sw; if(o.s&&o.ss.length) r.ss=o.ss; for(const k of ['tm','p','al','ns','lg','ck','co']) if(o[k]) r[k]=o[k]; if(o.ge.length) r.ge=o.ge; return r; };
function dvState(x){ const L=x&&typeof x==='object'&&x.L&&typeof x.L==='object'&&!Array.isArray(x.L)?x.L:{}; return new Map(Object.entries(L).filter(([k,o])=>k.length<80&&o&&typeof o==='object'&&!Array.isArray(o)&&typeof o.t==='string'&&o.t&&(o.w||o.s)).map(([k,o])=>[k,dvClean(o)])); }
function dvMettre(m){ DV=m; DVT=new Map([...m].filter(([,o])=>o.tm).map(([k,o])=>[o.tm,k])); }
const dvCopie=()=>({v:1,L:Object.fromEntries([...DV].map(([k,o])=>[k,dvPack(o)]))});
async function dvLire(){ const {data,error}=await sb.from('lists').select('state').eq('id','dejavu').maybeSingle(); if(error) throw error; dvMettre(dvState(data&&data.state)); dvLu=!!data; LOC.set('dejavu',dvCopie()); }
/* chaque changement est rejoué sur la version fraîche : l'autre a pu en faire un entre-temps */
let dvFile=Promise.resolve(); const dvChange=fn=>dvFile=dvFile.catch(()=>{}).then(async()=>{
  for(let i=0;i<6;i++){ const {data,error}=await sb.from('lists').select('state,updated_at').eq('id','dejavu').maybeSingle(); if(error) throw error; if(!data) return;
    const m=dvState(data.state); fn(m); dvMettre(m); dvLu=true; const st=dvCopie(), w=await sb.from('lists').update({state:st}).eq('id','dejavu').eq('updated_at',data.updated_at).select('updated_at'); if(w.error) throw w.error;
    if(w.data&&w.data.length){ LOC.set('dejavu',st); return; } } // changé entre-temps par l'autre : on recommence sur sa version
  throw Error('pas enregistré'); });
const dvNom=k=>NAMES[k]||k.toUpperCase(), dvTv=o=>o.tm?o.tm[0]==='t':!!(o.sw.length||o.ss.length);
const dvPlages=L=>{ const R=[]; L.forEach(n=>{ const a=R[R.length-1]; if(a&&a[1]===n-1) a[1]=n; else R.push([n,n]); }); const T=R.flatMap(([a,b])=>b===a?[a]:b===a+1?[a,b]:[a+' à '+b]); return T.length>1?T.slice(0,-1).join(', ')+' et '+T[T.length-1]:''+(T[0]||''); };
const dvSai=L=>L.length?(L.length>1?'saisons ':'saison ')+dvPlages(L):'';
/* une phrase courte : qui l'a vu, et quelles saisons (se = une saison précise) */
function dvMot(o,se){ const tv=dvTv(o)&&!(o.ns===1&&!o.sw.concat(o.ss).some(n=>n>1)), a=o.w&&(!se||!o.sw.length||o.sw.includes(se)), b=o.s&&(!se||!o.ss.length||o.ss.includes(se)); if(!a&&!b) return '';
  const x=se||!tv?'':dvSai(o.sw), y=se||!tv?'':dvSai(o.ss);
  if(a&&b) return x===y?(x?'Vous avez vu tous les deux : '+x:'Vu par vous deux'):[['s',y],['w',x]].map(([k,t])=>dvNom(k)+(t?' : '+t:' : tout')).join(' · ');
  const k=a?'w':'s', t=a?x:y; return 'Vu par '+dvNom(k)+(t?' : '+t:''); }
const dvSous=o=>{ if(!dvTv(o)||o.ns===1) return ''; const t=!o.s?dvSai(o.sw):!o.w?dvSai(o.ss):dvSai(o.sw)===dvSai(o.ss)?dvSai(o.sw):''; return t.charAt(0).toUpperCase()+t.slice(1); };
/* qui a vu un titre : sa ligne, sa fiche « déjà vu » et une autre ligne du même titre comptent ensemble */
let VI=new Map(); function viFaire(){ VI=new Map(); items.forEach((o,id)=>{ if(!o.v||!o.tm) return; const L=VI.get(o.tm); if(L) L.push([id,o]); else VI.set(o.tm,[[id,o]]); }); }
const dvVu=(d,k,se)=>!!(d&&d[k]&&(!se||!d['s'+k].length||d['s'+k].includes(se)));
function vuQui(o){ if(!o.tm) return {w:false,s:false}; const d=DV.get(DVT.get(o.tm)); let w=dvVu(d,'w',o.se), s=dvVu(d,'s',o.se); for(const [,x] of VI.get(o.tm)||[]) if(!x.se||x.se===o.se){ w=w||x.w; s=s||x.s; } return {w,s}; }
const vuPar=o=>{ if(!o.v||o.dv||!o.tm) return o; const q=vuQui(o); return (q.w&&!o.w)||(q.s&&!o.s)?{...o,w:o.w||q.w,s:o.s||q.s}:o; };
/* série entière cochée vue : ce que « déjà vu » sait des saisons de l'autre */
const dvSaisons=o=>{ const d=o.tm&&!o.se&&DV.get(DVT.get(o.tm)), v=d&&(VI.get(o.tm)||[]).filter(([,x])=>!x.se).map(x=>x[1]); if(!d||!dvTv(d)) return ''; const T=['s','w'].filter(k=>o[k]).map(k=>[k,v.some(x=>x[k])?'':dvSai(d['s'+k])]); return T.some(x=>x[1])?T.map(([k,t])=>dvNom(k)+' : '+(t||'tout')).join(' · '):''; };
/* « Vus » : une seule ligne par titre, la plus récente, même si chacun l'a coché de son côté */
function vusListe(){ const R=new Map(); items.forEach((o,id)=>{ if(!o.v) return; const k=o.tm?o.tm+':'+o.se:id, a=R.get(k); if(!a||(o.vt||0)>(a[1].vt||0)) R.set(k,[id,vuPar(o)]); }); return [...R.values()]; }
/* vu par un seul des deux : on peut l'ajouter à « À voir » comme n'importe quel titre */
const vuSeul=o=>{ if(!o.v) return false; const q=vuPar(o); return !(q.w&&q.s); };
const quiMot=q=>q.w&&q.s?'Vu par vous deux':q.w||q.s?'Vu par '+dvNom(q.w?'w':'s'):'';
const dvAppl=async(fn,voir=render)=>{ if(blocked()) return; fn(DV); dvMettre(DV); voir(); try{ await dvChange(fn); }catch(x){ dbFail(x); await dvLire().catch(()=>{}); } voir(); };
/* bouton S ou W ; pour un titre vu, il agit partout où c'est noté */
function basculeQui(id,k){ const o=items.get(id), q=o&&vuPar(o), a=k==='w'?'s':'w'; if(!o) return false; if(q[k]&&!q[a]){ toast('Il faut au moins une personne'); return false; } if(!q[k]||!o.v){ patch(id,{[k]:!q[k]}); return true; }
  const dk=DVT.get(o.tm), d=DV.get(dk); if(dvVu(d,k,o.se)) dvAppl(m=>{ const x=m.get(dk); if(!x) return; if(x[k==='w'?'s':'w']){ x[k]=false; x['s'+k]=[]; } else m.delete(dk); });
  for(const [i,x] of VI.get(o.tm)||[]) if(x[k]&&(!x.se||x.se===o.se)) patch(i,{[k]:false,[a]:true});
  return true; }
/* un titre de la liste déjà vu par l'un ou l'autre */
const dvDe=o=>{ const q=vuQui(o), d=o.tm&&DV.get(DVT.get(o.tm)); return d&&dvVu(d,'w',o.se)===q.w&&dvVu(d,'s',o.se)===q.s?dvMot(d,o.se):quiMot(q); };
const dvCourt=o=>{ const m=quiMot(vuQui(o)); return m&&m.charAt(0).toLowerCase()+m.slice(1); };
/* sans ceux que la liste montre déjà dans « Vus » */
function dvRangs(){ const V=new Set(); items.forEach(o=>{ if(o.v&&o.tm&&!o.se) V.add(o.tm); }); return [...DV].filter(([,o])=>!o.tm||!V.has(o.tm)).map(([k,o])=>['dv:'+k,o]); }
const dvOuvrir=id=>{ const o=DV.get(id.slice(3)); if(!o) return; const d=$('#ficheDlg'), tv=dvTv(o), N=Math.min(60,Math.max(o.ns||0,...o.sw,...o.ss,1)), dans=o.tm&&[...items].find(([,x])=>x.tm===o.tm&&!x.v);
  $('#ficheBody').innerHTML=`<div class="fi">${o.p?`<img src="https://image.tmdb.org/t/p/w342${esc(o.p)}" alt="">`:''}<div><h2 id="ficheT">${esc(o.t)}</h2><p>${esc(CAT1[o.c]+(yearNum(o)?' · '+yearNum(o):''))}</p><p>${esc(dvMot(o))}</p>${dans?'<p>Dans votre liste à voir</p>':''}<div class="who">${['s','w'].map(k=>`<button type="button" class="${o[k]?'on':''}" data-p="${k}" aria-pressed="${!!o[k]}" aria-label="Vu par ${esc(dvNom(k))}">${k.toUpperCase()}</button>`).join('')}</div></div></div>
    ${tv&&N>1?['s','w'].filter(k=>o[k]).map(k=>`<div class="dvs"><span>Saisons vues par ${esc(dvNom(k))}</span><div class="chips">${Array.from({length:N},(_,i)=>i+1).map(n=>{ const on=o['s'+k].includes(n); return `<button type="button" class="chip${on?' on':''}" data-sv="${k}${n}" aria-pressed="${on}" aria-label="Saison ${n}, ${esc(dvNom(k))}">${n}</button>`; }).join('')}</div></div>`).join(''):''}
    <div class="fa">${dans?'':'<button type="button" class="btn primary" data-f="revoir">À revoir</button>'}${lienSuivi(o,'btn')}${o.tm?'<button type="button" class="btn" data-f="tr">Bande-annonce</button>':''}<button type="button" class="btn" data-f="ote">Retirer</button><button type="button" class="btn link" data-f="x">Fermer</button></div>`;
  d.dataset.id=id; if(!d.open) d.showModal(); };
async function dvClic(e,id){ const d=$('#ficheDlg'), k=id.slice(3), o=DV.get(k), p=e.target.closest('[data-p]'), s=e.target.closest('[data-sv]'), f=e.target.closest('[data-f]'); if(!o){ d.close(); return; }
// à l'écran tout de suite, puis enregistré ; si ça rate, on relit la base
  const fait=fn=>dvAppl(fn,()=>{ render(); if(d.open&&d.dataset.id===id) dvOuvrir(id); });
  if(p){ const q=p.dataset.p; if(o[q]&&!o[q==='w'?'s':'w']){ toast('Il faut au moins une personne'); return; } const v=!o[q]; return fait(m=>{ const x=m.get(k); if(!x) return; if(!v&&!x[q==='w'?'s':'w']) return; if(x[q]===v) return; x[q]=v; x['s'+q]=v&&dvTv(x)?(x['s'+q].length?x['s'+q]:x['s'+(q==='w'?'s':'w')].slice()):[]; }); }
  if(s){ const q=s.dataset.sv[0], n=+s.dataset.sv.slice(1), on=!o['s'+q].includes(n); if(!on&&o['s'+q].length===1){ toast('Il faut au moins une saison'); return; } return fait(m=>{ const x=m.get(k); if(!x||!x[q]) return; const L=x['s'+q].filter(y=>y!==n); if(on) L.push(n); if(L.length) x['s'+q]=L.sort((a,b)=>a-b); }); }
  if(!f) return; if(f.dataset.f==='tr'){ d.close(); openTrailer(o); return; }
  if(f.dataset.f==='ote'){ if(blocked()) return; d.close(); const av=dvClean(dvPack(o)); fait(m=>{ m.delete(k); }); toast('« '+o.t+' » retiré de Vus','Annuler',()=>fait(m=>{ m.set(k,dvClean(dvPack(av))); })); return; }
  if(f.dataset.f==='revoir'){ if(blocked()) return; d.close(); const n='i'+Date.now().toString(36)+Math.random().toString(36).slice(2,8), {dv,sw,ss,...x}=o; await put(n,{...x,w:true,s:true,v:false,vt:0,ck:0,mv:0,mx:0,k:'n',a:Date.now(),r:lastRank(o.c)+1000}); toast('« '+o.t+' » est dans À voir','Annuler',()=>remove(n)); return; }
  d.close(); }
/* titre français et affiche de chaque fiche, lus une seule fois sur TMDB, en arrière-plan ; rien n'est gardé si l'année ne colle pas */
const pasLu=()=>{ throw Error('réponse vide'); };
async function dvFiche(o){ const an=+yearNum(o), ok=d=>{ const y=+yearOf(d.release_date||d.first_air_date); return !an||!y||Math.abs(y-an)<=1; }; let tm=o.tm, d=null;
  if(tm){ d=await tmdb((tm[0]==='t'?'/tv/':'/movie/')+tm.slice(1)).catch(e=>{ if(/404/.test(e.message)) return null; throw e; }); if(d&&!d.id) pasLu(); if(!d||!ok(d)) d=null; }
  if(!d){ const tv=dvTv(o), j=await tmdb('/search/'+(tv?'tv':'movie'),{query:o.t}), R=(j.results||pasLu()).filter(x=>[x.title,x.name,x.original_title,x.original_name].some(t=>t&&snorm(t)===snorm(o.t))&&ok(x)); if(!an||R.length!==1) return {ck:Date.now(),tm:''}; tm=(tv?'t':'m')+R[0].id; d=await tmdb((tv?'/tv/':'/movie/')+R[0].id); if(!d||!d.id) pasLu(); }
  const tv=tm[0]==='t', m=metaFrom(d,tv), t=d.title||d.name||'', jp=m.lg==='ja', an2=m.ge.includes(16);
  return {tm,ck:Date.now(),co:tv?0:m.co||-1,lg:m.lg,ge:m.ge,ns:m.ns,...(d.poster_path?{p:d.poster_path}:{}),...(t&&(latin(t)||!latin(o.t))?{t}:{}),y:String(yearOf(d.release_date||d.first_air_date)||o.y),c:!m.ge.length?o.c:an2?(jp||o.al>0?'anime':tv?'aserie':'afilm'):tv?'serie':'film'}; }
const dvManque=o=>!o.ck||(!!o.tm&&o.tm[0]==='m'&&!o.co);
/* fiche déjà lue mais sans numéro de saga (importée avant qu'on s'en serve) */
const dvSaga=async o=>{ let d; try{ d=await tmdb('/movie/'+o.tm.slice(1)); }catch(e){ if(/404/.test(e.message)) return {co:-1}; throw e; } if(!d||!d.id) pasLu(); return {co:(d.belongs_to_collection&&d.belongs_to_collection.id)||-1}; };
let dvEn=false; async function dvTout(){ if(dvEn||mode!=='db'||!dvLu) return; const Q=[...DV].filter(([,o])=>dvManque(o)); if(!Q.length) return; dvEn=true; let F={}, stop=false, ko=0;
  const poser=async()=>{ const G=F; F={}; if(!Object.keys(G).length) return; await dvChange(m=>{ for(const k in G){ const x=m.get(k); if(x&&dvManque(x)) m.set(k,dvClean({...x,...G[k]})); } }); if(st.status==='seen') render(); };
  const un=async()=>{ while(Q.length&&!stop){ const [k,o]=Q.shift(); try{ const r=await Promise.race([o.ck?dvSaga(o):dvFiche(o),new Promise((_,non)=>setTimeout(non,20000,new Error('trop lent')))]); F[k]=r; }catch(e){ if(/40[13]|429/.test(e.message)||++ko>=5) stop=true; } if(Object.keys(F).length>=40) await poser().catch(()=>{ stop=true; }); } };
  await Promise.all([un(),un(),un(),un()]); await poser().catch(()=>{}); dvEn=false; }

/* ---------- suites annoncées : nouvelles saisons et nouveaux films des sagas de la liste ----------
   Vérifié tous les deux jours par le premier qui ouvre la page, résultat partagé dans lists « suites » (at, L, no = refusées) */
let SUITES={at:0,L:[],no:[],dv:0}, suBusy=false; // dv : relevé fait aussi à partir de « Vus »
/* titre d'origine d'une suite : une ligne de la liste, ou une fiche « déjà vu » (dv:…) */
const suBase=p=>{ const b=String(p.b||''); return b.startsWith('dv:')?DV.get(b.slice(3)):items.get(b); };
const suKey=p=>p.kind+p.id+(p.se?':'+p.se:'');
const suDe=(o,p)=>(p.al>0&&(o.al===p.al||snorm(o.t)===snorm(p.title)))||o.tm===p.kind+p.id&&(!p.se||o.se===p.se||(!o.se&&(!o.v||p.se===1||p.se<=(o.ns||0)))), suHave=p=>[...items.values()].some(o=>suDe(o,p))||(!p.se&&DVT.has(p.kind+p.id));
const suites=()=>SUITES.L.filter(p=>{ const b=suBase(p); return b&&whoOk(b); }).filter(p=>!SUITES.no.includes(suKey(p))&&!suHave(p)&&!/^untitled\b/i.test(p.title||'')); // sans les projets qui n'ont pas encore de titre
async function saveSuites(){ const {error}=await sb.from('lists').upsert({id:'suites',state:SUITES}); LOC.set('suites',SUITES); if(error) dbFail(error); }
/* refuser une suite (ou se raviser) : toujours sur la version fraîche, une page restée ouverte n'efface ni un relevé plus récent ni les refus de l'autre */
async function suRefus(k,on){ const pose=()=>{ SUITES.no=SUITES.no.filter(x=>x!==k); if(on) SUITES.no.push(k); }; pose(); render();
  try{ for(let i=0;i<6;i++){ const {data,error}=await sb.from('lists').select('state,updated_at').eq('id','suites').maybeSingle(); if(error) throw error; const f=suState(data&&data.state); if(!f){ await saveSuites(); return; }
      SUITES=f; pose(); const w=await sb.from('lists').update({state:SUITES}).eq('id','suites').eq('updated_at',data.updated_at).select('updated_at'); if(w.error) throw w.error; if(w.data&&w.data.length){ LOC.set('suites',SUITES); render(); return; } } throw Error('pas enregistré'); }catch(e){ dbFail(e); } }
const suState=x=>x&&Array.isArray(x.L)?{at:+x.at||0,L:x.L.filter(p=>p&&/^[mta]$/.test(p.kind)&&Number.isInteger(p.id)),no:Array.isArray(x.no)?x.no:[],dv:x.dv===1?1:0}:null;
async function lireSuites(){ const {data,error}=await sb.from('lists').select('state').eq('id','suites').maybeSingle(); if(error) return false; SUITES=suState(data&&data.state)||SUITES; LOC.set('suites',SUITES); render(); return true; }
async function checkSuites(){
  if(suBusy||mode!=='db') return; suBusy=true;
  try{
    if(!await lireSuites()) return;
    if(Date.now()-SUITES.at<2*864e5&&(SUITES.dv||!dvLu)) return;
    const t=today(), old=isoOf(new Date(Date.now()-120*864e5)), tv=new Map(), co=new Map(), all=[...items.entries()], L=[]; let fail=0;
    // une ligne de référence par série / saga : la saison la plus avancée, le film le plus récent
    for(const [id,o] of all){ if(o.tm&&o.tm[0]==='t'){ const c=tv.get(o.tm); if(!c||(o.se||0)>c.se) tv.set(o.tm,{id,se:o.se||0}); }
      if(o.co){ const c=co.get(o.co); if(!c||relKey(o)>relKey(items.get(c.id))) co.set(o.co,{id}); } }
    // … et tout ce qui est dans « Vus » : la saison la plus avancée, le film le plus récent de la saga
    for(const [k,o] of [...DV].sort((a,b)=>(+yearNum(b[1])||0)-(+yearNum(a[1])||0))){ const id='dv:'+k; if(!o.tm) continue;
      if(o.tm[0]==='t'){ const se=Math.max(1,...o.sw,...o.ss), c=tv.get(o.tm); if(!c) tv.set(o.tm,{id,se}); else if(se>c.se) c.se=se; } else if(o.co>0&&!co.has(o.co)) co.set(o.co,{id}); }
    const jobs=[...[...tv].map(([tm,b])=>async()=>{ const d=await tmdb('/tv/'+tm.slice(1)), o=suBase({b:b.id}); if(!d||!d.id) pasLu(); if(!o) return;
        for(const x of d.seasons||[]){ if(!x.season_number||x.season_number<=b.se||(x.air_date&&x.air_date<old)) continue;
          // sans date : seulement la saison juste après la dernière diffusée (les fiches vides sont fréquentes)
          if(!x.air_date&&(x.season_number!==((d.last_episode_to_air||{}).season_number||0)+1||(o.v&&/^(Ended|Canceled)$/.test(d.status||'')))) continue;
          L.push({kind:'t',id:d.id,se:x.season_number,title:tvBase(o)+' · Saison '+x.season_number,date:x.air_date||'',poster:x.poster_path||d.poster_path||'',b:b.id,...(x.season_number===b.se+1?{di:1}:{})}); } }),
      ...[...co].map(([cid,b])=>async()=>{ const d=await tmdb('/collection/'+cid); if(!d||!d.id) pasLu();
        for(const x of d.parts||[]){ if(!x.id||(x.release_date&&x.release_date<old)) continue; L.push({kind:'m',id:x.id,title:x.title,date:x.release_date||'',poster:x.poster_path||'',b:b.id,co:cid,g:cleanSaga(d.name)}); } })];
    let i=0; const worker=async()=>{ while(i<jobs.length&&fail<8){ const j=jobs[i++]; try{ await j(); }catch(e){ if(!/404/.test(e.message||'')) fail++; } } };
    await Promise.all([worker(),worker(),worker()]); if(fail>=8) return; // relevé incomplet : on réessaiera à la prochaine ouverture
    await suAnimes(L,old).catch(()=>{ L.push(...SUITES.L.filter(p=>p.al&&!L.some(x=>suKey(x)===suKey(p)))); });
    // l'autre a pu refuser une suite pendant le relevé, ou finir le sien avant
    const again=suState(((await sb.from('lists').select('state').eq('id','suites').maybeSingle()).data||{}).state);
    if(again&&again.at>SUITES.at&&again.dv){ SUITES=again; render(); return; }
    for(const p of L) if(p.kind==='t'&&p.se){ const h=[...items].find(([,o])=>!o.v&&!o.tm&&o.al>0&&(o.al===p.al||snorm(o.t)===snorm(p.title))); if(h) await patch(h[0],{tm:'t'+p.id,se:p.se,...(p.date&&!p.flou?{d:p.date,de:0}:{})},'bg'); }
    const no=new Set([...SUITES.no,...(again?again.no:[])]);
    /* une série déjà vue annonce la saison d'après : elle va toute seule dans « À voir », une seule fois (notée dans « no » : supprimée, elle ne revient pas) */
    const auto=dvLu?L.filter(p=>p.di&&(suBase(p)||{}).v&&!no.has(suKey(p))&&!suHave(p)&&!/^untitled\b/i.test(p.title||'')).slice(0,30):[];
    SUITES={at:Date.now(),L:L.sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999')),no:[...no,...auto.map(suKey)],dv:dvLu&&[...DV.values()].filter(dvManque).length<10?1:0};
    await saveSuites(); render(); const mis=[], rate=[];
    for(const p of auto){ try{ const o=vuPar(suBase(p)); await addSuggested(p,{ctx:{...suCtx(p,o),...suQui(o)}}); mis.push(p.title); }catch(e){ rate.push(suKey(p)); } }
    if(rate.length){ SUITES.no=SUITES.no.filter(k=>!rate.includes(k)); await saveSuites(); }
    await alSuivre().catch(()=>{});
    if(mis.length){ render(); toast(mis.length===1?'Suite annoncée : « '+mis[0]+' » est dans À venir':mis.length+' suites annoncées sont dans À venir'); }
  }finally{ suBusy=false; } }
/* suites d'animés : TMDB range souvent une nouvelle saison dans l'ancienne fiche, AniList l'annonce à part.
   lists « dejavu-al » { m:{ numéro AniList : clé de « déjà vu » } } = toutes les saisons déjà vues, pas seulement la première */
const alJour=m=>{ const s=m.startDate||{}, z=n=>String(n).padStart(2,'0'); return !s.year?['',0]:!s.month?[fullD(''+s.year),1]:!s.day?[fullD(s.year+'-'+z(s.month)),2]:[s.year+'-'+z(s.month)+'-'+z(s.day),0]; };
/* « … 2nd Season » : le nom de la série qu'ils connaissent, puis la saison (c'est aussi ce nom qui la relie à TMDB plus tard) */
const alTitre=(t,o)=>{ t=String(t||''); const m=t.match(/^(.*?)[\s:–-]*\b(?:Season (\d+)|(\d+)(?:st|nd|rd|th) Season)$/i); return m?(o&&String(o.tm)[0]==='t'?tvBase(o):m[1])+' · Saison '+(m[2]||m[3]):t; };
/* une suite ajoutée depuis AniList n'a pas de fiche TMDB : sa date (et sa fiche, dès qu'elle existe) est relue à chaque relevé */
async function alSuivre(){ const Q=[...items].filter(([,o])=>!o.v&&o.al>0&&UP(o.c)&&(!o.tm||!o.d||o.de)).slice(0,50); if(!Q.length) return;
  const d=await anilist(`query($i:[Int]){Page(perPage:50){media(id_in:$i,type:ANIME){${AL_FIELDS}}}}`,{i:Q.map(([,o])=>o.al)}), M=new Map(((d.Page&&d.Page.media)||[]).map(m=>[m.id,m])); let n=0;
  for(const [id,o] of Q){ const m=M.get(o.al), up={};
    if(m){ const [date,flou]=alJour(m); if(date&&(flou!==1||date.slice(0,4)!==o.d.slice(0,4))&&(date!==o.d||!flou===!!o.de)){ up.d=date; up.de=flou?1:0; } // l'année seule n'efface pas une date plus précise
      if(!o.y&&date) up.y=date.slice(0,4);
      const t=o.tm||/ · Saison \d+$/.test(o.t)?null:await alToTmdb(m); if(t&&![...items.values()].some(x=>x.tm===t.kind+t.id)){ up.tm=t.kind+t.id; if(t.poster) up.p=t.poster; } }
    if(Object.keys(up).length&&items.has(id)){ await patch(id,up,'bg'); n++; } }
  if(n) render(); }
async function suAnimes(L,old){
  const {data,error}=await sb.from('lists').select('state').eq('id','dejavu-al').maybeSingle(); if(error) throw error; const M=(data&&data.state&&data.state.m)||{}, de=new Map();
  for(const a in M) if(DV.has(M[a])) de.set(+a,'dv:'+M[a]);
  DV.forEach((o,k)=>{ if(o.al>0&&!de.has(o.al)) de.set(o.al,'dv:'+k); }); items.forEach((o,id)=>{ if(o.v&&o.al>0) de.set(o.al,id); });
  const ids=[...de.keys()], faits=new Set();
  for(let i=0;i<ids.length;i+=50){ const d=await anilist(`query($i:[Int]){Page(perPage:50){media(id_in:$i,type:ANIME){id relations{edges{relationType node{status ${AL_FIELDS}}}}}}}`,{i:ids.slice(i,i+50)});
    for(const m of (d.Page&&d.Page.media)||[]) for(const e of (m.relations&&m.relations.edges)||[]){ const n=e.node, b=de.get(m.id), o=b&&suBase({b});
      if(e.relationType!=='SEQUEL'||!n||n.type!=='ANIME'||!o||de.has(n.id)||faits.has(n.id)) continue; const [date,flou]=alJour(n), film=n.format==='MOVIE';
      if(!(n.status==='NOT_YET_RELEASED'||(n.status==='RELEASING'&&date>=old))) continue; faits.add(n.id);
      if(film?o.co>0&&L.some(p=>p.co===o.co):L.some(p=>p.kind==='t'&&p.se&&'t'+p.id===o.tm)) continue; // déjà trouvée sur TMDB
      // la suite d'un film qui est la saison suivante de la série (même nom) : une seule ligne, avec la date d'AniList si TMDB n'en a pas
      const deja=!film&&L.find(p=>p.kind==='t'&&p.se&&!p.al&&(m=>m.length>4&&[n.title.romaji,n.title.english].some(t=>anorm(t).startsWith(m)))(anorm(tvBase({t:p.title})))&&(!p.date||!date||p.date.slice(0,4)===date.slice(0,4)));
      if(deja){ deja.al=n.id; if(!deja.date&&date){ deja.date=date; if(flou) deja.flou=flou; } continue; }
      let t=await alToTmdb(n); if(t&&t.kind+t.id===o.tm) t=null; const x=t||{kind:'a',id:n.id,title:'',date:'',poster:''}; if(L.some(p=>suKey(p)===suKey(x))) continue;
      L.push({kind:x.kind,id:x.id,al:n.id,title:alTitre(x.title&&latin(x.title)?x.title:n.title.english||n.title.romaji||x.title,o),date:x.date||date,...(!x.date&&flou?{flou}:{}),poster:x.poster||o.p,b,...(film?{film:1}:{di:1})}); } } }
/* « En salle » d'abord, toujours visible. Ordinateur : tout, dans la colonne de droite. Plus étroit : un onglet à la fois, pour arriver vite aux films */
let extra=''; const suAdding=new Set(), wide=matchMedia('(min-width:1100px)');
wide.addEventListener('change',()=>render());
/* ordinateur : les quatre listes ensemble, dans l'ordre qui compte. En salle en grand (la bande défile), Récents et Bientôt à égalité, Suites en petit.
   Tout tient dans l'écran : d'abord 3 lignes au milieu, puis des affiches plus grandes, puis d'autres lignes */
const chev=d=>`<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d<0?'M10 3 5 8l5 5':'m6 3 5 5-5 5'}"/></svg>`;
let lignes=3, bas=1; const pages={};
const tenir=()=>{ if(!wide.matches) return; const c=$('#cine .colle'); if(!c) return; const a=k=>!!c.querySelector('[data-q='+k+']'), mil=a('rec')||a('up');
  const S=a('salle'), haut=$('#cine').getBoundingClientRect().top+scrollY, collee=innerHeight-(parseFloat(getComputedStyle(c).top)||200)-14, fixe=k=>20+(S?104:0)+(mil?44:0)+(a('suites')?52*k+(S||mil?8:0):0);
  /* hauteur des affiches : la carte remplit l'écran une fois la page descendue ; tout en haut de la page, Récents et Bientôt restent visibles (au pire un bout de la dernière ligne dépasse) */
  const af=(n,k)=>Math.min(collee-fixe(k)-(mil?53*n:0),S&&mil?Math.max(150,innerHeight+24-haut-150-53*n):9999); let n=3, k=1;
  if(af(n,k)<112) n=2; while(mil&&n<7&&af(n+1,k)>=(S?176:0)) n++; while(a('suites')&&k<4&&af(n,k+1)>=(S?204:0)) k++;
  $('#cine').style.setProperty('--af',Math.round(Math.max(96,Math.min(216,af(n,k))))+'px'); if(n!==lignes||k!==bas){ lignes=n; bas=k; dessinCine(); } defile(); };
const fleches=(g,d,t,r)=>`<span class="qn"><button type="button" ${r}="-1"${g?'':' disabled'} aria-label="${t} : précédents">${chev(-1)}</button><button type="button" ${r}="1"${d?'':' disabled'} aria-label="${t} : suivants">${chev(1)}</button></span>`;
/* la grande bande : on la fait glisser au doigt, à la molette de côté, avec les flèches ou en la tirant à la souris */
const defile=()=>{ const b=$('#cine .bs'); if(!b) return; const B=b.closest('.q').querySelectorAll('[data-gl]'); if(!B.length) return; B[0].disabled=b.scrollLeft<4; B[1].disabled=b.scrollLeft+b.clientWidth>=b.scrollWidth-4; };
function salleHtml(L){ return `<section class="q large" data-q="salle" aria-label="En salle en ce moment"><div class="qt"><h2>En salle en ce moment<small>${L.length}</small></h2>${fleches(0,1,'En salle','data-gl')}</div><div class="strip bs">${L.map(x=>`<button type="button" class="bc" ${x.a} title="${esc(x.t)}">${affi(x)}<span class="cd ${x.b[0]}">${esc(x.b[1])}</span><b>${esc(x.t)}</b><small>${esc(x.s)}</small></button>`).join('')}</div></section>`; }
function carreHtml(k,L,large){ const col=k==='suites'?(innerWidth>=1280?2:1):large?2:1, n=(k==='suites'?bas:lignes)*col, P=Math.max(1,Math.ceil(L.length/n)), pg=pages[k]=Math.max(0,Math.min(pages[k]||0,P-1)), t=LISTES[k];
  return `<section class="q${large?' large':''}${k==='suites'?' bas':''}" data-q="${k}" aria-label="${t}"><div class="qt"><h2>${t}<small>${L.length}</small></h2>${P>1?fleches(pg,pg<P-1,t,'data-pg'):''}</div><div class="ql">`
    +L.slice(pg*n,pg*n+n).map(x=>`<div class="qr"><button type="button" class="qf" ${x.a} title="${esc(x.t)}">${affi(x)}<span class="qx"><b>${esc(x.t)}</b><small><i class="${x.b[0]}">${esc(x.b[1])}</i>${x.s?' · '+esc(x.s):''}</small></span></button>${x.su?`<button type="button" class="qno" data-suno="${esc(x.su)}" aria-label="Ne plus proposer ${esc(x.t)}">✕</button><button type="button" class="qa" data-suadd="${esc(x.su)}"${suAdding.has(x.su)?' disabled':''} aria-label="Ajouter ${esc(x.t)} à la liste"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M8 3v10M3 8h10"/></svg></button>`:''}</div>`).join('')+`</div></section>`; }
/* les affiches du bandeau changent chaque jour, pas à chaque visite : déjà sur l'appareil, elles s'affichent tout de suite */
const jourH=s=>{ let h=2166136261; for(const c of today()+s) h=Math.imul(h^c.charCodeAt(0),16777619); return h>>>0; };
let pellOk=false; function pellicule(){ if(pellOk||!items.size) return; const L=[...items.values()].filter(o=>/^\/[\w-]+\.(jpg|png)$/.test(o.p||'')).map(o=>[jourH(o.p),o]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]).slice(0,wide.matches?18:9); if(L.length<6) return; pellOk=true;
  $('#pell').innerHTML='<div>'+L.map(o=>'<img src="https://image.tmdb.org/t/p/w185'+esc(o.p)+'" alt="" decoding="async" fetchpriority="low">').join('')+'</div>'; }
const dessinCine=()=>ecrire($('#cine'),cineHtml(st.cat==='all'&&st.status==='todo'&&!norm(st.q.trim())),true); addEventListener('resize',tenir);
const tourne=(k,d)=>{ pages[k]=(pages[k]||0)+d; dessinCine(); const q=$(`#cine [data-q="${k}"]`); q.classList.add(d>0?'av':'ar'); return q; };
/* Récents, Bientôt, Suites : un balayage de côté (pavé tactile ou doigt) = une page, comme la flèche ; l'élan du pavé n'en tourne pas une deuxième */
{ const c=$('#cine'); let cumul=0, pris=false, avant=0, dernier=0, t=null;
  const va=(e,d)=>{ const q=e.target.closest('#cine .colle [data-q]'), b=q&&q.querySelector(`[data-pg="${d}"]`); if(b&&!b.disabled) tourne(q.dataset.q,d); };
  c.addEventListener('wheel',e=>{ if(!wide.matches||Math.abs(e.deltaX)<=Math.abs(e.deltaY)||!e.target.closest('.colle [data-q]')||e.target.closest('.bs')) return; e.preventDefault();
    const n=performance.now(), v=e.deltaX*(e.deltaMode?18:1), f=Math.abs(v); if(n-dernier>150||(pris&&f>14&&f>avant*1.9)||cumul*v<0){ cumul=0; pris=false; } dernier=n; avant=f; if(pris) return;
    cumul+=v; if(Math.abs(cumul)>=36){ pris=true; va(e,cumul>0?1:-1); } },{passive:false});
  c.addEventListener('touchstart',e=>{ t=wide.matches&&e.touches.length===1&&!e.target.closest('.bs')?[e.touches[0].clientX,e.touches[0].clientY]:null; },{passive:true});
  c.addEventListener('touchend',e=>{ if(!t) return; const x=e.changedTouches[0].clientX-t[0], y=e.changedTouches[0].clientY-t[1]; t=null; if(Math.abs(x)>45&&Math.abs(x)>Math.abs(y)*1.6) va(e,x<0?1:-1); },{passive:true}); }
{ const c=$('#cine'); let d=null; c.addEventListener('scroll',e=>{ if(e.target.classList.contains('bs')) defile(); },{capture:true,passive:true});
  c.addEventListener('pointerdown',e=>{ const b=e.target.closest('.bs'); d=b&&e.pointerType==='mouse'&&e.button===0?{b,x:e.clientX,s:b.scrollLeft,m:0}:null; });
  addEventListener('pointermove',e=>{ if(!d) return; if(!e.buttons){ d=null; return; } const v=e.clientX-d.x; if(Math.abs(v)>6) d.m=1; if(d.m){ d.b.classList.add('tire'); d.b.scrollLeft=d.s-v; } });
  addEventListener('pointerup',()=>{ if(!d) return; const m=d.m,b=d.b; d=null; if(m){ setTimeout(()=>b.classList.remove('tire'),0); const non=e=>{ e.stopPropagation(); e.preventDefault(); }; addEventListener('click',non,{capture:true,once:true}); setTimeout(()=>removeEventListener('click',non,{capture:true}),60); } }); // tirer n'ouvre pas la fiche
  c.addEventListener('dragstart',e=>{ if(e.target.closest('.bs')) e.preventDefault(); }); }
 { const ro=new ResizeObserver(()=>tenir()); document.querySelectorAll('header.ph,.top.t1,.top.t2').forEach(e=>ro.observe(e)); } // le haut de page change de taille : polices, bannière
function cineHtml(top){ if(sorting||(!top&&!wide.matches)) return '';
  const X=(wide.matches?['salle','rec','up','suites']:['salle','up','rec','suites']).map(k=>[k,fiches(k)]).filter(x=>x[1].length); if(!X.length) return '';
  if(wide.matches){ const duo=X.filter(x=>x[0]==='rec'||x[0]==='up').length===2; return `<div class="colle">${X.map(([k,L])=>k==='salle'?salleHtml(L):carreHtml(k,L,k==='suites'||!duo)).join('')}</div>`; }
  const o=X.find(x=>x[0]===extra)||X[0];
  return `<div class="ctabs" role="tablist" aria-label="Au cinéma et prochaines sorties">${X.map(x=>`<button type="button" role="tab" data-extra="${x[0]}" aria-selected="${x===o}">${LISTES[x[0]]}<sup>${x[1].length}</sup></button>`).join('')}</div>${bandeHtml(o[0])}`; }
/* une suite va à ceux qui ont vu la dernière saison vue, pas à qui s'est arrêté avant */
const suQui=o=>{ if(!o.dv) return {w:o.w,s:o.s}; const n=Math.max(0,...o.sw,...o.ss), a=k=>!!o[k]&&(!o['s'+k].length||o['s'+k].includes(n)); return a('w')||a('s')?{w:a('w'),s:a('s')}:{w:o.w,s:o.s}; };
const suCtx=(p,o)=>({w:o.w,s:o.s,g:p.kind==='m'?o.g||(p.g?canonSaga(p.g):''):'',inf:o.i,tvb:{anim:o.c==='aserie'||o.c==='anime'||(o.ge||[]).includes(16),jp:o.c==='anime'||o.lg==='ja'},addedId:p.b,keepPos:true});
async function addSuite(k){ if(suAdding.has(k)||blocked()) return; const p=suites().find(x=>suKey(x)===k); if(!p) return; suAdding.add(k); render();
  try{ const id=await addSuggested(p,{ctx:suCtx(p,vuPar(suBase(p)))}); render(); toast('« '+p.title+' » est dans la liste','Annuler',async()=>{ await remove(id); render(); }); } finally{ suAdding.delete(k); render(); } }
function openSuite(k){ const p=suites().find(x=>suKey(x)===k); if(!p) return; const o=vuPar(suBase(p)), L=suites().filter(x=>x.b===p.b);
  sugOpen(L.length>1?'Ajouter ces suites ?':'Ajouter cette suite ?','La suite de « '+tvBase(o)+' », '+(o.v?'déjà vu.':'déjà dans la liste.'),L.map(x=>({...x,off:suKey(x)!==k})),suCtx(p,o)); }
async function noSuite(k){ const p=SUITES.L.find(x=>suKey(x)===k); if(!p||blocked()) return; await suRefus(k,true);
  toast('« '+p.title+' » ne sera plus proposé','Annuler',()=>suRefus(k,false)); }

/* AniList : public, sans compte ; on ne garde que les titres retrouvés à coup sûr sur TMDB */
async function anilist(query,variables){
  const go=()=>fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({query,variables})});
  let r=await go();
  if(r.status===429){ await new Promise(ok=>setTimeout(ok,Math.min(8,+(r.headers.get('Retry-After')||3))*1000)); r=await go(); } // trop de requêtes : on attend un peu une fois
  if(!r.ok) throw new Error('anilist '+r.status); const j=await r.json(); if(j.errors) throw new Error('anilist'); return j.data; }
const AL_FIELDS='id format type startDate{year month day} title{romaji english native} synonyms';
const anorm=x=>String(x||'').normalize('NFKC').toLowerCase().replace(/[\s\-–—:：・·'’"!?！？.,、。()（）\[\]「」『』〜~]/g,'');
async function alFind(ctx){
  const tries=[ctx.orig,ctx.title].filter(Boolean);
  for(const q of tries){ const d=await anilist(`query($s:String){Page(perPage:8){media(search:$s,type:ANIME){${AL_FIELDS}}}}`,{s:q});
    const L=(d.Page&&d.Page.media)||[], want=ctx.tv?['TV','TV_SHORT','ONA']:['MOVIE'];
    const ok=L.filter(m=>want.includes(m.format)&&(!ctx.year||!m.startDate.year||Math.abs(m.startDate.year-ctx.year)<=1));
    const hit=ok.find(m=>[m.title.native,m.title.romaji,m.title.english,...(m.synonyms||[])].some(t=>anorm(t)&&anorm(t)===anorm(q)))||(ok.length===1?ok[0]:null);
    if(hit) return hit; }
  return null; }
/* numéro AniList d'un animé (0 = pas encore cherché, -1 = introuvable) : même titre original et même année ; pour une saison N, la suite sortie en même temps que cette saison */
async function alId(o,d){ const tv=o.tm[0]==='t', dt=(tv?d.first_air_date:d.release_date)||'';
  const root=await alFind({tv,orig:(tv?d.original_name:d.original_title)||'',title:(tv?d.name:d.title)||o.t,year:+dt.slice(0,4)||0}); if(!root) return -1;
  const sd=tv&&o.se>1&&((d.seasons||[]).find(s=>s.season_number===o.se)||{}).air_date; if(!sd) return root.id;
  const jours=m=>m.startDate&&m.startDate.month?Math.abs(new Date(alDate(m))-new Date(sd))/864e5:1e9; let id=root.id;
  for(let n=0;n<12;n++){ const r=await anilist(`query($id:Int){Media(id:$id){relations{edges{relationType node{${AL_FIELDS}}}}}}`,{id});
    const S=((r.Media&&r.Media.relations&&r.Media.relations.edges)||[]).filter(e=>e.relationType==='SEQUEL'&&e.node&&['TV','TV_SHORT','ONA'].includes(e.node.format)).map(e=>e.node); const bon=S.find(m=>jours(m)<=45); if(bon) return bon.id; if(!S.length) break; id=S[0].id; }
  return root.id; }
async function alPose(id,d){ const o=items.get(id); if(!o||!o.tm) return 0; const n=await alId(o,d||await tmdb((o.tm[0]==='t'?'/tv/':'/movie/')+o.tm.slice(1))); if(items.has(id)&&n!==(items.get(id).al||0)) await patch(id,{al:n},'bg'); return n; }
async function alRelated(rootId){
  // parcours de la franchise (Dragon Ball → Z → GT → Super…) : on ne suit que les séries, les films sont des feuilles
  const out=new Map(), seen=new Set([rootId]); let frontier=[rootId], depth=0;
  while(frontier.length&&depth<7&&seen.size<90){ const next=[];
    for(const id of frontier){ const d=await anilist(`query($id:Int){Media(id:$id){relations{edges{relationType node{${AL_FIELDS}}}}}}`,{id});
      for(const e of ((d.Media&&d.Media.relations&&d.Media.relations.edges)||[])){ const n=e.node;
        if(!n||n.type!=='ANIME'||seen.has(n.id)||!REL_FR[e.relationType]||['SUMMARY','ALTERNATIVE'].includes(e.relationType)) continue;
        if(!['TV','TV_SHORT','ONA','MOVIE'].includes(n.format)) continue;
        seen.add(n.id); out.set(n.id,{m:n,rel:depth===0?e.relationType:(out.get(id)||{}).rel||e.relationType}); if(n.format!=='MOVIE') next.push(n.id); } }
    frontier=next; depth++; }
  return [...out.values()]; }
const alDate=m=>m.startDate&&m.startDate.year?[m.startDate.year,String(m.startDate.month||12).padStart(2,'0'),String(m.startDate.day||28).padStart(2,'0')].join('-'):'';
async function alToTmdb(m){
  const mv=m.format==='MOVIE', yr=m.startDate&&m.startDate.year, names=[m.title.native,m.title.romaji,m.title.english].filter(Boolean);
  for(const q of names){ let r; try{ r=await tmdb(mv?'/search/movie':'/search/tv',{query:q}); }catch(e){ continue; }
    for(const x of (r&&r.results)||[]){ const xd=(mv?x.release_date:x.first_air_date)||'', xy=+xd.slice(0,4);
      const tn=[x.original_title||x.original_name,x.title||x.name].map(anorm);
      if(x.original_language&&x.original_language!=='ja') continue;
      if(yr&&xy&&Math.abs(xy-yr)>1) continue;
      if(tn.includes(anorm(q))||names.some(n=>tn.includes(anorm(n)))){ const t=(mv?x.title:x.name)||q; return {kind:mv?'m':'t',id:x.id,title:latin(t)?t:m.title.english||m.title.romaji||t,date:xd,poster:x.poster_path||''}; } } }
  return null; }
async function offerAnime(ctx,addedId,extra=[]){
  const fallback=()=>{ if(extra.length&&items.has(addedId)) offerSeasons(addedId,ctx,extra); };
  try{ const root=await alFind(ctx); if(!root) return fallback();
    const rel=await alRelated(root.id); if(!rel.length) return fallback();
    const have=new Set([...items.values()].map(o=>o.tm)), added=items.get(addedId), got=new Map();
    for(const {m,rel:rt} of rel.sort((a,b)=>alDate(a.m).localeCompare(alDate(b.m)))){
      const e=await alToTmdb(m); if(!e) continue; const key=e.kind+e.id;
      if(key===(added&&added.tm)||have.has(key)||got.has(key)) continue; // une « suite » qui n'est qu'une saison de la même fiche TMDB : déjà là
      e.note=REL_FR[rt]||''; got.set(key,e); }
    if(!items.has(addedId)) return; if(!got.size) return fallback();
    const L=[...extra,...got.values()];
    sugOpen('D\'autres titres de '+(tvBase(added))+' ?','« '+added.t+' » est ajouté. Voilà '+(extra.length?(ctx.split?'les saisons (cochées = une ligne par saison, à la place de la ligne unique) et ':'les saisons suivantes et '):'')+'les films, suites et spin-offs retrouvés (d\'après AniList). Coche ceux à mettre dans la liste.',L,{...ctx,addedId,g:''});
  }catch(e){ fallback(); } }
const tvBase=o=>o?String(o.t).replace(/\s*[·–-]\s*Saison\s*\d+$/i,''):'cette série';
function offerSeasons(addedId,ctx,extra){ const o=items.get(addedId);
  if(ctx.split) sugOpen('Une ligne par saison ?','« '+o.t+' » est ajouté en une seule ligne. Si tu préfères suivre les saisons séparément, coche-les : elles remplaceront cette ligne. Sinon, « Non merci ».',extra,{...ctx,addedId,g:''});
  else sugOpen('Les saisons suivantes de '+tvBase(o)+' ?','« '+o.t+' » est ajouté. Coche les autres saisons à mettre dans la liste, chacune sur sa ligne.',extra,{...ctx,addedId,g:''}); }
function sagaCount(){ const n=$('#sagaList').querySelectorAll('input:checked').length; $('#sagaGo').textContent=n?'Ajouter ('+n+')':'Ajouter'; $('#sagaGo').disabled=!n;
  $('#sagaAll').textContent=n===$('#sagaList').querySelectorAll('input').length?'Tout décocher':'Tout cocher'; }
$('#sagaList').addEventListener('change',sagaCount);
$('#sagaList').addEventListener('click',e=>{ const b=e.target.closest('[data-grp]'); if(!b) return; e.preventDefault();
  const L=[...$('#sagaList').querySelectorAll('input')].filter(x=>x.dataset.g===b.dataset.grp), on=L.every(x=>x.checked); L.forEach(x=>x.checked=!on); sagaCount(); });
$('#sagaAll').onclick=()=>{ const all=[...$('#sagaList').querySelectorAll('input')], on=all.every(x=>x.checked); all.forEach(x=>x.checked=!on); sagaCount(); };
$('#sagaNo').onclick=()=>$('#sagaDlg').close();
async function addSuggested(p,S){
  const t=today(); let c,d='',y='',inf='';
  if(p.kind==='a'){ c=p.film?'cine':'stream'; d=p.date||''; y=yearOf(d); if(d&&d<=t) c='anime'; } else
  if(p.se){ const b=S.ctx.tvb||{}; y=yearOf(p.date); inf=S.ctx.inf||'';
    if(!p.date||p.date>t){ c='stream'; d=p.date?fullD(p.date):''; } else c=b.anim?(b.jp?'anime':'aserie'):'serie'; }
  else if(p.kind==='t'){ let tv=null; try{ tv=await tmdb('/tv/'+p.id); }catch(e){}
    const fa=(tv&&tv.first_air_date)||p.date||'', y1=yearOf(fa), y2=tv?yearOf(tv.last_air_date):'', ended=tv&&(tv.status==='Ended'||tv.status==='Canceled');
    y=!y1?'':ended?(y2&&y2!==y1?y1+'–'+y2:y1):y1+'–'; inf=tv?(noms(tv.created_by)||((tv.production_companies||[])[0]||{}).name||''):'';
    const anim=tv?(tv.genres||[]).some(g=>g.id===16):true, jp=tv?(tv.original_language==='ja'||(tv.origin_country||[]).includes('JP')):true;
    if(fa?fa>t:p.al>0){ c='stream'; d=fullD(fa); } else c=anim?(jp?'anime':'aserie'):'serie';
  } else { let info=null; try{ info=await movieInfo(p.id); }catch(e){}
    const dd=info?info.d:{}, rel=(info&&info.date)||p.date||'', anim=(dd.genres||[]).some(g=>g.id===16)||!info, jp=(dd.original_language||'ja')==='ja';
    const fut=!rel||rel>t, so=info?streamOnly(dd.release_dates):false; c=fut?(so?'stream':'cine'):(anim?(jp?'anime':'afilm'):'film'); d=fut&&rel?fullD(rel):'';
    y=yearOf(dd.release_date)||yearOf(p.date)||yearOf(rel); inf=info?info.dirs:''; }
  const id='i'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
  await put(id,{t:p.title||'',se:p.se||0,c,k:'',w:S.ctx.w,s:S.ctx.s,d,de:d&&(d.endsWith('-12-31')||(p.flou&&d===p.date))?1:0,n:'',y,i:inf,g:S.ctx.g||'',tm:p.kind==='a'?'':p.kind+p.id,al:p.al||0,p:p.poster||'',r:lastRank(c)+1000,v:false,a:Date.now()},true);
  return id; }
$('#sagaForm').onsubmit=async e=>{ e.preventDefault(); const S=sagaCtx; if(!S) return;
  const pick=[...$('#sagaList').querySelectorAll('input:checked')].map(x=>S.entries[+x.dataset.k]); $('#sagaDlg').close(); if(!pick.length) return;
  toast('Ajout de '+plural(pick.length,'titre','titres')+'…'); const made=[];
  for(const p of pick){ if([...items.values()].some(o=>(o.tm===p.kind+p.id&&(o.se||0)===(p.se||0)&&!vuSeul(o))||(p.al>0&&o.al===p.al))) continue; made.push(await addSuggested(p,S)); }
  // range ce qui vient d'être ajouté dans l'ordre de sortie, catégorie par catégorie
  const grp=[...made,...(S.ctx.keepPos?[]:[S.ctx.addedId])].filter(id=>items.has(id)&&!UP(items.get(id).c));
  const byCat={}; grp.forEach(id=>{ const o=items.get(id); (byCat[o.c]=byCat[o.c]||[]).push(id); });
  const dkey=id=>{ const o=items.get(id), e=S.entries.find(x=>x.kind+x.id===o.tm&&(x.se||0)===(o.se||0)); return (e&&e.date)||o.rd||(String(o.y||'').slice(0,4)+'-99'); };
  for(const [c,ids] of Object.entries(byCat)){ if(ids.length<2) continue;
    const rs=ids.map(id=>items.get(id).r).sort((a,b)=>a-b), ord=[...ids].sort((a,b)=>dkey(a).localeCompare(dkey(b)));
    for(let k=0;k<ord.length;k++) if(items.get(ord[k]).r!==rs[k]) await patch(ord[k],{r:rs[k]},true); }
  if(S.ctx.split&&pick.some(p=>p.se)&&items.has(S.ctx.addedId)){ await remove(S.ctx.addedId); } // découpée en saisons : la ligne « série entière » disparaît
  render(); toast(plural(made.length,'titre ajouté','titres ajoutés')); sagaCtx=null; };

/* export / import */
/* widgets iPhone (Scriptable) : une clé par widget, créée ici, montrée une seule fois dans le code copié, jamais gardée par la page */
let widCode={};
const widB=()=>[...document.querySelectorAll('#widDlg [data-wid]')], widReset=b=>(b?[b]:widB()).forEach(x=>{ delete widCode[x.dataset.wid]; x.textContent='Préparer'; x.disabled=false; });
$('#widBtn').onclick=()=>{ widReset(); $('#widDlg').showModal(); };
$('#widClose').onclick=()=>$('#widDlg').close();
// adresse de l'app installée, lue seulement par Raccourcis : la même que l'écran d'accueil, au caractère près (barre finale comprise)
$('#widUrl').onclick=async e=>{ const b=e.currentTarget; try{ await navigator.clipboard.writeText('webapp://'+location.host+location.pathname.replace(/[^/]*$/,'')); b.textContent='Copiée ✓'; setTimeout(()=>{ b.textContent='Copier l’adresse'; },2500); }catch(x){ toast('Copie refusée par le navigateur'); } };
$('#widDlg').addEventListener('click',e=>{ if(e.target===$('#widDlg')) $('#widDlg').close(); });
$('#widDlg').addEventListener('close',()=>widReset());
widB().forEach(b=>{ b.onclick=async()=>{ const q=b.dataset.wid;
  if(widCode[q]){ try{ await navigator.clipboard.writeText(widCode[q]); widB().forEach(x=>{ if(widCode[x.dataset.wid]) x.textContent='Copier le code'; }); b.textContent='Copié ✓'; }catch(e){ toast('Copie refusée par le navigateur'); } return; }
  b.disabled=true; b.textContent='Un instant…';
  let k=null; try{ const {data,error}=await sb.rpc('widget_new_key',{sorte:q}); if(!error) k=data; }catch(e){}
  if(!/^[0-9a-f]{64}$/.test(k||'')){ widReset(b); toast('Impossible de préparer le widget'); return; }
  widCode[q]=$('#widSrc').textContent.trim().replace('__URL__',SB_URL).replace('__APP__',SB_KEY).replace('__CLE__',k).replace('__SORTE__',q);
  b.disabled=false; b.textContent='Copier le code'; }; });
$('#widOff').onclick=async()=>{ if(!confirm('Couper l’accès des deux widgets ? Ils n’afficheront plus rien.')) return;
  let ok=false; try{ ok=!(await sb.rpc('widget_off')).error; }catch(e){} if(ok) widReset(); toast(ok?'Accès coupé':'Échec, réessaie'); };
$('#exportBtn').onclick=async()=>{
  const data=JSON.stringify({app:'pandora-watchlist',v:1,date:new Date().toISOString(),items:[...items.entries()].map(([id,o])=>({id,...o}))},null,1);
  const name='watchlist-'+today()+'.json';
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([data],{type:'application/json'})); a.download=name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),2000); toast('Sauvegarde téléchargée');
};
$('#importBtn').onclick=()=>{ if(!blocked()) $('#importFile').click(); };
$('#importFile').onchange=async e=>{
  const f=e.target.files[0]; e.target.value=''; if(!f) return;
  try{ const j=JSON.parse(await f.text()), arr=Array.isArray(j)?j:j.items; if(!Array.isArray(arr)) throw 0; let n=0;
    const rows=[]; for(const x of arr){ if(!x||!x.t) continue; const id=String(x.id||('i'+Date.now().toString(36)+n)).replace(/[^\w\-.~:@+]/g,'_').slice(0,60);
      const o=clean(x); items.set(id,o); rows.push({id,data:o}); n++; }
    render(); toast('Import de '+n+' titres…');
    for(let k=0;k<rows.length;k+=200){ const {error}=await sb.from('items').upsert(rows.slice(k,k+200)); if(error){ dbFail(error); return; } }
    toast(n+' titres importés');
  }catch(err){ toast('Fichier non reconnu'); }
};

/* une fenêtre ouverte passe devant toute la page : le message va dedans, sinon il est caché derrière */
addEventListener('close',e=>{ const t=$('#toast'); if(e.target.contains&&e.target.contains(t)) document.body.append(t); },true);
let tt; function toast(m,act,fn,link){ if(Date.now()<quiet) return; const t=$('#toast'), d=[...document.querySelectorAll('dialog[open]')].pop()||document.body; if(t.parentNode!==d) d.append(t); t.textContent=''; const sp=document.createElement('span'); sp.textContent=m; t.appendChild(sp); t.classList.toggle('act',!!act); t.classList.toggle('lb',!!link);
  if(link){ const a=document.createElement('a'); a.className='lbk'; a.href=link.u; a.target='_blank'; a.rel='noopener noreferrer'; a.textContent=link.n+' ↗'; a.onclick=()=>setTimeout(()=>t.classList.remove('show','act'),300); t.appendChild(a); }
  if(act){ const b=document.createElement('button'); b.textContent=act; b.onclick=()=>{ t.classList.remove('show','act'); fn(); }; t.appendChild(b); }
  t.classList.add('show'); clearTimeout(tt); tt=setTimeout(()=>t.classList.remove('show','act'),link?9000:act?5000:2200); }
function toggleSeen(id){
  const o=items.get(id); if(!o) return;
  if(o.v){ patch(id,{v:false}); toast('« '+o.t+' » remis dans À voir','Annuler',()=>patch(id,{v:true})); }
  else { const prev=o.vt; patch(id,{v:true,vt:Date.now()}); UI.fait('a mis « '+o.t+' » dans Vus'); toast('✓ « '+o.t+' » vu','Annuler',()=>patch(id,{v:false,vt:prev}),UI.suivi(o));
    if(UI.anime(o)&&!(o.al>0)) alPose(id).then(n=>{ const a=$('#toast .lbk'), v=items.get(id); if(n>0&&a&&v&&a.href.includes('/search/')&&$('#toast').textContent.includes(v.t)) a.href=UI.suivi(v).u; }).catch(()=>{}); }
}
/* ---------- Ce soir ? : tirage au sort dans la watchlist ---------- */
const GLAB={35:['Comédie','😂'],28:['Action','💥'],12:['Aventure','🧭'],10749:['Romance','💘'],18:['Drame','🎭'],27:['Horreur','👻'],53:['Thriller','🔪'],878:['Science-fiction','🚀'],14:['Fantastique','🧙'],80:['Policier','🕵️'],9648:['Mystère','🔎'],10751:['Famille','🧸'],16:['Animation','🎨'],99:['Documentaire','🎥'],10752:['Guerre','⚔️'],36:['Histoire','🏛️'],10402:['Musique','🎵'],37:['Western','🤠']};
const GMAP={10759:[28,12],10765:[878,14],10768:[10752],10762:[10751]}; // genres TMDB des séries → genres des films
function metaFrom(d,tv){
  const ge=[...new Set((d.genres||[]).flatMap(g=>GMAP[g.id]||[g.id]))].filter(x=>GLAB[x]);
  const oc=[...new Set([...(d.origin_country||[]),...((d.production_countries||[]).map(c=>c.iso_3166_1))])].filter(Boolean).slice(0,5);
  const rt=tv?(((d.episode_run_time||[])[0])||(d.last_episode_to_air&&d.last_episode_to_air.runtime)||0):(d.runtime||0);
  return {ge,oc,lg:d.original_language||'',rt,ns:tv?(d.number_of_seasons||0):0,mx:Date.now(),mv:2,
    co:tv?0:((d.belongs_to_collection&&d.belongs_to_collection.id)||0), rd:(tv?d.first_air_date:d.release_date)||''};
}
// une seule fois par titre : genres, pays, langue et durée, pour pouvoir filtrer le tirage
// les animés pas encore reliés à AniList : un par un et six au plus par ouverture, le site limite les demandes
let alEn=false; async function alTout(){ if(alEn) return; alEn=true;
  for(const [id] of [...items.entries()].filter(([,o])=>o.tm&&!o.al&&UI.anime(o)).slice(0,6)){ try{ await alPose(id); await new Promise(ok=>setTimeout(ok,2100)); }catch(e){ break; } } alEn=false; }
let enriching=false, enrDone=0, enrTotal=0;
async function enrichMeta(){
  if(enriching||mode!=='db'||!sb) return; enriching=true;
  const todo=[...items.entries()].filter(([,o])=>o.tm&&(!o.mx||(o.mv||0)<2)).sort((a,b)=>a[1].v-b[1].v); enrTotal=todo.length; enrDone=0; let i=0, stop=false;
  const worker=async()=>{ while(!stop&&i<todo.length){ const [id,o]=todo[i++];
    try{ const tv=o.tm[0]==='t', d=await tmdb((tv?'/tv/':'/movie/')+o.tm.slice(1)); if(items.has(id)) await patch(id,metaFrom(d,tv),'bg'); }
    catch(e){ if(/40[13]/.test(e.message||'')) stop=true; }
    enrDone++; if($('#nightDlg').open&&nView==='pick') nightCount(); } };
  await Promise.all([worker(),worker(),worker()]); enriching=false; if(!stop) alTout(); if($('#nightDlg').open&&nView==='pick') nightCount();
}
const NF={type:'all',ge:new Set(),orig:'all',era:'all',time:'all',who:'all'};
const isTv=o=>o.tm?o.tm[0]==='t':['serie','aserie','anime'].includes(o.c);
const yearNum=o=>+(((o.y||'').match(/(19|20)\d\d/)||[0])[0]);
function originOf(o){ const oc=o.oc||[], lg=o.lg; if(!oc.length&&!lg) return null;
  const fr=oc.includes('FR')||lg==='fr', jp=oc.includes('JP')||lg==='ja', kr=oc.includes('KR')||lg==='ko';
  const us=lg==='en'||oc.some(c=>['US','GB','CA','AU','IE','NZ'].includes(c));
  return {fr,us,jp,kr,other:!fr&&!us&&!jp&&!kr}; }
// sagas : on ne propose que le plus ancien film pas encore vu d'une même saga (même groupe ou même collection TMDB)
const sagaKeys=o=>[o.g?'g:'+o.g.trim().toLowerCase():'',o.co?'c:'+o.co:''].filter(Boolean);
const relKey=o=>o.rd||(yearNum(o)?yearNum(o)+'-99-99':'');
function sagaFirst(){ const best={};
  for(const [id,o] of items){ if(o.v) continue; const k=relKey(o); if(!k) continue;
    for(const s of sagaKeys(o)) if(!best[s]||k<best[s].k) best[s]={k,id}; }
  return best; }
function nightPool(f,free,skip){ const t=today(), SF=sagaFirst();
  // une saison ne sort pas tant qu'une saison précédente de la même série n'est pas vue
  const minSe={}; for(const o of items.values()) if(!o.v&&o.se>0&&o.tm) minSe[o.tm]=Math.min(minSe[o.tm]||1e9,o.se);
  const sagaOk=(id,o)=>{ if(o.se>0&&o.tm&&minSe[o.tm]<o.se) return false; const k=relKey(o); return !k||sagaKeys(o).every(s=>!SF[s]||SF[s].id===id||SF[s].k>=k); };
  return [...items.entries()].filter(([id,o])=>{
    if(!o.v&&!sagaOk(id,o)) return false; // un film plus ancien de la même saga attend encore
    if(o.v||o.c==='cine'||(o.c==='stream'&&!(o.d&&o.d<=t))) return false; // déjà vu, ou pas encore regardable à la maison
    if(free) return true;
    const tv=isTv(o);
    if(f.type==='film'&&tv) return false;
    if(f.type==='serie'&&(!tv||o.c==='anime')) return false;
    if(f.type==='anime'&&o.c!=='anime') return false;
    if(f.who==='ws'&&!(o.w&&o.s)) return false; if(f.who==='s'&&!o.s) return false; if(f.who==='w'&&!o.w) return false;
    if(skip!=='ge') for(const g of f.ge) if(!(o.ge||[]).includes(g)) return false;
    if(f.orig!=='all'){ const og=originOf(o); if(!og||!og[f.orig]) return false; }
    if(f.era!=='all'){ const y=yearNum(o); if(!y) return false; const [a,b]={old:[0,1999],'00':[2000,2009],'10':[2010,2019],now:[2020,9999]}[f.era]; if(y<a||y>b) return false; }
    if(f.time!=='all'){ const max=+f.time; if(tv){ if(o.rt&&o.rt>max) return false; } else if(!o.rt||o.rt>max) return false; }
    return true; }); }
const plural=(n,s,p)=>n+' '+(n>1?p:s);
const DIE='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="8.5" cy="8.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="15.5" cy="15.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="15.5" cy="8.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="8.5" cy="15.5" r="1.4" fill="currentColor" stroke="none"/></svg>';
const AGAIN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>';
let nView='pick', nPick=null, nFree=false; const nSeen=new Set();
function nChips(key,opts){ return `<div class="nch" data-k="${key}">${opts.map(([v,l])=>`<button type="button" data-v="${v}" class="${NF[key]===v?'on':''}">${l}</button>`).join('')}</div>`; }
function nightDraw(){
  const n={s:(window.NAMES||{}).s||'S',w:(window.NAMES||{}).w||'W'};
  const base=nightPool(NF,false,'ge'), gc={}; base.forEach(([,o])=>(o.ge||[]).forEach(g=>gc[g]=(gc[g]||0)+1));
  const gens=Object.keys(GLAB).map(Number).filter(g=>gc[g]||NF.ge.has(g)).sort((a,b)=>(gc[b]||0)-(gc[a]||0));
  $('#nightBody').innerHTML=`
  <div class="nhead"><h2>Ce soir, on regarde <em>quoi&nbsp;?</em></h2><button type="button" class="nx" id="nClose" aria-label="Fermer">×</button></div>
  <p class="nsub">Choisis vos envies, je tire au sort dans votre watchlist. Pas convaincus&nbsp;? On relance.</p>
  <button type="button" class="nlucky" id="nLucky"><span class="ic">🍀</span><span><b>Surprends-moi</b><small>N'importe quoi dans toute la liste. Bonne chance&nbsp;!</small></span></button>
  ${(()=>{ const d=mDeck(), done=ME&&d.length?mDone(ME):0, both=d.length&&mDone('s')===d.length&&mDone('w')===d.length;
    const tag=!d.length?'':both?'<span class="live">Résultats !</span>':done<d.length?`<span class="live">À toi · ${d.length-done} restants</span>`:'<span class="live">En attente</span>';
    return `<button type="button" class="nmatch" id="nMatch"><span class="ic">💞</span><span><b>Match à deux</b><small>Chacun dit oui ou non de son côté, on garde ce qui vous plaît à tous les deux.</small></span>${tag}</button>`; })()}
  <div class="ngrp"><span>Quoi</span>${nChips('type',[['all','Peu importe'],['film','🎬 Film'],['serie','📺 Série'],['anime','⛩️ Animé']])}</div>
  <div class="ngrp"><span>Envie de <i>· plusieurs possibles</i></span><div class="nch" data-k="ge">${gens.map(g=>`<button type="button" data-v="${g}" class="${NF.ge.has(g)?'on':''}">${GLAB[g][1]} ${GLAB[g][0]}<sup>${gc[g]||0}</sup></button>`).join('')||'<small style="color:var(--mut)">Genres en cours de chargement…</small>'}</div></div>
  <div class="ngrp"><span>Origine</span>${nChips('orig',[['all','Peu importe'],['fr','🇫🇷 Français'],['us','🇺🇸 Américain / anglais'],['jp','🇯🇵 Japonais'],['kr','🇰🇷 Coréen'],['other','🌍 Autre']])}</div>
  <div class="ngrp"><span>Temps devant vous</span>${nChips('time',[['all','Peu importe'],['90','⏱ 1 h 30 max'],['120','2 h max'],['150','2 h 30 max']])}</div>
  <div class="ngrp"><span>Époque</span>${nChips('era',[['all','Peu importe'],['old','Avant 2000'],['00','Années 2000'],['10','Années 2010'],['now','2020 et +']])}</div>
  <div class="ngrp"><span>Pour qui</span>${nChips('who',[['all','Peu importe'],['ws','Nous deux'],['s',esc(n.s)],['w',esc(n.w)]])}</div>
  <div class="nfoot"><div class="ncount" id="nCount"></div><button type="button" class="ngo" id="nGo">${DIE} Tirer au sort</button></div>`;
  nightCount();
}
function nightCount(){ const el=$('#nCount'); if(!el) return; const k=nightPool(NF).length, any=NF.type!=='all'||NF.ge.size||NF.orig!=='all'||NF.era!=='all'||NF.time!=='all'||NF.who!=='all';
  const busy=enriching&&enrTotal?` <br>Analyse des titres… ${enrDone}/${enrTotal}`:'';
  el.innerHTML=k?`<b>${plural(k,'titre','titres')}</b>possible${k>1?'s':''}${any?` · <button type="button" class="nreset" id="nReset">tout effacer</button>`:''}${busy}`:`<b class="zero">0 titre</b>Rien ne correspond, enlève un critère${any?` · <button type="button" class="nreset" id="nReset">tout effacer</button>`:''}${busy}`;
  $('#nGo').disabled=!k; }
function nightRoll(free){
  nFree=free; const pool=free==='match'?matchPool():nightPool(NF,free); if(!pool.length) return;
  let cand=pool.filter(([id])=>!nSeen.has(id)); if(!cand.length){ nSeen.clear(); cand=pool.filter(([id])=>id!==nPick); if(!cand.length) cand=pool; }
  const [id]=cand[Math.floor(Math.random()*cand.length)]; nSeen.add(id); nPick=id; nightShow(id,pool);
}
function fmtRt(m){ return m>=60?Math.floor(m/60)+' h'+(m%60?' '+String(m%60).padStart(2,'0'):''):m+' min'; }
function nCard(o,big){ return o.p?`<img src="${IMG}${big?'w500':'w185'}${esc(o.p)}" alt="">`:`<span class="ph">${esc((o.t||'?').charAt(0))}<small>${esc(o.t)}</small></span>`; }
function nightShow(id,pool){
  nView='res'; const o=items.get(id), n={s:(window.NAMES||{}).s||'S',w:(window.NAMES||{}).w||'W'}, tv=isTv(o);
  const og=originOf(o), flag=og?(og.fr?'🇫🇷 France':og.jp?'🇯🇵 Japon':og.kr?'🇰🇷 Corée':og.us?'🇺🇸 États-Unis / R.-U.':''):'';
  const meta=[o.y, CAT1[o.c]==='Streaming'?(tv?'Série':'Film'):CAT1[o.c], o.rt?(tv?'épisodes de '+fmtRt(o.rt):fmtRt(o.rt)):'', tv&&o.ns?plural(o.ns,'saison','saisons'):'', flag, !tv&&o.i?'de '+o.i:''].filter(Boolean).join(' · ');
  const who=o.w&&o.s?((window.duoNames&&duoNames())||n.s+' & '+n.w):o.s?n.s:o.w?n.w:'';
  const others=pool.filter(([x])=>x!==id), N=Math.min(16,Math.max(6,others.length*2)), reel=[];
  for(let i=0;i<N;i++) reel.push(others.length?others[Math.floor(Math.random()*others.length)][1]:o);
  $('#nightBody').innerHTML=`
  <div class="nhead"><h2>${nFree==='match'?'Votre <em>match</em> du soir':nFree?'Le hasard a <em>choisi</em>':'Ce soir, ce sera…'}</h2><button type="button" class="nx" id="nClose" aria-label="Fermer">×</button></div>
  <div class="nres" id="nRes">
    <div class="nstage"><div class="nreel"><div class="nstrip" id="nStrip">${reel.map(x=>nCard(x)).join('')}${nCard(o,true)}</div></div><span class="nticket">★ Séance du soir ★</span></div>
    <div class="ninfo">
      <h3>${esc(o.t)}</h3>
      <div class="nmeta">${esc(meta)}</div>
      ${(o.ge||[]).length?`<div class="ngen">${o.ge.slice(0,4).map(g=>`<span>${GLAB[g][1]} ${GLAB[g][0]}</span>`).join('')}</div>`:''}
      ${who?`<div class="nfor">Sur la liste de <b>${esc(who)}</b></div>`:''}
      ${dvDe(o)?`<div class="nfor">${esc(dvDe(o))}</div>`:''}
      ${o.n?`<div class="nnote">${esc(o.n)}</div>`:''}
      <div class="nacts"><button type="button" class="nagain" id="nAgain">${AGAIN} Relancer</button><button type="button" class="ngo" id="nOk">On regarde ça&nbsp;!</button></div>
      <div class="nleft">${pool.length>1?'Tiré parmi '+plural(pool.length,'titre','titres'):'C\'était le seul titre possible'}</div>
      ${o.tm?`<button type="button" class="ntr" id="nTr">▶ Voir la bande-annonce</button>`:''}
      <button type="button" class="nreset nback" id="nBack">${nFree==='match'?'← Retour au match':'← Changer les envies'}</button>
    </div>
  </div>`;
  const strip=$('#nStrip'), H=strip.firstElementChild.getBoundingClientRect().height||315, res=$('#nRes');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const land=()=>{ res.classList.add('landed'); if(navigator.vibrate) try{ navigator.vibrate(18); }catch(e){} };
  if(reduce||!strip.animate){ strip.style.transform=`translateY(${-N*H}px)`; land(); return; }
  const a=strip.animate([{transform:'translateY(0)',filter:'blur(0)'},{offset:.12,filter:'blur(4px)'},{offset:.7,filter:'blur(2px)'},{transform:`translateY(${-N*H}px)`,filter:'blur(0)'}],
    {duration:2300+Math.min(N,16)*40,easing:'cubic-bezier(.12,.6,.1,1)',fill:'forwards'});
  a.onfinish=land;
}
/* ---------- Match à deux : chacun dit oui / non, on garde ce qui plaît aux deux ---------- */
let ME=null, MATCH={deck:[],at:0}, MV={s:{sid:0,votes:{}},w:{sid:0,votes:{}}}, mChan=null, mArm=false, mHist=[];
const OTHER=k=>k==='s'?'w':'s';
const nm=k=>(window.NAMES&&NAMES[k])||(k==='s'?'S':'W');
async function whoAmI(){ if(ME) return ME;
  const [{data:{session}},{data}]=await Promise.all([sb.auth.getSession(),sb.from('lists').select('state').eq('id','config').maybeSingle()]);
  const uid=session&&session.user&&session.user.id; ME=((data&&data.state&&data.state.uid)||{})[uid]||null; return ME; }
async function loadMatch(){ const {data,error}=await sb.from('lists').select('id,state').in('id',['match','match_s','match_w']); if(error) throw error;
  (data||[]).forEach(r=>{ if(r.id==='match'){ const st=r.state||{deck:[],at:0}, keep=MATCH.at===st.at&&MATCH.roll&&(!st.roll||st.roll.t<MATCH.roll.t)?MATCH.roll:null; MATCH=keep?{...st,roll:keep}:st; } else MV[r.id.slice(6)]=r.state||{}; }); }
function subMatch(){ if(mChan) return;
  mChan=UI.canal('match-live').on('postgres_changes',{event:'*',schema:'public',table:'lists'},p=>{ const r=p.new; if(!r||!/^match(_[sw])?$/.test(r.id)) return;
    const st=r.state||{}, open=$('#nightDlg').open&&nView==='match';
    if(r.id==='match'){ if((st.at||0)===MATCH.at){ // même match : peut-être un tirage fait par l'autre
        if(st.roll&&(!MATCH.roll||st.roll.t>MATCH.roll.t)){ MATCH={...MATCH,roll:st.roll}; if($('#nightDlg').open&&(nView==='match'||(nView==='res'&&nFree==='match'))) showRoll(true); } return; } MATCH=st.deck?st:{deck:[],at:0}; mHist=[]; matchDot(); if(open) matchDraw(); return; } // nouveau match lancé par l'autre
    const k=r.id.slice(6);
    if(k===ME){ if(mSaving||mPend||(MV[ME]&&MV[ME].sid===st.sid)) return; MV[ME]=st; matchDot(); if(open) matchDraw(); return; } // écho de mes propres votes : on garde la version locale
    MV[k]=st; matchDot(); if(!open) return;
    // l'autre vote pendant que je swipe : on met juste à jour le compteur, sans redessiner les cartes
    const d=mDeck(); if(d.some(id=>!(id in mVotes(ME)))){ const m=$('#nightBody .mstat'); if(m) m.outerHTML=mStat(); } else matchDraw(); }); UI.ecouter(mChan); }
function mStat(){ const deck=mDeck(), other=OTHER(ME), N=deck.length, left=deck.filter(id=>!(id in mVotes(ME))).length, oDone=mDone(other);
  return `<div class="mstat"><span class="${left?'':'ok'}">Toi · ${N-left}/${N}</span><span class="${oDone===N?'ok':''}">${esc(nm(other))} · ${oDone}/${N}${oDone===N?' ✓':''}</span></div>`; }
/* un match ne sert que pour la soirée : il disparaît à 4 h du matin (et jamais moins de 2 h après son lancement). Rien à effacer dans la base : l'heure de lancement suffit */
const mFin=at=>{ const d=new Date(at); d.setHours(4,0,0,0); if(+d<=at) d.setDate(d.getDate()+1); return Math.max(+d,at+72e5); };
const mPerime=()=>!MATCH.at||Date.now()>=mFin(MATCH.at);
let mFinT=0; function mVeille(){ clearTimeout(mFinT); if(!mPerime()) mFinT=setTimeout(mReset,mFin(MATCH.at)-Date.now()+500); }
function mReset(){ matchDot(); if($('#nightDlg').open&&nView==='match'&&mPerime()&&$('#mDeck,.mwait,.mwin')) matchDraw(); }
document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible') mReset(); });
const mDeck=()=>mPerime()?[]:(MATCH.deck||[]).filter(id=>items.has(id)&&!items.get(id).v);
const mVotes=k=>{ const v=MV[k]||{}; return v.sid===MATCH.at?(v.votes||{}):{}; };
const mDone=k=>{ const v=mVotes(k); return mDeck().filter(id=>id in v).length; };
const mMatches=()=>{ const a=mVotes('s'), b=mVotes('w'); return mDeck().filter(id=>a[id]===1&&b[id]===1); };
const matchPool=()=>mMatches().map(id=>[id,items.get(id)]);
function matchDot(){ mVeille(); const b=$('#nightBtn'); if(!b) return; const d=mDeck(); b.classList.toggle('dot',!!(ME&&d.length&&mDone(ME)<d.length)); }
// une seule sauvegarde à la fois, toujours avec les votes les plus récents (pas de vote perdu si on enchaîne vite)
let mSaving=false, mPend=false;
async function saveVotes(){ if(mSaving){ mPend=true; return; } mSaving=true;
  try{ do{ mPend=false; const st={v:1,sid:MATCH.at,votes:{...mVotes(ME)}};
      const {error}=await sb.from('lists').upsert({id:'match_'+ME,state:st}); if(error){ dbFail(error); break; } }while(mPend); }
  finally{ mSaving=false; } }
async function vote(id,yes){ if(!mDeck().includes(id)) return; const v={...mVotes(ME),[id]:yes?1:0}; MV[ME]={v:1,sid:MATCH.at,votes:v}; mHist.push(id); matchDraw(); matchDot(); await saveVotes(); }
async function undoVote(){ const id=mHist.pop(); if(!id) return; const v={...mVotes(ME)}; delete v[id]; MV[ME]={v:1,sid:MATCH.at,votes:v}; matchDraw(); matchDot(); await saveVotes(); }
async function newMatch(){
  const pool=nightPool(NF).map(([id])=>id); for(let i=pool.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [pool[i],pool[j]]=[pool[j],pool[i]]; }
  const deck=pool.slice(0,12); if(!deck.length){ toast('Aucun titre avec ces envies'); return; }
  MATCH={v:1,deck,at:Date.now(),by:ME}; MV[ME]={v:1,sid:MATCH.at,votes:{}}; mHist=[]; mArm=false; matchDraw(); matchDot();
  const r=await Promise.all([sb.from('lists').upsert({id:'match',state:MATCH}),sb.from('lists').upsert({id:'match_'+ME,state:MV[ME]})]);
  const e=r.find(x=>x.error); if(e) dbFail(e.error); else UI.fait('a lancé un match à deux');
}
/* tout recommencer sans finir le match : effacé pour les deux (d'où la confirmation), et retour au départ, où l'on peut changer les envies */
async function matchZero(b){
  if(!b.dataset.sur){ b.dataset.sur=1; const t=b.textContent, p=b.closest('.mbas'); b.textContent='Sûr ? Ça l’efface pour vous deux'; if(p) p.classList.add('sur');
    setTimeout(()=>{ if(!b.isConnected||b.disabled) return; delete b.dataset.sur; b.textContent=t; if(p) p.classList.remove('sur'); },4000); return; }
  b.disabled=true; const vide={v:1,deck:[],at:0,by:ME}, {error}=await sb.from('lists').upsert({id:'match',state:vide});
  if(error){ b.disabled=false; dbFail(error); return; }
  if(MATCH.at){ MATCH=vide; mHist=[]; } matchDot(); if(nView==='match'){ matchDraw(); $('#nightDlg .sheet').scrollTop=0; } UI.fait('a remis le match à zéro'); }
// tirage partagé : celui qui clique choisit, l'autre voit le même résultat en direct
function showRoll(fromOther){ const r=MATCH.roll; if(!r||!items.has(r.id)) return; nFree='match'; nPick=r.id; nightShow(r.id,matchPool());
  if(fromOther&&r.by&&r.by!==ME) toast(nm(r.by)+' a lancé le tirage 🎲'); }
async function matchRoll(pick){
  const pool=matchPool().map(([id])=>id); if(!pool.length){ if(mPerime()) openMatch(); return; } const prev=MATCH.roll||{};
  let seen=(prev.seen||[]).filter(id=>pool.includes(id)), id=pick;
  if(!id){ let cand=pool.filter(x=>!seen.includes(x)); if(!cand.length){ seen=[]; cand=pool.filter(x=>x!==prev.id); if(!cand.length) cand=pool; } id=cand[Math.floor(Math.random()*cand.length)]; }
  MATCH={...MATCH,roll:{id,t:Date.now(),by:ME,seen:[...seen.filter(x=>x!==id),id]}}; showRoll(false);
  const {error}=await sb.from('lists').upsert({id:'match',state:MATCH}); if(error) dbFail(error); }
async function openMatch(){ nView='match';
  $('#nightBody').innerHTML='<div class="nhead"><h2>Match <em>à deux</em></h2><button type="button" class="nx" id="nClose" aria-label="Fermer">×</button></div><p class="nsub">Chargement…</p>';
  try{ await whoAmI(); await loadMatch(); subMatch(); }catch(e){ $('#nightBody .nsub').textContent='Impossible de charger le match, réessaie.'; return; }
  matchDraw();
}
function mCardHtml(id,cls){ const o=items.get(id), tv=isTv(o);
  const meta=[String(o.y||'').slice(0,9),tv?(o.c==='anime'?'Animé':'Série'):'Film',o.rt?(tv?'ép. '+fmtRt(o.rt):fmtRt(o.rt)):''].filter(Boolean).join(' · ');
  return `<div class="mcard ${cls||''}" data-id="${esc(id)}">${o.p?`<img src="${IMG}w500${esc(o.p)}" alt="" draggable="false">`:`<span class="mph">${esc((o.t||'?').charAt(0))}</span>`}
    <span class="mstamp yes">OUI</span><span class="mstamp no">NON</span>
    <div class="mtxt"><b>${esc(o.t)}</b><small>${esc(meta)}</small>${(o.ge||[]).length?`<span class="mgen">${o.ge.slice(0,3).map(g=>GLAB[g][1]+' '+GLAB[g][0]).join(' · ')}</span>`:''}</div></div>`; }
function matchDraw(){
  if(nView!=='match') return; const body=$('#nightBody'), head=`<div class="nhead"><h2>Match <em>à deux</em></h2><button type="button" class="nx" id="nClose" aria-label="Fermer">×</button></div>`;
  if(!ME){ body.innerHTML=head+'<p class="nsub">Je n\'arrive pas à savoir qui est connecté sur cet appareil.</p>'; return; }
  const deck=mDeck(), other=OTHER(ME), n=nightPool(NF).length;
  const intro=(why)=>head+`<p class="nsub">${why}</p>
    <div class="mhow"><div><b>1</b><span>Je tire 12 titres de votre watchlist selon vos envies du moment.</span></div><div><b>2</b><span>Chacun de son côté, sur son téléphone, dit <i class="y">oui</i> ou <i class="n">non</i> à chaque titre.</span></div><div><b>3</b><span>Ceux que vous aimez tous les deux sont vos matchs.</span></div></div>
    <div class="nfoot"><div class="ncount"><b>${plural(n,'titre','titres')}</b>selon vos envies · <button type="button" class="nreset" id="mFilters">changer les envies</button></div><button type="button" class="ngo" id="mNew" ${n?'':'disabled'}>💞 Lancer le match</button></div>`;
  if(!deck.length){ body.innerHTML=intro('Pas d\'accord sur quoi regarder ? Swipez chacun de votre côté.'); return; }
  const mine=mVotes(ME), left=deck.filter(id=>!(id in mine)), oDone=mDone(other), N=deck.length;
  const status=mStat();
  if(left.length){ const id=left[0], nx=left[1];
    body.innerHTML=head+status+`<div class="mdeck" id="mDeck">${nx?mCardHtml(nx,'next'):''}${mCardHtml(id,'top')}</div>
      <div class="mbtns"><button type="button" class="mb no" id="mNo" aria-label="Non">✕</button><button type="button" class="mb sm" id="mUndo" aria-label="Annuler le dernier vote" ${mHist.length?'':'disabled'}>↩</button><button type="button" class="mb sm" id="mTrl" aria-label="Bande-annonce">▶</button><button type="button" class="mb yes" id="mYes" aria-label="Oui">♥</button></div>
      <div class="mbas"><span>Glisse : à droite oui, à gauche non</span><button type="button" class="nreset" id="mZero">↻ Recommencer</button></div>`;
    mSwipe($('#mDeck .mcard.top'),id); return; }
  const res=mMatches();
  if(oDone<N){ body.innerHTML=head+status+`<div class="mwait"><div class="mheart">💞</div><b>Tu as fini !</b><p>On attend ${esc(nm(other))} (${oDone}/${N}). Les résultats s'affichent tout seuls dès qu'${ME==='w'?'elle':'il'} a terminé.</p><p class="mmine">Tu as dit oui à ${plural(Object.values(mine).filter(x=>x===1).length,'titre','titres')}.</p></div>
    <button type="button" class="nreset nback" id="mUndo2">↩ Revenir sur mon dernier vote</button><button type="button" class="nreset nback" id="mZero">↻ Recommencer</button>`; return; }
  body.innerHTML=head+status+(res.length?`<div class="mwin"><div class="mheart pop">💞</div><b>${res.length>1?res.length+' matchs !':'1 match !'}</b><p>${res.length>1?'Vous êtes d\'accord sur ces titres :':'Vous êtes d\'accord sur ce titre :'}</p></div>
    <div class="mres">${res.map(id=>{ const o=items.get(id); return `<button type="button" class="mr" data-mid="${id}">${o.p?`<img src="${IMG}w185${esc(o.p)}" alt="">`:`<span class="ph">${esc(o.t.charAt(0))}</span>`}<b>${esc(o.t)}</b></button>`; }).join('')}</div>
    <div class="nacts">${MATCH.roll&&res.includes(MATCH.roll.id)?`<button type="button" class="nagain" id="mShowRoll">🎲 Tiré : ${esc(items.get(MATCH.roll.id).t)}</button>`:''}${res.length>1?`<button type="button" class="ngo" id="mRoll">🎲 ${MATCH.roll?'Relancer le tirage':'Départager au hasard'}</button>`:''}</div>`
    :`<div class="mwin"><div class="mheart">🙃</div><b>Aucun match</b><p>Vous n'avez dit oui à aucun titre en commun. On en relance un ?</p></div>`)
    +`<div class="mfoot"><button type="button" class="nreset" id="mFilters">changer les envies</button><button type="button" class="nagain" id="mNew">${mArm?'Sûr ? Ça efface ce match':'↻ Nouveau match'}</button></div>`;
}
function mSwipe(card,id){ if(!card) return; let x0=0,dx=0,on=false;
  const yes=card.querySelector('.mstamp.yes'), no=card.querySelector('.mstamp.no');
  const set=()=>{ card.style.transform=`translate(${dx}px,${Math.abs(dx)*.06}px) rotate(${dx/18}deg)`; yes.style.opacity=Math.max(0,Math.min(1,dx/90)); no.style.opacity=Math.max(0,Math.min(1,-dx/90)); };
  card.addEventListener('pointerdown',e=>{ on=true; x0=e.clientX; dx=0; card.setPointerCapture(e.pointerId); card.style.transition='none'; });
  card.addEventListener('pointermove',e=>{ if(!on) return; dx=e.clientX-x0; set(); });
  const end=()=>{ if(!on) return; on=false; card.style.transition='';
    if(Math.abs(dx)>90) fly(card,dx>0,id); else { dx=0; card.style.transform=''; yes.style.opacity=no.style.opacity=0; } };
  card.addEventListener('pointerup',end); card.addEventListener('pointercancel',end);
}
function fly(card,yes,id){ if(!card||card.classList.contains('gone')) return; card.classList.add('gone',yes?'gy':'gn');
  card.querySelector('.mstamp.'+(yes?'yes':'no')).style.opacity=1; if(navigator.vibrate) try{ navigator.vibrate(10); }catch(e){}
  setTimeout(()=>vote(id,yes),260); }
document.addEventListener('keydown',e=>{ if(!$('#nightDlg').open||nView!=='match') return; const c=$('#mDeck .mcard.top'); if(!c) return;
  if(e.key==='ArrowRight') fly(c,true,c.dataset.id); else if(e.key==='ArrowLeft') fly(c,false,c.dataset.id); });
/* ---------- Notre année : récap des titres cochés « vu » ---------- */
// le récap commun ne compte que les titres vus à deux (S et W cochés) ; le reste va dans « chacun de son côté »
const seenAll=y=>[...items.values()].filter(o=>o.v&&o.vt&&new Date(o.vt).getFullYear()===y);
const seenIn=y=>seenAll(y).filter(o=>o.w&&o.s);
// du 1er au 15 janvier, on garde l'année qui vient de se finir
const RECAP=2027, recapOff=()=>new Date().getFullYear()<RECAP; // 2026 n'a pas de récap : le site est arrivé en cours d'année
function recapDefault(){ const d=new Date(); return Math.max(RECAP,d.getMonth()===0&&d.getDate()<=15?d.getFullYear()-1:d.getFullYear()); }
function recapYears(){ const s=new Set([...items.values()].filter(o=>o.v&&o.vt).map(o=>new Date(o.vt).getFullYear()).filter(y=>y>=RECAP)); s.add(recapDefault()); if(!recapOff()) s.add(new Date().getFullYear()); return [...s].sort((a,b)=>b-a); }
function recapBanner(){ if(recapOff()) return ''; const y=recapDefault(), n=seenIn(y).length, late=y<new Date().getFullYear();
  return `<button type="button" class="rbanner" data-recap="${y}"><span class="ri">✦</span><span><b>Notre année ${y}</b><small>${late?'Encore ici jusqu\'au 15 janvier · ':''}${n?plural(n,'titre vu','titres vus')+' ensemble':'Le récap se remplit avec ce que vous voyez à deux'}</small></span><span class="rgo">Voir ›</span></button>`; }
document.querySelector('.pied [data-recap]').hidden=recapOff();
function topOf(arr,k=1){ const m=new Map(); arr.forEach(x=>{ if(x) m.set(x,(m.get(x)||0)+1); }); return [...m.entries()].sort((a,b)=>b[1]-a[1]).slice(0,k); }
function openRecap(y){
  if(recapOff()) return; y=Math.max(RECAP,+y||recapDefault()); const L=seenIn(y).sort((a,b)=>a.vt-b.vt), d=$('#recapDlg'), ys=recapYears();
  const solo=k=>seenAll(y).filter(o=>o[k]&&!(o.w&&o.s)).sort((a,b)=>b.vt-a.vt);
  // mini récap solo : ce que chacun a vu de son côté, à part du récap commun
  const soloCard=k=>{ const S=solo(k); if(!S.length) return ''; const f=S.filter(o=>!isTv(o)), se=S.filter(o=>isTv(o)&&o.c!=='anime'), an=S.filter(o=>o.c==='anime');
    const hh=Math.round(f.reduce((a,o)=>a+(o.rt||0),0)/60), tg=topOf(S.flatMap(o=>o.ge||[]),1)[0];
    const bits=[f.length&&plural(f.length,'film','films'),se.length&&plural(se.length,'série','séries'),an.length&&plural(an.length,'animé','animés'),hh&&hh+' h de films'].filter(Boolean).join(' · ');
    return `<div class="scard"><div class="sh"><b>${esc(nm(k))}</b><em>${S.length}</em></div><p>${bits}${tg&&GLAB[tg[0]]?`<br>Genre favori : ${GLAB[tg[0]][1]} ${GLAB[tg[0]][0]}`:''}</p><div class="rwall">${S.map(o=>`<span title="${esc(o.t)}">${o.p?`<img src="${IMG}w185${esc(o.p)}" alt="">`:`<span class="ph">${esc(o.t.charAt(0))}</span>`}</span>`).join('')}</div></div>`; };
  const soloHtml=soloCard('w')+soloCard('s');
  const soloSec=soloHtml?`<div class="rsec rsolo"><span>En solo</span><p class="rnote">Ce que chacun a vu de son côté (à part du récap à deux).</p><div class="sgrid2">${soloHtml}</div></div>`:'';
  const films=L.filter(o=>!isTv(o)), series=L.filter(o=>isTv(o)&&o.c!=='anime'), animes=L.filter(o=>o.c==='anime');
  const mins=films.reduce((a,o)=>a+(o.rt||0),0), h=Math.round(mins/60);
  const byM=Array(12).fill(0); L.forEach(o=>byM[new Date(o.vt).getMonth()]++); const mx=Math.max(1,...byM), bestM=byM.indexOf(Math.max(...byM));
  const gen=topOf(L.flatMap(o=>o.ge||[]),3), dir=topOf(films.flatMap(o=>(o.i||'').split(/,\s*/)),1).filter(x=>x[1]>1);
  const og=topOf(L.map(o=>{ const g=originOf(o); return !g?null:g.fr?'🇫🇷 France':g.jp?'🇯🇵 Japon':g.kr?'🇰🇷 Corée':g.us?'🇺🇸 États-Unis / R.-U.':'🌍 Ailleurs'; }),4);
  const oldest=films.filter(o=>yearNum(o)).sort((a,b)=>yearNum(a)-yearNum(b))[0];
  const tile=(big,lab,cls='')=>`<div class="rt ${cls}"><b data-n="${typeof big==='number'?big:''}">${typeof big==='number'?0:esc(big)}</b><span>${lab}</span></div>`;
  const poster=o=>o.p?`<img src="${IMG}w185${esc(o.p)}" alt="">`:`<span class="ph">${esc(o.t.charAt(0))}</span>`;
  $('#recapBody').innerHTML=`
  <div class="nhead"><h2>Notre année <em>${y}</em></h2><button type="button" class="nx" id="rClose" aria-label="Fermer">×</button></div>
  ${ys.length>1?`<div class="nch ryears">${ys.map(x=>`<button type="button" data-ry="${x}" class="${x===y?'on':''}">${x}</button>`).join('')}</div>`:''}
  ${!L.length?`<div class="rempty"><div class="mheart">🎬</div><p>Aucun titre vu à deux en ${y} pour l'instant.<br>Un titre compte ici quand il est coché « vu » et que S et W sont cochés tous les deux.</p></div>${soloSec}`:`
  <div class="rhero"><b data-n="${L.length}">0</b><span>${L.length>1?'titres vus ensemble':'titre vu ensemble'}</span></div>
  <div class="rgrid">${tile(films.length,films.length>1?'films':'film')}${tile(series.length,series.length>1?'séries':'série')}${tile(animes.length,animes.length>1?'animés':'animé')}${tile(h,'heures de films','gold')}</div>
  <div class="rsec"><span>Mois par mois</span><div class="rbars">${byM.map((v,i)=>`<div class="${i===bestM&&v?'best':''}" style="--i:${i}"><i style="--h:${Math.round(v/mx*100)}%"></i><small>${['jan','fév','mar','avr','mai','juin','juil','août','sep','oct','nov','déc'][i]}</small><em>${v||''}</em></div>`).join('')}</div>
    ${byM[bestM]?`<p class="rnote">Le mois le plus chargé : <b>${['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'][bestM]}</b> (${plural(byM[bestM],'titre','titres')}).</p>`:''}</div>
  ${gen.length?`<div class="rsec"><span>Vos genres préférés</span><div class="rpod">${gen.map(([g,n],i)=>`<div class="p${i+1}"><em>${GLAB[g][1]}</em><b>${GLAB[g][0]}</b><small>${plural(n,'titre','titres')}</small></div>`).join('')}</div></div>`:''}
  <div class="rsec rfacts">
    ${og.length?`<div><span>D'où ça vient</span><p>${og.map(([k,n])=>`${k} <b>${n}</b>`).join(' · ')}</p></div>`:''}
    ${dir.length?`<div><span>Réalisateur le plus vu</span><p><b>${esc(dir[0][0])}</b> · ${dir[0][1]} films</p></div>`:''}
    ${oldest?`<div><span>Le plus ancien</span><p><b>${esc(oldest.t)}</b> (${yearNum(oldest)})</p></div>`:''}
  </div>
  <div class="rsec"><span>Premier et dernier de l'année</span><div class="rfl"><div>${poster(L[0])}<small>${new Date(L[0].vt).toLocaleDateString('fr-FR',{day:'numeric',month:'long'})}</small><b>${esc(L[0].t)}</b></div>${L.length>1?`<div>${poster(L[L.length-1])}<small>${new Date(L[L.length-1].vt).toLocaleDateString('fr-FR',{day:'numeric',month:'long'})}</small><b>${esc(L[L.length-1].t)}</b></div>`:''}</div></div>
  <div class="rsec"><span>Tout ce que vous avez vu ensemble</span><div class="rwall">${L.slice().reverse().map(o=>`<span title="${esc(o.t)}">${poster(o)}</span>`).join('')}</div></div>
  ${soloSec}
  <p class="rfoot">Seuls les titres vus à deux (S et W cochés) comptent. Basé sur le jour où chaque titre a été coché « vu ». Les durées viennent de TMDB.</p>`}`;
  if(!d.open) d.showModal(); d.querySelector('.sheet').scrollTop=0;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  d.querySelectorAll('[data-n]').forEach(el=>{ const n=+el.dataset.n; if(el.dataset.n===''||reduce){ if(el.dataset.n!=='') el.textContent=n; return; } const t0=performance.now(), D=900;
    const f=t=>{ const k=Math.min(1,(t-t0)/D); el.textContent=Math.round(n*(1-Math.pow(1-k,3))); if(k<1) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  enrichMeta();
}
document.addEventListener('click',e=>{ const r=e.target.closest('[data-recap]'); if(r){ e.preventDefault(); openRecap(r.dataset.recap); } });
$('#recapDlg').addEventListener('click',e=>{ const d=$('#recapDlg'); if(e.target===d||e.target.closest('#rClose')){ d.close(); return; } const y=e.target.closest('[data-ry]'); if(y) openRecap(y.dataset.ry); });
UI.pret(g=>{ let n=0; const go=()=>{ if(g.a==='match'){ if(items.size&&mode==='db'){ openNight(); openMatch(); } else if(n++<80) setTimeout(go,100); return; }
  if(g.su){ const p=SUITES.L.find(x=>suKey(x)===g.su); if(p&&items.size&&suites().includes(p)) openSuite(g.su); else if(mode!=='db'&&n++<80) setTimeout(go,100); // déjà ajoutée ou refusée : sa fiche, sinon celle du titre d'origine
    else if(p){ const h=[...items].filter(([,o])=>suDe(o,p)).map(x=>x[0])[0]||p.b; if(items.has(h)) openFiche(h); else if(DV.has(String(h).slice(3))) dvOuvrir(h); } return; }
  if(g.cine){ if(openCine(g.cine)) return; if((mode!=='db'||!seLu)&&n++<80) setTimeout(go,100); else if(items.has(g.cine)) openFiche(g.cine); return; } // de retour au ciné : ses séances ; plus à l'affiche : sa fiche
  if(g.id){ if(items.has(g.id)) openFiche(g.id); else if(mode!=='db'&&n++<80) setTimeout(go,100); return; }
  if(g.a==='nuit'){ if(items.size) openNight(); else if(n++<80) setTimeout(go,100); return; }
  if(g.n){ if(mode!=='db'&&n++<80){ setTimeout(go,100); return; } if(blocked()) return; openEdit(null); const i=$('#fT'); i.value=g.n; i.dispatchEvent(new Event('input',{bubbles:true})); } }; go(); });
function openNight(){ nView='pick'; nightDraw(); const d=$('#nightDlg'); if(!d.open) d.showModal(); d.querySelector('.sheet').scrollTop=0; enrichMeta(); }
$('#nightBtn').onclick=openNight;
$('#nightDlg').addEventListener('click',e=>{
  const d=$('#nightDlg'); if(e.target===d){ d.close(); return; }
  const c=e.target.closest('.nch button'); if(c){ const k=c.parentElement.dataset.k, v=c.dataset.v;
    if(k==='ge'){ const g=+v; NF.ge.has(g)?NF.ge.delete(g):NF.ge.add(g); } else NF[k]=v;
    const sh=d.querySelector('.sheet'), y=sh.scrollTop; nightDraw(); sh.scrollTop=y; return; }
  const b=e.target.closest('button'); if(!b) return;
  if(b.id==='nClose') d.close();
  else if(b.id==='nLucky') nightRoll(true);
  else if(b.id==='nGo') nightRoll(false);
  else if(b.id==='nAgain'){ if(nFree==='match') matchRoll(); else nightRoll(nFree); }
  else if(b.id==='nBack'){ if(nFree==='match') openMatch(); else { nView='pick'; nightDraw(); } }
  else if(b.id==='nMatch') openMatch();
  else if(b.id==='mFilters'){ nView='pick'; nightDraw(); }
  else if(b.id==='mNew'){ const d=mDeck(); if(d.length&&!mArm){ mArm=true; matchDraw(); setTimeout(()=>{ if(mArm){ mArm=false; matchDraw(); } },4000); } else newMatch(); }
  else if(b.id==='mYes'||b.id==='mNo'){ const c=$('#mDeck .mcard.top'); if(c) fly(c,b.id==='mYes',c.dataset.id); }
  else if(b.id==='mUndo'||b.id==='mUndo2') undoVote();
  else if(b.id==='mTrl'){ const c=$('#mDeck .mcard.top'); if(c) openTrailer(c.dataset.id); }
  else if(b.id==='mZero') matchZero(b);
  else if(b.id==='mRoll') matchRoll();
  else if(b.id==='mShowRoll') showRoll(false);
  else if(b.dataset.mid) matchRoll(b.dataset.mid);
  else if(b.id==='nTr') openTrailer(nPick);
  else if(b.id==='nReset'){ NF.type=NF.orig=NF.era=NF.time=NF.who='all'; NF.ge.clear(); nightDraw(); }
  else if(b.id==='nOk'){ const id=nPick, o=items.get(id); d.close(); if(!o) return;
    st.status='todo'; st.who='all'; st.q=''; $('#q').value=''; if(UP(o.c)) st.upf='all'; goTab(UP(o.c)?'up':o.c,true); scrollTo({top:0});
    requestAnimationFrame(()=>{ const r=ligne(id); if(r){ r.classList.add('moved'); r.scrollIntoView({block:'center',behavior:'smooth'}); } });
    toast('Bonne séance 🍿'); }
});
/* ---------- bande-annonce (TMDB → YouTube) ---------- */
// classe les vidéos : la bande-annonce principale ou finale d'abord, jamais les spots TV, extraits, rééditions ou « trailer 2 »
function trScore(x,rel){
  const n=String(x.name||''); let sc=(x.type==='Trailer'?10:2)+(x.official?2:0)+((x.size||0)>=1080?1:0);
  if(/final/i.test(n)) sc+=4;
  if(/\b(official|main|officiel(le)?)\s*(trailer|bande[- ]annonce)\b/i.test(n)||/^(trailer|bande[- ]annonce)$/i.test(n.trim())) sc+=2;
  if(/(trailer|bande[- ]annonce|teaser)\s*(n°|#|no\.?)?\s*[2-9]\b|#\s*[2-9]\b|\b(second|third|new|nouvelle)\b/i.test(n)) sc-=4;
  if(/tv spot|\bspot\b|clip|extrait|featurette|recap|behind|making|reaction|review|interview|sneak|look|imax|\b4k\b|re-?release|anniversary|anniversaire|remaster|extended|dolby|vf\b|version fran/i.test(n)) sc-=7;
  const pub=Date.parse(x.published_at||''); if(rel&&pub&&pub>rel+120*864e5) sc-=6; // vidéo bien après la sortie = réédition
  return sc;
}
async function findTrailer(o){
  if(!o||!o.tm) return [];
  const base=(o.tm[0]==='t'?'/tv/':'/movie/')+o.tm.slice(1)+'/videos', rel=Date.parse(o.d||'')||0;
  const ok=x=>x.site==='YouTube'&&x.key&&/^[\w-]{6,20}$/.test(x.key)&&(x.type==='Trailer'||x.type==='Teaser');
  const sort=a=>a.filter(ok).map(x=>({x,s:trScore(x,rel)})).filter(v=>v.s>0).sort((a,b)=>b.s-a.s||String(a.x.published_at||'').localeCompare(String(b.x.published_at||''))).map(v=>v.x);
  const out=[], seen=new Set(), add=(arr,lang)=>arr.forEach(x=>{ if(!seen.has(x.key)){ seen.add(x.key); out.push({key:x.key,lang,name:x.name||''}); } });
  const get=async l=>{ try{ const r=await tmdb(base,{language:l}); return (r&&r.results)||[]; }catch(e){ return []; } };
  const fr=await get('fr');
  if(o.lg==='fr') add(sort(fr),'VO');
  else add(sort(fr.filter(x=>/vost|sous[- ]?titr/i.test(x.name||''))),'VOSTFR'); // VO sous-titrée français si TMDB en a une
  for(const l of [...new Set([o.lg&&o.lg!=='fr'?o.lg:null,'en'].filter(Boolean))]) add(sort(await get(l)),'VO');
  return out.slice(0,6);
}
let trTok=0, trList=[], trI=0, trO=null;
function trShow(){
  const v=trList[trI], yt=$('#tYt');
  $('#tFrame').innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${v.key}?autoplay=1&rel=0&playsinline=1&cc_load_policy=1&cc_lang_pref=fr&hl=fr" title="Bande-annonce" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  $('#tCap').textContent=trO.t+' · '+v.lang; yt.href='https://www.youtube.com/watch?v='+v.key; yt.textContent='Ouvrir sur YouTube ↗';
  const nx=$('#tNext'); nx.hidden=trList.length<2; nx.textContent=`Autre version (${trI+1}/${trList.length}) ›`;
}
async function openTrailer(id){
  const o=typeof id==='object'?id:items.get(id); if(!o) return; const tok=++trTok, d=$('#trailerDlg'); trO=o; trList=[]; trI=0; $('#tNext').hidden=true;
  $('#tFrame').innerHTML='<div class="tmsg"><div><div class="spin"></div>Recherche de la bande-annonce…</div></div>';
  $('#tCap').textContent=o.t; const yt=$('#tYt'); yt.hidden=false; yt.href='https://www.youtube.com/results?search_query='+encodeURIComponent(o.t+' '+(String(o.y||'').slice(0,4))+' official trailer'); yt.textContent='Chercher sur YouTube ↗';
  if(!d.open) d.showModal();
  let L=[]; try{ L=await findTrailer(o); }catch(e){}
  if(tok!==trTok||!d.open) return;
  if(!L.length){ $('#tFrame').innerHTML='<div class="tmsg"><div>Pas de bande-annonce en VO sur TMDB pour ce titre.<br>Essaie la recherche YouTube ci-dessous.</div></div>'; return; }
  trList=L; trShow();
}
$('#tNext').onclick=()=>{ if(trList.length<2) return; trI=(trI+1)%trList.length; trShow(); };
$('#trailerDlg').addEventListener('close',()=>{ trTok++; $('#tFrame').innerHTML=''; });
$('#tClose').onclick=()=>$('#trailerDlg').close();
$('#mTr').onclick=()=>{ $('#menuDlg').close(); openTrailer(menuId); };
$('#logoutBtn').onclick=async()=>{ await sb.auth.signOut(); };
init();
})();
