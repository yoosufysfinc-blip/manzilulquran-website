/* att-exam.v2.js — THE DEMO CLASS SHEET'S ATTENDANCE, demo only (/portal/demo/attendance/), 2026-12-17.
   Needs clsdemo-exam-v1.sql and clsdemo-cover-v3.sql. Loaded last on the demo attendance page (after att-touch).
   v2 = v1 + WHO TOOK THE CLASS IS ALWAYS THE ONE COUNTED:
   · Present with another teacher in "Taken by" is saved as Sub (taken by that teacher) — never ✓ for the own
     teacher. The Note window says so under "Taken by".
   · A day with a cover planned in the class sheet: ✓ / Present becomes Sub, taken by the cover teacher; Abs-S,
     Leave and Abs-T on that day go to the cover teacher (coverBy) — the cover stays planned.
   · Exa / Test marked from the sheet or Today (no Note window) opens the Note window at once: "Who holds this
     exam?" — leave it with the own teacher, or choose another teacher (like a cover).
   · An exam day is never shown as "Cover: … — tap Sub".
   · Teacher report: cover days (absent / leave / teacher absent) count for the cover teacher.
   ---- v1 ----
   EXAM AND CLASS TEST BY ANOTHER TEACHER, ARRANGED IN THE ATTENDANCE:
   · Mark a day Exa or Test — on the day or ahead of it — and in its Note window choose "Held by". Another teacher
     there makes the day theirs like a cover (the database tells them; it is in their Today that day; the own
     teacher's Join is closed unless "Own teacher can't join" is unticked). Leave "Held by" empty (or the own
     teacher) for an exam the own teacher holds.
   · Optional: a separate link for that day (the examiner's Join uses it), and "Count in the teacher report":
     the examiner (default) or both teachers.
   · Reports: the student report's Exams and tests table says who held each one; the teacher report counts an exam
     held by another teacher for that teacher (or both, when the mark says so) and lists it.
   Nothing here pays anyone — pay stays in Academic Service.
   PUBLISHED FILES ARE IMMUTABLE — create att-exam.v3.js to change this. */
(function(){
"use strict";
if (String(window.MQ_SUPABASE_PREFIX || "").trim() !== "clsdemo_") return;
if (typeof ATT_FIELDS === "undefined" || typeof attNote !== "function") return;

["E", "X"].forEach(k => { if (ATT_FIELDS[k].indexOf("exam") < 0) ATT_FIELDS[k].push("exam"); });
const PEND = {};                                   /* planId|date → the exam fields from the Note window */
const isEx = k => k === "E" || k === "X";
const linkOk = v => !v || /^https:\/\/\S+$/i.test(v);

/* ---- the Note window: three more fields under "Held by" for Exa / Test ---- */
const note0 = attNote;
attNote = function(planId, ds){
  const out = note0.apply(this, arguments);
  setTimeout(() => dress(planId, ds), 30);
  return out;
};
function byLabel(k){ return isEx(k) ? (k === "E" ? "Exam held by" : "Class test held by") + " (another teacher = like a cover)" : k === "P" ? "Taken by (another teacher → saved as Sub)" : null; }
function dress(planId, ds){
  const form = document.getElementById("mForm"); if (!form || form.querySelector('[data-af="exam"]')) return;
  const sel = form.querySelector('select[name="k"]'), by = form.querySelector('[data-af="by"]'); if (!sel || !by) return;
  const c = DataService.classAt(planId, ds) || {}, pl = DataService.getPlan(planId) || {};
  const box = document.createElement("div");
  box.className = "field span2 axe-box"; box.dataset.af = "exam"; box.style.display = isEx(sel.value) ? "" : "none";
  box.innerHTML =
    '<label>Separate link for that day <small>(optional)</small></label>' +
    '<input class="input" name="examLink" inputmode="url" autocomplete="off" placeholder="https://meet.google.com/…" value="' + esc(c.examLink || "") + '">' +
    '<label class="axe-chk"><input type="checkbox" name="blockOwn"' + (c.blockOwn === false ? "" : " checked") + '> <span>' +
      esc(((DataService.getTeacher(pl.teacherId) || {}).name || "The own teacher").split(" ")[0]) + ' can\'t join that day <small>(the chat stays)</small></span></label>' +
    '<label style="margin-top:8px">Count in the teacher report</label>' +
    '<select class="select" name="credit"><option value="examiner"' + (c.credit === "both" ? "" : " selected") + '>The teacher who holds it</option>' +
      '<option value="both"' + (c.credit === "both" ? " selected" : "") + '>Both teachers</option></select>' +
    '<div class="note axe-note" style="margin:6px 0 0">Another teacher in "held by" gets it in their Today that day, like a cover; they and the own teacher are told.</div>';
  by.insertAdjacentElement("afterend", box);
  relabel(form);
}
function relabel(form){
  const sel = form.querySelector('select[name="k"]'), by = form.querySelector('[data-af="by"] label'); if (!sel || !by) return;
  const t = byLabel(sel.value); if (t) by.textContent = t;
}
document.addEventListener("change", function(e){
  const f = e.target && e.target.closest && e.target.closest("#mForm"); if (!f) return;
  if (e.target.name === "k") setTimeout(() => relabel(f), 0);
}, true);
document.addEventListener("click", function(e){                 /* att-touch's mark buttons */
  if (!e.target.closest || !e.target.closest("[data-axk]")) return;
  setTimeout(() => { const f = document.getElementById("mForm"); if (f) relabel(f); }, 0);
});
/* on Save: keep the three fields for attWrite (and stop a bad link) */
document.addEventListener("submit", function(e){
  const f = e.target; if (!f || f.id !== "mForm" || !f.querySelector('[data-af="exam"]')) return;
  const m = f.closest(".modal"), sel = f.querySelector('select[name="k"]');
  const pid = (m && m.dataset.pid) || NOTE.pid, ds = (m && m.dataset.ds) || NOTE.ds;
  const link = String((f.querySelector('[name="examLink"]') || {}).value || "").trim();
  if (sel && isEx(sel.value) && !linkOk(link)) {
    e.preventDefault(); e.stopImmediatePropagation(); toast("The link should start with https://", "bad"); return;
  }
  if (pid && ds) PEND[pid + "|" + ds] = { examLink: link, blockOwn: !!(f.querySelector('[name="blockOwn"]') || {}).checked,
    credit: (f.querySelector('[name="credit"]') || {}).value === "both" ? "both" : "examiner" };
}, true);
const NOTE = { pid: "", ds: "" };
const note1 = attNote;
attNote = function(planId, ds){ NOTE.pid = planId; NOTE.ds = ds; return note1.apply(this, arguments); };

/* ---- writing ---- */
const ownOf = pid => (DataService.getPlan(pid) || {}).teacherId || "";
const tName = id => ((DataService.getTeacher(id) || {}).name || id || "");
/* a cover planned in the class sheet for that day (never an exam day, never the own teacher) */
function coverOn(pid, ds){
  if (typeof admSubFor !== "function") return null;
  const c = DataService.classAt(pid, ds);
  if (c && isEx(markOf(c))) return null;
  return admSubFor(pid, ds);
}
if (typeof admSubFor === "function") {                         /* v2: an exam day is not "Cover: … — tap Sub" */
  const sf0 = admSubFor;
  admSubFor = function(pid, ds){ const c = DataService.classAt(pid, ds); if (c && isEx(markOf(c)) && c.takenBy) return null; return sf0.apply(this, arguments); };
}
let ASK_EXAM = null;
const write0 = attWrite;
attWrite = function(list, label, noUndo){
  const said = [];
  (list || []).forEach(function(it){
    if (!it || !it.planId) return;
    const key = it.planId + "|" + it.ds, p = PEND[key]; delete PEND[key];
    it.extra = it.extra || {};
    const own = ownOf(it.planId), cur = DataService.classAt(it.planId, it.ds) || {};
    const by = "takenBy" in it.extra ? String(it.extra.takenBy || "") : String(cur.takenBy || "");
    /* v2: Present by another teacher is a Sub */
    if (it.k === "P" && by && by !== own) { it.k = "S"; it.extra.takenBy = by; said.push("Sub · taken by " + tName(by)); }
    /* v2: a planned cover day — Present is the cover teacher's Sub; absences go to the cover teacher */
    const cov = it.k ? coverOn(it.planId, it.ds) : null;
    if (cov && it.k === "P" && !by) { it.k = "S"; it.extra.takenBy = cov.subId; said.push("Cover day · Sub, taken by " + cov.sub); }
    if (it.k === "A" || it.k === "L" || it.k === "T") it.extra.coverBy = cov ? cov.subId : (cur.coverVia === "teacher-cover" ? cur.coverBy || "" : "");
    else if (it.k && it.k !== "N") it.extra.coverBy = "";
    if (isEx(it.k)) { if (p) Object.assign(it.extra, p); }
    else Object.assign(it.extra, { examLink: "", blockOwn: "", credit: "" });
    /* v2: Exa / Test from the sheet (not the Note window) — ask who holds it */
    if (isEx(it.k) && !p && (list || []).length === 1 && !(cur && isEx(markOf(cur)))) ASK_EXAM = { pid: it.planId, ds: it.ds };
  });
  const out = write0.apply(this, arguments);
  if (said.length === 1) setTimeout(() => toast(said[0], "ok", 2600), 60);
  else if (said.length > 1) setTimeout(() => toast(said.length + " cover / sub days saved as Sub", "ok", 2600), 60);
  if (ASK_EXAM) { const q = ASK_EXAM; ASK_EXAM = null; setTimeout(() => askExam(q.pid, q.ds), 250); }
  return out;
};
function askExam(pid, ds){
  if (document.getElementById("mForm")) return;
  attNote(pid, ds);
  setTimeout(function(){
    const f = document.getElementById("mForm"); if (!f || f.querySelector(".axe-ask")) return;
    const sel = f.querySelector('select[name="k"]'), k = sel ? sel.value : "E";
    const n = document.createElement("div"); n.className = "note axe-ask span2";
    n.innerHTML = "<b>Who holds this " + (k === "X" ? "class test" : "exam") + "?</b> Leave “held by” empty for " + esc(tName(ownOf(pid)).split(" ")[0] || "the own teacher") +
      ", or choose another teacher — they get it like a cover. Then Save.";
    const by = f.querySelector('[data-af="by"]'); (by || f.firstChild).insertAdjacentElement("beforebegin", n);
    const s2 = f.querySelector('select[name="takenBy"]'); if (s2) { s2.focus({ preventScroll: true }); s2.scrollIntoView({ block: "center", behavior: "smooth" }); }
  }, 80);
}

/* ---- the note line says it plainly ---- */
if (typeof attNoteLine === "function") {
  const nl0 = attNoteLine;
  attNoteLine = function(c){
    let s = nl0.apply(this, arguments);
    if (c && isEx(markOf(c)) && c.takenBy && c.takenBy !== c.teacherId) {
      s = s.replace(/^Taken by /, (markOf(c) === "E" ? "Exam held by " : "Class test held by "));
      const more = [c.examLink ? "own link" : "", c.credit === "both" ? "counts for both teachers" : "", c.heldAt ? "ticked held" : ""].filter(Boolean);
      if (more.length) s += (s ? " · " : "") + more.join(" · ");
    }
    return s;
  };
}

/* ---- reports ---- */
function heldBy(c){ const id = c.takenBy || c.teacherId, t = DataService.getTeacher(id); return t ? t.name : id || "—"; }
let REP_PLAN = "", REP_MONTH = "";
const sr0 = attStudentReport;
attStudentReport = function(planId, month){ REP_PLAN = planId; REP_MONTH = month || State.month; try { return sr0.apply(this, arguments); } finally { REP_PLAN = ""; } };
const rw0 = attReportWindow;
attReportWindow = function(title, body){
  if (REP_PLAN && /^Attendance report/.test(title)) {
    const month = REP_MONTH || State.month;
    const rows = DataService.getClasses({ planId: REP_PLAN, month: month, notes: true }).filter(c => c.activity === "Exam" || c.activity === "Test")
      .sort((a, b) => a.date.localeCompare(b.date));
    if (rows.length) {
      const tbl = '<h2>Exams and tests</h2><table><tr><th>Date</th><th>Kind</th><th>Held by</th><th>Portion</th><th>Result</th></tr>' + rows.map(c =>
        '<tr><td>' + esc(fmtDate(c.date)) + '</td><td>' + esc(c.activity === "Exam" ? "Exam" : "Class test") + '</td><td>' + esc(heldBy(c)) + '</td><td>' + esc(c.portion || "—") +
        '</td><td>' + esc(c.result || "—") + '</td></tr>').join("") + '</table>';
      body = body.replace(/<h2>Exams and tests<\/h2><table>[\s\S]*?<\/table>/, tbl);
    }
  }
  return rw0.call(this, title, body);
};
attTeacherReport = function(teacherId, month){
  const t = DataService.getTeacher(teacherId); if (!t) return;
  const all = DataService.getClasses({ month: month });
  const exOther = c => isEx(markOf(c)) && c.takenBy && c.takenBy !== c.teacherId;        /* held by another teacher */
  const own = all.filter(c => c.teacherId === teacherId);
  const planIds = {}; own.forEach(c => planIds[c.planId] = 1);
  Logic.sheetPlans(month).filter(p => p.teacherId === teacherId).forEach(p => planIds[p.id] = 1);
  const lines = Object.keys(planIds).map(function(pid){
    const pl = DataService.getPlan(pid); if (!pl) return null;
    const st = DataService.getStudent(pl.studentId) || {};
    const mine = own.filter(c => c.planId === pid), k = x => mine.filter(c => markOf(c) === x).length;
    const gone = mine.filter(c => exOther(c) && c.credit !== "both").length;                /* counted for the examiner */
    const cv = x => mine.filter(c => markOf(c) === x && c.coverBy && c.coverBy !== teacherId).length;   /* v2: the cover teacher's day */
    const p = k("P") + k("E") + k("X") - gone, a = k("A") - cv("A"), l = k("L") - cv("L"), ta = k("T") - cv("T"), s = k("S"), h = p + gone + a;
    return { name: st.name || pl.studentId, course: pl.course || "", days: (pl.days || []).join(" "), p: p, a: a, l: l, t: ta, s: s, x: gone, h: h,
      pct: h ? Math.round((p + gone) * 1000 / h) / 10 : null };
  }).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name));
  const subs = all.filter(c => c.status === "Substitute" && c.takenBy === teacherId);
  const exams = all.filter(c => exOther(c) && c.takenBy === teacherId).sort((a, b) => a.date.localeCompare(b.date));
  const covd = all.filter(c => ["A", "L", "T"].indexOf(markOf(c)) >= 0 && c.coverBy === teacherId && c.teacherId !== teacherId).sort((a, b) => a.date.localeCompare(b.date));
  const sum = k => lines.reduce((x, L) => x + L[k], 0);
  attReportWindow("Teacher attendance report · " + monthLabel(month),
    '<div class="meta"><div><b>Teacher</b>' + esc(t.name) + ' (' + esc(t.id) + ')</div><div><b>Month</b>' + esc(monthLabel(month)) + '</div></div>' +
    '<div class="kpis">' + [[lines.length, "Students"], [sum("p"), "Classes taken"], [sum("a") + sum("l"), "Student absent / leave"], [sum("t"), "Teacher absent"],
        [sum("s"), "Taken by a substitute"], [sum("x"), "Exams / tests held by another teacher"], [subs.length, "Substitute classes for others"], [exams.length, "Exams / tests held for others"], [covd.length, "Cover days not held (absent / leave)"]]
      .map(k => '<div class="kpi"><b>' + k[0] + '</b><span>' + k[1] + '</span></div>').join("") + '</div>' +
    '<h2>Students</h2><table><tr><th>Student</th><th>Course</th><th>Days</th><th class="n">Present</th><th class="n">Absent</th><th class="n">Leave</th><th class="n">Teacher absent</th><th class="n">Substitute</th><th class="n">Exam by other</th><th class="n">Attend %</th></tr>' +
      lines.map(L => '<tr><td><b>' + esc(L.name) + '</b></td><td>' + esc(L.course) + '</td><td>' + esc(L.days || "—") + '</td><td class="n">' + L.p + '</td><td class="n">' + L.a + '</td><td class="n">' + L.l +
        '</td><td class="n">' + L.t + '</td><td class="n">' + L.s + '</td><td class="n">' + L.x + '</td><td class="n">' + (L.pct === null ? "—" : L.pct + "%") + '</td></tr>').join("") + '</table>' +
    (subs.length ? '<h2>Classes taken as a substitute</h2><table><tr><th>Date</th><th>Student</th><th>Usual teacher</th></tr>' + subs.sort((a, b) => a.date.localeCompare(b.date)).map(function(c){
      const st = DataService.getStudent(c.studentId) || {}, reg = DataService.getTeacher(c.teacherId) || {};
      return '<tr><td>' + esc(fmtDate(c.date)) + '</td><td>' + esc(st.name || c.studentId) + '</td><td>' + esc(reg.name || "—") + '</td></tr>'; }).join("") + '</table>' : "") +
    (exams.length ? '<h2>Exams and tests held for others</h2><table><tr><th>Date</th><th>Kind</th><th>Student</th><th>Usual teacher</th><th>Counted for</th><th>Result</th></tr>' + exams.map(function(c){
      const st = DataService.getStudent(c.studentId) || {}, reg = DataService.getTeacher(c.teacherId) || {};
      return '<tr><td>' + esc(fmtDate(c.date)) + '</td><td>' + esc(c.activity === "Exam" ? "Exam" : "Class test") + '</td><td>' + esc(st.name || c.studentId) + '</td><td>' + esc(reg.name || "—") +
        '</td><td>' + (c.credit === "both" ? "Both teachers" : "This teacher") + '</td><td>' + esc(c.result || "—") + '</td></tr>'; }).join("") + '</table>' : "") +
    (covd.length ? '<h2>Cover days not held</h2><table><tr><th>Date</th><th>Student</th><th>Usual teacher</th><th>Mark</th></tr>' + covd.map(function(c){
      const st = DataService.getStudent(c.studentId) || {}, reg = DataService.getTeacher(c.teacherId) || {};
      return '<tr><td>' + esc(fmtDate(c.date)) + '</td><td>' + esc(st.name || c.studentId) + '</td><td>' + esc(reg.name || "—") + '</td><td>' + esc(c.status || ATT_LABEL[markOf(c)] || "") + '</td></tr>'; }).join("") + '</table>' : ""));
};

const st = document.createElement("style");
st.textContent = ".axe-box{display:flex;flex-direction:column;gap:6px;padding:10px 12px;border-radius:12px;background:rgba(201,169,97,.08);border:1px dashed rgba(201,169,97,.45)}" +
  ".axe-box > label{margin:0}.axe-chk{display:flex!important;align-items:center;gap:8px;font-weight:600;text-transform:none!important;letter-spacing:0!important}" +
  ".axe-chk input{width:18px;height:18px;accent-color:#c9a961}.axe-chk small{font-weight:500;opacity:.75}" +
  ".axe-ask{margin:0 0 4px;padding:10px 12px;border-radius:12px;background:rgba(201,169,97,.14);border:1px solid rgba(201,169,97,.5);animation:axeIn .35s ease both}.axe-ask b{display:block;margin-bottom:2px}" +
  "@keyframes axeIn{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}@media (prefers-reduced-motion:reduce){.axe-ask{animation:none}}";
document.head.appendChild(st);
})();
