/* Clin d'œil caché : 5 touches rapides sur le logo, et un danseur à chapeau traverse le haut de l'écran en moonwalk.
   Chargé seulement à ce moment-là (ui.js). Tout est dessiné ici ; rien ne se bloque dessous, et tout disparaît à la fin. */
window.MJ = (() => {
"use strict";
let scene = null;
/* le danseur regarde à gauche et recule vers la droite ; unités du dessin : 150 de haut, sol à 146 */
const HA = [60, 85], CU = 29, TI = 27, SOL = 146, PAS = 17, T = 230, deg = 180 / Math.PI;
const jambe = c => `<g class="${c}"><path d="M52.500 80Q60 77 67.500 80L66 114Q60 118 54.500 114z"/><circle cx="60.200" cy="113" r="5.900"/><g class="t"><path d="M54.500 112Q60 108 66 112L64.500 134Q60 136 56 134z"/><path class="bl" d="M56 133.500h8.400l-.4 6h-7.600z"/><g class="p"><path d="M56 138.500h8.500q1.700 3 1.300 7.500H43.500q-.8-3.500 4-4.500 5.500-1 8.500-3z"/></g></g></g>`;
const bras = (c, gant) => `<g class="${c}"><path d="M56 43Q61 39 65.500 43L64 66Q60 69 56.500 66z"/><circle cx="60.300" cy="65.500" r="3.800"/><g class="av"><path d="M56.500 64Q60 61 64 64L62.500 84H57.500z"/>${gant ? `<path class="bl" d="M56.800 82h6.400l1.200 8q.3 6-3.200 8.500-4 1.500-5.200-2.500-.8-6 .8-14z"/><path class="et" d="M60 82Q61 90 69 91 61 92 60 100 59 92 51 91 59 90 60 82z"/>` : `<path d="M57 83h6l1 7q0 5-3 7-4 1-4.600-2.500z"/>`}</g></g>`;
const DESSIN = `<svg viewBox="0 0 120 150" aria-hidden="true"><g class="tout">${bras("b2")}${jambe("j2")}${jambe("j1")}<g class="buste"><path d="M50.500 45Q53 38 60 37.500 68 38 70 46L69.500 64 72 92 66 90 51 91 52.500 66z"/><path d="M56 33h8v8h-8z"/><g class="tete"><path d="M50 17Q50 9 59 8.500 69 9 69.500 19 70 28 65.500 33 61 37 55.500 36 50.500 34.500 50.600 31.500L48 27.500q1.700-2.500 1.800-5z"/><path d="M66 24q6 1 7.500 8-3.500 2.500-8 .5z"/><g transform="rotate(-13 59 16)"><path d="M47 16Q47-1 53.500-3 58-4 60-1 63-4.500 67-3 73 0 73.500 16z"/><path class="ru" d="M47 15.500l.3-5Q60 13.500 73.200 10.500l.3 5z"/><path d="M34 19.500Q40 13.500 48 15 60 18 73 14.500 82 12.500 87 16 80 22 60 21.500 42 22.500 34 19.500z"/></g></g></g>${bras("b1", true)}</g></svg>`;
const CSS = `#mj{position:fixed;z-index:90;left:0;right:0;top:0;height:calc(var(--hm) + env(safe-area-inset-top));overflow:hidden;pointer-events:none;background:linear-gradient(#06050d,#15102b);box-shadow:0 14px 34px rgba(0,0,0,.5);transform:translateY(-101%);transition:transform .38s cubic-bezier(.2,.8,.3,1);--hm:156px;--da:132px}
#mj.la{transform:none}#mj .lum,#mj .dan,#mj .hee{position:absolute;left:0;bottom:5px;will-change:transform}
#mj .lum{bottom:-14px;width:220px;height:200px;margin-left:-110px;background:radial-gradient(closest-side,#fff8e2 0,#fdeec2 42%,rgba(250,214,140,.42) 68%,transparent)}
#mj .dan{width:calc(var(--da)*.8);height:var(--da);margin-left:calc(var(--da)*-.4)}#mj svg{display:block;width:100%;height:100%;overflow:visible;fill:#0b0912}
#mj .bl{fill:#fff}#mj .ru{fill:#3f3a52}#mj .et{fill:#fff;stroke:#c9b26a;stroke-width:.6}
#mj .j1,#mj .j2{transform-origin:60px 85px}#mj .t{transform-origin:60px 113px}#mj .p{transform-origin:60px 139px}#mj .b1,#mj .b2{transform-origin:60px 45px}#mj .av{transform-origin:60px 65px}#mj .buste{transform-origin:60px 88px}#mj .tete{transform-origin:60px 34px}#mj .et{transform-origin:60px 91px}
#mj .sol{position:absolute;inset:auto 0 0;height:9px;display:flex;gap:3px;background:#0a0814}#mj .sol i{flex:1;border-radius:2px 2px 0 0;background:#fff0b8;box-shadow:0 0 14px #ffdf8a;opacity:.07}
#mj .hee{bottom:calc(var(--da)*.62);font:800 clamp(19px,2.4vw,27px)/1 var(--f);letter-spacing:-.02em;color:#ffe9a8;white-space:nowrap;opacity:0;transition:opacity .16s}
@media(max-width:899px){#mj{--hm:128px;--da:106px}#mj .lum{width:176px;height:166px;margin-left:-88px}}`;
/* deux os et un pied : où plier le genou (vers l'avant, à gauche) pour que la cheville arrive en x, y */
function plie(x, y, a, H){ const dx = x - H[0], dy = y - H[1], d = Math.min(Math.hypot(dx, dy), CU + TI - .05), dir = Math.atan2(-dx, dy), h = Math.acos((CU * CU + d * d - TI * TI) / (2 * CU * d)), g = Math.acos((CU * CU + TI * TI - d * d) / (2 * CU * TI)), c = (dir + h) * deg, t = -(180 - g * deg); return [c, t, a - c - t]; }
/* une jambe au temps u (0 à 1) : à plat elle glisse de l'avant vers l'arrière, puis elle reste sur la pointe, talon levé, pendant que l'autre glisse */
function patte(u, H){ if (u < .5) return plie(60 - PAS + 4 * PAS * u, SOL - 7, 0, H); const s = (u - .5) * 2, a = -46 * Math.min(1, s / .22, (1 - s) / .2); return pointe(60 + PAS - 15 - 2 * PAS * s, a, H); }
const pointe = (px, a, H) => { const r = a / deg, c = Math.cos(r), n = Math.sin(r); return plie(px + 15 * c + 7 * n, SOL - (-15 * n + 7 * c), a, H); };
return function(){
  if (scene) return; const doux = matchMedia("(prefers-reduced-motion:reduce)").matches, W = innerWidth, tel = W < 900;
  scene = document.createElement("div"); scene.id = "mj"; scene.setAttribute("aria-hidden", "true"); const st = document.createElement("style"); st.textContent = CSS;
  scene.innerHTML = `<div class="lum"></div><div class="hee">Hee-hee !</div><div class="dan">${DESSIN}</div><div class="sol">${"<i></i>".repeat(Math.round(W / (tel ? 34 : 48)))}</div>`; scene.prepend(st); document.body.append(scene);
  const $ = s => scene.querySelector(s), dan = $(".dan"), lum = $(".lum"), hee = $(".hee"), dalles = [...scene.querySelectorAll(".sol i")], tour = (s, a) => { $(s).style.transform = `rotate(${a}deg)`; };
  const membre = (c, L) => { tour("." + c, L[0]); tour(`.${c} .t`, L[1]); tour(`.${c} .p`, L[2]); };
  function place(x, sx, y){ dan.style.transform = `translate(${x}px,${y || 0}px) scaleX(${sx})`; lum.style.transform = `translateX(${x}px)`; hee.style.transform = `translate(${Math.min(W - hee.offsetWidth - 12, x + (tel ? 72 : 104))}px,0) rotate(-7deg)`;
    dalles.forEach((d, i) => { const c = (i + .5) / dalles.length * W, e = x - c; d.style.opacity = e < -40 ? .07 : Math.max(.07, 1 - Math.max(0, e) / (tel ? 150 : 260)); }); }
  /* recule : une main au chapeau, l'autre qui balance */
  function marche(u){ const H = [60, HA[1] + 1.200 * Math.cos(u * 4 * Math.PI)], b = Math.sin(u * 4 * Math.PI); membre("j1", patte(u, H)); membre("j2", patte((u + .5) % 1, H)); tour(".buste", -5 + b); tour(".tete", -4 + 3 * b); tour(".b1", 66 + 2 * b); tour(".b1 .av", 98); tour(".b2", -16 + 20 * Math.sin(u * 2 * Math.PI)); tour(".b2 .av", 24); $(".et").style.transform = `scale(${.5 + .5 * Math.abs(Math.sin(u * 5 * Math.PI))})`; }
  /* sur les pointes, genoux pliés, bras tendu */
  function pose(){ const H = [60, 88]; membre("j1", pointe(43, -52, H)); membre("j2", pointe(53, -52, H)); tour(".buste", 5); tour(".tete", -10); tour(".b1", 100); tour(".b1 .av", 8); tour(".b2", -34); tour(".b2 .av", 40); $(".et").style.transform = "scale(1.150)"; }
  const range = () => { if (!scene) return; const s = scene; s.classList.remove("la"); setTimeout(() => { s.remove(); scene = null; }, 420); };
  const milieu = W * (tel ? .42 : .46);
  let dit = false; const crie = () => { hee.style.opacity = 1; if (!dit) { dit = true; UI.son('cri'); } };
  if (doux) { pose(); place(milieu, 1); crie(); scene.style.transition = "none"; scene.classList.add("la"); setTimeout(range, 2600); return; }
  const bord = tel ? 50 : 70, v = Math.max(118, W / 7.500) / 1000, A = (milieu + bord) / v, TOUR = 620, ARRET = 1250, B = (W + bord - milieu) / v; let t0 = 0; place(-bord, 1); marche(0);
  requestAnimationFrame(() => scene && scene.classList.add("la"));
  requestAnimationFrame(function image(n){ if (!scene) return; if (!t0) t0 = n + 260; const t = Math.max(0, n - t0);
    if (t < A) { marche(t / (2 * T) % 1); place(-bord + v * t, 1); }
    else if (t < A + TOUR) { const k = (t - A) / TOUR; pose(); place(milieu, Math.cos(k * 4 * Math.PI) || .01, -4 * Math.sin(k * Math.PI)); }
    else if (t < A + TOUR + ARRET) { pose(); place(milieu, 1); crie(); }
    else if (t < A + TOUR + ARRET + B) { const k = t - A - TOUR - ARRET; hee.style.opacity = 0; marche(k / (2 * T) % 1); place(milieu + v * k, 1); }
    else return range();
    requestAnimationFrame(image); });
};
})();
