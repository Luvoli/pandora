/* L'invocation de « Ce week-end ? » : le puits de nuages, l'étoile filante, l'ombre, puis la révélation.
   Voeu.prepare() ; Voeu.avance([fiches]) ; Voeu.tire(fiche, { complet, suivants:[fiches], actions:[[nom, texte, style, présent]], choisi(nom) }) ; Voeu.ferme()
   Les nuages sont des images calculées pour nous (voeu-*.webp), le reste est dessiné et joué par le code : rien ne vient d'un jeu. */
window.Voeu = (() => {
"use strict";
const doux = () => matchMedia("(prefers-reduced-motion:reduce)").matches, esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), pas = (a, b, x) => { x = borne((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mel = (a, b, k) => a + (b - a) * k, R = Math.random, PI = Math.PI;
/* une courbe douce qui passe par des points [temps, valeur, valeur…] */
const cle = (K, t) => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], p = K[i - 1] || a, n = K[i + 2] || b, d = b[0] - a[0], k = borne((t - a[0]) / d), k2 = k * k, k3 = k2 * k; return a.slice(1).map((v, j) => { j++; const m = (b[j] - p[j]) / ((b[0] - p[0]) || 1) * d, q = (n[j] - a[j]) / ((n[0] - a[0]) || 1) * d; return (2 * k3 - 3 * k2 + 1) * v + (k3 - 2 * k2 + k) * m + (3 * k2 - 2 * k3) * b[j] + (k3 - k2) * q; }); };
const lin = (K, t) => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1]; return mel(a[1], b[1], borne((t - a[0]) / (b[0] - a[0]))); };
/* bleu, violet, or : la couleur de l'étoile annonce la sortie avant qu'on la voie */
const TEINTE = { 3:[.26, .58, 1], 4:[.66, .30, 1], 5:[1, .62, .16] }, CLAIR = { 3:[.70, .93, 1], 4:[.96, .80, 1], 5:[1, .92, .66] }, CSS = { 3:"#8fc8ff", 4:"#d0a2ff", 5:"#ffd06b" };
const BLANC = [1, 1, 1], GLACE = [.24, .72, 1], CYAN = [.30, .93, 1], ROI = [.06, .24, 1];
/* les plans du ciel, en secondes : puits de nuages, étoile au-dessus de la mer, éclat, vol, ciel vide, chute */
const T1 = { passe:1.17, eclat:3.44, vide:4.52, chute:5.12, fin:5.87 };
/* l'ombre : elle rétrécit, les cristaux partent, puis tout s'éclaire (l'or se fait attendre un peu plus) */
const T2 = { brise:.22, eclat:1.08, or:1.42 }, ETOILES = .66, PAS_ET = .13;

/* ---------- dessin ---------- */
const VF = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
const FOND = `precision highp float;uniform vec2 res,vol,met;uniform vec3 col,haut,bas;uniform vec4 g;uniform float t,m,so,pe;uniform sampler2D bruit;
float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float b(vec2 p){return texture2D(bruit,p).r;}
float f(vec2 p){return b(p*.125)*.55+b(p*.27+.37)*.30+b(p*.61+.71)*.15;}
void main(){vec2 u=(gl_FragCoord.xy-.5*res)/res.y;vec3 c;vec2 d=u-met;float q=dot(d,d);
 if(m<.5){float h=clamp(u.y+.5,0.,1.);c=mix(bas,haut,smoothstep(0.,.92,h));
  float n=f(vec2(u.x*.55-u.y*.8,u.y*1.5+u.x*.5)*2.+vol*.15);c+=vec3(.05,.07,.26)*smoothstep(.48,.72,n)*h;
  c=mix(c,c*.55+col*.50,min(1.,g.x)*exp(-q*2.6)*.85);c+=col*g.x*.018/(q+.055);
  if(g.z>.01){float si=sin(pe),co=cos(pe);vec2 w=vec2(co*u.x+si*u.y,co*u.y-si*u.x);float y=g.y-w.y;
   if(y>0.){float z=.085/(y+.012);vec2 s=vec2(w.x*z*1.15,z*1.5)+vol;float a=f(s*2.2),e=f(s*5.1+a*1.4),k=smoothstep(.44,.66,a*.62+e*.44);
    vec3 o=mix(vec3(.20,.40,.80),vec3(.86,.94,1.),k);o=mix(o,vec3(.70,.86,1.),exp(-y*8.)*.80);o+=col*g.x*.16*exp(-d.x*d.x*2.);c=mix(c,o,g.z*smoothstep(0.,.010,y));}}
 }else{float s=b(vec2(u.x*.42,.31)),s2=b(vec2(u.x*1.45+.4,.77)),n=f(vec2(u.x*1.3+t*.01,u.y*.5)*2.4+3.);
  c=vec3(.150,.162,.235)*(.72+.52*s)*(.86+.28*s2);
  vec2 k=(u-vec2(-.06,.50))*vec2(1.5,1.7);c+=vec3(.34,.17,.09)*exp(-dot(k,k)*5.5)*.55;c+=vec3(.12,.08,.14)*smoothstep(.46,.76,n)*.7;c*=so;
  float r=length(d*vec2(1.,1.06));c=mix(c,col*.86,min(.94,g.w*1.02)*exp(-r*r*7.5));c+=col*g.w*(.30*exp(-r*r*2.3)+.20*smoothstep(.0,-.62,u.y));
  c*=1.-.38*smoothstep(.5,1.25,length(u*vec2(.78,1.)));}
 gl_FragColor=vec4(c+(h2(gl_FragCoord.xy+t)-.5)/160.,1.);}`;
/* une image : nuages, ou la sortie elle-même ; br = voile de couleur, fo = bords qui se fondent */
const VQ = "attribute vec2 a,b;uniform float asp;varying vec2 v;void main(){v=b;gl_Position=vec4(a.x/asp*2.,a.y*2.,0.,1.);}";
const QUAD = `precision mediump float;varying vec2 v;uniform sampler2D im;uniform vec4 br;uniform vec2 fo;uniform float al,lu;
void main(){vec4 c=texture2D(im,v);float a=al;if(fo.x>0.)a*=smoothstep(0.,fo.x,v.x)*smoothstep(0.,fo.x,1.-v.x)*smoothstep(0.,fo.y,1.-v.y);gl_FragColor=vec4(min(c.rgb*lu,c.a)*(1.-br.a)+br.rgb*br.a*c.a,c.a)*a;}`;
/* les « lutins » : lueur 0, étoile 1, anneau 2, traînée 3, bulle 4, rayons 5, cristal 6, arc-en-ciel 7, bord du puits 8, aplat 9, éclat horizontal 10, flammes 11 */
const VL = "attribute vec2 a,b;attribute vec4 c;attribute vec3 d;uniform float asp;varying vec2 v;varying vec4 k;varying vec3 y;void main(){v=b;k=c;y=d;gl_Position=vec4(a.x/asp*2.,a.y*2.,0.,1.);}";
const LUTIN = `precision highp float;varying vec2 v;varying vec4 k;varying vec3 y;uniform float t;uniform sampler2D bruit;
float b(vec2 p){return texture2D(bruit,p).r;}
void main(){float a=0.,r=length(v),g=y.x;vec3 c=k.rgb;
 if(g<.5)a=(exp(-r*r*5.5)-.004)*smoothstep(1.,.7,r);
 else if(g<1.5){vec2 p=abs(v);a=.010/(p.x*p.y*7.+r*r*r*.55+.010);a=min(1.,a*a*1.3+exp(-r*r*70.))*smoothstep(1.,.35,r);}
 else if(g<2.5){float e=.90-r;a=smoothstep(.09,.0,abs(e))*.8+.30*smoothstep(.40,.0,e)*step(0.,e);a*=smoothstep(1.,.95,r);}
 else if(g<3.5){float x=v.x*.5+.5,l=mix(.96,.085,pow(x,.62)),e=v.y/l,q=e*e,n=b(vec2(x*.50-t*1.15+y.z,e*.21+y.z*3.1)),m=b(vec2(x*1.5-t*2.6+y.z,e*.55+y.z)),o=exp(-q*30.)*step(y.z,1.);
  a=exp(-q*3.4)*(.20+1.05*smoothstep(.34,.80,n)+.35*smoothstep(.55,.85,m))+o*1.2;a*=smoothstep(0.,.22,x)*smoothstep(1.,.985,x)*(.45+.55*x);c=mix(c,vec3(1.),min(1.,o*.85*(.35+.65*x)));}
 else if(g<4.5)a=(.10+.55*pow(r,5.))*smoothstep(1.,.985,r);
 else if(g<5.5){float n=atan(v.y,v.x);a=pow(.5+.5*sin(n*7.+sin(n*3.+t*.2)*1.4),3.)*.7+pow(.5+.5*sin(n*13.-t*.22),6.)*.6;a*=exp(-r*2.3)*smoothstep(1.,.55,r)*smoothstep(.0,.16,r);}
 else if(g<6.5){float p=.10+.5*(y.z-.5),w=(v.x<p?(v.x+1.)/(p+1.):(1.-v.x)/(1.-p))*.94,z=w-abs(v.y);z-=.20*step(.55,y.z)*step(.12,v.y)*smoothstep(-.1,.0,v.x)*step(v.x,.35);a=smoothstep(0.,.09,z);
  float fa=v.y>.16*sin(v.x*3.+y.z*9.)?1.:.0;c=mix(c,vec3(1.),clamp(.18+.42*fa+.45*smoothstep(-.6,.9,v.x)*(y.z*.6+.4)+.5*smoothstep(.12,.0,z),0.,1.)*.86);}
 else if(g<7.5){float q=(r-.86)/.105,n=atan(v.y,v.x)-.62;a=max(0.,1.-q*q)*(pow(max(0.,cos(n)),7.)+pow(max(0.,-cos(n)),7.)*.75);float h=(1.-q)*.5*.74*6.;c=clamp(abs(mod(h+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.)*.9+.12;}
 else if(g<8.5){float n=atan(v.y,v.x)/6.28318,s=b(vec2(n*4.+log(r+.02)*.55+t*.035,.33+r*.10)),s2=b(vec2(n*9.+log(r+.02)*1.1+t*.06,.71)),e=.545+.30*(s-.5)+.16*(s2-.5);a=smoothstep(e-.055,e+.085,r)*smoothstep(1.,.74,r);c=mix(c,vec3(1.),smoothstep(e-.02,e+.20,r)*.8);}
 else if(g<9.5)a=1.;
 else if(g<10.5)a=(exp(-v.y*v.y*26.)*.75+exp(-v.y*v.y*3.5)*.22)*pow(1.-abs(v.x),2.6);
 else{float n=atan(v.y,v.x)/6.28318,s=b(vec2(n*5.+y.z,r*.20-t*.55)),s2=b(vec2(n*14.,r*.36-t*.95));a=smoothstep(.34,.78,s*.62+s2*.46)*exp(-pow((r-.52)/.23,2.))*1.35*smoothstep(1.,.84,r);c=mix(c,vec3(1.),a*a*.35);}
 a*=k.a;gl_FragColor=vec4(c*a,y.y*a);}`;

/* du bruit doux qui se répète sans couture : filaments, vagues, reflets */
function grain(){ const N = 256, o = new Uint8Array(N * N * 4), gr = n => { const g = Float32Array.from({ length:n * n }, R); return (x, y) => { x = x / N * n; y = y / N * n; const i = x | 0, j = y | 0, s = z => z * z * (3 - 2 * z), a = s(x - i), b = s(y - j), G = (p, q) => g[(q % n) * n + p % n]; return mel(mel(G(i, j), G(i + 1, j), a), mel(G(i, j + 1), G(i + 1, j + 1), a), b); }; };
  const a = gr(32), b = gr(64); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (y * N + x) * 4; o[k] = o[k + 1] = o[k + 2] = 255 * (a(x, y) * .74 + b(x, y) * .26); o[k + 3] = 255; } return [N, o]; }

function toile(cv){
  const gl = cv.getContext("webgl", { alpha:false, antialias:false, depth:false, stencil:false, powerPreference:"high-performance" }); if (!gl) return null;
  const par = gl.getExtension("KHR_parallel_shader_compile"), prog = (v, f) => { const p = gl.createProgram(); for (const [ty, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(ty); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); } gl.linkProgram(p); let U = null; const at = {};
    return { p, get U(){ if (!U) { U = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name; U[k] = gl.getUniformLocation(p, k); } } return U; }, a:k => k in at ? at[k] : at[k] = gl.getAttribLocation(p, k), fait:() => !par || gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR), bon:() => gl.isContextLost() || gl.getProgramParameter(p, gl.LINK_STATUS) }; };
  let F, Q, L, tri, vq, vb, ib, br, temps = 0, vie = 0; const MAX = 460, N = 11, D = new Float32Array(MAX * 4 * N), dq = new Float32Array(16);
  const regle = rep => { for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, rep], [gl.TEXTURE_WRAP_T, rep]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
  const monte = () => { vie++; F = prog(VF, FOND); Q = prog(VQ, QUAD); L = prog(VL, LUTIN); tri = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tri); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); vq = gl.createBuffer(); vb = gl.createBuffer();
    ib = gl.createBuffer(); const I = new Uint16Array(MAX * 6); for (let i = 0; i < MAX; i++) I.set([0, 1, 2, 2, 1, 3].map(z => z + i * 4), i * 6); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW);
    const [n, o] = grain(); br = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, br); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, o); regle(gl.REPEAT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); };
  monte(); cv.addEventListener("webglcontextlost", e => e.preventDefault()); cv.addEventListener("webglcontextrestored", monte);
  let n = 0, asp = 1; const tab = (p, L, pasOct) => { let o = 0; for (const [k, s] of L) { const a = p.a(k); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, s, gl.FLOAT, false, pasOct, o * 4); o += s; } };
  const G = { get ok(){ return !gl.isContextLost(); }, get vie(){ return vie; }, fait:() => F.fait() && Q.fait() && L.fait(), bon:() => F.bon() && Q.bon() && L.bon(),
    taille(w, h, k){ const a = Math.max(2, Math.round(w * k)), b = Math.max(2, Math.round(h * k)); asp = w / h; if (cv.width !== a || cv.height !== b) { cv.width = a; cv.height = b; } gl.viewport(0, 0, a, b); },
    texture(src){ const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); regle(gl.CLAMP_TO_EDGE); return { x, vie, w:src.naturalWidth || src.width, h:src.naturalHeight || src.height }; },
    jette(z){ if (z && z.vie === vie) gl.deleteTexture(z.x); },
    temps(x){ temps = x; },
    fond(S){ n = 0; const U = F.U; gl.disable(gl.BLEND); gl.useProgram(F.p); gl.uniform1i(U.bruit, 0); gl.uniform2f(U.res, cv.width, cv.height); gl.uniform2f(U.vol, ...S.vol); gl.uniform2f(U.met, ...S.met); gl.uniform3f(U.col, ...S.col); gl.uniform3f(U.haut, ...S.haut); gl.uniform3f(U.bas, ...S.bas); gl.uniform4f(U.g, ...S.g); gl.uniform1f(U.t, temps); gl.uniform1f(U.m, S.m); gl.uniform1f(U.so, S.so); gl.uniform1f(U.pe, S.pe); gl.bindBuffer(gl.ARRAY_BUFFER, tri); tab(F, [["a", 2]], 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.BLEND); },
    /* une image : centre, demi-largeur, demi-hauteur, angle (unité : la hauteur de l'écran) */
    image(z, x, y, w, h, an, o = {}){ if (!z || z.vie !== vie || o.al <= .002) return; G.vide(); if (o.net) { const l = cv.width / asp, H = cv.height, a = Math.abs(w * 2 * l - z.w) < 3 ? z.w : Math.round(w * 2 * l), b = Math.abs(h * 2 * H - z.h) < 3 ? z.h : Math.round(h * 2 * H); x = (Math.round((x + asp / 2) * l - a / 2) + a / 2) / l - asp / 2; y = .5 - (Math.round((.5 - y) * H - b / 2) + b / 2) / H; w = a / 2 / l; h = b / 2 / H; } const c = Math.cos(an), s = Math.sin(an), U = Q.U; for (let i = 0; i < 4; i++) { const X = (i & 1 ? 1 : -1) * w, Y = (i & 2 ? 1 : -1) * h; dq.set([x + X * c - Y * s, y + X * s + Y * c, i & 1 ? 1 : 0, i & 2 ? 0 : 1], i * 4); }
      gl.useProgram(Q.p); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, z.x); gl.uniform1i(U.im, 1); gl.uniform1f(U.asp, asp); gl.uniform4f(U.br, ...(o.br || [0, 0, 0, 0])); gl.uniform2f(U.fo, ...(o.fo || [0, 0])); gl.uniform1f(U.al, o.al == null ? 1 : o.al); gl.uniform1f(U.lu, o.lu || 1); gl.bindBuffer(gl.ARRAY_BUFFER, vq); gl.bufferData(gl.ARRAY_BUFFER, dq, gl.DYNAMIC_DRAW); tab(Q, [["a", 2], ["b", 2]], 16); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); },
    /* un lutin : genre, centre, demi-largeur, demi-hauteur, angle, couleur, force, opacité (0 = lumière qui s'ajoute), hasard */
    met(ty, x, y, w, h, an, c, a, op = 0, gr = .5){ if (a <= .002) return; if (n >= MAX) G.vide(); const co = Math.cos(an), si = Math.sin(an); let k = n++ * 4 * N; for (let i = 0; i < 4; i++) { const u = i & 1 ? 1 : -1, v = i & 2 ? 1 : -1, X = u * w, Y = v * h; D[k++] = x + X * co - Y * si; D[k++] = y + X * si + Y * co; D[k++] = u; D[k++] = v; D[k++] = c[0]; D[k++] = c[1]; D[k++] = c[2]; D[k++] = a; D[k++] = ty; D[k++] = op; D[k++] = gr; } },
    voile(c, a){ G.met(9, 0, 0, asp / 2 + .1, .6, 0, c, borne(a), 1); },
    vide(){ if (!n) return; const k = n; n = 0; gl.useProgram(L.p); gl.uniform1i(L.U.bruit, 0); gl.uniform1f(L.U.asp, asp); gl.uniform1f(L.U.t, temps); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, D.subarray(0, k * 4 * N), gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); tab(L, [["a", 2], ["b", 2], ["c", 4], ["d", 3]], N * 4); gl.drawElements(gl.TRIANGLES, k * 6, gl.UNSIGNED_SHORT, 0); } };
  return G; }

/* ---------- sons : grand vent, verre, coup sourd ; fabriqués à l'avance, hors de l'animation, pour ne jamais la ralentir ---------- */
const SON = (() => {
  let C = null, S = null, voies = [], dodo = 0, file = Promise.resolve(), num = 0; const B = {}, DUREE = { ciel:7.4, ombre:2.6, eclat:4.6 }, K = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const hz = k => 440 * Math.pow(2, (k - 69) / 12);
  function table(c){ const sr = c.sampleRate, m = c.createGain(), r = c.createConvolver(), s = c.createGain(), w = c.createBuffer(1, sr * 3, sr), d = w.getChannelData(0), ro = c.createBuffer(1, sr * 3, sr), e = ro.getChannelData(0); let a = 0, b = 0, z = 0;
    for (let i = 0; i < d.length; i++) { const x = R() * 2 - 1; d[i] = x; a = .997 * a + x * .030; b = .96 * b + x * .10; z = .60 * z + x * .22; e[i] = (a + b + z) * 1.5; }
    const l = Math.floor(sr * 3.4), q = c.createBuffer(2, l, sr); for (let i = 0; i < 2; i++) { const g = q.getChannelData(i); let y = 0; for (let j = 0; j < l; j++) { const x = j / l; y += ((R() * 2 - 1) - y) * mel(.85, .16, Math.sqrt(x)); g[j] = y * Math.pow(1 - x, 2.6) * Math.min(1, j / 500); } } r.buffer = q; s.gain.value = .60; r.connect(s); s.connect(m); m.connect(c.destination); return { c, m, r, w, ro }; }
  /* une courbe [[temps, valeur]…] posée sur un réglage */
  const suit = (p, L) => { p.setValueAtTime(Math.max(1e-4, L[0][1]), Math.max(0, L[0][0])); for (const [t, v] of L.slice(1)) p.exponentialRampToValueAtTime(Math.max(1e-4, v), t); };
  const sort = (g, n, x, mouille) => { let o = n; if (x && g.c.createStereoPanner) { o = g.c.createStereoPanner(); o.pan.value = borne(x, -1, 1); n.connect(o); } o.connect(g.m); if (mouille) { const s = g.c.createGain(); s.gain.value = mouille; o.connect(s); s.connect(g.r); } };
  /* souffle : bruit filtré, volume et hauteur qui bougent */
  const vent = (g, ty, vol, fr, Q = .7, x = 0, mouille = .3, rose = true) => { const s = g.c.createBufferSource(), l = g.c.createBiquadFilter(), e = g.c.createGain(), t0 = vol[0][0], t1 = vol[vol.length - 1][0]; if (ty === "highpass") vol = vol.map(([t, v]) => [t, v * 2.3]); s.buffer = rose ? g.ro : g.w; s.loop = true; l.type = ty; l.Q.value = Q; suit(l.frequency, fr); suit(e.gain, vol); s.connect(l); l.connect(e); sort(g, e, x, mouille); s.start(Math.max(0, t0), R() * 2); s.stop(t1 + .02); };
  const onde = (g, ty, f, vol, x = 0, mouille = .5, de = 0) => { const o = g.c.createOscillator(), e = g.c.createGain(); o.type = ty; if (Array.isArray(f)) suit(o.frequency, f); else o.frequency.value = f; o.detune.value = de; suit(e.gain, vol); o.connect(e); sort(g, e, x, mouille); o.start(Math.max(0, vol[0][0])); o.stop(vol[vol.length - 1][0] + .02); };
  /* un éclat de cristal : des harmoniques « fausses », comme du verre qu'on frôle */
  const NOTES = [86, 88, 90, 93, 95, 98, 100, 102, 105, 107];
  const cristal = (g, t, k, a, d = .5, x = (R() - .5) * 1.5) => { const f = hz(k) * (1 + (R() - .5) * .006); a *= 2.1; for (const [m, n, l] of [[1, 1, 1], [2.756, .42, .5], [5.40, .20, .26]]) if (f * m < 15000) onde(g, "sine", f * m, [[t, 1e-4], [t + .004, a * n], [t + .004 + d * l, 1e-4]], x, .95); };
  const verre = (g, t, n, etale, a, bas = 0) => { for (let i = 0; i < n; i++) { const u = t + etale * Math.pow(R(), 1.7); cristal(g, u, NOTES[Math.min(9, bas + Math.floor(R() * (10 - bas)))] + (R() < .25 ? 12 : 0), a * (.35 + .65 * R()), .10 + R() * .42); if (R() < .6) vent(g, "bandpass", [[u, 1e-4], [u + .004, a * 1.5], [u + .03 + R() * .05, 1e-4]], [[u, 5200 + R() * 5500], [u + .1, 4200]], 2.4, (R() - .5) * 1.6, .25, false); } };
  const boum = (g, t, a, f0, f1, d) => { a *= .74; onde(g, "sine", [[t, f0], [t + d * .55, f1], [t + d, f1 * .9]], [[t, 1e-4], [t + .006, a], [t + d * .35, a * .45], [t + d, 1e-4]], 0, .10); onde(g, "triangle", [[t, f0 * 1.9], [t + .16, f1 * 1.4]], [[t, 1e-4], [t + .004, a * .45], [t + .20, 1e-4]], 0, .12); vent(g, "lowpass", [[t, 1e-4], [t + .008, a * 1.15], [t + d * .30, a * .30], [t + d, 1e-4]], [[t, 1500], [t + d * .6, 130]], .5, 0, .30); };
  /* nappe : un accord lointain, presque un chœur */
  const nappe = (g, L, vol, fr, a) => { for (const k of L) for (const [de, x] of [[-7, -.5], [6, .5]]) { const o = g.c.createOscillator(), l = g.c.createBiquadFilter(), e = g.c.createGain(); o.type = "sawtooth"; o.frequency.value = hz(k); o.detune.value = de + (R() - .5) * 3; l.type = "lowpass"; l.Q.value = .3; suit(l.frequency, fr); suit(e.gain, vol.map(([t, v]) => [t, v * a])); o.connect(l); l.connect(e); sort(g, e, x, .8); o.start(vol[0][0]); o.stop(vol[vol.length - 1][0] + .02); } };
  const ACC = { 3:[50, 57, 62], 4:[47, 54, 59, 62, 66], 5:[50, 57, 62, 66, 69, 76] }, TIN = { 3:[86, 93, 98], 4:[83, 90, 95, 98, 102], 5:[86, 90, 93, 98, 102, 105, 110] };
  const M = {
    /* 5,9 secondes : le vent dans le puits, l'étoile qui frôle l'oreille, le calme, la montée, l'éclat, le vol, la chute */
    ciel(g, r){ const or = r > 4, z = T1.eclat, k = r === 3 ? .72 : r === 4 ? .88 : 1;
      vent(g, "lowpass", [[0, .05], [.07, .85], [.45, .62], [.95, .62], [1.25, .38], [2, .32], [2.8, .20], [3.2, .40], [z, .9], [3.8, .62], [4.4, .34], [5, .32], [5.6, .55], [5.86, .85], [6.3, .12], [7.2, 1e-4]], [[0, 1700], [.6, 900], [1.1, 1500], [1.5, 1100], [2.4, 420], [3, 260], [z, 900], [4.2, 520], [5, 380], [5.8, 1500], [6.6, 200]], .5, 0, .35);
      vent(g, "bandpass", [[0, .02], [.06, .34], [.7, .16], [1.05, .30], [2.2, .05], [3.1, .04], [z, .20], [4.4, .10], [5.1, .06], [5.84, .30], [6.2, 1e-4]], [[0, 2600], [.8, 1300], [1.2, 2400], [2.4, 800], [3.4, 1100], [4.4, 900], [5.8, 2800]], .6, .3, .4);
      onde(g, "sine", [[0, 55], [1.2, 49], [2.6, 44], [z, 58], [4.6, 46], [5.8, 62]], [[0, .02], [.2, .20], [1.2, .16], [2.6, .12], [z, .26], [4.6, .13], [5.8, .26], [6.2, 1e-4]], 0, 0);
      /* elle passe tout près */
      vent(g, "bandpass", [[.78, 1e-4], [1.18, .72], [1.36, .80], [1.75, .22], [2.5, 1e-4]], [[.78, 900], [1.24, 5200], [1.45, 4300], [2.4, 420]], .9, -.45, .35, false); vent(g, "highpass", [[.95, 1e-4], [1.24, .40], [1.42, .34], [1.85, .06], [2.2, 1e-4]], [[.95, 4200], [1.3, 6200], [2.2, 3600]], .6, .4, .3, false);
      onde(g, "sine", [[.85, 420], [1.22, 1250], [1.5, 700], [2.2, 240]], [[.85, 1e-4], [1.24, .055], [1.6, .03], [2.2, 1e-4]], -.3, .7); verre(g, 1.16, 24, .75, .050, 3); verre(g, 1.7, 9, 1.1, .024, 5);
      /* le calme, puis la couleur qui monte */
      nappe(g, ACC[r], [[2.1, 1e-4], [2.7, .25], [z - .05, 1], [z + .5, .75], [4.8, .22], [5.8, .55], [6.8, 1e-4]], [[2.1, 260], [z, or ? 2300 : 1500], [4.8, 520], [5.8, 1500], [6.8, 300]], or ? .020 : .017);
      if (r > 3) { TIN[r].forEach((n, i) => cristal(g, 2.5 + i * (or ? .115 : .14), n - 12, .040 * k, 1.1)); verre(g, 2.95, or ? 14 : 7, .5, .026, 4); } else cristal(g, 2.95, 93, .035, 1.2);
      vent(g, "highpass", [[2.75, 1e-4], [z - .02, .15 * k], [z, 1e-4]], [[2.75, 7500], [z, 3200]], .6, 0, .5, false);
      /* l'éclat, puis le vol */
      boum(g, z, .95 * k, 118, 33, 1.5); vent(g, "highpass", [[z, 1e-4], [z + .012, .34 * k], [z + .25, .10], [z + 1.1, 1e-4]], [[z, 2400], [z + .9, 6200]], .5, 0, .5, false); verre(g, z, or ? 34 : 22, .95, .058 * k, 2); if (r > 3) TIN[r].forEach((n, i) => cristal(g, z + .03 + i * .03, n, .034, 1.6));
      vent(g, "bandpass", [[z + .2, .10], [3.95, .34], [4.35, .20], [4.7, 1e-4]], [[z + .2, 700], [4.0, 1500], [4.7, 480]], .9, .5, .4);
      /* les petites sœurs, puis la chute */
      (or ? [4.52, 4.63, 4.74, 4.88] : r > 3 ? [4.55, 4.75] : []).forEach((t, i) => { vent(g, "bandpass", [[t, 1e-4], [t + .10, .13], [t + .42, 1e-4]], [[t, 3600], [t + .42, 700]], 1.6, i % 2 ? .6 : -.6, .5, false); cristal(g, t + .03, 98 - i * 3, .022, .5); });
      vent(g, "bandpass", [[5.02, 1e-4], [5.5, .22], [5.85, .85], [5.95, .16], [6.6, 1e-4]], [[5.02, 380], [5.84, 4600], [6.6, 900]], .8, 0, .5, false); onde(g, "sine", [[5.05, 170], [5.85, 860]], [[5.05, 1e-4], [5.82, .07], [5.9, 1e-4]], 0, .6); vent(g, "highpass", [[5.3, 1e-4], [5.86, .26], [5.9, .06], [6.5, 1e-4]], [[5.3, 7000], [5.86, 3000], [6.5, 6000]], .5, 0, .6, false);
      boum(g, T1.fin, .55 * k, 96, 34, 1.1); },
    /* l'ombre arrive d'un coup, les cristaux éclatent autour */
    ombre(g, r){ const or = r > 4, te = or ? T2.or : T2.eclat, b = T2.brise;
      vent(g, "bandpass", [[0, .30], [.05, .52], [b, .16], [b + .12, 1e-4]], [[0, 3600], [b, 520]], .8, 0, .25, false); boum(g, b - .02, .50, 132, 46, .55);
      vent(g, "highpass", [[b - .04, 1e-4], [b + .015, .36], [b + .22, .14], [b + .85, 1e-4]], [[b - .04, 2600], [b + .7, 5600]], .5, 0, .45, false); verre(g, b, 26, .60, .060, 3); vent(g, "lowpass", [[b, 1e-4], [b + .05, .5], [b + .5, .22], [te, .14], [te + .1, 1e-4]], [[b, 900], [te, 300]], .5, 0, .3);
      /* et ça monte… */
      vent(g, "bandpass", [[b + .3, 1e-4], [te - .03, or ? .34 : .20], [te, 1e-4]], [[b + .3, 500], [te, or ? 5200 : 3800]], 1.1, 0, .4, false); if (r > 3) nappe(g, ACC[r].slice(0, 4), [[.35, 1e-4], [te - .02, 1], [te + .25, 1e-4]], [[.35, 240], [te, 2000]], or ? .017 : .012); if (or) [0, .16, .32, .46, .58, .69, .78].forEach((t, i) => cristal(g, .50 + t, 81 + [0, 2, 5, 9, 12, 14, 17][i], .030, .8)); },
    /* boum, ça apparaît ; puis une note de cristal par étoile */
    eclat(g, r){ const or = r > 4, k = r === 3 ? .62 : r === 4 ? .82 : 1; boum(g, 0, .85 * k, 128, 35, or ? 1.6 : 1.0); vent(g, "highpass", [[0, .02], [.012, .40 * k], [.18, .13 * k], [or ? 1.3 : .8, 1e-4]], [[0, 2100], [.8, 6600]], .5, 0, .5, false); verre(g, 0, or ? 34 : 20, or ? .9 : .5, .056 * k, 3);
      TIN[r].forEach((n, i) => cristal(g, .008 + i * .018, n, .072 * k, or ? 2.4 : 1.7)); nappe(g, ACC[r].map(n => n + (or ? 0 : 12)), [[0, .02], [.05, 1], [.7, .55], [or ? 3.6 : 2.2, 1e-4]], [[0, 3400], [1.2, 1300], [3.6, 340]], or ? .034 : .020); if (or) { [98, 102, 105, 107, 110, 107, 114].forEach((n, i) => cristal(g, .34 + i * .085, n, .026, .9)); vent(g, "highpass", [[.1, 1e-4], [.6, .05], [2.4, 1e-4]], [[.1, 7000], [2.4, 9000]], .5, 0, .8, false); }
      for (let i = 0; i < r; i++) { cristal(g, ETOILES + i * PAS_ET, [93, 95, 98, 100, 105][i], .10, 1.0, (i - r / 2) * .15); vent(g, "highpass", [[ETOILES + i * PAS_ET, 1e-4], [ETOILES + i * PAS_ET + .005, .05], [ETOILES + i * PAS_ET + .09, 1e-4]], [[0, 6000], [4, 6000]], .5, 0, .4, false); } } };
  const muet = () => { try { return localStorage.getItem("pandora:voeu-muet") === "1"; } catch (e) { return false; } };
  /* un son = un calcul fait hors ligne par le navigateur, une seule fois */
  const rend = (nom, r, sr = 44100) => { const c = new K(2, Math.ceil(sr * DUREE[nom]), sr), g = table(c); g.m.gain.value = .5; M[nom](g, r); return new Promise((ok, ko) => { c.oncomplete = e => ok(e.renderedBuffer); const p = c.startRendering(); if (p && p.catch) p.then(ok, ko); }).then(b => { let m = 0; for (let i = 0; i < 2; i++) { const d = b.getChannelData(i); for (let j = 0; j < d.length; j++) { const x = Math.abs(d[j]); if (x > m) m = x; } } b.gain = NIV[nom] / Math.max(.05, m); return b; }); };
  const NIV = { ciel:.74, ombre:.56, eclat:.72 };
  const fab = (nom, r) => B[nom + r] || (B[nom + r] = file = file.then(() => rend(nom, r)).catch(() => null));
  return { M, rend, muet, prepare(L = []){ if (muet() || !K) return; for (const r of [...L, 4, 5, 3]) for (const k of ["ciel", "ombre", "eclat"]) fab(k, r); }, get prets(){ return file; },
    regle:x => { try { x ? localStorage.setItem("pandora:voeu-muet", "1") : localStorage.removeItem("pandora:voeu-muet"); } catch (e) {} if (x) SON.chut(); else SON.prepare(); },
    /* dans un toucher, sinon le navigateur refuse */
    voix(){ clearTimeout(dodo); if (muet()) return; const A = window.AudioContext || window.webkitAudioContext; if (!A || !K) return; try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; if (!C) { C = new A(); S = C.createDynamicsCompressor(); S.threshold.value = -9; S.ratio.value = 6; S.attack.value = .003; S.release.value = .2; S.connect(C.destination); } if (C.state !== "running") C.resume().catch(() => {}); } catch (e) { C = null; } },
    /* depuis = le moment (performance.now) où ce son aurait dû partir : s'il est prêt en retard, il prend le train en marche */
    joue(nom, r, depuis = performance.now()){ if (!C || muet()) return; const n = num, q = fab(nom, r), va = b => { if (!b || !C || n !== num || muet() || C.state !== "running") return; const s = C.createBufferSource(), g = C.createGain(), d = (performance.now() - depuis) / 1000; if (d > b.duration - .1) return; s.buffer = b; g.gain.value = b.gain; s.connect(g); g.connect(S); s.start(0, Math.max(0, d < .03 ? 0 : d)); voies.push(g); s.onended = () => { g.disconnect(); voies = voies.filter(v => v !== g); }; }; q.then(b => C && C.state !== "running" ? C.resume().then(() => va(b), () => {}) : va(b)); },
    chut(d = .05){ num++; if (!C) return; for (const g of voies) { g.gain.cancelScheduledValues(C.currentTime); g.gain.setTargetAtTime(0, C.currentTime, d); setTimeout(() => g.disconnect(), 700); } voies = []; },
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
/* ph : 0 fermé, 1 le ciel, 2 la révélation, 3 on attend la photo */
let V = null, X = null, O = {}, ph = 0, t0 = 0, av = 0, raf = 0, grains = [], brise = false, eclate = false, tE = 0, clic = -1e4, q1 = 1, lents = 0, vus = 0, avant = 0, fixe = false, repos = false, refaire = false, perdu = false, souffle = 30, jeton = 0, cache = 0;
const S = { vol:[0, 0], met:[0, 0], col:[1, 1, 1], haut:[0, 0, 0], bas:[0, 0, 0], g:[0, 0, 0, 0], m:0, so:1, pe:0, art:{ x:0, y:0, w:.4, h:.3 }, ray:.4 };
const DECORS = ["puits", "bancs", "bande"], im = {};

function monte(){
  if (V) return V; const d = document.createElement("div"); d.id = "voeu"; d.hidden = true; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", "Tirage au sort");
  d.innerHTML = `<canvas class="scene"></canvas><div class="art" aria-hidden="true"></div><section class="dit" aria-live="polite"></section><div class="act"></div><p class="cred"></p>
    <div class="coin"><button type="button" class="vb passer" data-v="passer">Passer<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 5 7 7-7 7M13 5l7 7-7 7"/></svg></button><button type="button" class="vb son" aria-pressed="false"></button><button type="button" class="vb croix" data-v="croix" aria-label="Fermer">×</button></div>`;
  document.body.appendChild(d); const $ = s => d.querySelector(s); V = { d, art:$(".art"), dit:$(".dit"), act:$(".act"), cred:$(".cred"), son:$(".son"), passer:$(".passer"), croix:$(".croix"), G:null };
  try { V.G = toile($(".scene")); } catch (e) { V.G = null; console.warn("invocation sans 3D", e); }
  /* tout est préparé avant le premier tirage : programmes, nuages, sons */
  let essais = 0; const chauffe = () => { if (!V.G || V.chaud) return; if (!V.G.fait() && essais++ < 200) { setTimeout(chauffe, 50); return; } if (!V.G.bon()) { V.G = null; d.classList.add("plat"); return; }
    if (d.hidden) V.G.taille(64, 36, 1); V.G.temps(0); V.G.fond({ ...S, m:0 }); V.G.met(0, 0, 0, .1, .1, 0, BLANC, 1); V.G.vide(); V.chaud = true; if (!d.hidden) taille(); }; setTimeout(chauffe, 30);
  if (V.G) V.decors = Promise.all(DECORS.map(n => new Promise(ok => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => setTimeout(() => { try { im[n] = { i, z:V.G && V.G.texture(i) }; } catch (e) {} ok(); }, 20)); i.onerror = ok; i.src = "./voeu-" + n + ".webp"; }))).then(() => { V.nuages = true; });
  d.classList.toggle("plat", !V.G);
  const hp = () => { const m = SON.muet(); V.son.setAttribute("aria-pressed", m); V.son.setAttribute("aria-label", m ? "Remettre le son" : "Couper le son"); V.son.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 19V5L7.500 9.500z"/><path d="${m ? "m16 9.500 5 5M21 9.500l-5 5" : "M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"}"/></svg>`; }; hp();
  V.son.onclick = e => { e.stopPropagation(); SON.regle(!SON.muet()); if (!SON.muet()) SON.voix(); hp(); };
  d.addEventListener("click", touche);
  d.addEventListener("keydown", e => { if (e.key !== "Tab") return; const L = [...d.querySelectorAll("button")].filter(b => b.offsetParent && getComputedStyle(b).visibility !== "hidden"); if (!L.length) return; const i = L.indexOf(document.activeElement), k = e.shiftKey ? (i <= 0 ? L.length - 1 : i - 1) : (i + 1) % L.length; e.preventDefault(); L[k].focus(); });
  addEventListener("resize", () => { if (!d.hidden) { taille(); place(); } });
  document.addEventListener("visibilitychange", () => { if (d.hidden) return; if (document.hidden) { cache = performance.now(); SON.pause(true); } else if (cache) { t0 += performance.now() - cache; tE += performance.now() - cache; cache = 0; SON.pause(false); } });
  return V; }
/* un seul endroit décide : passer, avancer ou relancer se font aussi vite qu'on veut ; ce qui fait sortir demande un clic posé, jamais un clic d'une rafale */
function touche(e){ const n = performance.now(), pose = n - clic > 650, b = e.target.closest("[data-v]"), v = b && b.dataset.v; clic = n;
  if (!b || v === "encore") { if (ph === 2 && !eclate && !X.pose) vite(); else if (b && ph === 2 && O.choisi) O.choisi(v); return; }
  if (v === "passer") { if (ph === 1) revele(true); return; }
  if (v !== "croix" && (!pose || (b.parentNode === V.act && !(ph === 2 && eclate && n - tE > 300)))) return; if (O.choisi) O.choisi(v); }
/* l'ombre s'éclaire tout de suite */
function vite(){ t0 = performance.now() - X.te * 1000; SON.chut(.02); }
/* pendant l'animation, la toile reste raisonnable ; au repos (net), elle suit l'écran point par point */
const finesse = net => { const w = V.d.clientWidth || innerWidth, h = V.d.clientHeight || innerHeight; return Math.min(devicePixelRatio || 1, net ? 3 : 2, (net ? 2600 : 2000) / Math.max(w, h)); };
/* retailler une toile l'efface : on le note seulement, et l'image suivante la retaille puis la redessine d'un coup, jamais de noir entre les deux */
function taille(){ refaire = true; }

/* où va la sortie : à droite du texte, ou en haut sur un téléphone tenu droit ; toujours la même place, quel que soit le texte */
function aire(){ const W = V.d.clientWidth || innerWidth, H = V.d.clientHeight || innerHeight; return W < 760 && H > W ? [W * .03, 66, W * .97, H * (H < 740 ? .465 : .53), W, H] : [H <= 520 ? W * .485 : Math.max(W * .37, Math.min(W * .45, 400)), H * .07, W * .965, H * .90, W, H]; }
function cadre(x){ const [a, b, c, e] = aire(), k = x.masque ? 1 : x.img ? .90 : .58, rw = (c - a) * k, rh = (e - b) * k, f = x.forme || 1; let h = rh, w = h * f; if (w > rw) { w = rw; h = w / f; } return [w, h]; }
function place(){ if (!X) return; const [a, b, c, e, W, H] = aire(), [w, h] = cadre(X), cx = (a + c) / 2, cy = X.masque ? Math.min(e - h / 2, (b + e) / 2 + (e - b - h) * .18) : (b + e) / 2;
  S.art = { x:(cx - W / 2) / H, y:(H / 2 - cy) / H, w:w / 2 / H, h:h / 2 / H }; S.ctr = [(cx - W / 2) / H, (H / 2 - (b + e) / 2) / H]; S.ray = borne(Math.min(c - a, (e - b) * 1.25) / H * .5, .20, .52); Object.assign(V.art.style, { left:cx - w / 2 + "px", top:cy - h / 2 + "px", width:w + "px", height:h + "px" }); }

/* la sortie devient une seule image prête à l'emploi : silhouette détourée, photo encadrée, ou emblème */
function compose(x, photo, masque){
  const [w, h] = cadre(x), k = Math.min(finesse(true) || 1, 1700 / Math.max(w, h)), c = document.createElement("canvas"), a = c.width = Math.max(2, Math.round(w * k)), b = c.height = Math.max(2, Math.round(h * k)), g = c.getContext("2d"); g.imageSmoothingQuality = "high";
  if (masque) { const [bx, by, bw, bh] = x.boite, W = photo.naturalWidth, H = photo.naturalHeight; g.drawImage(photo, bx * W, by * H, bw * W, bh * H, 0, 0, a, b); g.globalCompositeOperation = "destination-in"; g.drawImage(masque, 0, 0, a, b); }
  else if (photo) { const e = borne(Math.min(a, b) * .085, 16, 80), l = Math.max(3, Math.min(a, b) * .010), forme = (m, e) => { g.beginPath(); g.moveTo(m + e, m); g.lineTo(a - m - e, m); g.arc(a - m, m, e, PI, PI / 2, true); g.lineTo(a - m, b - m - e); g.arc(a - m, b - m, e, -PI / 2, PI, true); g.lineTo(m + e, b - m); g.arc(m, b - m, e, 0, -PI / 2, true); g.lineTo(m, m + e); g.arc(m, m, e, PI / 2, 0, true); g.closePath(); };
    const d = g.createLinearGradient(0, 0, a, b); [[0, "#fff6dc"], [.35, CSS[x.rang]], [.62, "#8d6a3a"], [1, "#fff2cf"]].forEach(z => d.addColorStop(...z)); forme(1, e); g.fillStyle = d; g.fill(); forme(1 + l, e); g.save(); g.clip(); const f = Math.max(a / photo.naturalWidth, b / photo.naturalHeight), W = photo.naturalWidth * f, H = photo.naturalHeight * f; g.drawImage(photo, (a - W) / 2, (b - H) / 2, W, H); g.restore(); forme(1 + l * 2.4, e); g.strokeStyle = "rgba(255,246,220,.55)"; g.lineWidth = Math.max(1, l * .3); g.stroke(); }
  else { const d = g.createLinearGradient(0, 0, a * .5, b); d.addColorStop(0, "#fff"); d.addColorStop(.55, CSS[x.rang]); d.addColorStop(1, "#8a6cff"); g.scale(a / 100, b / 100); g.fillStyle = d; g.fill(new Path2D(embleme(x.g)), "evenodd"); }
  return c; }
const image1 = (u, cors) => new Promise((ok, ko) => { const i = new Image(); if (cors) i.crossOrigin = "anonymous"; i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => ok(i)); i.onerror = ko; i.src = u; });
/* photo + silhouette + mise en place ; refusée une fois (trop de demandes) : on redemande un peu après ; au bout de 6 secondes, on fait sans */
const pres = new Map();
function apprete(x){ const k = x.id + "|" + x.rang; let p = pres.get(k); if (p) { pres.delete(k); pres.set(k, p); return p; }
  const y = { ...x }; p = { y, pret:false }; const L = [].concat(x.src || []), tout = () => L.reduce((q, u) => q.catch(() => image1(u, true)), Promise.reject());
  p.fini = (L.length ? Promise.race([tout().catch(() => new Promise(r => setTimeout(r, 1300)).then(tout)), new Promise((_, ko) => setTimeout(ko, 6000))]) : Promise.reject()).then(async i => { let m = null; if (y.masque) m = await image1(y.masque).catch(() => null); if (!m) { y.masque = null; y.forme = borne(i.naturalWidth / i.naturalHeight, .75, 1.6); } y.img = i.src; y.toile = compose(y, i, m); }).catch(() => { y.masque = null; y.img = ""; y.by = ""; y.forme = 1; y.toile = compose(y); p.rate = true; })
    .then(() => { if (V.G && V.G.ok) try { y.z = V.G.texture(y.toile); } catch (e) {} p.pret = true; if (p.rate) pres.delete(k); return y; });
  pres.set(k, p); for (const [q, v] of pres) { if (pres.size <= 4) break; if (v.pret && v.y.id !== (X || {}).id) { pres.delete(q); if (V.G) V.G.jette(v.y.z); } } return p; }
/* les prochaines sorties, l'une après l'autre */
let filePh = Promise.resolve(); const avance = L => { monte(); L = [].concat(L || []).filter(Boolean); SON.prepare(L.map(x => x.rang)); for (const x of L) filePh = filePh.then(() => apprete(x).fini).catch(() => {}); };

function texte(x){ const et = Array.from({ length:x.rang }, (_, i) => `<i style="--i:${i}"><svg viewBox="0 0 24 24"><path d="m12 1.800 3 6.700 7.300.800-5.400 4.900 1.500 7.200L12 17.700l-6.400 3.700 1.500-7.200L1.700 9.300 9 8.500z"/></svg></i>`).join("");
  V.dit.innerHTML = `<div class="nom"><span class="emb"><svg viewBox="0 0 100 100" aria-hidden="true"><path fill-rule="evenodd" d="${embleme(x.g)}"/></svg></span><div><small>${esc(x.g)}</small><h2>${esc(x.n)}</h2><div class="ets" aria-hidden="true">${et}</div></div></div>
    <div class="suite">${x.note ? `<p>${esc(x.note)}</p>` : ""}${x.tags && x.tags.length ? `<div class="tg">${x.tags.map(t => `<span${t[1] ? ' class="' + esc(t[1]) + '"' : ""}>${esc(t[0])}</span>`).join("")}</div>` : ""}</div>`;
  V.cred.textContent = x.by ? "Photo : " + x.by + (x.masque ? ", détourée" : "") : ""; for (const [v, , , oui] of O.actions || []) { const b = V.act.querySelector(`[data-v="${v}"]`); if (b) b.classList.toggle("sans", oui === false); } }
/* les boutons ne bougent jamais de place d'un tirage à l'autre */
function boutons(){ const k = JSON.stringify((O.actions || []).map(a => a.slice(0, 3))); if (V.bt === k) return; V.bt = k; V.act.innerHTML = (O.actions || []).map(([v, l, f]) => `<button type="button" class="bt${f ? " " + f : ""}" data-v="${v}">${l}</button>`).join(""); }

/* ---------- poussières, cristaux, étincelles ---------- */
const grille = (x, y, vx, vy, d, s, c, ty = 0, o = {}) => { if (grains.length < 330) grains.push({ x, y, vx, vy, v:0, d, s, c, ty, ...o }); };
function poudre(dt, G, devant){ for (let i = grains.length; i--;) { const g = grains[i]; if (!!g.av !== !!devant) continue; g.v += dt; if (g.v >= g.d) { grains.splice(i, 1); continue; } if (g.v < 0) continue; g.x += g.vx * dt; g.y += g.vy * dt; const f = Math.exp(-(g.f || 0) * dt); g.vx *= f; g.vy = g.vy * f - (g.p || 0) * dt; const k = g.v / g.d, a = (g.l ? Math.sin(k * PI) : Math.min(1, k * 9) * (1 - k * k * k)) * (g.a || 1) * (g.ty === 1 ? .6 + .4 * Math.sin(g.v * 17 + g.s * 900) : 1), s = g.s * (g.gr ? mel(1, g.gr, 1 - Math.pow(1 - k, 2)) : g.l ? 1 : 1 - k * .6);
    G.met(g.ty, g.x, g.y, g.e ? s * g.e : s, s, g.an != null ? g.an + (g.va || 0) * g.v : g.e ? Math.atan2(g.vy, g.vx) : 0, g.c, a, g.op || 0, g.h || .5); } }
/* une étoile en vol : halo, cœur, branches et trait de lumière */
function tete(G, x, y, s, c, cl, f, T){ const p = 1 + .07 * Math.sin(T * 23) + .04 * Math.sin(T * 51); s *= p; G.met(0, x, y, s * 6.5, s * 6.5, 0, c, .50 * f); G.met(0, x, y, s * 2.3, s * 2.3, 0, cl, .95 * f); G.met(0, x, y, s * 1.1, s * 1.1, 0, BLANC, f); G.met(1, x, y, s * 4.6, s * 4.6, 0, cl, .9 * f); G.met(10, x, y, s * 10, s * .42, 0, cl, .75 * f); }
/* sa traînée part de la tête dans la direction an ; L = [largeur, longueur, couleur, force, écart] */
function trainee(G, x, y, an, L, h = 0){ L.forEach(([w, l, c, a, de = 0], i) => { const b = an + de; G.met(3, x + Math.cos(b) * l, y + Math.sin(b) * l, l, w, b - PI, c, a, 0, (.13 + i * .27 + h) % .99 + (i < L.length - 1 ? 1.005 : 0)); }); }
/* une petite sœur : cristal clair et traînée bleue */
function soeur(G, x, y, an, s, a, h){ trainee(G, x, y, an, [[s * 2.1, s * 15, ROI, .75 * a], [s * 1.05, s * 12, GLACE, .85 * a]], h); G.met(0, x, y, s * 3.2, s * 3.2, 0, GLACE, .55 * a); G.met(6, x + Math.cos(an) * s * 1.1, y + Math.sin(an) * s * 1.1, s * 2.1, s * .62, an - PI, [.72, .95, 1], a, .7 * a, h * .5); }

const eq = () => { const W = V.d.clientWidth, H = V.d.clientHeight, A = W / H; return [A, Math.min(A, 1.9) / 2]; };
const nuage = (n, ...a) => { const d = im[n]; if (!d) return; if (d.z && d.z.vie !== V.G.vie) d.z = V.G.texture(d.i); V.G.image(d.z, ...a); };

/* 1a. le puits de nuages : au fond, l'étoile s'allume, puis le cristal fonce vers nous */
function puits(T){
  const G = V.G, [A, ax] = eq(), haut = A < .8, e0 = haut ? [.0, .17] : [-.22 * ax, .23], k = pas(.90, 1.19, T), zo = 1 + .05 * T + k * k * 1.3, ex = e0[0] * (1 + k * .4), ey = e0[1] + k * k * .75, base = Math.max(A / 2 + Math.abs(e0[0]), .5 + Math.abs(e0[1]), 1.18) * 1.07, hs = base * zo, rr = .195 * hs, an = .06 * T;
  Object.assign(S, { m:0, met:[ex, ey], col:[.35, .62, 1], haut:[.045, .10, .34], bas:[.10, .24, .62], pe:0 }); S.g = [.55, 0, 0, 0]; G.fond(S);
  nuage("puits", ex + (.046 * Math.cos(an) + .0189 * Math.sin(an)) * hs, ey + (.046 * Math.sin(an) - .0189 * Math.cos(an)) * hs, hs, hs, an);
  G.met(8, ex, ey, rr * 1.86, rr * 1.86, 0, [.80, .93, 1], .96, 1); const lu = pas(0, .2, T), fi = 1 - pas(.72, .98, T);
  G.met(0, ex, ey, rr * 3.4, rr * 3.4, 0, [.45, .74, 1], .34 * lu); G.met(0, ex, ey, rr * (.5 + .5 * fi), rr * (.5 + .5 * fi), 0, [.75, .95, 1], .9 * lu); const p = 1 + .08 * Math.sin(T * 26);
  G.met(1, ex, ey, rr * (.55 + 1.1 * fi) * p, rr * (.55 + 1.1 * fi) * p, 0, [.85, .98, 1], lu); G.met(10, ex, ey, rr * (1.3 + 1.0 * fi) * p, rr * .10, 0, [.80, .97, 1], lu);
  if (T > .80) { const q = borne((T - .80) / .39), q3 = q * q * q, x = ex + .05 * q + .06 * q3, y = ey - .04 * q - (1.05 + e0[1]) * q3 * 1.1, s = .010 + .19 * q3 * q; const b = Math.atan2(ey - y, ex - x), l = Math.hypot(ex - x, ey - y); G.met(3, (x + ex) / 2, (y + ey) / 2, l / 2 + s, s * 1.5, b - PI, GLACE, .9 * pas(0, .3, q)); G.met(0, x, y, s * 3.4, s * 3.4, 0, [.40, .80, 1], .8); G.met(6, x, y, s * 1.7, s * .78, b - PI, [.55, .92, 1], .95, .55, .3); G.met(6, x - s * .1, y, s * 1.1, s * .42, b - PI, BLANC, .8, 0, .8); G.met(1, x, y, s * 3, s * 3, 0, BLANC, .7); 
    if (q > .1) for (let i = 0; i < 2; i++) grille(x, y, (R() - .5) * .5, (R() - .2) * .4, .35 + R() * .3, .003 + R() * .005, CYAN, R() < .5 ? 1 : 0, { f:2 }); }
  G.voile(BLANC, lin([[0, 1], [.10, .90], [.28, .56], [.48, .20], [.68, 0], [1.02, 0], [1.17, .42]], T)); }

/* 1b. elle file au-dessus de la mer de nuages, et prend sa couleur */
function mer(T, dt){
  const G = V.G, [A, ax] = eq(), r = X.rang, or = r > 4, q = T - T1.passe, p = 1 - Math.pow(1 - borne(q / .80), 4), haut = A < .8, ch = r > 3 ? pas(2.42, 3.12, T) : 0, fin = pas(3.02, T1.eclat, T), c = GLACE.map((v, i) => mel(v, TEINTE[r][i], ch)), cl = [.80, .97, 1].map((v, i) => mel(v, CLAIR[r][i], ch));
  const x = mel(1.25 * Math.max(ax, .5), 0, p) + (T - 1.9) * .045 * ax, y = mel(-1.25, -.018, p) - (T - 1.9) * .022, an = mel(2.10, haut ? 2.42 : 2.68, p), ys = -1.05 * (1 - p), hy = (haut ? -.20 : -.305) + ys, pe = .115;
  S.vol[0] += dt * .045; S.vol[1] += dt * .16; Object.assign(S, { m:0, met:[x, y], col:c, haut:[.085, .085, .27], bas:[.36, .60, 1], pe }); S.g = [.10 + .28 * pas(1.5, 2.2, T) * (.35 + ch * .4) + fin * (or ? .85 : .5), hy, 1, 0]; if (ys < 0) { S.haut = S.haut.map((v, i) => mel([.02, .05, .20][i], v, p)); S.bas = S.bas.map((v, i) => mel([.10, .26, .66][i], v, p)); } G.fond(S);
  const w = Math.max(A / 2 * 1.03, haut ? .56 : .5) * (1 + .5 * (1 - p)), h = w * .352, co = Math.cos(pe), si = Math.sin(pe), by = h * .72; nuage("bancs", -si * (hy + by) - (T - 1.5) * .010, co * (hy + by), w, h, pe, { br:[...c, .20 * fin * (or ? 1 : .6)] });
  /* la traînée : un grand voile bleu roi, un ruban clair, un fil blanc */
  const gros = 1 + 5.5 * Math.pow(1 - p, 1.4), L = 1.05, vo = ROI.map((v, i) => mel(v, TEINTE[r][i], ch * .35));
  trainee(G, x, y, an, [[.27 * gros, L, ROI, .95, -.04], [.17 * gros, L, vo, 1.05, .05], [.085 * gros, L * .9, c, 1.0], [.028 * gros, L * .8, cl, 1.05]]);
  tete(G, x, y, mel(.05, .0145, p) * (1 + .5 * pas(2.9, 3.2, T) + fin * (or ? 1.9 : 1.2)), c, cl, 1, T);
  /* éclats de glace qu'elle laisse derrière elle */
  const ux = Math.cos(an), uy = Math.sin(an), nb = T < 2.0 ? 34 : T < 2.5 ? 12 : 5; if (T < 3.2) for (let i = nb * dt; i > 0; i--) if (R() < i) { const l = .03 + R() * (T < 2 ? .8 : .28), e = (R() - .5) * (T < 2 ? .55 : .10), v = T < 1.7 ? 1.5 : .45; grille(x + ux * l - uy * e, y + uy * l + ux * e, ux * v * (.5 + R()) + (R() - .5) * .15, uy * v * (.5 + R()) + (R() - .5) * .15, .35 + R() * .65, (T < 1.75 ? .016 : .0055) * (.5 + R()), CYAN, 6, { e:1.8 + R() * 3, an:an + (R() - .5) * .9, va:(R() - .5) * 2.5, f:1.6, op:.55, h:R(), av:1 }); }
  for (let i = 26 * dt; i > 0; i--) if (R() < i) { const l = R() * .16; grille(x + ux * l + (R() - .5) * .04, y + uy * l + (R() - .5) * .04, ux * (.10 + R() * .22) + (R() - .5) * .10, uy * (.10 + R() * .22) + .03 + R() * .10, .6 + R() * .9, .0035 + R() * .0065, R() < .4 ? cl : ch > .4 && R() < .6 ? c : CYAN, R() < .4 ? 1 : 0, { f:1.0, av:1 }); }
  /* le halo d'arc-en-ciel de l'or, les rayons du violet et de l'or */
  if (r > 3 && T > 2.75) { const e = pas(2.75, T1.eclat, T); if (or) G.met(7, x, y, .07 + .27 * Math.sqrt(e), .07 + .27 * Math.sqrt(e), 0, BLANC, .95 * Math.min(1, e * 5)); G.met(5, x, y, .34 + .30 * e, .34 + .30 * e, T * .8, c, e * 1.1); G.met(5, x, y, .24 + .20 * e, .24 + .20 * e, 2 - T * 1.1, cl, e * .9); }
  if (fin > .3) for (let i = 3; i--;) { const b = R() * 6.283, l = .05 + R() * .16 * fin; G.met(10, x + Math.cos(b) * l * .5, y + Math.sin(b) * l * .5, l, .004, b, cl, fin * .8); }
  poudre(dt, G, 1); G.voile(BLANC, lin([[1.17, .42], [1.30, 0], [3.36, 0], [3.44, or ? .92 : r > 3 ? .80 : .66]], T)); }

/* 1c. l'éclat : elle passe devant nous et s'envole */
function envol(T, dt){
  const G = V.G, [A, ax] = eq(), r = X.rang, or = r > 4, q = T - T1.eclat, c = TEINTE[r], cl = CLAIR[r], haut = A < .8, [fx, fy, an, s] = cle([[0, .82, .92, 3.02, .085], [.24, .735, .745, 3.00, .066], [.41, .695, .68, 2.97, .054], [.58, .66, .615, 2.93, .046], [.75, .665, .52, 2.87, .042], [.92, .71, .34, 2.78, .040], [1.10, .88, -.22, 2.60, .040]], q), x = (fx - .5) * 2 * Math.max(ax, haut ? .34 : 0), y = .5 - fy, fo = Math.exp(-q * 2.1);
  Object.assign(S, { m:0, met:[x, y], col:or ? [1, .46, .30] : c, haut:[.155, .175, .47], bas:[.38, .64, 1], pe:0 }); S.g = [.30 + (or ? 1.5 : 1.0) * fo * (r > 3 ? 1 : .7), 0, 0, 0]; G.fond(S);
  bande(-.5, 1, or ? [1, .72, .60, .30 * fo] : [...c, .22 * fo]);
  /* les voiles : blanc et couleur près d'elle, puis violet, puis bleu loin derrière */
  const loin = r === 3 ? [[.17, 1.25, ROI, .9, -.055], [.13, 1.2, [.10, .45, 1], .95, .05]] : or ? [[.20, 1.3, ROI, .8, -.13], [.15, 1.25, [.42, .26, 1], .85, .085], [.12, 1.15, [1, .38, .55], .85, -.045]] : [[.19, 1.3, ROI, .85, -.11], [.14, 1.2, [.45, .20, 1], .95, .07]];
  trainee(G, x, y, an, [...loin, [.080, 1.05, c, 1.05, .012], [.032, .95, cl, 1.1]]); G.met(6, x + Math.cos(an) * s * .9, y + Math.sin(an) * s * .9, s * 1.9, s * .62, an - PI, cl, .95, .5, .35); tete(G, x, y, s * .85, c, cl, 1, T); if (r > 3) G.met(5, x, y, s * 7, s * 7, T, c, .8 * fo + .2);
  (or ? [[-.40, .29, 1, .1], [-.62, .16, .85, .5], [-.20, .39, .8, .8], [-.36, -.13, .7, .3]] : r > 3 ? [[-.40, .27, 1, .1], [-.58, .13, .8, .5], [-.26, .38, .8, .8]] : [[-.30, .21, .85, .1]]).forEach(([a, b, z, h]) => soeur(G, x * .9 + a * Math.max(ax, .3) * 1.1 + q * .10, y * .75 + b + q * .11, an - .04, .030 * z, 1, h));
  if (!brise) { brise = true; for (let i = 0; i < 26 + r * 7; i++) { const b = R() * 6.283, v = 1.1 + R() * 2.4; grille(x + Math.cos(b) * .05, y + Math.sin(b) * .05, Math.cos(b) * v, Math.sin(b) * v, .28 + R() * .45, .006 + R() * .012, R() < .45 ? cl : R() < .5 ? c : CYAN, 6, { e:3.5 + R() * 4.5, f:1.4, op:.5, h:R(), av:1, gr:1.5 }); } }
  for (let i = 40 * dt; i > 0; i--) if (R() < i) { const l = R() * .5; grille(x + Math.cos(an) * l + (R() - .5) * .10, y + Math.sin(an) * l + (R() - .5) * .10, Math.cos(an) * .4, Math.sin(an) * .4 - .05, .4 + R() * .6, .003 + R() * .006, R() < .5 ? cl : c, R() < .5 ? 1 : 0, { f:1, av:1 }); }
  poudre(dt, G, 1); G.voile(BLANC, lin([[0, or ? 1 : .9], [.05, or ? .86 : .62], [.30, 0]], q)); }
function bande(bas, al, br){ const [A] = eq(), w = Math.max(A / 2 * 1.10, .72), h = w * .164; nuage("bande", -.04 * w, bas + h * .50, w, h, 0, { al, br }); }

/* 1d. le ciel se vide, puis elle tombe droit sur nous */
function chute(T, dt){
  const G = V.G, [A, ax] = eq(), r = X.rang, or = r > 4, q = T - T1.vide, c = TEINTE[r], cl = CLAIR[r], haut = A < .8, z = pas(T1.chute, T1.fin, T), [fx, fy, an, s] = cle([[.58, .685, -.10, 1.70, .020], [.86, .655, .30, 1.76, .030], [1.03, .615, .53, 1.84, .042], [1.20, .625, .68, 1.88, .075], [1.36, .60, .82, 1.90, .30]], q), x = (fx - .5) * 2 * ax * (haut ? .7 : 1), y = .5 - fy;
  Object.assign(S, { m:0, met:[x, y], col:or ? [1, .52, .20] : c, haut:[.095, .115, .33].map(v => v * (1 - .45 * z)), bas:[.34, .58, .96].map((v, i) => mel(v, [.13, .15, .36][i], z * .75)), pe:0 }); S.g = [T > T1.chute - .05 ? .25 + .9 * z : 0, 0, 0, 0]; G.fond(S); bande(-.5 - pas(.45, 1.15, q) * .22, 1);
  if (r > 3) (or ? [[-.62, .00, .52, .9, .20], [-.34, .08, .58, 1.15, .7], [.06, .16, .56, 1, .45], [.44, .28, .55, .8, .9]] : [[-.42, .02, .55, 1, .2], [.10, .20, .56, .9, .7]]).forEach(([a, d0, du, m, h]) => { const k = (q - d0) / du; if (k > 0 && k < 1.25) soeur(G, (a + .16 * k) * ax, .62 - k * 1.05, 1.98 - .10 * k, .040 * m, 1, h); });
  if (q > .56) { const f = pas(.56, .72, q), l = .62 + z * .5; trainee(G, x, y, an, [[s * 5.2 + .03, l, r === 3 ? ROI : or ? [1, .30, .22] : [.42, .16, 1], .9 * f, .03], [s * 3.4 + .018, l, c, 1.05 * f, -.02], [s * 1.5 + .008, l * .9, cl, 1.1 * f]]); G.met(6, x + Math.cos(an) * s, y + Math.sin(an) * s, s * 1.9, s * .8, an - PI, cl, f, .4, .4); tete(G, x, y, s * .95, c, cl, f, T); G.met(10, x, y, .36 + z * 1.1, .010 + z * .030, 0, cl, f); if (z > .3) G.met(5, x, y, .3 + z, .3 + z, T * 1.4, c, z);
    for (let i = 40 * dt * f; i > 0; i--) if (R() < i) { const u = R() * .3; grille(x + Math.cos(an) * u + (R() - .5) * .08, y + u, (R() - .5) * .3, .3 + R() * .5, .3 + R() * .5, .003 + R() * .006, cl, R() < .5 ? 1 : 0, { f:1, av:1 }); } }
  poudre(dt, G, 1); G.voile(BLANC, lin([[1.18, 0], [1.33, 1]], q)); }

/* 2. l'ombre rétrécit d'un coup, les cristaux partent, et l'éclat la remplit de couleur */
function revel(T, dt){
  const G = V.G, r = X.rang, or = r > 4, c = TEINTE[r], cl = CLAIR[r], te = X.te, E = T - te, { x, y, w, h } = S.art, [cx, cy] = S.ctr, ra = S.ray, b0 = T2.brise;
  const lum = E < 0 ? pas(b0, b0 + .16, T) * mel(1, or ? .34 : .50, pas(.42, 1.0, T)) + (or ? .75 * pas(.95, te, T) : 0) : (or ? .56 : .46) + .8 * Math.exp(-E * 3.4);
  Object.assign(S, { m:1, met:[cx, cy], col:c, so:or ? (E < 0 ? 1 - .74 * pas(0, .22, T) : mel(.62, .26, Math.exp(-E * 2))) : 1 }); S.g = [0, 0, 0, lum]; G.fond(S);
  if (or) { if (E < 0) { const p = borne((T - .30) / .62); if (p > 0 && p < 1) G.met(2, cx, cy, ra * (.35 + 2.1 * p), ra * (.35 + 2.1 * p), 0, [1, .45, .20], .75 * (1 - p) * Math.min(1, p * 8)); } else { G.met(5, cx, cy, ra * 2.9, ra * 2.9, T * .05, cl, .34 + 1.1 * Math.exp(-E * 2)); G.met(5, cx, cy, ra * 2.4, ra * 2.4, 1 - T * .07, c, .34); } } else if (E > 0) G.met(5, cx, cy, ra * 2.7, ra * 2.7, T * .05, cl, .16 + .8 * Math.exp(-E * 2.4));
  if (T > b0) { const p = (T - b0) / .75; if (p < 1) { const e = 1 - Math.pow(1 - p, 2.2); G.met(2, cx, cy, ra * (.45 + 1.15 * e), ra * (.45 + 1.15 * e), 0, cl, .34 * (1 - p)); } }
  if (!brise && T >= b0) { brise = true; const n = 38; for (let i = 0; i < n; i++) { const b = (i + R() * .9) / n * 6.283, v = ra * (2.5 + R() * 1.7), d = ra * (.30 + R() * .16), co = Math.cos(b), si = Math.sin(b); grille(cx + co * d, cy + si * d, co * v, si * v, .55 + R() * .42, ra * (.024 + R() * .026), R() < .28 ? c : R() < .4 ? BLANC : cl, 6, { e:3.2 + R() * 2.6, f:1.75, op:.75, h:R(), gr:2.0 }); if (i % 2) grille(cx + co * d, cy + si * d, co * v * .55 * R(), si * v * .55 * R() , .8 + R() * 1.4, .003 + R() * .007, cl, 1, { f:1.8 }); } }
  if (!eclate && E >= 0) eclat();
  if (X.toile && (!X.z || X.z.vie !== G.vie)) X.z = G.texture(X.toile);
  const zo = T < .26 ? 1 + 1.75 * Math.pow(1 - T / .26, 2.3) : 1, ay = y - (zo - 1) * .10, brume = X.sol && X.masque && im.bande, pied = y - h + Math.min(w * .022, (h - w * .40) * .22);
  poudre(dt, G, 0);
  if (brume) nuage("bande", x - w * .10 + .02 * Math.sin(T * .13), pied + w * .05, w * 1.55, w * 1.55 * .15, 0, { al:(E < 0 ? .55 * pas(0, .3, T) : .75), br:[...c.map(v => v * (E < 0 ? .16 : .42)), E < 0 ? .93 : .62], fo:[.24, .55] });
  /* la sortie : noire, puis blanche, puis en couleur */
  const fl = E < 0 ? 0 : E < .035 ? 1 : Math.exp(-(E - .035) * 8.5); G.image(X.z, x, ay, w * zo, h * zo, 0, { net:zo === 1, br:E < 0 ? [0, 0, 0, 1] : [1, 1, 1, fl], lu:1 + .55 * (E < 0 ? 0 : Math.exp(-E * 4)) });
  if (brume) nuage("bande", x + w * .06 - .03 * Math.sin(T * .11 + 1), pied - w * .012, w * 1.42, w * 1.42 * .125, 0, { al:(E < 0 ? pas(0, .3, T) : 1) * .96, br:[...(E < 0 ? c.map(v => v * .10) : c.map(v => mel(v, 1, .30) * .62)), E < 0 ? .96 : .50], fo:[.22, .50] });
  if (E >= 0) { const p = E / .62; if (p < 1) { const e = 1 - Math.pow(1 - p, 2.4); G.met(11, cx, cy, ra * (1.15 + 1.5 * e), ra * (1.15 + 1.5 * e), E * .4, c, 1.5 * (1 - p), .25 * (1 - p), R0); G.met(0, cx, cy, ra * 1.8, ra * 1.8, 0, cl, .85 * (1 - p) * (1 - p)); G.met(2, cx, cy, ra * (.4 + 2.0 * e), ra * (.4 + 2.0 * e), 0, BLANC, .7 * (1 - p)); G.met(10, cx, cy, ra * 2.6, ra * .10 * (1 - p), 0, cl, 1 - p); } }
  /* poussière d'étoiles, qui reste */
  if (R() < dt * (E > 0 ? or ? 20 : 12 : 9)) { const b = R() * 6.283, d = ra * (.5 + R() * 1.2), W = eq()[0]; grille(borne(cx + Math.cos(b) * d * 1.3, -W / 2, W / 2), cy + Math.sin(b) * d, (R() - .5) * .03, .012 + R() * .045, 1.6 + R() * 2.4, .003 + R() * (or ? .010 : .007), R() < .5 ? cl : c, R() < .6 ? 1 : 0, { l:1, a:.85, av:1 }); }
  poudre(dt, G, 1); G.voile([.93, .94, 1], E >= -.05 && E < .5 ? (E < 0 ? .55 * (1 + E / .05) : .60 * Math.exp(-E * 9)) : 0); if (X.depuis && T < .42) G.voile(BLANC, X.depuis * Math.pow(1 - T / .42, 1.6)); }
let R0 = .3;
function eclat(){ const n = performance.now(); eclate = true; tE = n; R0 = R(); V.d.classList.add("la", "barre"); SON.joue("eclat", X.rang, n); if (!V.d.contains(document.activeElement)) { const e = V.act.querySelector('[data-v="encore"]') || V.croix; e.focus({ preventScroll:true }); } if (doux()) return; if (navigator.vibrate) try { navigator.vibrate(X.rang > 4 ? [35, 40, 70] : 22); } catch (e) {}
  const [cx, cy] = S.ctr, ra = S.ray, c = TEINTE[X.rang], cl = CLAIR[X.rang], nb = 22 + X.rang * 5; for (let i = 0; i < nb; i++) { const b = (i + R()) / nb * 6.283, v = ra * (5 + R() * 5), d = ra * (.55 + R() * .5), co = Math.cos(b), si = Math.sin(b); grille(cx + co * d, cy + si * d, co * v, si * v, .24 + R() * .26, ra * (.016 + R() * .020), R() < .6 ? BLANC : cl, 6, { e:8 + R() * 8, f:1.2, op:.8, h:R(), av:1, gr:1.6 }); grille(cx + co * d * .6, cy + si * d * .6, co * v * .22, si * v * .22, .7 + R() * 1.2, .003 + R() * .010, R() < .4 ? BLANC : R() < .5 ? cl : c, R() < .55 ? 1 : 0, { f:2.2, p:.04, av:1 }); } }

/* la photo n'est pas encore là : la lumière se rassemble en attendant */
function attente(T, dt){ const G = V.G, c = TEINTE[X.rang], cl = CLAIR[X.rang], [x, y] = S.ctr, ra = S.ray, k = pas(.05, .5, T) * (.8 + .2 * Math.sin(T * 5)); Object.assign(S, { m:1, met:[x, y], col:c, so:1 }); S.g = [0, 0, 0, .45 * k]; G.fond(S); G.met(0, x, y, ra * .5, ra * .5, 0, cl, .8 * k); G.met(1, x, y, ra * .6, ra * .6, T * .5, BLANC, .9 * k);
  if (R() < dt * 40) { const b = R() * 6.283, d = ra * (.8 + R() * .7); grille(x + Math.cos(b) * d, y + Math.sin(b) * d, -Math.cos(b) * d * 1.3, -Math.sin(b) * d * 1.3, .75, .003 + R() * .006, cl, R() < .5 ? 1 : 0, { l:1 }); } poudre(dt, G, 0); poudre(dt, G, 1); }

/* ---------- le déroulé ---------- */
function image(now){
  raf = requestAnimationFrame(image); const G = V.G, fait = av; if (!G || !G.ok) { av = now; secours(now); return; } if (!V.chaud) { av = now; t0 = now; return; }
  if (perdu) { perdu = false; refaire = true; V.d.classList.remove("plat"); if (!doux()) V.art.replaceChildren(); }
  /* au repos, l'image est parfaitement nette et 30 images par seconde suffisent (moins encore si l'appareil peine, mais toujours nettes) */
  const calme = ph === 2 && eclate && now - tE > 4000; if (calme !== repos) { repos = calme; refaire = true; souffle = 30; vus = lents = 0; }
  if (refaire) { refaire = false; G.taille(V.d.clientWidth, V.d.clientHeight, repos ? finesse(true) : finesse() * q1); } else if (repos && now - fait < souffle) return;
  const dt = Math.min(.05, Math.max(0, (now - fait) / 1000)); av = now; let T = Math.max(0, (now - t0) / 1000); G.temps(now / 1000 % 900);
  if (ph === 1) { /* les nuages arrivent du réseau la toute première fois : on reste dans le blanc un instant */ if (!X.parti) { if (now < t0 || (!V.nuages && now - t0 < 1600)) { S.m = 0; G.fond(S); G.voile(BLANC, 1); G.vide(); return; } X.parti = true; t0 = now; T = 0; SON.joue("ciel", X.rang, now); }
    /* photo pas encore arrivée : le ciel reste vide et calme, la chute attend */ if (!X.pret && T > T1.chute - .06) { t0 = now - (T1.chute - .06) * 1000; T = T1.chute - .06; X.attendu = true; } else if (X.attendu) { X.attendu = false; SON.chut(); SON.joue("ciel", X.rang, t0); }
    if (T >= T1.fin) { revele(false); return; }
    if (T < T1.passe) puits(T); else if (T < T1.eclat) mer(T, dt); else if (T < T1.vide) { if (!X.vol) { X.vol = true; brise = false; } envol(T, dt); } else chute(T, dt); }
  else if (ph === 2) revel(T, dt); else if (ph === 3) attente(T, dt); else return;
  G.vide();
  if (dt > 0 && ++vus > 12) { lents = lents * .92 + dt * 1000 * .08; if (vus > 45) {
    if (repos) { if (lents > souffle + 14 && souffle < 200) souffle *= 2; vus = 12; }
    /* appareil lent pendant l'animation : l'image s'allège ; si ça ne va pas plus vite, c'est l'écran qui est bridé (économie d'énergie) et on garde la belle image */
    else if (lents > 24 && !fixe) { if (avant && lents > avant * .88) { q1 = Math.min(1, q1 / .78); fixe = true; taille(); } else if (q1 > .45) { avant = lents; q1 *= .78; taille(); } vus = lents = 0; } else if (lents <= 24) avant = 0; } } }
/* la carte graphique a lâché la toile : la sortie s'affiche sans elle, le temps qu'elle revienne */
function secours(now){ if (ph === 2 && V.G && !perdu) { perdu = true; V.d.classList.add("plat"); if (X.toile && !V.art.firstChild) { V.art.classList.remove("tombe"); V.art.replaceChildren(X.toile); } } if (ph === 1) revele(true); else if (ph === 2 && !eclate && now - t0 >= X.te * 1000) eclat(); }

function revele(saute){
  if (ph === 2) return; if (!X.pret) { X.attend = true; ph = 3; t0 = av = performance.now(); V.passer.hidden = true; V.d.classList.remove("ciel"); return; }
  const d = V.d, G = V.G && V.G.ok; if (saute) SON.chut(); if (X.pret && G && (!X.z || X.z.vie !== V.G.vie)) X.z = V.G.texture(X.toile);
  const foc = d.contains(document.activeElement) && document.activeElement === V.passer; ph = 2; brise = eclate = false; grains = []; X.te = X.rang > 4 ? T2.or : T2.eclat; X.depuis = X.complet ? saute ? .35 : 1 : 0; d.classList.remove("ciel", "la"); d.style.setProperty("--tt", CSS[X.rang]); d.dataset.rang = X.rang; V.passer.hidden = true; texte(X); place();
  if (!G || doux()) { V.art.replaceChildren(X.toile); V.art.classList.remove("tombe"); void V.art.offsetWidth; V.art.classList.add("tombe"); } else if (V.art.firstChild) V.art.replaceChildren();
  t0 = av = performance.now(); if (doux()) { t0 -= X.te * 1000 + 4000; eclat(); } else SON.joue("ombre", X.rang, t0);
  if (foc) V.passer.blur(); }

function tire(x, o){
  monte(); O = o || {}; const moi = ++jeton, d = V.d, neuf = d.hidden, p = apprete(x); if (p.pret) X = p.y; else X = { ...x }; X = Object.assign(X, { pret:p.pret, complet:!!O.complet && !doux() && !!V.G && V.G.ok, parti:false, vol:false, attend:false, attendu:false }); SON.voix(); SON.chut();
  if (!p.pret) p.fini.then(y => { if (moi !== jeton) return; Object.assign(X, y, { pret:true }); if (X.attend) revele(true); avance(O.suivants); }); else avance(O.suivants);
  boutons(); if (neuf) { d.hidden = false; d.classList.add("ouvre"); setTimeout(() => d.classList.remove("ouvre"), 320); document.documentElement.style.overflow = "hidden"; taille(); clic = -1e4; } d.style.setProperty("--tt", CSS[X.rang]); vus = lents = avant = 0; place();
  if (X.complet) { ph = 1; grains = []; brise = eclate = false; S.vol = [R() * 6, R() * 6]; d.classList.remove("la", "barre"); d.classList.add("ciel"); V.dit.innerHTML = ""; V.cred.textContent = ""; V.passer.hidden = false; V.passer.focus({ preventScroll:true }); t0 = av = performance.now() + (neuf ? 200 : 0); }
  else { ph = 0; if (neuf) d.classList.remove("la", "barre"); if (!X.pret) { d.classList.remove("la"); grains = []; } revele(true); }
  cancelAnimationFrame(raf); raf = requestAnimationFrame(image); }
function ferme(){ if (!V || V.d.hidden) return; const moi = ++jeton; ph = 0; cancelAnimationFrame(raf); grains = []; SON.chut(); SON.dort(); const d = V.d; d.classList.add("part"); setTimeout(() => { if (moi !== jeton) { d.classList.remove("part"); return; } d.hidden = true; d.classList.remove("part", "la", "barre", "ciel"); V.dit.innerHTML = ""; V.art.replaceChildren(); for (const v of pres.values()) if (V.G && v.pret) V.G.jette(v.y.z); pres.clear(); X = null; }, 240); if (![...document.querySelectorAll(".xov")].some(x => !x.hidden)) document.documentElement.style.overflow = ""; }

return { prepare:monte, tire, avance, ferme, ouvert:() => !!V && !V.d.hidden && !V.d.classList.contains("part"), _:{ SON, T1, T2, get ph(){ return ph; }, get eclate(){ return eclate; }, get q(){ return q1; }, get souffle(){ return souffle; }, get T(){ return (performance.now() - t0) / 1000; }, fige:x => { t0 = performance.now() - x * 1000; } } };
})();
