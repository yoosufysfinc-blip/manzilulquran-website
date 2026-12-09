/* =================================================================
   touch.v1.js — LIQUID TOUCH (Demo admin class sheet + teacher page, 2026-12-09)
   What a finger presses answers AT ONCE, on the thing itself — not a ring floating above it:
   · the button gives a little under the finger (smaller things a little more),
   · a soft light spreads from the exact point inside its own shape and follows the finger while it stays down,
   · on release it springs back with a small bounce and the light flows out to the edges and fades.
   Scrolling (the browser takes the touch) or sliding off lets go quietly, with no tap feel.
   Feedback only: it never blocks, delays or changes a tap. Off with "reduce motion" (a plain quick glow instead).
   The light is drawn on top of the button (clipped to its shape and to the visible part of the list it sits
   in), so it still finishes nicely when the tap redraws the button underneath.
   Opt out on any element with class "lq-off".
   PUBLISHED FILES ARE IMMUTABLE — create touch.v2.js to change this.
   ================================================================= */
(function(){
"use strict";
if(window.MQTouch) return;
const RM = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
const html = document.documentElement;
const SEL = "button, a[href], [role='tab'], [role='button'], [role='switch'], summary, select, label.fs-tick, label.ta-perm, " +
            ".list-table tbody tr, .subj-chip, .sm-chk, .ntc-target, .times-toggle, " +
            "[data-ta], [data-fs], [data-cs], [data-bx], [data-x], [data-t], [data-nc], [data-pz], [data-cd], [data-ak], [data-slot]";
const SKIP = "input, textarea, [contenteditable='true'], .lq-off, iframe";
const SPRING = "cubic-bezier(.34,1.56,.64,1)";
let P = null;            /* the press under way */

(function(){
  if(document.getElementById("lqCss")) return;
  const st = document.createElement("style"); st.id = "lqCss";
  st.textContent = `
.lq{position:fixed;z-index:2147483000;pointer-events:none;overflow:hidden;contain:strict;isolation:isolate}
.lq::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px var(--lq-rim);opacity:0;transition:opacity .18s}
.lq.on::after{opacity:1}
.lq-b{position:absolute;left:0;top:0;border-radius:50%;pointer-events:none;will-change:transform,opacity;
  background:radial-gradient(circle closest-side, var(--lq-c) 0%, var(--lq-c2) 55%, transparent 100%);
  transform:translate3d(var(--lq-x),var(--lq-y),0) scale(.3);opacity:0;
  transition:transform .5s cubic-bezier(.2,.75,.2,1), opacity .14s ease-out}
.lq.on .lq-b{opacity:1;transform:translate3d(var(--lq-x),var(--lq-y),0) scale(1)}
.lq.up .lq-b{opacity:0;transform:translate3d(var(--lq-x),var(--lq-y),0) scale(1.65);transition:transform .42s cubic-bezier(.2,.8,.2,1), opacity .42s ease-out}
.lq.up::after{opacity:0;transition:opacity .35s}
.lq.cancel .lq-b{opacity:0;transition:opacity .16s ease-out}
.lq.cancel::after{opacity:0}
.lq.calm{background:var(--lq-c2);opacity:0;animation:lqCalm .32s ease-out}
.lq.calm .lq-b{display:none}
@keyframes lqCalm{20%{opacity:1}100%{opacity:0}}
html.mq-lite .lq::after{display:none}`;
  (document.head || html).appendChild(st);
})();

function lum(c){
  const m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/.exec(c || ""); if(!m) return 1;
  const f = v => { v = +v / 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
  return .2126 * f(m[1]) + .7152 * f(m[2]) + .0722 * f(m[3]);
}
/* the part of the element that can be seen: scroll boxes and windows cut it */
function visibleRect(el, r){
  let L = r.left, T = r.top, R = r.right, B = r.bottom;
  for(let p = el.parentElement, n = 0; p && p !== document.body && p !== html && n < 40; p = p.parentElement, n++){
    const s = getComputedStyle(p);
    const cx = s.overflowX !== "visible", cy = s.overflowY !== "visible";
    if(cx || cy){
      const q = p.getBoundingClientRect();
      if(cx){ L = Math.max(L, q.left); R = Math.min(R, q.right); }
      if(cy){ T = Math.max(T, q.top); B = Math.min(B, q.bottom); }
    }
    if(s.position === "fixed") break;
  }
  L = Math.max(L, 0); T = Math.max(T, 0); R = Math.min(R, innerWidth); B = Math.min(B, innerHeight);
  return R - L < 2 || B - T < 2 ? null : { L, T, R, B };
}
function target(e){
  const t = e.target && e.target.closest ? e.target.closest(SEL) : null;
  if(!t || (e.target.closest && e.target.closest(SKIP))) return null;
  if(t.disabled || t.getAttribute("aria-disabled") === "true" || t.closest(".lq-off")) return null;
  return t;
}
function press(e){
  if(e.button > 0 || e.isPrimary === false) return;
  const t = target(e); if(!t) return;
  const r = t.getBoundingClientRect();
  if(r.width < 6 || r.height < 6 || r.width * r.height > innerWidth * innerHeight * .45) return;
  const vis = visibleRect(t, r); if(!vis) return;
  end(true);
  const cs = getComputedStyle(t);
  const light = lum(cs.color) > .45;           /* light text = a dark button → a light glow */
  const box = document.createElement("span"); box.className = "lq"; box.setAttribute("aria-hidden", "true");
  box.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${cs.borderRadius};` +
    (light ? "--lq-c:rgba(255,255,255,.26);--lq-c2:rgba(255,255,255,.09);--lq-rim:rgba(255,255,255,.16)"
           : "--lq-c:rgba(2,26,18,.22);--lq-c2:rgba(2,26,18,.08);--lq-rim:rgba(2,26,18,.14)");
  if(vis.L > r.left + .5 || vis.T > r.top + .5 || vis.R < r.right - .5 || vis.B < r.bottom - .5)
    box.style.clipPath = `inset(${vis.T - r.top}px ${r.right - vis.R}px ${r.bottom - vis.B}px ${vis.L - r.left}px round ${cs.borderRadius})`;
  const x = e.clientX - r.left, y = e.clientY - r.top;
  if(RM.matches){
    box.classList.add("calm"); document.body.appendChild(box);
    setTimeout(() => box.remove(), 400);
    return;
  }
  const D = 2 * Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y)) + 8;
  const b = document.createElement("i"); b.className = "lq-b";
  b.style.width = b.style.height = D + "px";
  box.appendChild(b); document.body.appendChild(box);
  box.style.setProperty("--lq-x", (x - D / 2) + "px"); box.style.setProperty("--lq-y", (y - D / 2) + "px");
  void box.offsetWidth;
  box.classList.add("on");
  /* the button gives a little. It takes the place of the button's own press / hover lift; a transform that
     places the element (a centring translate, a slid-away button) is kept and the press is added to it. */
  let sq = null;
  if(t.animate){
    const s = 1 - Math.min(.05, Math.max(.012, 5 / Math.max(r.width, r.height)));
    const m = /matrix\(([^)]+)\)/.exec(cs.transform || ""), v = m ? m[1].split(",").map(Number) : null;
    const comp = v && (Math.abs(v[4]) > 3 || Math.abs(v[5]) > 3 || Math.abs(v[1]) > .01) ? "add" : "replace";
    try{
      const a = t.animate([{ transform: "scale(1)" }, { transform: `scale(${s})` }],
                          { duration: 140, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards", composite: comp });
      sq = { s, a, comp, now: `scale(${s})` };
    }catch(x){ sq = null; }
  }
  P = { id: e.pointerId, t, box, b, r, sq, x0: e.clientX, y0: e.clientY, D, at: performance.now() };
}
function move(e){
  if(!P || e.pointerId !== P.id) return;
  const dx = e.clientX - P.x0, dy = e.clientY - P.y0;
  const out = e.clientX < P.r.left - 14 || e.clientX > P.r.right + 14 || e.clientY < P.r.top - 14 || e.clientY > P.r.bottom + 14;
  if(out || (e.pointerType !== "mouse" && Math.hypot(dx, dy) > 12)){ end(true); return; }
  /* the light follows the finger */
  const x = e.clientX - P.r.left, y = e.clientY - P.r.top;
  P.box.style.setProperty("--lq-x", (x - P.D / 2) + "px"); P.box.style.setProperty("--lq-y", (y - P.D / 2) + "px");
  /* and the button leans a hair toward it */
  if(P.sq && P.sq.a.effect && P.sq.a.effect.setKeyframes){
    const nx = Math.max(-1, Math.min(1, (x / P.r.width - .5) * 2)), ny = Math.max(-1, Math.min(1, (y / P.r.height - .5) * 2));
    P.sq.now = `translate3d(${(nx * 1.2).toFixed(2)}px,${(ny * 1.2).toFixed(2)}px,0) scale(${P.sq.s})`;
    try{ P.sq.a.effect.setKeyframes([{ transform: "scale(1)" }, { transform: P.sq.now }]); P.sq.a.finish(); }catch(x){}
  }
}
function end(cancel){
  if(!P) return;
  const p = P; P = null;
  const wait = cancel ? 0 : Math.max(0, 70 - (performance.now() - p.at));   /* a very quick tap still shows */
  setTimeout(() => {
    p.box.classList.add(cancel ? "cancel" : "up");
    setTimeout(() => p.box.remove(), cancel ? 220 : 480);
    if(p.sq){
      try{ p.sq.a.cancel(); }catch(x){}
      if(p.t.isConnected){
        try{
          p.t.animate(cancel ? [{ transform: p.sq.now }, { transform: "scale(1)" }]
                             : [{ transform: p.sq.now }, { transform: "scale(1)" }],
                      { duration: cancel ? 200 : 460, easing: cancel ? "ease-out" : SPRING, composite: p.sq.comp });
        }catch(x){}
      }
    }
  }, wait);
}
document.addEventListener("pointerdown", press, { capture: true, passive: true });
window.addEventListener("pointermove", move, { passive: true });
window.addEventListener("pointerup", e => { if(P && e.pointerId === P.id) end(false); }, { passive: true });
window.addEventListener("pointercancel", e => { if(P && e.pointerId === P.id) end(true); }, { passive: true });
window.addEventListener("scroll", () => { if(P) end(true); }, { capture: true, passive: true });
window.addEventListener("blur", () => end(true));
window.MQTouch = { cancel: () => end(true) };
})();
