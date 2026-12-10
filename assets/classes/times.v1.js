/* =================================================================
   times.v1.js — A CLASS'S TIME ON EACH DAY (Demo admin class sheet, 2026-12-10)
   A class has one time ("time": "19:00") and, when a day is different, "times": { "Fri": "19:30" }.
   Mon · Wed · Fri at 7:00 PM, Friday at 7:30 PM  →  time "19:00", times { Fri: "19:30" }.
   Every page asks here for the time of a day, so Live, the teacher page, the attendance and the student
   profile all read it the same way. India time, like every class time.
     MQTimes.on(plan, "2026-12-11")   the time that day ("19:30")
     MQTimes.at(plan, "Fri")          the time on that weekday
     MQTimes.extra(plan)              [["Fri","19:30"]] — the days that differ
     MQTimes.label(plan)              "7:00 PM · Fri 7:30 PM"
     MQTimes.clean(times, days, time) only real differences on class days
     MQTimes.editor(days, time, times, open) / MQTimes.read(box, time)   the small editor under a time box
   Loaded by portal/demo/classes, portal/demo/teacher and portal/demo/attendance.
   PUBLISHED FILES ARE IMMUTABLE — create times.v2.js to change this.
   ================================================================= */
(function(){
"use strict";
if(window.MQTimes) return;
const WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const ORDER = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const OK = t => /^\d{2}:\d{2}$/.test(String(t || ""));
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function norm(t){ const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || "").trim()); return m ? m[1].padStart(2, "0") + ":" + m[2] : ""; }
function dayOf(ds){ const d = new Date(String(ds || "").slice(0, 10) + "T00:00:00Z"); return isNaN(d) ? "" : WEEK[d.getUTCDay()]; }
function daysOf(p){ const d = p && p.days; return Array.isArray(d) ? d.filter(x => ORDER.indexOf(x) >= 0) : String(d || "").split(/[^A-Za-z]+/).filter(x => ORDER.indexOf(x) >= 0); }
function base(p){ return norm(p && (p.time || p.classTime || "")); }
function timesOf(p){ const t = p && p.times; if(!t) return {}; if(typeof t === "string"){ try{ return JSON.parse(t) || {}; }catch(e){ return {}; } } return typeof t === "object" ? t : {}; }
function at(p, day){ const t = norm(timesOf(p)[day]); return t || base(p); }
function on(p, ds){ return at(p, dayOf(ds)); }
function extra(p){
  const b = base(p), t = timesOf(p), ds = daysOf(p);
  return ORDER.filter(d => (!ds.length || ds.indexOf(d) >= 0) && norm(t[d]) && norm(t[d]) !== b).map(d => [d, norm(t[d])]);
}
function fmt(t){
  t = norm(t); if(!t) return "";
  if(typeof window.formatTime === "function"){ try{ const x = window.formatTime(t); if(x) return x; }catch(e){} }
  let h = +t.slice(0, 2); const m = t.slice(3), ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12;
  return h + ":" + m + " " + ap;
}
function label(p, short){
  const b = base(p), x = extra(p);
  if(!b && !x.length) return "";
  return (b ? fmt(b) : "") + x.map(e => " · " + (short ? e[0].slice(0, 2) : e[0]) + " " + fmt(e[1])).join("");
}
function clean(times, days, b){
  const out = {}, ds = Array.isArray(days) ? days : null; b = norm(b);
  Object.keys(times || {}).forEach(d => { const t = norm(times[d]); if(ORDER.indexOf(d) >= 0 && t && t !== b && (!ds || ds.indexOf(d) >= 0)) out[d] = t; });
  return out;
}
/* ---- the small editor: "Another time on some days" under a time box ---- */
function editor(days, b, times, open){
  const ds = (days || []).slice().sort((x, y) => ORDER.indexOf(x) - ORDER.indexOf(y)), t = clean(times, ds, b), n = Object.keys(t).length;
  if(ds.length < 2) return `<div class="mqt-ed" data-mqt hidden></div>`;
  const isOpen = open || n > 0;
  return `<div class="mqt-ed${isOpen ? " open" : ""}" data-mqt data-base="${esc(norm(b))}">
    <button type="button" class="mqt-tg" data-mqt-tg aria-expanded="${isOpen}">${n ? `Another time on ${n} day${n > 1 ? "s" : ""}` : "Another time on some days?"}<i aria-hidden="true">▾</i></button>
    <div class="mqt-rows">${ds.map(d => { const v = t[d] || norm(b); return `<label class="mqt-r${t[d] ? " diff" : ""}"><span>${d}</span><input type="time" step="300" data-mqt-day="${d}" value="${esc(v)}" aria-label="${d} time"></label>`; }).join("")}</div>
    <small class="mqt-h">Change a day only when it is not ${b ? esc(fmt(b)) : "the class time"}.</small></div>`;
}
function read(box, b){
  const out = {}; b = norm(b);
  if(!box) return out;
  box.querySelectorAll("[data-mqt-day]").forEach(i => { const t = norm(i.value); if(t && t !== b) out[i.dataset.mqtDay] = t; });
  return out;
}
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-mqt-tg]"); if(!b) return;
  ev.preventDefault();
  const ed = b.closest("[data-mqt]"); if(!ed) return;
  const on2 = !ed.classList.contains("open"); ed.classList.toggle("open", on2); b.setAttribute("aria-expanded", on2);
  if(on2){ const i = ed.querySelector("[data-mqt-day]"); if(i && !("ontouchstart" in window)) i.focus({ preventScroll: true }); }
});
document.addEventListener("input", ev => {
  const i = ev.target; if(!i.dataset || !i.dataset.mqtDay) return;
  const r = i.closest(".mqt-r"), ed = i.closest("[data-mqt]"); if(!r || !ed) return;
  const b = norm(ed.dataset.base || "");
  r.classList.toggle("diff", !!norm(i.value) && norm(i.value) !== b);
});
(function(){
  if(document.getElementById("mqtCss")) return;
  const st = document.createElement("style"); st.id = "mqtCss";
  st.textContent = ".mqt-ed{margin:-2px 0 12px}.mqt-ed[hidden]{display:none}" +
    ".mqt-tg{display:inline-flex;align-items:center;gap:6px;padding:6px 2px;border:0;background:none;cursor:pointer;font:inherit;font-size:12.5px;font-weight:700;color:#e4c987}" +
    ".mqt-tg i{font-style:normal;font-size:10px;transition:transform .2s}.mqt-ed.open .mqt-tg i{transform:rotate(180deg)}" +
    ".mqt-rows,.mqt-h{display:none}.mqt-ed.open .mqt-rows{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;margin-top:4px}" +
    ".mqt-ed.open .mqt-h{display:block;margin-top:6px;font-size:11px;opacity:.6}" +
    ".mqt-r{display:flex;align-items:center;gap:6px;padding:4px 4px 4px 10px;border-radius:12px;background:rgba(3,27,19,.45);border:1px solid rgba(250,246,238,.14);transition:border-color .2s,background .2s}" +
    ".mqt-r span{flex:none;width:30px;font-size:12px;font-weight:800;color:rgba(250,246,238,.75)}" +
    ".mqt-r input{flex:1;min-width:0;height:34px;padding:0 6px;border:0;border-radius:8px;background:transparent;color:inherit;font:inherit;font-size:13.5px;color-scheme:dark}" +
    ".mqt-r.diff{border-color:rgba(228,201,135,.6);background:rgba(228,201,135,.1)}.mqt-r.diff span{color:#e4c987}" +
    ".mqt-tag{display:inline-block;margin-left:4px;padding:1px 7px;border-radius:999px;font-size:10.5px;font-weight:800;color:#e4c987;background:rgba(228,201,135,.12);white-space:nowrap}";
  document.head.appendChild(st);
})();
window.MQTimes = { DAYS: ORDER, norm, dayOf, at, on, extra, label, fmt, clean, editor, read, timesOf };
})();
