/* =================================================================
   teachers-ux.v3.js — THE TEACHER'S SHEET (Demo admin class sheet, 2026-12-10). Replaces teachers-ux.v2.js.
   Works on what teachers-admin.v20.js draws; nothing it saves changes.
   v3: · the section TABS are back at the top as a plain list (Students · Batches · Attendance · Notices · Covers ·
         Free time · Access) — no bottom bar, no sliding pages, no swipe between tabs; the sheet keeps still
       · the HEAD is in order: name; ID and counts; details; then one line with the profile state and the languages.
         Details and Make inactive / Make active sit in the ⋯ menu beside ✕
       · make-ups and extra classes are counted inside Held (no separate tiles); Absent leaves out the absences
         that were made up; the gold frames on the days stay
   v2: make-up / extra frames on the days, full screen for the attendance from the class sheet.
   v1: WHO'S FREE quick times; "Teaches in" as one chip on a phone.
   Loaded after teachers-admin. Respects "reduce motion".
   PUBLISHED FILES ARE IMMUTABLE — create teachers-ux.v4.js to change this.
   ================================================================= */
(function(){
"use strict";
if(String(window.MQ_SUPABASE_PREFIX || "").trim() !== "clsdemo_") return;
const $ = id => document.getElementById(id);
const RM = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
const PHONE = window.matchMedia ? matchMedia("(max-width:640px)") : { matches: false };
const SVG = p => `<svg viewBox="0 0 24 24" aria-hidden="true" class="tbx-i">${p}</svg>`;
const ICON = {
  globe: SVG('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.4 3.5 5.2 3.5 8.5s-1.1 6.1-3.5 8.5c-2.4-2.4-3.5-5.2-3.5-8.5s1.1-6.1 3.5-8.5z"/>'),
  more: SVG('<circle cx="5.5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18.5" cy="12" r="1.6"/>'),
  det: SVG('<rect x="4" y="3.5" width="16" height="17" rx="3"/><path d="M8 8.5h8M8 12h8M8 15.5h5"/>'),
  off: SVG('<circle cx="12" cy="12" r="8.5"/><path d="M6.2 6.2l11.6 11.6"/>'),
  on: SVG('<circle cx="12" cy="12" r="8.5"/><path d="M8 12.5l3 3 5-6"/>')
};

/* ---------------- styles ---------------- */
(function(){
  if($("tbxCss3")) return;
  const st = document.createElement("style"); st.id = "tbxCss3";
  st.textContent = `
.tbx-i{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;flex:none}
/* the head, in order */
#taSheetIn .ta-head{align-items:flex-start}
#taSheetIn .ta-head .ta-av.lg{margin-top:3px}
#taSheetIn .ta-hmid > div:not(.ta-langs):not(.tbx-st){display:none}
#taSheetIn .ta-hmid .ta-det-l{margin-bottom:2px}
.tbx-st{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:6px}
.tbx-st .ta-chip{font-size:11px;padding:4px 10px}
.tbx-pr{display:inline-flex;align-items:center;gap:6px}
.tbx-pr::before{content:"";width:7px;height:7px;border-radius:50%;background:currentColor;opacity:.9}
.tbx-acts{display:flex;align-items:center;gap:8px;flex:0 0 auto}
.tbx-more{width:42px;height:42px;display:grid;place-items:center;padding:0;cursor:pointer;color:var(--cream);border-radius:14px;
  background:rgba(250,246,238,.06);border:1px solid rgba(250,246,238,.14);transition:background .2s,border-color .2s}
.tbx-more[aria-expanded="true"]{background:rgba(228,201,135,.14);border-color:rgba(228,201,135,.5)}
.tbx-more .tbx-i{width:20px;height:20px}
.tbx-more .tbx-dot{position:absolute;margin:-16px 0 0 16px;width:8px;height:8px;border-radius:50%;background:#f6cf9a;box-shadow:0 0 0 2px #0b3a2b}
.tbx-menu{position:fixed;z-index:400;min-width:220px;max-width:calc(100vw - 20px);padding:6px;border-radius:16px;background:#0a3326;
  border:1px solid rgba(228,201,135,.26);box-shadow:0 22px 50px -14px rgba(0,0,0,.8),inset 0 1px 0 rgba(255,255,255,.06);
  transform-origin:top right;animation:tbxMenu .16s cubic-bezier(.2,.9,.3,1.1) both}
@keyframes tbxMenu{from{opacity:0;transform:scale(.94) translateY(-4px)}to{opacity:1;transform:none}}
.tbx-menu button{display:flex;align-items:center;gap:11px;width:100%;min-height:44px;padding:0 12px;border:0;border-radius:11px;background:none;cursor:pointer;
  font:inherit;font-size:14px;font-weight:600;color:var(--cream);text-align:left}
.tbx-menu button:hover,.tbx-menu button:focus-visible{background:rgba(250,246,238,.07);outline:none}
.tbx-menu button small{display:block;font-size:11.5px;font-weight:600;color:var(--cream-faint);margin-top:1px}
.tbx-menu button.warn small{color:#f6cf9a}
.tbx-menu button.bad{color:#ffaaa5}
.tbx-menu hr{border:0;border-top:1px solid rgba(250,246,238,.1);margin:4px 6px}
/* the tabs: the plain list at the top */
#taSheetIn .ta-tabs{position:relative}
@media (max-width:640px){
  #taSheetIn .ta-langs{display:none}
  #taModal.tbx-lopen #taSheetIn .ta-langs{display:flex;animation:tbxDrop .22s cubic-bezier(.2,.8,.2,1)}
  #taSheetIn button.tbx-lang{display:inline-flex;align-items:center;gap:5px}
  #taSheetIn button.tbx-lang .tbx-i{width:14px;height:14px}
  #taSheetIn button.tbx-lang i{font-style:normal;transition:transform .25s;display:inline-block}
  #taModal.tbx-lopen #taSheetIn button.tbx-lang i{transform:rotate(180deg)}
  #taSheetIn .ta-head .ta-av.lg{width:44px;height:44px;font-size:15px}
  #taSheetIn .ta-hmid h3{font-size:25px}
  .tbx-more{width:38px;height:38px;border-radius:12px}
}
@media (min-width:641px){ #taSheetIn button.tbx-lang{display:none} }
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
@media (prefers-reduced-motion:reduce){ #taModal.tbx-lopen #taSheetIn .ta-langs,.tbx-menu{animation:none !important} }
/* make-ups and extra classes: the frames on the days */
.ta-matrix .mx.tbx-rc{box-shadow:0 0 0 2px #e4c987}
.ta-matrix .mx.tbx-ex{outline:1.5px dashed #e4c987;outline-offset:1px}
.ta-matrix .mx.tbx-mu{position:relative}
.ta-matrix .mx.tbx-mu::after,.ta-cal .cd.tbx-mu::after{content:"";position:absolute;top:-2px;right:-2px;width:6px;height:6px;border-radius:50%;background:#e4c987;box-shadow:0 0 0 1.5px #08291f}
.ta-cal .cd.tbx-mu::after{top:4px;right:4px}
.ta-cal .cd.tbx-rc{border:2px solid #e4c987 !important}
.ta-cal .cd.tbx-ex{border:2px dashed #e4c987 !important}
.ta-legend .tbx-lg{width:11px;height:11px;border-radius:3px;background:none}
.ta-legend .tbx-lg.rc{border:2px solid #e4c987}.ta-legend .tbx-lg.ex{border:2px dashed #e4c987}
.ta-legend .tbx-lg.mu{width:7px;height:7px;border-radius:50%;background:#e4c987;margin:0 2px}
/* the attendance sheet in full screen */
.att-overlay.tbx-fs{top:0 !important;left:0 !important;right:0 !important;bottom:0 !important;border-radius:0 !important;border:0 !important;
  padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px);background:#031b13}
.att-overlay.tbx-fs .att-bar{display:none !important}`;
  document.head.appendChild(st);
})();

/* ---------------- the teacher's sheet: the head in order, the ⋯ menu ---------------- */
const S = { modal: null, inner: null, lopen: false, menu: null };

function foldLangs(inner, row){
  const lw = inner.querySelector(".ta-langs"); if(!lw || !row) return;
  let chip = row.querySelector(".tbx-lang");
  if(!chip){ chip = document.createElement("button"); chip.type = "button"; chip.className = "ta-chip ok tbx-lang"; row.appendChild(chip); }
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
/* the chips row of v19 (Make inactive · profile · Details) becomes: a state line + the ⋯ menu */
function dressHead(inner){
  const head = inner.querySelector(".ta-head"), mid = head && head.querySelector(".ta-hmid"); if(!mid) return;
  if(head.querySelector(".tbx-more")) return;
  const old = Array.prototype.find.call(mid.children, c => c.tagName === "DIV" && !c.classList.contains("ta-langs") && (c.querySelector(".ta-det") || c.querySelector("[data-sastatus]")));
  const row = document.createElement("div"); row.className = "tbx-st";
  if(old){
    old.querySelectorAll("span.ta-chip").forEach(sp => { const c = sp.cloneNode(true); c.classList.add("tbx-pr"); row.appendChild(c); });
  }
  const lw = mid.querySelector(".ta-langs");
  mid.insertBefore(row, lw || null);
  if(PHONE.matches) foldLangs(inner, row);
  const x = head.querySelector(".ta-x");
  if(x){
    const acts = document.createElement("div"); acts.className = "tbx-acts";
    const more = document.createElement("button"); more.type = "button"; more.className = "tbx-more"; more.setAttribute("aria-haspopup", "menu"); more.setAttribute("aria-expanded", "false");
    more.setAttribute("aria-label", "Teacher options"); more.title = "Options";
    const det = old && old.querySelector(".ta-det"), pend = det && det.classList.contains("warn");
    more.innerHTML = ICON.more + (pend ? '<i class="tbx-dot" aria-hidden="true"></i>' : "");
    x.parentNode.insertBefore(acts, x); acts.appendChild(more); acts.appendChild(x);
  }
}
function menuClose(){ const m = S.menu; S.menu = null; if(m) m.remove(); const b = S.inner && S.inner.querySelector(".tbx-more"); if(b) b.setAttribute("aria-expanded", "false"); }
function menuOpen(btn){
  if(S.menu){ menuClose(); return; }
  const inner = S.inner, det = inner.querySelector(".ta-hmid .ta-det"), st = inner.querySelector(".ta-hmid [data-sastatus]");
  const m = document.createElement("div"); m.className = "tbx-menu"; m.setAttribute("role", "menu");
  const pend = det && det.classList.contains("warn"), dtxt = det ? det.textContent.trim() : "Details";
  const off = st && /make active/i.test(st.textContent);
  m.innerHTML = (det ? `<button type="button" role="menuitem" data-tbx="det" class="${pend ? "warn" : ""}">${ICON.det}<span>Details<small>${pend ? dtxt.replace(/^Details pending\s*·\s*/i, "") + " to fill" : "Name, phone, place and more"}</small></span></button>` : "") +
    (st ? `<hr><button type="button" role="menuitem" data-tbx="st" class="${off ? "" : "bad"}">${off ? ICON.on : ICON.off}<span>${off ? "Make active" : "Make inactive"}<small>${off ? "The teacher can teach again" : "Keeps the history; classes need a new teacher"}</small></span></button>` : "");
  document.body.appendChild(m); S.menu = m; btn.setAttribute("aria-expanded", "true");
  const r = btn.getBoundingClientRect(), w = m.offsetWidth;
  m.style.top = (r.bottom + 6) + "px"; m.style.left = Math.max(10, Math.min(window.innerWidth - w - 10, r.right - w)) + "px";
  const f = m.querySelector("button"); if(f && !("ontouchstart" in window)) f.focus({ preventScroll: true });
}
function onPaint(){
  const inner = S.inner; if(!inner || !inner.firstElementChild) return;
  menuClose();
  try{ dressHead(inner); }catch(x){ console.warn("teachers-ux.v3 head", x); }
  S.modal.classList.toggle("tbx-lopen", S.lopen && PHONE.matches);
  try{ dressAtt(inner); }catch(x){ console.warn("teachers-ux.v3", x); }
}
function attachSheet(){
  const m = $("taModal"); if(!m || S.modal === m) return;
  S.modal = m; S.inner = $("taSheetIn");
  new MutationObserver(onPaint).observe(S.inner, { childList: true });
  new MutationObserver(() => { if(!m.classList.contains("show")) menuClose(); }).observe(m, { attributes: true, attributeFilter: ["class"] });
  m.addEventListener("click", ev => {
    const mo = ev.target.closest(".tbx-more"); if(mo){ ev.preventDefault(); menuOpen(mo); return; }
    const c = ev.target.closest(".tbx-lang");
    if(c){ S.lopen = !S.lopen; m.classList.toggle("tbx-lopen", S.lopen); langLabel(S.inner); return; }
    if(ev.target.closest('[data-ta="tlang"]')) setTimeout(() => langLabel(S.inner), 0);
  });
  if(S.inner.firstElementChild) onPaint();
  if(PHONE.addEventListener) PHONE.addEventListener("change", () => { const row = S.inner && S.inner.querySelector(".tbx-st"); if(row && PHONE.matches) foldLangs(S.inner, row); });
}
/* the menu's items press the sheet's own buttons, so everything they do stays the same */
document.addEventListener("click", ev => {
  if(S.menu && !S.menu.contains(ev.target) && !(ev.target.closest && ev.target.closest(".tbx-more"))){ menuClose(); return; }
  const it = ev.target.closest && ev.target.closest("[data-tbx]"); if(!it || !S.menu || !S.menu.contains(it)) return;
  const k = it.dataset.tbx, inner = S.inner; menuClose();
  const b = k === "det" ? inner.querySelector(".ta-hmid .ta-det") : inner.querySelector(".ta-hmid [data-sastatus]");
  if(b) b.click();
}, true);
document.addEventListener("keydown", ev => { if(ev.key === "Escape" && S.menu){ ev.stopPropagation(); menuClose(); } }, true);
window.addEventListener("resize", () => { if(S.menu) menuClose(); });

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
  const res = MQExtra.classify(recs, classDayOf(p)); res.recs = recs;
  return res;
}
/* v3: no separate tiles — Held already counts every class held; Absent leaves out the absences that were made up */
function absMade(res, recs, m){ let n = 0; recs.forEach(r => { if(r.k === "A" && r.date.slice(0, 7) === m && res.kind[r.date] === "mu") n++; }); return n; }
function fixKpi(k, sel, minus, note){
  const t = k && k.querySelector(sel); if(!t) return;
  const b = t.querySelector("b"); if(!b) return;
  if(b.dataset.tbx0 === undefined) b.dataset.tbx0 = b.textContent;
  const v = +b.dataset.tbx0; b.textContent = isNaN(v) ? b.dataset.tbx0 : String(Math.max(0, v - minus));
  if(note) t.title = note; else t.removeAttribute("title");
}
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
    let rc = 0, ex = 0, am = 0;
    ids.forEach((id, i) => {
      const p = TA.plans.find(x => x.id === id), res = p && kindsOf(p, m); if(!res) return;
      const c = MQExtra.month(res, m); rc += c.rc; ex += c.ex; am += absMade(res, res.recs, m);
      const tr = rows[i + 1];
      if(tr) Array.prototype.forEach.call(tr.cells, (td, j) => {
        if(!j) return;
        const ds = m + "-" + pad2(j), kd = res.kind[ds], mx = td.querySelector(".mx");
        if(mx && kd){ mx.classList.add("tbx-" + kd); mx.title = kd === "rc" ? "Make-up" : kd === "ex" ? "Extra class" : "Made up"; }
      });
    });
    const k = body.querySelector(".ta-kpis.wide");
    fixKpi(k, ".k-held", 0, rc || ex ? [rc ? rc + " make-up" + (rc > 1 ? "s" : "") : "", ex ? ex + " extra" : ""].filter(Boolean).join(", ") + " included" : "");
    fixKpi(k, ".k-A", am, am ? am + " absence" + (am > 1 ? "s" : "") + " made up — not counted" : "");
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
      const k = body.querySelector(".ta-kpis:not(.wide)"), am = absMade(res, res.recs, m);
      fixKpi(k, ".k-held", 0, c.rc || c.ex ? [c.rc ? c.rc + " make-up" + (c.rc > 1 ? "s" : "") : "", c.ex ? c.ex + " extra" : ""].filter(Boolean).join(", ") + " included" : "");
      fixKpi(k, ".k-A", am, am ? am + " absence" + (am > 1 ? "s" : "") + " made up — not counted" : "");
      const lg = body.querySelector(".ta-legend");
      if(lg && !lg.querySelector(".tbx-lg")) lg.insertAdjacentHTML("beforeend", LEG);
    }
  }
  body.dataset.tbxx = m + "|" + (EXT.prev[prevMonth(m)] ? 1 : 0) + "|" + body.childElementCount;
}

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
