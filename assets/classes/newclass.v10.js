/* newclass.v10.js — the demo admin class sheet makes a class in ONE window, ONE save.
   v10 = v9 + (2026-12-11): CLASSES START in the Calendar step. The first class day can be set right where the
   calendar is made — Today, Tomorrow, the next class days, or any date. It is the same date as the joining date
   (the class starts that day, the calendar runs from it, the attendance opens from it, and the fee is due on that
   day of the month); the Class step and the Calendar step both show it and both can change it.
   v9 = v8 + (2026-12-10):
   · an EXISTING student — a batch student too — gets an individual class with the SAME ID: "Already a student?
     Find" in the student box (name, MQ ID or phone), and "Start an individual class" on a batch student's sheet
     (Batch → student). No new MQ number is used; the batch place stays as it is.
   · COURSES come only from Settings → Courses (the names there, switched on) — nothing is added on the side.
   · ANOTHER TIME ON SOME DAYS (times.v1.js): under Class time, e.g. Mon · Wed · Fri at 7:00 PM, Friday 7:30 PM.
     Saved with the class as "times"; who is free follows each day's time.
   v8 = v7 + Settings (csettings.v1.js, 2026-12-09): a new class sheet starts with chat and student sign-in
   on or off as Settings say; the form starts with Settings' calendar days and class minutes.
   v7 = v6 + one student, one class, one form (2026-12-06):
   · STUDENT: the new student's name, WhatsApp and date of birth straight away — no search through a
     student list first (that was the Academic Service way). "Real / Test" stays as a small switch.
     A class opened for a student from the attendance still comes with that student.
   · Dropdowns instead of chip walls: language, minutes, and the TEACHER — grouped "Free at 7:00 PM",
     "Free time not set", "Busy then"; "Teacher later" is the second choice. Joining date is one date box.
   · CALENDAR: 36 days by default (30 · 36 · 40 or any 1–40), from the joining day — the fee is due on
     that day each month and each student is renewed on their own (focus.v1.js). "Till month end" and
     the month's calendars for every class are gone (the demo attendance has no month set-up: att-focus.v1.js).
   · Sign-in and chat: as Settings say (v8) — switched per student in the Class tab after that.
   v6: the demo stands on its own (clsdemo-standalone-v1.sql) · teacher filter · teacher later · no Meet link needed.
   v5: test students (TEST-001 …, TPL… classes), one student editor (clsdemo_student_edit).
   Save: student (next MQ number) → class (next IPL) → class sheet + share link → first calendar (when there
   is a Meet link). A step that fails can be tried again: nothing is made twice.
   Also here: Remove a class made by mistake, Remove all test students, the Details editor.
   PUBLISHED FILES ARE IMMUTABLE — create newclass.v11.js to change this. */
(function(){
"use strict";

const WK = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const FULL = { Mon:"Monday", Tue:"Tuesday", Wed:"Wednesday", Thu:"Thursday", Fri:"Friday", Sat:"Saturday", Sun:"Sunday" };
const DOW = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const MINS = [30, 40, 45, 50, 60];
const PRESETS = [["Mon – Sat", ["Mon","Tue","Wed","Thu","Fri","Sat"]], ["Mon – Fri", ["Mon","Tue","Wed","Thu","Fri"]],
                 ["Mon · Wed · Fri", ["Mon","Wed","Fri"]], ["Tue · Thu · Sat", ["Tue","Thu","Sat"]]];
const RM = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
const $ = id => document.getElementById(id);
const A = window.TA_API;
if(!A){ console.error("newclass.v10.js needs teachers-admin first"); return; }
const { TA, taLoad, sheetsOf, sameCourse, studentPhone, reloadAs, clsAfterLoad, paintWorkspace, attQuiet, siLoad,
        planOfSheet, planRunning, planDays, dayName, snack } = A;
const EXTRA_COURSES = ["Hifz", "Madrasa Individual", "Tarteel Base"];
const MAXCAL = 40, CAL_DEFAULT = 36;
/* v8 · Settings (csettings.v1.js) */
const SET = () => (window.MQ_CSET && window.MQ_CSET.v) || {};
const setCal = () => { const n = Math.round(+SET().calDays); return n >= 1 && n <= MAXCAL ? n : CAL_DEFAULT; };
const setMin = () => { const n = Math.round(+SET().minutes); return n >= 15 && n <= 180 ? n : 45; };
const LANGS = ["Malayalam", "English", "Tamil", "Urdu", "Kannada", "Hindi", "Arabic"];
const tLangs = t => (t && Array.isArray(t.languages) ? t.languages : []);
const PEND = [["email", "Email"], ["gender", "Gender"], ["guardian", "Parent / guardian"], ["address", "Address"], ["dob", "Date of birth"]];
const esc = s => escapeHtml(s == null ? "" : String(s));
const digitsOf = v => String(v || "").replace(/\D/g, "");
const pad2 = n => String(n).padStart(2, "0");

/* ---- dates: always India time ---- */
function todayIST(){ return istTodayISO(); }
function addD(ds, n){ const d = new Date(ds + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function dowOf(ds){ return DOW[new Date(ds + "T00:00:00Z").getUTCDay()]; }
function monthEnd(ds){ const [y, m] = ds.split("-").map(Number); return y + "-" + pad2(m) + "-" + pad2(new Date(Date.UTC(y, m, 0)).getUTCDate()); }
function span(a, b){ return Math.round((Date.parse(b) - Date.parse(a)) / 864e5) + 1; }
function fmt(ds, withYear){ try{ return new Date(ds + "T00:00:00Z").toLocaleDateString("en-IN", Object.assign({ weekday:"short", day:"numeric", month:"short", timeZone:"UTC" }, withYear ? { year:"numeric" } : {})); }catch(x){ return ds; } }
function monthName(ds){ return MONTHS[+ds.slice(5, 7) - 1]; }
function monthLbl(m){ return MONTHS[+m.slice(5, 7) - 1] + " " + m.slice(0, 4); }
function shiftM(m, n){ let [y, mo] = m.split("-").map(Number); mo += n; while(mo > 12){ mo -= 12; y++; } while(mo < 1){ mo += 12; y--; } return y + "-" + pad2(mo); }
function nextMonday(ds){ let d = addD(ds, 1); while(dowOf(d) !== "Mon") d = addD(d, 1); return d; }
function reqId(){ try{ return crypto.randomUUID(); }catch(x){ return "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); } }
function offOf(days){ return WK.filter(d => days.indexOf(d) < 0).map(d => FULL[d]); }
function toMinutes(t){ const m = /^(\d{1,2}):(\d{2})$/.exec(t || ""); return m ? +m[1] * 60 + +m[2] : null; }
function initialsOf(n){ return String(n || "?").split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join("").toUpperCase(); }
function cleanLink(v){
  v = String(v || "").trim(); if(!v) return "";
  if(!/^https?:\/\//i.test(v) && /^[\w-]+(\.[\w-]+)+(\/|$)/.test(v)) v = "https://" + v;
  return v;
}
function linkOk(v){ return /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(v); }

/* ---- the state of the window ---- */
let S = null;
function fresh(pre){
  return { step: 1, dir: 1, q: "", tq: "", student: null, newSt: { name: "", wa: "", cc: "91", dob: "", test: false }, teacherId: "", course: "", days: [], time: "", times: {}, timesOpen: false, dur: setMin(),
    lang: (pre && pre.lang) || "Malayalam", only: false, join: todayIST(), links: [""], len: "n", lenN: setCal(), group: "", req: reqId(), made: {}, busy: false, fail: null, bad: {},
    fromAtt: !!(pre && pre.fromAtt), mode: "new", later: false, flt: false, fLang: "", fTime: "", fFree: false };
}

/* ---- data from the page (teachers-admin) ---- */
function students(){ return Object.values(TA.students || {}).filter(s => s && s.id && !s._gone); }
function teachers(){ return (TA.teachers || []).filter(t => (t.status || "Active") === "Active" && !t._gone); }
function sheetCourses(){ return (typeof courses !== "undefined" ? courses : []).filter(c => c.active).map(c => c.name); }
function courseRank(c){ const n = String(c).toLowerCase(); return /hifz|hifdh/.test(n) ? 0 : /madras+a/.test(n) ? 1 : /tart?eel/.test(n) ? 2 : 3; }
function courseList(){ const l = sheetCourses();          /* v9: only Settings → Courses */
  return l.map((c, i) => [c, i]).sort((a, b) => courseRank(a[0]) - courseRank(b[0]) || a[1] - b[1]).map(x => x[0]); }
/* a course the class sheet does not have yet joins its Courses (the sheet's subjects hang off it) */
async function ensureCourse(name){
  if(sheetCourses().some(c => c === name)) return;
  const all = typeof courses !== "undefined" ? courses : [];
  const off = all.find(c => c.name === name);
  const out = await saveCourseApi({ courseId: off ? off.courseId : "", name: name, subjects: off ? (off.subjects || []) : [], active: true }).catch(() => null);
  if(out && out.result === "success" && typeof loadCourses === "function") await loadCourses();
}
/* one class sheet per student (any status) */
function demoSheet(id){ return sheetsOf(String(id || "").toUpperCase())[0] || null; }
function liveOf(){ return []; }
function pendingOf(st){ return st ? PEND.filter(([k]) => !String(st[k] || "").trim()) : []; }
function isTest(st){ return !!(st && (st.test || st.testStudent || /^TEST-/i.test(String(st.id || "")))); }
/* the test students: the next number, how many there are (from the server, on open) */
const TS = { next: "", n: 0, at: 0 };
async function loadTests(force){
  if(!force && Date.now() - TS.at < 30000) return;
  const out = await mqAdminFn("test_students", { action: "list" }).catch(() => null);
  if(out && out.result === "success"){ TS.next = out.next || ""; TS.n = (out.students || []).length; TS.at = Date.now(); TS.missing = false; }
  else if(out && out.missing) TS.missing = true;
}
function phoneOf(st){ return studentPhone(st); }
function busyAt(tid){
  /* the teacher's running classes that meet on the same day at an overlapping time */
  if(toMinutes(S.time) === null || !S.days.length) return null;
  const ds = S.join;
  for(const p of (TA.plans || [])){
    if(p.teacherId !== tid || !planRunning(p, ds)) continue;
    for(const d of S.days){                                     /* v9: each day at its own time, both classes */
      if(!(p.days || []).some(x => dayName(x) === d)) continue;
      const a = toMinutes((S.times || {})[d] || S.time), x = toMinutes(dayTime(p, d)); if(a === null || x === null) continue;
      if(x < a + (+S.dur || 45) && a < x + (+p.duration || 45)) return Object.assign({}, p, { time: dayTime(p, d) });
    }
  }
  return null;
}

/* =================================================================
   WINDOW
   ================================================================= */
function ensure(){
  if($("ncModal")) return;
  const d = document.createElement("div");
  d.className = "modal-backdrop nc-back"; d.id = "ncModal";
  d.innerHTML = `<div class="modal nc" role="dialog" aria-modal="true" aria-labelledby="ncTitle">
    <span class="nc-grab" aria-hidden="true"></span>
    <div class="modal-head nc-head">
      <h3 id="ncTitle">New <span class="accent">class</span></h3>
      <ol class="nc-steps" id="ncSteps" aria-label="Steps">
        <li data-s="1"><i>1</i><span>Class</span></li><li data-s="2"><i>2</i><span>Calendar</span></li><li data-s="3"><i>✓</i><span>Done</span></li>
      </ol>
      <div class="nc-bar" aria-hidden="true"><b id="ncBar"></b></div>
    </div>
    <div class="modal-body nc-body" id="ncBody"></div>
    <div class="modal-foot nc-foot" id="ncFoot"></div></div>`;
  document.body.appendChild(d);
  d.addEventListener("click", ev => { if(ev.target === d && !S.busy) close(); });
  d.addEventListener("click", onClick);
  d.addEventListener("input", onInput);
  d.addEventListener("change", onInput);
  d.addEventListener("keydown", ev => {
    if(ev.key === "Enter" && ev.target.matches("#ncFind") ){ ev.preventDefault(); const f = d.querySelector(".nc-res button"); if(f) f.click(); }
    if(ev.key === "Enter" && ev.target.matches("#ncTFind")){ ev.preventDefault(); const f = d.querySelector(".nc-tlist button:not([disabled])"); if(f) f.click(); }
    if((ev.key === "Enter" || ev.key === " ") && ev.target.matches("#ncSteps li.go")){ ev.preventDefault(); ev.target.click(); }
  });
}
function close(){ closeModal("ncModal"); }

async function open(pre){
  if(!TA.loaded){ toast("Loading the students and teachers…"); await taLoad(); }
  if(!TA.loaded){ toast(TA.error || "Could not read the students and teachers", true); return; }
  ensure();
  S = fresh(pre);
  loadTests(false).then(() => { if(S && S.step === 1 && $("ncModal").classList.contains("show")){ const r = $("ncRes"); if(r) r.innerHTML = results(); if(S.newSt && S.newSt.test) repaintPart("#ncStu", studentBox()); } });
  if(pre && pre.studentId){ const st = (TA.students || {})[pre.studentId]; if(st) pickStudent(st.id, true); }
  paint(true);
  openModal("ncModal");
  setTimeout(() => { const f = $("ncNName"); if(f && !S.student && !f.value) f.focus({ preventScroll: true }); }, 320);
}
/* v9 styles: the "Find" link under the new student's form */
(function(){ if($("ncv9css")) return; const st = document.createElement("style"); st.id = "ncv9css";
  st.textContent = ".nc-findst{display:block;width:100%;margin:10px 0 0;padding:10px 12px;text-align:left;border-radius:12px;font-size:12.5px;font-weight:600;" +
    "color:var(--cream-dim,#d9d2c3);background:rgba(250,246,238,.04);border:1px dashed rgba(228,201,135,.32)}.nc-findst b{color:var(--gold-light,#e4c987);font-weight:800}" +
    ".nc-bxind .bx-acts{margin-top:8px}" +
    /* v10: Classes start */
    ".nc-start{display:flex;flex-direction:column;gap:8px}" +
    ".nc-sdate{display:flex;align-items:center;gap:8px;align-self:flex-start;padding:4px 4px 4px 12px;border-radius:12px;background:var(--nc-soft,rgba(250,246,238,.04));" +
      "border:1.5px solid var(--nc-line,rgba(250,246,238,.12));transition:border-color .2s,box-shadow .2s}" +
    ".nc-sdate.on{border-color:var(--gold,#c9a96e);box-shadow:0 0 0 3px rgba(201,169,110,.12)}" +
    ".nc-sdate span{font-size:11.5px;font-weight:700;color:var(--cream-faint,#a9a291);white-space:nowrap}" +
    ".nc-sdate .nc-in{min-height:36px;padding:4px 8px;border:0;background:transparent;font-weight:700}" +
    "#ncStart .nc-sub b{color:var(--gold-light,#e4c987);font-weight:800}";
  document.head.appendChild(st); })();
/* v9: a batch student's sheet (batches.v4.js, #bxStu) gets "Start an individual class" — same ID */
(function(){
  const card = sid => {
    const sh = demoSheet(sid);
    return `<div class="bx-card nc-bxind"><h4>Individual class</h4>` + (sh
      ? `<p class="bx-help">Has an individual class sheet: <b>${esc(sh["Course"] || "class")}</b>${(sh["Status"] || "Active") !== "Active" ? " (off)" : ""}.</p>`
      : `<p class="bx-help">Same student, same ID (${esc(sid)}) — a one-to-one class beside the batch.</p>
         <div class="bx-acts"><button type="button" class="bx-mini gold" data-ncbx="${esc(sid)}">Start an individual class</button></div>`) + `</div>`;
  };
  const dress = () => {
    const box = $("bxStu"); if(!box) return;
    const pane = box.querySelector(".bx-body .bx-pane"), sm = box.querySelector(".bx-hd .bx-ht small");
    if(!pane || !sm || pane.querySelector(".nc-bxind")) return;
    const sid = String(sm.textContent || "").split("·")[0].trim().toUpperCase();
    if(!/^[A-Z]+-?\d+$/.test(sid) || /^TEST-/.test(sid)) return;
    pane.insertAdjacentHTML("beforeend", card(sid));
  };
  new MutationObserver(() => dress()).observe(document.body, { childList: true, subtree: true });
  document.addEventListener("click", async ev => {
    const b = ev.target.closest && ev.target.closest("[data-ncbx]"); if(!b || b.disabled) return;
    ev.preventDefault();
    const sid = b.dataset.ncbx;
    if(!(TA.students || {})[sid]){ b.disabled = true; b.textContent = "One moment…"; await taLoad(true).catch(() => null); }   /* a student added a moment ago */
    if(!(TA.students || {})[sid]){ b.disabled = false; b.textContent = "Start an individual class"; toast("This student is not in the list yet — reload the page", true); return; }
    const x = document.querySelector('#bxStu [data-x="close"]');
    if(x) x.click();
    setTimeout(() => open({ studentId: sid }), 220);
  });
})();
window.NC = { open: open, monthCalendars: () => toast("Calendars are renewed per student now — open the student and tap Renew"), removeClass: removeClass, fill: fillOpen, editStudent: fillOpen, removeAllTests: removeAllTests };
window.CLS_NEW = function(){ open(null); };

/* ---- painting ---- */
function paint(first){
  const body = $("ncBody");
  body.innerHTML = '<div class="nc-pane ' + (first ? "" : S.dir > 0 ? "in-r" : "in-l") + '">' +
    (S.step === 1 ? pane1() : S.step === 2 ? pane2() : pane3()) + '</div>';
  $("ncFoot").innerHTML = foot();
  document.querySelectorAll("#ncSteps li").forEach(li => {
    const n = +li.dataset.s;
    li.classList.toggle("on", n === S.step); li.classList.toggle("done", n < S.step || (n === 3 && !!S.made.done));
    /* the steps go back: Class from the Calendar step (not while saving or after) */
    const back = S.step === 2 && n === 1;
    li.classList.toggle("go", back);
    if(back){ li.setAttribute("role", "button"); li.tabIndex = 0; li.dataset.nc = "back"; li.setAttribute("aria-label", "Back to the class"); }
    else { li.removeAttribute("role"); li.removeAttribute("tabindex"); delete li.dataset.nc; li.removeAttribute("aria-label"); }
  });
  $("ncTitle").innerHTML = 'New <span class="accent">class</span>';
  $("ncBar").style.width = (S.step === 1 ? 33 : S.step === 2 ? 66 : 100) + "%";
  if(!first){ const m = document.querySelector("#ncModal .modal"); if(m) m.scrollTop = 0; body.scrollTop = 0; }
}
function repaintPart(sel, html){ const el = document.querySelector(sel); if(el) el.outerHTML = html; }

/* ---------- part 1: the class ---------- */
function pane1(){
  return `<p class="nc-lead">Who, which course, which days — the teacher can wait.</p>
    ${studentBox()}
    ${courseBox()}
    <div class="nc-f"><label for="ncLangSel">Class language</label><div class="nc-sel"><select class="nc-in" id="ncLangSel">${LANGS.map(l =>
      `<option${S.lang === l ? " selected" : ""}>${l}</option>`).join("")}</select><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></div></div>
    ${daysBox()}
    <div class="nc-row2">
      <div class="nc-f"><label for="ncTime">Class time <small>IST</small></label>
        <input type="time" id="ncTime" class="nc-in" value="${esc(S.time)}" step="300" />
        <span class="nc-sub" id="ncTimeTxt">${S.time ? esc(formatTime(S.time)) + " India time" : "&nbsp;"}</span>${errLine("time")}</div>
      <div class="nc-f"><label>Minutes</label>${minsBox()}</div>
    </div>
    ${timesBox()}
    ${teacherBox()}
    ${joinBox()}`;
}
/* v9: another time on some days */
function timesBox(){ return `<div id="ncTimes">${window.MQTimes ? MQTimes.editor(S.days, S.time, S.times, S.timesOpen) : ""}</div>`; }
function repaintTimes(){ if(window.MQTimes) repaintPart("#ncTimes", timesBox()); }
function dayTime(p, d){ return window.MQTimes ? MQTimes.at(p, d) : p.time; }
/* the course: one list, Hifz · Madrasa · Tarteel first */
function courseBox(){
  const l = courseList();
  return `<div class="nc-f" id="ncCourse"><label for="ncCourseSel">Course</label>
    ${l.length ? `<div class="nc-sel"><select class="nc-in" id="ncCourseSel">
      <option value=""${S.course ? "" : " selected"} disabled>Choose the course</option>
      ${l.map(c => `<option value="${esc(c)}"${S.course === c ? " selected" : ""}>${esc(c)}</option>`).join("")}</select>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></div>` : '<span class="nc-hint">No courses yet — add one in the menu → Courses.</span>'}${errLine("course")}</div>`;
}
function errLine(k){ return S.bad[k] ? `<span class="nc-err" role="alert">${esc(S.bad[k])}</span>` : ""; }

function studentBox(){
  if(S.student){
    const st = S.student;
    return `<div class="nc-f" id="ncStu"><label>Student</label><div class="nc-pick">
      <span class="nc-av">${esc(initialsOf(st.name))}</span><span class="nc-pm"><b>${esc(st.name)}</b><small>${esc(st.id)}${phoneOf(st) ? " · " + esc(phoneOf(st)) : ""}</small></span>${isTest(st) ? '<em class="nc-tag t">Test ID</em>' : ""}
      <button type="button" class="nc-x" data-nc="unstudent" aria-label="Change the student">Change</button></div></div>`;
  }
  if(S.newSt){
    const n = S.newSt, dup = n.test ? null : dupOf(n);
    return `<div class="nc-f nc-new${n.test ? " is-test" : ""}" id="ncStu"><label>${n.test ? "Test student" : "New student"} <small>${n.test ? esc(TS.next || "TEST-…") + " · only for trying" : "gets the next MQ number"}</small></label>
      <div class="nc-kind" role="radiogroup" aria-label="Real or test student">
        <button type="button" role="radio" class="${n.test ? "" : "on"}" aria-checked="${!n.test}" data-nc="stkind" data-v="real"><b>Real student</b><small>next MQ number</small></button>
        <button type="button" role="radio" class="${n.test ? "on" : ""}" aria-checked="${!!n.test}" data-nc="stkind" data-v="test"><b>Test student</b><small>${esc(TS.next || "TEST-…")} · for trying</small></button>
        <i aria-hidden="true" style="--x:${n.test ? 1 : 0}"></i></div>
      ${n.test ? `<p class="nc-tnote">For trying the class sheet: no MQ number is used. The class runs like any other — attendance, calendar, teacher page. Remove it any time.</p>`
        : `<button type="button" class="nc-link nc-findst" data-nc="findst">Already a student — a batch student too? <b>Find by name, ID or phone</b></button>`}
      <div class="nc-newcard">
        <input class="nc-in" id="ncNName" value="${esc(n.name)}" placeholder="Student's name" autocomplete="off" />${errLine("name")}
        <div class="nc-wa"><select class="nc-in nc-cc" id="ncNCC" aria-label="Country code">${["91","971","966","974","965","968","973","44","1","60","65"].map(c => `<option value="${c}"${n.cc === c ? " selected" : ""}>+${c}</option>`).join("")}</select>
          <input class="nc-in" id="ncNWa" inputmode="tel" value="${esc(n.wa)}" placeholder="WhatsApp number" autocomplete="off" /></div>
        ${n.test ? "" : `<div class="nc-dob"><label for="ncNDob">Date of birth <small>${SET().signin ? "for the student sign-in (on in Settings)" : "optional · for the student sign-in later"}</small></label><input type="date" class="nc-in" id="ncNDob" value="${esc(n.dob)}" max="${todayIST()}" /></div>`}
        ${dup ? `<div class="nc-dup"><span>Already a student here: <b>${esc(dup.name)}</b> · ${esc(dup.id)}</span><button type="button" class="nc-mini" data-nc="usedup" data-v="${esc(dup.id)}">Use</button></div>` : ""}
      </div></div>`;
  }
  return `<div class="nc-f" id="ncStu"><label for="ncFind">Student</label>
    <div class="nc-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
      <input class="nc-in" id="ncFind" value="${esc(S.q)}" placeholder="Name, MQ ID or phone" autocomplete="off" /></div>
    <div class="nc-res" id="ncRes">${results()}</div>${errLine("student")}</div>`;
}
function results(){
  const q = S.q.trim().toLowerCase(), qd = digitsOf(q);
  if(!q) return addButtons("");
  const hits = students().filter(s => String(s.name || "").toLowerCase().indexOf(q) >= 0 || String(s.id).toLowerCase() === q ||
      (qd.length >= 4 && (digitsOf(s.whatsapp).indexOf(qd) >= 0 || digitsOf(s.phone).indexOf(qd) >= 0)))
    .sort((a, b) => (!!demoSheet(a.id)) - (!!demoSheet(b.id)) || isTest(a) - isTest(b) || String(a.name).localeCompare(String(b.name))).slice(0, 6);
  return hits.map((s, i) => {
    const sh = demoSheet(s.id), off = (s.status || "Active") !== "Active";
    const tag = sh ? `<em class="nc-tag">Has a class sheet${(sh["Status"] || "Active") !== "Active" ? " (off)" : ""}</em>`
      : off ? '<em class="nc-tag">Inactive</em>' : isTest(s) ? '<em class="nc-tag t">Test ID</em>' : "";
    return `<button type="button" class="nc-hit" style="--i:${i}" data-nc="student" data-v="${esc(s.id)}"${sh ? " disabled" : ""}>
      <span class="nc-av sm">${esc(initialsOf(s.name))}</span><span class="nc-pm"><b>${esc(s.name)}</b><small>${esc(s.id)}${phoneOf(s) ? " · " + esc(phoneOf(s)) : ""}${sh ? " · one sheet per student" : ""}</small></span>
      ${tag}</button>`;
  }).join("") + addButtons(S.q.trim());
}
/* adding: a real student (next MQ number) or a test student (TEST-…, only in this demo) */
function addButtons(q){
  return `<div class="nc-adds"><button type="button" class="nc-addnew" data-nc="newst"><span>＋</span> New student${q ? " “" + esc(q) + "”" : ""}<small>next MQ number</small></button>
    <button type="button" class="nc-addnew t" data-nc="newtest"><span>＋</span> Test student<small>${esc(TS.next || "TEST-…")} · for trying</small></button></div>
    <p class="nc-tip">Only trying the class sheet? Use a <b>test student</b> — no MQ number is used.${TS.n ? ` <button type="button" class="nc-link" data-nc="rmtests">${TS.n} test student${TS.n === 1 ? "" : "s"} now · remove all</button>` : ""}</p>`;
}
function dupOf(n){
  const wd = digitsOf(n.wa), nm = String(n.name || "").trim().toLowerCase();
  return students().find(s => (wd.length >= 8 && (digitsOf(s.whatsapp).slice(-wd.length) === wd || digitsOf(s.phone).slice(-wd.length) === wd)) ||
                              (nm.length >= 4 && String(s.name || "").trim().toLowerCase() === nm)) || null;
}

/* ---- the teacher: find by name; the Filter box shows who is free at a time ---- */
function rangesOf(av, day){
  if(!av) return [];
  if(A.rangesOf) return A.rangesOf(av, day);
  const w = av.week || av.days || av;
  const r = w && (w[day] || w[FULL[day]] || w[day.toLowerCase()]);
  if(!Array.isArray(r)) return [];
  return r.map(x => Array.isArray(x) ? x : x && (x.from || x.start) ? [x.from || x.start, x.to || x.end] : null).filter(x => x && toMinutes(x[0]) !== null && toMinutes(x[1]) !== null);
}
function fTime(){ return S.fTime || S.time; }
/* one teacher at the filter time, on the class days */
function freeState(t){
  const tm = fTime(), a = toMinutes(tm);
  if(a === null || !S.days.length) return null;
  const b = a + (+S.dur || 45), av = (TA.avail || {})[t.id];
  for(const p of (TA.plans || [])){
    if(p.teacherId !== t.id || !planRunning(p, S.join)) continue;
    for(const d of S.days){                                     /* v9: each day at its own time */
      if(!(p.days || []).some(x => dayName(x) === d)) continue;
      const a2 = S.fTime ? a : toMinutes((S.times || {})[d] || tm), x = toMinutes(dayTime(p, d)); if(a2 === null || x === null) continue;
      if(x < a2 + (+S.dur || 45) && a2 < x + (+p.duration || 45)) return { k: "busy", r: 3, txt: "Class at " + formatTime(dayTime(p, d)) + (S.days.length > 1 ? " (" + d + ")" : "") };
    }
  }
  if(!av) return { k: "unk", r: 2, txt: "Free time not set" };
  const per = S.days.map(d => rangesOf(av, d).some(r => toMinutes(r[0]) <= a && toMinutes(r[1]) >= b));
  const n = per.filter(Boolean).length;
  if(n === S.days.length) return av.newStudents === false ? { k: "warn", r: 1, txt: "Free · not taking new students" } : { k: "free", r: 0, txt: "Free at " + formatTime(tm) };
  if(n) return { k: "part", r: 1, txt: "Free " + n + " of " + S.days.length + " days" };
  return { k: "no", r: 4, txt: "Not free then" };
}
function teacherBox(){
  const all = teachers(), tm = S.time;
  const grp = { free: [], unk: [], busy: [] };
  all.forEach((t, k) => { const f = freeState(t), x = { t: t, k: k, f: f };
    grp[!f || f.k === "unk" ? "unk" : f.k === "free" || f.k === "warn" ? "free" : "busy"].push(x); });
  const byLang = (a, b) => (tLangs(b.t).indexOf(S.lang) >= 0) - (tLangs(a.t).indexOf(S.lang) >= 0) || String(a.t.name).localeCompare(String(b.t.name));
  const opt = x => { const ls = tLangs(x.t), no = ls.length && ls.indexOf(S.lang) < 0;
    return `<option value="${esc(x.t.id)}"${S.teacherId === x.t.id ? " selected" : ""}>${esc(x.t.name)}${x.f && x.f.k !== "free" && x.f.k !== "unk" ? " — " + esc(x.f.txt.toLowerCase()) : ""}${no ? " · no " + esc(S.lang) : ""}</option>`; };
  const og = (k, l) => grp[k].length ? `<optgroup label="${esc(l)}">${grp[k].sort(byLang).map(opt).join("")}</optgroup>` : "";
  return `<div class="nc-f" id="ncTea"><label for="ncTeaSel">Teacher</label>
    <div class="nc-sel"><select class="nc-in" id="ncTeaSel">
      <option value=""${!S.teacherId && !S.later ? " selected" : ""} disabled>Choose the teacher</option>
      <option value="later"${S.later ? " selected" : ""}>Teacher later</option>
      ${og("free", tm && S.days.length ? "Free at " + formatTime(tm) : "Free")}${og("unk", "Free time not set")}${og("busy", "Busy then")}
    </select><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></div>
    <span class="nc-sub">${S.later ? "The class is marked until a teacher is added." : all.length ? (tm && S.days.length ? "Grouped by who is free at " + esc(formatTime(tm)) + " on these days." : "Set the days and time to see who is free.") : "No teachers yet — add them in the Teachers tab."}</span>${errLine("teacher")}</div>`;
}
function daysBox(){
  return `<div class="nc-f" id="ncDays"><label>Class days</label>
    <div class="nc-days">${WK.map(d => `<button type="button" class="nc-day${S.days.indexOf(d) >= 0 ? " on" : ""}" data-nc="day" data-v="${d}" aria-pressed="${S.days.indexOf(d) >= 0}">${d.slice(0, 2)}</button>`).join("")}</div>
    <span class="nc-sub">${S.days.length ? S.days.length + " day" + (S.days.length === 1 ? "" : "s") + " a week · weekly off: " + esc(offOf(S.days).map(x => x.slice(0, 3)).join(", ") || "none") : "Tap the days the class meets."}</span>${errLine("days")}</div>`;
}
function minsBox(){
  return `<div class="nc-sel"><select class="nc-in" id="ncDurSel">${MINS.concat(MINS.indexOf(+S.dur) < 0 ? [+S.dur] : []).sort((a, b) => a - b).map(m =>
    `<option value="${m}"${+S.dur === m ? " selected" : ""}>${m} min</option>`).join("")}</select><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></div>`;
}
function ordinal(n){ const x = ["th", "st", "nd", "rd"], v = n % 100; return n + (x[(v - 20) % 10] || x[v] || x[0]); }
function joinBox(){
  const t = todayIST();
  return `<div class="nc-f" id="ncJoin"><label for="ncJoinIn">Joining date</label>
    <input type="date" class="nc-in" id="ncJoinIn" value="${esc(S.join)}" />
    <span class="nc-sub">${esc(fmt(S.join, true))}${S.join < t ? " · started already — the attendance opens from this day" : ""} · classes start this day, fee due on the ${ordinal(+S.join.slice(8))} — change it in the Calendar step too</span>${errLine("join")}</div>`;
}
/* v10: the first class day, chosen in the Calendar step (the same date as the joining date) */
function startOpts(){
  const t = todayIST(), out = [], add = (ds, l) => { if(!out.some(x => x[0] === ds)) out.push([ds, l]); };
  add(t, "Today"); add(addD(t, 1), "Tomorrow");
  for(let i = 2, n = 0; i < 15 && n < 2; i++){ const ds = addD(t, i); if(S.days.indexOf(dowOf(ds)) >= 0){ add(ds, dowOf(ds) + " " + (+ds.slice(8))); n++; } }
  return out;
}
function startBox(){
  const t = todayIST(), opts = startOpts(), mine = opts.some(x => x[0] === S.join);
  return `<div class="nc-f" id="ncStart" style="--i:2"><label for="ncStartIn">Classes start</label>
    <div class="nc-start">
      <div class="nc-chips sm" role="group" aria-label="First class day">${opts.map(([ds, l]) => `<button type="button" class="nc-chip sm${S.join === ds ? " on" : ""}" data-nc="start" data-v="${ds}">${esc(l)}</button>`).join("")}</div>
      <label class="nc-sdate${mine ? "" : " on"}"><span>${mine ? "Another day" : "On"}</span><input type="date" class="nc-in" id="ncStartIn" value="${esc(S.join)}" aria-label="First class day" /></label>
    </div>
    <span class="nc-sub">${esc(fmt(S.join, true))}${S.days.length && S.days.indexOf(dowOf(S.join)) < 0 ? " · not a class day — the first class is the next class day" : ""}${S.join < t ? " · started already" : ""} · the fee is due on the <b>${ordinal(+S.join.slice(8))}</b> each month</span></div>`;
}

/* ---------- part 2: the calendar ---------- */
function calDays(){ return Math.max(1, Math.min(MAXCAL, Math.round(+S.lenN) || CAL_DEFAULT)); }
function calEnd(){ return addD(S.join, calDays() - 1); }
function cleanLinks(){ return S.links.map(cleanLink).filter(Boolean); }
function pane2(){
  const st = who(), t = teachers().find(x => x.id === S.teacherId) || {}, n = calDays(), me = span(S.join, monthEnd(S.join));
  return `<div class="nc-sum" style="--i:0">
      <span class="nc-av">${esc(initialsOf(st.name))}</span>
      <span class="nc-pm"><b>${esc(st.name)}${st.id ? ' <small>' + esc(st.id) + '</small>' : ' <small>new</small>'}</b>
        <small>${esc([t.name || "Teacher later", S.course, S.lang, S.days.map(d => d.slice(0, 2)).join(" "), formatTime(S.time), S.dur + " min"].filter(Boolean).join(" · "))}</small></span>
      <button type="button" class="nc-x" data-nc="back">Edit</button></div>
    <div class="nc-f" style="--i:1"><label>Meet link${S.links.length > 1 ? "s" : ""}</label>
      <div class="nc-links" id="ncLinks">${S.links.map((l, i) => `<div class="nc-lrow"><span class="nc-ln">L${i + 1}</span>
        <input class="nc-in" data-link="${i}" value="${esc(l)}" placeholder="https://meet.google.com/abc-defg-hij" inputmode="url" autocomplete="off" />
        ${S.links.length > 1 ? `<button type="button" class="nc-rm" data-nc="rmlink" data-v="${i}" aria-label="Remove link ${i + 1}">✕</button>` : ""}</div>`).join("")}</div>
      <div class="nc-lfoot"><button type="button" class="nc-link" data-nc="addlink">＋ Another link</button><span class="nc-sub">${S.links.length > 1 ? "The links take turns on class days (L1, L2…)." : "One link every class day. No link yet? The class is still made — the calendar waits."}</span></div>${errLine("links")}</div>
    ${startBox()}
    <div class="nc-f" style="--i:3"><label>Calendar</label>
      <div class="nc-len">
        <div class="nc-chips sm">
          ${[30, 36, 40].map(x => `<button type="button" class="nc-chip sm${+S.lenN === x ? " on" : ""}" data-nc="len" data-v="${x}">${x} days</button>`).join("")}
        </div>
        <div class="nc-lenn${[30, 36, 40].indexOf(+S.lenN) < 0 ? " on" : ""}" role="group" aria-label="Days in the calendar">
          <button type="button" class="nc-step" data-nc="lenstep" data-v="-1" aria-label="One day less">−</button>
          <input type="number" class="nc-in" id="ncLenN" min="1" max="${MAXCAL}" inputmode="numeric" value="${n}" aria-label="Days, 1 to ${MAXCAL}" />
          <button type="button" class="nc-step" data-nc="lenstep" data-v="1" aria-label="One day more">＋</button>
          <small>days · type 1–${MAXCAL}</small>
        </div>
      </div>
      <span class="nc-sub" id="ncCalTxt">${calTxt()}</span>
      ${preview()}</div>
    <div class="nc-f" style="--i:4"><label for="ncGroup">WhatsApp group link</label>
      <input class="nc-in" id="ncGroup" value="${esc(S.group)}" placeholder="https://chat.whatsapp.com/…" inputmode="url" autocomplete="off" />${errLine("group")}</div>
    <p class="nc-note" style="--i:5">${accessNote()}</p>`;
}
function calTxt(){ return `From <b>${esc(fmt(S.join))}</b> to <b>${esc(fmt(calEnd(), true))}</b> · ${calDays()} days · weekly off <b>${esc(offOf(S.days).map(x => x.slice(0, 3)).join(", ") || "none")}</b>. Renew it from the student when the fee for the ${ordinal(+S.join.slice(8))} is paid.`; }
function accessNote(){
  const c = !!SET().chat, g = !!SET().signin;
  const t = c && g ? "Chat and sign-in start <b>on</b>" : c ? "Chat starts <b>on</b>, sign-in <b>off</b>" : g ? "Sign-in starts <b>on</b>, chat <b>off</b>" : "Sign-in and chat start <b>off</b>";
  return t + " (Settings) — change them in the student's Class tab.";
}
function preview(){
  const n = calDays(), links = cleanLinks(), out = [];
  let k = 0;
  for(let i = 0; i < n; i++){
    const ds = addD(S.join, i), off = S.days.indexOf(dowOf(ds)) < 0;
    out.push(`<span class="nc-cd${off ? " off" : ""}${ds === todayIST() ? " today" : ""}" style="--i:${Math.min(i, 40)}"><small>${dowOf(ds).slice(0, 2)}</small>${+ds.slice(8)}<i>${off ? "Off" : links.length > 1 ? "L" + (k % links.length + 1) : ""}</i></span>`);
    if(!off) k++;
  }
  return `<div class="nc-cal" id="ncCal" aria-label="${k} class days">${out.join("")}</div><span class="nc-sub">${k} class day${k === 1 ? "" : "s"} in this calendar</span>`;
}

/* ---------- part 3: making it ---------- */
const STEPS = [["student", "Student"], ["class", "Class"], ["sheet", "Class sheet + share link"], ["calendar", "Calendar"]];
function stepLabel(k, l){ return k === "class" && (S.made.test || (S.newSt && S.newSt.test) || isTest(S.student)) ? "Class · test" : l; }
function stepState(k){
  const m = S.made;
  if(m[k]) return "ok";
  if(S.fail && S.fail.step === k) return "bad";
  if(S.busy && S.at === k) return "run";
  return "wait";
}
function pane3(){
  const m = S.made;
  const tst = !!(m.test || (S.newSt && S.newSt.test) || isTest(S.student));
  const line = k => k === "student" ? (m.studentId ? who().name + " · " + m.studentId + (tst ? " · test student" : "") : who().name + (tst ? " · test student" : ""))
    : k === "class" ? (m.planId ? m.planId + (tst ? " · test class" : "") + (S.teacherId ? "" : " · teacher later") : S.course + " with " + ((teachers().find(x => x.id === S.teacherId) || {}).name || "the teacher later"))
    : k === "sheet" ? (m.classId ? "Ready" : "Its own page for the student")
    : (m.calendar ? m.calendar : S.links.length || cleanLinks().length ? calDays() + " days from " + fmt(S.join) : "Waits for the Meet link");
  return `<ol class="nc-run">${STEPS.map(([k, l], i) => `<li class="nc-rs ${stepState(k)}" style="--i:${i}"><span class="nc-dot" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>
      <span class="nc-pm"><b>${esc(stepLabel(k, l))}</b><small>${esc(line(k))}</small></span></li>`).join("")}</ol>
    ${S.fail ? `<div class="nc-fail" role="alert"><b>${esc(S.fail.msg)}</b><small>What was made stays. Try again carries on from here.</small></div>` : ""}
    ${m.done ? doneHtml() : ""}`;
}
function doneHtml(){
  const c = sheetRow(), url = c ? shareUrl(c) : "";
  const st = who(), wa = digitsOf((S.student && (S.student.whatsappCC || "") + "") + (S.student ? S.student.whatsapp : "")) || digitsOf((S.newSt && S.newSt.cc) + (S.newSt && S.newSt.wa));
  const msg = "Assalamu alaikum. " + st.name + "'s class page: " + url;
  return `<div class="nc-done">
    <div class="nc-burst" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<i style="--a:${i * 30}deg"></i>`).join("")}<span><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span></div>
    <b>${esc(st.name)}'s class is ready</b>
    <small>${S.made.waits ? "Attendance and the class sheet are ready. The calendar waits for the Meet link — the class is marked until it is added." : "Attendance, the class sheet and the calendar are all in step."}${S.teacherId ? "" : " No teacher yet — the class list marks it; add one there."}</small>
    ${S.made.test ? "" : pendBox(S.made.studentId)}
    ${url ? `<div class="nc-share"><input class="nc-in" readonly value="${esc(url)}" id="ncUrl" aria-label="Share link" />
      <button type="button" class="nc-mini" data-nc="copy">Copy</button></div>
      <div class="nc-acts">${wa.length >= 9 ? `<a class="btn-outline sm" target="_blank" rel="noopener" href="https://wa.me/${wa}?text=${encodeURIComponent(msg)}">Send on WhatsApp</a>` : ""}
        <a class="btn-outline sm" target="_blank" rel="noopener" href="${esc(url)}">Open the class page</a>
        <a class="btn-outline sm" href="calendars.html?id=${encodeURIComponent(c["Class ID"])}">${S.made.waits ? "Add the Meet link" : "Open the student"}</a></div>` : ""}
  </div>`;
}
function who(){
  if(S.student) return S.student;
  const n = S.newSt || {};
  return { id: S.made.studentId || "", name: String(n.name || "").trim(), whatsapp: digitsOf(n.wa), whatsappCC: n.cc || "91", dob: n.dob || "" };
}
function sheetRow(){ return S.made.classId ? (classes.find(x => x["Class ID"] === S.made.classId) || null) : null; }

function foot(){
  if(S.step === 1) return `<button class="btn-ghost" data-nc="close">Cancel</button><button class="btn-solid" data-nc="next">Calendar <span aria-hidden="true">→</span></button>`;
  if(S.step === 2) return `<button class="btn-ghost" data-nc="back">← Class</button><button class="btn-solid nc-go" data-nc="save"><span>Create class</span></button>`;
  if(S.made.done) return `<button class="btn-ghost" data-nc="another">Another class</button><button class="btn-solid" data-nc="close">Done</button>`;
  if(S.fail) return `<button class="btn-ghost" data-nc="close">Close</button><button class="btn-solid" data-nc="retry">Try again</button>`;
  return `<span class="nc-sub">Making the class…</span>`;
}

/* =================================================================
   EVENTS
   ================================================================= */
function pickStudent(id, quiet){
  const st = (TA.students || {})[id]; if(!st) return;
  const sh = demoSheet(id);
  if(sh){ if(!quiet) toast(st.name + " already has a class sheet (" + (sh["Course"] || "—") + ") — one sheet per student", true); return; }
  S.student = st; S.newSt = null; S.q = ""; delete S.bad.student;
}
function clearErr(el){ const f = el && el.closest && el.closest(".nc-f"); if(f) f.querySelectorAll(".nc-err").forEach(x => x.remove()); }
function onClick(ev){
  const b = ev.target.closest("[data-nc]"); if(!b || b.disabled) return;
  const a = b.dataset.nc, v = b.dataset.v;
  if(a !== "next" && a !== "save") clearErr(b);
  if(a === "close"){ close(); return; }
  if(a === "student"){ pickStudent(v); repaintPart("#ncStu", studentBox()); refreshTeachers(); return; }
  if(a === "unstudent"){ S.student = null; S.newSt = { name: "", wa: "", cc: "91", dob: "", test: false }; repaintPart("#ncStu", studentBox()); const f = $("ncNName"); if(f) f.focus(); return; }
  if(a === "newst" || a === "newtest"){ const q = S.q.trim(); S.newSt = { name: /\d{5,}/.test(q) ? "" : q, wa: /\d{5,}/.test(q) ? digitsOf(q) : "", cc: "91", dob: "", test: a === "newtest" }; delete S.bad.student;
    repaintPart("#ncStu", studentBox()); const f = $(S.newSt.name ? "ncNWa" : "ncNName"); if(f) f.focus(); return; }
  if(a === "usedup"){ pickStudent(v); repaintPart("#ncStu", studentBox()); return; }
  if(a === "findst"){ readNew(); const nm = S.newSt ? S.newSt.name : ""; S.newSt = null; S.q = nm || ""; repaintPart("#ncStu", studentBox()); const f = $("ncFind"); if(f){ f.focus(); f.setSelectionRange(f.value.length, f.value.length); } return; }
  if(a === "stkind"){ if(!S.newSt) return; readNew(); S.newSt.test = v === "test"; repaintPart("#ncStu", studentBox()); const f = $("ncNName"); if(f && !S.newSt.name) f.focus(); return; }
  if(a === "rmtests"){ removeAllTests(); return; }
  if(a === "teacher"){ S.teacherId = S.teacherId === v ? "" : v; if(S.teacherId){ S.later = false; if(!S.time && S.fTime){ S.time = S.fTime; syncTime(); } } delete S.bad.teacher; refreshTeachers(); return; }
  if(a === "later"){ S.later = !S.later; if(S.later){ S.teacherId = ""; S.flt = false; } delete S.bad.teacher; refreshTeachers(); return; }
  if(a === "flt"){ S.flt = !S.flt; const f = $("ncFlt"); if(f){ f.classList.toggle("open", S.flt); b.classList.toggle("on", S.flt); b.setAttribute("aria-expanded", S.flt); } return; }
  if(a === "flang"){ S.fLang = v; refreshTeachers(); return; }
  if(a === "ffree"){ S.fFree = !S.fFree; refreshTeachers(); return; }
  if(a === "fclear"){ S.fLang = ""; S.fTime = ""; S.fFree = false; refreshTeachers(); return; }
  if(a === "lang"){ S.lang = v; document.querySelectorAll("#ncLangs .nc-chip").forEach(x => { x.classList.toggle("on", x.dataset.v === v); x.setAttribute("aria-pressed", x.dataset.v === v); });
    refreshTeachers(); return; }
  if(a === "day"){ const i = S.days.indexOf(v); if(i >= 0) S.days.splice(i, 1); else S.days.push(v); S.days.sort((x, y) => WK.indexOf(x) - WK.indexOf(y)); delete S.bad.days;
    syncDays(); repaintTimes(); refreshTeachers(); return; }
  if(a === "preset"){ S.days = v.split(","); delete S.bad.days; syncDays(); repaintTimes(); refreshTeachers(); return; }
  if(a === "dur"){ S.dur = Math.max(10, Math.min(180, (+S.dur || 45) + (+v))); repaintMins(); refreshTeachers(); return; }
  if(a === "durset"){ S.dur = +v; repaintMins(); refreshTeachers(); return; }
  if(a === "join"){ S.join = v; delete S.bad.join; repaintPart("#ncJoin", joinBox()); return; }
  if(a === "start"){ readLinks(); S.join = v; delete S.bad.join; paintKeep(); return; }
  if(a === "next"){ if(check1()){ go(2); } return; }
  if(a === "back"){ if(S.step !== 2) return; readLinks(); go(1); return; }
  if(a === "addlink"){ readLinks(); S.links.push(""); paintKeep(); const ins = document.querySelectorAll("#ncLinks input"); if(ins.length) ins[ins.length - 1].focus(); return; }
  if(a === "rmlink"){ readLinks(); S.links.splice(+v, 1); if(!S.links.length) S.links = [""]; paintKeep(); return; }
  if(a === "len"){ S.len = "n"; S.lenN = +v; paintKeep(); return; }
  if(a === "lenstep"){ const n = Math.max(1, Math.min(MAXCAL, calDays() + (+v))); S.len = "n"; S.lenN = n; paintKeep(); return; }
  if(a === "save"){ readLinks(); if(check2()){ go(3); run(); } return; }
  if(a === "retry"){ S.fail = null; run(); return; }
  if(a === "another"){ S = fresh(null); paint(false); return; }
  if(a === "copy"){ const u = $("ncUrl"); if(u){ u.select(); (navigator.clipboard ? navigator.clipboard.writeText(u.value) : Promise.reject()).then(() => toast("Link copied"), () => { document.execCommand("copy"); toast("Link copied"); }); } return; }
}
/* the class days switch in place — no repaint, no blink */
function syncDays(){
  document.querySelectorAll("#ncDays .nc-day").forEach(x => { const on = S.days.indexOf(x.dataset.v) >= 0; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); });
  document.querySelectorAll("#ncDays [data-nc=preset]").forEach(x => x.classList.toggle("on", x.dataset.v === S.days.join(",")));
  const sub = document.querySelector("#ncDays .nc-sub");
  if(sub) sub.textContent = S.days.length ? S.days.length + " day" + (S.days.length === 1 ? "" : "s") + " a week · weekly off: " + (offOf(S.days).map(x => x.slice(0, 3)).join(", ") || "none") : "Tap the days the class meets.";
  const er = document.querySelector("#ncDays .nc-err"); if(er) er.remove();
}
function syncTime(){ const i = $("ncTime"); if(i) i.value = S.time; const s2 = $("ncTimeTxt"); if(s2) s2.innerHTML = S.time ? esc(formatTime(S.time)) + " India time" : "&nbsp;"; }
function repaintMins(){ const o = $("ncDur"); if(o){ o.innerHTML = S.dur + "<small>min</small>"; o.classList.remove("tick"); void o.offsetWidth; o.classList.add("tick"); }
  document.querySelectorAll("[data-nc=durset]").forEach(x => x.classList.toggle("on", +x.dataset.v === S.dur)); }
function refreshTeachers(){ if(S.step !== 1) return; const box = $("ncTea"); if(!box) return;
  const ae = document.activeElement, fid = ae && (ae.id === "ncTFind" || ae.id === "ncFTime") ? ae.id : "";
  repaintPart("#ncTea", teacherBox());
  const nl = document.querySelector("#ncTea .nc-tlist"); if(nl) nl.classList.add("still");
  if(fid){ const i = $(fid); if(i){ i.focus({ preventScroll: true }); if(fid === "ncTFind") i.setSelectionRange(i.value.length, i.value.length); } } }
/* part 2 repaints in place (no slide) and keeps the caret where it was */
function paintKeep(){
  const a = document.activeElement, id = a && (a.id || (a.dataset && a.dataset.link != null ? "L" + a.dataset.link : "")), pos = a && a.selectionStart;
  $("ncBody").innerHTML = '<div class="nc-pane still">' + pane2() + '</div>';
  if(id){ const el = id[0] === "L" && !$(id) ? document.querySelector('#ncLinks input[data-link="' + id.slice(1) + '"]') : $(id); if(el && el.focus){ el.focus(); try{ el.setSelectionRange(pos, pos); }catch(x){} } }
}
function readNew(){ const nm = $("ncNName"), wa = $("ncNWa"), cc = $("ncNCC"), dob = $("ncNDob");
  if(!S.newSt) return; if(nm) S.newSt.name = nm.value; if(wa) S.newSt.wa = wa.value; if(cc) S.newSt.cc = cc.value; if(dob) S.newSt.dob = dob.value; }
function readLinks(){ document.querySelectorAll("#ncLinks input[data-link]").forEach(i => { S.links[+i.dataset.link] = i.value; }); }
let previewT = 0;
function onInput(ev){
  const t = ev.target;
  /* "change" only for dates, times and lists — a text box's change (on leaving it) would repaint the list under the finger */
  if(ev.type === "change" && !/^(date|time|select-one|number)$/.test(t.type)) return;
  clearErr(t);
  if(t.id === "ncCourseSel"){ S.course = t.value; delete S.bad.course; return; }
  if(t.id === "ncLangSel"){ if(S.lang !== t.value){ S.lang = t.value; refreshTeachers(); } return; }
  if(t.id === "ncDurSel"){ if(+t.value !== +S.dur){ S.dur = +t.value; refreshTeachers(); } return; }
  if(t.id === "ncTeaSel"){ if(t.value === "later"){ S.later = true; S.teacherId = ""; } else { S.later = false; S.teacherId = t.value; }
    delete S.bad.teacher; const sub = document.querySelector("#ncTea .nc-sub"); if(sub && S.later) sub.textContent = "The class is marked until a teacher is added."; return; }
  if(t.id === "ncFTime"){ if(ev.type === "change"){ S.fTime = t.value; refreshTeachers(); } return; }
  if(t.id === "ncLenN"){ lenTyped(t, ev.type === "change"); return; }
  if(t.id === "ncFind"){ S.q = t.value; const r = $("ncRes"); if(r) r.innerHTML = results(); return; }
  if(t.id === "ncTFind"){ S.tq = t.value; refreshTeachers(); return; }
  if(t.id === "ncNName"){ S.newSt.name = t.value; delete S.bad.name; dupLater(); return; }
  if(t.id === "ncNWa"){ S.newSt.wa = t.value; dupLater(); return; }
  if(t.id === "ncNCC"){ S.newSt.cc = t.value; return; }
  if(t.id === "ncNDob"){ S.newSt.dob = t.value; return; }
  if(t.dataset && t.dataset.mqtDay){ const ed = t.closest("[data-mqt]"); S.times = MQTimes.read(ed, S.time); S.timesOpen = true; if(ev.type === "change") refreshTeachers(); return; }
  if(t.id === "ncTime" && ev.type === "change" && window.MQTimes){ S.times = MQTimes.clean(S.times, S.days, t.value); S.timesOpen = !!document.querySelector("#ncTimes .mqt-ed.open"); S.time = t.value; repaintTimes(); }
  if(t.id === "ncTime"){ S.time = t.value; delete S.bad.time; const s = $("ncTimeTxt"); if(s) s.innerHTML = S.time ? esc(formatTime(S.time)) + " India time" : "&nbsp;"; if(ev.type === "change") refreshTeachers(); return; }
  if(t.id === "ncStartIn" && ev.type === "change"){ if(/^\d{4}-\d{2}-\d{2}$/.test(t.value)){ readLinks(); S.join = t.value; paintKeep(); } return; }
  if(t.id === "ncJoinIn" && ev.type === "change"){ if(/^\d{4}-\d{2}-\d{2}$/.test(t.value)){ S.join = t.value; repaintPart("#ncJoin", joinBox()); } return; }
  if(t.dataset && t.dataset.link != null){ S.links[+t.dataset.link] = t.value; delete S.bad.links; clearTimeout(previewT);
    previewT = setTimeout(() => { const c = $("ncCal"); if(c){ const w = document.createElement("div"); w.innerHTML = preview(); c.parentNode.replaceChild(w.firstChild, c); } }, 250); return; }
  if(t.id === "ncGroup"){ S.group = t.value; delete S.bad.group; return; }
}
/* the calendar length typed: 1–40 — updated in place (no repaint while the box has the finger) */
function lenTyped(t, done){
  let n = Math.round(+t.value);
  if(!(n >= 1)){ if(done) t.value = calDays(); return; }
  if(n > MAXCAL){ n = MAXCAL; t.value = n; }
  S.len = "n"; S.lenN = n;
  clearTimeout(previewT);
  previewT = setTimeout(() => {
    const c = $("ncCal"); if(c){ const w = document.createElement("div"); w.innerHTML = preview(); const sub = c.nextElementSibling;
      c.parentNode.replaceChild(w.firstElementChild, c); if(sub && w.firstElementChild && sub.classList.contains("nc-sub")) sub.replaceWith(w.firstElementChild); }
    document.querySelectorAll("[data-nc=len]").forEach(x => x.classList.toggle("on", x.dataset.v === String(S.lenN)));
    const g = document.querySelector(".nc-lenn"); if(g) g.classList.toggle("on", [30, 36, 40].indexOf(S.lenN) < 0);
    const tx = $("ncCalTxt"); if(tx) tx.innerHTML = calTxt();
  }, done ? 0 : 180);
}
let dupT = 0;
function dupLater(){ clearTimeout(dupT); dupT = setTimeout(() => {
  const card = document.querySelector("#ncStu .nc-newcard"); if(!card) return;
  const old = card.querySelector(".nc-dup"), d = dupOf(S.newSt);
  if(old) old.remove();
  if(d){ const x = document.createElement("div"); x.className = "nc-dup"; x.innerHTML = `<span>Already a student here: <b>${esc(d.name)}</b> · ${esc(d.id)}</span><button type="button" class="nc-mini" data-nc="usedup" data-v="${esc(d.id)}">Use</button>`;
    card.appendChild(x); }
}, 300); }

function go(step){
  S.dir = step > S.step ? 1 : -1; S.step = step; paint(false);
  if(step === 2) setTimeout(() => { const i = document.querySelector('#ncLinks input[data-link="0"]'); if(i && !i.value) i.focus({ preventScroll: true }); }, 320);
}
function shake(){ const m = document.querySelector("#ncModal .modal"); if(!m || RM.matches) return; m.classList.remove("nc-shake"); void m.offsetWidth; m.classList.add("nc-shake"); }
function check1(){
  S.bad = {};
  if(!S.student && !S.newSt) S.bad.student = "Find the student, or add a new one";
  if(S.newSt && !String(S.newSt.name || "").trim()) S.bad.name = "Type the student's name";
  if(S.newSt && S.newSt.wa && digitsOf(S.newSt.wa).length < 7) S.bad.name = "The WhatsApp number looks short";
  if(!S.teacherId && !S.later) S.bad.teacher = "Pick the teacher — or choose “Teacher later”";
  if(!S.course) S.bad.course = "Choose the course";
  if(!S.days.length) S.bad.days = "Choose at least one class day";
  if(!/^\d{2}:\d{2}$/.test(S.time)) S.bad.time = "Set the class time";
  if(!/^\d{4}-\d{2}-\d{2}$/.test(S.join)) S.bad.join = "Choose the joining date";
  if(S.student && demoSheet(S.student.id)) S.bad.student = S.student.name + " already has a class sheet — one sheet per student";
  if(Object.keys(S.bad).length){ paint(true); shake(); const e1 = document.querySelector("#ncBody .nc-err"); if(e1) e1.scrollIntoView({ block: "center", behavior: RM.matches ? "auto" : "smooth" }); return false; }
  return true;
}
function check2(){
  S.bad = {};
  const ls = cleanLinks();
  if(ls.some(l => !linkOk(l))) S.bad.links = "A link is not right — it should start with https://";
  const g = cleanLink(S.group); if(g && !linkOk(g)) S.bad.group = "The group link should start with https://";
  if(Object.keys(S.bad).length){ paintKeep(); shake(); return false; }
  S.links = ls.slice(); S.group = g;
  return true;
}

/* =================================================================
   SAVE — student → class → class sheet → calendar
   ================================================================= */
async function run(){
  if(S.busy) return;
  S.busy = true; S.fail = null; paint(true);
  const m = S.made;
  try{
    /* 1 + 2: the student and the class, in one go on the server */
    if(!m.planId){
      setAt("student");
      const st = who();
      const out = await mqAdminFn("new_class", {
        reqId: S.req,
        student: S.student ? { id: S.student.id } : Object.assign({ name: st.name, whatsapp: st.whatsapp, whatsappCC: st.whatsappCC, dob: st.dob }, S.newSt && S.newSt.test ? { test: true } : {}),
        plan: { teacherId: S.later ? "" : S.teacherId, course: S.course, language: S.lang, days: S.days, time: S.time,
          times: window.MQTimes ? MQTimes.clean(S.times, S.days, S.time) : {}, duration: S.dur, startDate: S.join, noMeet: !S.links.length } });
      if(!out || out.result !== "success") throw step("student", out && out.missing ? "The server is not ready: run clsdemo-standalone-v1.sql in Supabase." : (out && out.error) || "Could not reach the server");
      m.studentId = out.studentId; m.student = true;
      if(!S.student && out.student){ TA.students[out.studentId] = out.student; m.isNew = true; }
      m.test = !!out.testStudent; if(m.test){ TS.at = 0; loadTests(true); }
      await pause(220); setAt("class");
      m.planId = out.planId; m.class = true;
      await pause(220);
    }
    /* 3: the class sheet (the one that already exists is used again) */
    if(!m.classId){
      setAt("sheet");
      const st = S.student || TA.students[m.studentId] || who();
      let c = sheetsOf(String(m.studentId).toUpperCase()).find(x => (x["Status"] || "Active") === "Active" && sameCourse(x["Course"], S.course));
      if(!c){
        await ensureCourse(S.course);
        const out = await saveClass({ studentName: st.name, studentId: m.studentId, course: S.course, mqId: m.studentId,
          classTime: S.time, subjects: [], joinDate: S.join, whatsapp: S.group || "", phone: phoneOf(Object.assign({}, st, { whatsapp: st.whatsapp, whatsappCC: st.whatsappCC })),
          status: "Active", studyMaterial: "", hifzLink: "" }).catch(err => ({ result: "error", error: String(err && err.message || err) }));
        if(!out || out.result !== "success") throw step("sheet", (out && out.error) || "Could not make the class sheet");
        await loadClasses();
        c = classes.find(x => x["Share Token"] === out.token) || (out.classId && classes.find(x => x["Class ID"] === out.classId));
        if(!c) throw step("sheet", "The class sheet was made but did not come back — reload the page");
      }
      m.classId = c["Class ID"]; m.sheet = true;
      /* the phone + date of birth wait for the sign-in; it stays off until switched on in Edit */
      const dob = st.dob || (S.newSt && S.newSt.dob) || "";
      if(dob && digitsOf(c["Phone"] || phoneOf(st)).length >= 9 && !TA.siMissing)
        await sAdmin("set", { classId: m.classId, phone: c["Phone"] || phoneOf(st), dob: dob, on: !!SET().signin }).then(() => siLoad()).catch(() => null);
      /* v8: chat on from the first day when Settings say so */
      if(SET().chat && m.planId) await mqAdminFn("chat_set", { planId: m.planId, on: true }).catch(() => null);
      await pause(200);
    }
    /* 4: the first calendar */
    if(!m.calendar && !S.links.length){ m.waits = true; m.calendar = "Waits for the Meet link"; }
    if(!m.calendar){
      setAt("calendar");
      const name = monthName(S.join) + " Session", days = calDays();
      const have = await fetchClassAdmin(m.classId).catch(() => null);
      const cals = (have && have.calendars) || [];
      if(!cals.some(x => String(x.startDate).slice(0, 10) === S.join)){
        const out = await saveCalendarApi({ action: "createCalendar", classId: m.classId, name: name, startDate: S.join, days: days,
          weeklyOff: offOf(S.days), links: S.links, active: true, position: "end", relativeTo: "" }).catch(err => ({ result: "error", error: String(err && err.message || err) }));
        if(!out || out.result !== "success") throw step("calendar", (out && out.error) || "Could not make the calendar");
      }
      m.calendar = name + " · " + days + " days";
    }
    m.done = true; S.at = "";
    S.busy = false; paint(true);
    afterMade();
  }catch(err){
    S.busy = false;
    S.fail = err && err.ncStep ? err : { step: S.at || "student", msg: String(err && err.message || err) };
    paint(true); shake();
  }
}
function step(k, msg){ const e2 = new Error(msg); e2.ncStep = true; e2.step = k; e2.msg = msg; return e2; }
function setAt(k){ S.at = k; paint(true); }
function pause(ms){ return new Promise(r => setTimeout(r, RM.matches ? 0 : ms)); }
async function afterMade(){
  /* the new class is in the lists, the attendance (if open) shows it */
  try{ await reloadAs(); }catch(x){}
  clsAfterLoad();
  if(currentWs() === "teachers") paintWorkspace();
  attQuiet("refresh");
  window.dispatchEvent(new CustomEvent("nc:made", { detail: Object.assign({}, S.made) }));
}

/* the attendance asked for a new class (its + Student / + Class) */
window.addEventListener("message", function(ev){
  if(ev.origin !== location.origin || !ev.data || ev.data.type !== "mq-att") return;
  if(ev.data.ev === "new-class") open({ studentId: ev.data.studentId || "", fromAtt: true });
});

/* v7: the calendars of a new month for every class are gone — each student is renewed on their own (focus.v1.js). */

/* COPY FROM LIVE is gone (v6): the demo class sheet stands on its own. */

/* =================================================================
   REMOVE — a test copy, or a class made here by mistake (no attendance)
   ================================================================= */
function ensureRm(){
  if($("ncRm")) return;
  const d = document.createElement("div");
  d.className = "modal-backdrop nc-back"; d.id = "ncRm";
  d.innerHTML = `<div class="modal nc nc-sm" role="dialog" aria-modal="true" aria-labelledby="ncRmT"><span class="nc-grab" aria-hidden="true"></span>
    <div class="modal-head"><h3 id="ncRmT"></h3><p id="ncRmP"></p></div><div class="modal-body nc-body" id="ncRmB"></div>
    <div class="modal-foot nc-foot"><button class="btn-ghost" data-rm="no">Keep it</button><button class="btn-solid danger" data-rm="yes">Remove</button></div></div>`;
  document.body.appendChild(d);
  d.addEventListener("click", ev => { if(ev.target === d){ closeModal("ncRm"); return; } const b = ev.target.closest("[data-rm]"); if(!b || b.disabled) return;
    if(b.dataset.rm === "no") closeModal("ncRm"); else doRemove(b); });
}
let RMID = "";
function removeClass(planId){
  const p = (TA.plans || []).find(x => x.id === planId) || null;
  const st = p ? (TA.students[p.studentId] || {}) : {};
  ensureRm(); RMID = planId;
  const test = !!(p && p.testCopy), tst = !!(p && (p.testStudent || /^TEST-/i.test(String(p.studentId || ""))));
  $("ncRmT").innerHTML = test ? 'Remove the <span class="accent">test copy</span>?' : tst ? 'Remove the <span class="accent">test student</span>?' : 'Remove this <span class="accent">class</span>?';
  $("ncRmP").textContent = (st.name || (p && p.studentId) || planId) + " · " + ((p && p.course) || "") + " · " + planId;
  $("ncRmB").innerHTML = test
    ? '<ul class="nc-cpl"><li>The demo class, its marks, its class sheet and calendar go.</li><li>The <b>live class</b> and the student stay as they are.</li></ul>'
    : tst ? '<ul class="nc-cpl"><li>The test student, the class, its marks, its class sheet and calendar go.</li><li>Real students are not touched.</li></ul>'
    : '<ul class="nc-cpl"><li>Only for a class made here by mistake, with no attendance yet.</li><li>The student and their class sheet stay.</li></ul>';
  const y = document.querySelector('#ncRm [data-rm="yes"]'); y.disabled = false; y.textContent = "Remove";
  openModal("ncRm");
}
async function doRemove(btn){
  btn.disabled = true; btn.textContent = "Removing…";
  const out = await mqAdminFn("remove_class", { planId: RMID }).catch(err => ({ result: "error", error: String(err && err.message || err) }));
  if(!out || out.result !== "success"){ btn.disabled = false; btn.textContent = "Remove"; toast(out && out.missing ? "Run clsdemo-newclass-v2.sql in Supabase" : (out && out.error) || "Not removed", true); return; }
  if(out.testCopy || out.test){
    /* its class sheet goes with it — unless another class of the student still runs here */
    const others = (TA.plans || []).filter(p => p.id !== RMID && String(p.studentId).toUpperCase() === String(out.studentId).toUpperCase() && planRunning(p, todayIST()));
    const c = demoSheet(out.studentId);
    if(c && !others.length) await deleteClassApi(c["Class ID"]).catch(() => null);
  }
  closeModal("ncRm");
  toast(out.testCopy ? "Test copy removed — the live class is untouched" : out.testStudent ? "Test student removed" : "Class removed");
  if(out.testStudent){ TS.at = 0; loadTests(true); }
  try{ await reloadAs(); }catch(x){}
  await loadClasses();
  clsAfterLoad(); if(A.paintAsPanel) A.paintAsPanel(); attQuiet("refresh");
}

/* =================================================================
   STUDENT DETAILS — ONE EDITOR (v5): every detail, the empty ones marked "pending",
   saved through the server (clsdemo_student_edit) — the same as the attendance's Edit everything
   ================================================================= */
function pendBox(id){
  const st = id ? TA.students[id] : null, miss = pendingOf(st);
  if(!st || isTest(st) || !miss.length || !(S.made.isNew || st.detailsPending)) return "";
  return `<div class="nc-pend"><span><b>Details pending</b> ${esc(miss.map(m => m[1]).join(" · "))}</span><button type="button" class="nc-mini" data-nc="fill" data-v="${esc(id)}">Fill details</button></div>`;
}
const EDF = [["name", "Name"], ["whatsapp", "WhatsApp"], ["dob", "Date of birth"], ["gender", "Gender"], ["guardian", "Parent / guardian"], ["email", "Email"], ["address", "Address"], ["notes", "Notes"]];
const FL = { id: "", v: {}, st: null };
function ensureFill(){
  if($("ncFill")) return;
  const d = document.createElement("div");
  d.className = "modal-backdrop nc-back"; d.id = "ncFill";
  d.innerHTML = `<div class="modal nc nc-sm" role="dialog" aria-modal="true" aria-labelledby="ncFillT"><span class="nc-grab" aria-hidden="true"></span>
    <div class="modal-head"><h3 id="ncFillT">Student <span class="accent">details</span></h3><p id="ncFillP"></p></div>
    <div class="modal-body nc-body" id="ncFillB"></div>
    <div class="modal-foot nc-foot"><button class="btn-ghost" data-fl="no">Later</button><button class="btn-solid" data-fl="save">Save</button></div></div>`;
  document.body.appendChild(d);
  d.addEventListener("click", ev => {
    if(ev.target === d){ closeModal("ncFill"); return; }
    const g = ev.target.closest("[data-gender]"); if(g){ FL.v.gender = FL.v.gender === g.dataset.gender ? "" : g.dataset.gender;
      d.querySelectorAll("[data-gender]").forEach(x => x.classList.toggle("on", x.dataset.gender === FL.v.gender)); mark(); return; }
    const b = ev.target.closest("[data-fl]"); if(!b || b.disabled) return;
    if(b.dataset.fl === "no") closeModal("ncFill"); else saveFill(b);
  });
  d.addEventListener("input", ev => { const k = ev.target.dataset && ev.target.dataset.fk; if(k){ FL.v[k] = ev.target.value; const e2 = d.querySelector(".nc-err"); if(e2) e2.remove(); mark(); } });
  function mark(){ d.querySelectorAll(".nc-f[data-k]").forEach(f => { const k = f.dataset.k; f.classList.toggle("pend", PEND.some(x => x[0] === k) && !String(FL.v[k] || "").trim()); }); }
}
function fillOpen(id){
  const st = TA.students[id]; if(!st){ toast("Student not found", true); return; }
  ensureFill(); FL.id = id; FL.st = st;
  FL.v = {}; EDF.forEach(([k]) => { FL.v[k] = String(st[k] || ""); }); FL.v.whatsappCC = String(st.whatsappCC || "91");
  const miss = isTest(st) ? [] : pendingOf(st);
  $("ncFillP").textContent = st.name + " · " + id + (isTest(st) ? " · test student — saved only in this demo" : miss.length ? " · " + miss.length + " pending" : " · the office sees every change");
  const pend = k => !isTest(st) && PEND.some(x => x[0] === k) && !String(st[k] || "").trim();
  $("ncFillB").innerHTML = EDF.map(([k, l], i) => {
    const lab = `<label for="ncF_${k}">${l}${pend(k) ? ' <em class="nc-pt">pending</em>' : ""}</label>`, cls = `nc-f${pend(k) ? " pend" : ""}`;
    if(k === "gender") return `<div class="${cls}" data-k="${k}" style="--i:${i}"><label>${l}${pend(k) ? ' <em class="nc-pt">pending</em>' : ""}</label><div class="nc-chips">${["Male", "Female"].map(g => `<button type="button" class="nc-chip${FL.v.gender === g ? " on" : ""}" data-gender="${g}">${g}</button>`).join("")}</div></div>`;
    if(k === "dob") return `<div class="${cls}" data-k="${k}" style="--i:${i}">${lab}<input type="date" class="nc-in" id="ncF_${k}" data-fk="${k}" value="${esc(FL.v.dob)}" max="${todayIST()}" /></div>`;
    if(k === "whatsapp") return `<div class="${cls}" data-k="${k}" style="--i:${i}">${lab}<div class="nc-wa"><select class="nc-in nc-cc" data-fk="whatsappCC" aria-label="Country code">${["91","971","966","974","965","968","973","44","1","60","65"].map(c => `<option value="${c}"${FL.v.whatsappCC === c ? " selected" : ""}>+${c}</option>`).join("")}</select><input class="nc-in" id="ncF_${k}" data-fk="${k}" inputmode="tel" value="${esc(FL.v.whatsapp)}" autocomplete="off" /></div></div>`;
    if(k === "address" || k === "notes") return `<div class="${cls}" data-k="${k}" style="--i:${i}">${lab}<textarea class="nc-in" rows="2" id="ncF_${k}" data-fk="${k}"${k === "address" ? ' autocomplete="street-address"' : ""}>${esc(FL.v[k])}</textarea></div>`;
    return `<div class="${cls}" data-k="${k}" style="--i:${i}">${lab}<input class="nc-in" id="ncF_${k}" data-fk="${k}" value="${esc(FL.v[k])}" ${k === "email" ? 'type="email" inputmode="email" autocomplete="email" placeholder="name@example.com"' : 'autocomplete="off"'} /></div>`;
  }).join("") + `<p class="nc-note">${isTest(st) ? "A test student is only in this demo." : "Saved with a history line — the class sheet shows the new name at once."}</p>`;
  const b = document.querySelector('#ncFill [data-fl="save"]'); b.disabled = false; b.textContent = "Save";
  openModal("ncFill");
}
async function saveFill(btn){
  const st = FL.st || {}, f = {};
  EDF.concat([["whatsappCC"]]).forEach(([k]) => { const v = String(FL.v[k] || "").trim(); if(v !== String(st[k] || (k === "whatsappCC" ? "91" : "")).trim()) f[k] = v; });
  if(!Object.keys(f).length){ closeModal("ncFill"); toast("Nothing changed"); return; }
  if(f.name !== undefined && f.name.length < 2){ showErr("Type the student's name"); return; }
  btn.disabled = true; btn.textContent = "Saving…";
  let out = await mqAdminFn("student_edit", { studentId: FL.id, fields: f }).catch(err => ({ result: "error", error: String(err && err.message || err) }));
  if(out && out.missing && !isTest(st)){
    /* the server is one step behind (clsdemo-onetruth-v1.sql not run yet): the empty details still save, as before */
    const empty = {}; PEND.forEach(([k]) => { if(f[k] && !String(st[k] || "").trim()) empty[k] = f[k]; });
    out = Object.keys(empty).length ? await mqAdminFn("student_fill", { studentId: FL.id, fields: empty }).catch(() => null)
      : { result: "error", error: "Run clsdemo-onetruth-v1.sql in Supabase to change these details" };
  }
  btn.disabled = false; btn.textContent = "Save";
  if(!out || out.result !== "success"){ showErr(out && out.missing ? "Run clsdemo-onetruth-v1.sql in Supabase" : (out && out.error) || "Not saved"); return; }
  TA.students[FL.id] = Object.assign({}, TA.students[FL.id], out.student || {});
  closeModal("ncFill");
  toast(out.left ? "Saved · " + out.left + " detail" + (out.left === 1 ? "" : "s") + " still pending" : "Saved");
  if(f.name !== undefined){ try{ await loadClasses(); }catch(x){} }
  clsAfterLoad();
  if(S && S.step === 3 && $("ncModal").classList.contains("show")) paint(true);
  function showErr(m){ const body = $("ncFillB"), old = body.querySelector(".nc-err"); if(old) old.remove(); body.insertAdjacentHTML("beforeend", `<span class="nc-err" role="alert">${esc(m)}</span>`); }
}

/* =================================================================
   REMOVE ALL TEST STUDENTS — their classes, marks, class sheets and calendars
   ================================================================= */
async function removeAllTests(){
  await loadTests(true);
  if(!TS.n){ toast("There are no test students"); return; }
  const ids = Object.values(TA.students || {}).filter(isTest).map(x => x.id);
  askConfirm("Remove all test students?", TS.n + " test student" + (TS.n === 1 ? "" : "s") + " (" + ids.slice(0, 6).join(", ") + (ids.length > 6 ? " …" : "") +
    "), their classes, marks, class sheets and calendars go. Real students are not touched.", async () => {
    const out = await mqAdminFn("test_students", { action: "remove_all", confirm: "REMOVE" }).catch(err => ({ result: "error", error: String(err && err.message || err) }));
    if(!out || out.result !== "success"){ toast((out && out.error) || "Not removed", true); return; }
    let n = 0;
    for(const sid of (out.removed || [])){ const c = demoSheet(sid); if(c){ await deleteClassApi(c["Class ID"]).catch(() => null); n++; } }
    (out.removed || []).forEach(sid => { delete TA.students[sid]; });
    TS.at = 0; await loadTests(true);
    toast((out.removed || []).length + " test student" + ((out.removed || []).length === 1 ? "" : "s") + " removed" + (n ? " · " + n + " class sheet" + (n === 1 ? "" : "s") : ""));
    try{ await reloadAs(); }catch(x){}
    await loadClasses(); clsAfterLoad(); attQuiet("refresh");
    if(S && $("ncModal") && $("ncModal").classList.contains("show") && S.step === 1){ const r = $("ncRes"); if(r) r.innerHTML = results(); }
  });
}

/* each class sheet row: "Test ID", "Test copy", "Details pending" */
(function(){
  const row = window.CLS_ROW;
  window.CLS_ROW = function(c){
    let h = row ? row(c) : "";
    if(!TA.loaded) return h;
    const mq = String(c["mqId"] || c["Student ID"] || "").toUpperCase(), st = TA.students[mq], p = planOfSheet(c);
    if(isTest(st) || /^TEST-/.test(mq)) h += '<span class="row-note tid" title="Test student — only for trying">Test ID</span>';
    else if(p && p.testCopy) h += `<span class="row-note tc" title="Test copy of live class ${esc(p.copyOf || "")} ">Test copy</span>`;
    if(st && !isTest(st) && (st.detailsPending || st.addedVia === "class-sheet") && pendingOf(st).length)
      h += `<button type="button" class="row-note pend" data-ncfill="${esc(mq)}" title="${esc(pendingOf(st).map(m => m[1]).join(", "))} — tap to fill">Details pending</button>`;
    return h;
  };
  document.addEventListener("click", ev => { const b = ev.target.closest("[data-ncfill]"); if(!b) return; ev.preventDefault(); ev.stopPropagation(); fillOpen(b.dataset.ncfill); }, true);
})();

/* =================================================================
   THE CLASS DAYS CHANGED IN THE ATTENDANCE → the calendars follow from today
   ================================================================= */
window.addEventListener("message", async function(ev){
  if(ev.origin !== location.origin || !ev.data || ev.data.type !== "mq-att" || ev.data.ev !== "days-changed") return;
  const d = ev.data, c = demoSheet(d.studentId);
  if(!c || !window.CalSync){ return; }
  try{
    const r = await CalSync.follow(c["Class ID"], d.days || []);
    const n = r.updated + r.split;
    if(n) snack(c["Student Name"] + "'s calendar now follows the new class days (" + (d.days || []).join(" · ") + ") from today.",
      [["Calendar", () => { location.href = "calendars.html?id=" + encodeURIComponent(c["Class ID"]); }]]);
  }catch(err){ toast("The calendar did not follow the new days: " + String(err && err.message || err), true); }
});

})();
