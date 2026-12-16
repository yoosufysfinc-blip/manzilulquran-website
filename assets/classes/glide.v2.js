/* =================================================================
   glide.v2.js — MOTION FOR THE DEMO CLASS SHEET PAGES (2026-12-16) · with glide.v1.css. Replaces glide.v1.js.
   v2 · A SIDEWAYS SWIPE HOLDS THE PAGE STILL: once a swipe between tabs has started, the page does not scroll up
        or down with it (the finger's up-down drift is ignored until it lets go), and the next tab's name stays at
        the height where the swipe began — on every page and every tab row that can be swiped.
   ---- v1 ----
   Loaded (defer) by: the Demo admin class sheet (/portal/demo/classes/), the teacher page (/portal/demo/teacher/),
   each student's class sheet (/portal/demo/class/) and the demo attendance (/portal/demo/attendance/).
   A small boot in each page's <head> says which page it is (html[data-gl]) and, on the FIRST OPEN OF THE DAY,
   holds a cover (html.gl-pre) until the intro below takes over. Nothing here changes what a button saves.

   · H4  FIRST OPEN OF THE DAY: a short golden intro (the ring draws, the mark, بِسْمِ ٱللَّٰهِ, the greeting and the
         date), then everything on the page comes in one after another, a light passes over the first card once
         and the numbers count up. Once a day per page (India's day), tap to skip, never inside a frame.
   · H3  TOASTS are quicker (in at once, out in 1.8–3.6 s by length), with a mark (✓ / ! / i) and a thin time line;
         tap one to close it. MAJOR ACTIONS (a cover saved, a teacher changed, a holiday, leave answered, a teacher
         or admin added, a class added or removed, a request sent …) get the BIG GLASS CONFIRMATION in the middle:
         its own drawn mark (tick, paper plane, calendar, person, swap, minus), a small burst in the theme colours,
         the words of the page's own message, and OK (it closes by itself after a few seconds; tap anywhere,
         or Esc). Two of the same in a row count up (×2). Errors stay toasts.
   · H1  SWIPE BETWEEN TABS everywhere there are tabs: the page follows the finger, the next tab's name shows at
         the edge and lights up when letting go will switch; the dots show where you are; a quick flick also
         switches; letting go early springs back. It never starts on a sideways list, a field, a chat, a slider,
         the screen's edges, a second finger or a scroll that is still gliding — so it does not switch by mistake.
         The tab bar's own marker follows the finger too (and a sliding light on the student's dock and the
         teacher's bar). Once per device, a small nudge shows that it can be done.
   · H2  LISTS: rows follow a scroll with a tiny spring (the farther from the finger, the later), and a profile or
         sheet opens OUT OF the row that was tapped (the teacher's student sheet, the admin's class sheet and
         teacher profile, the student's day).
   · small bursts on marks (attendance, a batch mark, a cover done), numbers that count to their new value,
         progress rings and bars that fill, a soft theme-coloured focus ring, press light on every page.
   Minimal glow: a hairline in the page's theme colour and a soft halo — never a heavy shine.
   Slower phones (Save-Data, ≤2 GB, slow first frames): lighter versions. "Reduce motion": no movement.
   PUBLISHED FILES ARE IMMUTABLE — create glide.v3.js to change this.
   ================================================================= */
(function(){
"use strict";
if(window.Glide) return;
const html = document.documentElement;
const path = location.pathname;
const PAGE = html.dataset.gl || (/\/portal\/demo\/classes\//.test(path) ? "admin" : /\/portal\/demo\/teacher\//.test(path) ? "teacher"
  : /\/portal\/demo\/attendance\//.test(path) ? "att" : /\/portal\/demo\/class\//.test(path) ? "student" : "");
if(!PAGE){ html.classList.remove("gl-pre"); return; }
html.dataset.gl = PAGE;
let TOP = true; try{ TOP = window.top === window; }catch(x){ TOP = false; }
const RM = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
const calm = () => RM.matches;
const now = () => (window.performance && performance.now) ? performance.now() : Date.now();
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const escH = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const vis = el => !!(el && el.isConnected && !el.hidden && el.getClientRects().length);
function buzz(p){ try{ if(!calm() && navigator.vibrate && now() - G.t < 10000) navigator.vibrate(p); }catch(x){} }
/* the person's own taps (and an OK in the browser's own question): a done mark only ever answers one of these */
const G = { gid: 0, t: -1e9 };
function gesture(ev){ if(ev && ev.isTrusted === false) return; G.gid++; G.t = now(); }
document.addEventListener("click", gesture, true);
document.addEventListener("keydown", ev => { if(ev.key === "Enter" || ev.key === " ") gesture(ev); }, true);
if(typeof window.confirm === "function" && !window.confirm._gl){
  const c0 = window.confirm; const c1 = function(){ const r = c0.apply(window, arguments); if(r) gesture(); return r; }; c1._gl = true;
  try{ window.confirm = c1; }catch(x){}
}
const fresh = () => now() - G.t < 9000;
function safe(fn){ return function(){ try{ return fn.apply(this, arguments); }catch(x){ if(window.console) console.warn("glide:", x); } }; }
function istDay(){ return new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10); }

/* =================================================================
   0 · LITE PHONES, SPRINGS, THE THEME'S COLOURS
   ================================================================= */
function guessLite(){
  const c = navigator.connection || {};
  return !!(c.saveData || (navigator.deviceMemory || 8) <= 2 || (navigator.hardwareConcurrency || 8) <= 2);
}
function setLite(){ html.classList.add("gl-lite"); html.classList.add("mq-lite"); }
if(guessLite()) setLite();
const lite = () => html.classList.contains("gl-lite") || html.classList.contains("mq-lite");
function probe(){
  if(lite() || document.hidden) return;
  let n = 0, slow = 0, last = 0;
  const step = t => { if(last && t - last > 34) slow++; last = t; if(++n < 50) requestAnimationFrame(step); else if(slow >= 12) setLite(); };
  requestAnimationFrame(step);
}
if(document.readyState === "complete") setTimeout(probe, 3600); else addEventListener("load", () => setTimeout(probe, 3600), { once: true });

/* a real spring, written as a CSS linear() curve where the browser knows it */
function springCurve(k, c, ms){
  const w0 = Math.sqrt(k), z = c / (2 * Math.sqrt(k)), N = 48, out = [];
  for(let i = 0; i <= N; i++){
    const t = (i / N) * ms / 1000;
    let x;
    if(z < 1){ const wd = w0 * Math.sqrt(1 - z * z); x = 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + (z * w0 / wd) * Math.sin(wd * t)); }
    else x = 1 - Math.exp(-w0 * t) * (1 + w0 * t);
    out.push(i === N ? 1 : +x.toFixed(4));
  }
  return "linear(" + out.join(", ") + ")";
}
const HAS_LINEAR = !!(window.CSS && CSS.supports && CSS.supports("transition-timing-function", "linear(0, 0.5, 1)"));
const HAS_CLIP = !!(window.CSS && CSS.supports && CSS.supports("clip-path", "inset(1px 2px 3px 4px round 5px)"));
const SP = HAS_LINEAR ? { soft: springCurve(150, 20, 760), pop: springCurve(250, 17, 700), snap: springCurve(380, 33, 460) }
                      : { soft: "cubic-bezier(.2,.9,.25,1.04)", pop: "cubic-bezier(.34,1.45,.55,1)", snap: "cubic-bezier(.2,.9,.3,1)" };
if(HAS_LINEAR){ html.style.setProperty("--gl-sp-soft", SP.soft); html.style.setProperty("--gl-sp-pop", SP.pop); html.style.setProperty("--gl-sp-snap", SP.snap); }

function rgbOf(c){
  c = String(c || "").trim();
  let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c);
  if(m){ let h = m[1]; if(h.length === 3) h = h.split("").map(x => x + x).join(""); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)).join(" "); }
  m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/.exec(c);
  return m ? [m[1], m[2], m[3]].map(x => Math.round(+x)).join(" ") : "";
}
const THEMES = {
  admin:   { c: ["--gold-light", "#e4c987"], bg: ["--emerald-deepest", "#031b13"], fg: ["--cream", "#faf6ee"], c2: ["--gold-light", "#e4c987"] },
  teacher: { c: ["--v-em-hi", "#34d399"], bg: ["--v-deep", "#071210"], fg: ["--v-text", "#eef5f1"], c2: ["--v-gold-hi", "#e4c987"] },
  student: { c: ["--accent", "#6ea8ff"], bg: ["--bg", "#070b1a"], fg: ["--text", "#eef2ff"], c2: ["--gold", "#d9b86c"] },
  att:     { c: ["", "#e4c987"], bg: ["--shell", "#0A1F16"], fg: ["--on-dark", "#E7F0E9"], c2: ["", "#e4c987"] }
};
function paintTheme(){
  const th = THEMES[PAGE], cs = getComputedStyle(html);
  const v = p => (p[0] && rgbOf(cs.getPropertyValue(p[0]))) || rgbOf(p[1]);
  html.style.setProperty("--gl-c", v(th.c));
  html.style.setProperty("--gl-bg", v(th.bg));
  html.style.setProperty("--gl-fg", v(th.fg));
  html.style.setProperty("--gl-c2", v(th.c2));
  const light = PAGE === "student" && html.dataset.theme === "light";
  html.style.setProperty("--gl-mute", light ? "110 120 140" : "200 205 200");
  html.style.setProperty("--gl-ok", light ? "14 155 123" : "52 211 153");
  html.style.setProperty("--gl-shine", light ? "214 178 98" : "255 247 222");
}
paintTheme();
if(PAGE === "student") new MutationObserver(paintTheme).observe(html, { attributes: true, attributeFilter: ["data-theme"] });

/* =================================================================
   1 · THE LAYER glide draws in
   ================================================================= */
let LAYER = null;
function layer(){
  if(LAYER && LAYER.isConnected) return LAYER;
  LAYER = document.createElement("div"); LAYER.id = "glLayer";
  (document.body || html).appendChild(LAYER);
  return LAYER;
}
function bottomBarTop(){
  const sel = { student: "#dock", teacher: "#nav", att: ".ax-tabs, .ax-dock", admin: "#taSnack.show" }[PAGE];
  let top = innerHeight;
  if(sel) document.querySelectorAll(sel).forEach(el => {
    if(el.hidden) return; const r = el.getBoundingClientRect();
    if(r.height && r.top < innerHeight && r.bottom > innerHeight - 200 && r.top < top) top = r.top;
  });
  return top;
}

/* =================================================================
   2 · TOASTS — quick, with a mark and a thin time line
   ================================================================= */
const TICO = {
  ok: '<path d="M5 12.5l4.3 4.3L19 7.2"/>',
  err: '<path d="M12 6.5v7"/><path d="M12 17.5h.01"/>',
  warn: '<path d="M12 6.5v7"/><path d="M12 17.5h.01"/>',
  info: '<path d="M12 10.5v7"/><path d="M12 6.5h.01"/>'
};
const TS = { el: null, tm: 0, last: "", lastAt: 0, kind: "", until: 0, q: null, qt: 0 };
function kindOf(msg){
  const s = String(msg || "").toLowerCase();
  if(/not saved|could not|couldn|can't|cannot|error|failed|fails|try again|wrong|invalid|offline|no internet|not found|denied|not allowed|too many|missing|first\b/.test(s)) return "err";
  if(/saved|done|sent|added|updated|marked|approved|copied|posted|removed|deleted|cancel+ed|created|changed|turned|switched|is on|is off|ready|cleared|made|stays|✓|✅/.test(s)) return "ok";
  return "info";
}
function toastEl(){
  if(TS.el && TS.el.isConnected) return TS.el;
  const el = document.createElement("div"); el.id = "glToast"; el.setAttribute("aria-live", "polite");
  el.addEventListener("click", hideToast);
  layer().appendChild(el); TS.el = el; return el;
}
const TOAST_UP = {};
function toast(msg, kind, ms){
  msg = String(msg == null ? "" : msg).replace(/\s+/g, " ").trim(); if(!msg) return;
  kind = ({ bad: "err", error: "err", err: "err", warn: "warn", ok: "ok", success: "ok", good: "ok", info: "info" })[kind] || kindOf(msg);
  if(kind !== "err" && DN.merge(msg)) return;
  if(kind !== "err" && TOAST_UP[msg] && fresh()){ showSpec(TOAST_UP[msg], G.gid); return; }
  /* an error on screen is not pushed away by a lesser note: that one waits its turn */
  if(kind !== "err" && TS.kind === "err" && TS.el && TS.el.classList.contains("on") && now() < TS.until){
    TS.q = [msg, kind, ms]; clearTimeout(TS.qt);
    TS.qt = setTimeout(() => { const q = TS.q; TS.q = null; if(q) toast(q[0], q[1], q[2]); }, Math.max(0, TS.until - now()) + 120);
    return;
  }
  const el = toastEl(), wasOn = el.classList.contains("on");
  TS.last = msg; TS.lastAt = now();
  ms = +ms || clamp(1500 + msg.length * 30, 1800, 3600);
  if(kind === "err") ms = Math.max(ms, clamp(2600 + msg.length * 30, 2600, 5200));
  el.innerHTML = '<span class="gt-i" aria-hidden="true"><svg viewBox="0 0 24 24">' + (TICO[kind] || TICO.info) + '</svg></span><span class="gt-t"></span><i class="gt-p" aria-hidden="true"></i>';
  el.querySelector(".gt-t").textContent = msg;
  el.setAttribute("role", kind === "err" ? "alert" : "status");
  el.style.setProperty("--gt-ms", ms + "ms");
  const top = bottomBarTop();
  el.style.setProperty("--gl-tb", top < innerHeight - 1 ? Math.round(innerHeight - top + 10) + "px" : "calc(20px + env(safe-area-inset-bottom, 0px))");
  el.className = kind;
  if(wasOn){ el.classList.add("on"); void el.offsetWidth; el.classList.add("bump"); }
  else { void el.offsetWidth; el.classList.add("on"); }
  clearTimeout(TS.tm); TS.tm = setTimeout(hideToast, ms);
  TS.kind = kind; TS.until = now() + ms;
  if(kind === "err") buzz(24);
}
function hideToast(){
  const el = TS.el; if(!el || !el.classList.contains("on")) return;
  clearTimeout(TS.tm); el.classList.remove("on", "bump"); el.classList.add("off");
  TS.until = 0;
  if(TS.q){ clearTimeout(TS.qt); TS.qt = setTimeout(() => { const q = TS.q; TS.q = null; if(q) toast(q[0], q[1], q[2]); }, 200); }
}

/* =================================================================
   3 · DONE — the big glass confirmation in the middle
   ================================================================= */
/* the marks, drawn on an 84 × 84 face (the ring is r 36) */
const MARK = {
  check: '<path d="M28.5 43.5l9 9L56.5 33" style="--l:42"/>',
  send: '<path d="M28.5 43.5l9 9L56.5 33" style="--l:42;--d:.42s"/>',
  remove: '<path d="M30 42h24" style="--l:25"/>',
  cal: '<rect class="thin" x="27" y="28.5" width="30" height="28" rx="5.5" style="--l:110"/><path class="thin" d="M27 36.5h30" style="--l:31;--d:.1s"/>' +
       '<path class="thin" d="M35 24.5v7M49 24.5v7" style="--l:16;--d:.14s"/><path d="M35.5 46.5l4.5 4.5 8.5-8.5" style="--l:20;--d:.26s"/>',
  user: '<circle class="thin" cx="42" cy="34" r="7.5" style="--l:48"/><path class="thin" d="M28 58c1.6-7.6 7-12 14-12s12.4 4.4 14 12" style="--l:38;--d:.12s"/>' +
        '<path d="M51 30.5l3 3 6-6" style="--l:13;--d:.32s"/>',
  swap: '<path class="thin" d="M28 36h25l-6-6" style="--l:34"/><path class="thin" d="M56 48H31l6 6" style="--l:34;--d:.14s"/>',
  link: '<path class="thin" d="M55 39a13 13 0 1 0-1.6 9" style="--l:66"/><path class="thin" d="M56.5 29.5v9h-9" style="--l:18;--d:.2s"/>',
  paused: '<path d="M37 33v18M47 33v18" style="--l:18"/>'
};
const PLANE = '<svg class="gd-plane" viewBox="0 0 84 84" aria-hidden="true"><path d="M24 44l34-14-10 30-7-11-17-5z"/><path d="M41 49l17-19" style="fill:none"/></svg>';
const DN = { el: null, open: false, tm: 0, title: "", n: 1, until: 0, ms: 3400, hold: false, acts: [], gid: -1 };
function doneEl(){
  if(DN.el && DN.el.isConnected) return DN.el;
  const el = document.createElement("div"); el.id = "glDone";
  el.setAttribute("role", "alertdialog"); el.setAttribute("aria-modal", "false"); el.setAttribute("aria-labelledby", "glDoneT");
  el.innerHTML = '<div class="gd-scrim"></div><div class="gd-card" aria-live="assertive"><div class="gd-ic"></div><b class="gd-t" id="glDoneT"></b><p class="gd-s"></p><div class="gd-acts"></div></div>';
  el.addEventListener("click", ev => {
    const b = ev.target.closest(".gd-b");
    if(b){ const i = +b.dataset.i; closeDone(); if(i >= 0 && DN.acts[i]) try{ DN.acts[i][1](); }catch(x){} return; }
    if(!ev.target.closest(".gd-card")) closeDone();
  });
  layer().appendChild(el); DN.el = el; return el;
}
function parts(n){
  let h = "";
  for(let i = 0; i < n; i++){
    const a = (360 / n) * i + (Math.random() * 18 - 9), r = 52 + Math.random() * 20, t = 0.55 + Math.random() * 0.3, dl = Math.random() * 0.08;
    h += `<i class="gd-p${i % 3 === 0 ? " g" : ""}${i % 2 ? " s" : ""}" style="--a:${a.toFixed(1)}deg;--r:${r.toFixed(0)}px;--t:${t.toFixed(2)}s;--dl:${dl.toFixed(2)}s"></i>`;
  }
  return h;
}
function done(o){
  if(typeof o === "string") o = { title: o };
  o = o || {};
  if(document.hidden) return;
  const el = doneEl(), t = now();
  const title = String(o.title || "Done");
  if(DN.open && title === DN.title){
    DN.n++;
    el.querySelector(".gd-t").innerHTML = escH(title) + '<i>×' + DN.n + '</i>';
    if(o.sub) setSub(o.sub);
    const ic = el.querySelector(".gd-ic"); ic.classList.remove("bump"); void ic.offsetWidth; ic.classList.add("bump");
    DN.until = t + 1600; armClose(); buzz(10);
    return;
  }
  DN.title = title; DN.n = 1; DN.acts = o.acts || []; DN.gid = o.gid == null ? -1 : o.gid;
  DN.ms = o.ms || (DN.acts.length ? 6500 : 3400);
  el.classList.remove("on", "out", "hold", "tone-ok", "tone-muted", "tone-err");
  el.classList.add("tone-" + (o.tone || "ok"));
  const icon = MARK[o.icon] ? o.icon : "check";
  el.querySelector(".gd-ic").innerHTML = '<span class="gd-glow"></span><span class="gd-pulse"></span>' + (icon === "send" ? PLANE : "") +
    '<svg viewBox="0 0 84 84" aria-hidden="true"><circle class="gd-ring" cx="42" cy="42" r="36"/><g class="gd-m">' + MARK[icon] + '</g></svg>' +
    (o.tone === "muted" || calm() ? "" : parts(lite() ? 6 : 14));
  el.querySelector(".gd-t").textContent = title;
  const s = el.querySelector(".gd-s"); s.textContent = o.sub || ""; s.hidden = !o.sub;
  el.querySelector(".gd-acts").innerHTML = DN.acts.map((a, i) => `<button type="button" class="gd-b alt" data-i="${i}">${escH(a[0])}</button>`).join("") +
    '<button type="button" class="gd-b" data-i="-1">OK<i class="gd-cd" aria-hidden="true"></i></button>';
  el.style.setProperty("--gd-ms", DN.ms + "ms");
  void el.offsetWidth;
  el.classList.add("on");
  DN.open = true; DN.until = t + 1700;
  armClose();
  buzz(icon === "send" ? [8, 50, 14] : o.tone === "muted" ? 8 : [10, 30, 16]);
  /* a toast already on screen with the same news goes: the glass says it */
  if(TS.el && TS.el.classList.contains("on") && now() - TS.lastAt < 900 && !TS.el.classList.contains("err")){ if(!o.sub && TS.last !== title) setSub(TS.last); hideToast(); }
}
function setSub(txt){
  const s = DN.el && DN.el.querySelector(".gd-s"); if(!s) return;
  txt = String(txt || "").trim();
  /* "Cover saved — Adil, Mon 15 Dec" under "Cover saved": only the new part */
  const t0 = DN.title.toLowerCase();
  if(txt.toLowerCase().indexOf(t0) === 0){ const rest = txt.slice(DN.title.length).replace(/^[\s—–\-:.,·]+/, ""); if(rest) txt = rest.charAt(0).toUpperCase() + rest.slice(1); else txt = ""; }
  if(!txt || txt === DN.title || txt === s.textContent) return;
  s.textContent = txt; s.hidden = false; s.classList.remove("swap"); void s.offsetWidth; s.classList.add("swap");
}
function armClose(){ clearTimeout(DN.tm); if(!DN.hold) DN.tm = setTimeout(closeDone, DN.ms + 500); }
function closeDone(){
  const el = DN.el; if(!el || !DN.open) return;
  DN.open = false; clearTimeout(DN.tm);
  el.classList.add("out");
  setTimeout(() => { if(!DN.open) el.classList.remove("on", "out"); }, 230);
}
DN.merge = function(msg){
  if(!DN.open || now() > DN.until) return false;
  setSub(msg); DN.until = now() + 600; return true;
};
document.addEventListener("keydown", ev => { if(ev.key === "Escape" && DN.open){ closeDone(); } }, true);

/* =================================================================
   4 · SMALL BURSTS — a mark, a tick
   ================================================================= */
function burst(at, o){
  if(calm() || document.hidden) return;
  o = o || {};
  let x, y, sz = 24;
  if(at && at.getBoundingClientRect){ const r = at.getBoundingClientRect(); if(!r.width) return; x = r.left + r.width / 2; y = r.top + r.height / 2; sz = Math.min(r.width, r.height); }
  else if(at){ x = at.x; y = at.y; } else return;
  const n = lite() ? 5 : (o.n || 9), b = document.createElement("div");
  b.className = "gl-burst" + (o.bad ? " bad" : "");
  b.style.left = x + "px"; b.style.top = y + "px";
  b.style.setProperty("--rs", (1.4 + sz / 34).toFixed(2));
  let h = '<i class="gl-br"></i>';
  for(let i = 0; i < n; i++){
    const a = (360 / n) * i + (Math.random() * 26 - 13), r = sz / 2 + 10 + Math.random() * 14;
    h += `<i class="gl-bp" style="--a:${a.toFixed(0)}deg;--r0:${(sz / 2.6).toFixed(0)}px;--r:${r.toFixed(0)}px;--t:${(0.42 + Math.random() * 0.22).toFixed(2)}s"></i>`;
  }
  b.innerHTML = h; layer().appendChild(b);
  setTimeout(() => b.remove(), 800);
}

/* =================================================================
   5 · SWIPE BETWEEN TABS
   ================================================================= */
const TH = 0.27;                      /* how far (of the width) before letting go switches */
const NOSW = "input,textarea,select,[contenteditable='true'],[contenteditable=''],[data-gl-noswipe],iframe,canvas,video,audio,[role='slider']," +
             ".mq3-shell,.mq3-list,.mq3-row,.mq3-msgs,.mq3-comp,.sheet-grab,.nc-grab,.att-bar,.lq-off,table";
const SWS = [];
const SW = { s: null, cool: 0, lastScroll: 0, ty: 0 };
addEventListener("scroll", () => { SW.lastScroll = now(); }, { passive: true, capture: true });
function swiper(o){ SWS.push(o); return o; }
function findSwiper(tg){
  let best = null, bd = -1;
  for(const o of SWS){
    let r = null; try{ r = o.root(); }catch(x){}
    if(!r || !r.isConnected || !r.contains(tg)) continue;
    let d = 0; for(let n = r; n; n = n.parentElement) d++;
    if(d > bd){ best = o; bd = d; }
  }
  return best;
}
function sideways(el, stop){
  for(let n = el; n && n !== stop && n !== document.body && n !== html; n = n.parentElement){
    if(n.scrollWidth > n.clientWidth + 2){ const ox = getComputedStyle(n).overflowX; if(ox === "auto" || ox === "scroll") return true; }
  }
  return false;
}
function markRoots(){ SWS.forEach(o => { let r = null; try{ r = o.root(); }catch(x){} if(r && !r.hasAttribute("data-gl-sw")) r.setAttribute("data-gl-sw", ""); }); }

addEventListener("touchstart", ev => {
  SW.ty = ev.touches && ev.touches[0] ? ev.touches[0].clientY : SW.ty;
  if(SW.s){ if(ev.touches.length > 1) dragCancel(); return; }
  if(ev.touches.length !== 1 || calm()) return;
  const t = ev.touches[0], tg = ev.target;
  if(!tg || !tg.closest || now() < SW.cool) return;
  if(t.clientX < 20 || t.clientX > innerWidth - 20) return;          /* the phone's own back gesture */
  if(now() - SW.lastScroll < 90) return;                               /* this touch stops a gliding list */
  const o = findSwiper(tg); if(!o) return;
  if(tg.closest(NOSW) || (o.exclude && tg.closest(o.exclude))) return;
  try{ if(o.ok && !o.ok()) return; }catch(x){ return; }
  const root = o.root(); if(sideways(tg, root)) return;
  const sel = window.getSelection && getSelection(); if(sel && !sel.isCollapsed && String(sel).trim()) return;
  let tabs = []; try{ tabs = o.tabs().filter(x => x && x.k); }catch(x){}
  if(tabs.length < 2) return;
  const i = tabs.findIndex(x => x.k === o.cur()); if(i < 0) return;
  SW.s = { o: o, root: root, x0: t.clientX, y0: t.clientY, t0: now(), lock: null, dx: 0, d: 0, tabs: tabs, i: i, j: -1,
           w: Math.max(260, Math.min(innerWidth, root.getBoundingClientRect().width || innerWidth)), sm: [[now(), t.clientX]], armed: false, panel: null };
}, { passive: true, capture: true });
/* v2: not passive — once the swipe is sideways, the page must not scroll up or down with it */
addEventListener("touchmove", ev => {
  const s = SW.s; if(!s) return;
  if(ev.touches.length !== 1){ dragCancel(); return; }
  const t = ev.touches[0], dx = t.clientX - s.x0, dy = t.clientY - s.y0;
  const hold = () => { if(ev.cancelable) ev.preventDefault(); };
  if(!s.lock){
    if(Math.abs(dx) < 9 && Math.abs(dy) < 9){ if(Math.abs(dx) >= 4 && Math.abs(dx) > Math.abs(dy) * 1.3) hold(); return; }
    if(Math.abs(dx) > Math.abs(dy) * 1.3 && dragStart(s)){ s.lock = "h"; s.py = t.clientY; }
    else { SW.s = null; return; }
  }
  hold();
  s.sm.push([now(), t.clientX]); if(s.sm.length > 8) s.sm.shift();
  dragTo(s, dx, s.py);
}, { passive: false, capture: true });
addEventListener("touchend", ev => {
  const s = SW.s; if(!s) return; SW.s = null;
  if(s.lock === "h"){ dragEnd(s, false); ev.stopPropagation(); }
}, { passive: true, capture: true });
addEventListener("touchcancel", () => { const s = SW.s; if(!s) return; SW.s = null; if(s.lock === "h") dragEnd(s, true); }, { passive: true, capture: true });
function dragCancel(){ const s = SW.s; SW.s = null; if(s && s.lock === "h") dragEnd(s, true); }

function dragStart(s){
  let p = null; try{ p = s.o.panel(s.root); }catch(x){}
  if(!p) return false;
  s.panel = p;
  try{ p.getAnimations().forEach(a => { try{ a.finish(); }catch(x){} }); }catch(x){}
  p.style.transition = "none"; p.style.willChange = "translate, opacity";
  if(s.o.dots !== false) dotsShow(s.tabs.length, s.i);
  return true;
}
function rubber(x, w){ const a = Math.abs(x); return Math.sign(x) * (1 - 1 / (a * 0.55 / w + 1)) * w * 0.32; }
function dragTo(s, dx, y){
  const dir = dx < 0 ? 1 : -1, j = s.i + dir, can = j >= 0 && j < s.tabs.length;
  const d = can ? dx : rubber(dx, s.w);
  s.dx = dx; s.d = d; s.j = can ? j : -1;
  const p = clamp(Math.abs(d) / s.w, 0, 1);
  s.panel.style.translate = d.toFixed(1) + "px 0";
  s.panel.style.opacity = String(1 - p * 0.3);
  const pa = can ? clamp(Math.abs(dx) / (s.w * TH), 0, 1) : 0;
  if(can) peekShow(s.tabs[j].label, dir > 0 ? "r" : "l", pa, y); else peekHide();
  edgeShow(can ? "" : (dx > 0 ? "l" : "r"), clamp(Math.abs(d) / 50, 0, 1));
  const armed = can && Math.abs(dx) > s.w * TH;
  if(armed !== s.armed){ s.armed = armed; if(armed) buzz(7); peekEl().classList.toggle("armed", armed); }
  if(s.o.dots !== false) dotsDrag(s, can ? clamp(Math.abs(dx) / s.w, 0, 1) : 0, can ? j : -1);
  if(s.o.follow) try{ s.o.follow(can ? clamp(Math.abs(dx) / s.w, 0, 1) : 0, s.i, can ? j : s.i, s); }catch(x){}
}
function velocity(sm){
  if(sm.length < 2) return 0;
  const b = sm[sm.length - 1]; let a = sm[0];
  for(let k = sm.length - 2; k >= 0; k--){ if(b[0] - sm[k][0] > 90) break; a = sm[k]; }
  const dt = b[0] - a[0]; return dt > 4 ? (b[1] - a[1]) / dt : 0;
}
function cleanPanel(el){ if(!el) return; el.style.transition = ""; el.style.translate = ""; el.style.opacity = ""; el.style.willChange = ""; }
function dragEnd(s, cancelled){
  const el = s.panel; if(!el) return;
  const v = velocity(s.sm);
  const commit = !cancelled && s.j >= 0 && (Math.abs(s.dx) > s.w * TH || (Math.abs(v) > 0.4 && Math.abs(s.dx) > 32 && Math.sign(v) === Math.sign(s.dx)));
  peekHide(); edgeShow("", 0);
  if(!commit){
    el.style.transition = "translate .44s " + SP.snap + ", opacity .3s ease";
    el.style.translate = "0px 0"; el.style.opacity = "1";
    if(s.o.release) try{ s.o.release(false, s.i, s.i, 320, s); }catch(x){}
    if(s.o.dots !== false){ dotsSet(s.i); dotsHide(650); }
    setTimeout(() => { if(!SW.s || SW.s.panel !== el) cleanPanel(el); }, 470);
    return;
  }
  const dir = s.dx < 0 ? 1 : -1, tab = s.tabs[s.j];
  const rest = Math.max(10, s.w * 0.55 - Math.abs(s.d)), dur = Math.round(clamp(rest / Math.max(Math.abs(v), 1.15), 80, 180));
  el.style.transition = "translate " + dur + "ms cubic-bezier(.3,.6,.4,1), opacity " + dur + "ms ease";
  el.style.translate = (-dir * s.w * 0.55).toFixed(0) + "px 0"; el.style.opacity = "0";
  buzz(10);
  SW.cool = now() + 360;
  if(s.o.release) try{ s.o.release(true, s.i, s.j, dur, s); }catch(x){}
  if(s.o.dots !== false){ dotsSet(s.j); dotsHide(900); }
  setTimeout(() => {
    cleanPanel(el);
    try{ s.o.go(tab.k, dir, s); }catch(x){ if(window.console) console.warn("glide go:", x); }
    if(s.o.settle) try{ s.o.settle(s.j, s); }catch(x){}
    if(s.o.enter !== false){ let n = null; try{ n = s.o.panel(s.o.root()); }catch(x){} if(n) enterPanel(n, dir); }
  }, dur);
}
function enterPanel(n, dir){
  if(calm()) return;
  const w = Math.min(innerWidth, n.getBoundingClientRect().width || innerWidth);
  try{ n.animate([{ translate: (dir * w * 0.3).toFixed(0) + "px 0", opacity: 0 }, { translate: "0 0", opacity: 1 }], { duration: lite() ? 260 : 520, easing: SP.soft }); }catch(x){}
}
/* hint dots */
let DOTS = null;
function dotsEl(){ if(DOTS && DOTS.isConnected) return DOTS; DOTS = document.createElement("div"); DOTS.id = "glDots"; DOTS.setAttribute("aria-hidden", "true"); layer().appendChild(DOTS); return DOTS; }
function dotsShow(n, i){
  const d = dotsEl(); clearTimeout(d._h);
  if(d.children.length !== n) d.innerHTML = new Array(n).fill("<i></i>").join("");
  [...d.children].forEach((x, k) => { x.style.width = ""; x.classList.toggle("on", k === i); });
  const top = bottomBarTop();
  d.style.setProperty("--gl-db", (top < innerHeight - 1 ? Math.round(innerHeight - top + 12) : 30) + "px");
  d.classList.add("on", "drag");
}
function dotsDrag(s, p, j){
  const d = dotsEl(), kids = d.children;
  for(let k = 0; k < kids.length; k++){
    let w = 6; if(k === s.i) w = 18 - 12 * (j >= 0 ? p : 0); if(k === j) w = 6 + 12 * p;
    kids[k].style.width = w.toFixed(1) + "px";
    kids[k].classList.toggle("on", k === (j >= 0 && p > 0.5 ? j : s.i));
  }
}
function dotsSet(i){ const d = dotsEl(); d.classList.remove("drag"); [...d.children].forEach((x, k) => { x.style.width = ""; x.classList.toggle("on", k === i); }); }
function dotsHide(ms){ const d = dotsEl(); clearTimeout(d._h); d._h = setTimeout(() => d.classList.remove("on"), ms); }
/* the next tab's name at the edge */
let PEEK = null, EDGE = null;
const CHEV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
function peekEl(){ if(PEEK && PEEK.isConnected) return PEEK; PEEK = document.createElement("div"); PEEK.id = "glPeek"; PEEK.setAttribute("aria-hidden", "true"); layer().appendChild(PEEK); return PEEK; }
function peekShow(label, side, p, y){
  const e = peekEl();
  if(e.dataset.side !== side || e.dataset.label !== label){
    e.dataset.side = side; e.dataset.label = label;
    e.className = side + (e.classList.contains("armed") ? " armed" : "");
    e.innerHTML = "<span>" + escH(label) + "</span>" + CHEV;
  }
  e.classList.remove("settle");
  e.style.setProperty("--gl-py", clamp(y, 110, innerHeight - 150).toFixed(0) + "px");
  const off = (1 - p) * 28;
  e.style.opacity = clamp(p * 1.7, 0, 1).toFixed(2);
  e.style.translate = (side === "r" ? off : -off).toFixed(1) + "px -50%";
}
function peekHide(){
  const e = peekEl(); if(!e.style.opacity || e.style.opacity === "0") return;
  e.classList.add("settle"); e.style.opacity = "0";
  e.style.translate = (e.dataset.side === "l" ? -24 : 24) + "px -50%";
  setTimeout(() => { e.classList.remove("armed"); }, 240);
}
function edgeShow(side, p){
  if(!EDGE || !EDGE.isConnected){ EDGE = document.createElement("div"); EDGE.id = "glEdge"; EDGE.setAttribute("aria-hidden", "true"); layer().appendChild(EDGE); }
  if(side){ EDGE.className = side; EDGE.style.opacity = (p * 0.9).toFixed(2); }
  else if(EDGE.style.opacity && EDGE.style.opacity !== "0"){ EDGE.classList.add("settle"); EDGE.style.opacity = "0"; }
}
/* a tab marker that moves with the page's own transition (data-driven, like the admin's workspace thumb):
   it follows the finger, then the page sets the new tab while the marker is held still */
function thumbFollow(th, p, d){ if(!th) return; th.style.transition = "none"; th.style.translate = (d * p * 100).toFixed(2) + "% 0"; }
function thumbRelease(th, commit, d, dur){
  if(!th) return;
  th.style.transition = "translate " + (commit ? dur : 380) + "ms " + (commit ? "ease-out" : SP.snap);
  th.style.translate = (commit ? d * 100 : 0) + "% 0";
}
function thumbSettle(th){ if(!th) return; th.style.transition = "none"; th.style.translate = ""; void th.offsetWidth; requestAnimationFrame(() => { th.style.transition = ""; }); }

/* the sliding light under the open tab (student's dock, teacher's bar) */
const PILLS = [];
function pillBar(o){
  const P = { o: o, el: null, last: null, raf: 0 };
  PILLS.push(P);
  html.classList.add("gl-pills");
  const place = (anim) => {
    const bar = o.bar(); if(!bar || !vis(bar)){ return; }
    const btn = o.active(bar); if(!btn || !vis(btn)){ if(P.el) P.el.style.opacity = "0"; return; }
    if(!P.el || P.el.parentNode !== bar){
      P.el = document.createElement("span"); P.el.className = "gl-pill"; P.el.setAttribute("aria-hidden", "true");
      bar.insertBefore(P.el, bar.firstChild);
      if(P.last){ P.el.style.transition = "none"; setRect(P.el, P.last); void P.el.offsetWidth; P.el.style.transition = ""; }
      else anim = false;
    }
    const r = { l: btn.offsetLeft, t: btn.offsetTop, w: btn.offsetWidth, h: btn.offsetHeight };
    if(!anim || calm()){ P.el.style.transition = "none"; setRect(P.el, r); void P.el.offsetWidth; P.el.style.transition = ""; }
    else setRect(P.el, r);
    P.el.style.opacity = "1";
    P.last = r;
  };
  function setRect(el, r){ el.style.translate = r.l + "px " + r.t + "px"; el.style.width = r.w + "px"; el.style.height = r.h + "px"; }
  P.place = place;
  P.follow = (p, i, j) => {
    const bar = o.bar(); if(!bar || !P.el) return;
    const btns = o.buttons(bar), a = btns[i], b = btns[j]; if(!a || !b) return;
    P.el.classList.add("drag");
    const l = lerp(a.offsetLeft, b.offsetLeft, p), w = lerp(a.offsetWidth, b.offsetWidth, p);
    P.el.style.translate = l.toFixed(1) + "px " + a.offsetTop + "px"; P.el.style.width = w.toFixed(1) + "px";
    P.last = { l: l, t: a.offsetTop, w: w, h: a.offsetHeight };
  };
  P.release = () => { if(P.el) P.el.classList.remove("drag"); };
  const sched = (anim) => { cancelAnimationFrame(P.raf); P.raf = requestAnimationFrame(() => place(anim)); };
  new MutationObserver(() => sched(true)).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "hidden"] });
  addEventListener("resize", () => sched(false));
  sched(false);
  return P;
}

/* the one-time nudge that says the tabs can be swiped */
function swipeHint(o){
  if(!o || calm() || lite() || !TOP) return;
  const key = "gl-swh-" + PAGE;
  try{ if(localStorage.getItem(key)) return; }catch(x){ return; }
  let tabs = [], root = null, el = null;
  try{ root = o.root(); tabs = o.tabs(); el = root && o.panel(root); }catch(x){ return; }
  if(!el || tabs.length < 2 || (o.ok && !o.ok())) return;
  const i = tabs.findIndex(x => x.k === o.cur()); if(i < 0) return;
  try{ localStorage.setItem(key, "1"); }catch(x){}
  const j = i + 1 < tabs.length ? i + 1 : i - 1, dir = j > i ? 1 : -1;
  if(o.dots !== false){ dotsShow(tabs.length, i); dotsSet(i); }
  const y = innerHeight * 0.52;
  setTimeout(() => { peekShow("Swipe · " + tabs[j].label, dir > 0 ? "r" : "l", 1, y); }, 260);
  try{ el.animate([{ translate: "0 0" }, { translate: (-dir * 42) + "px 0", offset: 0.38 }, { translate: (-dir * 42) + "px 0", offset: 0.55 }, { translate: "0 0" }], { duration: 1500, easing: "cubic-bezier(.45,0,.25,1)" }); }catch(x){}
  setTimeout(() => { peekHide(); dotsHide(300); }, 1800);
}

/* =================================================================
   6 · A SHEET OPENS OUT OF THE ROW THAT WAS TAPPED
   ================================================================= */
const TAP = { r: null, t: 0 };
let FLIP_SRC = "";
document.addEventListener("pointerdown", ev => {
  if(!FLIP_SRC || !ev.target.closest) return;
  const el = ev.target.closest(FLIP_SRC);
  if(el){ TAP.r = el.getBoundingClientRect(); TAP.t = now(); }
}, true);
function flipOpen(panel, o){
  o = o || {};
  if(!panel || calm() || lite() || !HAS_CLIP || !TAP.r || now() - TAP.t > 1200) return false;
  const r = TAP.r; TAP.r = null;
  panel.classList.add("gl-flipping");
  if(o.keep) panel.classList.add(o.keep);
  void panel.offsetWidth;
  const pr = panel.getBoundingClientRect();
  if(pr.width < 60 || pr.height < 60){ panel.classList.remove("gl-flipping"); return false; }
  const top = clamp(r.top - pr.top, 0, pr.height - 30), bot = clamp(pr.bottom - r.bottom, 0, pr.height - top - 30);
  const left = clamp(r.left - pr.left, 0, pr.width - 40), right = clamp(pr.right - r.right, 0, pr.width - left - 40);
  let a = null;
  try{
    a = panel.animate([
      { clipPath: `inset(${top.toFixed(0)}px ${right.toFixed(0)}px ${bot.toFixed(0)}px ${left.toFixed(0)}px round ${o.r1 || 16}px)`, opacity: 0.7 },
      { clipPath: "inset(0px 0px 0px 0px round " + (o.r2 || 0) + "px)", opacity: 1, offset: 0.62 },
      { clipPath: "inset(0px 0px 0px 0px round " + (o.r2 || 0) + "px)", opacity: 1 }
    ], { duration: 600, easing: "cubic-bezier(.22,.9,.24,1)" });
  }catch(x){ panel.classList.remove("gl-flipping"); return false; }
  const inner = o.inner ? o.inner(panel) : null;
  if(inner){
    const dy = ((r.top + r.height / 2) - (pr.top + pr.height / 2)) * 0.16;
    try{ inner.animate([{ translate: "0 " + dy.toFixed(1) + "px", scale: ".955" }, { translate: "0 0", scale: "1" }], { duration: 680, easing: SP.pop }); }catch(x){}
  }
  const end = () => panel.classList.remove("gl-flipping");
  a.onfinish = end; a.oncancel = end; setTimeout(end, 900);
  return true;
}
/* a modal of the admin page (or the student's day sheet) that just opened: open it out of the tapped row */
function watchOpen(id, sel, o){
  const box = $(id); if(!box || box._glFlip) return;
  box._glFlip = true;
  let was = box.classList.contains("show") && !box.hidden;
  new MutationObserver(() => {
    const is = box.classList.contains("show") && !box.hidden;
    if(is && !was){ const p = box.querySelector(sel); if(p) flipOpen(p, o); }
    was = is;
  }).observe(box, { attributes: true, attributeFilter: ["class", "hidden"] });
}

/* =================================================================
   7 · LISTS FOLLOW A SCROLL WITH A TINY SPRING
   ================================================================= */
const SPR = { sel: "", sc: null, y: 0, v: 0, raf: 0, items: null, at: 0, live: new Set() };
function springy(sel){
  SPR.sel = sel;
  addEventListener("scroll", ev => {
    if(lite() || calm() || !SPR.sel) return;
    const sc = ev.target === document || ev.target === html || ev.target === document.body ? (document.scrollingElement || html) : ev.target;
    if(!sc || sc.nodeType !== 1) return;
    const y = sc.scrollTop;
    if(SPR.sc !== sc){ SPR.sc = sc; SPR.y = y; SPR.v = 0; SPR.items = null; return; }
    const dy = y - SPR.y; SPR.y = y;
    if(Math.abs(dy) > 140) return;
    SPR.v = SPR.v * 0.45 + dy * 0.55;
    if(!SPR.raf) SPR.raf = requestAnimationFrame(sprTick);
  }, { passive: true, capture: true });
}
function sprItems(){
  if(SPR.items && now() - SPR.at < 400) return SPR.items;
  const root = SPR.sc === (document.scrollingElement || html) ? document : SPR.sc;
  const list = [];
  const all = root.querySelectorAll(SPR.sel);
  for(let k = 0; k < all.length && list.length < 48; k++){
    const r = all[k].getBoundingClientRect();
    if(r.bottom > -40 && r.top < innerHeight + 40 && r.height) list.push(all[k]);
  }
  SPR.items = list; SPR.at = now();
  return list;
}
function sprTick(){
  SPR.raf = 0;
  const items = new Set(sprItems()), anchor = SW.ty || innerHeight * 0.5;
  SPR.live.forEach(el => items.add(el));            /* a row still moving that has just left the screen settles too */
  let moving = false;
  for(const el of items){
    if(!el.isConnected){ SPR.live.delete(el); continue; }
    const r = el.getBoundingClientRect();
    const dist = Math.abs((r.top + r.height / 2) - anchor) / innerHeight;
    const target = clamp(SPR.v * (0.18 + dist * 0.85), -11, 11);
    const cur = el._glo || 0, nx = cur + (target - cur) * 0.24;
    el._glo = (Math.abs(nx) < 0.06 && Math.abs(target) < 0.06) ? 0 : nx;
    el.style.translate = el._glo ? "0 " + el._glo.toFixed(2) + "px" : "";
    if(el._glo){ moving = true; SPR.live.add(el); } else SPR.live.delete(el);
  }
  SPR.v *= 0.8; if(Math.abs(SPR.v) < 0.04) SPR.v = 0;
  if(moving || SPR.v) SPR.raf = requestAnimationFrame(sprTick);
  else SPR.items = null;
}

/* =================================================================
   8 · NUMBERS COUNT TO THEIR NEW VALUE · rings and bars fill
   ================================================================= */
const CNT = { sel: "", vals: new Map(), on: false };
function countKey(el, list){ return CNT.sel + "#" + list.indexOf(el); }
function counting(sel){
  CNT.sel = sel;
  const scan = () => {
    const list = [...document.querySelectorAll(sel)];
    list.forEach(el => {
      if(el._glAnim) return;
      const tx = (el.textContent || "").trim(), m = /^(\d{1,5})(%?)$/.exec(tx);
      if(!m) return;
      const k = countKey(el, list), n = +m[1], prev = CNT.vals.get(k);
      CNT.vals.set(k, n);
      if(prev === undefined){ if(INTRO.count) countUp(el, 0, n, m[2]); }
      else if(prev !== n) countUp(el, prev, n, m[2]);
    });
  };
  let q = 0;
  new MutationObserver(() => { if(!q) q = requestAnimationFrame(() => { q = 0; scan(); }); }).observe(document.body, { subtree: true, childList: true, characterData: true });
  scan();
}
function countUp(el, a, b, suf){
  if(calm() || a === b || !vis(el)) return;
  const t0 = now(), dur = clamp(360 + Math.abs(b - a) * 28, 420, 950);
  el._glAnim = true;
  const step = () => {
    if(!el.isConnected){ el._glAnim = false; return; }
    const k = clamp((now() - t0) / dur, 0, 1), e = 1 - Math.pow(1 - k, 3);
    el.textContent = Math.round(lerp(a, b, e)) + (suf || "");
    if(k < 1) requestAnimationFrame(step);
    else { el.textContent = b + (suf || ""); setTimeout(() => { el._glAnim = false; }, 50); }
  };
  step();
  if(a !== 0) try{ el.animate([{ textShadow: "0 0 0 rgb(var(--gl-c) / 0)" }, { textShadow: "0 0 14px rgb(var(--gl-c) / .65)", offset: 0.6 }, { textShadow: "0 0 0 rgb(var(--gl-c) / 0)" }], { duration: dur + 260 }); }catch(x){}
}
/* a ring (SVG stroke) or a bar that has just appeared fills to its value */
function fills(ringSel, barSel){
  const seen = new WeakSet();
  const run = () => {
    if(calm()) return;
    if(ringSel) document.querySelectorAll(ringSel).forEach(c => {
      if(seen.has(c) || !vis(c)) return; seen.add(c);
      const da = parseFloat(c.getAttribute("stroke-dasharray")), off = parseFloat(c.getAttribute("stroke-dashoffset"));
      if(!(da > 0) || isNaN(off)) return;
      try{ c.animate([{ strokeDashoffset: da }, { strokeDashoffset: off }], { duration: 1100, easing: "cubic-bezier(.2,.8,.2,1)" }); }catch(x){}
    });
    if(barSel) document.querySelectorAll(barSel).forEach(b => {
      if(seen.has(b) || !vis(b)) return; seen.add(b);
      try{ b.animate([{ transformOrigin: "left center", scale: "0 1" }, { transformOrigin: "left center", scale: "1 1" }], { duration: 950, easing: "cubic-bezier(.2,.8,.2,1)" }); }catch(x){}
    });
  };
  let q = 0;
  new MutationObserver(() => { if(!q) q = requestAnimationFrame(() => { q = 0; run(); }); }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "hidden"] });
  run();
}

/* =================================================================
   9 · H4 — THE FIRST OPEN OF THE DAY
   ================================================================= */
const INTRO = { count: false, sigs: new Set() };
const PAGE_NAME = { admin: "Admin class sheet", teacher: "Teacher page", student: "Your class sheet", att: "Attendance" };
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
let CASCADE = [], GLINT = "";
function runIntro(){
  if(!html.classList.contains("gl-pre")) return false;
  try{ localStorage.setItem("gl-day-" + PAGE, istDay()); }catch(x){}
  if(calm() || !TOP || document.hidden){ html.classList.remove("gl-pre"); return false; }
  const d = new Date(Date.now() + 330 * 60000);
  const ov = document.createElement("div"); ov.id = "glIntro"; ov.setAttribute("aria-hidden", "true");
  ov.innerHTML = '<div class="gi-c"><div class="gi-mark"><span class="gi-halo"></span>' +
    '<svg class="gi-ring" viewBox="0 0 104 104"><circle class="gi-r2" cx="52" cy="52" r="50"/><circle cx="52" cy="52" r="50"/></svg>' +
    '<img class="gi-logo" src="/assets/logo-mark.png" alt="" onerror="this.style.display=\'none\'"></div>' +
    '<div class="gi-bism" lang="ar">بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>' +
    '<div class="gi-hi">Assalamu alaikum</div>' +
    '<div class="gi-d">' + DAYS[d.getUTCDay()] + ", " + d.getUTCDate() + " " + MONTHS[d.getUTCMonth()] + " · <b>" + PAGE_NAME[PAGE] + "</b></div></div>" +
    '<div class="gi-skip">Tap to skip</div>';
  (document.body || html).appendChild(ov);
  html.classList.remove("gl-pre");
  let gone = false;
  const go = () => {
    if(gone) return; gone = true;
    ov.classList.add("out");
    setTimeout(cascade, 90);
    setTimeout(() => ov.remove(), 600);
  };
  ov.addEventListener("pointerdown", go);
  setTimeout(go, lite() ? 900 : 1500);
  return true;
}
/* everything on the page comes in, one after another — and what arrives in the next seconds too */
function cascade(){
  if(calm()) return;
  INTRO.count = true; setTimeout(() => { INTRO.count = false; }, 2800);
  const t0 = now();
  const pass = () => {
    const picked = [];
    CASCADE.forEach(sel => document.querySelectorAll(sel).forEach(el => { if(picked.indexOf(el) < 0) picked.push(el); }));
    const list = picked.filter(el => {
      if(el._glIn) return false;
      for(let p = el.parentElement; p; p = p.parentElement) if(picked.indexOf(p) >= 0) return false;
      const r = el.getBoundingClientRect(); if(!r.height || r.bottom < 0 || r.top > innerHeight) return false;
      const sig = (el.id || "") + "|" + (typeof el.className === "string" ? el.className : "") + "|" + (el.textContent || "").trim().slice(0, 48);
      if(INTRO.sigs.has(sig)) return false; INTRO.sigs.add(sig);
      return true;
    }).map(el => ({ el: el, r: el.getBoundingClientRect() }));
    list.sort((a, b) => (a.r.top - b.r.top) || (a.r.left - b.r.left));
    const step = clamp(640 / Math.max(1, list.length), 22, 52);
    list.forEach((x, i) => {
      x.el._glIn = true;
      try{ x.el.animate([{ opacity: 0, translate: "0 18px", scale: ".975" }], { duration: lite() ? 380 : 680, delay: Math.round(i * step), easing: SP.soft, fill: "backwards" }); }catch(er){}
    });
    return list.length;
  };
  pass();
  let q = 0;
  const mo = new MutationObserver(() => { if(!q) q = requestAnimationFrame(() => { q = 0; pass(); }); });
  mo.observe(document.body, { subtree: true, childList: true });
  setTimeout(() => mo.disconnect(), 2600);
  setTimeout(() => glint(GLINT), 720);
  setTimeout(() => { PILLS.forEach(P => { if(P.el){ P.el.classList.remove("flash"); void P.el.offsetWidth; P.el.classList.add("flash"); } }); }, 900);
}
function glint(sel){
  if(!sel || calm() || lite()) return;
  const el = [...document.querySelectorAll(sel)].find(vis); if(!el) return;
  const r = el.getBoundingClientRect(); if(r.bottom < 0 || r.top > innerHeight) return;
  const g = document.createElement("div"); g.className = "gl-glint";
  Object.assign(g.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px", borderRadius: getComputedStyle(el).borderRadius });
  layer().appendChild(g); setTimeout(() => g.remove(), 1300);
}

/* =================================================================
   10 · WRAPPING THE PAGE'S OWN CALLS (done marks) — never changing what they return
   ================================================================= */
function wrapFn(name, mk){
  const f = window[name]; if(typeof f !== "function" || f._gl) return false;
  const w = mk(f); w._gl = true;
  try{ window[name] = w; }catch(x){ return false; }
  return window[name] === w;
}
function okOut(out){ return !!(out && (out.result === "success" || out.ok === true)); }
function showSpec(sp, gid){
  if(!sp) return;
  if(DN.open && gid != null && DN.gid === gid && DN.title !== sp[0]) return;   /* one tap, one glass: the first step says it */
  if(sp.quiet && DN.open) return;
  done({ title: sp[0], icon: sp[1], tone: sp[2] || "ok", gid: gid });
}
/* a wrapped call: the done mark only for a call that began just after the person's own tap */
function after(f, pick){
  return async function(){
    const gid = G.gid, ok = fresh();
    const out = await f.apply(this, arguments);
    if(ok) try{ if(okOut(out)) showSpec(pick.apply(null, arguments), gid); }catch(x){}
    return out;
  };
}

/* =================================================================
   11 · THE PAGES
   ================================================================= */
const PAGES = {};

/* ---------- the Demo admin class sheet ---------- */
PAGES.admin = function(){
  if(typeof window.toast === "function") window.toast = function(msg, isErr){ toast(msg, isErr ? "err" : ""); };
  const isAdmForm = () => /admin/i.test((($("ntT") || {}).textContent) || "");
  const FN = {
    tsubadmin: b => b.action === "save" ? ["Cover saved", "check"] : b.action === "cancel" ? ["Cover cancelled", "remove", "muted"] : null,
    batt_a: b => b.action === "cover_save" ? ["Batch cover saved", "check"] : b.action === "cover_cancel" ? ["Batch cover cancelled", "remove", "muted"] : null,
    class_teacher: () => ["Teacher changed", "swap"],
    class_time: () => ["Class time saved", "cal"],
    class_onoff: b => b.on ? ["Class on again", "check"] : ["Class turned off", "remove", "muted"],
    holiday_a: b => b.action === "save" ? ["Holiday saved", "cal"] : b.action === "remove" ? ["Holiday removed", "remove", "muted"] : null,
    preq_a: b => b.action === "set" ? (b.status === "done" ? ["Request done", "check"] : ["Request closed", "remove", "muted"]) : null,
    new_teacher: () => [isAdmForm() ? "Admin added" : "Teacher added", "user"],
    new_student: () => ["Student added", "user"],
    new_class: () => ["Class added", "check"],
    remove_class: b => b.action === "remove_all" ? null : ["Class removed", "remove", "muted"],
    set_status: b => b.on ? ["Active again", "check"] : ["Made inactive", "remove", "muted"],
    staff_a: b => b.action === "kind" && b.kind === "admin" ? Object.assign(["Now an admin", "user"], { quiet: true }) : null,
    csettings: b => b.action === "set" ? ["Settings saved", "check"] : null,
    tadmin: b => b.action === "leave" ? (b.status === "approved" ? ["Leave approved", "check"] : ["Leave not approved", "remove", "muted"])
               : b.action === "notice" ? ["Notice sent", "send"] : b.action === "resetLink" ? ["New link made", "link"] : null
  };
  const POST = {
    createClass: ["Class sheet created", "check"], deleteClass: ["Class sheet deleted", "remove", "muted"],
    saveNotice: ["Notice saved", "send"], deleteNotice: ["Notice deleted", "remove", "muted"],
    saveBatch: ["Batch saved", "check"], deleteBatch: ["Batch deleted", "remove", "muted"],
    saveRosterStudent: ["Student saved", "user"], removeRosterStudent: ["Student removed", "remove", "muted"],
    resetToken: ["New link made", "link"], resetBatchToken: ["New link made", "link"], resetTeacherToken: ["New link made", "link"],
    resetDevices: ["Devices cleared", "remove", "muted"], createCalendar: ["Calendar saved", "cal"], updateCalendar: ["Calendar saved", "cal"],
    deleteCalendar: ["Calendar deleted", "remove", "muted"]
  };
  wrapFn("mqAdminFn", f => after(f, (fn, body) => FN[fn] ? FN[fn](body || {}) : null));
  wrapFn("mqAdminRpc", f => after(f, body => POST[body && body.action] || null));
  /* the class sheet form says it in its toast (its save also runs quietly in the background, so not by the call) */
  TOAST_UP["Class sheet updated"] = ["Class sheet saved", "check"];
  /* the workspaces (Individual · Batch · Teachers) */
  const WS = ["wsIndividual", "wsBatch", "wsTeachers"];
  const ws = swiper({
    root: () => $("adminView"),
    panel: () => WS.map($).find(el => el && !el.hidden) || null,
    tabs: () => [...document.querySelectorAll(".ws-tab[data-ws]")].map(b => ({ k: b.dataset.ws, label: (b.querySelector("span") || b).textContent.trim() })),
    cur: () => (typeof currentWs === "function" ? currentWs() : ""),
    go: k => { thumbSettle($("wsThumb")); setWorkspace(k, { animate: false }); },
    ok: () => !document.querySelector(".modal-backdrop.show, .menu-sheet.open") && !(($("attOverlay") || { hidden: true }).hidden === false),
    exclude: ".topbar, .ws-bar, .fs-chips, .filters, .list-tools, .ta-langs, .ta-tools",
    follow: (p, i, j) => thumbFollow($("wsThumb"), p, j - i),
    release: (commit, i, j, dur) => thumbRelease($("wsThumb"), commit, j - i, dur)
  });
  /* a class sheet's own tabs (Overview · Class · Student) */
  swiper({
    root: () => $("fsBody"),
    panel: r => r && r.firstElementChild,
    tabs: () => [...document.querySelectorAll('#fsTabs [data-fs="tab"]')].map(b => ({ k: b.dataset.v, label: b.textContent.trim() })),
    cur: () => { const b = document.querySelector('#fsTabs [data-fs="tab"].on'); return b ? b.dataset.v : ""; },
    go: k => { const b = document.querySelector('#fsTabs [data-fs="tab"][data-v="' + k + '"]'); if(b) b.click(); },
    ok: () => !!($("fsModal") && $("fsModal").classList.contains("show")) && !($("fsMenu") && !$("fsMenu").hidden),
    exclude: ".fs-cal, .fs-days, .fs-calr",
    follow: (p, i, j) => { const tb = $("fsTabs"), th = tb && tb.querySelector(".fs-thumb"); if(!th) return; th.style.transition = "none"; tb.style.setProperty("--x", (i + (j - i) * p).toFixed(3)); },
    release: (commit, i, j) => { const tb = $("fsTabs"), th = tb && tb.querySelector(".fs-thumb"); if(!th) return; th.style.transition = ""; tb.style.setProperty("--x", commit ? j : i); },
    settle: () => { const th = document.querySelector("#fsTabs .fs-thumb"); if(th) th.style.transition = ""; }
  });
  /* a teacher's profile tabs (Students · Batches · Attendance · …) */
  swiper({
    root: () => $("taSheetIn"),
    panel: () => $("taBody"),
    tabs: () => [...document.querySelectorAll('#taSheetIn .ta-tabs [data-ta="tab"]')].map(b => ({ k: b.dataset.v, label: b.textContent.trim() })),
    cur: () => { const A = window.TA_API && TA_API.TA; return A && !A.student ? A.tab : ""; },
    go: k => { const b = document.querySelector('#taSheetIn .ta-tabs [data-ta="tab"][data-v="' + k + '"]'); if(b) b.click(); },
    ok: () => !!($("taModal") && $("taModal").classList.contains("show")),
    exclude: ".ta-head, .ta-tabs, #taChat, #taThread, .ta-month",
    enter: false
  });
  markRoots();
  setInterval(markRoots, 2500);
  /* open out of the tapped row */
  FLIP_SRC = ".fr, .ta-card, .cvl, .ta-alert";
  const FLIPS = { fsModal: p => p.querySelector("#fsHead"), taModal: p => p.querySelector(".ta-head") };
  wrapFn("openModal", f => function(id){
    const box = $(id), was = !!(box && box.classList.contains("show"));
    const r = f.apply(this, arguments);
    try{ if(FLIPS[id] && !was && box){ const p = box.querySelector(".modal"); if(p) flipOpen(p, { r2: 0, inner: FLIPS[id] }); } }catch(x){}
    return r;
  });
  springy(".fr, .ta-card, .b-card, .p3-lr, .p3-ci, .sa-tli");
  counting(".sb-n > b, .ws-count, .ta-line > b, #p3CkN");
  CASCADE = [".topbar > *", ".ws-tab", ".ws-bar > .btn-new:not([hidden])", "#wsIndividual:not([hidden]) .sb-n", "#wsIndividual:not([hidden]) .sb-track",
             "#wsIndividual:not([hidden]) .fs-chip", "#wsIndividual:not([hidden]) .list-tools", ".fr", ".ta-line", ".ta-tools", ".ta-act", ".ta-card", ".b-card", "#attFab"];
  GLINT = "#wsIndividual:not([hidden]) .statbar, #wsTeachers:not([hidden]) .ta-list, #wsBatch:not([hidden]) .statbar";
  /* E2: the logo that turned in 3D at the foot of a teacher's profile is gone (glide.v1.css hides it) */
  return ws;
};

/* ---------- the teacher page ---------- */
PAGES.teacher = function(){
  /* the page keeps its toast inside itself: its toast boxes are taken over as they appear */
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => {
    if(n.nodeType === 1 && n.parentNode === document.body && n.classList.contains("toast") && !n.id){ const tx = n.textContent; n.remove(); toast(tx); }
  }))).observe(document.body, { childList: true });
  const onOf = sel => { const b = document.querySelector(sel); return b ? b.dataset.v : ""; };
  const sheetUp = () => [...document.querySelectorAll("#ss, #cs, #bs")].some(x => !x.classList.contains("out")) || !!document.querySelector(".scrim");
  wrapFn("teacherPost", f => after(f, (session, body) => { const a = body && body.action;
    return a === "leave" ? ["Leave request sent", "send"] : a === "avail" ? ["Free time saved", "cal"] : a === "update" ? ["Profile saved", "check"] : null; }));
  wrapFn("mqTeacherRpc", f => after(f, (name, args) => {
    const p = (args && args.p) || {};
    if(name === "tsubdone") burst(document.querySelector('[data-t="covdone"], [data-t="covundo"]'), { n: 10 });
    return name === "batt_t" && p.action === "mark" ? ["Attendance saved", "check"] : null;
  }));
  /* a batch mark: a small burst on the mark */
  document.addEventListener("click", ev => {
    const b = ev.target.closest && ev.target.closest('[data-t="bm"], [data-t="ball"]'); if(!b) return;
    setTimeout(() => { const s = b.dataset.s, v = b.dataset.v; const nb = s ? document.querySelector('[data-t="bm"][data-s="' + s + '"][data-v="' + v + '"]') : null; burst(nb && nb.isConnected ? nb : b, { n: 7 }); }, 30);
  }, true);
  const main = swiper({
    root: () => document.body,
    panel: () => document.querySelector("#app > main"),
    tabs: () => [...document.querySelectorAll('#nav [data-t="tab"]')].map(b => ({ k: b.dataset.v, label: b.textContent.replace(/\d+$/, "").trim() })),
    cur: () => onOf('#nav [data-t="tab"].on'),
    go: k => { const b = document.querySelector('#nav [data-t="tab"][data-v="' + k + '"]'); if(b) b.click(); },
    ok: () => !sheetUp() && !document.querySelector("#app > main .menu"),
    exclude: "#nav, header.top, .chips, .tq, .wk, .avail, .slots, .grid, #glLayer, #tqBox",
    follow: (p, i, j) => NAVP && NAVP.follow(p, i, j),
    release: () => NAVP && NAVP.release(),
    enter: false
  });
  swiper({
    root: () => $("ss"),
    panel: r => r && r.querySelector(".sbody"),
    tabs: () => [...document.querySelectorAll('#ss .stabs [data-t="stab"]')].map(b => ({ k: b.dataset.v, label: b.textContent.replace(/\d+$/, "").trim() })),
    cur: () => onOf('#ss .stabs [data-t="stab"].on'),
    go: k => { const b = document.querySelector('#ss .stabs [data-t="stab"][data-v="' + k + '"]'); if(b) b.click(); },
    ok: () => { const ss = $("ss"); return !!ss && !ss.classList.contains("out") && !ss.querySelector(".menu") && !document.querySelector(".scrim") && onOf('#ss .stabs [data-t="stab"].on') !== "chat"; },
    exclude: ".ss-top, .stabs, #chatBox, .cal, .mg",
    follow: (p, i, j) => {
      const btns = [...document.querySelectorAll('#ss .stabs [data-t="stab"]')], ink = document.querySelector("#ss .stabs .ink"), a = btns[i], b = btns[j];
      if(!ink || !a || !b) return; ink.style.transition = "none";
      ink.style.transform = "translateX(" + lerp(a.offsetLeft, b.offsetLeft, p).toFixed(1) + "px)"; ink.style.width = lerp(a.offsetWidth, b.offsetWidth, p).toFixed(1) + "px";
    },
    release: (commit, i, j, dur) => {
      const btns = [...document.querySelectorAll('#ss .stabs [data-t="stab"]')], ink = document.querySelector("#ss .stabs .ink"), b = btns[commit ? j : i];
      if(!ink || !b) return; ink.style.transition = "transform " + (commit ? dur : 360) + "ms ease-out, width " + (commit ? dur : 360) + "ms ease-out";
      ink.style.transform = "translateX(" + b.offsetLeft + "px)"; ink.style.width = b.offsetWidth + "px";
    },
    enter: false
  });
  markRoots();
  new MutationObserver(markRoots).observe(document.body, { childList: true });
  /* the student sheet's underline slides from the tab that was open (not from the left) */
  let ink0 = null;
  new MutationObserver(() => {
    const ink = document.querySelector("#ss .stabs .ink");
    if(!ink || ink._gl){ if(ink){ ink0 = { l: inkX(ink), w: ink.offsetWidth }; } return; }
    ink._gl = true;
    const on = ink.parentNode.querySelector("button.on"); if(!on) return;
    if(ink0 && !calm()){
      ink.style.transition = "none"; ink.style.transform = "translateX(" + ink0.l + "px)"; ink.style.width = ink0.w + "px"; void ink.offsetWidth;
      ink.style.transition = ""; ink.style.transform = "translateX(" + on.offsetLeft + "px)"; ink.style.width = on.offsetWidth + "px";
    }
    ink0 = { l: on.offsetLeft, w: on.offsetWidth };
  }).observe(document.body, { childList: true, subtree: true });
  function inkX(ink){ const m = /translateX\((-?[\d.]+)px\)/.exec(ink.style.transform || ""); return m ? +m[1] : 0; }
  /* the sliding light under the open tab */
  const NAVP = calm() ? null : pillBar({ bar: () => document.querySelector("#nav .in"), buttons: bar => [...bar.querySelectorAll('[data-t="tab"]')], active: bar => bar.querySelector('[data-t="tab"].on') });
  /* sheets open out of the tapped row */
  FLIP_SRC = ".row, .cvl, .banner, .msg.tap";
  new MutationObserver(ms => {
    ms.forEach(m => m.addedNodes.forEach(n => {
      if(n.nodeType === 1 && n.classList.contains("ss") && /^(ss|cs|bs)$/.test(n.id)) flipOpen(n, { keep: "gl-flipped", inner: p => p.querySelector(".ss-in") || p.firstElementChild });
    }));
  }).observe(document.body, { childList: true });
  springy("main .row, main .msg, .ss .row, .sbody .day, .sbody .mrow");
  counting("main .chips b");
  CASCADE = ["header.top > *", "#app > main > .chips > *", "#app > main > .h", "#app > main > .row", "#app > main > .banner", "#app > main > .card", "#app > main > .msg", "#nav .in > button",
             "#app > .center > *"];
  GLINT = "#app > main > .chips";
  return main;
};

/* ---------- each student's class sheet ---------- */
PAGES.student = function(){
  if(typeof window.toast === "function") window.toast = function(msg){ toast(msg); };
  wrapFn("mqRpc", f => after(f, (name, args) => { const p = (args && args.p) || {}; return name === "preq_s" && p.action === "send" ? ["Request sent", "send"] : null; }));
  const panels = () => {
    const tabs = [...document.querySelectorAll("#dock .tab[data-tab]")].filter(b => !b.hidden && b.dataset.tab !== "board" && b.dataset.tab !== "hifz" && b.getAttribute("aria-hidden") !== "true");
    return tabs.map(b => ({ k: b.dataset.tab, label: ((b.querySelector(".lb") || b).textContent || "").trim() }));
  };
  const main = swiper({
    root: () => ($("panel-overview") ? document.body : null),
    panel: () => document.querySelector(".tab-panel.show"),
    tabs: panels,
    cur: () => { const b = document.querySelector("#dock .tab.active"); return b ? b.dataset.tab : ""; },
    go: k => { const b = document.querySelector('#dock .tab[data-tab="' + k + '"]'); if(b){ const p = $("panel-" + k); if(p) p.style.animation = "none"; b.click(); if(p) requestAnimationFrame(() => { p.style.animation = ""; }); } },
    ok: () => !!$("dock") && !$("dock").hidden && document.body.classList.contains("on-hifz") === false && !document.querySelector(".sheet-wrap.show, #prSheet.show, .mqp-open") && !document.body.classList.contains("mqp-lock"),
    exclude: "#dock, .hero, .cal-chips, .ntc-ticker, #panel-chat, .mg, .wb, .sheet-wrap, #prSheet, #hifzApp, #glLayer",
    follow: (p, i, j) => DOCKP && DOCKP.follow(p, i, j),
    release: () => DOCKP && DOCKP.release()
  });
  markRoots();
  const DOCKP = calm() ? null : pillBar({ bar: () => $("dock"), buttons: bar => [...bar.querySelectorAll(".tab[data-tab]")].filter(b => !b.hidden), active: bar => bar.querySelector(".tab.active") });
  FLIP_SRC = "[data-day], .mg-cell[data-day], #prCard";
  watchOpen("daySheet", ".sheet", { r1: 12, r2: 0 });
  const prW = () => watchOpen("prSheet", ".pr-sheet", { r1: 18, r2: 0 });   /* the parents' request sheet is made on its first open */
  prW(); new MutationObserver(prW).observe(document.body, { childList: true });
  springy("#calBody .days > *, .ntc-item, .tiles > *");
  counting(".ring > b, .stat > b");
  fills(".ring circle.fg", ".cal-summary .bar > i");
  CASCADE = [".appbar-in > *", ".hero > *", "#todayCard > *", "#hifzApp", ".tiles > *", ".details > *", "#prCard", ".help-link", "#dock .tab:not([hidden])", ".login-card > *", ".gate > *"];
  GLINT = ".hero";
  return main;
};

/* ---------- the attendance ---------- */
PAGES.att = function(){
  if(typeof window.toast === "function") window.toast = function(msg, type, ms){ toast(msg, type || "", ms); };
  if(typeof window.celebrate === "function") window.celebrate = function(icon){
    const recent = now() - TS.lastAt < 700 && TS.el && TS.el.classList.contains("on") && !TS.el.classList.contains("err");
    const ic = /👤|🧑/.test(icon || "") ? "user" : /⏸/.test(icon || "") ? "paused" : "check";
    done({ title: recent ? TS.last : "Done", icon: ic });
    if(recent) hideToast();
  };
  /* a mark: a small burst on it */
  document.addEventListener("click", ev => {
    const b = ev.target.closest && ev.target.closest('[data-act="ax-mk"], .mkb, [data-act="att-mark"], .ax-mk');
    if(!b || b.classList.contains("clr")) return;
    const x = ev.clientX, y = ev.clientY;
    setTimeout(() => burst(x || y ? { x: x, y: y } : b, { n: 8 }), 16);
  }, true);
  const main = swiper({
    root: () => $("attApp") || $("view"),
    panel: r => r && r.querySelector(".ax-stage"),
    tabs: () => [...document.querySelectorAll('.ax-tabs [data-act="ax-tab"]')].map(b => ({ k: b.dataset.id, label: b.childNodes[0] ? String(b.childNodes[0].textContent || b.textContent).trim() : b.textContent.trim() })),
    cur: () => { const b = document.querySelector(".ax-tabs .ax-tab.on"); return b ? b.dataset.id : ""; },
    go: k => { const b = document.querySelector('.ax-tabs [data-act="ax-tab"][data-id="' + k + '"]'); if(b) b.click(); },
    ok: () => !document.querySelector("#modalRoot > *, .ax-pick, .ax-menu.open") && !(typeof State !== "undefined" && State.iatt && State.iatt.mode === "brush"),
    exclude: ".ax-g, .ax-top, .ax-tools, .ax-tabs, .ax-dock, .ax-seg, .ax-menu",
    dots: false,                                  /* the attendance has its own dots */
    follow: (p, i, j) => {
      const btns = [...document.querySelectorAll(".ax-tabs .ax-tab")], ind = document.querySelector(".ax-tabs .ax-ind"), a = btns[i], b = btns[j];
      if(!ind || !a || !b) return; ind.style.transition = "none";
      const l = lerp(a.offsetLeft, b.offsetLeft, p), w = lerp(a.offsetWidth, b.offsetWidth, p);
      ind.style.transform = "translateX(" + l.toFixed(1) + "px)"; ind.style.width = w.toFixed(1) + "px";
      if(typeof ATT_FX !== "undefined") ATT_FX.ind = { l: l, w: w };
    },
    release: (commit, i, j) => {
      const btns = [...document.querySelectorAll(".ax-tabs .ax-tab")], ind = document.querySelector(".ax-tabs .ax-ind"), a = btns[i];
      if(!ind || !a) return; ind.style.transition = "";
      if(!commit){ ind.style.transform = "translateX(" + a.offsetLeft + "px)"; ind.style.width = a.offsetWidth + "px"; if(typeof ATT_FX !== "undefined") ATT_FX.ind = { l: a.offsetLeft, w: a.offsetWidth }; }
    }
  });
  markRoots(); setInterval(markRoots, 2500);
  springy(".ax-row, .ax-mrow, .ax-list > *");
  CASCADE = [".topnav .tn-row > *", ".wsbar", ".head > div", ".ax-top", ".ax-tools", ".ax-row", ".ax-mrow", ".ax-stage > .ax-h", ".ax-tabs .ax-tab"];
  GLINT = ".head";
  return main;
};

/* =================================================================
   12 · START
   ================================================================= */
let MAIN = null;
function start(){
  layer();
  try{ MAIN = PAGES[PAGE](); }catch(x){ if(window.console) console.warn("glide page:", x); }
  const played = runIntro();
  setTimeout(() => swipeHint(MAIN), played ? 3400 : 2600);
}
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();

window.Glide = { page: PAGE, toast: toast, done: done, close: closeDone, burst: burst, lite: lite, calm: calm, springs: SP,
                 swiper: swiper, flip: flipOpen, version: 1 };
})();
