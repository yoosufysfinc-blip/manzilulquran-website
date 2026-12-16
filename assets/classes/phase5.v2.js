/* phase5.v2.js — DEMO ADMIN CLASS SHEET (/portal/demo/classes/), 2026-12-16. Loaded after phase3.v2.js. Replaces phase5.v1.js.
   v2 · THE CHECK LIST UNDER THE +: the check list button (and its count) no longer sits in the top bar; it stays in one
        place in every list — Students, Batches and Teachers — right under the + button, as wide as it, and the first
        row of each list makes room beside it.
   ---- v1 ----
   · B2  MORE FILTERS for the class sheets (Filters): the TEACHER (anyone with a class, or "No teacher"), the DAY of
         the week the class runs, and the TIME OF DAY (early morning, morning, afternoon, evening, night — India
         time, any of the class's days). They count in the Filters badge, like the others.
   · H5  ATTENDANCE OPENS AT ONCE, never white: the attendance window is dark while it loads, with a soft placeholder
         until the sheet has drawn itself, and the attendance is loaded quietly in the background a few seconds
         after this page has settled (not on slower phones or Save-Data) — so the button opens it straight away.
   PUBLISHED FILES ARE IMMUTABLE — create phase5.v3.js to change this. */
(function(){
"use strict";
if(String(window.MQ_SUPABASE_PREFIX || "").trim() !== "clsdemo_") return;
const $ = id => document.getElementById(id);
const esc = s => (typeof escapeHtml === "function" ? escapeHtml(s == null ? "" : String(s)) : String(s == null ? "" : s));
const A = () => window.TA_API || null;

/* =================================================================
   B2 · MORE FILTERS
   ================================================================= */
const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DAY_NAME = { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday", Sat: "Saturday", Sun: "Sunday" };
const PARTS = [["early", "Early morning (before 7 am)", 0, 420], ["morning", "Morning (7 am – 12 noon)", 420, 720], ["afternoon", "Afternoon (12 – 4 pm)", 720, 960],
               ["evening", "Evening (4 – 8 pm)", 960, 1200], ["night", "Night (after 8 pm)", 1200, 1440]];
const norm = t => { const m = /^(\d{1,2}):(\d{2})/.exec(String(t || "").trim()); return m ? m[1].padStart(2, "0") + ":" + m[2] : ""; };
const mins = t => { t = norm(t); return t ? +t.slice(0, 2) * 60 + +t.slice(3, 5) : -1; };
function daysOf(p){ const d = p && p.days; const a = Array.isArray(d) ? d : String(d || "").split(/[^A-Za-z]+/); return a.map(x => String(x || "").slice(0, 3)).map(x => x.charAt(0).toUpperCase() + x.slice(1).toLowerCase()).filter(x => WEEK.indexOf(x) >= 0); }
function timesOf(p){ let t = p && p.times; if(typeof t === "string"){ try{ t = JSON.parse(t); }catch(e){ t = {}; } } return t && typeof t === "object" ? t : {}; }
function planOf(c){
  const api = A(); if(!api || !api.TA || !api.TA.loaded || !api.planOfSheet) return null;
  try{ return api.planOfSheet(c); }catch(e){ return null; }
}
/* every time this class runs at, on its days */
function classTimes(p){
  const base = norm(p.time || p.classTime || ""), t = timesOf(p), ds = daysOf(p), out = [];
  (ds.length ? ds : WEEK).forEach(d => { const x = norm(t[d]) || base; if(x && out.indexOf(x) < 0) out.push(x); });
  if(!out.length && base) out.push(base);
  return out;
}
function F(){ return { t: ($("filterTeacher") || {}).value || "", d: ($("filterDay") || {}).value || "", p: ($("filterTime") || {}).value || "" }; }
function extraOn(){ const f = F(); return [f.t, f.d, f.p].filter(Boolean).length; }
function keep(c, f){
  const p = planOf(c);
  if(f.t){
    if(f.t === "_none"){ if(p && p.teacherId) return false; }
    else if(!p || p.teacherId !== f.t) return false;
  }
  if(f.d){ if(!p || daysOf(p).indexOf(f.d) < 0) return false; }
  if(f.p){
    const P = PARTS.find(x => x[0] === f.p); if(!p || !P) return false;
    const inP = x => { const m = mins(x); return m >= P[2] && m < P[3]; };
    const ok = f.d ? inP(norm(timesOf(p)[f.d]) || norm(p.time || p.classTime || "")) : classTimes(p).some(inP);
    if(!ok) return false;
  }
  return true;
}
function addSelects(){
  const st = $("filterStatus"); if(!st || $("filterTeacher")) return;
  st.insertAdjacentHTML("afterend",
    '<select id="filterTeacher" aria-label="Teacher"><option value="">All teachers</option></select>' +
    '<select id="filterDay" aria-label="Day of the week"><option value="">Any day</option>' + WEEK.map(d => `<option value="${d}">${DAY_NAME[d]}</option>`).join("") + '</select>' +
    '<select id="filterTime" aria-label="Time of day"><option value="">Any time</option>' + PARTS.map(x => `<option value="${x[0]}">${esc(x[1])}</option>`).join("") + '</select>');
  ["filterTeacher", "filterDay", "filterTime"].forEach(id => $(id).addEventListener("change", () => { if(typeof applyView === "function") applyView(); }));
  fillTeachers();
}
/* the teachers who have at least one class sheet (an admin with classes too) */
function fillTeachers(){
  const sel = $("filterTeacher"), api = A(); if(!sel || !api || !api.TA || !api.TA.loaded) return;
  const list = typeof classes !== "undefined" ? classes : [];
  const ids = {}; let none = 0;
  list.forEach(c => { const p = planOf(c); if(p && p.teacherId) ids[p.teacherId] = (ids[p.teacherId] || 0) + 1; else none++; });
  const ts = (api.TA.teachers || []).filter(t => ids[t.id]).sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
  const v = sel.value;
  const html = '<option value="">All teachers</option>' + ts.map(t => `<option value="${esc(t.id)}">${esc(t.name)}${String(t.kind || "") === "admin" ? " · Admin" : ""} (${ids[t.id]})</option>`).join("") +
               (none ? `<option value="_none">No teacher (${none})</option>` : "");
  if(sel._h !== html){ sel._h = html; sel.innerHTML = html; sel.value = v; if(sel.value !== v) sel.value = ""; }
}
/* the list: the page's own filters first, then these */
if(typeof renderList === "function" && !renderList._p5){
  const rl0 = renderList;
  const rl = function(items){
    const f = F(), on = f.t || f.d || f.p;
    return rl0.call(this, on && Array.isArray(items) ? items.filter(c => keep(c, f)) : items);
  };
  rl._p5 = true;
  window.renderList = rl; try{ renderList = rl; }catch(e){}
}
if(typeof updateFilterCount === "function" && !updateFilterCount._p5){
  const uf0 = updateFilterCount;
  const uf = function(){
    const r = uf0.apply(this, arguments);
    const n = ["filterCourse", "filterStatus", "filterMonth", "filterYear"].filter(id => $(id) && $(id).value !== "").length + extraOn();
    const b = $("filterCount"); if(b){ b.textContent = n; b.hidden = n === 0; }
    const t = $("filterToggle"); if(t) t.setAttribute("aria-label", n ? `Filters and sort, ${n} on` : "Filters and sort");
    return r;
  };
  uf._p5 = true;
  window.updateFilterCount = uf; try{ updateFilterCount = uf; }catch(e){}
}
/* the teacher list follows the data (teachers load after the class sheets) */
addSelects();
const ft = $("filterToggle"); if(ft) ft.addEventListener("click", fillTeachers);
setInterval(fillTeachers, 5000);
setTimeout(fillTeachers, 1500);
const sty = document.createElement("style"); sty.id = "p5Css";
sty.textContent = ".list-wrap .filters #filterTeacher{grid-column:1 / -1}";
document.head.appendChild(sty);

/* =================================================================
   H5 · THE ATTENDANCE OPENS AT ONCE, NEVER WHITE
   ================================================================= */
const ATT_URL = "/portal/demo/attendance/";
const sty2 = document.createElement("style"); sty2.id = "p5AttCss";
sty2.textContent =
  "#attFrameBox{background:#0A1F16}" +
  "#attFrameBox iframe{background:#0A1F16 !important;opacity:0;transition:opacity .28s ease}" +
  "#attFrameBox.p5-ready iframe{opacity:1}" +
  "#attFrameBox::before{content:'';position:absolute;inset:0;z-index:1;pointer-events:none;transition:opacity .3s ease;" +
    "background:linear-gradient(#0A1F16 0 64px,transparent 64px)," +
    "linear-gradient(90deg,transparent 0,rgba(143,211,174,.06) 40%,rgba(143,211,174,.12) 50%,rgba(143,211,174,.06) 60%,transparent 100%) 0 0/200% 100% no-repeat," +
    "repeating-linear-gradient(180deg,transparent 0 84px,rgba(231,240,233,.06) 84px 140px,transparent 140px 152px),#0E2A1D;" +
    "background-position:0 0,-100% 0,0 0,0 0;animation:p5Sk 1.25s ease-in-out infinite}" +
  "#attFrameBox.p5-ready::before{opacity:0;animation:none}" +
  "@keyframes p5Sk{to{background-position:0 0,100% 0,0 0,0 0}}" +
  "@media (prefers-reduced-motion:reduce){#attFrameBox::before{animation:none}#attFrameBox iframe{transition:none}}";
document.head.appendChild(sty2);
/* the frame is ready once the attendance has drawn its first view */
function watchReady(fr){
  if(!fr || fr._p5) return; fr._p5 = true;
  const box = $("attFrameBox");
  let tries = 0;
  const check = () => {
    let ok = false;
    try{ const d = fr.contentDocument; const v = d && d.getElementById("view"); ok = !!(v && v.querySelector(".ax-stage, .ax-top, .empty, .adm-block, .page-title")) || !!(d && d.querySelector(".adm-block")); }catch(e){ ok = true; }
    if(ok || ++tries > 80){ if(box) box.classList.add("p5-ready"); return; }
    setTimeout(check, 150);
  };
  fr.addEventListener("load", () => setTimeout(check, 60));
  check();
}
new MutationObserver(() => { const fr = $("attFrame"); if(fr) watchReady(fr); else { const box = $("attFrameBox"); if(box) box.classList.remove("p5-ready"); } })
  .observe(document.body, { childList: true, subtree: true });
/* load it quietly once the page has settled — the same frame the button opens (teachers-admin looks for #attFrame) */
function slow(){
  const c = navigator.connection || {};
  return !!(c.saveData || /(^|-)2g$/.test(c.effectiveType || "") || (navigator.deviceMemory || 8) <= 2 || (navigator.hardwareConcurrency || 8) <= 2 ||
            document.documentElement.classList.contains("mq-lite") || document.documentElement.classList.contains("gl-lite"));
}
function preload(){
  if(slow() || document.hidden || $("attFrame")) return;
  const box = $("attFrameBox"), o = $("attOverlay"); if(!box || !o || !o.hidden) return;
  const api = A(); if(!api || !api.TA || !api.TA.loaded) return;
  const fr = document.createElement("iframe");
  fr.id = "attFrame"; fr.title = "Attendance"; fr.src = new URL(ATT_URL, location.origin).toString(); fr.dataset.src = ATT_URL;
  fr.setAttribute("allow", "clipboard-write");
  fr.addEventListener("load", () => {
    fr.dataset.ready = "1";
    /* hidden: no refreshing in the background until it is opened (teachers-admin resumes it) */
    setTimeout(() => { const ov = $("attOverlay"); if(ov && ov.hidden && api.attQuiet) api.attQuiet("pause"); }, 2500);
  });
  box.appendChild(fr);
  watchReady(fr);
}
function later(){
  const go = () => setTimeout(() => { if("requestIdleCallback" in window) requestIdleCallback(preload, { timeout: 4000 }); else preload(); }, 6000);
  if(document.readyState === "complete") go(); else addEventListener("load", go, { once: true });
}
later();
/* =================================================================
   v2 · THE CHECK LIST, PERMANENTLY UNDER THE +
   ================================================================= */
function dockCk(){
  const b = $("p3CkBtn"), bar = document.querySelector(".ws-bar"); if(!b || !bar) return;
  if(b.parentNode !== bar){ bar.appendChild(b); b.classList.add("p5-ckdock"); }
  const plus = [...bar.querySelectorAll(".btn-new")].find(x => !x.hidden && x.offsetWidth);
  const w = plus ? plus.offsetWidth : 56, gap = parseFloat(getComputedStyle(bar).marginBottom) || 16;
  const st = document.documentElement.style;
  if(st.getPropertyValue("--p5ckw") !== w + "px") st.setProperty("--p5ckw", w + "px");
  if(st.getPropertyValue("--p5ckg") !== gap + "px") st.setProperty("--p5ckg", gap + "px");
}
let dq = 0;
new MutationObserver(() => { if(!dq) dq = requestAnimationFrame(() => { dq = 0; dockCk(); }); }).observe(document.body, { childList: true, subtree: true });
addEventListener("resize", dockCk);
dockCk();
const sty3 = document.createElement("style"); sty3.id = "p5CkCss";
sty3.textContent =
  ".ws-bar{position:relative}" +
  ".ws-bar #p3CkBtn.p5-ckdock{position:absolute;right:0;top:calc(100% + var(--p5ckg,16px));width:var(--p5ckw,56px);min-width:0;height:46px;margin:0;padding:0;" +
    "border-radius:16px;display:grid;place-items:center;background:rgba(228,201,135,.08);border:1px solid rgba(228,201,135,.32);color:#e4c987;" +
    "box-shadow:0 8px 20px -12px rgba(0,0,0,.6),0 0 16px -10px rgba(228,201,135,.5);z-index:2}" +
  ".ws-bar #p3CkBtn.p5-ckdock .mq3-i{width:21px;height:21px}" +
  ".ws-bar #p3CkBtn.p5-ckdock.has{background:rgba(228,201,135,.14);border-color:rgba(228,201,135,.55)}" +
  /* the first row of each list leaves room beside it */
  "#wsIndividual .fs-chips{margin-right:calc(var(--p5ckw,56px) + 10px) !important;min-height:46px;box-sizing:border-box}" +
  "#wsBatch .bx > :first-child{margin-right:calc(var(--p5ckw,56px) + 10px)}" +
  "#wsBatch .bx > .bx-load:first-child,#wsBatch .bx > .bx-empty:first-child{margin-right:0;padding-top:56px}" +
  "#wsTeachers .ta-line{min-height:46px;display:flex;align-items:center;flex-wrap:wrap;margin-right:calc(var(--p5ckw,56px) + 10px)}";
document.head.appendChild(sty3);
window.MQ_P5 = { filters: F, keep: keep, preload: preload, dock: dockCk };
})();
