/* L'invocation de « Ce week-end ? » : le ciel au-dessus de Paris, l'étoile filante, l'ombre, puis la révélation.
   Voeu.prepare() ; Voeu.tire(fiche, { complet, suivant:fiche, actions:[[nom, texte, style]], choisi(nom) }) ; Voeu.ferme()
   Tout est dessiné (WebGL) et joué (Web Audio) par le code : aucune image, vidéo ni musique d'un jeu. */
window.Voeu = (() => {
"use strict";
const doux = () => matchMedia("(prefers-reduced-motion:reduce)").matches, esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), pas = (a, b, x) => { x = borne((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mel = (a, b, k) => a + (b - a) * k, R = Math.random;
/* bleu, violet, or : la couleur de l'étoile annonce la sortie avant qu'on la voie */
const TEINTE = { 3:[.34, .62, 1], 4:[.72, .40, 1], 5:[1, .70, .22] }, CSS = { 3:"#8fc0ff", 4:"#cf9dff", 5:"#ffd06b" };
/* durées, en secondes : ciel (seulement au premier tirage), puis ombre et éclat (à chaque fois) */
const T1 = { luit:1.0, part:1.5, couleur:3.15, plonge:4.25, fin:5.3 }, T2 = { eclat:1.1, pluie:1.12 };

/* ---------- dessin ---------- */
const VS = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
const CIEL = `precision highp float;
uniform vec2 res,vol,ctr;uniform vec4 met;uniform vec3 col;uniform float t,m,cam,zo,ecl;uniform sampler2D bruit,ville;
float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float f(vec2 p){float s=0.,a=.52;for(int i=0;i<5;i++){s+=a*texture2D(bruit,p*.125).r;p=mat2(1.62,1.18,-1.18,1.62)*p+vec2(.37,.71);a*=.5;}return s;}
vec3 et(vec2 p,float n,float s){p*=n;vec2 i=floor(p),g=fract(p)-.5;float r=h2(i);if(r<s)return vec3(0.);vec2 d=g-(vec2(h2(i+7.3),h2(i+13.1))-.5)*.6;float b=(r-s)/(1.-s),z=dot(d,d),w=.65+.35*sin(t*(1.+3.*h2(i+3.7))+r*90.);
 float v=(.0007+.0050*b*b*b)/(z+.0010)*smoothstep(.20,.0,z);v+=b*b*b*b*.00035/(abs(d.x*d.y)+.0009)*smoothstep(.10,.0,z);return mix(vec3(.72,.84,1.),vec3(1.,.90,.78),h2(i+21.))*v*w;}
/* un nuage : x = épaisseur, y = lumière sur le bord */
vec2 nu(vec2 p,float lo){float w=f(p*.55+t*.006),d=f(p+w*.55),e=f(p+w*.55+vec2(.05,.075));return vec2(smoothstep(lo,lo+.17,d),clamp(.42+(d-e)*4.2,0.,1.));}
void main(){vec2 u=(gl_FragCoord.xy-.5*res)/res.y;vec3 c;
 if(m<.5){vec2 w=u/(1.+zo*.55);float y=w.y+cam,h=clamp((y+.42)/1.5,0.,1.);
  c=mix(vec3(.80,.42,.50),vec3(.36,.24,.56),smoothstep(.0,.20,h));c=mix(c,vec3(.095,.12,.40),smoothstep(.14,.46,h));c=mix(c,vec3(.022,.034,.16),smoothstep(.42,1.,h));
  vec2 q=w+vec2(0.,cam*.45)+vol*.05,z=mat2(.80,.60,-.60,.80)*q;float bd=exp(-pow((z.y-.34)*2.6,2.)),vl=f(z*vec2(1.1,2.6)+3.);
  c+=(vec3(.24,.30,.78)*smoothstep(.30,.72,vl)+vec3(.55,.36,.70)*pow(smoothstep(.45,.80,vl),2.)*.6)*bd*.62*smoothstep(.12,.5,h);
  vec3 s=et(q,16.,.70)*.55+et(q+4.7,34.,.74)*.35+et(q+9.1,7.,.80)*1.15;c+=s*smoothstep(.10,.42,h)*(1.+bd*.9);
  vec2 dm=w-met.xy/(1.+zo*.55);float ml=met.z*exp(-dot(dm,dm)*4.5);
  /* nuages lointains, posés sur l'horizon */
  vec2 n=nu(vec2(w.x*1.5,y*2.6)+vol*.25+vec2(t*.010,0.),.40+.34*smoothstep(.05,.62,h));vec3 cl=mix(vec3(.15,.12,.37),mix(vec3(.98,.66,.72),vec3(.56,.56,.94),smoothstep(.05,.4,h)),n.y);
  c=mix(c,cl+col*ml*.55,n.x*.86);
  /* nuages proches : ils défilent quand l'étoile tombe */
  n=nu((w+vol*.9+vec2(0.,cam*.8))*vec2(1.05,1.65)+11.,.545-.03*met.z);cl=mix(vec3(.10,.10,.34),vec3(.62,.60,.98),n.y);c=mix(c,cl+col*ml*(.35+.9*n.y),n.x*.62*smoothstep(.12,.40,h));
  n=nu((w+vol*2.1+vec2(0.,cam*1.4))*vec2(.62,.95)+23.,.60-.05*met.z);cl=mix(vec3(.07,.07,.26),vec3(.46,.46,.86),n.y);c=mix(c,cl+col*ml*(.25+.8*n.y),n.x*.58*smoothstep(.2,.5,h));
  c+=col*(ml*.20+met.z*.0045/(dot(dm,dm)+.012));
  float v=(y+.5)/.36;if(v<1.&&v>0.){vec4 b=texture2D(ville,vec2(w.x/1.95+.5,v));c=mix(c,mix(vec3(.050,.030,.105),vec3(.17,.10,.24),v),b.r);c+=vec3(1.,.74,.38)*b.g*(.75+.25*sin(t*2.+w.x*70.));}
 }else{vec2 p=u-ctr;float r=length(p),a=atan(p.y,p.x);
  float w=f(u*.8+vec2(t*.012,3.)),n=f(u*1.25+w*1.5+vec2(0.,t*.010));
  c=mix(vec3(.018,.026,.095),vec3(.085,.125,.37),smoothstep(.22,.72,n));c+=vec3(.24,.30,.74)*pow(smoothstep(.46,.78,n),2.)*.62;vec3 lav=mix(col,vec3(.30,.36,1.),.42);c=mix(c,c*.62+lav*(.08+.30*n),exp(-r*r*2.6)*.60);c+=col*exp(-r*r*7.)*(.10+.30*ecl);
  c+=et(u+vec2(t*.002,0.),15.,.74)*.40+et(u+4.7,33.,.80)*.22;
  /* le grand cadran d'étoiles derrière la sortie */
  float g=0.,x=1.6/res.y;for(int i=0;i<4;i++){float k=float(i),q=.27+.105*k+.02*mod(k,2.);g+=smoothstep(x*1.6,0.,abs(r-q))*(k<.5?.55:.9);
   float s=a+t*(.030-.021*k),nb=k<.5?24.:k<1.5?60.:k<2.5?12.:90.,z=abs(fract(s*nb/6.28318)-.5);g+=smoothstep(.5-x*nb/(6.28*q)*1.1,.5,z)*smoothstep(x,0.,abs(r-q-.009)-.008)*.8;}
  for(int i=0;i<3;i++){float s=a+float(i)*2.0944+t*.016;vec2 e=vec2(cos(s),sin(s))*r;g+=smoothstep(x*1.4,0.,abs(e.y))*smoothstep(.27,.30,r)*smoothstep(.62,.50,r)*step(0.,e.x)*.6;}
  c+=mix(vec3(.62,.70,1.),col,.55)*g*(.13+.16*ecl)*smoothstep(1.05,.35,r);c*=1.-.42*smoothstep(.45,1.15,length(u*vec2(.8,1.)));}
 c=c/(1.+max(max(c.r,max(c.g,c.b))-.85,0.)*.55);gl_FragColor=vec4(c+(h2(gl_FragCoord.xy+t)-.5)/200.,1.);}`;
/* les « lutins » : lueur 0, étoile 1, anneau 2, traînée 3, bulle 4, rayons 5 ; ils ajoutent de la lumière, sans rien cacher */
const LV = "attribute vec2 a,b;attribute vec4 c;attribute float d;uniform float asp;varying vec2 v;varying vec4 k;varying float ty;void main(){v=b;k=c;ty=d;gl_Position=vec4(a.x/asp*2.,a.y*2.,0.,1.);}";
const LF = `precision highp float;varying vec2 v;varying vec4 k;varying float ty;uniform float t;
void main(){float a=0.,r=length(v);
 if(ty<.5)a=(exp(-r*r*5.5)-.004)*smoothstep(1.,.7,r);
 else if(ty<1.5){vec2 p=abs(v);a=.010/(p.x*p.y*7.+r*r*r*.55+.010);a=min(1.,a*a*1.3+exp(-r*r*70.))*smoothstep(1.,.35,r);}
 else if(ty<2.5){float e=.93-r;a=smoothstep(.030,.0,abs(e))+.42*smoothstep(.42,.0,e)*step(0.,e);a*=smoothstep(1.,.96,r);}
 else if(ty<3.5){float x=v.x*.5+.5,l=mix(.10,.95,x);a=exp(-pow(v.y/l,2.)*5.)*pow(x,1.9)*smoothstep(1.,.965,x)*(.82+.18*sin(x*46.+t*34.+v.y*3.));}
 else if(ty<4.5)a=(.10+.55*pow(r,5.))*smoothstep(1.,.985,r);
 else{float g=atan(v.y,v.x);a=pow(.5+.5*sin(g*7.+sin(g*3.+t*.2)*1.4),3.)*.7+pow(.5+.5*sin(g*13.-t*.22),6.)*.6;a*=exp(-r*2.3)*smoothstep(1.,.55,r)*smoothstep(.0,.16,r);}
 gl_FragColor=vec4(k.rgb*(k.a*max(a,0.)),0.);}`;

/* du bruit doux qui se répète sans couture : la matière des nuages */
function grain(){ const N = 256, o = new Uint8Array(N * N * 4), gr = n => { const g = Float32Array.from({ length:n * n }, R); return (x, y) => { x = x / N * n; y = y / N * n; const i = x | 0, j = y | 0, s = z => z * z * (3 - 2 * z), a = s(x - i), b = s(y - j), G = (p, q) => g[(q % n) * n + p % n]; return mel(mel(G(i, j), G(i + 1, j), a), mel(G(i, j + 1), G(i + 1, j + 1), a), b); }; };
  const a = gr(32), b = gr(64); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (y * N + x) * 4; o[k] = o[k + 1] = o[k + 2] = 255 * (a(x, y) * .74 + b(x, y) * .26); o[k + 3] = 255; } return [N, o]; }
/* les toits de Paris : rouge = les murs, vert = les fenêtres allumées */
function toits(){ const c = document.createElement("canvas"); c.width = 2048; c.height = 384; const x = c.getContext("2d"), H = 384; x.fillStyle = "#000"; x.fillRect(0, 0, 2048, H); const mur = "#f00", rect = (a, b, w, h) => x.fillRect(a, b, w, h);
  x.fillStyle = mur;
  /* la tour, un peu à droite du milieu : visible aussi sur un téléphone */
  const t = 1128, p = L => { x.beginPath(); L.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); };
  const larg = [[6, 1.5], [44, 3], [100, 5.5], [160, 10], [212, 17], [262, 30], [330, 56], [H, 78]], la = y => { let i = 1; while (i < larg.length - 1 && larg[i][0] < y) i++; const [a, c] = larg[i - 1], [b, d] = larg[i]; return mel(c, d, (y - a) / (b - a)); };
  p([...larg.map(([y, l]) => [t - l, y]), ...[...larg].reverse().map(([y, l]) => [t + l, y])]);
  /* les vides : l'arche, l'espace entre les piliers, les croisillons */
  x.fillStyle = "#000"; x.beginPath(); x.moveTo(t - 50, H); x.lineTo(t - 33, 330); x.quadraticCurveTo(t, 246, t + 33, 330); x.lineTo(t + 50, H); x.fill(); p([[t - 13, 262], [t - 5, 222], [t + 5, 222], [t + 13, 262]]); p([[t - 6, 206], [t - 1.500, 130], [t + 1.500, 130], [t + 6, 206]]);
  x.strokeStyle = "#000"; x.lineWidth = 1.100; for (let y = 60; y < 326; y += Math.max(9, la(y) * .7)) for (const s of [-1, 1]) { const l = la(y), m = la(y + 12), i = y > 212 ? .46 : y > 130 ? .35 : 0; x.beginPath(); x.moveTo(t + s * l, y); x.lineTo(t + s * m * i, y + 12); x.moveTo(t + s * l * i, y); x.lineTo(t + s * m, y + 12); x.stroke(); }
  x.fillStyle = mur; rect(t - 35, 262, 70, 9); rect(t - 21, 208, 42, 8); rect(t - 8, 92, 16, 5); rect(t - 1, 0, 2, 12);
  /* le Sacré-Cœur sur sa butte, à gauche */
  x.beginPath(); x.moveTo(360, H); x.quadraticCurveTo(620, 208, 880, H); x.fill(); const dome = (a, b, r, h) => { x.beginPath(); x.ellipse(a, b, r, h, 0, Math.PI, 0); x.fill(); rect(a - r, b, r * 2, 80); rect(a - 2, b - h - 12, 4, 16); }; dome(620, 196, 26, 50); dome(570, 226, 13, 24); dome(670, 226, 13, 24);
  const lum = []; for (const [bas, haut, pasx] of [[70, 122, 62], [36, 88, 78]]) for (let a = -20; a < 2060;) { const w = pasx * (.6 + R() * .8), h = (bas + R() * (haut - bas)) * (Math.abs(a + w / 2 - t) < 105 ? .46 : 1), y = H - h, m = 12 + R() * 12; x.fillStyle = mur; p([[a, H], [a, y], [a + 7, y - m], [a + w - 7, y - m], [a + w, y], [a + w, H]]); const ch = a + 12 + R() * (w - 34); rect(ch, y - m - 12 - R() * 8, 10, 26); if (R() < .5) rect(ch + 14, y - m - 9, 6, 20); for (let j = 0; j < 4; j++) for (let i = 0; i < w / 14 - 1; i++) if (R() < .17) lum.push([a + 8 + i * 14, y + 10 + j * 20]); a += w; }
  x.fillStyle = "#ff0"; lum.forEach(([a, b]) => { if (b < H - 12) rect(a, b, 5, 9); }); for (let i = 0; i < 34; i++) { const k = R(); const y = mel(50, 320, k); rect(t + (R() < .5 ? -1 : 1) * la(y) * mel(.55, .95, R()), y, 2.4, 2.4); }
  return c; }

function toile(cv, ciel){
  const gl = cv.getContext("webgl", { alpha:!ciel, premultipliedAlpha:true, antialias:false, depth:false, stencil:false, powerPreference:"high-performance" }); if (!gl) return null;
  const par = gl.getExtension("KHR_parallel_shader_compile"), prog = (v, f) => { const p = gl.createProgram(); for (const [ty, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(ty); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); } gl.linkProgram(p); let U = null; const at = {};
    return { p, get U(){ if (!U) { U = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name; U[k] = gl.getUniformLocation(p, k); } } return U; }, a:k => k in at ? at[k] : at[k] = gl.getAttribLocation(p, k), fait:() => !par || gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR), bon:() => gl.isContextLost() || gl.getProgramParameter(p, gl.LINK_STATUS) }; };
  let P, L, q, vb, ib; const MAX = 420, F = 9, D = new Float32Array(MAX * 4 * F);
  const monte = () => {
    if (ciel) { P = prog(VS, CIEL); q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const tex = (n, f, rep) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); f(); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, rep ? gl.REPEAT : gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, rep ? gl.REPEAT : gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
      const [N, o] = grain(); tex(0, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, o), true);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); tex(1, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, toits())); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); }
    L = prog(LV, LF); vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, D.byteLength, gl.DYNAMIC_DRAW); ib = gl.createBuffer(); const I = new Uint16Array(MAX * 6); for (let i = 0; i < MAX; i++) I.set([0, 1, 2, 2, 1, 3].map(z => z + i * 4), i * 6); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); };
  monte(); cv.addEventListener("webglcontextlost", e => e.preventDefault()); cv.addEventListener("webglcontextrestored", monte);
  let n = 0, asp = 1;
  return { get ok(){ return !gl.isContextLost(); }, fait:() => (!P || P.fait()) && L.fait(), bon:() => (!P || P.bon()) && L.bon(),
    taille(w, h, k){ const a = Math.max(2, Math.round(w * k)), b = Math.max(2, Math.round(h * k)); asp = w / h; if (cv.width !== a || cv.height !== b) { cv.width = a; cv.height = b; } gl.viewport(0, 0, a, b); },
    /* un lutin : genre, centre, demi-largeur, demi-hauteur, angle, couleur, force (unité : la hauteur de l'écran) */
    met(ty, x, y, w, h, an, c, a){ if (n >= MAX || a <= .002) return; const co = Math.cos(an), si = Math.sin(an); let k = n++ * 4 * F; for (let i = 0; i < 4; i++) { const u = i & 1 ? 1 : -1, v = i & 2 ? 1 : -1, X = u * w, Y = v * h; D[k++] = x + X * co - Y * si; D[k++] = y + X * si + Y * co; D[k++] = u; D[k++] = v; D[k++] = c[0]; D[k++] = c[1]; D[k++] = c[2]; D[k++] = a; D[k++] = ty; } },
    rend(t, S){ if (gl.isContextLost()) { n = 0; return; }
      if (ciel && S) { const U = P.U; gl.disable(gl.BLEND); gl.useProgram(P.p); gl.uniform1i(U.bruit, 0); gl.uniform1i(U.ville, 1); gl.uniform2f(U.res, cv.width, cv.height); gl.uniform2f(U.vol, S.vol[0], S.vol[1]); gl.uniform2f(U.ctr, S.ctr[0], S.ctr[1]); gl.uniform4f(U.met, ...S.met); gl.uniform3f(U.col, ...S.col); gl.uniform1f(U.t, t); gl.uniform1f(U.m, S.m); gl.uniform1f(U.cam, S.cam); gl.uniform1f(U.zo, S.zo); gl.uniform1f(U.ecl, S.ecl); gl.bindBuffer(gl.ARRAY_BUFFER, q); const a = P.a("a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      else { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
      if (n) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(L.p); gl.uniform1f(L.U.asp, asp); gl.uniform1f(L.U.t, t); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D.subarray(0, n * 4 * F)); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); let o = 0; for (const [k, s] of [["a", 2], ["b", 2], ["c", 4], ["d", 1]]) { const a = L.a(k); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, s, gl.FLOAT, false, F * 4, o * 4); o += s; } gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_SHORT, 0); }
      n = 0; } }; }

/* ---------- sons : harpe, clochettes, souffle et coup sourd, fabriqués sur le moment ---------- */
const SON = (() => {
  let C = null, G = null, voies = [], dodo = 0;
  const reseau = c => { const m = c.createGain(), k = c.createDynamicsCompressor(), r = c.createConvolver(), s = c.createGain(); m.gain.value = .46; k.threshold.value = -14; k.ratio.value = 5; k.attack.value = .004; k.release.value = .25; s.gain.value = .55;
    const n = Math.floor(c.sampleRate * 2.6), b = c.createBuffer(2, n, c.sampleRate); for (let i = 0; i < 2; i++) { const d = b.getChannelData(i); let z = 0; for (let j = 0; j < n; j++) { const x = j / n; z += ((R() * 2 - 1) - z) * mel(.75, .18, x); d[j] = z * Math.pow(1 - x, 2.6) * (j < 400 ? j / 400 : 1); } } r.buffer = b; r.connect(s); s.connect(m); m.connect(k); k.connect(c.destination);
    const l = c.sampleRate * 2, w = c.createBuffer(1, l, c.sampleRate), wd = w.getChannelData(0); for (let i = 0; i < l; i++) wd[i] = R() * 2 - 1; return { c, m, r, w }; };
  /* une voie = un moment de l'animation : on peut la couper d'un coup */
  const voie = (g = G) => { const v = g.c.createGain(); v.connect(g.m); const e = g.c.createGain(); e.connect(g.r); v._e = e; voies.push(v); return v; };
  const env = (c, out, t, a, d, g, mouille = .5) => { const e = c.createGain(); e.gain.setValueAtTime(.0001, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.exponentialRampToValueAtTime(.0001, t + a + d); e.connect(out); if (mouille) { const s = c.createGain(); s.gain.value = mouille; e.connect(s); s.connect(out._e); } return e; };
  const osc = (c, ty, f, t, d, to) => { const o = c.createOscillator(); o.type = ty; o.frequency.value = f; o.connect(to); o.start(t); o.stop(t + d); return o; };
  const cloche = (g, v, t, f, a, d = 1.6) => { [[1, 1, 1], [2.004, .42, .7], [3.01, .20, .42], [5.4, .07, .18]].forEach(([k, n, l]) => osc(g.c, "sine", f * k, t, d * l + .1, env(g.c, v, t, .003, d * l, a * n, .7))); };
  const harpe = (g, v, t, f, a) => { const e = env(g.c, v, t, .004, 1.1, a, .6), l = g.c.createBiquadFilter(); l.type = "lowpass"; l.frequency.setValueAtTime(f * 7, t); l.frequency.exponentialRampToValueAtTime(f * 1.6, t + .5); l.connect(e); osc(g.c, "triangle", f, t, 1.2, l); osc(g.c, "sine", f * 2, t, .6, l); };
  const souffle = (g, v, t, d, f0, f1, a, monte, Q = .8) => { const s = g.c.createBufferSource(), l = g.c.createBiquadFilter(), e = g.c.createGain(); s.buffer = g.w; s.loop = true; l.type = "bandpass"; l.Q.value = Q; l.frequency.setValueAtTime(f0, t); l.frequency.exponentialRampToValueAtTime(f1, t + d); e.gain.setValueAtTime(.0001, t); if (monte) { e.gain.exponentialRampToValueAtTime(a, t + d * .96); e.gain.linearRampToValueAtTime(0, t + d); } else { e.gain.linearRampToValueAtTime(a, t + Math.min(.03, d * .1)); e.gain.exponentialRampToValueAtTime(.0001, t + d); } s.connect(l); l.connect(e); e.connect(v); const m = g.c.createGain(); m.gain.value = .35; e.connect(m); m.connect(v._e); s.start(t); s.stop(t + d + .05); };
  const coup = (g, v, t, f0, f1, d, a) => { const e = env(g.c, v, t, .004, d, a, .15), o = osc(g.c, "sine", f0, t, d + .1, e); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d * .7); };
  const nappe = (g, v, t, d, L, a, f0, f1) => { const e = g.c.createGain(), l = g.c.createBiquadFilter(); l.type = "lowpass"; l.Q.value = .4; l.frequency.setValueAtTime(f0, t); l.frequency.exponentialRampToValueAtTime(f1, t + d); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(a, t + Math.min(1.1, d * .5)); e.gain.setValueAtTime(a, t + d * .8); e.gain.linearRampToValueAtTime(0, t + d); l.connect(e); e.connect(v); const m = g.c.createGain(); m.gain.value = .6; e.connect(m); m.connect(v._e); L.forEach((f, i) => { osc(g.c, "sawtooth", f, t, d, l).detune.value = -6 + i * 2; osc(g.c, "triangle", f, t, d, l).detune.value = 7 - i * 2; }); };
  const n = k => 440 * Math.pow(2, (k - 69) / 12), PENTA = [53, 57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91];
  const ACC = { 3:[60, 67, 72, 76], 4:[57, 64, 69, 72, 76, 83], 5:[53, 60, 65, 69, 72, 76, 79, 84, 91] };
  const M = {
    ciel(g, t, r){ const v = voie(g); nappe(g, v, t, 5.35, [n(41), n(53), n(60), n(64), n(67)], .045, 380, 1700); cloche(g, v, t + T1.luit, n(91), .11, 1.8); cloche(g, v, t + T1.luit + .09, n(96), .07, 1.6);
      souffle(g, v, t + T1.part - .1, 2.9, 500, 1700, .05, false, .6); PENTA.forEach((k, i) => harpe(g, v, t + T1.part + 1.62 * Math.pow(i / 15, .82), n(k), .10 + i * .004));
      ACC[r].forEach((k, i) => { cloche(g, v, t + T1.couleur + i * .032, n(k + (r > 3 ? 12 : 0)), r > 4 ? .075 : .085, 2.2); }); if (r > 4) [84, 88, 91, 96, 100, 103].forEach((k, i) => cloche(g, v, t + T1.couleur + .30 + i * .075, n(k), .035, 1.1)); },
    plonge(g, t, r){ const v = voie(g), d = T1.fin - T1.plonge; souffle(g, v, t, d, 260, 5200, .34, true, .9); nappe(g, v, t, d, [n(53), n(60), n(65), n(72)], .05, 500, 5200); for (let i = 0; i < 9; i++) harpe(g, v, t + d * Math.pow(i / 9, .7), n(65 + i * 2 + (i > 4 ? 1 : 0)), .07); },
    ombre(g, t, r, apres){ const v = voie(g); if (apres) { coup(g, v, t, 105, 36, .9, .55); souffle(g, v, t, .9, 4200, 240, .22, false, .5); } souffle(g, v, t, .32, 700, 3400, .20, true, .8); coup(g, v, t + .30, 150, 48, .32, .5); cloche(g, v, t + .30, n(48), .10, .9);
      souffle(g, v, t + .36, T2.eclat - .36, 380, 4600, .13, true, 1.2); nappe(g, v, t + .3, T2.eclat - .25, [n(60), n(67), n(74)], .028, 700, 3600); },
    eclat(g, t, r){ const v = voie(g); coup(g, v, t, 125, 34, 1.1, r > 4 ? .85 : .68); souffle(g, v, t, r > 4 ? 1.3 : .8, 6500, 380, r > 4 ? .30 : .22, false, .5); ACC[r].forEach((k, i) => { harpe(g, v, t + i * .022, n(k), .10); cloche(g, v, t + .02 + i * .03, n(k + 12), .062, 2.4); });
      nappe(g, v, t, r > 4 ? 3 : 2.1, ACC[r].slice(0, 5).map(n), .030, 3200, 500); (r > 4 ? [84, 88, 91, 93, 96, 100, 103, 108] : r > 3 ? [81, 84, 88, 93, 95] : [84, 88, 91]).forEach((k, i) => cloche(g, v, t + .26 + i * .062, n(k), .036, 1.2)); for (let i = 0; i < r; i++) cloche(g, v, t + 2 - T2.eclat + i * .15, n([84, 86, 88, 91, 96][i]), .055, .8); } };
  const muet = () => { try { return localStorage.getItem("pandora:voeu-muet") === "1"; } catch (e) { return false; } };
  return { M, reseau, muet, regle:x => { try { x ? localStorage.setItem("pandora:voeu-muet", "1") : localStorage.removeItem("pandora:voeu-muet"); } catch (e) {} if (x) SON.chut(); },
    /* dans un toucher, sinon le navigateur refuse */
    voix(){ clearTimeout(dodo); if (muet()) return; const K = window.AudioContext || window.webkitAudioContext; if (!K) return; try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; if (!C) { C = new K(); G = reseau(C); } if (C.state !== "running") C.resume().catch(() => {}); } catch (e) { C = null; } },
    joue(k, ...a){ if (!C || C.state !== "running" || muet()) return; try { M[k](G, C.currentTime + .01, ...a); } catch (e) {} },
    chut(){ if (!C) return; voies.forEach(v => { for (const g of [v, v._e]) g.gain.setTargetAtTime(0, C.currentTime, .06); setTimeout(() => { v.disconnect(); v._e.disconnect(); }, 500); }); voies = []; },
    dort(){ clearTimeout(dodo); dodo = setTimeout(() => { if (C) C.suspend().catch(() => {}); }, 3200); }, pause(x){ if (C && C.state !== "closed") (x ? C.suspend() : C.resume()).catch(() => {}); } };
})();

/* ---------- emblèmes des catégories (dessinés) ---------- */
const EMB = [
  [/monument|incontournable/i, "M36 92 45 54 48 28 50 6 52 28 55 54 64 92H57Q50 70 43 92ZM42 52h16v4H42zM39 68h22v4H39z"],
  [/église|culte/i, "M50 4 54 12 54 20Q78 38 78 62V94H60V74a10 10 0 0 0-20 0V94H22V62Q22 38 46 20V12ZM50 36a8 8 0 1 0 .01 0Z"],
  [/musée/i, "M50 8 92 32V40H8V32ZM14 46H26V78H14zM36 46H46V78H36zM54 46H64V78H54zM74 46H86V78H74zM8 83H92V92H8Z"],
  [/science|aéro/i, "M50 5C64 18 67 36 65 56L77 70V84L62 77H38L23 84V70L35 56C33 36 36 18 50 5ZM50 28a8 8 0 1 0 .01 0ZM42 82H58L50 97Z"],
  [/château|excursion/i, "M14 92V40H10V24H18V31H24V24H32V31H36V12H42V19H47V12H53V19H58V12H64V31H68V24H76V31H82V24H90V40H86V92H60V72a10 10 0 0 0-20 0V92Z"],
  [/parc|attraction|loisir/i, "M50 6A38 38 0 0 1 64 79L72 95H61L50 72 39 95H28L36 79A38 38 0 0 1 50 6ZM50 14A30 30 0 1 0 50.01 14ZM47 16h6v22h-6zM47 50h6v22h-6zM21 41h22v6H21zM57 41h22v6H57zM50 36a8 8 0 1 0 .01 0Z"],
  [/zoo|anima/i, "M50 48C66 48 80 66 76 80 72 92 60 86 50 86S28 92 24 80C20 66 34 48 50 48ZM36 12a9 13 0 1 0 .01 0ZM64 12a9 13 0 1 0 .01 0ZM15 34a8 12 0 1 0 .01 0ZM85 34a8 12 0 1 0 .01 0Z"],
  [/boutique|manga|japon/i, "M4 12Q50 24 96 12L93 27H80V40H86V49H79L83 94H71L68 49H32L29 94H17L21 49H14V40H20V27H7ZM32 27V40H45V27ZM55 27V40H68V27Z"],
  [/balade|jardin/i, "M88 8C92 54 74 80 40 78L20 95 12 87 30 69C22 34 46 12 88 8ZM70 26 36 62 40 66 73 30Z"]
], ETOILE = "M50 2 60 40 98 50 60 60 50 98 40 60 2 50 40 40Z";
const embleme = g => (EMB.find(e => e[0].test(g || "")) || [0, ETOILE])[1];

/* ---------- la scène ---------- */
let V = null, X = null, O = {}, ph = 0, t0 = 0, av = 0, raf = 0, grains = [], vol = [0, 0], bruite = false, eclate = false, q1 = .8, lents = 0, vus = 0, jeton = 0, cache = 0;
const S = { vol, ctr:[0, 0], met:[0, 0, 0, 0], col:[1, 1, 1], m:0, cam:0, zo:0, ecl:0 };
const BLANC = [1, 1, 1], ASTRE = [.70, .84, 1];

function monte(){
  if (V) return V; const d = document.createElement("div"); d.id = "voeu"; d.hidden = true; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", "Tirage au sort");
  d.innerHTML = `<canvas class="fond"></canvas><div class="art" aria-hidden="true"></div><canvas class="feu"></canvas><div class="blanc"></div>
    <section class="dit" aria-live="polite"></section>
    <div class="coin"><button type="button" class="vb son" aria-pressed="false"></button><button type="button" class="vb passer" data-v="passer">Passer<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 5 7 7-7 7M13 5l7 7-7 7"/></svg></button><button type="button" class="vb croix" data-v="croix" aria-label="Fermer">×</button></div>`;
  document.body.appendChild(d); const $ = s => d.querySelector(s); V = { d, art:$(".art"), blanc:$(".blanc"), dit:$(".dit"), son:$(".son"), passer:$(".passer"), croix:$(".croix"), A:null, B:null };
  try { V.A = toile($(".fond"), true); V.B = V.A && toile($(".feu"), false); } catch (e) { V.A = V.B = null; console.warn("invocation sans 3D", e); }
  let essais = 0; const chauffe = () => { if (!V.B || V.chaud) return; if (!(V.A.fait() && V.B.fait()) && essais++ < 200) { setTimeout(chauffe, 50); return; }
    if (!V.A.bon() || !V.B.bon()) { V.A = V.B = null; d.classList.add("plat"); return; } if (!d.hidden) { V.chaud = true; taille(); return; }
    V.A.taille(64, 36, 1); V.B.taille(64, 36, 1); V.A.rend(0, S); setTimeout(() => { if (V.A) { V.A.met(0, 0, 0, .1, .1, 0, BLANC, 1); V.A.rend(0, { ...S, m:1 }); V.B.met(0, 0, 0, .1, .1, 0, BLANC, 1); V.B.rend(0); V.chaud = true; if (!d.hidden) taille(); } }, 60); }; setTimeout(chauffe, 30);
  d.classList.toggle("plat", !V.B);
  const hp = () => { const m = SON.muet(); V.son.setAttribute("aria-pressed", m); V.son.setAttribute("aria-label", m ? "Remettre le son" : "Couper le son"); V.son.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 19V5L7.500 9.500z"/><path d="${m ? "m16 9.500 5 5M21 9.500l-5 5" : "M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"}"/></svg>`; }; hp();
  V.son.onclick = () => { SON.regle(!SON.muet()); if (!SON.muet()) SON.voix(); hp(); };
  d.addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (!b) return; const v = b.dataset.v; if (v === "passer") { if (ph === 1) revele(true); } else if (O.choisi) O.choisi(v); });
  d.addEventListener("keydown", e => { if (e.key !== "Tab") return; const L = [...d.querySelectorAll("button")].filter(b => b.offsetParent && getComputedStyle(b).visibility !== "hidden"); if (!L.length) return; const i = L.indexOf(document.activeElement), k = e.shiftKey ? (i <= 0 ? L.length - 1 : i - 1) : (i + 1) % L.length; e.preventDefault(); L[k].focus(); });
  addEventListener("resize", () => { if (!d.hidden) { taille(); place(); } });
  document.addEventListener("visibilitychange", () => { if (d.hidden) return; if (document.hidden) { cache = performance.now(); SON.pause(true); } else if (cache) { t0 += performance.now() - cache; cache = 0; SON.pause(false); } });
  return V; }
function taille(){ if (!V.B) return; const w = V.d.clientWidth, h = V.d.clientHeight, k = Math.min(1, 1500 / Math.max(w, h)); V.A.taille(w, h, q1 * k); V.B.taille(w, h, Math.min(devicePixelRatio || 1, 1.5) * k); }

/* photo entière dans un cadre, sujet détouré, ou emblème s'il n'y a pas de photo */
function habille(x){
  const a = V.art; a.className = "art " + (x.masque ? "decoupe" : x.img ? "cadre" : "seul"); a.style.cssText = "";
  if (x.masque) { const [bx, by, bw, bh] = x.boite; a.innerHTML = `<div class="vph"></div>`; const p = a.firstChild, z = (o, l) => l >= .999 ? 0 : o / (1 - l) * 100; p.style.backgroundImage = `url("${x.img}")`; p.style.backgroundSize = `${100 / bw}% ${100 / bh}%`; p.style.backgroundPosition = `${z(bx, bw)}% ${z(by, bh)}%`; p.style.webkitMaskImage = p.style.maskImage = `url("${x.masque}")`; }
  else if (x.img) { a.innerHTML = `<div class="vph"><i></i></div>`; a.querySelector("i").style.backgroundImage = `url("${x.img}")`; }
  else a.innerHTML = `<div class="vph"><svg viewBox="0 0 100 100"><defs><linearGradient id="vG" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="${CSS[x.rang]}"/><stop offset="1" stop-color="#8a6cff"/></linearGradient></defs><path fill="url(#vG)" fill-rule="evenodd" d="${embleme(x.g)}"/></svg></div>`; }
function texte(x){
  const et = Array.from({ length:x.rang }, (_, i) => `<i style="--i:${i}"><svg viewBox="0 0 24 24"><path d="m12 1.800 3 6.700 7.300.800-5.400 4.900 1.500 7.200L12 17.700l-6.400 3.700 1.500-7.200L1.700 9.300 9 8.500z"/></svg></i>`).join("");
  V.dit.innerHTML = `<div class="nom"><span class="emb"><svg viewBox="0 0 100 100" aria-hidden="true"><path fill-rule="evenodd" d="${embleme(x.g)}"/></svg></span><div><small>${esc(x.g)}</small><h2>${esc(x.n)}</h2><div class="ets" aria-hidden="true">${et}</div></div></div>
    <div class="suite">${x.note ? `<p>${esc(x.note)}</p>` : ""}${x.tags && x.tags.length ? `<div class="tg">${x.tags.map(t => `<span${t[1] ? ' class="' + esc(t[1]) + '"' : ""}>${esc(t[0])}</span>`).join("")}</div>` : ""}
    <div class="act">${(O.actions || []).map(([v, l, f]) => `<button type="button" class="bt${f ? " " + f : ""}" data-v="${v}">${l}</button>`).join("")}</div>${O.essai ? `<div class="ess"><span>Essai :</span>${O.essai.map(([v, l]) => `<button type="button" data-v="${v}">${l}</button>`).join("")}</div>` : ""}${x.by ? `<p class="cred">Photo : ${esc(x.by)}${x.masque ? ", détourée" : ""}</p>` : ""}</div>`; }
/* la sortie prend toute la place que le texte laisse */
function place(){
  if (!X) return; const W = V.d.clientWidth, H = V.d.clientHeight, b = V.dit.getBoundingClientRect(), haut = W < 760 && H > W; const r = haut ? [W * .05, 58, W * .95, b.top - 14] : [Math.max(b.right + W * .015, W * .36), H * .075, W * .965, H * .925];
  const rw = r[2] - r[0], rh = Math.max(90, r[3] - r[1]), a = X.masque ? X.forme : X.img ? borne(X.forme || 1.5, .75, 1.5) : 1, k = X.masque ? 1 : .92; let h = rh * k, w = h * a; if (w > rw * k) { w = rw * k; h = w / a; } if (!X.img) { w = h = Math.min(w, h) * .62; }
  const cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2; Object.assign(V.art.style, { left:cx - w / 2 + "px", top:cy - h / 2 + "px", width:w + "px", height:h + "px" }); S.ctr[0] = (cx - W / 2) / H; S.ctr[1] = (H / 2 - cy) / H; S.ray = borne(Math.max(w, h) / H * .62, .24, .62); }

const grille = (x, y, vx, vy, d, s, c, ty = 0, o = {}) => { if (grains.length < 300) grains.push({ x, y, vx, vy, v:0, d, s, c, ty, ...o }); };
function poudre(dt, B){ for (let i = grains.length; i--;) { const g = grains[i]; g.v += dt; if (g.v >= g.d) { grains.splice(i, 1); continue; } g.x += g.vx * dt; g.y += g.vy * dt; const f = Math.exp(-(g.f || 0) * dt); g.vx *= f; g.vy = g.vy * f - (g.p || 0) * dt; const k = g.v / g.d, a = (g.l ? Math.sin(k * Math.PI) : Math.min(1, k * 8) * (1 - k * k)) * (g.a || 1) * (g.ty === 1 ? .6 + .4 * Math.sin(g.v * 17 + g.s * 900) : 1), s = g.s * (g.l ? 1 : 1 - k * .6);
    B.met(g.ty, g.x, g.y, g.e ? s * g.e : s, s, g.e ? Math.atan2(g.vy, g.vx) : 0, g.c, a); } }

/* 1. le ciel */
function ciel(T, dt){
  const W = V.d.clientWidth, H = V.d.clientHeight, ax = Math.min(W / H, 1.9) / 2, B = V.B, r = X.rang;
  const k = 1 - Math.pow(1 - borne((T - T1.part) / 1.65), 2.4), z = Math.pow(borne((T - T1.plonge) / (T1.fin - T1.plonge)), 2.6), ch = pas(T1.couleur, T1.couleur + .22, T), dv = pas(T1.couleur - .1, T1.plonge + .55, T), c = ASTRE.map((v, i) => mel(v, TEINTE[r][i], ch));
  const x = mel(mel(.66 * ax, .15 * ax, k), 0, dv), y = mel(mel(.35, .075, k), .015, dv), dx = -.51 * ax, dy = -.275, l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, an = Math.atan2(uy, ux);
  const vole = pas(T1.part, T1.part + .8, T), dedans = pas(T1.luit, T1.luit + .22, T), vit = vole * (.62 + .25 * ch) * (1 - z * .7);
  vol[0] += -ux * vit * dt * -1; vol[1] += -uy * vit * dt * -1;
  S.m = 0; S.cam = mel(0, .92, pas(.45, 2.2, T)); S.zo = z * 1.6; S.col = c; S.met = [x, y, dedans * (.18 + .82 * vole) + z * 1.2, 0];
  const g = dedans * (.35 + .65 * vole), puls = 1 + .10 * Math.sin(T * 21) + .05 * Math.sin(T * 47);
  /* au loin, l'étoile s'allume */
  const lu = Math.exp(-Math.pow((T - T1.luit - .2) * 4.2, 2)); if (lu > .01) { B.met(1, x, y, .20 * lu + .02, .20 * lu + .02, .0, BLANC, lu); B.met(0, x, y, .16 * lu, .16 * lu, 0, ASTRE, lu * .7); }
  /* la traînée : trois voiles l'un dans l'autre */
  const L = vole * (1 - z) * (.62 + .12 * ch); if (L > .01) for (const [w, lo, a, co, dn] of [[.070, 1.0, .50, c, .016], [.034, .84, .75, c.map(v => mel(v, 1, .35)), -.010], [.0105, .66, 1, BLANC, 0]]) { const s = lo * L, b = an + dn * Math.sin(T * 5 + w * 90); B.met(3, x - Math.cos(b) * s, y - Math.sin(b) * s, s, w * puls * (1 - z), b, co, a * g); }
  /* la tête */
  const s = mel(.016, .046, vole) * puls + z * .62; B.met(0, x, y, s * 3.4, s * 3.4, 0, c, .85 * g); B.met(0, x, y, s * 1.35, s * 1.35, 0, BLANC, g); B.met(1, x, y, s * 3.9, s * 3.9, T * .5 * z, c.map(v => mel(v, 1, .5)), .75 * g); if (z > 0) { B.met(1, x, y, s * 3, s * 3, .785 + T * .3, c, z); B.met(5, x, y, .5 + z * 1.5, .5 + z * 1.5, T * .7, c, Math.min(1, z * 2.4)); }
  /* le changement de couleur */
  const p = (T - T1.couleur) / .85; if (p > 0 && p < 1) { const e = 1 - Math.pow(1 - p, 3); B.met(2, x, y, .06 + e * .62, .06 + e * .62, 0, c, (1 - p) * .95); B.met(2, x, y, .03 + e * .34, .03 + e * .34, 0, BLANC, (1 - p) * .5); B.met(0, x, y, .55, .55, 0, c, Math.pow(1 - p, 2) * .7); }
  if (!bruite && T >= T1.couleur) { bruite = true; for (let i = 0; i < 20 + r * 12; i++) { const b = R() * 6.283, v = .25 + R() * .9; grille(x, y, Math.cos(b) * v, Math.sin(b) * v, .5 + R() * .9, .004 + R() * .010, R() < .4 ? BLANC : c, R() < .5 ? 1 : 0, { f:2.4 }); } }
  if (vole > .2 && z < .3) for (let i = (ch ? 1.7 + r * .25 : 1.3) * dt * 60; i > 0; i--) if (R() < i) { const e = R() * .05, v = .35 + R() * .8; grille(x - ux * e + (R() - .5) * .03, y - uy * e + (R() - .5) * .03, -ux * v + (R() - .5) * .22, -uy * v + (R() - .5) * .22, .45 + R() * .8, .0035 + R() * .0085, R() < .35 ? BLANC : c, R() < .35 ? 1 : 0, { f:1.1 }); }
  if (z > .02) for (let i = 2.6 * dt * 60; i > 0; i--) if (R() < i) { const b = R() * 6.283, d = .10 + R() * .35, v = .7 + R() * 1.7; grille(x + Math.cos(b) * d, y + Math.sin(b) * d, Math.cos(b) * v, Math.sin(b) * v, .22 + R() * .3, .0028 + R() * .003, R() < .5 ? BLANC : c, 0, { e:15, a:.8 }); }
  V.blanc.style.opacity = Math.max(1 - pas(0, .45, T), pas(T1.fin - .24, T1.fin - .01, T)); V.blanc.style.background = T < 1 ? "#070a1f" : "";
  poudre(dt, B); }

/* 2. l'ombre, puis l'éclat */
function revel(T, dt){
  const { A, B } = V, c = TEINTE[X.rang], [x, y] = S.ctr, r = S.ray || .4, or = X.rang > 4, E = T - T2.eclat, clair = c.map(v => mel(v, 1, .55));
  S.m = 1; S.col = c; S.ecl = E > 0 ? .35 + .65 * Math.exp(-E * 1.5) : .25 * borne(T / T2.eclat);
  /* les bulles qui se referment autour de l'ombre */
  for (const [s, d] of [[1.5, 1], [1.2, 1.2], [.62, 1.1], [1.05, .75]]) { const p = T / d; if (p < 1) { const e = 1 - Math.pow(1 - p, 2); A.met(4, x, y, r * s * e, r * s * e, 0, c, (p < .9 ? p / .9 : (1 - p) * 10) * .55); } }
  A.met(0, x, y, r * 2.1, r * 2.1, 0, c, E < 0 ? .62 * pas(0, .9, T) : .30 + .55 * Math.exp(-E * 2)); if (E < 0) A.met(0, x, y, r * 1.25, r * 1.25, 0, clair, .55 * pas(.15, 1.05, T));
  A.met(5, x, y, r * 2.9, r * 2.9, T * .05, clair, E < 0 ? .5 * pas(.3, 1.1, T) : (or ? .42 : .26) + .9 * Math.exp(-E * 1.7)); if (or && E > 0) A.met(5, x, y, r * 2.4, r * 2.4, 1 - T * .07, c, .30);
  if (E > 0) { for (const [s, d, a, co] of [[.75, .8, .9, clair], [1.5, 1.7, .55, BLANC], [2.1, 1.15, .7, c]]) { const p = E / d; if (p < 1) { const e = 1 - Math.pow(1 - p, 2.5), z = r * s * (.3 + e * 1.3); A.met(2, x, y, z, z, 0, co, a * (p < .25 ? p * 4 : (1 - p) / .75)); } }
    const p = E / .5; if (p < 1) { B.met(0, x, y, r * (1 + p * 1.2), r * (1 + p * 1.2), 0, clair, .95 * (1 - p) * (1 - p)); B.met(1, x, y, r * (1.2 + p), r * (.55 + p * .3), 0, BLANC, .8 * (1 - p)); } }
  if (E > 0 && !eclate) { eclate = true; SON.joue("eclat", X.rang); if (navigator.vibrate) try { navigator.vibrate(or ? [35, 40, 70] : 22); } catch (e) {}
    for (let i = 0; i < 40 + X.rang * 16; i++) { const b = R() * 6.283, v = .35 + R() * 1.35, d = r * (.2 + R() * .35); grille(x + Math.cos(b) * d, y + Math.sin(b) * d, Math.cos(b) * v, Math.sin(b) * v, .6 + R() * 1.1, .004 + R() * .013, R() < .35 ? BLANC : R() < .5 ? clair : c, R() < .55 ? 1 : 0, { f:2.6, p:.05 }); } }
  /* poussière d'étoiles, qui reste */
  if (R() < dt * (E > 0 ? or ? 22 : 13 : 7)) { const b = R() * 6.283, d = r * (.5 + R() * 1.1), W = V.d.clientWidth / V.d.clientHeight; grille(borne(x + Math.cos(b) * d * 1.3, -W / 2, W / 2), y + Math.sin(b) * d, (R() - .5) * .03, .015 + R() * .045, 1.6 + R() * 2.2, .0035 + R() * (or ? .012 : .008), R() < .5 ? clair : c, R() < .6 ? 1 : 0, { l:1, a:.85 }); }
  poudre(dt, B); }

/* relance dont la photo n'est pas encore là : la lumière se rassemble en attendant */
function attente(T, dt){ const c = TEINTE[X.rang], [x, y] = S.ctr, r = S.ray || .4, k = pas(0, .5, T) * (.8 + .2 * Math.sin(T * 6)); S.m = 1; S.col = c; S.ecl = .2 * k; V.A.met(0, x, y, r * 1.5, r * 1.5, 0, c, .5 * k); V.A.met(5, x, y, r * 2, r * 2, T * .4, c, .4 * k); V.B.met(1, x, y, r * .5, r * .5, T * .3, BLANC, .8 * k);
  if (R() < dt * 34) { const b = R() * 6.283, d = r * (.7 + R() * .6); grille(x + Math.cos(b) * d, y + Math.sin(b) * d, -Math.cos(b) * d * 1.3, -Math.sin(b) * d * 1.3, .7, .004 + R() * .006, c, R() < .5 ? 1 : 0, { l:1 }); } poudre(dt, V.B); }

/* l'ombre tombe : réglée ici plutôt qu'en CSS, qui préparerait une image quatre fois trop grande */
function tombe(T){ const k = Math.min(1, Math.max(0, T / .33)), e = 1 - Math.pow(1 - k, 3.4), a = V.art.style; if (k < 1 && !doux()) { a.transform = `translateY(${(-5 * (1 - e)).toFixed(2)}%) scale(${(4.2 - 3.2 * e).toFixed(4)})`; a.opacity = Math.min(1, .012 + k * 3); } else { X.tombe = true; a.transform = a.opacity = ""; } }

function image(now){
  raf = requestAnimationFrame(image); if (ph === 2) { if (X.pose) t0 = now; else if (!X.tombe) tombe((now - t0) / 1000); } if (V.B && !V.chaud) { av = now; if (ph === 1) { t0 = now; return; } } /* le ciel finit de se préparer : on reste dans le noir un instant */
  if (!V.B || !V.chaud || !V.A.ok || !V.B.ok) { suit(now); return; }
  const dt = Math.min(.05, Math.max(0, (now - av) / 1000)); av = now; let T = (now - t0) / 1000;
  if (ph === 1 && !X.sonne) { X.sonne = true; SON.joue("ciel", X.rang); }
  if (ph === 1) { /* photo pas encore arrivée : l'étoile continue de filer */ if (!X.pret && T > T1.plonge - .05) { t0 += now - t0 - (T1.plonge - .05) * 1000; T = T1.plonge - .05; }
    if (!X.plonge && T >= T1.plonge) { X.plonge = true; SON.joue("plonge", X.rang); }
    if (T >= T1.fin) { revele(false); T = 0; } }
  if (ph === 1) ciel(T, dt); else if (ph === 2) revel(T, dt); else if (ph === 3) attente(T, dt); else return;
  V.A.rend(now / 1000 % 3600, S); V.B.rend(now / 1000 % 3600);
  /* appareil lent : on allège le ciel, pas le reste */
  if (dt > 0 && ++vus > 12) { lents = lents * .92 + dt * 1000 * .08; if (vus > 40 && lents > 25 && q1 > .34) { q1 *= .72; vus = 0; lents = 0; taille(); } } }
function suit(now){ if (ph === 1) { if (!V.B) revele(true); } else if (ph === 2 && !eclate && now - t0 > T2.eclat * 1000) { eclate = true; SON.joue("eclat", X.rang); } }

function revele(saute){
  if (ph === 2) return; if (!X.pret && !X.rate) { X.attend = saute; V.d.classList.add("patiente"); return; }
  SON.chut(); ph = 2; eclate = false; t0 = av = performance.now(); if (saute) grains = []; texte(X); V.passer.hidden = true; V.croix.hidden = false;
  const d = V.d; d.classList.remove("ciel", "arrive", "patiente"); d.style.setProperty("--tt", CSS[X.rang]); d.dataset.rang = X.rang; habille(X); place(); d.classList.toggle("calme", doux()); void d.offsetWidth;
  V.blanc.style.transition = "none"; V.blanc.style.background = ""; V.blanc.style.opacity = X.complet && !saute ? 1 : .55;
  /* la photo et le texte sont d'abord dessinés derrière l'éclair, puis toutes les animations repartent de zéro : l'ombre tombe ensuite sans accroc */
  const moi = jeton, x = X; let k = 0, a = 0, d0 = 0; X.pose = true; d.classList.add("prete", "arrive"); V.art.style.opacity = .012;
  const vois = now => { if (moi !== jeton || ph !== 2) return; const l = a ? now - a : 99; a = now; d0 = d0 || now; k = l < 42 ? k + 1 : 0; /* trois images régulières de suite, et l'écran blanc couvre le reste */ if (doux() || now - d0 > 420 || (k > 2 && now - d0 > (saute ? 50 : 150))) { x.pose = false; d.classList.remove("prete"); if (d.getAnimations) for (const n of d.getAnimations({ subtree:true })) if (n.animationName) n.currentTime = 0; arrive(saute); } else requestAnimationFrame(vois); }; if (doux()) vois(0); else requestAnimationFrame(vois); }

function arrive(saute){ t0 = av = performance.now(); if (doux()) tombe(1);
  void V.blanc.offsetWidth; V.blanc.style.transition = "opacity .5s ease-out"; V.blanc.style.opacity = 0; if (doux()) { V.blanc.style.opacity = 0; t0 -= 4000; eclate = true; } else SON.joue("ombre", X.rang, X.complet && !saute);
  const b = V.dit.querySelector(".act .fort"); if (b) b.focus({ preventScroll:true }); }

/* la photo est prête quand elle est décodée ; au bout de 6 secondes, on fait sans */
function charge(x){ if (!x.src) return Promise.resolve(false); const L = [].concat(x.src); const un = u => new Promise((ok, ko) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => { x.img = u; if (!x.masque) x.forme = i.naturalWidth / i.naturalHeight; ok(true); }); i.onerror = ko; i.src = u; }); const tout = () => L.reduce((p, u) => p.catch(() => un(u)), Promise.reject()); return tout().catch(() => new Promise(r => setTimeout(r, 1300)).then(tout)).catch(() => false); /* refusée une fois (trop de demandes) : on redemande un peu après */ }
const pres = new Map(); const avance = x => { if (!x || !x.src) return; const k = [].concat(x.src)[0]; if (!pres.has(k)) pres.set(k, charge({ ...x }).then(ok => { if (!ok) pres.delete(k); return ok; })); };

function tire(x, o){
  monte(); O = o || {}; X = { ...x, pret:false, complet:!!O.complet && !doux() && !!V.B && V.A.ok }; const moi = ++jeton, d = V.d; SON.voix(); SON.chut();
  Promise.race([charge(X), new Promise(r => setTimeout(r, 6000, false))]).then(ok => { if (moi !== jeton) return; if (!ok) { X.masque = null; X.img = ""; X.by = ""; } X.pret = true; avance(O.suivant); if (V.d.classList.contains("patiente")) revele(X.attend); });
  if (d.hidden) { d.hidden = false; O.avant = document.activeElement; document.documentElement.style.overflow = "hidden"; taille(); } cancelAnimationFrame(raf); d.classList.remove("arrive", "prete", "patiente", "ciel"); d.style.setProperty("--tt", CSS[X.rang]); bruite = false; vus = 0; lents = 0;
  if (X.complet) { ph = 1; grains = []; vol[0] = R() * 6; vol[1] = R() * 6; S.met[2] = 0; t0 = av = performance.now(); d.classList.add("ciel"); V.dit.innerHTML = ""; V.art.innerHTML = ""; V.passer.hidden = false; V.croix.hidden = true; V.blanc.style.transition = "none"; V.blanc.style.opacity = 1; V.blanc.style.background = "#070a1f"; V.passer.focus({ preventScroll:true }); }
  else { ph = 3; t0 = av = performance.now(); V.passer.hidden = true; V.croix.hidden = false; if (!V.dit.innerHTML) { texte(X); } place(); revele(true); }
  raf = requestAnimationFrame(image); }
function ferme(){ if (!V || V.d.hidden) return; jeton++; ph = 0; cancelAnimationFrame(raf); grains = []; pres.clear(); SON.chut(); SON.dort(); const d = V.d; d.classList.add("part"); setTimeout(() => { d.classList.remove("part", "prete", "arrive", "ciel", "patiente"); d.hidden = true; V.dit.innerHTML = ""; V.art.innerHTML = ""; }, 240); if (![...document.querySelectorAll(".xov")].some(x => !x.hidden)) document.documentElement.style.overflow = ""; }

return { prepare:monte, tire, avance, ferme, ouvert:() => !!V && !V.d.hidden, _:{ SON, T1, T2, get ph(){ return ph; }, get q(){ return q1; } } };
})();
