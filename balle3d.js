/* Les balles en vraie 3D (WebGL) : même matière et mêmes motifs que dans les jeux, sans aucune image.
   const b = Balle3D(boite) ; b.type('' | 'super' | 'hyper' | 'master') ; b.repos() ; b.lance() ; b.remue(n secousses) ; b.ouvre(n gerbes d'étoiles) ; b.ferme() */
window.Balle3D = (() => {
"use strict";
const VS = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
const FS = `precision highp float;
uniform vec2 res;uniform mat3 R;uniform vec3 pos;uniform float ang,led,lum,typ,haut,eto;
const float H=.97;
vec3 capot(vec3 q){float c=cos(ang),s=sin(ang);q.z+=H;q.yz=vec2(q.y*c-q.z*s,q.y*s+q.z*c);q.z-=H;return q;}
float seg(vec2 p,vec2 a,vec2 b){p-=a;b-=a;return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.));}
float bande(float x,float a,float b,float f){return smoothstep(a-f,a+f,x)*(1.-smoothstep(b-f,b+f,x));}
/* motif du dessus : x = couleur 2, y = couleur 3 (blanc) */
vec2 motif(vec3 n,float f){float x=abs(n.x);
 if(typ<.5)return vec2(0.);
 if(typ<1.5){float c=.47+.13*n.z;return vec2(bande(x,c-.13,c+.13,f)*smoothstep(.17-f,.17+f,n.y),0.);}
 if(typ<2.5){float v=bande(x,.33,.62,f),h=(1.-smoothstep(.34-f,.34+f,x))*bande(n.z,.14,.44,f)*step(0.,n.y);return vec2(max(v,h),0.);}
 vec3 d=normalize(vec3(.75,.60,.30));float b=smoothstep(.905-f*.5,.905+f*.5,dot(vec3(x,n.y,n.z),d));
 vec3 c=vec3(0.,.555,.832);float w=dot(n,c);vec2 u=vec2(n.x,dot(n,vec3(0.,.832,-.555)))/max(w,.01);u.x=abs(u.x);
 float m=min(seg(u,vec2(.15,-.105),vec2(.15,.105)),seg(u,vec2(.15,.105),vec2(0.,-.035)));return vec2(b,w>0.?1.-smoothstep(.03-f,.03+f,m):0.);}
float coque(vec3 q,float s){float r=length(q);vec3 n=q/max(r,.001);float e=0.;
 if(s>0.&&r>.8){vec2 m=motif(n,.022);e=m.x*(typ<1.5?.028:typ<2.5?.012:0.);if(typ>2.5){float k=dot(vec3(abs(n.x),n.y,n.z),normalize(vec3(.75,.60,.30)));e=.075*smoothstep(.90,.985,k)+.012*m.x;}}
 float g=1.-.03*(1.-smoothstep(.050,.080,abs(q.y)));
 return max(max(r-g-e,.83-r),-s*q.y+.004);}
float disque(vec3 q,float r,float z0,float z1,float a){vec2 d=abs(vec2(length(q.xy),q.z-(z0+z1)*.5))-vec2(r-a,(z1-z0)*.5-a);return min(max(d.x,d.y),0.)+length(max(d,0.))-a;}
vec2 carte(vec3 p){vec3 q=R*(p-pos);vec2 d=vec2(coque(q,-1.),1.);float u=coque(capot(q),1.);if(u<d.x)d=vec2(u,2.);
 float c=disque(q,.285,.78,1.0,.02);if(c<d.x)d=vec2(c,3.);c=disque(q,.198,.8,1.045,.028);if(c<d.x)d=vec2(c,4.);c=disque(q,.112,.8,1.072,.022);if(c<d.x)d=vec2(c,5.);return d;}
/* ce qui se reflète : une grande boîte à lumière, une plus petite à droite, le sol sombre */
float boite(vec3 d,vec3 c,vec2 t,float f){vec3 x=normalize(cross(vec3(0.,1.,0.),c)),y=cross(c,x);float w=dot(d,c);if(w<=0.)return 0.;vec2 u=abs(vec2(dot(d,x),dot(d,y))/w)-t;return (1.-smoothstep(-f,f,u.x))*(1.-smoothstep(-f,f,u.y));}
vec3 ciel(vec3 d){vec3 c=mix(vec3(.030,.034,.045),vec3(.30,.36,.44),smoothstep(-.15,.95,d.y));c+=vec3(1.,.985,.96)*13.*boite(d,normalize(vec3(-.52,.70,.50)),vec2(.27,.21),.10);c+=vec3(.75,.88,1.)*1.1*boite(d,normalize(vec3(.94,.10,.02)),vec2(.13,.55),.14);c+=vec3(.55,.6,.7)*.5*smoothstep(-.35,-1.,d.y);return c;}
void main(){vec2 v=(gl_FragCoord.xy-.5*res)/res.y*haut;vec3 ro=vec3(0.,2.55,9.),ta=vec3(0.,.42,0.),w=normalize(ta-ro),x=normalize(cross(w,vec3(0.,1.,0.))),y=cross(x,w);vec3 rd=normalize(w*9.244+x*v.x+y*v.y);
 vec4 o=vec4(0.);float ok3=0.;
 float ts=(-1.-ro.y)/rd.y;if(ts>0.){vec3 g=ro+rd*ts;float h=max(pos.y,0.);vec2 k=(g.xz-pos.xz)/vec2(1.+h*.35,.92+h*.35);float r=length(k);o.a=.62*exp(-r*r*2.1)/(1.+h*1.6)+.30*exp(-r*r*14.)*exp(-h*5.);}
 vec3 cb=pos+vec3(0.,ang>.01?.55:0.,0.);float rb=ang>.01?2.35:1.14;vec3 oc=ro-cb;float b=dot(oc,rd),c=dot(oc,oc)-rb*rb,h=b*b-c;
 if(h>0.){h=sqrt(h);float t=-b-h,f=-b+h;vec2 m=vec2(1.);bool ok=false;for(int i=0;i<88;i++){m=carte(ro+rd*t);if(m.x<.0016){ok=true;break;}t+=m.x*.86;if(t>f)break;}
  if(ok){ok3=1.;vec3 p=ro+rd*t,n;vec2 e=vec2(.0022,-.0022);n=normalize(e.xyy*carte(p+e.xyy).x+e.yyx*carte(p+e.yyx).x+e.yxy*carte(p+e.yxy).x+e.xxx*carte(p+e.xxx).x);
   vec3 q=R*(p-pos),L=normalize(vec3(-.48,.80,.50)),al=vec3(.95,.955,.975),em=vec3(0.);float br=.045,met=0.,oc2=1.;
   if(m.y<2.5){bool hau=m.y>1.5;vec3 u=hau?capot(q):q;float r=length(u);vec3 k=u/r;bool ext=r>.945;
    if(ext){if(abs(u.y)<.080){al=vec3(.016,.017,.021);br=.05;}
     else if(hau){vec2 z=motif(k,.007);vec3 a,b2;if(typ<.5){a=vec3(.80,.022,.028);b2=a;}else if(typ<1.5){a=vec3(.030,.16,.66);b2=vec3(.80,.030,.030);}else if(typ<2.5){a=vec3(.028,.030,.036);b2=vec3(.92,.58,.010);}else{a=vec3(.235,.040,.50);b2=vec3(.86,.105,.42);}al=mix(mix(a,b2,z.x),vec3(.92),z.y);
      float bord=motif(k,.03).x;if(typ>.5)oc2*=1.-.35*smoothstep(0.,1.,bord*(1.-bord)*4.)*(1.-z.x);}
     oc2*=mix(.55,1.,smoothstep(.080,.15,abs(u.y)));}
    else if(r>.85&&abs(u.y)<.02){al=vec3(.20,.21,.23);met=.6;}
    else{al=vec3(.30,.32,.35);if(hau)al=mix(al,typ<.5?vec3(.62,.05,.05):typ<1.5?vec3(.05,.17,.58):typ<2.5?vec3(.52,.36,.04):vec3(.34,.07,.58),.62);met=.75;br=.25;float pr=smoothstep(1.,.0,abs(u.y));em=vec3(.55,.93,1.)*lum*(hau?.05+.22*smoothstep(.75,-.6,k.z):.20+.95*smoothstep(-.1,1.,abs(u.y)));al*=.55+.45*pr;}
    if(ext&&m.y<2.5){float rr=length(q.xy);if(q.z>0.)oc2*=mix(.45,1.,smoothstep(.27,.36,rr));}}
   else if(m.y<3.5){al=vec3(.016,.017,.021);}
   else if(m.y<4.5){al=vec3(.84,.85,.88);oc2*=mix(.45,1.,smoothstep(.105,.140,length(q.xy)))*mix(1.,.7,smoothstep(.17,.2,length(q.xy)));}
   else{al=mix(vec3(.90,.91,.94),vec3(.62,.006,.014),led);em=vec3(.62,.0,.012)*led+vec3(.6,.95,1.)*lum*.35;}
   float nl=dot(n,L),di=smoothstep(-.35,1.,nl);di*=di;float sol=.5-.5*n.y;vec3 r2=reflect(rd,n);float fr=pow(1.-max(dot(n,-rd),0.),5.);
   vec3 col=al*(di*1.42+vec3(.17,.19,.23)*(.6+.4*n.y)+vec3(.40,.39,.41)*sol)*oc2*(1.-met);
   vec3 F=mix(vec3(br),al,met);F+=(1.-F)*fr*.55;col+=ciel(r2)*F*mix(1.,oc2,.6)+vec3(1.,.97,.93)*(pow(max(dot(r2,normalize(vec3(-.52,.70,.50))),0.),14.)*.13*(1.-met));col+=em;
   if(ang>.05){vec3 lp=pos+vec3(0.,.1,0.)*R;float d=length(p-lp);if(m.y<3.5&&m.y>1.5)col+=al*vec3(.5,.9,1.)*lum*.25/(1.+d*d*2.);}
   col=mix(col,1.-exp(-col*1.12),smoothstep(.35,1.1,max(col.r,max(col.g,col.b))));o=vec4(pow(max(col,0.),vec3(.4545)),1.);}}
 if(lum>.001){vec3 lp=pos+vec3(0.,.22,.0)*R-ro;float tl=dot(lp,rd);float d=length(lp-rd*tl);vec2 bo=smoothstep(vec2(0.),vec2(.24),.5-abs(gl_FragCoord.xy/res-.5));float g=lum*(.62*exp(-d*d*2.4)+.20*exp(-d*.95))*bo.x*bo.y;vec2 c0=vec2(dot(lp,x),dot(lp,y))/dot(lp,w)*9.244,z=v-c0;float th=atan(z.x,z.y),ra=pow(.5+.5*sin(th*7.+.6),5.)+.7*pow(.5+.5*sin(th*12.-1.),7.);g+=lum*.34*ra*exp(-length(z)*1.05)*smoothstep(-.35,.55,z.y/max(length(z),.01)+.25)*bo.x*bo.y*(ok3>.5?.25:1.);
  vec3 l=mix(vec3(.45,.92,1.),vec3(1.),exp(-d*d*3.));g=min(g,1.);o.rgb+=l*g*(1.-o.rgb*.55);o.a=max(o.a,min(1.,g*.9));}
 if(eto>.001&&eto<.999){vec3 lp=pos+vec3(0.,.22,.0)-ro;vec2 c0=vec2(dot(lp,x),dot(lp,y))/dot(lp,w)*9.244;for(int i=0;i<9;i++){float f=float(i),th=-1.35+f*.3375+.12*sin(f*9.),di=(1.15+.55*fract(f*.618))*(1.-pow(1.-eto,2.4));vec2 z=v-c0-vec2(sin(th),cos(th)*.92-eto*eto*.35)*di;float ta=(.115+.075*fract(f*.37))*(1.-eto*.55),k=ta*ta/(abs(z.x)*abs(z.y)*26.+dot(z,z)*2.2+ta*ta*.10);k=min(1.,pow(k*.36,1.6))*(1.-smoothstep(.55,1.,eto))*smoothstep(0.,.06,eto)*smoothstep(.62,.25,length(z));vec3 l=mod(f,3.)<.5?vec3(1.,.93,.70):mod(f,3.)<1.5?vec3(1.):vec3(.62,1.,.96);o.rgb=mix(o.rgb,l,k);o.a=max(o.a,k);}}
 gl_FragColor=vec4(min(o.rgb,1.),o.a);}`;
const TYPES = { "":0, poke:0, super:1, hyper:2, master:3 }, doux = matchMedia("(prefers-reduced-motion:reduce)");
const X = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }, Y = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; }, Z = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
const fois = (A, B) => { const M = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) M.push(A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]); return M; };
const borne = x => Math.max(0, Math.min(1, x)), lisse = x => { x = borne(x); return x * x * (3 - 2 * x); };
/* suite de points [moment, valeur], passage doux de l'un à l'autre */
const suite = (P, t) => { for (let i = 1; i < P.length; i++) if (t <= P[i][0]) return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * lisse((t - P[i - 1][0]) / (P[i][0] - P[i - 1][0])); return P[P.length - 1][1]; };
return function Balle3D(boite, o = {}){
  const cv = document.createElement("canvas"); cv.className = "b3d"; cv.setAttribute("aria-hidden", "true"); boite.append(cv);
  const gl = cv.getContext("webgl", { alpha:true, premultipliedAlpha:true, antialias:false, powerPreference:"low-power", failIfMajorPerformanceCaveat:true }); if (!gl) { cv.remove(); return null; }
  let U = {}, perdu = false, pret = false, rate = false, mou = 0, ech = 1; const HAUT = o.haut || 3.7;
  /* la préparation se fait en arrière-plan quand le navigateur sait le faire ; d'ici là pret() répond non */
  const monte = () => { const p = gl.createProgram(), H = [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].map(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); return h; }); gl.linkProgram(p); const x = gl.getExtension("KHR_parallel_shader_compile");
    const fin = () => { if (gl.isContextLost()) return; if (x && !gl.getProgramParameter(p, x.COMPLETION_STATUS_KHR)) { setTimeout(fin, 60); return; }
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn("balle 3D", H.map(h => gl.getShaderInfoLog(h)).join("")); rate = true; return; }
      gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(p, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); U = {}; ["res", "R", "pos", "ang", "led", "lum", "typ", "haut", "eto"].forEach(k => U[k] = gl.getUniformLocation(p, k)); pret = true; dessine(true); };
    fin(); };
  const s = { x:0, y:0, R:X(0), ang:0, led:0, lum:0, typ:0, eto:0 }; let raf = 0, sc = null;
  const dessine = mini => { if (!pret) return; const d = Math.min(3, (window.devicePixelRatio || 1) * 2); let w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (!w || !h) { if (mini !== true) return; w = h = 2; } const k = ech * Math.min(1, Math.sqrt(1.1e6 / (w * h))); w = Math.round(w * k); h = Math.round(h * k); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h); gl.uniform2f(U.res, w, h); gl.uniformMatrix3fv(U.R, false, s.R); gl.uniform3f(U.pos, s.x, s.y, 0); gl.uniform1f(U.ang, s.ang); gl.uniform1f(U.led, s.led); gl.uniform1f(U.lum, s.lum); gl.uniform1f(U.typ, s.typ); gl.uniform1f(U.haut, HAUT); gl.uniform1f(U.eto, s.eto); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  cv.addEventListener("webglcontextlost", e => { e.preventDefault(); perdu = true; pret = false; }); cv.addEventListener("webglcontextrestored", () => { perdu = false; monte(); });
  /* une seule animation à la fois : f(0..1) règle l'état ; rien ne tourne au repos */
  const joue = (ms, f) => new Promise(ok => { cancelAnimationFrame(raf); if (sc) sc(false); sc = ok; if (doux.matches) ms = 1; let t0 = 0, av = 0, lent = 0; const pas = t => { t0 = t0 || t; if (av && t - av > 42 && ++lent > 5) { ech = Math.max(.5, ech * .8); lent = 0; } if (av && t - av > 160 && ++mou > 3) { rate = true; pret = false; } av = t; // appareil lent : image un peu moins fine ; vraiment trop lent : on renonce, le dessin prend le relais
     const k = borne((t - t0) / ms); f(k); dessine(); if (k < 1) raf = requestAnimationFrame(pas); else { sc = null; ok(true); } }; raf = requestAnimationFrame(pas); });
  const arrete = () => { cancelAnimationFrame(raf); if (sc) { sc(false); sc = null; } };
  const pose = () => { s.x = s.y = s.ang = s.led = s.lum = s.eto = 0; s.R = X(0); };
  const bond = (t, a, b, h) => { const k = (t - a) / (b - a); return 4 * h * k * (1 - k); };
  const F = {
    lance:k => { pose(); const D = Math.min(HAUT * .5 * cv.clientWidth / cv.clientHeight + 1.2, 9), p = borne(k / .64), q = Math.PI * 2 * (1 - borne(k / .84)) ** 1.6; s.x = -D * (1 - p); s.y = k < .64 ? .3 * (1 - p) * (1 - p) + bond(p, 0, 1, .98) : k < .84 ? bond(k, .64, .84, .34) : bond(Math.min(k, .96), .84, .96, .07); s.R = fois(Z(q * 2), X(q)); },
    remue:(k, n = 1) => { s.ang = s.lum = s.y = s.eto = 0; const t = k >= 1 ? 1 : (k * n) % 1, a = suite([[0, 0], [.17, .44], [.4, -.38], [.6, .13], [.76, 0], [1, 0]], t); s.R = Z(a); s.x = -a; s.led = t > .07 && t < .6 && k < 1 ? 1 : 0; },
    ouvre:(k, n, x, y) => { const m = k * n, t = borne(m / .34), c = 1.7, q = 1 - lisse(m / .16); s.led = 0; s.x = x * q; s.y = y * q; s.R = Y(-.62 * lisse(m / .42)); s.ang = Math.min(1.72, 1.42 * (1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2)); s.lum = suite([[0, .2], [.14, 1.9], [.7, .85], [1, .8]], m); s.eto = k < 1 ? borne((m % 1 - .06) / .94) : 0; } };
  monte(); // finit par un premier dessin tout petit, même caché : la carte graphique est prête avant le premier lancer
  const api = { cv, s, dessine,
    type:t => { s.typ = TYPES[t] || 0; dessine(); }, repos:() => { arrete(); pose(); dessine(); },
    lance:(ms = 780) => joue(ms, F.lance), remue:(n = 1, ms = 500) => joue(ms * n, k => F.remue(k, n)), ouvre:(n = 1, ms = 950) => { const x = s.x, y = s.y; return joue(ms * n, k => F.ouvre(k, n, x, y)); }, ferme:(ms = 170) => { const a = s.ang, l = s.lum; s.eto = 0; return joue(ms, k => { s.ang = a * (1 - k * k); s.lum = l * (1 - k); s.R = Y(-.62 * (a ? s.ang / a : 0)); }); },
    pret:() => pret && !perdu, encours:() => !pret && !perdu && !rate };
  if (window.ResizeObserver) new ResizeObserver(() => { if (!raf || !sc) dessine(); }).observe(cv);
  return api; };
})();
