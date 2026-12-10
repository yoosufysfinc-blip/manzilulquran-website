/* =================================================================
   teachers-ux.v2.js — THE TEACHER'S SHEET, EASIER ON A PHONE (Demo admin class sheet, 2026-12-10). Replaces v1.
   Works on what teachers-admin.v19.js draws; nothing it saves changes.
   v2: · MAKE-UPS AND EXTRA CLASSES in the teacher's Attendance and in a student's month (extra.v1.js — the same reading
         as the attendance): a make-up has a gold frame, an extra class a dashed gold frame, a missed day that was made
         up a gold dot; "Made up" and "Extra" join the counts. No money here.
       · swipe the section left or right for the next or the last tab
       · the attendance sheet's Full screen (att-touch.v3.js tells this page): the sheet takes the whole screen and its
         bar steps away; leaving full screen brings back what was there
   v1: · The section tabs (Students · Batches · Attendance · Notices · Covers · Free time · Access) sit at the
         BOTTOM of the sheet on a phone, with icons, and a soft pill slides to the tab you choose.
       · The sheet GLIDES to its new height whenever its content changes; the new section slides in from its side.
       · "Teaches in" folds into one chip on a phone; scrolling a long section folds the heading away.
       · WHO'S FREE: one-tap times above From / To, and the teachers' names in full.
   Loaded after teachers-admin and extra.v1.js. Respects "reduce motion".
   PUBLISHED FILES ARE IMMUTABLE — create teachers-ux.v3.js to change this.
   ================================================================= */
(function(){
"use strict";
if(String(window.MQ_SUPABASE_PREFIX || "").trim() !== "clsdemo_") return;
const $ = id => document.getElementById(id);
const RM = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
const PHONE = window.matchMedia ? matchMedia("(max-width:640px)") : { matches: false };
const calm = () => RM.matches || document.documentElement.classList.contains("mq-lite");

const SVG = p => `<svg viewBox="0 0 24 24" aria-hidden="true" class="tbx-i">${p}</svg>`;
const ICON = {
  students: SVG('<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><path d="M15.8 5.3a3 3 0 010 5.4M17.4 14.2c1.8.6 2.8 2.2 3.1 4.8"/>'),
  batches:  SVG('<path d="M12 3.5l8.5 4.6L12 12.7 3.5 8.1z"/><path d="M3.5 12.2l8.5 4.6 8.5-4.6"/><path d="M3.5 16.2l8.5 4.6 8.5-4.6"/>'),
  att:      SVG('<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M9 15.2l2 2 4-4"/>'),
  notices:  SVG('<path d="M6 16.5V11a6 6 0 0112 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 004 0"/>'),
  covers:   SVG('<path d="M7 7.5h11.5L15.2 4.2"/><path d="M17 16.5H5.5l3.3 3.3"/>'),
  avail:    SVG('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  access:   SVG('<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 018 0v2.5"/>'),
  globe:    SVG('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.4 3.5 5.2 3.5 8.5s-1.1 6.1-3.5 8.5c-2.4-2.4-3.5-5.2-3.5-8.5s1.1-6.1 3.5-8.5z"/>')
};
const LABEL = { students: "Students", batches: "Batches", att: "Attendance", notices: "Notices", covers: "Covers", avail: "Free time", access: "Access" };
const ORDER = ["students", "batches", "att", "notices", "covers", "avail", "access"];

/* ---------------- styles ---------------- */
(function(){
  if($("tbxCss2")) return;
  const st = document.createElement("style"); st.id = "tbxCss2";
  st.textContent = `
.tbx-i{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;flex:none}
#taModal .ta-sheet{will-change:height}
@media (max-width:640px){
  #taModal .ta-sheet{padding-bottom:0 !important}
  #taSheetIn .ta-body{order:2}
  #taSheetIn .ta-tabs{order:3;position:relative;gap:0;border-bottom:none;border-top:1px solid rgba(201,169,97,.14);
    padding:6px 6px calc(6px + env(safe-area-inset-bottom));background:rgba(2,20,14,.62);overflow-x:auto;overflow-y:hidden;flex:0 0 auto}
  #taSheetIn .ta-tabs button{flex:1 1 auto;min-width:44px;min-height:52px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;
    padding:6px 3px 5px;border:none;border-radius:14px;font-size:10px;font-weight:700;letter-spacing:.01em;line-height:1.1;color:var(--cream-faint);
    position:relative;z-index:1;transition:color .2s}
  #taSheetIn .ta-tabs button.on{color:var(--cream)}
  #taSheetIn .ta-tabs button.on .tbx-i{color:#7ee6b8;transform:translateY(-1px)}
  #taSheetIn .ta-tabs button .tbx-i{transition:transform .25s cubic-bezier(.3,1.4,.5,1),color .2s}
  #taSheetIn .ta-tabs .ta-dot{position:absolute;top:3px;left:calc(50% + 6px);margin:0;min-width:16px;height:16px;font-size:9.5px}
  .tbx-ind{position:absolute;left:0;top:6px;bottom:calc(6px + env(safe-area-inset-bottom));width:0;border-radius:14px;z-index:0;pointer-events:none;
    background:rgba(45,212,164,.13);box-shadow:inset 0 0 0 1px rgba(126,230,184,.26);
    transition:transform .36s cubic-bezier(.3,1.28,.5,1),width .36s cubic-bezier(.3,1.28,.5,1),opacity .2s}
  .tbx-ind.off{opacity:0}
  #taSheetIn .ta-langs{display:none}
  #taModal.tbx-lopen #taSheetIn .ta-langs{display:flex;animation:tbxDrop .24s cubic-bezier(.2,.8,.2,1)}
  #taSheetIn button.tbx-lang{display:inline-flex;align-items:center;gap:5px}
  #taSheetIn button.tbx-lang .tbx-i{width:14px;height:14px}
  #taSheetIn button.tbx-lang i{font-style:normal;transition:transform .25s;display:inline-block}
  #taModal.tbx-lopen #taSheetIn button.tbx-lang i{transform:rotate(180deg)}
}
@media (max-width:640px){
  #taSheetIn .ta-head{align-items:flex-start}
  #taSheetIn .ta-head .ta-av.lg{width:44px;height:44px;font-size:15px;margin-top:4px;transition:width .26s cubic-bezier(.25,.9,.3,1),height .26s cubic-bezier(.25,.9,.3,1),font-size .26s,margin .26s}
  #taSheetIn .ta-hmid h3{transition:font-size .26s cubic-bezier(.25,.9,.3,1)}
  #taSheetIn .ta-head .ta-x{margin-top:2px}
  .tbx-fold{display:grid;grid-template-rows:1fr;transition:grid-template-rows .26s cubic-bezier(.25,.9,.3,1),opacity .2s}
  .tbx-fold-in{min-height:0;overflow:hidden}
  #taModal.tbx-compact .tbx-fold{grid-template-rows:0fr;opacity:0}
  #taModal.tbx-compact #taSheetIn .ta-hmid h3{font-size:22px}
  #taModal.tbx-compact #taSheetIn .ta-head .ta-av.lg{width:34px;height:34px;font-size:12px;margin-top:0}
  #taModal.tbx-compact #taSheetIn .ta-head{padding-bottom:6px}
}
@media (min-width:641px){ #taSheetIn button.tbx-lang{display:none} #taSheetIn .ta-tabs .tbx-i{display:none} }
@media (max-width:380px){ #taSheetIn .ta-tabs button{font-size:9.5px;padding:6px 2px 5px} }
.ta-body.tbx-fwd{animation:tbxF .22s cubic-bezier(.25,.8,.3,1) both}
.ta-body.tbx-back{animation:tbxB .22s cubic-bezier(.25,.8,.3,1) both}
@keyframes tbxF{from{opacity:0;transform:translate3d(24px,0,0)}}
@keyframes tbxB{from{opacity:0;transform:translate3d(-24px,0,0)}}
@keyframes tbxDrop{from{opacity:0;transform:translate3d(0,-6px,0)}}
/* WHO'S FREE */
.tbx-slots{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:2px 0 12px}
.tbx-slots > span{grid-column:1/-1;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--cream-faint);margin-bottom:1px}
.tbx-slots button{min-height:38px;padding:0 4px;border-radius:11px;cursor:pointer;font:inherit;font-size:12.5px;font-weight:700;white-space:nowrap;
  color:var(--cream-dim);background:rgba(3,27,19,.45);border:1px solid rgba(250,246,238,.14);transition:background .2s,color .2s,border-color .2s}
.tbx-slots button.on{color:#031b13;background:linear-gradient(135deg,#8ff0dd,#2dd4a4);border-color:transparent}
#taFreeBody .ta-row{flex-wrap:wrap}
#taFreeBody .ta-mid b{white-space:normal;overflow:visible;text-overflow:clip;line-height:1.25}
@media (max-width:560px){ #taFreeBody .ta-row > .ta-chip{flex-basis:100%;max-width:none;text-align:left;margin-left:52px} }
@media (prefers-reduced-motion:reduce){ .ta-body.tbx-fwd,.ta-body.tbx-back,#taModal.tbx-lopen #taSheetIn .ta-langs{animation:none !important} .tbx-ind{transition:none} }
/* v2 · make-ups and extra classes */
.ta-matrix .mx.tbx-rc{box-shadow:0 0 0 2px #e4c987}
.ta-matrix .mx.tbx-ex{outline:1.5px dashed #e4c987;outline-offset:1px}
.ta-matrix .mx.tbx-mu{position:relative}
.ta-matrix .mx.tbx-mu::after,.ta-cal .cd.tbx-mu::after{content:"";position:absolute;top:-2px;right:-2px;width:6px;height:6px;border-radius:50%;background:#e4c987;box-shadow:0 0 0 1.5px #08291f}
.ta-cal .cd.tbx-mu::after{top:4px;right:4px}
.ta-cal .cd.tbx-rc{border:2px solid #e4c987 !important}
.ta-cal .cd.tbx-ex{border:2px dashed #e4c987 !important}
.ta-kpis .tbx-g b{color:#e4c987}
.ta-legend .tbx-lg{width:11px;height:11px;border-radius:3px;background:none}
.ta-legend .tbx-lg.rc{border:2px solid #e4c987}.ta-legend .tbx-lg.ex{border:2px dashed #e4c987}
.ta-legend .tbx-lg.mu{width:7px;height:7px;border-radius:50%;background:#e4c987;margin:0 2px}
.ta-sum td small.tbx-xs{color:#e4c987}
/* v2 · the attendance sheet in full screen */
.att-overlay.tbx-fs{top:0 !important;left:0 !important;right:0 !important;bottom:0 !important;border-radius:0 !important;border:0 !important;
  padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px);background:#031b13}
.att-overlay.tbx-fs .att-bar{display:none !important}`;
  document.head.appendChild(st);
})();

/* ---------------- the teacher's sheet ---------------- */
const S = { modal: null, sheet: null, inner: null, lastH: 0, openAt: 0, prevKey: "", prevTid: "", ind: null, glideT: 0, lopen: false, compact: false };

function keyOf(inner){
  if(inner.querySelector(".ta-body .ta-back")) return "student";
  const on = inner.querySelector('.ta-tabs [data-ta="tab"].on');
  return on ? on.dataset.v : "";
}
function decorateTabs(inner){
  const bar = inner.querySelector(".ta-tabs"); if(!bar) return null;
  bar.querySelectorAll('[data-ta="tab"]').forEach(b => {
    if(b.querySelector(".tbx-i")) return;
    const k = b.dataset.v, dot = b.querySelector(".ta-dot");
    b.innerHTML = (ICON[k] || "") + `<span class="tbx-l">${LABEL[k] || b.textContent.trim()}</span>` + (dot ? dot.outerHTML : "");
    b.setAttribute("aria-selected", b.classList.contains("on") ? "true" : "false");
  });
  const ind = document.createElement("i"); ind.className = "tbx-ind off"; ind.setAttribute("aria-hidden", "true");
  bar.insertBefore(ind, bar.firstChild);
  return bar;
}
function placeInd(bar, animate){
  const ind = bar && bar.querySelector(".tbx-ind"); if(!ind) return;
  const on = bar.querySelector('[data-ta="tab"].on');
  if(!on || !PHONE.matches){ ind.classList.add("off"); S.ind = null; return; }
  const x = on.offsetLeft, w = on.offsetWidth;
  if(animate && S.ind && !calm()){
    ind.style.transition = "none";
    ind.style.transform = `translate3d(${S.ind.x}px,0,0)`; ind.style.width = S.ind.w + "px";
    ind.classList.remove("off");
    void ind.offsetWidth;
    ind.style.transition = "";
  }
  ind.classList.remove("off");
  ind.style.transform = `translate3d(${x}px,0,0)`; ind.style.width = w + "px";
  S.ind = { x, w };
  /* the chosen tab stays in view when the bar is wider than the phone */
  if(bar.scrollWidth > bar.clientWidth + 2){
    const l = x - bar.scrollLeft, r = l + w;
    if(l < 8 || r > bar.clientWidth - 8) bar.scrollLeft = Math.max(0, x - (bar.clientWidth - w) / 2);
  }
}
/* the lines under the name fold away while a long section is scrolled */
function wrapFold(inner){
  const mid = inner.querySelector(".ta-hmid"); if(!mid || mid.querySelector(".tbx-fold")) return;
  const keep = [mid.querySelector("#taName"), mid.querySelector("#taName + small")];
  const move = Array.prototype.filter.call(mid.children, c => keep.indexOf(c) < 0);
  if(!move.length) return;
  const f = document.createElement("div"); f.className = "tbx-fold";
  const fi = document.createElement("div"); fi.className = "tbx-fold-in"; f.appendChild(fi);
  move.forEach(c => fi.appendChild(c));
  mid.appendChild(f);
}
function setCompact(on){
  if(!S.modal || S.compact === on) return;
  S.compact = on;
  S.modal.classList.toggle("tbx-compact", on);
}
function foldLangs(inner){
  const lw = inner.querySelector(".ta-langs"), det = inner.querySelector(".ta-det");
  if(!lw || !det) return;
  let chip = inner.querySelector(".tbx-lang");
  if(!chip){
    chip = document.createElement("button"); chip.type = "button"; chip.className = "ta-chip ok tbx-lang";
    det.parentNode.insertBefore(chip, det.nextSibling);
    det.parentNode.insertBefore(document.createTextNode(" "), chip);
  }
  langLabel(inner);
}
function langLabel(inner){
  const chip = inner.querySelector(".tbx-lang"), lw = inner.querySelector(".ta-langs"); if(!chip || !lw) return;
  const on = Array.prototype.map.call(lw.querySelectorAll("button.on"), b => b.dataset.v);
  chip.innerHTML = ICON.globe + `<span>${on.length ? on.join(" · ") : "Languages"}</span><i>▾</i>`;
  chip.classList.toggle("warn", !on.length); chip.classList.toggle("ok", !!on.length);
  chip.setAttribute("aria-expanded", S.lopen ? "true" : "false");
  chip.setAttribute("aria-label", "Teaches in: " + (on.join(", ") || "no language yet") + " — change");
}
function glide(apply){
  const sheet = S.sheet; if(!sheet) return apply();
  const open = S.modal && S.modal.classList.contains("show");
  const can = open && !calm() && performance.now() - S.openAt > 650;
  const running = !!sheet.style.height;
  const h0 = running ? sheet.getBoundingClientRect().height : S.lastH;
  apply();
  if(!can || !h0){ if(running){ sheet.style.height = ""; sheet.style.transition = ""; } return; }
  sheet.style.transition = "none"; sheet.style.height = "";
  const h1 = sheet.getBoundingClientRect().height;
  if(Math.abs(h1 - h0) < 3){ sheet.style.transition = ""; return; }
  sheet.style.height = h0 + "px";
  void sheet.offsetHeight;
  sheet.style.transition = "height .3s cubic-bezier(.25,.9,.3,1)";
  sheet.style.height = h1 + "px";
  clearTimeout(S.glideT);
  S.glideT = setTimeout(() => { sheet.style.height = ""; sheet.style.transition = ""; }, 340);
}
function onPaint(){
  const inner = S.inner; if(!inner || !inner.firstElementChild) return;
  const tid = (inner.querySelector("#taName") || {}).textContent || "";
  const fresh = tid !== S.prevTid;
  if(fresh){ S.ind = null; S.prevKey = ""; }
  let bar = null;
  glide(() => {
    bar = decorateTabs(inner);
    if(PHONE.matches){ foldLangs(inner); wrapFold(inner); }
    const bd = inner.querySelector(".ta-body");
    if(!bd || bd.scrollTop < 6) setCompact(false);
  });
  placeInd(bar, !fresh);
  const k = keyOf(inner), body = inner.querySelector(".ta-body");
  if(body && S.prevKey && k && k !== S.prevKey && !RM.matches){
    const a = k === "student" ? 99 : ORDER.indexOf(k), b = S.prevKey === "student" ? 99 : ORDER.indexOf(S.prevKey);
    body.classList.add(a > b ? "tbx-fwd" : "tbx-back");
    setTimeout(() => body.classList.remove("tbx-fwd", "tbx-back"), 260);
  }
  S.prevKey = k; S.prevTid = tid;
  S.modal.classList.toggle("tbx-lopen", S.lopen && PHONE.matches);
  try{ dressAtt(inner); }catch(x){ console.warn("teachers-ux.v2", x); }
}
function attachSheet(){
  const m = $("taModal"); if(!m || S.modal === m) return;
  S.modal = m; S.sheet = m.querySelector(".ta-sheet"); S.inner = $("taSheetIn");
  if(window.ResizeObserver) new ResizeObserver(en => { const r = en[en.length - 1]; S.lastH = r.borderBoxSize && r.borderBoxSize[0] ? r.borderBoxSize[0].blockSize : r.target.getBoundingClientRect().height; }).observe(S.sheet);
  new MutationObserver(onPaint).observe(S.inner, { childList: true });
  new MutationObserver(() => {
    const on = m.classList.contains("show");
    if(on && !m._tbxOn){ S.openAt = performance.now(); S.ind = null; S.prevKey = ""; S.prevTid = ""; setCompact(false); }
    m._tbxOn = on;
  }).observe(m, { attributes: true, attributeFilter: ["class"] });
  m.addEventListener("click", ev => {
    const c = ev.target.closest(".tbx-lang");
    if(c){
      S.lopen = !S.lopen;
      glide(() => { m.classList.toggle("tbx-lopen", S.lopen); langLabel(S.inner); });
      return;
    }
    if(ev.target.closest('[data-ta="tlang"]')) setTimeout(() => langLabel(S.inner), 0);
  });
  /* a long section scrolled: the heading folds; back at the top it opens */
  S.inner.addEventListener("scroll", ev => {
    const b = ev.target; if(!PHONE.matches || !b.classList || !b.classList.contains("ta-body")) return;
    const y = b.scrollTop;
    if(!S.compact && y > 44 && b.scrollHeight - b.clientHeight > 140) setCompact(true);
    else if(S.compact && y < 6) setCompact(false);
  }, true);
  if(S.inner.firstElementChild) onPaint();
  if(PHONE.addEventListener) PHONE.addEventListener("change", () => { if(S.inner && S.inner.firstElementChild) onPaint(); });
}

/* ---------------- who's free: one-tap times, full names ---------------- */
const SLOTS = [["06:00", "08:00", "6–8 am"], ["08:00", "10:00", "8–10 am"], ["10:00", "12:00", "10–12"], ["12:00", "14:00", "12–2 pm"],
               ["14:00", "16:00", "2–4 pm"], ["16:00", "18:00", "4–6 pm"], ["18:00", "20:00", "6–8 pm"], ["20:00", "22:00", "8–10 pm"]];
let FW = { busy: false };
function paintSlots(){
  const body = $("taFreeBody"); if(!body) return;
  const f = $("taFreeFrom"), t = $("taFreeTo"); if(!f || !t || body.querySelector(".tbx-slots")) return;
  const row = f.closest(".field-row"); if(!row) return;
  const box = document.createElement("div"); box.className = "tbx-slots"; box.setAttribute("role", "group"); box.setAttribute("aria-label", "Quick times");
  box.innerHTML = "<span>Quick times</span>" + SLOTS.map(s => `<button type="button" data-slot="${s[0]}|${s[1]}" class="${f.value === s[0] && t.value === s[1] ? "on" : ""}">${s[2]}</button>`).join("");
  row.parentNode.insertBefore(box, row);
}
function pickSlot(v){
  const [a, b] = v.split("|"), f = $("taFreeFrom"); if(!f || FW.busy) return;
  FW.busy = true;
  try{
    if(f.value !== a){ f.value = a; f.dispatchEvent(new Event("change", { bubbles: true })); }
    const t = $("taFreeTo");
    if(t && t.value !== b){ t.value = b; t.dispatchEvent(new Event("change", { bubbles: true })); }
  }finally{ FW.busy = false; }
  paintSlots();
}
function attachFree(){
  const m = $("taFreeModal"), body = $("taFreeBody"); if(!m || !body || m._tbx) return;
  m._tbx = true;
  new MutationObserver(paintSlots).observe(body, { childList: true });
  body.addEventListener("click", ev => { const b = ev.target.closest("[data-slot]"); if(b) pickSlot(b.dataset.slot); });
  paintSlots();
}

/* ---------------- v2 · make-ups and extra classes ---------------- */
const API = () => window.TA_API || null;
const pad2 = n => String(n).padStart(2, "0");
const STATUS_K = { "Completed": "P", "Student Absent": "A", "Teacher Absent": "T", "Student Leave": "L", "Substitute": "S", "Rescheduled": "R", "Cancelled": "C", "Note": "N" };
const DOW3 = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const EXT = { prev: {}, busy: {} };
const prevMonth = m => { const y = +m.slice(0, 4), n = +m.slice(5, 7); return n === 1 ? (y - 1) + "-12" : y + "-" + pad2(n - 1); };
const dim = m => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate();
function markK(r){ if(!r) return ""; const k = r.mark || STATUS_K[r.status] || ""; return k === "P" && r.activity === "Exam" ? "E" : k === "P" && r.activity === "Test" ? "X" : k; }
function holidayOn(ds){ const A = API(); return !!(A && (A.TA.holidays || []).some(h => ds >= (h.from || h.date) && ds <= (h.to || h.until || h.from || h.date))); }
function classDayOf(p){
  const A = API(), days = A && A.planDays ? A.planDays(p) : (p.days || []);
  return ds => {
    if(p.startDate && ds < p.startDate) return false;
    if(p.endDate && ds > p.endDate) return false;
    if(holidayOn(ds)) return false;
    return days.indexOf(DOW3[new Date(ds + "T00:00:00Z").getUTCDay()]) >= 0;
  };
}
/* the previous month's marks, for make-ups of days missed last month (read once) */
function loadPrev(m){
  const pm = prevMonth(m), A = API();
  if(EXT.prev[pm] || EXT.busy[pm] || !A) return;
  if(A.TA.att && A.TA.att[pm]){ EXT.prev[pm] = A.TA.att[pm]; return; }
  if(typeof fetchAcClasses !== "function") return;
  EXT.busy[pm] = true;
  fetchAcClasses(pm + "-01", pm + "-" + pad2(dim(pm))).then(rows => {
    const by = {};
    (rows || []).forEach(r => { if(r && r.planId && r.date) (by[r.planId] = by[r.planId] || {})[String(r.date).slice(0, 10)] = r; });
    EXT.prev[pm] = by;
    if(S.inner && S.inner.firstElementChild) dressAtt(S.inner);
  }).catch(() => {}).finally(() => { EXT.busy[pm] = false; });
}
function kindsOf(p, m){
  const A = API(); if(!A || !window.MQExtra) return null;
  const cur = (A.TA.att[m] || {})[p.id] || {}, pm = prevMonth(m), prev = ((A.TA.att[pm] || EXT.prev[pm] || {})[p.id]) || {};
  const recs = [];
  [prev, cur].forEach(box => Object.keys(box).forEach(ds => { const r = box[ds], k = markK(r); if(k) recs.push({ date: ds, k: k, makeup: r.makeup || "" }); }));
  return MQExtra.classify(recs, classDayOf(p));
}
function tile(n, label){ return `<div class="tbx-g"><b>${n}</b><small>${label}</small></div>`; }
const LEG = '<span><i class="tbx-lg rc"></i>Make-up</span><span><i class="tbx-lg ex"></i>Extra class</span><span><i class="tbx-lg mu"></i>Missed, made up</span>';
function dressAtt(inner){
  const A = API(); if(!A || !window.MQExtra) return;
  const TA = A.TA, m = TA.month; if(!m || !TA.att[m]) return;
  const body = inner.querySelector(".ta-body"); if(!body || body.dataset.tbxx === m + "|" + (EXT.prev[prevMonth(m)] ? 1 : 0) + "|" + body.childElementCount) return;
  /* the teacher's Attendance: every student of the month */
  const sum = body.querySelector(".ta-sum");
  if(sum){
    loadPrev(m);
    const ids = Array.prototype.map.call(sum.querySelectorAll('tbody tr[data-ta="student"]'), r => r.dataset.id);
    const rows = body.querySelectorAll(".ta-matrix table tr");
    let rc = 0, ex = 0;
    ids.forEach((id, i) => {
      const p = TA.plans.find(x => x.id === id), res = p && kindsOf(p, m); if(!res) return;
      const c = MQExtra.month(res, m); rc += c.rc; ex += c.ex;
      const tr = rows[i + 1];
      if(tr) Array.prototype.forEach.call(tr.cells, (td, j) => {
        if(!j) return;
        const ds = m + "-" + pad2(j), kd = res.kind[ds], mx = td.querySelector(".mx");
        if(mx && kd){ mx.classList.add("tbx-" + kd); mx.title = kd === "rc" ? "Make-up" : kd === "ex" ? "Extra class" : "Made up"; }
      });
      const sr = sum.querySelector('tbody tr[data-id="' + CSS.escape(id) + '"] td');
      if(sr) sr.querySelectorAll(".tbx-xs").forEach(x => x.remove());
      if(sr && (c.rc || c.ex)) sr.insertAdjacentHTML("beforeend", `<small class="tbx-xs">${[c.rc ? "↻ " + c.rc + " made up" : "", c.ex ? "+ " + c.ex + " extra" : ""].filter(Boolean).join(" · ")}</small>`);
    });
    const k = body.querySelector(".ta-kpis.wide");
    if(k){ k.querySelectorAll(".tbx-g").forEach(x => x.remove()); k.insertAdjacentHTML("beforeend", tile(rc, "Made up") + tile(ex, "Extra")); }
    const lg = body.querySelector(".ta-legend");
    if(lg && !lg.querySelector(".tbx-lg")) lg.insertAdjacentHTML("beforeend", LEG);
  }
  /* one student's month */
  const box = body.querySelector("#taChat"), cal = body.querySelector(".ta-cal");
  if(box && cal && box.dataset.plan){
    loadPrev(m);
    const p = TA.plans.find(x => x.id === box.dataset.plan), res = p && kindsOf(p, m);
    if(res){
      const c = MQExtra.month(res, m);
      Array.prototype.forEach.call(cal.querySelectorAll(".cd"), (cd, i) => {
        const kd = res.kind[m + "-" + pad2(i + 1)];
        cd.classList.remove("tbx-rc", "tbx-ex", "tbx-mu");
        if(kd){ cd.classList.add("tbx-" + kd); cd.title = (kd === "rc" ? "Make-up" : kd === "ex" ? "Extra class" : "Missed, made up"); }
      });
      const k = body.querySelector(".ta-kpis:not(.wide)");
      if(k){ k.querySelectorAll(".tbx-g").forEach(x => x.remove()); k.insertAdjacentHTML("beforeend", tile(c.rc, "Made up") + tile(c.ex, "Extra")); }
      const lg = body.querySelector(".ta-legend");
      if(lg && !lg.querySelector(".tbx-lg")) lg.insertAdjacentHTML("beforeend", LEG);
    }
  }
  body.dataset.tbxx = m + "|" + (EXT.prev[prevMonth(m)] ? 1 : 0) + "|" + body.childElementCount;
}

/* ---------------- v2 · swipe the section for the next or the last tab ---------------- */
const SWP = { x: 0, y: 0, t: 0, on: false };
function scrollsSideways(el, stop){
  for(let n = el; n && n !== stop; n = n.parentElement){
    if(n.scrollWidth > n.clientWidth + 4){ const ox = getComputedStyle(n).overflowX; if(ox === "auto" || ox === "scroll") return true; }
  }
  return false;
}
document.addEventListener("touchstart", ev => {
  const b = ev.target.closest && ev.target.closest("#taSheetIn .ta-body");
  SWP.on = !!b && ev.touches.length === 1 && PHONE.matches && !ev.target.closest("input,textarea,select,.ta-chatbox,.mq3,[contenteditable]") && !scrollsSideways(ev.target, b);
  if(SWP.on){ SWP.x = ev.touches[0].clientX; SWP.y = ev.touches[0].clientY; SWP.t = Date.now(); }
}, { passive: true });
document.addEventListener("touchend", ev => {
  if(!SWP.on) return; SWP.on = false;
  const t = ev.changedTouches && ev.changedTouches[0]; if(!t) return;
  const dx = t.clientX - SWP.x, dy = t.clientY - SWP.y;
  if(Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 2 || Date.now() - SWP.t > 700) return;
  const inner = S.inner; if(!inner || inner.querySelector(".ta-body .ta-back")) return;      /* a student is open: ‹ goes back */
  const tabs = Array.prototype.slice.call(inner.querySelectorAll('.ta-tabs [data-ta="tab"]')), i = tabs.findIndex(b => b.classList.contains("on"));
  const next = tabs[i + (dx < 0 ? 1 : -1)];
  if(next){ next.click(); try{ if(navigator.vibrate) navigator.vibrate(6); }catch(x){} }
}, { passive: true });

/* ---------------- v2 · the attendance sheet in full screen ---------------- */
window.addEventListener("message", ev => {
  if(ev.origin !== location.origin || !ev.data || ev.data.type !== "mq-att" || ev.data.ev !== "fullscreen") return;
  const o = $("attOverlay"); if(!o) return;
  if(ev.data.on){ if(!o.classList.contains("tbx-fs")) o.dataset.tbxWas = o.classList.contains("full") ? "1" : ""; o.classList.add("full", "tbx-fs"); }
  else { o.classList.remove("tbx-fs"); if(!o.dataset.tbxWas) o.classList.remove("full"); }
});
(function watchAtt(){
  const o = $("attOverlay");
  if(!o){ setTimeout(watchAtt, 800); return; }
  new MutationObserver(() => { if(!o.classList.contains("open") && o.classList.contains("tbx-fs")) o.classList.remove("tbx-fs"); }).observe(o, { attributes: true, attributeFilter: ["class"] });
})();

/* the sheets are made the first time they open */
new MutationObserver(() => { attachSheet(); attachFree(); }).observe(document.body, { childList: true });
attachSheet(); attachFree();
})();
