/* Les balles en vraie 3D (WebGL) : 39 balles, motifs peints par le code (PEAUX), sans aucune image.
   const b = Balle3D(boite) ; b.type('' | 'super' | 'love' | …) ; b.repos() ; b.lance() ; b.remue(n secousses) ; b.ouvre(n gerbes d'étoiles) ; b.ferme() */
window.Balle3D = (() => {
"use strict";
const VS = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
const FS = `precision highp float;
uniform vec2 res;uniform mat3 R;uniform vec3 pos,cI,opt;uniform float ang,led,lum,haut,eto,mb,mat,ray;uniform vec4 cA,cB,cC,s1,s2;uniform sampler2D tex; // opt : barres de la Super Ball, ferrures d'Hisui, ailes de l'Ultra Ball
const float H=.97;
vec3 capot(vec3 q){float c=cos(ang),s=sin(ang);q.z+=H;q.yz=vec2(q.y*c-q.z*s,q.y*s+q.z*c);q.z-=H;return q;}
float bande(float x,float a,float b,float f){return smoothstep(a-f,a+f,x)*(1.-smoothstep(b-f,b+f,x));}
float coque(vec3 q,float s){float r=length(q),e=0.,y=abs(q.y);vec3 n=q/max(r,.001);
 if(s>0.&&r>.8){float x=abs(n.x);if(opt.x>.5){float c=.47+.13*n.z;e=.028*bande(x,c-.13,c+.13,.022)*smoothstep(.148,.192,n.y);}if(mb>0.)e=mb*smoothstep(.90,.985,dot(vec3(x,n.y,n.z),vec3(.7454,.5963,.2981)));}
 float d=r-e-(opt.y>.5?1.+.045*(1.-smoothstep(.085,.125,y)):1.-.03*(1.-smoothstep(.050,.080,y)));
 if(s>0.){vec3 p=vec3(abs(q.x),q.yz);if(s1.w>0.)d=min(d,length(p-s1.xyz)-s1.w);if(s2.w>0.)d=min(d,length(p-s2.xyz)-s2.w);}
 return max(max(d,.83-r),-s*q.y+.004);}
/* une aile dorée (Ultra Ball), les autres par symétrie */
float aile(vec3 q,float s){vec3 p=vec3(abs(q.x),q.y*s,q.z)-vec3(.66,.60,.47);p=vec3(dot(p,vec3(.522,.475,-.708)),dot(p,vec3(-.673,.739,0.)),dot(p,vec3(.523,.477,.706)));vec3 r=vec3(.56,.17-.10*clamp(p.x+.1,0.,.6),.10);float a=length(p/r),b=length(p/(r*r));return max(max(a*(a-1.)/max(b,.001),.84-length(q)),.012-q.y*s);}
float disque(vec3 q,float r,float z0,float z1,float a){vec2 d=abs(vec2(length(q.xy),q.z-(z0+z1)*.5))-vec2(r-a,(z1-z0)*.5-a);return min(max(d.x,d.y),0.)+length(max(d,0.))-a;}
vec2 carte(vec3 p){vec3 q=R*(p-pos),k=capot(q);float h=opt.y;vec2 d=vec2(coque(q,-1.),1.);float u=coque(k,1.);if(u<d.x)d=vec2(u,2.);
 float c=disque(q,.285+.045*h,.78,1.0+.07*h,.02);if(c<d.x)d=vec2(c,3.);c=disque(q,.198+.03*h,.8,1.045+.05*h,.028);if(c<d.x)d=vec2(c,4.);c=disque(q,.112,.8,1.072+.06*h,.022);if(c<d.x)d=vec2(c,5.);
 if(h>.5){c=min(disque(k.xzy,.25,.9,1.045,.03),disque(k.xzy,.15,.9,1.11,.03));vec3 b=abs(q-vec3(0.,-.19,1.08))-vec3(.040,.13,.03);c=min(c,length(max(b,0.))+min(max(b.x,max(b.y,b.z)),0.)-.035);if(c<d.x)d=vec2(c,6.);}
 if(opt.z>.5){c=min(aile(q,-1.),aile(k,1.));if(c<d.x)d=vec2(c,7.);}
 return d;}
/* ce qui se reflète : une grande boîte à lumière, une plus petite à droite, le sol sombre */
float boite(vec3 d,vec3 c,vec2 t,float f){vec3 x=normalize(cross(vec3(0.,1.,0.),c)),y=cross(c,x);float w=dot(d,c);if(w<=0.)return 0.;vec2 u=abs(vec2(dot(d,x),dot(d,y))/w)-t;return (1.-smoothstep(-f,f,u.x))*(1.-smoothstep(-f,f,u.y));}
vec3 ciel(vec3 d){vec3 c=mix(vec3(.030,.034,.045),vec3(.30,.36,.44),smoothstep(-.15,.95,d.y));c+=vec3(1.,.985,.96)*13.*boite(d,normalize(vec3(-.52,.70,.50)),vec2(.27,.21),.10);c+=vec3(.75,.88,1.)*1.1*boite(d,normalize(vec3(.94,.10,.02)),vec2(.13,.55),.14);c+=vec3(.55,.6,.7)*.5*smoothstep(-.35,-1.,d.y);return c;}
void main(){vec2 v=(gl_FragCoord.xy-.5*res)/res.y*haut;vec3 ro=vec3(0.,2.55,9.),ta=vec3(0.,.42,0.),w=normalize(ta-ro),x=normalize(cross(w,vec3(0.,1.,0.))),y=cross(x,w);vec3 rd=normalize(w*9.244+x*v.x+y*v.y);
 vec4 o=vec4(0.);float ok3=0.;
 float ts=(-1.-ro.y)/rd.y;if(ts>0.){vec3 g=ro+rd*ts;float h=max(pos.y,0.);vec2 k=(g.xz-pos.xz)/vec2(1.+h*.35,.92+h*.35);float r=length(k);o.a=.62*exp(-r*r*2.1)/(1.+h*1.6)+.30*exp(-r*r*14.)*exp(-h*5.);}
 vec3 cb=pos+vec3(0.,ang>.01?.55:0.,0.);float rb=ang>.01?2.35:ray;vec3 oc=ro-cb;float b=dot(oc,rd),c=dot(oc,oc)-rb*rb,h=b*b-c;
 if(h>0.){h=sqrt(h);float t=-b-h,f=-b+h;vec2 m=vec2(1.);bool ok=false;for(int i=0;i<88;i++){m=carte(ro+rd*t);if(m.x<.0016){ok=true;break;}t+=m.x*.86;if(t>f)break;}
  if(ok){ok3=1.;vec3 p=ro+rd*t,n;vec2 e=vec2(.0022,-.0022);n=normalize(e.xyy*carte(p+e.xyy).x+e.yyx*carte(p+e.yyx).x+e.yxy*carte(p+e.yxy).x+e.xxx*carte(p+e.xxx).x);
   vec3 q=R*(p-pos),L=normalize(vec3(-.48,.80,.50)),al=vec3(.95,.955,.975),em=vec3(0.);float br=.045,met=0.,oc2=1.;
   if(m.y<2.5){bool hau=m.y>1.5;vec3 u=hau?capot(q):q;float r=length(u);vec3 k=u/r;bool ext=r>.945;
    if(ext){float y=abs(u.y);vec2 t=k.xz/max(length(k.xz),.0001)*sqrt(max(0.,1.-abs(k.y)))*.484375;al=pow(texture2D(tex,vec2((hau?.25:.75)+t.x*.5,.5+t.y)).rgb,vec3(2.2));
     if(opt.y>.5&&y<.118){al=vec3(.15,.155,.165);met=.5;br=.06;}else if(y>.08&&!hau)br=mat;
     oc2*=opt.y>.5?mix(.6,1.,smoothstep(.118,.19,y)+step(y,.118)):mix(.55,1.,smoothstep(.080,.15,y));}
    else if(r>.85&&abs(u.y)<.02){al=vec3(.20,.21,.23);met=.6;}
    else{al=vec3(.30,.32,.35);if(hau)al=mix(al,cI,.62);met=.75;br=.25;float pr=smoothstep(1.,.0,abs(u.y));em=vec3(.55,.93,1.)*lum*(hau?.05+.22*smoothstep(.75,-.6,k.z):.20+.95*smoothstep(-.1,1.,abs(u.y)));al*=.55+.45*pr;}
    if(ext&&m.y<2.5){float rr=length(q.xy);if(q.z>0.)oc2*=mix(.45,1.,smoothstep(.27+.05*opt.y,.36+.05*opt.y,rr));}}
   else if(m.y<3.5){al=cA.rgb;met=cA.w;}
   else if(m.y<4.5){al=cB.rgb;met=cB.w;oc2*=mix(.45,1.,smoothstep(.105,.140,length(q.xy)))*mix(1.,.7,smoothstep(.17,.2,length(q.xy)));}
   else if(m.y>6.5){al=vec3(.90,.66,.10);met=.22;br=.08;}
   else if(m.y>5.5){al=vec3(.17,.175,.185);met=.5;br=.06;}
   else{al=mix(cC.rgb,vec3(.62,.006,.014),led);met=cC.w*(1.-led);em=vec3(.62,.0,.012)*led+vec3(.6,.95,1.)*lum*.35;}
   float nl=dot(n,L),di=smoothstep(-.35,1.,nl);di*=di;float sol=.5-.5*n.y;vec3 r2=reflect(rd,n);float fr=pow(1.-max(dot(n,-rd),0.),5.);
   vec3 col=al*(di*1.42+vec3(.17,.19,.23)*(.6+.4*n.y)+vec3(.40,.39,.41)*sol)*oc2*(1.-met);
   vec3 F=mix(vec3(br),al,met);F+=(1.-F)*fr*.55;col+=ciel(r2)*F*mix(1.,oc2,.6)+vec3(1.,.97,.93)*(pow(max(dot(r2,normalize(vec3(-.52,.70,.50))),0.),14.)*.13*(1.-met));col+=em;
   if(ang>.05){vec3 lp=pos+vec3(0.,.1,0.)*R;float d=length(p-lp);if(m.y<3.5&&m.y>1.5)col+=al*vec3(.5,.9,1.)*lum*.25/(1.+d*d*2.);}
   col=mix(col,1.-exp(-col*1.12),smoothstep(.35,1.1,max(col.r,max(col.g,col.b))));o=vec4(pow(max(col,0.),vec3(.4545)),1.);}}
 if(lum>.001){vec3 lp=pos+vec3(0.,.22,.0)*R-ro;float tl=dot(lp,rd);float d=length(lp-rd*tl);vec2 bo=smoothstep(vec2(0.),vec2(.24),.5-abs(gl_FragCoord.xy/res-.5));float g=lum*(.62*exp(-d*d*2.4)+.20*exp(-d*.95))*bo.x*bo.y;vec2 c0=vec2(dot(lp,x),dot(lp,y))/dot(lp,w)*9.244,z=v-c0;float th=atan(z.x,z.y),ra=pow(.5+.5*sin(th*7.+.6),5.)+.7*pow(.5+.5*sin(th*12.-1.),7.);g+=lum*.34*ra*exp(-length(z)*1.05)*smoothstep(-.35,.55,z.y/max(length(z),.01)+.25)*bo.x*bo.y*(ok3>.5?.25:1.);
  vec3 l=mix(vec3(.45,.92,1.),vec3(1.),exp(-d*d*3.));g=min(g,1.);o.rgb+=l*g*(1.-o.rgb*.55);o.a=max(o.a,min(1.,g*.9));}
 if(eto>.001&&eto<.999){vec3 lp=pos+vec3(0.,.22,.0)-ro;vec2 c0=vec2(dot(lp,x),dot(lp,y))/dot(lp,w)*9.244;for(int i=0;i<9;i++){float f=float(i),th=-1.35+f*.3375+.12*sin(f*9.),di=(1.15+.55*fract(f*.618))*(1.-pow(1.-eto,2.4));vec2 z=v-c0-vec2(sin(th),cos(th)*.92-eto*eto*.35)*di;float ta=(.115+.075*fract(f*.37))*(1.-eto*.55),k=ta*ta/(abs(z.x)*abs(z.y)*26.+dot(z,z)*2.2+ta*ta*.10);k=min(1.,pow(k*.36,1.6))*(1.-smoothstep(.55,1.,eto))*smoothstep(0.,.06,eto)*smoothstep(.62,.25,length(z));vec3 l=mod(f,3.)<.5?vec3(1.,.93,.70):mod(f,3.)<1.5?vec3(1.):vec3(.62,1.,.96);o.rgb=mix(o.rgb,l,k);o.a=max(o.a,k);}}
 gl_FragColor=vec4(min(o.rgb,1.),o.a);}`;
/* ---- la peau de chaque balle, peinte sur une petite toile : à gauche le dessus, à droite le dessous (vus du pôle) ---- */
const PEAUX = (() => {
  const N = "#27282C", B = "#FAFAFC", rad = Math.PI / 180; let x, S = 1, M = 1; // S : 1 dessus, -1 dessous ; M : miroir gauche/droite
  const dir = (lo, la) => { lo *= rad; la *= rad; return [Math.sin(lo) * Math.cos(la), Math.sin(la), Math.cos(lo) * Math.cos(la)]; };
  const pt = d => { const l = Math.hypot(d[0], d[2]) || 1e-6, r = Math.sqrt(Math.max(0, 1 - S * d[1])) * 248 / l; return [(S > 0 ? 256 : 768) + M * d[0] * r, 256 + d[2] * r]; };
  const chemin = L => { L.forEach((d, i) => { const p = pt(d); i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); }); x.closePath(); };
  const plein = (L, c) => { x.beginPath(); chemin(L); x.fillStyle = c; x.fill(); };
  /* repère posé à plat en (longitude, latitude), tourné de rot : u à droite, v en haut, en degrés */
  const plan = (lo, la, rot = 0) => { const c = dir(lo, la), e = [Math.cos(lo * rad), 0, -Math.sin(lo * rad)], n = [-Math.sin(lo * rad) * Math.sin(la * rad), Math.cos(la * rad), -Math.cos(lo * rad) * Math.sin(la * rad)], C = Math.cos(rot * rad), Q = Math.sin(rot * rad);
    return (a, b) => { const u = (a * C - b * Q) * rad, v = (a * Q + b * C) * rad, t = Math.hypot(u, v) || 1e-9, k = Math.sin(t) / t, w = Math.cos(t); return [0, 1, 2].map(i => c[i] * w + (e[i] * u + n[i] * v) * k); }; };
  const forme = (P, L, c) => { const D = []; L.forEach((a, i) => { const b = L[(i + 1) % L.length]; for (let k = 0; k < 8; k++) D.push(P(a[0] + (b[0] - a[0]) * k / 8, a[1] + (b[1] - a[1]) * k / 8)); }); plein(D, c); };
  const rond = (P, u, v, a, b = a, rot = 0) => Array.from({ length:64 }, (_, i) => { const t = i * Math.PI / 32, p = a * Math.cos(t), q = b * Math.sin(t), C = Math.cos(rot * rad), Q = Math.sin(rot * rad); return P(u + p * C - q * Q, v + p * Q + q * C); });
  const disque = (lo, la, r, c, r2 = r, rot = 0) => plein(rond(plan(lo, la), 0, 0, r, r2, rot), c);
  const anneau = (lo, la, a, b, c) => { const P = plan(lo, la); x.beginPath(); chemin(rond(P, 0, 0, b)); chemin(rond(P, 0, 0, a)); x.fillStyle = c; x.fill("evenodd"); };
  const trait = (P, L, w, c) => { for (let i = 0; i + 1 < L.length; i++) { const [a, b] = [L[i], L[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, p = [-(b[1] - a[1]) / l * w, (b[0] - a[0]) / l * w]; forme(P, [[a[0] + p[0], a[1] + p[1]], [b[0] + p[0], b[1] + p[1]], [b[0] - p[0], b[1] - p[1]], [a[0] - p[0], a[1] - p[1]]], c); } L.forEach(a => plein(rond(P, a[0], a[1], w), c)); };
  const arc = (r, a, b, n = 24, r2 = r) => Array.from({ length:n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * rad; return [r * Math.cos(t), r2 * Math.sin(t)]; });
  /* tout ce qui est plus haut (dessus) ou plus bas (dessous) que la ligne f(longitude) */
  const cap = (f, c) => plein(Array.from({ length:361 }, (_, i) => dir(i, S * (typeof f === "number" ? f : f(i)))), c);
  const deux = f => { f(1); M = -1; f(-1); M = 1; };
  const fond = c => { x.fillStyle = c; x.fillRect(S > 0 ? 0 : 512, 0, 512, 512); };
  /* bande qui passe par-dessus la balle, entre x = a et x = b (a et b peuvent dépendre de z) */
  const arceau = (a, b, y0, c) => { const bord = f => { const L = []; for (let p = 0; p <= 180; p += 3) { let v = f(0), z = 0, y = 0; for (let k = 0; k < 6; k++) { const w = Math.sqrt(1 - v * v); z = w * Math.cos(p * rad); y = w * Math.sin(p * rad); v = f(z); } if (y >= y0) L.push([v, y, z]); } return L; }; plein([...bord(a), ...bord(b).reverse()], c); };
  const tri = (a, n, d = 0) => { const t = (((a + d) * n / 360) % 1 + 1) % 1; return Math.abs(t * 2 - 1); }; // dents de scie 0..1
  const hasard = g => () => (g = (g * 16807) % 2147483647) / 2147483647;
  const tache = (lo, la, r, c, h) => { const P = plan(lo, la), q = [h() * 6, h() * 6, h() * 6]; plein(Array.from({ length:48 }, (_, i) => { const t = i * Math.PI / 24, k = r * (1 + .30 * Math.sin(2 * t + q[0]) + .20 * Math.sin(3 * t + q[1]) + .10 * Math.sin(5 * t + q[2])); return P(k * 1.35 * Math.cos(t), k * .8 * Math.sin(t)); }), c); };
  const ombre = (f, b = 7) => { x.shadowColor = "rgba(0,0,0,.38)"; x.shadowBlur = b; f(); x.shadowBlur = 0; x.shadowColor = "transparent"; };
  const degrade = L => { const g = x.createRadialGradient(S > 0 ? 256 : 768, 256, 0, S > 0 ? 256 : 768, 256, 248); L.forEach(([k, c]) => g.addColorStop(k, c)); fond(g); };
  const bois = () => { fond("#C39A62"); const h = hasard(7); for (let i = 0; i < 26; i++) { const z = -1 + i * .08; x.beginPath(); for (let k = 0; k <= 40; k++) { const X = -1.05 + k * .0525, Z = z + .055 * Math.sin(X * 3.1 + i * .35) + .03 * Math.sin(X * 7 + i); const px = 768 + X * 250, py = 256 + Z * 250; k ? x.lineTo(px, py) : x.moveTo(px, py); } x.strokeStyle = h() > .5 ? "rgba(120,78,34,.42)" : "rgba(238,206,150,.38)"; x.lineWidth = 2 + h() * 5; x.stroke(); } };
  const METAL = { a:"#5A5C61", am:.5, b:"#3C3E43", bm:.4, c:"#8A8D94", cm:.55, his:1, mat:.016 };
  const lourde = { ...METAL, mat:.05, s1:[.60, .66, .20, .33], bas:() => fond("#2E2F33") };
  const embleme = (P, c) => { trait(P, [[0, 9], [8, 0], [0, -9], [-8, 0], [0, 9]], 1.3, c); trait(P, [[0, 3.4], [3, 0], [0, -3.4]], 1.1, c); trait(P, [[-13, 6], [-13, -6]], 1.1, c); trait(P, [[13, 6], [13, -6]], 1.1, c); };
  const L = {
    "":{ i:"#C23A3A", haut:() => fond("#E62D32") },
    super:{ i:"#3B72C8", sup:1, haut:() => { fond("#346FD3"); deux(() => ombre(() => arceau(z => .34 + .13 * z, z => .60 + .13 * z, .17, "#E63434"))); } },
    hyper:{ i:"#BFA03A", haut:() => { fond("#323438"); ombre(() => { deux(() => arceau(() => .33, () => .62, 0, "#F6C71F")); const q = []; for (let k = 0; k <= 12; k++) { const X = -.36 + .06 * k; q.push([X, Math.sqrt(1 - X * X - .44 * .44), .44]); } for (let k = 12; k >= 0; k--) { const X = -.36 + .06 * k; q.push([X, Math.sqrt(1 - X * X - .14 * .14), .14]); } plein(q, "#F6C71F"); }, 5); } },
    master:{ i:"#A04CC8", mb:.075, haut:() => { fond("#843BBA"); deux(() => disque(68.3, 36.6, 25.2, "#EE5CAC")); trait(plan(0, 33.7), [[-8.6, -6], [-8.6, 6], [0, -2], [8.6, 6], [8.6, -6]], 1.75, "#F5F5F5"); } },
    safari:{ i:"#6F8A55", haut:() => { fond("#6F8C58"); const h = hasard(41); ["#D9934E", "#4F6E46", "#E0A869", "#A9B57C", "#C97B3C", "#567A4C"].forEach((c, k) => { for (let i = 0; i < 9; i++) tache(i * 40 + k * 17 + h() * 22, 12 + h() * 74, 9 + h() * 6, c, h); }); } },
    appat:{ i:"#2C9BA8", haut:() => { fond("#129DB0"); forme(plan(0, 60), [[-46, 46], [-34, -10], [-22, -46], [22, -46], [34, -10], [46, 46], [20, 62], [-20, 62]], "#6FD0DA"); forme(plan(0, 60), [[-34, 46], [-25, -8], [-15, -44], [15, -44], [25, -8], [34, 46], [14, 58], [-14, 58]], "#F0605F"); const P = plan(0, 50); [-13, 0, 13].forEach(u => { trait(P, [[u, -13], [u, 13]], 3.6, "#B9651B"); trait(P, [[u, -13], [u, 13]], 2.4, "#FFD84A"); }); } },
    compet:{ i:"#C8483C", haut:() => { fond("#E8432F"); const P = plan(0, 48); trait(P, arc(17, 28, 332), 4.2, B); plein(rond(P, 0, 0, 6.5), B); trait(P, [[0, 0], [14, 0]], 2.4, B); forme(P, [[-34, 5], [-17, 8], [-17, -8], [-34, -5]], B); forme(P, [[34, 5], [24, 7], [24, -7], [34, -5]], B); } },
    copain:{ i:"#4A9A5A", haut:() => { fond("#2DA552"); [[-26, 34, "r", 20], [2, 60, "o", 80], [30, 40, "r", -35], [-60, 22, "r", 60], [62, 18, "r", 10], [-58, 56, "o", -20], [58, 58, "r", 40], [0, 88, "r", 0], [100, 30, "o", 0], [-104, 34, "r", 0], [150, 40, "r", 30], [-150, 50, "r", 10], [180, 20, "o", 0]].forEach(([a, b, c, r]) => { disque(a, b, 9.6, c === "r" ? "#8E1F1B" : "#B5650F", 6.2, r); disque(a, b, 8.2, c === "r" ? "#EE3F30" : "#FFC02E", 4.9, r); disque(a - 2, b + 1.5, 2.6, c === "r" ? "#FF8D78" : "#FFE79A", 1.5, r); }); } },
    love:{ i:"#D65A9C", haut:() => { fond("#E23E98"); const P = plan(0, 48), c = k => Array.from({ length:80 }, (_, i) => { const t = i * Math.PI / 40; return P(k * 16 * Math.sin(t) ** 3, k * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2)); }); plein(c(1.95), "#FFFFFF"); plein(c(1.62), "#F98CC6"); trait(P, [[-15, 12], [-17, 5]], 2.4, "#FFE3F2"); } },
    lune:{ i:"#5A5C64", haut:() => { fond("#424449"); deux(() => plein([[8, 4], [20, 24], [40, 46], [66, 44], [84, 22], [78, 4]].flatMap((a, i, T) => { const b = T[(i + 1) % T.length]; return Array.from({ length:10 }, (_, k) => dir(a[0] + (b[0] - a[0]) * k / 10, a[1] + (b[1] - a[1]) * k / 10)); }), "#13BDD0")); disque(0, 66, 41, "#FFE02E", 33); disque(0, 82, 34, "#424449", 29); } },
    masse:{ i:"#7C8489", s1:[.60, .60, .18, .34], s2:[.36, .42, .72, .15], haut:() => { fond("#8D959A"); deux(() => { ombre(() => { disque(73, 44, 27, "#1C5CC6"); disque(26.6, 27.5, 10.5, "#1C5CC6"); }); }); } },
    niveau:{ i:"#C79A34", haut:() => { fond("#FFC928"); cap(50, "#393A3E"); const P = plan(0, 47); forme(P, [[-20, 12], [-10, 16], [-2, -2], [16, 26], [28, 20], [2, -20], [-7, -20]], "#EE3E38"); } },
    speed:{ i:"#C85A48", haut:() => { fond("#EB4B3C"); deux(() => disque(84, 14, 32, "#FFD235", 40)); forme(plan(0, 52), [[-26, 3], [2, 26], [-2, 9], [26, 14], [-4, -21], [0, -4]], "#FFD235"); } },
    bis:{ i:"#C85538", haut:() => { fond("#F04A2A"); disque(0, 2, 29, "#FFE12E"); disque(0, 46, 23, "#FFE12E", 22); disque(0, 92, 23, "#FFE12E", 18); disque(0, 46, 13, N); disque(0, 92, 13.5, N, 9); } },
    chrono:{ i:"#B8B8BE", haut:() => { fond("#F3F3F5"); deux(() => disque(92, 0, 34, "#F04A2A")); cap(54, N); const P = plan(0, 90); forme(P, [[-9, -40], [-15, -26], [-10, 6], [10, 6], [15, -26], [9, -40]], "#F04A2A"); cap(80, "#F04A2A"); }, bas:() => { fond(B); deux(() => disque(92, 0, 30, "#F04A2A")); } },
    faiblo:{ i:"#7E9A66", haut:() => { fond("#7FA763"); [[30, "#D8AE72"], [41, "#7FA763"], [62, "#D8AE72"], [73, "#8FB56C"]].forEach(([l, c]) => cap(l, c)); } },
    filet:{ i:"#48A2A6", haut:() => { fond("#35B4BC"); deux(() => ombre(() => { anneau(62, 20, 52, 61, N); anneau(128, 30, 58, 66, N); })); ombre(() => anneau(0, 90, 24, 31, N)); } },
    honor:{ i:"#C9C9D0", bd:"#EE4430", a:"#EE4430", haut:() => fond("#F7F7F9") },
    luxe:{ i:"#6A5A34", bd:"#E4A83A", a:"#F4F2EC", b:"#D9992B", bm:.35, c:"#EDB648", cm:.35, haut:() => { fond("#34343A"); cap(48, "#E9C56C"); cap(50.5, "#DB3A34"); cap(61, "#E9C56C"); cap(63.5, "#34343A"); for (let i = 0; i < 6; i++) plein([dir(i * 60 - 9, 50.5), dir(i * 60, 50.6), dir(i * 60 + 9, 50.5), dir(i * 60 + 9, 61), dir(i * 60, 61), dir(i * 60 - 9, 61)], "#F1D98E"); }, bas:() => fond("#2B2A30"), fin:() => { anneau(0, S * 90, 81, 84.6, "#F4F2EC"); for (let i = 0; i < 9; i++) plein([dir(i * 40 + 12, 0), dir(i * 40 + 28, 0), dir(i * 40 + 28, S * 4.6), dir(i * 40 + 12, S * 4.6)], "#D9622E"); } },
    scuba:{ i:"#5FA6D6", haut:() => { fond("#58ABE2"); cap(a => 27 + 7 * Math.sin(a * 5 * rad) + 4 * Math.sin(a * 2 * rad + 1), "#9AD2F3"); cap(a => 48 + 9 * Math.sin(a * 4 * rad + 1.2) + 5 * Math.sin(a * 7 * rad), "#EAF6FD"); }, bas:() => { fond("#2F88CC"); cap(a => 34 + 8 * Math.sin(a * 5 * rad), "#1B5C9E"); } },
    memoire:{ i:"#B0302A", bd:"#DA2A1F", b:"#C0241B", c:"#E23A2E", haut:() => fond("#E2291E"), bas:() => fond("#D9251B"), fin:() => { anneau(0, S * 90, 88.6, 92, N); deux(() => { disque(78, 0, 34, N, 17); disque(74, 0, 22, "#D9251B", 6.5); disque(74, 0, 22, N, 1.2); }); } },
    rapide:{ i:"#5C9AD0", haut:() => { fond("#FFEB2E"); cap(a => 20 + 46 * tri(a, 6, 0), "#4C9FEA"); }, bas:() => { fond("#F5DD22"); cap(a => 24 + 40 * tri(a, 6, 30), "#3787D6"); } },
    sombre:{ i:"#4F8F52", bd:"#F26A1B", a:"#F26A1B", b:"#D9550F", c:"#FF8A3C", haut:() => sombreF(), bas:() => sombreF() },
    soin:{ i:"#D79CC0", bd:"#62AEE8", a:"#62AEE8", b:"#A9A6E2", c:"#8F8CD8", haut:() => { fond("#F4B2D8"); deux(() => { anneau(80, 40, 23, 40, "#FBF3AC"); }); disque(180, 45, 26, "#FBF3AC"); }, bas:() => { fond("#F0B4D2"); cap(a => 28 + 16 * Math.sin(a * 3 * rad), "#F6E3B0"); } },
    reve:{ i:"#D98CB6", haut:() => { fond("#F9A9D0"); deux(() => disque(74, 34, 27, "#FCCBE3")); disque(0, 54, 19, "#F0559F", 15); disque(180, 45, 20, "#F0559F"); }, bas:() => { fond("#D9A3DC"); cap(a => 20 + 12 * Math.sin(a * 4 * rad), "#8D5BB4"); } },
    ultra:{ i:"#3E62B8", bd:"#5BCBF5", a:"#17244F", b:"#4FB4E6", c:"#E2F7FF", ult:1, haut:() => { fond("#2447A8"); cap(48, "#3160C4"); grille(); }, bas:() => { fond("#39227E"); cap(45, "#2A1763"); grille(); } },
    etrange:{ i:"#5FB898", bd:"#13999B", a:"#13999B", haut:() => degrade([[0, "#1F8F69"], [.45, "#43B88C"], [.85, "#A6E8C2"], [1, "#D6F8E0"]]), bas:() => degrade([[0, "#1C6F54"], [.5, "#3FA682"], [1, "#C2F0D2"]]) },
    parc:{ i:"#C9A23C", bd:"#2F6FD0", a:"#2F6FD0", b:"#F07A1F", c:"#FF9A45", haut:() => fond("#FFCB1F") },
    gs:{ i:"#C79A34", b:"#C9CDD6", bm:.3, haut:() => { fond("#F2AF17"); const P = plan(0, 44); trait(P, [[13, 13], [4, 18], [-8, 15], [-15, 4], [-13, -8], [-3, -15], [9, -13], [14, -5], [13, 1], [3, 1]], 3.3, N); }, bas:() => { fond("#CBD0DC"); const P = plan(0, -39); trait(P, [[12, 11], [3, 15], [-9, 12], [-10, 4], [0, 0], [10, -4], [10, -12], [-2, -15], [-13, -11]], 3.1, N); } },
    hpoke:{ ...METAL, i:"#B06A3A", haut:() => fond("#D9560C"), bas:bois },
    hsuper:{ ...METAL, i:"#4A62A0", haut:() => { fond("#2B4A9C"); deux(() => { forme(plan(38, 48), [[-22, -4], [6, 20], [2, 6], [26, 10], [-2, -18], [2, -4]], "#E0641A"); }); }, bas:bois },
    hhyper:{ ...METAL, mat:.05, i:"#8A7440", haut:() => { fond("#35332F"); deux(() => { ombre(() => arceau(() => .36, () => .70, 0, "#E0B52C")); for (let i = 0; i < 6; i++) anneau(47, 12 + i * 18, 4.2, 5.4, "#9A7413"); }); }, bas:() => fond("#8C9098") },
    hmasse:{ ...lourde, i:"#5A5B60", haut:() => { fond("#4C4D51"); deux(() => ombre(() => disque(71.6, 46.2, 27, "#3A3B3F"))); } },
    megamasse:{ ...lourde, i:"#4A4B52", haut:() => { fond("#33343A"); deux(() => ombre(() => disque(71.6, 46.2, 27, "#26272B"))); embleme(plan(0, 48), "#A9ADB8"); } },
    gigamasse:{ ...lourde, i:"#44454C", haut:() => { fond("#2B2C31"); deux(() => ombre(() => disque(71.6, 46.2, 27, "#1F2023"))); volutes("#73767F"); embleme(plan(0, 48), "#D9DCE4"); }, bas:() => { fond("#26272B"); volutes("#60636B"); } },
    plume:{ ...METAL, i:"#4C96B4", haut:() => { fond("#1F93C2"); deux(() => { [[-6, 0], [10, -6], [26, -12]].forEach(([u, v], k) => forme(plan(24, 50), [[u - 12, v + 20 - k * 3], [u + 2, v + 22 - k * 3], [u + 6, v - 16], [u - 4, v - 6]], "#F2FAFD")); }); }, bas:bois },
    envol:{ ...METAL, i:"#78B2CC", haut:() => { fond("#BFE6F4"); cap(a => 28 + 12 * tri(a, 9), "#E9F7FC"); deux(() => plumes(4, "#2A97C6", 34)); disque(0, 52, 9, "#2A97C6"); disque(0, 52, 4.6, "#E9F7FC"); }, bas:bois },
    propulse:{ ...METAL, i:"#8ABCD2", haut:() => { fond("#F1FAFD"); cap(a => 66 - 5 * tri(a, 12), "#CFEAF5"); deux(() => plumes(7, "#1786BC", 46)); const P = plan(0, 52); forme(P, [[0, 13], [5, 3], [13, 5], [6, -4], [0, -13], [-6, -4], [-13, 5], [-5, 3]], "#1786BC"); }, bas:bois },
    origine:{ ...METAL, mat:.05, i:"#B0302E", haut:() => { fond("#D51B23"); facettes(["#F0474C", "#E2282F", "#FA7276", "#C3141C"]); }, bas:() => { fond("#C2161E"); facettes(["#E2323A", "#A91018", "#D21F27"]); } }
  };
  function sombreF(){ fond("#2C2D31"); deux(() => { disque(90, 0, 27, "#2F8F3C"); disque(90, 0, 21, "#4DB851"); }); disque(180, 0, 27, "#4DB851"); disque(0, 0, 43, "#2F8F3C"); disque(0, 0, 36, "#4DB851"); disque(0, 0, 28, "#8FE06C"); disque(0, S * 92, 27, "#2F8F3C"); disque(0, S * 92, 21, "#4DB851"); }
  function grille(){ for (let i = 0; i < 12; i++) plein([dir(i * 30 + 15 - 1.8, 0), dir(i * 30 + 15 + 1.8, 0), dir(i * 30 + 15 + 3, S * 70), dir(i * 30 + 15 - 3, S * 70)], "#5BCBF5"); [24, 47, 69].forEach(l => anneau(0, S * 90, 90 - l - 1.5, 90 - l + 1.5, "#5BCBF5")); }
  function plumes(n, c, lo){ const P = plan(0, 50); for (let k = 0; k < n; k++) { const a = (34 - k * 78 / (n - 1)) * rad, l = lo - k * lo * .5 / (n - 1), u = 11 + l / 2 * Math.cos(a), v = -1 + l / 2 * Math.sin(a); plein(rond(P, u, v, l / 2, 2.7, a / rad), c); } }
  function volutes(c){ for (let i = 0; i < 9; i++) { const P = plan(i * 40 + 20, S * 27, i * 70); trait(P, Array.from({ length:26 }, (_, k) => { const t = k * .3, r = 1.2 + k * .34; return [r * Math.cos(t), r * Math.sin(t)]; }), .75, c); } }
  function facettes(C){ const h = hasard(11 + S); for (let i = 0; i < 14; i++) { const a = i * 360 / 14, l = S * (14 + 52 * h()); forme(plan(a + h() * 14, l, h() * 180), [[-15, -3], [-2, 13], [15, 4], [4, -12]], C[i % C.length]); } forme(plan(0, S * 50), [[-22, 2], [-4, 20], [20, 9], [14, -12], [-9, -15]], C[0]); }
  /* c : la toile (1024 × 512) */
  const peins = (c, t) => { const k = L[t] || L[""]; x = c.getContext("2d"); for (S of [1, -1]) { x.save(); x.beginPath(); x.rect(S > 0 ? 0 : 512, 0, 512, 512); x.clip(); if (S > 0) k.haut(); else (k.bas || (() => fond(B)))(); if (!k.his) anneau(0, S * 90, 85.4, 100, k.bd || N); if (k.fin) k.fin(); x.restore(); } return k; };
  return { L, peins, noms:Object.keys(L) };
})();
const lin = (h, m = 0) => [...[1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2), m];
const doux = matchMedia("(prefers-reduced-motion:reduce)");
const X = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }, Y = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; }, Z = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
const fois = (A, B) => { const M = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) M.push(A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]); return M; };
const borne = x => Math.max(0, Math.min(1, x)), lisse = x => { x = borne(x); return x * x * (3 - 2 * x); };
/* suite de points [moment, valeur], passage doux de l'un à l'autre */
const suite = (P, t) => { for (let i = 1; i < P.length; i++) if (t <= P[i][0]) return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * lisse((t - P[i - 1][0]) / (P[i][0] - P[i - 1][0])); return P[P.length - 1][1]; };
function Balle3D(boite, o = {}){
  const cv = document.createElement("canvas"); cv.className = "b3d"; cv.setAttribute("aria-hidden", "true"); boite.append(cv);
  const gl = cv.getContext("webgl", { alpha:true, premultipliedAlpha:true, antialias:false, powerPreference:"low-power", failIfMajorPerformanceCaveat:true }); if (!gl) { cv.remove(); return null; }
  let U = {}, perdu = false, pret = false, rate = false, mou = 0, ech = 1; const HAUT = o.haut || 3.7;
  /* la préparation se fait en arrière-plan quand le navigateur sait le faire ; d'ici là pret() répond non */
  const monte = () => { const p = gl.createProgram(), H = [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].map(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); return h; }); gl.linkProgram(p); const x = gl.getExtension("KHR_parallel_shader_compile");
    const fin = () => { if (gl.isContextLost()) return; if (x && !gl.getProgramParameter(p, x.COMPLETION_STATUS_KHR)) { setTimeout(fin, 60); return; }
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn("balle 3D", H.map(h => gl.getShaderInfoLog(h)).join("")); rate = true; return; }
      gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(p, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); U = {}; ["res", "R", "pos", "ang", "led", "lum", "haut", "eto", "mb", "mat", "ray", "cA", "cB", "cC", "cI", "s1", "s2", "opt"].forEach(k => U[k] = gl.getUniformLocation(p, k)); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); pret = true; habille(); dessine(true); };
    fin(); };
  const s = { x:0, y:0, R:X(0), ang:0, led:0, lum:0, eto:0 }; let raf = 0, sc = null, nom = "", toile = null;
  /* peint la balle choisie et règle ses couleurs, ses bosses et ses ferrures */
  const habille = () => { if (!pret) return; if (!toile) { toile = document.createElement("canvas"); toile.width = 1024; toile.height = 512; } const k = PEAUX.peins(toile, nom), z = [0, 0, 0, 0]; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, toile);
    gl.uniform4fv(U.cA, lin(k.a || "#27282C", k.am)); gl.uniform4fv(U.cB, lin(k.b || "#EDEEF1", k.bm)); gl.uniform4fv(U.cC, lin(k.c || "#F4F5F8", k.cm)); gl.uniform3fv(U.cI, lin(k.i).slice(0, 3)); gl.uniform4fv(U.s1, k.s1 || z); gl.uniform4fv(U.s2, k.s2 || z); gl.uniform3f(U.opt, k.sup || 0, k.his || 0, k.ult || 0); gl.uniform1f(U.mb, k.mb || 0); gl.uniform1f(U.mat, k.mat || .045); gl.uniform1f(U.ray, k.ult ? 1.36 : k.his || k.s1 ? 1.24 : 1.14); };
  const dessine = mini => { if (!pret) return; const d = Math.min(3, (window.devicePixelRatio || 1) * 2); let w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (!w || !h) { if (mini !== true) return; w = h = 2; } const k = ech * Math.min(1, Math.sqrt(1.1e6 / (w * h))); w = Math.round(w * k); h = Math.round(h * k); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h); gl.uniform2f(U.res, w, h); gl.uniformMatrix3fv(U.R, false, s.R); gl.uniform3f(U.pos, s.x, s.y, 0); gl.uniform1f(U.ang, s.ang); gl.uniform1f(U.led, s.led); gl.uniform1f(U.lum, s.lum); gl.uniform1f(U.haut, HAUT); gl.uniform1f(U.eto, s.eto); gl.drawArrays(gl.TRIANGLES, 0, 3); };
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
    type:t => { t = PEAUX.L[t] ? t : ""; if (t !== nom) { nom = t; habille(); } dessine(); }, repos:() => { arrete(); pose(); dessine(); },
    lance:(ms = 780) => joue(ms, F.lance), remue:(n = 1, ms = 500) => joue(ms * n, k => F.remue(k, n)), ouvre:(n = 1, ms = 950) => { const x = s.x, y = s.y; return joue(ms * n, k => F.ouvre(k, n, x, y)); }, ferme:(ms = 170) => { const a = s.ang, l = s.lum; s.eto = 0; return joue(ms, k => { s.ang = a * (1 - k * k); s.lum = l * (1 - k); s.R = Y(-.62 * (a ? s.ang / a : 0)); }); },
    pret:() => pret && !perdu, encours:() => !pret && !perdu && !rate };
  if (window.ResizeObserver) new ResizeObserver(() => { if (!raf || !sc) dessine(); }).observe(cv);
  return api; }
Balle3D.noms = PEAUX.noms; return Balle3D;
})();
