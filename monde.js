(function(){
const ISO={"japon":"JP","coree du sud":"KR","coree":"KR","royaume-uni":"GB","royaume uni":"GB","angleterre":"GB","ecosse":"GB","irlande":"IE","france":"FR","espagne":"ES","portugal":"PT","italie":"IT","grece":"GR","allemagne":"DE","autriche":"AT","suisse":"CH","belgique":"BE","pays-bas":"NL","pays bas":"NL","hollande":"NL","luxembourg":"LU","danemark":"DK","norvege":"NO","suede":"SE","finlande":"FI","islande":"IS","pologne":"PL","republique tcheque":"CZ","tchequie":"CZ","hongrie":"HU","croatie":"HR","slovenie":"SI","roumanie":"RO","bulgarie":"BG","turquie":"TR","malte":"MT","chypre":"CY","estonie":"EE","lettonie":"LV","lituanie":"LT","montenegro":"ME","albanie":"AL","serbie":"RS","chine":"CN","taiwan":"TW","hong kong":"HK","macao":"MO","mongolie":"MN","thailande":"TH","vietnam":"VN","viet nam":"VN","cambodge":"KH","laos":"LA","malaisie":"MY","singapour":"SG","indonesie":"ID","bali":"ID","philippines":"PH","inde":"IN","sri lanka":"LK","nepal":"NP","maldives":"MV","emirats arabes unis":"AE","dubai":"AE","qatar":"QA","jordanie":"JO","israel":"IL","egypte":"EG","maroc":"MA","tunisie":"TN","algerie":"DZ","senegal":"SN","afrique du sud":"ZA","kenya":"KE","tanzanie":"TZ","madagascar":"MG","maurice":"MU","ile maurice":"MU","seychelles":"SC","etats-unis":"US","etats unis":"US","usa":"US","canada":"CA","mexique":"MX","cuba":"CU","bresil":"BR","argentine":"AR","chili":"CL","perou":"PE","colombie":"CO","bolivie":"BO","costa rica":"CR","australie":"AU","nouvelle-zelande":"NZ","nouvelle zelande":"NZ","polynesie":"PF","tahiti":"PF","fidji":"FJ"};
const norm=s=>s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/\s+/g," ").trim();
const CITY={"mont fuji":"JP","tokyo":"JP","kyoto":"JP","osaka":"JP","nara":"JP","hiroshima":"JP","sapporo":"JP","fukuoka":"JP","yokohama":"JP","nagoya":"JP","kobe":"JP","okinawa":"JP","naha":"JP","hakone":"JP","nikko":"JP","kanazawa":"JP","takayama":"JP","miyajima":"JP","kamakura":"JP","fuji":"JP","hokkaido":"JP","shibuya":"JP","shinjuku":"JP","akihabara":"JP","seoul":"KR","busan":"KR","jeju":"KR","incheon":"KR","daegu":"KR","gyeongju":"KR","suwon":"KR","jeonju":"KR","sokcho":"KR","gangneung":"KR","hong kong":"CN","pekin":"CN","beijing":"CN","shanghai":"CN","hongkong":"CN","canton":"CN","guangzhou":"CN","xian":"CN","chengdu":"CN","guilin":"CN","shenzhen":"CN","hangzhou":"CN","suzhou":"CN","macao":"CN","macau":"CN","taipei":"TW","taiwan":"TW","kaohsiung":"TW","koh phi phi":"TH","chiang mai":"TH","koh samui":"TH","bangkok":"TH","phuket":"TH","krabi":"TH","pattaya":"TH","ayutthaya":"TH","baie d'halong":"VN","ho chi minh":"VN","da nang":"VN","ha long":"VN","hoi an":"VN","hanoi":"VN","saigon":"VN","hue":"VN","bali":"ID","jakarta":"ID","ubud":"ID","lombok":"ID","yogyakarta":"ID","komodo":"ID","singapour":"SG","singapore":"SG","kuala lumpur":"MY","penang":"MY","langkawi":"MY","manille":"PH","manila":"PH","palawan":"PH","cebu":"PH","boracay":"PH","phnom penh":"KH","siem reap":"KH","angkor":"KH","new delhi":"IN","delhi":"IN","mumbai":"IN","bombay":"IN","jaipur":"IN","agra":"IN","goa":"IN","varanasi":"IN","kerala":"IN","abu dhabi":"AE","dubai":"AE","doha":"QA","istanbul":"TR","cappadoce":"TR","antalya":"TR","izmir":"TR","londres":"GB","london":"GB","edimbourg":"GB","edinburgh":"GB","manchester":"GB","liverpool":"GB","oxford":"GB","cambridge":"GB","bath":"GB","brighton":"GB","glasgow":"GB","york":"GB","dublin":"IE","galway":"IE","cork":"IE","mont saint-michel":"FR","paris":"FR","lyon":"FR","marseille":"FR","nice":"FR","bordeaux":"FR","toulouse":"FR","lille":"FR","strasbourg":"FR","nantes":"FR","montpellier":"FR","annecy":"FR","biarritz":"FR","chamonix":"FR","ajaccio":"FR","corse":"FR","saint-sebastien":"ES","san sebastian":"ES","barcelone":"ES","barcelona":"ES","madrid":"ES","seville":"ES","valence":"ES","valencia":"ES","grenade":"ES","granada":"ES","malaga":"ES","ibiza":"ES","majorque":"ES","mallorca":"ES","tenerife":"ES","canaries":"ES","bilbao":"ES","cordoue":"ES","lisbonne":"PT","lisbon":"PT","porto":"PT","madere":"PT","madeira":"PT","algarve":"PT","acores":"PT","faro":"PT","sintra":"PT","cinque terre":"IT","lac de come":"IT","rome":"IT","roma":"IT","milan":"IT","venise":"IT","venezia":"IT","florence":"IT","firenze":"IT","naples":"IT","napoli":"IT","pise":"IT","sienne":"IT","turin":"IT","bologne":"IT","verone":"IT","sicile":"IT","palerme":"IT","sardaigne":"IT","capri":"IT","amalfi":"IT","come":"IT","positano":"IT","dolomites":"IT","athenes":"GR","athens":"GR","santorin":"GR","santorini":"GR","mykonos":"GR","crete":"GR","rhodes":"GR","corfou":"GR","berlin":"DE","munich":"DE","hambourg":"DE","cologne":"DE","francfort":"DE","dresde":"DE","vienne":"AT","vienna":"AT","salzbourg":"AT","innsbruck":"AT","hallstatt":"AT","geneve":"CH","zurich":"CH","berne":"CH","lucerne":"CH","lausanne":"CH","zermatt":"CH","interlaken":"CH","bruxelles":"BE","brussels":"BE","bruges":"BE","gand":"BE","anvers":"BE","la haye":"NL","amsterdam":"NL","rotterdam":"NL","utrecht":"NL","copenhague":"DK","copenhagen":"DK","stockholm":"SE","goteborg":"SE","oslo":"NO","bergen":"NO","lofoten":"NO","tromso":"NO","helsinki":"FI","laponie":"FI","rovaniemi":"FI","reykjavik":"IS","prague":"CZ","budapest":"HU","varsovie":"PL","cracovie":"PL","dubrovnik":"HR","split":"HR","zagreb":"HR","la valette":"MT","monaco":"MC","la nouvelle-orleans":"US","nouvelle-orleans":"US","san francisco":"US","grand canyon":"US","los angeles":"US","new orleans":"US","las vegas":"US","san diego":"US","new york":"US","nyc":"US","manhattan":"US","miami":"US","chicago":"US","washington":"US","boston":"US","seattle":"US","hawai":"US","hawaii":"US","orlando":"US","yellowstone":"US","montreal":"CA","quebec":"CA","toronto":"CA","vancouver":"CA","ottawa":"CA","niagara":"CA","banff":"CA","playa del carmen":"MX","mexico":"MX","cancun":"MX","tulum":"MX","oaxaca":"MX","la havane":"CU","havana":"CU","rio de janeiro":"BR","sao paulo":"BR","rio":"BR","salvador":"BR","buenos aires":"AR","patagonie":"AR","ushuaia":"AR","machu picchu":"PE","lima":"PE","cusco":"PE","cuzco":"PE","ile de paques":"CL","santiago":"CL","marrakech":"MA","fes":"MA","casablanca":"MA","rabat":"MA","essaouira":"MA","chefchaouen":"MA","tanger":"MA","agadir":"MA","tunis":"TN","djerba":"TN","le caire":"EG","caire":"EG","cairo":"EG","louxor":"EG","assouan":"EG","cape town":"ZA","le cap":"ZA","johannesburg":"ZA","zanzibar":"TZ","kilimandjaro":"TZ","nairobi":"KE","ile maurice":"MU","maurice":"MU","la reunion":"RE","reunion":"RE","bora bora":"PF","tahiti":"PF","polynesie":"PF","maldives":"MV","seychelles":"SC","sydney":"AU","melbourne":"AU","brisbane":"AU","perth":"AU","cairns":"AU","auckland":"NZ","wellington":"NZ","queenstown":"NZ","saint-petersbourg":"RU","moscou":"RU","tel aviv":"IL","jerusalem":"IL","petra":"JO","amman":"JO","colombo":"LK","katmandou":"NP","fidji":"FJ"};
const FLAG_ALIAS={"usa":"US","us":"US","etats unis":"US","amerique":"US","uk":"GB","angleterre":"GB","ecosse":"GB","pays de galles":"GB","grande-bretagne":"GB","grande bretagne":"GB","hollande":"NL","coree":"KR","coree du sud":"KR","tchequie":"CZ","emirats":"AE","dubai":"AE","russie":"RU","vatican":"VA","bali":"ID","kirghizistan":"KG","birmanie":"MM","myanmar":"MM","ile maurice":"MU","republique dominicaine":"DO","saint-domingue":"DO","tahiti":"PF","laponie":"FI"};
/* tous les pays du monde, noms en français et en anglais, fournis par le navigateur */
const ALL_REGIONS=(()=>{const out=[];let fr,en;try{fr=new Intl.DisplayNames(["fr"],{type:"region"});en=new Intl.DisplayNames(["en"],{type:"region"});}catch(e){return out;}
  const A="ABCDEFGHIJKLMNOPQRSTUVWXYZ";for(const a of A)for(const b of A){const c=a+b;let n;try{n=fr.of(c);}catch(e){continue;}
    if(!n||n===c||/^[A-Z]{2}$/.test(n)||["EU","EZ","UN","ZZ","QO","XA","XB","AA","QM"].includes(c))continue;out.push({c,fr:n,en:en.of(c)});}
  return out.sort((x,y)=>x.fr.localeCompare(y.fr,"fr"));})();
const REGION_KEY=(()=>{const m={};ALL_REGIONS.forEach(r=>{m[norm(r.fr)]=r.c;m[norm(r.en)]=r.c;});return m;})();
window.__flags={regions:ALL_REGIONS,of:c=>flagOf(c)};
function guessCode(name){
  let k=norm(name).replace(/['’]/g," ").replace(/[()\[\],.;:!?]/g," ").replace(/\s+/g," ").trim();
  if(!k)return "";
  const look=x=>ISO[x]||FLAG_ALIAS[x]||REGION_KEY[x]||CITY[x]||"";
  let c=look(k); if(c) return c;
  const nd=k.replace(/^(le|la|les|l|the)\s+/,""); c=look(nd); if(c) return c;
  // un pays ou une ville cité dans le nom (« Japon, Tokyo », « Road trip en Italie »)
  const w=k.split(" ");
  for(let n=Math.min(4,w.length);n>=1;n--)for(let i=0;i+n<=w.length;i++){const sub=w.slice(i,i+n).join(" ");if(sub.length<3)continue;c=look(sub);if(c)return c;}
  // début de mot (« Thaila » -> Thaïlande), seulement si une seule possibilité
  if(k.length>=4){const keys=[...Object.keys(REGION_KEY),...Object.keys(ISO),...Object.keys(CITY)];const hits=new Set(keys.filter(x=>x.startsWith(k)).map(look));if(hits.size===1)return [...hits][0];}
  return "";
}

const flagOf=c=>c.replace(/./g,ch=>String.fromCodePoint(127397+ch.charCodeAt(0)));
window.CFG={
  listId:"monde",
  localKey:"monde-a-deux-v1",
  groups:[] /* contenu chargé depuis la base après connexion */,
  tagDefs:{
    visite:{label:"Visite"},vue:{label:"Vue"},parc:{label:"Parc"},bienetre:{label:"Bien-être"},
    food:{label:"Manger"},nature:{label:"Nature"},transport:{label:"Trajet"},shop:{label:"Shopping"},exp:{label:"Expérience"},
  },
  filters:[
    {id:"all",label:"Tout",test:()=>true},
  ],
  extras:{world:true,countdown:true,checklist:true},
  groupFilter:true,allGroups:"Tous les pays",status:true,flags:true,places:true,villes:true,jours:true,groupBar:true,prices:true,pricePh:"Ex. ≈ 15 € / pers.",
  zoneLabels:{prio:"En priorité",prioSub:"Ce qu'on veut vraiment faire",maybe:"Un jour, peut-être",maybeSub:"Si l'occasion se présente"},
  groupWordCap:"Pays",groupWordArt:"le pays",groupWordDe:"du pays",
  itemWordArt:"une envie",
  removeGroupLabel:"Retirer le pays",
  addTitle:"Ajouter une envie",addGroupTitle:"Nouveau pays",newGroupLabel:"Nouveau pays…",
  namePh:"Ex. Voir le mont Fuji",newGroupPh:"Ex. Chine",notePh:"Quand y aller, comment, combien…",placePh:"Ex. Tokyo",
  emptyGroup:"Rien pour l'instant : ajoutez vos premières envies.",
  guessFlag:name=>{const c=guessCode(name);return c?flagOf(c):""},
};
})();
/* Terre réaliste : projection orthographique des continents, rotation lente */
var EARTH_LAND=[
[[-168,66],[-162,70],[-140,70],[-125,72],[-95,72],[-80,68],[-62,60],[-55,52],[-66,45],[-70,42],[-76,35],[-81,31],[-80,25],[-83,29],[-90,30],[-97,27],[-97,21],[-90,21],[-87,15],[-83,10],[-79,8],[-85,12],[-92,15],[-105,20],[-110,24],[-115,30],[-117,33],[-124,40],[-124,48],[-130,55],[-140,60],[-152,58],[-165,60]],
[[-50,60],[-42,60],[-22,70],[-20,80],[-40,83],[-60,80],[-70,77],[-55,70]],
[[-79,8],[-72,12],[-62,10],[-50,0],[-35,-5],[-38,-13],[-40,-22],[-48,-26],[-53,-34],[-58,-38],[-65,-42],[-68,-50],[-70,-55],[-74,-52],[-73,-40],[-71,-30],[-70,-18],[-76,-12],[-81,-5],[-80,0],[-77,7]],
[[-17,15],[-17,21],[-13,28],[-6,35],[10,37],[20,32],[32,31],[35,28],[43,12],[51,12],[42,-2],[40,-15],[35,-24],[32,-29],[20,-35],[18,-30],[12,-17],[13,-5],[9,4],[-8,5],[-13,8]],
[[-10,36],[-9,43],[-2,44],[-5,48],[2,51],[8,54],[10,58],[5,62],[15,69],[28,71],[40,68],[60,70],[60,55],[50,45],[40,42],[28,41],[26,38],[22,37],[19,42],[13,45],[15,40],[10,44],[3,43],[-1,37]],
[[28,41],[36,36],[35,32],[43,13],[52,16],[58,22],[56,27],[62,25],[68,23],[73,18],[77,8],[80,15],[88,22],[92,20],[98,16],[100,13],[103,1],[106,10],[109,13],[108,21],[117,23],[122,30],[121,40],[128,35],[130,42],[140,48],[142,54],[156,58],[163,62],[180,66],[180,70],[140,72],[110,77],[80,73],[60,70],[60,55],[50,45],[40,42]],
[[130,31],[135,34],[140,36],[142,40],[141,45],[145,44],[140,41],[137,37],[132,35]],
[[-5,50],[1,51],[0,53],[-3,56],[-6,58],[-5,55],[-3,54],[-5,52]],
[[114,-22],[122,-18],[130,-12],[137,-12],[142,-11],[146,-19],[153,-25],[150,-37],[141,-38],[135,-35],[129,-32],[115,-34]],
[[95,5],[105,-6],[120,-8],[140,-8],[150,-6],[140,-3],[118,1],[110,2],[100,2]],
[[44,-25],[47,-25],[50,-15],[49,-12],[44,-17]],
[[166,-46],[172,-41],[178,-38],[174,-36],[170,-44]],
(function(){var a=[];for(var l=-180;l<=180;l+=10)a.push([l,-70+4*Math.sin(l/23)]);a.push([180,-90],[-180,-90]);return a;})()
];
var EARTH_CLOUDS=[
[[-40,48],[-20,52],[0,47],[-15,42],[-35,43]],[[60,-35],[90,-30],[110,-38],[80,-42]],[[-150,20],[-125,26],[-110,18],[-135,13]],
[[120,8],[145,14],[160,6],[135,2]],[[-60,-50],[-30,-45],[-10,-52],[-40,-58]],[[20,58],[45,62],[60,55],[35,52]],[[-100,48],[-80,54],[-70,47],[-90,42]]
];
function earthPaths(lon0,lat0,R,polys){
  var r=Math.PI/180,sp=Math.sin(lat0*r),cp=Math.cos(lat0*r),out=[];
  polys.forEach(function(poly){
    var d='',vis=0,pts=[];
    // densifie les arêtes pour suivre la courbure
    for(var i=0;i<poly.length;i++){var a=poly[i],b=poly[(i+1)%poly.length],n=Math.max(1,Math.ceil(Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]))/4));
      for(var k=0;k<n;k++)pts.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);}
    pts.forEach(function(p,i){
      var l=(p[0]-lon0)*r,f=p[1]*r,cf=Math.cos(f),x=cf*Math.sin(l),y=cp*Math.sin(f)-sp*cf*Math.cos(l),c=sp*Math.sin(f)+cp*cf*Math.cos(l);
      if(c>0)vis++;else{var m=Math.hypot(x,y)||1;x/=m;y/=m;}
      d+=(i?'L':'M')+(x*R).toFixed(1)+' '+(-y*R).toFixed(1);});
    out.push(vis?d+'Z':'');});
  return out;
}
function earthSVG(id,R,withGlow){
  return '<defs>'+
   '<radialGradient id="'+id+'o" cx="38%" cy="34%" r="70%"><stop offset="0" stop-color="#2f8fb8"/><stop offset=".55" stop-color="#155a86"/><stop offset="1" stop-color="#082a4a"/></radialGradient>'+
   '<linearGradient id="'+id+'l" gradientUnits="userSpaceOnUse" x1="0" y1="'+(-R)+'" x2="0" y2="'+R+'"><stop offset="0" stop-color="#e9efe6"/><stop offset=".18" stop-color="#8fae7a"/><stop offset=".5" stop-color="#5f8a52"/><stop offset=".62" stop-color="#b9a070"/><stop offset=".85" stop-color="#6f8f5a"/><stop offset="1" stop-color="#eef3f6"/></linearGradient>'+
   '<radialGradient id="'+id+'s" cx="30%" cy="28%" r="85%"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".72" stop-color="#020a18" stop-opacity=".35"/><stop offset="1" stop-color="#020a18" stop-opacity=".9"/></radialGradient>'+
   '<radialGradient id="'+id+'a" r="50%"><stop offset=".86" stop-color="#7fe8ff" stop-opacity="0"/><stop offset=".9" stop-color="#7fe8ff" stop-opacity=".5"/><stop offset=".95" stop-color="#6ff0d2" stop-opacity=".18"/><stop offset="1" stop-color="#6ff0d2" stop-opacity="0"/></radialGradient>'+
   '<filter id="'+id+'b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="'+(R/40)+'"/></filter><clipPath id="'+id+'c"><circle r="'+R+'"/></clipPath></defs>'+
   (withGlow?'<circle r="'+(R*1.16)+'" fill="url(#'+id+'a)"/>':'')+
   '<circle r="'+R+'" fill="url(#'+id+'o)"/>'+
   '<g clip-path="url(#'+id+'c)"><g class="land" fill="url(#'+id+'l)" transform="scale(1)"></g><g class="clouds" fill="#fff" fill-opacity=".38" filter="url(#'+id+'b)"></g></g>'+
   '<circle r="'+R+'" fill="url(#'+id+'s)"/>'+
   '<circle r="'+(R-0.6)+'" fill="none" stroke="#9feaff" stroke-opacity=".45" stroke-width="'+(R/60)+'"/>';
}
/* Horizon du monde : silhouettes de lieux (Fuji, pagode, N Seoul Tower, Big Ben, Taj Mahal, pyramides, opéra), vue de la mer au crépuscule */
function worldSkyline(){
  var B='#163650',F='#08182a',W='#ffd9a0',o='';
  function p(d,f,x){o+='<path d="'+d+'" fill="'+f+'"'+(x||'')+'/>';}
  // plan lointain : collines, Fuji, pyramides
  p('M0 320 L0 268 Q120 240 240 262 Q300 270 340 300 L380 300 L560 170 Q590 150 620 151 Q650 150 680 170 L900 310 Q1000 280 1100 296 Q1250 270 1380 290 L1460 300 L1560 205 L1660 300 L1700 300 L1760 245 L1820 300 Q1900 282 2000 270 L2000 320 Z',B);
  p('M560 170 Q590 150 620 151 Q650 150 680 170 L662 182 L646 174 L630 188 L612 174 L594 185 L578 178 Z','#dfeef8',' opacity=".3"');
  // pagode (x≈200)
  var px=200,y=320,w=70,s='';
  s+='M'+(px-32)+' 320 L'+(px-32)+' 300 L'+(px+32)+' 300 L'+(px+32)+' 320 Z';
  for(var t=0;t<5;t++){var hw=w-t*11,yy=300-t*30;
    s+='M'+(px-hw)+' '+yy+' Q'+(px-hw*.6)+' '+(yy-6)+' '+(px-hw*.45)+' '+(yy-13)+' L'+(px+hw*.45)+' '+(yy-13)+' Q'+(px+hw*.6)+' '+(yy-6)+' '+(px+hw)+' '+yy+' Z';
    s+='M'+(px-hw*.38)+' '+(yy-13)+' L'+(px-hw*.38)+' '+(yy-30)+' L'+(px+hw*.38)+' '+(yy-30)+' L'+(px+hw*.38)+' '+(yy-13)+' Z';}
  s+='M'+(px-1.5)+' 150 L'+(px-1.5)+' 110 L'+(px+1.5)+' 110 L'+(px+1.5)+' 150 Z';
  p(s,F);
  // collines et arbres devant
  p('M0 320 L0 300 Q60 292 100 300 Q140 306 160 302 L260 302 Q320 296 380 306 Q420 312 460 320 Z',F);
  // N Seoul Tower sur sa colline (x≈840)
  p('M700 320 Q780 268 840 262 Q900 268 980 320 Z M834 262 L836 150 L844 150 L846 262 Z M818 150 Q840 128 862 150 L858 160 L822 160 Z M827 128 Q840 114 853 128 Z M839 116 L839 70 L841 70 L841 116 Z',F);
  o+='<circle class="blink" cx="840" cy="70" r="2.6" fill="#ff8a7a"/>';
  // Big Ben + Parlement (x≈1050)
  p('M1032 320 L1032 150 L1068 150 L1068 320 Z M1028 150 L1072 150 L1072 140 L1028 140 Z M1034 140 L1050 92 L1066 140 Z M1048 92 L1050 70 L1052 92 Z M1068 320 L1068 262 L1200 262 L1200 320 Z M1080 262 L1080 244 L1088 236 L1096 244 L1096 262 Z M1120 262 L1120 248 L1128 240 L1136 248 L1136 262 Z M1162 262 L1162 240 L1170 230 L1178 240 L1178 262 Z M960 320 L960 272 L1032 272 L1032 320 Z',F);
  o+='<circle cx="1050" cy="164" r="9" fill="'+W+'" opacity=".85"/><path d="M1050 164 L1050 158 M1050 164 L1055 166" stroke="'+F+'" stroke-width="1.6"/>';
  for(var i=0;i<7;i++)o+='<rect class="win" x="'+(1076+i*17)+'" y="'+(276+(i%2)*14)+'" width="6" height="9" fill="'+W+'"/>';
  // Taj Mahal (x≈1330)
  p('M1250 320 L1250 262 L1410 262 L1410 320 Z M1285 262 Q1282 222 1305 210 Q1330 196 1330 182 Q1330 196 1355 210 Q1378 222 1375 262 Z M1328 182 L1330 160 L1332 182 Z M1262 262 Q1262 248 1270 244 Q1278 248 1278 262 Z M1382 262 Q1382 248 1390 244 Q1398 248 1398 262 Z M1232 320 L1232 220 L1240 220 L1240 320 Z M1420 320 L1420 220 L1428 220 L1428 320 Z M1230 220 L1236 210 L1242 220 Z M1418 220 L1424 210 L1430 220 Z',F);
  o+='<path d="M1318 320 L1318 286 Q1330 272 1342 286 L1342 320 Z" fill="'+W+'" opacity=".55"/>';
  // palmiers
  function palm(x,h){var t=320-h;p('M'+(x-2)+' 320 Q'+(x+4)+' '+(t+h/2)+' '+(x+1)+' '+t+' L'+(x+4)+' '+t+' Q'+(x+8)+' '+(t+h/2)+' '+(x+3)+' 320 Z',F);
    [[-34,10],[-24,-8],[30,8],[22,-10],[0,-14]].forEach(function(q){o+='<path d="M'+(x+2)+' '+t+' Q'+(x+2+q[0]*.5)+' '+(t+q[1]-10)+' '+(x+2+q[0])+' '+(t+q[1]+6)+'" stroke="'+F+'" stroke-width="5" fill="none" stroke-linecap="round"/>';});}
  palm(1500,70);palm(1530,52);palm(1640,62);
  // opéra en voiles (x≈1860)
  p('M1740 320 L1740 300 L1980 300 L1980 320 Z M1760 300 Q1772 250 1810 236 Q1800 270 1808 300 Z M1800 300 Q1816 236 1866 220 Q1850 262 1858 300 Z M1850 300 Q1870 244 1920 236 Q1902 268 1910 300 Z M1900 300 Q1915 266 1950 262 Q1938 282 1944 300 Z',F);
  return '<svg viewBox="0 0 2000 320" preserveAspectRatio="xMidYMax slice">'+o+'</svg>';
}
CFG.decor=function(){
  var fx=document.getElementById('fx'),R=Math.random;
  for(var i=0;i<50;i++){var s=document.createElement('span');s.className='star';var z=.6+R()*1.7;
    s.style.cssText='left:'+(R()*100)+'%;top:'+(R()*58)+'%;width:'+z+'px;height:'+z+'px;--d:'+(2+R()*5)+'s;--dl:'+(-R()*7)+'s';fx.appendChild(s);}
  var sun=document.createElement('div');sun.className='sun';fx.appendChild(sun);
  // la Terre, qui tourne doucement
  var e=document.createElement('div');e.className='earth';
  e.innerHTML='<svg viewBox="-120 -120 240 240">'+earthSVG('ea',100,true)+'</svg>';fx.appendChild(e);
  var land=e.querySelector('.land'),clouds=e.querySelector('.clouds'),lon=10;
  var still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function draw(){land.innerHTML=earthPaths(lon,18,100,EARTH_LAND).map(function(d){return d?'<path d="'+d+'"/>':'';}).join('');
    clouds.innerHTML=earthPaths(lon*1.15+40,18,100,EARTH_CLOUDS).map(function(d){return d?'<path d="'+d+'"/>':'';}).join('');}
  draw();
  // un minuteur, pas une boucle à chaque image : elle forçait le navigateur à tout recalculer 60 fois par seconde, même sans rien à dessiner
  if(!still)setInterval(function(){lon=(lon-0.14+360)%360;if(!document.hidden&&!fx.classList.contains('dort'))draw();},180);
  for(var c=0;c<4;c++){var cl=document.createElement('span');cl.className='cloud';var w=180+R()*260;
    cl.style.cssText='top:'+(6+R()*30)+'%;left:0;width:'+w+'px;height:'+(w*.32)+'px;--d:'+(80+R()*60)+'s;--dl:'+(-R()*120)+'s';fx.appendChild(cl);}
  // petits avions : un feu qui clignote et une traînée
  [[18,-6,-3,48],[34,4,2,70],[8,-3,-2,90]].forEach(function(q,k){var pl=document.createElement('span');pl.className='plane';
    pl.style.cssText='top:'+q[0]+'vh;--dy:'+q[1]+'vh;--r:'+q[2]+'deg;--d:'+q[3]+'s;--dl:'+(-R()*q[3])+'s';fx.appendChild(pl);});
  // horizon : lieux du monde au bord de l'eau, avec leur reflet
  var sk=document.createElement('div');sk.className='skyline';sk.innerHTML=worldSkyline();fx.appendChild(sk);
  var sea=document.createElement('div');sea.className='sea';
  var rf=document.createElement('div');rf.className='refl';rf.innerHTML=worldSkyline().replace(/class="(blink|win)"/g,'');sea.appendChild(rf);fx.appendChild(sea);
  for(var q=0;q<14;q++){var gl=document.createElement('span');gl.className='glint';
    gl.style.cssText='left:'+(10+R()*80)+'%;bottom:'+(2+R()*20)+'px;width:'+(20+R()*70)+'px;--d:'+(3+R()*4)+'s;--dl:'+(-R()*6)+'s';fx.appendChild(gl);}
};
