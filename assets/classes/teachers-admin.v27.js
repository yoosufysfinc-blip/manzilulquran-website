/* v27 (2026-12-30, needs clsdemo-lock-v1.sql): = v26 + the teacher link has its lock built in: Access says so, shows
   until when the link works (30 days without use ends it), and the WhatsApp message tells the teacher how to sign in.
   PUBLISHED FILES ARE IMMUTABLE — create teachers-admin.v28.js to change this.
/* v26 (2026-12-17): = v25 + A TEACHER'S OWN COUNT IS WHAT THEY TOOK (needs att-exam.v2 / clsdemo-cover-v3):
   · Attendance tab: "Classes held" counts the classes this teacher took — their own students' days minus the days
     another teacher took (Sub, an exam held by another teacher, a cover day), plus Sub / cover / exam days they took
     for other teachers. Two more tiles: "Sub / cover for others" and "Taken by others". The other teachers'
     students they took show in the table and the day-by-day grid with a Cover badge. A cover day marked absent /
     leave / teacher absent counts for the cover teacher.
   · Students tab: "Cover & sub · today" (planned for today, exams too) and "Taken for other teachers · this month".
   PUBLISHED FILES ARE IMMUTABLE — create teachers-admin.v27.js to change this.
/* v25 (2026-12-17): = v24 + EXAMS AND CLASS TESTS (clsdemo-exam-v1.sql): an exam or class test held by another
   teacher (arranged in the attendance — Exa / Test with "held by") shows in Cover classes, Coming covers, the cover
   tool and a teacher's Covers tab with an Exam / Class test badge; it is changed or taken away in the attendance,
   so it has no Cancel or Change teacher here.
   PUBLISHED FILES ARE IMMUTABLE — create teachers-admin.v26.js to change this.
/* v24 (2026-12-17): = v23 + (no new SQL)
   · A LEAVE OF SEVERAL DAYS, ALL AT ONCE: the cover tool shows each class once for all the days of the leave — its
     day chips (✓ covered · ! marked · ○ to cover), one teacher for every day (ranked by how many of those days they
     are free: "free all 5 days", "free 3 of 5"), one note, one Meet link; "Save for 5 days". "Day by day" opens that
     class's days to choose a different teacher on some day; "All days together" folds them back. "Save all covers"
     saves every class of every day in one go; a day the chosen teacher already has a class is left to choose by day.
   · The cover tool has From and To: choosing a teacher who is on leave fills in the days of the leave by itself;
     any span of days can be chosen too.
   · COVERS, AT A GLANCE: Cover classes, Coming covers and a teacher's Covers tab show each cover as a card — a date
     tile, the time, the student or batch, the two teachers as faces with an arrow, and its state with an icon.
   PUBLISHED FILES ARE IMMUTABLE — create teachers-admin.v25.js to change this.
/* v23 (2026-12-15): PHASE 2 (needs clsdemo-phase2-v1.sql)
   · COVER OPTIONS on each class in the cover tool: an extra Meet link for that day (optional — the cover teacher's
     and the student's Join use it) and "<own teacher> can't join that day" (on by default; their chat stays). A
     covered row says which were set. In Cover classes, a planned class cover can change both (also one made from
     the attendance's Sub mark).
   · LEAVE: "Arrange cover" on a leave opens the cover tool with an "All N days" chip — every class of every leave
     day in one list, by day, each with who is free; "Save all" saves them together. A leave for some classes only
     shows only those classes.
   PUBLISHED FILES ARE IMMUTABLE — create teachers-admin.v24.js to change this.
/* v22 (2026-12-15): PHASE 1 (needs clsdemo-phase1-v1.sql)
   · COVER TOOL: the day's attendance shows as soon as the day is picked (clsdemo_tsubadmin 'day') — a class marked
     Completed / Exam / Leave says so on its row with no Save button; a class marked Student Absent says so too but
     a cover can still be saved (the cover stays when the student is absent — the cover teacher is recorded as present)
   · COVER CLASSES list: "Came · student absent" for a cover whose teacher ticked Class done on an absent day, and a
     "Count as Sub" switch for it (tsubadmin 'count') — not counted unless the admin turns it on; the teacher's Covers
     tab shows the same
   · TEACHER PROFILE · Students & Attendance: a student who stopped this month, or moved to another teacher, stays in
     the teacher's month with the days up to the last day with this teacher ("Stopped · last class 12 Dec" / "Moved")
   /* v21 (2026-12-11): COVER CLASSES. The Teachers bar has "Cover classes" (with how many are coming): the list of every
   cover arranged — today and coming, and the past 30 days — each with who is away, who covers and whether it is done
   (✓ when the covering teacher ticked "Class done" on the teacher page, or Sub is marked). Tap one: change the
   teacher, cancel, or WhatsApp the covering teacher. ＋ Cover a class opens the cover tool, which is quicker now:
   the best free teacher is already chosen for each class, and "Save all" saves them in one go.
/* v20 (2026-12-10): ANOTHER TIME ON SOME DAYS (times.v1.js) — a class at 7:00 PM but 7:30 PM on Fridays. The cover
   tool (which classes, who is free, the WhatsApp message), the free-time checks and "who's free" use that day's
   time; the student lines say "7:00 PM · Fri 7:30 PM". Nothing else changed from v19.
/* v19 (2026-12-09): the attendance sheet's handle — swipe up for full screen, swipe down to come back, swipe down
   again to close (phone and mouse). A small style block goes in with it.
   v18 (2026-12-09): the attendance's Note can open a teacher's profile ("open-teacher") or the cover tool for that
   teacher and day ("open-cover") — att-touch.v1.js on portal/demo/attendance/. The attendance closes first.
   v17 (2026-12-09): a BATCHES tab in the teacher's profile — the teacher's batches and the month's batch classes from
   the batch attendance (clsdemo_batt_a 'teacher', clsdemo-batch-att.sql): held, taken as substitute, teacher absent,
   covered by others, day by day, and the covers planned ahead. A Sub chosen on the day and a cover planned in advance
   count the same. A batch opens its Classes tab. The header shows the number of batches.
   The COVER tool now lists the teacher's BATCH classes of that day too, with the same ranking (free time, clashes —
   batch classes and batch covers included), suggestions, note and WhatsApp; saved with batt_a cover_save. The Covers
   tab and "Coming covers" show batch covers next to the student classes.
   v16 (2026-12-08): the class chat in a teacher's student view is the WhatsApp-style chat (chat.v3.js) — the office
   can reply there; permission text says 30 days.
 =================================================================
   ░░  ManzilulQuran — TEACHERS WORKSPACE (admin)  v15  ░░
   v15 = v14 + a calm Teachers tab and nothing left from Academic Service (2026-12-06):
   · one line of numbers, the search, ONE language dropdown (Malayalam, English, Tamil, Urdu, Kannada, Hindi,
     Arabic — always in this order, with how many teach in each), New teacher / Who's free / Cover a class as
     small buttons inside the tab (the top bar's "+" makes a new teacher here)
   · a teacher card: name, ID · courses, the languages in the same order, one quiet status (Inactive · Details
     pending · Leave waiting · new) — no "No profile" on every card
   · no reads of Academic Service (mq_settings) and no calls to the switched-off backup (as_view / as_sync)
   · the attendance sheet is told when it is closed (no refreshing in the background) and when it opens again
   · "Classes without a class sheet" says it plainly, without the "type an MQ ID" box
   v14 = v13 + THE DEMO STANDS ON ITS OWN (clsdemo-standalone-v1.sql): the teachers and students are the class
   sheet's own — every teacher shows (Active first, then Inactive by the day they went inactive, with that day),
   no "Office to confirm" / "Not in Academic Service", no Academic Service backup in Settings. Settings gets
   "Students & teachers" and "Changes" (standalone.v1.js draws them). Wording without Academic Service.
   v13 = v12 + THE TEACHER'S DETAILS: the profile head shows age · place · qualification · experience and a "Details"
   button (newteacher.v2.js opens the editor); a card shows "Details pending" while date of birth, place, gender or
   qualification is empty.
   v12 = v11 + "Classes without a class sheet" is clear: a class is covered when its student has a sheet
   (one class sheet per student — no "Same class" any more); a second class of a student who has a sheet is
   shown as that, with Remove for one made here. Test classes never wait for the office. The month's
   calendars are made from the attendance's month set-up, or from the "Needs attention" panel (not Settings).
   v11 = v10 + NEW TEACHER here (newteacher.v1.js — waits in Academic Service → Review), find teachers by
   LANGUAGE (chips + typing a language), "Office to confirm" on new teachers, and Cover a class keeps
   finding a teacher (search + language) apart from adding a new one.
  
   v10 = v9 + the languages a teacher can teach in (card + teacher sheet; saved on the Academic
   Service teacher by clsdemo_teacher_langs, clsdemo-lang-v1.sql).
  
   v9 = v8 + a class whose student already has a sheet offers Remove (made
   here by mistake) instead of Create sheet — one class sheet per student.
   
   -----------------------------------------------------------------
   Loaded by the Classes admin AFTER its main script (demo first).
   Needs api.v10.js, engine.v1.js, catalog.v2.js and chat.v2.js, and the
   page's own helpers: $, escapeHtml, toast, openModal, closeModal,
   shareUrl, classes, courses, mqUrl, currentWs, openForm, openShare,
   loadClasses, applyView, editingId.

   v4:
   · THIS CLASS SHEET'S TEACHERS ONLY ("wing"): teachers of the students
     that have a class sheet here, teachers added through this class
     sheet's attendance link, and teachers with a profile here.
   · Each class sheet row shows its teacher (from Academic Service).
   · CLASSES WITHOUT A CLASS SHEET: Active Academic Service classes of
     this class sheet's students (or added through its attendance link)
     that have no sheet yet — one tap makes the sheet (calendar is still
     added by hand). "+ New class sheet" offers: from Academic Service ·
     new student + class (through the attendance link, so the office
     reviews it and sets the fee) · class sheet only.
   · STUDENT SIGN-IN in the class sheet form: phone + date of birth,
     on/off, sign out all devices (<prefix>sadmin).
   · The attendance button shows only on the main screens: hidden while a
     window or the attendance sheet is open; on a computer it sits in the
     top bar. The attendance sheet opens as a 90% sheet with its own ✕.
     It opens the link for this class sheet (?cs=demo) and hears when a
     class is added there.

   WHERE THE DATA COMES FROM
   · Teachers, their students (plans) and attendance → Academic Service
     (mq_teachers, mq_plans, mq_students, mq_classes, mq_holidays).
     READ ONLY. The attendance shown is exactly what the class admin
     marked there.
   · Study material and the class-sheet link → this page's own class
     sheets, matched by MQ ID (Student ID = mqId).
   · Profiles, notices, leave, availability, settings → <prefix>tadmin
     (clsdemo-teachers-v1.sql). Until that SQL is run, those parts say
     so and everything read-only still works.

   ALSO HERE: Settings (attendance link) and the fixed attendance button
   in the bottom-right corner that opens the attendance sheet over this
   page and keeps it loaded, so going back and forth is instant.

   v5:
   · COVER CLASSES: "Cover a class" (Teachers bar, a teacher's sheet, an
     approved leave) — pick the day, then a covering teacher for each of
     the absent teacher's classes; free teachers first. The covering
     teacher sees only first name, course, time, material and a Join for
     that day (clsdemo_tsubadmin / tsubs_me / tsubjoin). A teacher's sheet
     has a Covers tab.
   · ACADEMIC SERVICE BACKUP: lists are read through the class sheet's
     kept copy (clsdemo_as_view; a kept copy shows "Not in Academic
     Service"); the copy is refreshed in the background (clsdemo_as_sync);
     Settings → Academic Service backup → review and send records back in
     3 steps (clsdemo_as_restore); download a JSON backup.
   v6: PAUSE + STOP from the attendance link reach the class sheet list:
   rows show "Paused · restarts …" / "Last class …"; a stopped class (last
   day passed) keeps its row until the sheet is turned off; on load the
   sheets whose class ended are turned off (clsdemo_sheet_autoend) and the
   admin is told; no cover on a paused day.
   v7: the demo class sheet's attendance is its OWN (portal/demo/attendance/,
   clsdemo-own-v1.sql) — no attendance link to set, the Attendance button
   always opens it; student sign-in is off unless switched on in Edit.
   v8: + New opens the two-part New class (newclass.v1.js: class + calendar,
   one save); Settings makes the calendars of a month; the "send back to
   Academic Service" screen is hidden (the kept copy, the download and the
   "Not in Academic Service" marks stay); TA_API lets newclass.v1.js use
   this file's lists and helpers.
   PUBLISHED FILES ARE IMMUTABLE. Create teachers-admin.v10.js to change this.
   ================================================================= */
(function(){
"use strict";

const TA = {
  loaded: false, loading: null, error: "",
  teachers: [], plans: [], students: {}, holidays: [],
  profiles: {}, avail: {}, leaves: [], unseen: {}, settings: {}, noSql: false,
  att: {},                       // month → { planId → { date → record } }
  month: "", open: null, tab: "students", student: null, notes: {}, q: "", lang: "",
  linkName: "", signins: {}, siMissing: false, asOpen: false,
  subs: [], subsLoaded: false, backup: null, viaCopy: false
};
const DOWS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const WEEK = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const MON_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const STATUS_MARK = { "Completed":"P", "Student Absent":"A", "Teacher Absent":"T", "Student Leave":"L",
                      "Substitute":"S", "Note":"N", "Rescheduled":"R", "Cancelled":"C" };
const MARK_LABEL = { P:"Present", S:"Substitute", E:"Exam", X:"Test", A:"Absent", L:"Leave", T:"Teacher absent",
                     N:"Note", R:"Rescheduled", C:"Cancelled", U:"Not marked", H:"Holiday" };
const HELD = { P:1, S:1, E:1, X:1 };
const PERMS = [
  ["join",     "Join button",       "Today's class link for each student"],
  ["invite",   "Send invites",      "WhatsApp invite with the student's join link"],
  ["material", "Study material",    "The books allotted on each class sheet"],
  ["att",      "Attendance",        "Marks from the attendance"],
  ["chat",     "Chat with students","Text, voice and files, kept 30 days; the office can read and reply"]
];
const ATT_KEY = "mq_att_link_" + (window.MQ_SUPABASE_PREFIX || "");
const e = s => escapeHtml(s == null ? "" : String(s));
const pad = n => String(n).padStart(2, "0");

/* ---------------- dates (academy clock) ---------------- */
function today(){ return istTodayISO(); }
function curMonth(){ return today().slice(0, 7); }
function monthDays(m){ const [y, mo] = m.split("-").map(Number); return new Date(Date.UTC(y, mo, 0)).getUTCDate(); }
function dowOf(ds){ return DOWS[new Date(ds + "T00:00:00Z").getUTCDay()]; }
function monthLabel(m){ const [y, mo] = m.split("-").map(Number); return MON_NAMES[mo - 1] + " " + y; }
function shiftMonth(m, n){ let [y, mo] = m.split("-").map(Number); mo += n; while(mo < 1){ mo += 12; y--; } while(mo > 12){ mo -= 12; y++; } return y + "-" + pad(mo); }
function fmtD(ds){ try{ return new Date(ds + "T00:00:00").toLocaleDateString("en-IN", { weekday:"short", day:"numeric", month:"short" }); }catch(x){ return ds; } }
function fmtDob(ds){ try{ return new Date(ds + "T00:00:00").toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric" }); }catch(x){ return ds; } }
function fmtRange(l){ return l.from === l.to ? fmtD(l.from) : fmtD(l.from) + " – " + fmtD(l.to); }
function dayCount(l){ return Math.round((Date.parse(l.to) - Date.parse(l.from)) / 864e5) + 1; }
function ago(ts){
  if(!ts) return "never";
  const s = (Date.now() - new Date(ts).getTime()) / 1000;
  if(s < 90) return "just now"; if(s < 3600) return Math.round(s / 60) + " min ago";
  if(s < 86400) return Math.round(s / 3600) + " h ago";
  return new Date(ts).toLocaleDateString("en-IN", { day:"numeric", month:"short" });
}
function initials(n){ return String(n || "?").split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join("").toUpperCase(); }
function digits(v){ return String(v || "").replace(/\D/g, ""); }
function toMin(t){ const m = /^(\d{1,2}):(\d{2})/.exec(t || ""); return m ? (+m[1]) * 60 + (+m[2]) : null; }
function minTo(m){ return pad(Math.floor(m / 60)) + ":" + pad(m % 60); }

/* ---------------- Academic Service data ---------------- */
function dayName(d){ if(typeof d === "number") return DOWS[d] || ""; const s = String(d || "").slice(0, 3); return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase(); }
function planDays(p){ return (p.days || []).map(dayName).filter(Boolean); }
function isHoliday(ds){ return TA.holidays.find(h => ds >= h.from && ds <= (h.to || h.from)) || null; }
function scheduled(p, ds){
  if(p.startDate && ds < p.startDate) return false;
  if(p.endDate && ds > p.endDate) return false;
  if(isHoliday(ds)) return false;
  const d = planDays(p);
  return d.length ? d.indexOf(dowOf(ds)) >= 0 : false;
}
function markOf(rec){
  if(!rec) return "";
  if(rec.status === "Completed") return rec.activity === "Exam" ? "E" : rec.activity === "Test" ? "X" : "P";
  return STATUS_MARK[rec.status] || "";
}
/* ---------------- v4: this class sheet's wing ---------------- */
let WING = { ref: null, len: -1, set: {} };
function wingSet(){
  const cl = typeof classes !== "undefined" ? classes : [];
  if(WING.ref !== cl || WING.len !== cl.length){
    const s = {};
    cl.forEach(c => {
      const id = String(c["mqId"] || "").toUpperCase() || (/^MQ\d+$/i.test(String(c["Student ID"] || "")) ? String(c["Student ID"]).toUpperCase() : "");
      if(id) s[id] = 1;
    });
    WING = { ref: cl, len: cl.length, set: s };
  }
  return WING.set;
}
function byLink(r){ return !!(r && TA.linkName && r.addedVia === "admin-link" && r.addedBy === TA.linkName); }
function inWing(p){ return !!p; }   /* v14: every class here is this sheet's */
const T_LANGS = ["Malayalam", "English", "Tamil", "Urdu", "Kannada", "Hindi", "Arabic"];
const tLangs = t => (t && Array.isArray(t.languages) ? t.languages : []);
/* typing a language ("tamil", "urdu") finds the teachers who teach in it */
function langOfQ(q){ q = String(q || "").trim().toLowerCase(); return q.length >= 3 ? T_LANGS.find(l => l.toLowerCase().indexOf(q) === 0) || "" : ""; }
function tMatchV15(t, q, lang){ return lang === "-" ? !tLangs(t).length && tMatch(t, q, "") : tMatch(t, q, lang); }
function tMatch(t, q, lang){
  if(lang && tLangs(t).indexOf(lang) < 0) return false;
  if(!q) return true;
  const ql = langOfQ(q);
  return (t.name + " " + t.id).toLowerCase().indexOf(q.toLowerCase()) >= 0 || (ql && tLangs(t).indexOf(ql) >= 0);
}
const toConfirm = t => t && t.reviewed === false && t.addedVia === "class-sheet";
/* v13: the teacher's own details (newteacher.v2.js edits them) */
const detPending = t => ["dob", "place", "gender", "qualification"].filter(k => !String((t && t[k]) || "").trim()).length;
function detLine(t){
  const age = window.NT && NT.ageOf ? NT.ageOf(t.dob) : "";
  return [age !== "" ? "Age " + age : "", t.place, t.qualification, t.experience ? t.experience + " yrs teaching" : ""].filter(Boolean).map(e).join(" · ");
}
function wingTeachers(){
  const off = t => (t.status || "Active") !== "Active";
  return TA.teachers.filter(t => t && !t._gone).map((t, i) => [t, i])
    .sort((a, b) => off(a[0]) - off(b[0]) || (off(a[0]) ? String(b[0].inactiveAt || "").localeCompare(String(a[0].inactiveAt || "")) : 0) || a[1] - b[1]).map(x => x[0]);
}
function teacherPlans(tid){ return TA.plans.filter(p => p.teacherId === tid && (p.status || "Active") === "Active" && inWing(p)); }
/* v22: the students who stopped this month, or moved to another teacher — with the days up to their last day with this teacher */
function pastPlans(tid, m){
  const m0 = m + "-01", m1 = m + "-" + pad(monthDays(m)), att = TA.att[m] || {}, out = [];
  TA.plans.forEach(p => {
    if(!inWing(p)) return;
    const own = p.teacherId === tid, active = (p.status || "Active") === "Active";
    if(own && active) return;
    const marks = att[p.id] || {};
    const mine = Object.keys(marks).filter(ds => marks[ds] && (marks[ds].teacherId ? marks[ds].teacherId === tid : own)).sort();
    if(own && p.endDate && p.endDate >= m0 && (p.startDate || "") <= m1){
      out.push(Object.assign({}, p, { _past: { why: "ended", since: p.endDate }, _upto: p.endDate < m1 ? p.endDate : "", _tid: tid }));
    } else if(!own && mine.length){
      const ch = p.teacherChangedFrom || "", upto = ch ? addDaysISO(ch, -1) : mine[mine.length - 1];
      out.push(Object.assign({}, p, { _past: { why: "moved", since: ch }, _upto: upto < m1 ? upto : "", _tid: tid, teacherId: tid }));
    }
  });
  return out;
}
function pastNote(p){
  if(!p._past) return "";
  return `<small class="ta-past">${p._past.why === "moved" ? "Moved to another teacher" + (p._past.since ? " from " + e(fmtD(p._past.since)) : "") : "Stopped · last class " + e(fmtD(p._past.since))}</small>`;
}
function attToken(v){ const m = /[#?&]k=([^&#]+)/.exec(v || ""); return m ? decodeURIComponent(m[1]) : ""; }
function linkNameFrom(rows){
  const tok = attToken(attLink()); if(!tok) return "";
  const r = (rows || [])[0], list = r ? (r.value !== undefined ? r.value : []) : [];
  const l = (Array.isArray(list) ? list : []).find(x => x && x.token === tok);
  return l ? String(l.name || "") : "";
}
function studentName(id){ return (TA.students[id] && TA.students[id].name) || id || "—"; }
function teacher(tid){ return TA.teachers.find(t => t.id === tid); }
function sheetFor(mqId){
  if(typeof classes === "undefined" || !mqId) return null;
  const list = classes.filter(c => String(c["mqId"] || c["Student ID"] || "").toUpperCase() === String(mqId).toUpperCase());
  return list.find(c => (c["Status"] || "Active") === "Active") || list[0] || null;
}

async function taLoad(force){
  if(TA.loading) return TA.loading;
  if(TA.loaded && !force) return;
  TA.loading = (async function(){
    TA.error = "";
    try{
      const [asl, prof, links] = await Promise.all([
        readAs(), tAdminList().catch(() => ({ result:"error", missing:true })),
        Promise.resolve([])
      ]);
      const [ts, ps, ss, hs] = asl;
      TA.linkRows = links;
      TA.teachers = ts.filter(t => (t.kind || "teacher") !== "staff")
        .sort((a, b) => ((a.status || "Active") !== "Active") - ((b.status || "Active") !== "Active") || String(a.name).localeCompare(String(b.name)));
      TA.plans = ps;
      TA.students = {}; ss.forEach(s => { TA.students[s.id] = s; });
      TA.holidays = hs;
      applyList(prof);
      TA.linkName = linkNameFrom(TA.linkRows);
      TA.att = {};
      TA.loaded = true;
      loadSubs();
      autoEnd();
    }catch(err){
      console.error(err);
      TA.error = String(err && err.message || err);
    }finally{ TA.loading = null; }
  })();
  return TA.loading;
}
function applyList(out){
  if(out && out.result === "success"){
    TA.noSql = false;
    TA.profiles = {}; (out.profiles || []).forEach(p => { TA.profiles[p.teacherId] = p; });
    TA.avail = out.avail || {}; TA.leaves = out.leaves || []; TA.unseen = out.unseen || {};
    TA.settings = out.settings || {};
    if(TA.settings.attendanceLink !== undefined) setAttLink(TA.settings.attendanceLink || "", true);
  } else {
    TA.noSql = !!(out && (out.missing || /not set up|404/i.test(out.error || "")));
    if(out && out.signedOut) return;
  }
}
async function taRefreshList(){ try{ applyList(await tAdminList()); }catch(x){} }

async function loadMonth(m){
  if(TA.att[m]) return TA.att[m];
  const by = {};
  try{
    const rows = await readAsClasses(m + "-01", m + "-" + pad(monthDays(m)));
    rows.forEach(r => {
      if(!r.planId || !r.date) return;
      const box = by[r.planId] = by[r.planId] || {};
      const keyed = r.id === r.planId + "-" + r.date.replace(/-/g, "");
      if(!box[r.date] || keyed) box[r.date] = r;
    });
  }catch(err){ console.error(err); toast("Could not read the attendance", true); }
  TA.att[m] = by;
  return by;
}
/* one student-month: marks per day + totals */
function monthSummary(p, m){
  const marks = (TA.att[m] || {})[p.id] || {}, n = monthDays(m), t = today();
  const s = { days: {}, P:0, S:0, E:0, X:0, A:0, L:0, T:0, N:0, R:0, C:0, U:0, held:0, sched:0 };
  for(let i = 1; i <= n; i++){
    const ds = m + "-" + pad(i);
    if(p._upto && ds > p._upto) continue;                                                       /* v22: past with this teacher */
    const k = p._tid && marks[ds] && marks[ds].teacherId && marks[ds].teacherId !== p._tid ? "" : markOf(marks[ds]);
    if(k){ s.days[ds] = k; s[k]++; if(HELD[k]) s.held++; }
    else if(isHoliday(ds)) s.days[ds] = "H";
    else if(scheduled(p, ds)){ s.days[ds] = ds <= t ? "U" : "F"; if(ds <= t) s.U++; }
    if(scheduled(p, ds) && ds <= t) s.sched++;
  }
  const base = s.held + s.A + s.L;
  s.pct = base ? Math.round(s.held / base * 100) : null;
  return s;
}

/* =================================================================
   WORKSPACE
   ================================================================= */
/* v2: painted BEFORE the switch shows the workspace, as separate blocks
   (--i stagger) like the other two workspaces, and never repainted while
   its entrance is still moving — that repaint was the jerk in v1. */
window.taOpenWorkspace = async function(){
  if(!TA.loaded){ paintLoading(); await taLoad(); }
  paintWorkspace();
};
function wsRoot(){ return $("wsTeachers"); }
function moving(){ const w = wsRoot(); return !!(w && (w.classList.contains("ws-in") || w.classList.contains("ws-out"))); }
function paintLoading(){ const r = wsRoot(); r._html = ""; r.innerHTML = '<div class="loading" style="--i:2"><div class="loading-spin"></div><div>Loading teachers…</div></div>'; }

function pendingFor(tid){ return TA.leaves.filter(l => l.teacherId === tid && (l.leave || {}).status === "pending"); }

function paintWorkspace(){
  const root = wsRoot(); if(!root) return;
  if(moving()){ clearTimeout(root._later); root._later = setTimeout(paintWorkspace, 400); return; }
  if(TA.error){
    root.innerHTML = `<div class="empty-state">Could not read the teachers.<br><small style="color:var(--err)">${e(TA.error)}</small><br><br>
      <button class="btn-outline" data-ta="reload">Try again</button></div>`;
    return;
  }
  const active = wingTeachers().filter(t => (t.status || "Active") === "Active");
  const withProfile = active.filter(t => TA.profiles[t.id]).length;
  const studs = new Set(TA.plans.filter(p => p.teacherId && (p.status || "Active") === "Active" && inWing(p)).map(p => p.studentId)).size;
  const waiting = TA.leaves.filter(l => (l.leave || {}).status === "pending");
  $("wsCountTeachers").textContent = active.length;
  const html = `
  <div class="ta-line" style="--i:2"><b>${active.length}</b> teacher${active.length === 1 ? "" : "s"}<i>·</i><b>${studs}</b> student${studs === 1 ? "" : "s"}${withProfile ? `<i>·</i><b>${withProfile}</b> with a profile` : ""}</div>
  <div class="ta-top" style="--i:3">
  ${TA.noSql ? `<div class="ta-note warn"><b>Teacher profiles are not switched on yet.</b> Run <code>clsdemo-teachers-v1.sql</code> in Supabase.</div>` : ""}
  ${waiting.length ? `<div class="ta-alerts">${waiting.map(l => { const t = teacher(l.teacherId) || { name: l.teacherId };
     return `<button class="ta-alert" data-ta="open" data-id="${e(l.teacherId)}" data-tab="notices">
       <span class="ta-al-ic">🗓</span><span><b>${e(t.name)}</b> asked for leave · ${e(fmtRange(l.leave))}</span><span class="ta-al-go">Review ›</span></button>`; }).join("")}</div>` : ""}
  </div>
  <div class="ta-tools" style="--i:4">
    <label class="list-search">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
      <input type="search" id="taQ" placeholder="Name or ID" value="${e(TA.q)}" autocomplete="off" aria-label="Find teachers" />
    </label>
    <div class="ta-lsel"><select id="taLangSel" aria-label="Teaches in">${langChips()}</select></div>
  </div>
  <div class="ta-acts" style="--i:4">
    <button type="button" class="ta-act" data-ta="tnew"><span aria-hidden="true">＋</span>New teacher</button>
    <button type="button" class="ta-act" data-ta="tfree">Who's free</button>
    <button type="button" class="ta-act cvx-bar" data-ta="covlist">Cover classes${covCount() ? `<i class="cvx-n">${covCount()}</i>` : ""}</button>
  </div>
  <div class="ta-list" style="--i:5">${listHtml()}</div>`;
  if(root._html === html) return;            // nothing changed: leave the DOM (and any motion) alone
  root._html = html; root.innerHTML = html;
}
/* v15: one dropdown, the languages always in the same order, each with how many teachers teach in it */
function langChips(){
  const all = wingTeachers().filter(t => (t.status || "Active") === "Active");
  const none = all.filter(t => !tLangs(t).length).length;
  return `<option value=""${TA.lang ? "" : " selected"}>All languages</option>` +
    T_LANGS.map(l => { const n = all.filter(t => tLangs(t).indexOf(l) >= 0).length;
      return n || TA.lang === l ? `<option value="${l}"${TA.lang === l ? " selected" : ""}>${l} · ${n}</option>` : ""; }).join("") +
    (none ? `<option value="-"${TA.lang === "-" ? " selected" : ""}>Languages not set · ${none}</option>` : "");
}
const langsInOrder = t => T_LANGS.filter(l => tLangs(t).indexOf(l) >= 0);
function listHtml(){
  const q = TA.q.trim();
  const list = wingTeachers().filter(t => tMatchV15(t, q, TA.lang));
  return list.map(cardHtml).join("") || (q || TA.lang ? '<div class="empty-state">No teachers match.</div>'
    : '<div class="empty-state">No teachers yet — tap <b>New teacher</b>.</div>');
}
function cardHtml(t, i){
  const ps = teacherPlans(t.id), pr = TA.profiles[t.id], off = (t.status || "Active") !== "Active";
  const courses = [...new Set(ps.map(p => p.course).filter(Boolean))].join(", ");
  const wd = dowOf(today()), todayN = ps.filter(p => scheduled(p, today()) && planDays(p).indexOf(wd) >= 0).length;
  const chip = (off ? '<span class="ta-chip off">Inactive' + (t.inactiveAt ? " since " + e(fmtD(t.inactiveAt)) : "") + '</span>'
    : pr && !pr.active ? '<span class="ta-chip off">Profile off</span>' : "");
  const lv = pendingFor(t.id).length, un = TA.unseen[t.id] || 0;
  return `<button class="ta-card${off ? " paused" : ""}${i < 12 ? " rv" : ""}" style="--r:${Math.min(i, 12)}" data-ta="open" data-id="${e(t.id)}">
    <span class="ta-av">${e(initials(t.name))}</span>
    <span class="ta-mid"><b>${e(t.name)}</b><small>${e(t.id)}${courses ? " · " + e(courses) : ""}</small>
      <span class="ta-chips">${chip}${detPending(t) ? '<span class="ta-chip warn">Details pending</span>' : ""}${lv ? `<span class="ta-chip warn">Leave waiting</span>` : ""}${un ? `<span class="ta-chip new">${un} new</span>` : ""}</span>
      <span class="ta-lline">${langsInOrder(t).length ? e(langsInOrder(t).join(" · ")) : '<em>Languages not set</em>'}</span></span>
    <span class="ta-nums"><b>${ps.length}</b><small>students</small>${todayN ? `<em>${todayN} today</em>` : ""}</span>
  </button>`;
}

/* =================================================================
   TEACHER SHEET
   ================================================================= */
function ensureSheet(){
  if($("taModal")) return;
  const d = document.createElement("div");
  d.className = "modal-backdrop sheet-backdrop ta-backdrop";
  d.id = "taModal";
  d.innerHTML = '<div class="modal ta-sheet" role="dialog" aria-modal="true" aria-labelledby="taName"><div class="sheet-grab" aria-hidden="true"></div><div id="taSheetIn"></div></div>';
  document.body.appendChild(d);
  d.addEventListener("click", ev => { if(ev.target === d) closeModal("taModal"); });
  if(typeof sheetDrag === "function") sheetDrag([d.querySelector(".sheet-grab")], d.querySelector(".ta-sheet"), () => closeModal("taModal"));
}
async function openTeacher(tid, tab){
  ensureSheet();
  TA.open = tid; TA.tab = tab || "students"; TA.student = null;
  TA.month = TA.month || curMonth();
  paintSheet();
  openModal("taModal");
  loadBatt(tid, TA.month).then(() => { if(TA.open === tid) paintSheet(); });
  await loadMonth(TA.month);
  if(TA.tab === "notices") await loadNotes(tid);
  paintSheet();
}
const TA_LANGS = ["Malayalam", "English", "Tamil", "Urdu", "Kannada", "Hindi", "Arabic"];
let TA_LSAVE = null;
async function saveLang(tid, lang, btn){
  const t = teacher(tid); if(!t) return;
  const was = (t.languages || []).slice(), i = was.indexOf(lang);
  const next = i >= 0 ? was.filter(x => x !== lang) : was.concat([lang]);
  t.languages = TA_LANGS.filter(x => next.indexOf(x) >= 0);
  btn.classList.toggle("on", i < 0); btn.setAttribute("aria-pressed", i < 0);
  const lh = btn.parentNode.querySelector(".ta-lh"); if(lh) lh.textContent = t.languages.length ? "Teaches in" : "Tap the languages this teacher teaches in";
  clearTimeout(TA_LSAVE);
  TA_LSAVE = setTimeout(async () => {
    const out = await mqAdminFn("teacher_langs", { teacherId: tid, languages: t.languages }).catch(err => ({ result: "error", error: String(err && err.message || err) }));
    if(!out || out.result !== "success"){ t.languages = was; paintSheet(); toast(out && out.missing ? "Run clsdemo-lang-v1.sql in Supabase" : (out && out.error) || "Languages not saved", true); return; }
    t.languages = out.languages || t.languages;
    toast(t.name + ": " + (t.languages.join(", ") || "no language"));
    if(currentWs() === "teachers") paintWorkspace();
  }, 700);
}
function paintSheet(){
  const t = teacher(TA.open); if(!t) return;
  const pr = TA.profiles[t.id], off = (t.status || "Active") !== "Active";
  const un = TA.unseen[t.id] || 0, lv = pendingFor(t.id).length;
  const tabs = [["students","Students"],["batches","Batches" + (TA.btN && TA.btN[t.id] ? ` <i class="ta-dot" style="background:rgba(228,201,135,.22);color:var(--gold-light)">${TA.btN[t.id]}</i>` : "")],["att","Attendance"],["notices","Notices" + ((un || lv) ? ` <i class="ta-dot">${un + lv}</i>` : "")],["covers","Covers"],["avail","Free time"],["access","Access"]];
  const chip = (off ? '<span class="ta-chip off">Inactive' + (t.inactiveAt ? " since " + e(fmtD(t.inactiveAt)) : "") + '</span> ' : "") +
             `<button type="button" class="ta-chip sa-st" data-sastatus="teacher" data-id="${e(t.id)}">${off ? "Make active" : "Make inactive"}</button> ` +
             (off ? "" : !pr ? '<span class="ta-chip">No profile</span>'
             : pr.active ? '<span class="ta-chip ok">Profile on</span>' : '<span class="ta-chip off">Profile off</span>');
  let body;
  if(TA.student) body = studentView(TA.student);
  else body = { students: tabStudents, batches: tabBatches, att: tabAtt, notices: tabNotices, covers: tabCovers, avail: tabAvail, access: tabAccess }[TA.tab](t);
  $("taSheetIn").innerHTML = `
    <div class="ta-head">
      <span class="ta-av lg">${e(initials(t.name))}</span>
      <div class="ta-hmid"><h3 id="taName">${e(t.name)}</h3><small>${e(t.id)} · ${teacherPlans(t.id).length} students${TA.btN && TA.btN[t.id] ? " · " + TA.btN[t.id] + " batch" + (TA.btN[t.id] > 1 ? "es" : "") : ""}</small>
        ${detLine(t) ? `<small class="ta-det-l">${detLine(t)}</small>` : ""}
        <div>${chip}<button type="button" class="ta-chip ${detPending(t) ? "warn" : "ok"} ta-det" data-ta="tdet" data-id="${e(t.id)}">${detPending(t) ? "Details pending · " + detPending(t) : "Details"}</button></div>
        <div class="ta-langs" role="group" aria-label="Teaches in">${TA_LANGS.map(l => `<button type="button" class="${(t.languages || []).indexOf(l) >= 0 ? "on" : ""}" data-ta="tlang" data-v="${l}" aria-pressed="${(t.languages || []).indexOf(l) >= 0}">${l}</button>`).join("")}
          <small class="ta-lh">${(t.languages || []).length ? "Teaches in" : "Tap the languages this teacher teaches in"}</small></div></div>
      <button class="ib ta-x" data-ta="close" aria-label="Close">${'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'}</button>
    </div>
    <div class="ta-tabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" class="${TA.tab === k && !TA.student ? "on" : ""}" data-ta="tab" data-v="${k}">${l}</button>`).join("")}</div>
    <div class="ta-body" id="taBody">${body}</div>`;
  if(TA.tab === "notices" && !TA.student){ const th = $("taThread"); if(th) th.scrollTop = th.scrollHeight; }
  if(TA.chat){ TA.chat.destroy(); TA.chat = null; }
  const cb = $("taChat");
  if(cb && window.MQChat3){
    /* v16: the class chat itself (chat.v3.js): the office reads and can reply; its reads stay hidden */
    MQChat3.init({ role: "a", ns: "clsdemo_|a", title: "Chats", call: b => mqAdminFn("chat_a", b) });
    TA.chat = MQChat3.mount(cb, { kind: "class", ref: cb.dataset.plan });
  }
}
function monthBar(){
  const atNow = TA.month >= curMonth();
  return `<div class="ta-month"><button class="ib" data-ta="mon" data-v="-1" aria-label="Previous month">‹</button>
    <b>${e(monthLabel(TA.month))}</b><button class="ib" data-ta="mon" data-v="1" ${atNow ? "disabled" : ""} aria-label="Next month">›</button></div>`;
}

/* ---- Students ---- */
function tabStudents(t){
  const ps = teacherPlans(t.id), gone = pastPlans(t.id, TA.month);
  if(!ps.length && !gone.length) return '<div class="empty-state">No students yet. Give this teacher a class from New class, or from a class marked “No teacher”.</div>';
  const goneHtml = gone.length ? `<h4 class="ta-h4">Earlier this month <span class="dim" style="text-transform:none;letter-spacing:0;font-weight:600">· stopped or moved</span></h4><div class="ta-rows">${gone.map(p => {
    const s = monthSummary(p, TA.month);
    return `<button class="ta-row ta-gone" data-ta="student" data-id="${e(p.id)}">
      <span class="ta-av sm">${e(initials(studentName(p.studentId)))}</span>
      <span class="ta-mid"><b>${e(studentName(p.studentId))}</b><small>${e(p.studentId)} · ${e(p.course || "—")}</small>${pastNote(p)}</span>
      <span class="ta-nums"><b>${s.held}</b><small>held with ${e(String(t.name || "").split(" ")[0])}</small></span></button>`; }).join("")}</div>` : "";
  return monthBar() + coverToday(t) + `<div class="ta-rows">${ps.map(p => {
    const s = monthSummary(p, TA.month), sh = sheetFor(p.studentId);
    return `<button class="ta-row" data-ta="student" data-id="${e(p.id)}">
      <span class="ta-av sm">${e(initials(studentName(p.studentId)))}</span>
      <span class="ta-mid"><b>${e(studentName(p.studentId))}</b>
        <small>${e(p.studentId)} · ${e(p.course || "—")} · ${e(planDays(p).join(" ") || "no days")}${tLabel(p) ? " · " + e(tLabel(p)) : ""}</small>
        ${sh ? "" : '<small class="ta-warn">No class sheet with this MQ ID</small>'}${p._gone ? '<small class="ta-warn">Not in Academic Service (kept copy)</small>' : ""}</span>
      <span class="ta-nums"><b>${s.held}</b><small>of ${s.sched} held</small>${s.U ? `<em class="u">${s.U} unmarked</em>` : (s.pct !== null ? `<em>${s.pct}%</em>` : "")}</span>
    </button>`; }).join("")}</div>` + goneHtml + othersMonth(t);
}
/* v26: today's cover / sub / exam classes of this teacher, and other teachers' students they took this month */
function coverToday(t){
  const td = today(), list = (TA.subs || []).filter(x => x.subId === t.id && x.status === "planned" && x.date === td);
  if(!list.length) return "";
  return `<h4 class="ta-h4">Cover &amp; sub · today <span class="dim" style="text-transform:none;letter-spacing:0;font-weight:600">${list.length}</span></h4><div class="cov-coming cv-cards">` +
    list.map(x => cvCard({ date: x.date, time: x.time, who: x.student, what: x.course, t: x.teacher, sub: x.sub, kind: x.kind,
      end: `<span class="ta-chip ${x.marked && x.marked.status ? "ok" : ""}">${x.marked && x.marked.status ? e(x.marked.status) : "Planned"}</span>` })).join("") + "</div>";
}
function othersMonth(t){
  const oth = forOthers(t.id, TA.month); if(!oth.length) return "";
  return `<h4 class="ta-h4">Taken for other teachers <span class="dim" style="text-transform:none;letter-spacing:0;font-weight:600">· ${e(monthLabel(TA.month))}</span></h4><div class="ta-rows">` +
    oth.map(o => `<div class="ta-row cvo-row"><span class="ta-av sm">${e(initials(studentName(o.sid)))}</span>
      <span class="ta-mid"><b>${e(studentName(o.sid))} <span class="ta-chip cv-ex cvo-chip">Cover</span></b><small>${e(o.sid)}${o.p && o.p.course ? " · " + e(o.p.course) : ""} · for ${e((teacher(o.own) || {}).name || o.own)}</small>
        <small class="dim">${Object.keys(o.days).sort().map(ds => e(fmtD(ds)) + " " + e(MARK_LABEL[o.days[ds]] || o.days[ds])).join(" · ")}</small></span>
      <span class="ta-nums"><b>${o.held}</b><small>held by ${e(String(t.name || "").split(" ")[0])}</small>${o.A + o.L + o.T ? `<em class="u">${o.A + o.L + o.T} not held</em>` : ""}</span></div>`).join("") + "</div>";
}
function studentView(planId){
  const p = TA.plans.find(x => x.id === planId); if(!p) return "";
  const s = monthSummary(p, TA.month), sh = sheetFor(p.studentId);
  const first = new Date(TA.month + "-01T00:00:00Z").getUTCDay();
  let cells = DOWS.map(d => `<div class="wd">${d[0]}</div>`).join("") + "<div></div>".repeat(first);
  for(let i = 1; i <= monthDays(TA.month); i++){
    const ds = TA.month + "-" + pad(i), k = s.days[ds] || "";
    cells += `<div class="cd ${k ? "k-" + k : ""}${ds === today() ? " td" : ""}" title="${e(MARK_LABEL[k] || "")}">${i}${k && k !== "F" && k !== "U" && k !== "H" ? `<i>${k}</i>` : ""}</div>`;
  }
  const sm = sh && typeof smParse === "function" ? smParse(sh["Study Material"]) : [];
  const smHtml = sm.length ? sm.map(x => { const c = SM_CATALOG[x.course];
      return `<a class="ta-book" href="${e(c.path)}" target="_blank" rel="noopener"><span class="bk">${e(c.title.charAt(0))}</span>
        <span class="ta-mid"><b>${e(c.title)}</b><small>${x.lessons.length ? "Lessons " + e(x.lessons.join(", ")) : "Whole book · " + c.lessons.length + " lessons"}</small></span><span>›</span></a>`; }).join("")
    : `<div class="ta-empty">${sh ? "No study material on this class sheet." : "No class sheet found for " + e(p.studentId) + "."}</div>`;
  return `<button class="btn-ghost ta-back" data-ta="back">‹ All students</button>
    <div class="ta-shead"><b>${e(studentName(p.studentId))}</b><small>${e(p.studentId)} · ${e(p.course || "")} · ${e(planDays(p).join(" "))}${tLabel(p) ? " · " + e(tLabel(p)) : ""}</small></div>
    ${monthBar()}
    <div class="ta-cal">${cells}</div>
    ${legendHtml()}
    <div class="ta-kpis">${[["held","Held",s.held],["A","Absent",s.A],["L","Leave",s.L],["T","Teacher absent",s.T],["U","Not marked",s.U]].map(k => `<div class="k-${k[0]}"><b>${k[2]}</b><small>${k[1]}</small></div>`).join("")}</div>
    <h4 class="ta-h4">Chat · last 3 days <span class="dim" style="text-transform:none;letter-spacing:0;font-weight:600">(read only)</span></h4>
    <div class="ta-chatbox" id="taChat" data-plan="${e(p.id)}"></div>
    <h4 class="ta-h4">Study material</h4>${smHtml}
    ${sh && sh["Hifz Link"] ? `<a class="ta-book" href="${e(sh["Hifz Link"])}" target="_blank" rel="noopener"><span class="bk">ح</span><span class="ta-mid"><b>Hifz report</b><small>From the class sheet</small></span><span>›</span></a>` : ""}
    <div class="ta-actions">${sh ? `<a class="btn-outline" href="${e(shareUrl(sh))}" target="_blank" rel="noopener">Open class sheet</a>` : ""}</div>
    <p class="ta-foot">Marks come from the attendance — change them there.</p>`;
}
function legendHtml(){
  return `<div class="ta-legend">${[["P","Present"],["S","Substitute"],["A","Absent"],["L","Leave"],["T","Teacher absent"],["U","Not marked"],["H","Holiday"]]
    .map(x => `<span><i class="k-${x[0]}"></i>${x[1]}</span>`).join("")}</div>`;
}

/* v26: who took a marked day — the teacher counted for it */
function takerOf(r, own){
  const k = markOf(r); if(!r || !k) return own;
  if(k === "S") return r.takenBy || own;
  if((k === "E" || k === "X") && r.takenBy && r.takenBy !== own && r.credit !== "both") return r.takenBy;
  if((k === "A" || k === "L" || k === "T") && r.coverBy && r.coverBy !== own) return r.coverBy;
  return own;
}
/* v26: other teachers' class days this teacher took this month: [{ p, days: {ds: k}, held, A, L, T }] */
function forOthers(tid, m){
  const att = TA.att[m] || {}, out = [];
  Object.keys(att).forEach(pid => {
    const p = TA.plans.find(x => x.id === pid); const box = att[pid]; let row = null;
    Object.keys(box).forEach(ds => { const r = box[ds], own = r.teacherId || (p && p.teacherId) || "";
      const both = r.takenBy === tid && (markOf(r) === "E" || markOf(r) === "X") && r.credit === "both";    /* counts for both teachers */
      if(own === tid || (takerOf(r, own) !== tid && !both)) return;
      row = row || { pid: pid, p: p, sid: r.studentId || (p && p.studentId) || "", own: own, days: {}, held: 0, A: 0, L: 0, T: 0 };
      const k = markOf(r); row.days[ds] = k; if(HELD[k]) row.held++; else if(row[k] !== undefined) row[k]++; });
    if(row) out.push(row);
  });
  return out.sort((a, b) => studentName(a.sid).localeCompare(studentName(b.sid)));
}
/* v26: an own student's days that another teacher took (so not this teacher's) */
function byOthers(p, tid, m){
  const box = (TA.att[m] || {})[p.id] || {}, o = { held: 0, A: 0, L: 0, T: 0, n: 0 };
  Object.keys(box).forEach(ds => { const r = box[ds]; if(p._upto && ds > p._upto) return;
    if(r.teacherId && r.teacherId !== tid) return;
    if(takerOf(r, tid) === tid) return;
    const k = markOf(r); o.n++; if(HELD[k]) o.held++; else if(o[k] !== undefined) o[k]++; });
  return o;
}

/* ---- Attendance (all students of this teacher) ---- */
function tabAtt(t){
  const ps = teacherPlans(t.id).concat(pastPlans(t.id, TA.month));      /* v22: stopped / moved this month stay, up to their last day */
  if(!ps.length) return '<div class="empty-state">No students to show.</div>';
  const n = monthDays(TA.month), sums = ps.map(p => { const s = Object.assign({}, monthSummary(p, TA.month)), o = byOthers(p, t.id, TA.month);
    s.held -= o.held; s.A -= o.A; s.L -= o.L; s.T -= o.T; s.by = o.n;                            /* v26: days another teacher took */
    const b = s.held + s.A + s.L; s.pct = b ? Math.round(s.held / b * 100) : null; return [p, s]; });
  const oth = forOthers(t.id, TA.month);                                                          /* v26: days taken for others */
  const tot = sums.reduce((a, x) => { ["held","A","L","T","U","sched","by"].forEach(k => a[k] += x[1][k] || 0); return a; }, { held:0, A:0, L:0, T:0, U:0, sched:0, by:0 });
  const oT = oth.reduce((a, r) => { a.held += r.held; a.A += r.A; a.L += r.L; a.T += r.T; a.n += r.held + r.A + r.L + r.T; return a; }, { held:0, A:0, L:0, T:0, n:0 });
  tot.held += oT.held; tot.A += oT.A; tot.L += oT.L; tot.T += oT.T;
  const base = tot.held + tot.A + tot.L, pct = base ? Math.round(tot.held / base * 100) : null;
  let head = "<tr><th class='nm'>Student</th>";
  for(let i = 1; i <= n; i++){ const ds = TA.month + "-" + pad(i); head += `<th class="${isHoliday(ds) ? "h" : ""}${ds === today() ? " td" : ""}">${i}<small>${dowOf(ds)[0]}</small></th>`; }
  head += "</tr>";
  const rows = sums.map(([p, s]) => { let r = `<tr><td class="nm" title="${e(studentName(p.studentId))}">${e(studentName(p.studentId).split(" ")[0])}</td>`;
    for(let i = 1; i <= n; i++){ const k = s.days[TA.month + "-" + pad(i)] || ""; r += `<td>${k && k !== "F" ? `<i class="mx k-${k}">${k === "U" ? "·" : k === "H" ? "" : k}</i>` : ""}</td>`; }
    return r + "</tr>"; }).join("") + oth.map(o => { let r = `<tr class="cvo"><td class="nm" title="${e(studentName(o.sid))} · cover">${e(studentName(o.sid).split(" ")[0])}<i class="cvo-b">C</i></td>`;
    for(let i = 1; i <= n; i++){ const k = o.days[TA.month + "-" + pad(i)] || ""; r += `<td>${k ? `<i class="mx k-${k}">${k}</i>` : ""}</td>`; }
    return r + "</tr>"; }).join("");
  return monthBar() + `
    <div class="ta-kpis wide">
      <div class="k-held"><b>${tot.held}</b><small>Classes held</small></div><div class="k-A"><b>${tot.A}</b><small>Student absent</small></div>
      <div class="k-L"><b>${tot.L}</b><small>Leave</small></div><div class="k-T"><b>${tot.T}</b><small>Teacher absent</small></div>
      <div class="k-U"><b>${tot.U}</b><small>Not marked</small></div><div><b>${pct === null ? "—" : pct + "%"}</b><small>Attendance</small></div>
      <div class="k-S"><b>${oT.n}</b><small>Sub / cover for others</small></div><div class="k-by"><b>${tot.by}</b><small>Taken by others</small></div>
    </div>
    <div class="ta-tablewrap"><table class="ta-sum"><thead><tr><th>Student</th><th>Held</th><th>Abs</th><th>Lv</th><th>T-abs</th><th>Unm.</th><th>%</th></tr></thead><tbody>
      ${oth.map(o => `<tr class="cvo"><td>${e(studentName(o.sid))} <span class="ta-chip cv-ex cvo-chip">Cover</span><small>for ${e(String((teacher(o.own) || {}).name || o.own).split(" ")[0])}${o.p && o.p.course ? " · " + e(o.p.course) : ""}</small></td><td>${o.held}</td><td>${o.A}</td><td>${o.L}</td><td>${o.T}</td><td>—</td><td>—</td></tr>`).join("")}
      ${sums.map(([p, s]) => `<tr data-ta="student" data-id="${e(p.id)}"${p._past ? ' class="gone"' : ""}><td>${e(studentName(p.studentId))}<small>${e(p.course || "")}${p._past ? " · " + (p._past.why === "moved" ? "moved" : "stopped") + (p._past.since ? " " + e(fmtD(p._past.since)) : "") : ""}</small></td><td>${s.held}</td><td>${s.A}</td><td>${s.L}</td><td>${s.T}</td><td class="${s.U ? "u" : ""}">${s.U}</td><td>${s.pct === null ? "—" : s.pct + "%"}</td></tr>`).join("")}
      <tr class="tot"><td>Total</td><td>${tot.held}</td><td>${tot.A}</td><td>${tot.L}</td><td>${tot.T}</td><td>${tot.U}</td><td>${pct === null ? "—" : pct + "%"}</td></tr>
    </tbody></table></div>
    <h4 class="ta-h4">Day by day</h4>
    <div class="ta-matrix"><table>${head}${rows}</table></div>
    ${legendHtml()}
    <p class="ta-foot">Held = present, substitute, exam or test — counted for the teacher who took it: a Sub, an exam held by another teacher and a cover day go to that teacher (an exam set to “both teachers” counts for both). Attendance % = held ÷ (held + absent + leave). Teacher-absent days are not counted against the student.</p>`;
}

/* ---- Batches (v17): from the batch attendance — never mixed with the students' attendance ---- */
async function loadBatt(tid, m){
  const key = tid + "|" + m;
  if(TA.btFor === key && TA.bt) return;
  TA.btFor = key; TA.bt = null;
  let out = null;
  try{ out = await mqAdminFn("batt_a", { action: "teacher", teacherId: tid, month: m }); }catch(x){ out = { result: "error", error: String(x && x.message || x) }; }
  if(TA.btFor !== key) return;
  TA.bt = out && out.result === "success" ? out : { err: (out && out.error) || "Could not load" };
  if(!TA.btN) TA.btN = {};
  if(!TA.bt.err) TA.btN[tid] = (TA.bt.batches || []).length;
}
function bName(id){ const x = teacher(id); return x ? x.name : id || ""; }
function tabBatches(t){
  const d = TA.btFor === t.id + "|" + TA.month ? TA.bt : null;
  if(!d) return monthBar() + '<div class="loading"><div class="loading-spin"></div></div>';
  if(d.err) return monthBar() + `<div class="ta-note warn">${/batt_a|function|schema|404/i.test(d.err) ? "Batch attendance needs <code>clsdemo-batch-att.sql</code> in Supabase." : e(d.err)}</div>`;
  const bs = d.batches || [], days = d.days || [], cvs = (d.covers || []).filter(x => x.date >= today());
  const first = e(t.name.split(" ")[0]), icon = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:17px;height:17px"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 010 7M18 14.6c2 .6 3.3 2.6 3.7 5.4"/></svg>';
  const lab = x => {
    const n = x.present || x.absentN ? ` · ${x.present} present${x.absentN ? ", " + x.absentN + " absent" : ""}` : "";
    if(!x.own) return `Took the class as substitute${n}`;
    if(x.status === "held") return (x.takenBy && x.takenBy !== t.id ? "Held by " + e(x.takenByName || bName(x.takenBy)) : "Held") + n;
    if(x.status === "sub") return `Covered by <b>${e(x.takenByName || bName(x.takenBy))}</b>${n}`;
    if(x.status === "absent") return "Teacher absent · no class";
    if(x.status === "off") return "No class (off)";
    return "—";
  };
  return monthBar() + `
    <div class="ta-kpis" style="grid-template-columns:repeat(4,1fr);margin:0 0 12px">
      <div class="k-held"><b>${+d.held || 0}</b><small>Batch classes held</small></div>
      <div class="k-S"><b>${+d.subTook || 0}</b><small>Taken as substitute</small></div>
      <div class="k-T"><b>${+d.absent || 0}</b><small>Teacher absent</small></div>
      <div class="k-N"><b>${+d.covered || 0}</b><small>Covered by others</small></div>
    </div>
    <h4 class="ta-h4">${first}'s batches · ${bs.length}</h4>
    ${bs.length ? `<div class="ta-rows">${bs.map(b => `<button class="ta-row" data-ta="batchopen" data-id="${e(b.batchId)}" data-v="classes">
        <span class="ta-av sm">${icon}</span>
        <span class="ta-mid"><b>${e(b.batchId)}</b><small>${e(b.name || "")} · ${e((Array.isArray(b.days) ? b.days : []).join(" ") || "no days")}${b.time ? " · " + e(formatTime(b.time)) : ""}${b.minutes ? " · " + e(b.minutes) + " min" : ""}</small></span>
        <span class="ta-nums"><b>${+b.students || 0}</b><small>students</small></span></button>`).join("")}</div>` : '<div class="ta-empty">No batch with this teacher. Give one from the Batch tab.</div>'}
    ${cvs.length ? `<h4 class="ta-h4">Batch covers coming</h4><div class="cov-coming">${cvs.map(x => `<button class="cov-c" data-ta="batchopen" data-id="${e(x.batchId)}" data-v="classes" style="font:inherit;color:inherit;text-align:left;cursor:pointer;width:100%">
        <span><b>${e(fmtD(x.date))}</b> · ${e(x.batchId)}</span><span class="dim">${x.subId === t.id ? "covers for <b>" + e(x.teacher || bName(x.teacherId)) + "</b>" : "covered by <b>" + e(x.sub || bName(x.subId)) + "</b>"}${x.note && x.note !== "From attendance" ? " · " + e(x.note) : ""}</span></button>`).join("")}</div>` : ""}
    <h4 class="ta-h4">Batch classes · ${e(monthLabel(TA.month))}</h4>
    ${days.length ? `<div class="cov-coming">${days.map(x => `<button class="cov-c" data-ta="batchopen" data-id="${e(x.batchId)}" data-v="classes" style="font:inherit;color:inherit;text-align:left;cursor:pointer;width:100%">
        <span><b>${e(fmtD(x.day))}</b> · ${e(x.batchId)}</span><span class="dim">${lab(x)}</span></button>`).join("")}</div>` : '<div class="ta-empty">No batch class marked this month.</div>'}
    <p class="ta-foot">From the batch attendance (Batch tab → Attendance). A substitute chosen on the day and a cover planned ahead count the same. Students' class attendance is separate.</p>`;
}

/* ---- Notices ---- */
async function loadNotes(tid){
  if(TA.noSql) return;
  const out = await tAdminNotes(tid);
  if(out && out.result === "success"){ TA.notes[tid] = out.notes || []; TA.unseen[tid] = 0; }
  else if(out && out.missing) TA.noSql = true;
}
function noSqlBox(what){ return `<div class="ta-note warn">${e(what)} need the teacher SQL. Run <code>clsdemo-teachers-v1.sql</code> in Supabase, then reload.</div>`; }
function tabNotices(t){
  if(TA.noSql) return noSqlBox("Notices and leave requests");
  const list = TA.notes[t.id];
  if(!list) return '<div class="loading"><div class="loading-spin"></div></div>';
  const wa = digits(t.whatsapp) ? (t.whatsappCC || "91") + digits(t.whatsapp).slice(-10) : (digits(t.phone).length >= 10 ? "91" + digits(t.phone).slice(-10) : "");
  const thread = list.map(n => {
    const mine = n.from === "a";
    let body;
    if(n.kind === "leave"){
      const l = n.leave || {}, st = l.status || "pending";
      body = `<div class="nk">🗓 Leave request <span class="ta-chip ${st === "approved" ? "ok" : st === "declined" ? "off" : "warn"}">${e(st)}</span></div>
        <b class="nt">${e(fmtRange(l))}</b><div class="ns">${dayCount(l)} day${dayCount(l) > 1 ? "s" : ""} · ${l.mode === "some" ? "some classes" : "whole day"}${l.classes ? " · " + l.classes + " class" + (l.classes > 1 ? "es" : "") + " affected" : ""}</div>
        <div class="ns">Reason: ${e(l.reason || "—")}${l.note ? " — " + e(l.note) : ""}</div>
        ${st === "pending" ? `<div class="nact"><button class="btn-solid sm" data-ta="leave" data-id="${n.id}" data-v="approved">Approve</button><button class="btn-outline sm" data-ta="leave" data-id="${n.id}" data-v="declined">Decline</button>${wa ? `<a class="btn-outline sm" target="_blank" rel="noopener" href="https://wa.me/${e(wa)}">WhatsApp</a>` : ""}</div>` : ""}
        ${st !== "declined" && l.to >= today() ? `<div class="nact"><button class="btn-outline sm" data-ta="coverleave" data-v="${e(l.from > today() ? l.from : today())}" data-to="${e(l.to)}" data-only="${e(l.mode === "some" && Array.isArray(l.plans) ? l.plans.join(",") : "")}">Arrange cover</button></div>` : ""}`;
    } else if(n.kind === "avail"){
      body = `<div class="nk">🕒 Availability updated</div><button class="ta-link" data-ta="tab" data-v="avail">See their free time ›</button>`;
    } else {
      body = `<div class="nk">${n.kind === "notice" ? "📢 Notice" : "💬 Update"}</div><div>${e(n.body).replace(/\n/g, "<br>")}</div>`;
    }
    return `<div class="ta-msg${mine ? " mine" : ""}">${body}<time>${mine ? "Office" : e(t.name.split(" ")[0])} · ${e(ago(n.at))}${mine && n.kind === "notice" ? ` · <button class="ta-link" data-ta="delnote" data-id="${n.id}">remove</button>` : ""}</time></div>`;
  }).join("");
  return `<div class="ta-thread" id="taThread">${thread || '<div class="ta-empty">No notices yet. Write the first one below.</div>'}</div>
    <div class="ta-compose"><textarea id="taNotice" rows="2" placeholder="Notice to ${e(t.name.split(" ")[0])}…"></textarea>
      <button class="btn-solid" data-ta="notice">Post</button></div>
    <p class="ta-foot">The teacher sees a badge on their Notices tab. Leave requests arrive here and on WhatsApp.</p>`;
}

/* ---- Availability ---- */
/* Free time, v2 shape: { v:2, hours:["05:00","22:00"], off:{ Fri:"all", Wed:[["13:00","15:00"]] } }
   = the usual hours every day, minus whole days off, minus "not free" times.
   The v1 shape ({ days:{ Mon:[[from,to],…] } }) is still read. */
function rangesOf(av, day){
  if(!av) return [];
  if(av.hours){
    const off = (av.off || {})[day];
    if(off === "all") return [];
    let segs = [[toMin(av.hours[0]), toMin(av.hours[1])]].filter(x => x[0] !== null && x[1] > x[0]);
    (Array.isArray(off) ? off : []).forEach(b => {
      const bs = toMin(b[0]), be = toMin(b[1]); if(bs === null || be === null || be <= bs) return;
      segs = segs.flatMap(([a, z]) => (be <= a || bs >= z) ? [[a, z]] : [[a, Math.min(bs, z)], [Math.max(be, a), z]].filter(x => x[1] > x[0]));
    });
    return segs.map(x => [minTo(x[0]), minTo(x[1])]);
  }
  return ((av.days && av.days[day]) || []).filter(r => Array.isArray(r) && toMin(r[0]) !== null && toMin(r[1]) !== null && toMin(r[1]) > toMin(r[0]));
}
function dayOff(av, day){ return !!(av && av.hours && (av.off || {})[day] === "all"); }
/* v20: a class's time on a weekday / on a date, and its line ("7:00 PM · Fri 7:30 PM") */
function tAt(p, day){ return window.MQTimes ? (MQTimes.at(p, day) || p.time) : p.time; }
function tOn(p, ds){ return window.MQTimes ? (MQTimes.on(p, ds) || p.time) : p.time; }
function tLabel(p){ return window.MQTimes && MQTimes.extra(p).length ? MQTimes.label(p) : (p.time ? formatTime(p.time) : ""); }
function classBlocks(tid, day){
  return teacherPlans(tid).filter(p => planDays(p).indexOf(day) >= 0 && toMin(tAt(p, day)) !== null)
    .map(p => ({ s: toMin(tAt(p, day)), e: toMin(tAt(p, day)) + (+p.duration || 50), name: studentName(p.studentId) }));
}
function fmtRanges(rs){ return rs.map(r => formatTime(r[0]) + "–" + formatTime(r[1])).join(", "); }
function tabAvail(t){
  if(TA.noSql) return noSqlBox("Availability");
  const av = TA.avail[t.id];
  const T0 = 5 * 60, T1 = 23 * 60, span = T1 - T0, pc = m => ((Math.max(T0, Math.min(T1, m)) - T0) / span * 100).toFixed(2);
  let freeMin = 0, classMin = 0;
  const rows = WEEK.map(d => {
    const rs = rangesOf(av, d), cb = classBlocks(t.id, d);
    rs.forEach(r => freeMin += toMin(r[1]) - toMin(r[0])); cb.forEach(b => classMin += b.e - b.s);
    return `<div class="ta-tl-row"><span class="ta-tl-d">${d}</span>
      <div class="ta-tl-bar">${rs.map(r => `<i class="fr" style="left:${pc(toMin(r[0]))}%;width:${(pc(toMin(r[1])) - pc(toMin(r[0]))).toFixed(2)}%"></i>`).join("")}
        ${cb.map(b => `<i class="cl" title="${e(b.name)}" style="left:${pc(b.s)}%;width:${Math.max(.8, pc(b.e) - pc(b.s)).toFixed(2)}%"></i>`).join("")}</div>
      <span class="ta-tl-t">${dayOff(av, d) ? '<span class="ta-off">Day off</span>' : rs.length ? e(fmtRanges(rs)) : '<span class="dim">Not free</span>'}</span></div>`;
  }).join("");
  const ticks = [6, 9, 12, 15, 18, 21].map(h => `<span style="left:${pc(h * 60)}%">${h % 12 || 12}${h < 12 ? "a" : "p"}</span>`).join("");
  return `
    <div class="ta-kpis">
      <div class="k-held"><b>${Math.round(freeMin / 60 * 10) / 10}</b><small>free hrs / week</small></div>
      <div><b>${Math.round(classMin / 60 * 10) / 10}</b><small>class hrs / week</small></div>
      <div><b>${av ? (av.newStudents === false ? "No" : "Yes") : "—"}</b><small>takes new students</small></div>
      <div><b>${av && av.maxNew ? e(av.maxNew) : "—"}</b><small>max new / day</small></div>
    </div>
    ${av ? (av.hours ? `<div class="ta-note">Usual hours <b>${e(formatTime(av.hours[0]))} – ${e(formatTime(av.hours[1]))}</b>${Object.keys(av.off || {}).filter(k => av.off[k] === "all").length ? " · days off: <b>" + e(WEEK.filter(k => (av.off || {})[k] === "all").join(", ")) + "</b>" : ""}</div>` : "")
         : '<div class="ta-note">This teacher has not set their free time yet. They do it from their profile → My time.</div>'}
    <div class="ta-tl"><div class="ta-tl-ticks">${ticks}</div>${rows}</div>
    <div class="ta-legend"><span><i class="k-P"></i>Free (set by the teacher)</span><span><i class="k-cls"></i>Has a class</span><span><i class="k-none"></i>Not free / not given</span></div>
    ${av && av.note ? `<div class="ta-note">“${e(av.note)}”</div>` : ""}
    <p class="ta-foot">${av ? "Last updated " + e(ago(av.updatedAt)) + ". " : ""}All times are academy time (IST). Use <b>Who's free?</b> to check a date and time across all teachers.</p>`;
}

/* ---- Access ---- */
function teacherUrl(pr){ return window.location.origin + mqUrl("/teacher/") + "?tp=" + encodeURIComponent(pr.token); }
function tabAccess(t){
  if(TA.noSql) return noSqlBox("Profiles");
  const pr = TA.profiles[t.id], off = (t.status || "Active") !== "Active";
  const phone = digits(t.whatsapp) || digits(t.phone);
  const loginInfo = `<dl class="ta-kv"><dt>Signs in with</dt><dd>${phone ? e(phone.slice(-10)) + " + date of birth, once per phone" : "<b style='color:#f6cf9a'>No phone saved — add it, or the teacher cannot sign in</b>"}</dd>
    <dt>Password</dt><dd>Date of birth${pr && pr.dob ? " · " + e(fmtDob(pr.dob)) : ""}</dd>
    ${pr ? `<dt>Last opened</dt><dd>${e(ago(pr.lastSeen))}</dd>${pr.linkUntil ? `<dt>Link</dt><dd>${pr.linkExpired ? "<b style='color:#ff8f8f'>Expired</b> — not used for 30 days. Make a new link." : "🔒 Works until " + e(fmtD(String(pr.linkUntil).slice(0, 10))) + " <span class='dim'>(each use gives 30 more days)</span>"}</dd>` : ""}` : ""}</dl>`;
  if(!pr){
    return `${off ? '<div class="ta-note warn">This teacher is inactive, so a profile would not open.</div>' : ""}
      <div class="ta-card-in"><h4 class="ta-h4" style="margin-top:0">Make a teacher profile</h4>
      <p class="ta-p">The teacher opens it from their own link and signs in once per phone with the phone number and date of birth.</p>
      <div class="field"><label>Date of birth <span class="req">*</span></label><input type="date" id="taDob" max="${today()}" /></div>
      ${!phone ? '<div class="ta-note">No phone saved — add the phone number, or the teacher cannot sign in.</div>' : ""}
      <div class="ta-actions"><button class="btn-solid" data-ta="create">Make profile</button></div></div>`;
  }
  const perms = pr.perms || {};
  const wa = phone ? (t.whatsappCC || "91") + phone.slice(-10) : "";
  const msg = `Assalamu alaikum ${t.name},\nYour ManzilulQuran teacher profile:\n${teacherUrl(pr)}\n\nSign in once with your phone number and date of birth. This link is only for you.`;
  return `${loginInfo}
    <div class="ta-linkbox"><input readonly value="${e(teacherUrl(pr))}" id="taLinkIn" onclick="this.select()" />
      <div class="ta-actions">
        <button class="btn-outline sm" data-ta="copy">Copy</button>
        ${wa ? `<a class="btn-outline sm" target="_blank" rel="noopener" href="https://wa.me/${e(wa)}?text=${encodeURIComponent(msg)}">WhatsApp</a>` : ""}
        <a class="btn-outline sm" target="_blank" rel="noopener" href="${e(teacherUrl(pr))}">Preview</a>
        <button class="btn-outline sm" data-ta="reset">New link</button>
      </div></div>
    <h4 class="ta-h4">What this teacher can use</h4>
    <div class="ta-perms">${PERMS.map(([k, l, s, locked]) => `<label class="ta-perm${locked ? " locked" : ""}"><span class="ta-mid"><b>${l}</b><small>${s}</small></span>
      <input type="checkbox" class="ta-tog" data-perm="${k}" ${perms[k] && !locked ? "checked" : ""} ${locked ? "disabled" : ""} /></label>`).join("")}</div>
    <h4 class="ta-h4">Never shown to teachers</h4>
    <div class="ta-never">${["Fees & paid status","Salary","Student phone, email, DOB","Share-link reset","Other teachers' students","Notice board admin"].map(x => `<span>${x}</span>`).join("")}</div>
    <h4 class="ta-h4">Date of birth (password)</h4>
    <div class="ta-inline"><input type="date" id="taDob" value="${e(pr.dob || "")}" max="${today()}" /><button class="btn-outline sm" data-ta="dob">Save</button></div>
    <h4 class="ta-h4">Status</h4>
    ${pr.active
      ? `<button class="btn-solid danger" data-ta="active" data-v="0">Deactivate profile</button><p class="ta-foot">The teacher is signed out at once and the link stops working. Nothing is deleted.</p>`
      : `<button class="btn-solid" data-ta="active" data-v="1">Activate profile</button><p class="ta-foot">The same link starts working again.</p>`}`;
}

/* =================================================================
   WHO'S FREE?
   ================================================================= */
function ensureFree(){
  if($("taFreeModal")) return;
  const d = document.createElement("div");
  d.className = "modal-backdrop"; d.id = "taFreeModal";
  d.innerHTML = '<div class="modal modal-wide"><div class="modal-head"><h3>Who\'s <span class="accent">free?</span></h3><p>Free time the teachers set, minus their classes and leave.</p></div><div class="modal-body" id="taFreeBody"></div><div class="modal-foot"><button class="btn-ghost" data-ta="freeclose">Close</button></div></div>';
  document.body.appendChild(d);
  d.addEventListener("click", ev => { if(ev.target === d) closeModal("taFreeModal"); });
}
const FREE = { date: "", from: "18:00", to: "19:00", mode: "date", days: ["Mon","Tue","Wed","Thu","Fri","Sat"] };
async function openFree(){
  ensureFree();
  FREE.date = FREE.date || today();
  $("taFreeBody").innerHTML = '<div class="loading"><div class="loading-spin"></div></div>';
  openModal("taFreeModal");
  if(!TA.loaded) await taLoad();
  paintFree();
}
function timeOpts(sel){ let h = ""; for(let m = 5 * 60; m <= 23 * 60; m += 30) h += `<option value="${minTo(m)}" ${minTo(m) === sel ? "selected" : ""}>${e(formatTime(minTo(m)))}</option>`; return h; }
function paintFree(){ return FREE.mode === "week" ? paintFreeWeek() : paintFreeDate(); }
function freeModeBar(){
  return `<div class="ta-seg"><button class="${FREE.mode === "date" ? "on" : ""}" data-ta="freemode" data-v="date">One date</button><button class="${FREE.mode === "week" ? "on" : ""}" data-ta="freemode" data-v="week">New student · weekly</button></div>`;
}
/* New student: the teachers free at this time on EVERY chosen weekday — free time
   covers it, no class overlaps, not a day off. Best fits first. */
function paintFreeWeek(){
  const a = toMin(FREE.from), b = toMin(FREE.to), days = FREE.days;
  const res = wingTeachers().filter(t => (t.status || "Active") === "Active").map(t => {
    const av = TA.avail[t.id];
    const per = days.map(d => {
      const clash = teacherPlans(t.id).find(p => planDays(p).indexOf(d) >= 0 && toMin(tAt(p, d)) !== null && toMin(tAt(p, d)) < b && toMin(tAt(p, d)) + (+p.duration || 50) > a);
      const ok = !clash && rangesOf(av, d).some(r => toMin(r[0]) <= a && toMin(r[1]) >= b);
      return { d, ok, clash };
    });
    const n = per.filter(x => x.ok).length;
    let st;
    if(!av) st = ["", "Has not set free time", 90];
    else if(n === days.length && days.length) st = [av.newStudents === false ? "warn" : "ok", (av.newStudents === false ? "Free, but not taking new students" : "Free on all " + days.length + " days") + (av.maxNew ? " · max " + av.maxNew + " new/day" : ""), av.newStudents === false ? 5 : 0];
    else if(n) st = ["new", "Free " + n + " of " + days.length + " · not " + per.filter(x => !x.ok).map(x => x.d).join(", "), 10 + (days.length - n)];
    else st = ["", "Not free then", 80];
    return { t, st, per };
  }).sort((x, y) => x.st[2] - y.st[2] || x.t.name.localeCompare(y.t.name));
  $("taFreeBody").innerHTML = freeModeBar() + `
    <div class="field ta-dfield"><label>Class days</label><div class="ta-dchips">${WEEK.map(d => `<button class="${days.indexOf(d) >= 0 ? "on" : ""}" data-ta="freeday" data-v="${d}">${d}</button>`).join("")}</div></div>
    <div class="field-row"><div class="field"><label>From</label><select id="taFreeFrom">${timeOpts(FREE.from)}</select></div>
      <div class="field"><label>To</label><select id="taFreeTo">${timeOpts(FREE.to)}</select></div></div>
    <p class="ta-p">${days.length ? e(days.join(" · ")) : "Choose the class days"} · ${e(formatTime(FREE.from))} – ${e(formatTime(FREE.to))} (IST)${b <= a ? ' · <b style="color:var(--err)">end time is before start</b>' : ""}</p>
    ${TA.noSql ? noSqlBox("Free time") : ""}
    <div class="ta-rows wk">${res.map(r => `<button class="ta-row" data-ta="open" data-id="${e(r.t.id)}" data-tab="avail"><span class="ta-av sm">${e(initials(r.t.name))}</span>
      <span class="ta-mid"><b>${e(r.t.name)}</b><small>${teacherPlans(r.t.id).length} students · ${r.per.map(x => `<span class="${x.ok ? "dok" : "dno"}">${x.d[0]}${x.d === "Thu" || x.d === "Tue" || x.d === "Sat" || x.d === "Sun" ? x.d[1] : ""}</span>`).join("")}</small></span>
      <span class="ta-chip ${r.st[0]}">${e(r.st[1])}</span></button>`).join("")}</div>
    <p class="ta-foot">Then make the class with <b>+ New class</b>.</p>`;
}
function paintFreeDate(){
  const day = dowOf(FREE.date), a = toMin(FREE.from), b = toMin(FREE.to);
  const res = wingTeachers().filter(t => (t.status || "Active") === "Active").map(t => {
    const lv = TA.leaves.find(l => l.teacherId === t.id && (l.leave || {}).status !== "declined" && FREE.date >= l.leave.from && FREE.date <= l.leave.to);
    const clash = teacherPlans(t.id).filter(p => scheduled(p, FREE.date) && toMin(tOn(p, FREE.date)) !== null)
      .find(p => { const s = toMin(tOn(p, FREE.date)), en = s + (+p.duration || 50); return s < b && en > a; });
    const av = TA.avail[t.id], rs = rangesOf(av, day);
    const covers = rs.some(r => toMin(r[0]) <= a && toMin(r[1]) >= b);
    const part = !covers && rs.some(r => toMin(r[0]) < b && toMin(r[1]) > a);
    let st;
    if(lv) st = ["off", "On leave" + (lv.leave.status === "pending" ? " (asked)" : ""), 4];
    else if(clash) st = ["warn", "Class · " + studentName(clash.studentId) + " " + formatTime(tOn(clash, FREE.date)), 3];
    else if(!av) st = ["", "Has not set free time", 5];
    else if(covers) st = ["ok", av.newStudents === false ? "Free · not taking new students" : "Free", av.newStudents === false ? 1 : 0];
    else if(part) st = ["new", "Partly free · " + fmtRanges(rs.filter(r => toMin(r[0]) < b && toMin(r[1]) > a)), 2];
    else st = ["", dayOff(av, day) ? "Day off (" + day + ")" : rs.length ? "Not free then · free " + fmtRanges(rs) : "Not free on " + day, 6];
    return { t, st };
  }).sort((x, y) => x.st[2] - y.st[2]);
  $("taFreeBody").innerHTML = freeModeBar() + `
    <div class="field-row three"><div class="field"><label>Date</label><input type="date" id="taFreeDate" value="${e(FREE.date)}" /></div>
      <div class="field"><label>From</label><select id="taFreeFrom">${timeOpts(FREE.from)}</select></div>
      <div class="field"><label>To</label><select id="taFreeTo">${timeOpts(FREE.to)}</select></div></div>
    <p class="ta-p">${e(fmtD(FREE.date))} · ${e(formatTime(FREE.from))} – ${e(formatTime(FREE.to))} (IST)${b <= a ? ' · <b style="color:var(--err)">end time is before start</b>' : ""}</p>
    ${TA.noSql ? noSqlBox("Free time") : ""}
    <div class="ta-rows">${res.map(r => `<button class="ta-row" data-ta="open" data-id="${e(r.t.id)}" data-tab="avail"><span class="ta-av sm">${e(initials(r.t.name))}</span>
      <span class="ta-mid"><b>${e(r.t.name)}</b><small>${teacherPlans(r.t.id).length} students</small></span><span class="ta-chip ${r.st[0]}">${e(r.st[1])}</span></button>`).join("")}</div>`;
}

/* =================================================================
   SETTINGS + FIXED ATTENDANCE BUTTON
   ================================================================= */
function attOwn(){ return /^clsdemo_/.test(window.MQ_SUPABASE_PREFIX || ""); }
function attLink(){ if(attOwn()) return "/portal/demo/attendance/"; try{ return localStorage.getItem(ATT_KEY) || ""; }catch(x){ return ""; } }
function setAttLink(v, fromServer){
  try{ if(v) localStorage.setItem(ATT_KEY, v); else localStorage.removeItem(ATT_KEY); }catch(x){}
  const f = $("attFab"); if(f) f.classList.toggle("unset", !v);
  const tb = $("attTopBtn"); if(tb) tb.classList.toggle("unset", !v);
  if(TA.linkRows){ const n = linkNameFrom(TA.linkRows); if(n !== TA.linkName){ TA.linkName = n; WING.ref = null; if(TA.loaded){ paintWorkspace(); paintAsPanel(); } } }
  if(!fromServer){ const fr = $("attFrame"); if(fr){ fr.remove(); } }
  if(fromServer){ const fr = $("attFrame"); if(fr && fr.dataset.src !== v){ fr.remove(); } }
}
function ensureSettings(){
  if($("taSetModal")) return;
  const d = document.createElement("div");
  d.className = "modal-backdrop"; d.id = "taSetModal";
  d.innerHTML = `<div class="modal"><div class="modal-head"><h3>Class sheet <span class="accent">settings</span></h3><p>Saved for every admin on the demo.</p></div>
    <div class="modal-body">
      <div class="field"><label>Attendance link</label><input type="url" id="taAttIn" placeholder="https://manzilulquran.in/portal/attendance/#k=…" autocomplete="off" />
        <span class="ta-p">Paste the class-admin link made in Academic Service → Attendance → Admin links. The button in the bottom-right corner opens it over this page.</span></div>
      <div class="field" style="margin-top:14px"><label>Teacher page</label><span class="ta-p">Each teacher's own link is in Teachers → teacher → Access. Teachers can also sign in at<br><b>${e(window.location.origin + mqUrl("/teacher/"))}</b></span></div>
      <div class="field" style="margin-top:14px"><label>Students &amp; teachers</label><span class="ta-p">This class sheet's own students and teachers — make a student, make someone inactive (with the day), see each one's history.</span>
        <div class="bk-acts"><button type="button" class="btn-outline sm" data-sa="people" data-v="students">Students</button><button type="button" class="btn-outline sm" data-sa="people" data-v="teachers">Teachers</button></div></div>
      <div class="field" style="margin-top:14px"><label>Changes</label><span class="ta-p">Every student, teacher and class added, made inactive or active again, and every teacher change — with the day, newest first.</span>
        <div class="bk-acts"><button type="button" class="btn-outline sm" data-sa="log">Open the changes</button><button type="button" class="btn-outline sm" data-sa="log" data-v="inactive">Inactive, by day</button></div></div>
      <div class="field" style="margin-top:14px"><label>Calendars</label><span class="ta-p">Each student has their own cycle: the first calendar runs from the joining date (36 days). When the fee is paid, open the student → <b>Renew</b> — the next calendar starts on the due date (the joining day of the month), with the same Meet link. Nothing is made for everyone at once.</span></div>
      <div id="taSetMsg" class="ta-p"></div>
    </div>
    <div class="modal-foot"><button class="btn-ghost" data-ta="setclose">Cancel</button><button class="btn-solid" data-ta="setsave">Save</button></div></div>`;
  document.body.appendChild(d);
  d.addEventListener("click", ev => { if(ev.target === d) closeModal("taSetModal"); });
}
async function openSettings(){
  ensureSettings();
  $("taAttIn").value = attOwn() ? "" : attLink();
  { const f = $("taAttIn").closest(".field"); if(f) f.hidden = attOwn(); }
  $("taSetMsg").textContent = "";
  openModal("taSetModal");
  try{
    const out = await tAdminSettings();
    if(out && out.result === "success"){ const v = (out.settings || {}).attendanceLink || ""; if(v && !$("taAttIn").value) $("taAttIn").value = v; }
    else if(out && out.missing) $("taSetMsg").textContent = "Server settings are not set up yet — the link will be kept on this device only.";
  }catch(x){}
}
async function saveSettings(){
  const v = ($("taAttIn").value || "").trim();
  if(v && !/^https:\/\//i.test(v) && !/^\//.test(v)){ $("taSetMsg").textContent = "The link should start with https://"; return; }
  setAttLink(v);
  const out = await tAdminSetSetting("attendanceLink", v).catch(() => null);
  closeModal("taSetModal");
  toast(out && out.result === "success" ? "Settings saved" : "Saved on this device (server settings not set up yet)", !(out && out.result === "success"));
}

/* v4: the link for THIS class sheet, on this site (so the sheet can talk to this page) */
function attFrameUrl(v){
  if(attOwn()) return new URL("/portal/demo/attendance/", location.origin).toString();
  try{
    const u = new URL(v, location.origin);
    const local = /^\/portal\/attendance\/?$/.test(u.pathname) ? new URL(u.pathname + u.search + u.hash, location.origin) : u;
    local.searchParams.set("cs", /^clsdemo_/.test(window.MQ_SUPABASE_PREFIX || "") ? "demo" : "live");
    return local.toString();
  }catch(x){ return v; }
}
function buildFab(){
  if($("attFab")) return;
  const tb = document.querySelector("#adminView .topbar"), mb = $("menuBtn");
  if(tb && mb && !$("attTopBtn")){
    const t = document.createElement("button");
    t.id = "attTopBtn"; t.type = "button"; t.className = "att-top";
    t.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="17" rx="3"/><path d="M8 2v4M16 2v4M8 12l2.5 2.5L16 9"/></svg><span>Attendance</span>';
    tb.insertBefore(t, mb);
    t.addEventListener("click", toggleAtt);
  }
  const dim = document.createElement("div");
  dim.id = "attDim"; dim.className = "att-dim"; dim.hidden = true;
  document.body.appendChild(dim);
  dim.addEventListener("click", closeAtt);
  const b = document.createElement("button");
  b.id = "attFab"; b.type = "button"; b.className = "att-fab" + (attLink() ? "" : " unset");
  b.setAttribute("aria-label", "Attendance");
  b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="17" rx="3"/><path d="M8 2v4M16 2v4M8 12l2.5 2.5L16 9"/></svg><span>Attendance</span>';
  document.body.appendChild(b);
  const o = document.createElement("div");
  o.id = "attOverlay"; o.className = "att-overlay"; o.hidden = true;
  o.innerHTML = `<div class="att-bar"><span class="att-grab" aria-hidden="true"></span><b>Attendance</b><span class="att-sub">${attOwn() ? "This class sheet's attendance" : "This class sheet's students · marks save straight to Academic Service"}</span>
    <a class="ib" id="attNewTab" target="_blank" rel="noopener" aria-label="Open in a new tab" title="Open in a new tab">↗</a>
    <button class="ib" data-ta="attreload" aria-label="Reload" title="Reload">↻</button>
    <button class="ib" data-ta="attclose" aria-label="Close" title="Close">✕</button></div><div class="att-frame" id="attFrameBox"></div>`;
  document.body.appendChild(o);
  b.addEventListener("click", toggleAtt);
  attGesture(o);
}
/* v19: swipe the attendance sheet's bar — up: full screen; down: back from full screen, or closed */
function attGesture(o){
  if(!document.getElementById("taAttG")){
    const st = document.createElement("style"); st.id = "taAttG";
    st.textContent = ".att-overlay{transition:opacity .25s var(--ease),transform .3s var(--ease),top .28s cubic-bezier(.2,.8,.2,1),left .28s cubic-bezier(.2,.8,.2,1),right .28s cubic-bezier(.2,.8,.2,1),bottom .28s cubic-bezier(.2,.8,.2,1),border-radius .28s}" +
      ".att-overlay.full{top:0;left:0;right:0;bottom:0;border-radius:0}.att-overlay.drag{transition:none}" +
      ".att-bar{touch-action:none;cursor:grab;-webkit-user-select:none;user-select:none}.att-bar:active{cursor:grabbing}.att-bar .ib{cursor:pointer}" +
      ".att-overlay.full .att-grab{background:rgba(250,246,238,.4)}";
    document.head.appendChild(st);
  }
  const bar = o.querySelector(".att-bar"); if(!bar) return;
  let y0 = 0, dy = 0, on = false;
  bar.addEventListener("pointerdown", ev => {
    if(ev.target.closest(".ib") || ev.button !== 0) return;
    on = true; y0 = ev.clientY; dy = 0;
    try{ bar.setPointerCapture(ev.pointerId); }catch(x){}
    o.classList.add("drag");
  });
  bar.addEventListener("pointermove", ev => {
    if(!on) return;
    dy = ev.clientY - y0;
    o.style.transform = dy > 0 ? "translate3d(0," + dy + "px,0)" : "translate3d(0," + Math.max(dy, -80) * 0.35 + "px,0)";
  });
  const end = () => {
    if(!on) return;
    on = false; o.classList.remove("drag"); o.style.transform = "";
    if(dy < -36) o.classList.add("full");
    else if(dy > 70){ if(o.classList.contains("full")) o.classList.remove("full"); else closeAtt(); }
  };
  bar.addEventListener("pointerup", end);
  bar.addEventListener("pointercancel", end);
  bar.addEventListener("dblclick", ev => { if(!ev.target.closest(".ib")) o.classList.toggle("full"); });
}
function toggleAtt(){
  const o = $("attOverlay");
  if(!o.hidden){ closeAtt(); return; }
  const v = attLink();
  if(!v){ openSettings(); toast("Add the attendance link first"); return; }
  let fr = $("attFrame");
  if(!fr){
    fr = document.createElement("iframe");
    fr.id = "attFrame"; fr.title = "Attendance"; fr.src = attFrameUrl(v); fr.dataset.src = v;
    fr.setAttribute("allow", "clipboard-write");
    fr.addEventListener("load", () => { fr.dataset.ready = "1"; });
    $("attFrameBox").appendChild(fr);
  }
  $("attNewTab").href = attFrameUrl(v);
  o.hidden = false; $("attDim").hidden = false;
  if(fr.dataset.ready) attQuiet("resume");
  requestAnimationFrame(() => { o.classList.add("open"); $("attDim").classList.add("open"); });
  $("attFab").classList.add("on");
  document.body.classList.add("att-open");
}
/* tell the attendance sheet to open + Student (or + Class), once it is ready */
function attCommand(cmd, extra){
  if(!attLink()){ openSettings(); toast("Add the attendance link first"); return; }
  if($("attOverlay").hidden) toggleAtt();
  const fr = $("attFrame");
  const send = () => { try{ fr.contentWindow.postMessage(Object.assign({ type: "mq-att-cmd", cmd: cmd }, extra || {}), location.origin); }catch(x){} };
  if(fr.dataset.ready) setTimeout(send, 150); else fr.addEventListener("load", () => setTimeout(send, 900), { once: true });
}
function closeAtt(){
  const o = $("attOverlay"); if(!o || o.hidden) return;
  o.classList.remove("open", "full"); $("attDim").classList.remove("open");
  $("attFab").classList.remove("on");
  document.body.classList.remove("att-open");
  setTimeout(() => { if(!o.classList.contains("open")){ o.hidden = true; $("attDim").hidden = true; } }, 280);   // the frame stays loaded
  attQuiet("pause");   /* v15: no refreshing in the background while it is closed */
}
/* on a phone the button steps aside while the list scrolls down, and comes back on the way up */
(function(){
  let last = window.scrollY, tm = null;
  window.addEventListener("scroll", function(){
    const f = $("attFab"); if(!f) return;
    const y = window.scrollY;
    if(y > last + 6 && y > 120) f.classList.add("away"); else if(y < last - 6) f.classList.remove("away");
    last = y;
    clearTimeout(tm); tm = setTimeout(() => f.classList.remove("away"), 1400);
  }, { passive: true });
})();

/* =================================================================
   EVENTS
   ================================================================= */
document.addEventListener("click", async function(ev){
  const el = ev.target.closest("[data-ta]"); if(!el) return;
  const a = el.dataset.ta, id = el.dataset.id, v = el.dataset.v;
  const t = TA.open ? teacher(TA.open) : null;
  if(a === "reload"){ paintLoading(); await taLoad(true); paintWorkspace(); }
  else if(a === "open"){ if($("taFreeModal") && $("taFreeModal").classList.contains("show")) closeModal("taFreeModal"); openTeacher(id, el.dataset.tab); }
  else if(a === "close"){ if(TA.chat){ TA.chat.destroy(); TA.chat = null; } closeModal("taModal"); }
  else if(a === "tab"){ TA.tab = v; TA.student = null; paintSheet(); if(v === "notices" && t){ await loadNotes(t.id); paintSheet(); paintWorkspace(); } }
  else if(a === "mon"){ TA.month = shiftMonth(TA.month, +v); paintSheet(); if(t) loadBatt(t.id, TA.month).then(() => { if(TA.open === t.id) paintSheet(); }); await loadMonth(TA.month); paintSheet(); }
  else if(a === "batchopen"){ if(!window.MQBatchOpen) return; if(TA.chat){ TA.chat.destroy(); TA.chat = null; } closeModal("taModal"); setTimeout(() => window.MQBatchOpen(id, v || "classes"), 240); }
  else if(a === "student"){ TA.student = id; paintSheet(); $("taBody").scrollTop = 0; }
  else if(a === "back"){ TA.student = null; paintSheet(); }
  else if(a === "notice" && t){
    const ta = $("taNotice"), body = (ta.value || "").trim(); if(!body) return;
    el.disabled = true;
    const out = await tAdminNotice(t.id, body); el.disabled = false;
    if(out && out.result === "success"){ TA.notes[t.id] = out.notes; paintSheet(); toast("Notice posted"); } else toast((out && out.error) || "Could not post", true);
  }
  else if(a === "leave" && t){
    const n = (TA.notes[t.id] || []).find(x => String(x.id) === String(id)); if(!n) return;
    const text = v === "approved" ? `Leave ${fmtRange(n.leave)} approved ✅` : `Leave ${fmtRange(n.leave)} not approved — please contact the office.`;
    const out = await tAdminLeave(id, v, text);
    if(out && out.result === "success"){ TA.notes[t.id] = out.notes; await taRefreshList(); paintSheet(); paintWorkspace(); toast("Leave " + v); } else toast((out && out.error) || "Could not save", true);
  }
  else if(a === "delnote" && t){
    const out = await tAdminDeleteNote(id);
    if(out && out.result === "success"){ TA.notes[t.id] = out.notes; paintSheet(); }
  }
  else if(a === "create" && t){
    const dob = $("taDob").value; if(!dob){ toast("Enter the date of birth", true); return; }
    el.disabled = true;
    const out = await tAdminSaveProfile(t.id, dob); el.disabled = false;
    if(out && out.result === "success"){ TA.profiles[t.id] = out.profile; paintSheet(); paintWorkspace(); toast("Profile made"); } else toast((out && out.error) || "Could not save", true);
  }
  else if(a === "dob" && t){
    const dob = $("taDob").value; if(!dob) return;
    const out = await tAdminSaveProfile(t.id, dob);
    if(out && out.result === "success"){ TA.profiles[t.id] = out.profile; paintSheet(); toast("Date of birth saved"); } else toast((out && out.error) || "Could not save", true);
  }
  else if(a === "active" && t){
    const on = v === "1";
    if(!on && !confirm("Deactivate " + t.name + "'s profile? They are signed out at once.")) return;
    const out = await tAdminSetActive(t.id, on);
    if(out && out.result === "success"){ TA.profiles[t.id] = out.profile; paintSheet(); paintWorkspace(); toast(on ? "Profile switched on" : "Profile switched off"); } else toast((out && out.error) || "Could not save", true);
  }
  else if(a === "reset" && t){
    if(!confirm("Make a new link? The old link stops working and the teacher is signed out.")) return;
    const out = await tAdminResetLink(t.id);
    if(out && out.result === "success"){ TA.profiles[t.id] = out.profile; paintSheet(); toast("New link made — send it to the teacher"); } else toast((out && out.error) || "Could not reset", true);
  }
  else if(a === "copy"){ const i = $("taLinkIn"); if(i){ navigator.clipboard.writeText(i.value).then(() => toast("Link copied"), () => { i.select(); toast("Select and copy the link"); }); } }
  else if(a === "freeclose") closeModal("taFreeModal");
  else if(a === "freemode"){ FREE.mode = v; paintFree(); }
  else if(a === "freeday"){ const i = FREE.days.indexOf(v); if(i >= 0) FREE.days.splice(i, 1); else FREE.days.push(v); FREE.days.sort((x, y) => WEEK.indexOf(x) - WEEK.indexOf(y)); paintFree(); }
  else if(a === "setclose") closeModal("taSetModal");
  else if(a === "setsave") saveSettings();
  else if(a === "attclose") closeAtt();
  else if(a === "acsopen"){ TA.asOpen = !TA.asOpen; paintAsPanel(); }
  else if(a === "acsmake") makeSheet(id, el);
  else if(a === "tlang"){ saveLang(TA.open, el.dataset.v, el); }
  else if(a === "acsrm"){ if(window.NC && NC.removeClass) NC.removeClass(id); }

  else if(a === "newclose") closeModal("taNewModal");
  else if(a === "newfrom"){
    closeModal("taNewModal");
    if(!TA.loaded) await taLoad();
    TA.asOpen = true; paintAsPanel();
    const bx = $("asPanel"); if(bx && !bx.hidden) bx.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  else if(a === "newboth"){ closeModal("taNewModal"); attCommand("add-student"); }
  else if(a === "newonly"){ closeModal("taNewModal"); openForm(null); }
  else if(a === "attreload"){ const fr = $("attFrame"); if(fr) fr.src = fr.dataset.src; }
});
document.addEventListener("change", async function(ev){
  const el = ev.target;
  if(el.matches && el.matches(".ta-tog") && TA.open){
    const k = el.dataset.perm, on = el.checked;
    const out = await tAdminPerms(TA.open, { [k]: on });
    if(out && out.result === "success"){ TA.profiles[TA.open] = out.profile; toast("Saved"); } else { el.checked = !on; toast((out && out.error) || "Could not save", true); }
  }
  if(el.id === "taLangSel"){ TA.lang = el.value || ""; const box = document.querySelector("#wsTeachers .ta-list"); if(box) box.innerHTML = listHtml(); return; }
  if(el.id === "taFreeDate"){ FREE.date = el.value || today(); paintFree(); }
  if(el.id === "taFreeFrom"){ FREE.from = el.value; if(toMin(FREE.to) <= toMin(FREE.from)) FREE.to = minTo(toMin(FREE.from) + 60); paintFree(); }
  if(el.id === "taFreeTo"){ FREE.to = el.value; paintFree(); }
});
document.addEventListener("input", function(ev){
  if(ev.target.id === "acsFind"){
    TA.asFind = ev.target.value; const pos = ev.target.selectionStart;
    paintAsPanel(); const i = $("acsFind"); if(i){ i.focus(); try{ i.setSelectionRange(pos, pos); }catch(x){} }
    return;
  }
  if(ev.target.id === "taQ"){ TA.q = ev.target.value; const box = document.querySelector("#wsTeachers .ta-list"); if(box) box.innerHTML = listHtml(); }
});
document.addEventListener("keydown", function(ev){
  if(ev.key === "Escape" && $("attOverlay") && !$("attOverlay").hidden && !document.querySelector(".modal-backdrop.show")) closeAtt();
});

/* =================================================================
   v4 — CLASS SHEET ↔ ACADEMIC SERVICE
   Academic Service owns the student, the class (teacher, days, time),
   the attendance and the fee. The class sheet owns its link, calendar,
   study material, chat and sign-in. They meet on the MQ ID: one class
   sheet per MQ ID + course, so nothing is made twice.
   ================================================================= */
const ICON_T = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/></svg>';
function sameCourse(a, b){
  a = String(a || "").toLowerCase().trim(); b = String(b || "").toLowerCase().trim();
  return !!a && !!b && (a === b || a.indexOf(b) === 0 || b.indexOf(a) === 0);
}
function sheetsOf(mq){ return (typeof classes !== "undefined" ? classes : []).filter(c => String(c["mqId"] || c["Student ID"] || "").toUpperCase() === mq); }
function plansOfSheet(c){
  const mq = String(c["mqId"] || c["Student ID"] || "").toUpperCase(); if(!mq) return [];
  return TA.plans.filter(p => String(p.studentId || "").toUpperCase() === mq && planRunning(p, today()));
}
/* v6: a class runs on a day when it is Active, or Stopped with its last class day still ahead */
function planRunning(p, ds){ return p.endDate ? p.endDate >= ds : (p.status || "Active") === "Active"; }
function planPauseOn(p, ds){ return (Array.isArray(p.pauses) ? p.pauses : []).find(x => x && x.from && ds >= x.from && (!x.until || ds <= x.until)) || null; }
function planPauseNext(p, ds){ return (Array.isArray(p.pauses) ? p.pauses : []).filter(x => x && x.from && (!x.until || x.until >= ds)).sort((a, b) => a.from < b.from ? -1 : 1)[0] || null; }
function planNoteHtml(p){
  const t = today(), pz = planPauseNext(p, t);
  if(p.endDate) return `<span class="row-note end" title="Made inactive in the attendance">Inactive after ${e(fmtD(p.endDate))}</span>`;
  if(pz) return `<span class="row-note pz" title="${e(pz.reason || "Paused in the attendance")}">${pz.from <= t ? "Paused" : "Pause " + e(fmtD(pz.from))}${pz.until ? " · back " + e(fmtD(addDaysISO(pz.until, 1))) : ""}</span>`;
  return "";
}
function planOfSheet(c){ const ps = plansOfSheet(c); return ps.find(p => sameCourse(p.course, c["Course"])) || ps[0] || null; }

/* each class sheet row: its teacher, and whether the student signs in */
window.CLS_ROW = function(c){
  let h = "";
  if(TA.loaded){
    const p = planOfSheet(c);
    if(p){ const t = teacher(p.teacherId); if(t) h += `<small class="row-teacher">${ICON_T}<span>${e(t.name)}</span></small>`;   /* no teacher: standalone.v1.js marks it */
      h += planNoteHtml(p); }
    else if(c["mqId"]) h += '<small class="row-teacher none">No class yet</small>';
  }
  const si = TA.signins[c["Class ID"]];
  if(si && si.on) h += '<span class="row-note si" title="The student signs in once with phone + date of birth">Sign-in</span>';
  return h;
};

/* ---------------- classes without a class sheet ---------------- */
function hideKey(){ return "mq_as_same_" + (window.MQ_SUPABASE_PREFIX || ""); }
function hiddenPlans(){ try{ return JSON.parse(localStorage.getItem(hideKey()) || "{}") || {}; }catch(x){ return {}; } }
function hidePlan(id){ const h = hiddenPlans(); h[id] = 1; try{ localStorage.setItem(hideKey(), JSON.stringify(h)); }catch(x){} }
/* v12: one class sheet per student — the sheet shows the student's class (same course first, else the
   running one), so a class is covered when it is the class of the student's sheet */
function missingSheets(){
  return TA.plans.filter(p => (p.status || "Active") === "Active" && inWing(p)).map(p => {
    const own = sheetsOf(String(p.studentId || "").toUpperCase());
    if(!own.length) return { p: p, other: null };
    if(own.some(c => { const q = planOfSheet(c); return !q || q.id === p.id; })) return null;
    return { p: p, other: own[0] };
  }).filter(Boolean).sort((a, b) => String(b.p.addedAt || b.p.startDate || "").localeCompare(String(a.p.addedAt || a.p.startDate || "")));
}
function waitingOffice(p){ return !(p.testCopy || p.testStudent || /^TEST-/i.test(String(p.studentId || ""))) && (p.reviewed === false || !!p.setupNeeded); }
function acsRow(x){
  const p = x.p, st = TA.students[p.studentId] || {}, t = teacher(p.teacherId), days = planDays(p).join(" · ");
  return `<div class="acs-row"><div class="acs-mid"><b>${e(st.name || p.studentId)}</b> <span class="acs-id">${e(p.studentId)}</span>
      <small>${e(p.course || "—")} · ${e(t ? t.name : "No teacher")}${days ? " · " + e(days) : ""}${tLabel(p) ? " · " + e(tLabel(p)) : ""}</small>
      <span class="acs-chips">${x.other ? '<span class="ta-chip warn">Second class</span>' : ""}${!x.other && !st.dob ? '<span class="ta-chip">No date of birth · sign-in stays off</span>' : ""}</span>
      ${x.other ? `<small class="acs-why">One class sheet per student: their sheet shows ${e((planOfSheet(x.other) || {}).course || x.other["Course"] || "the other class")}. ${p.addedVia === "class-sheet" || p.testCopy || p.testStudent ? "Remove this one if it was made by mistake." : "Make one of them inactive in the attendance."}</small>` : ""}</div>
    <div class="acs-acts">${x.other ? (p.addedVia === "class-sheet" || p.testCopy || p.testStudent ? `<button class="btn-ghost acs-b danger" data-ta="acsrm" data-id="${e(p.id)}">Remove</button>` : "")
        : `<button class="btn-solid acs-b" data-ta="acsmake" data-id="${e(p.id)}">Create sheet</button>`}</div></div>`;
}
function paintAsPanel(){
  const box = $("asPanel"); if(!box) return;
  if(!TA.loaded || TA.error){ box.hidden = true; return; }
  const list = missingSheets();
  if(!list.length && !TA.asOpen){ box.hidden = true; box.innerHTML = ""; return; }
  const q = (TA.asFind || "").trim().toUpperCase();
  const found = q ? TA.plans.filter(p => String(p.studentId || "").toUpperCase() === q && (p.status || "Active") === "Active") : [];
  const html = `<button class="acs-head" data-ta="acsopen" aria-expanded="${!!TA.asOpen}">
      <span class="acs-ic" aria-hidden="true">⇄</span>
      <span class="acs-t"><b>${list.length ? list.length + " class" + (list.length === 1 ? "" : "es") + " without a class sheet" : "Every class has its sheet"}</b>
        <small>${list.length ? "Create sheet makes the student's page and its link" : "Every running class has its page"}</small></span>
      <span class="acs-cv" aria-hidden="true">${TA.asOpen ? "▴" : "▾"}</span></button>
    ${TA.asOpen ? `<div class="acs-list">${list.map(acsRow).join("")}
      </div>` : ""}`;
  box.hidden = false;
  if(box._html !== html){ box._html = html; box.innerHTML = html; }
}
function matchCourse(name){
  const list = (typeof courses !== "undefined" ? courses : []).filter(c => c.active);
  const n = String(name || "").toLowerCase().trim(); if(!n) return "";
  const hit = list.find(c => String(c.name).toLowerCase() === n) || list.find(c => sameCourse(c.name, n));
  return hit ? hit.name : "";
}
function studentPhone(st){
  const w = digits(st.whatsapp), cc = digits(st.whatsappCC);
  if(w) return (cc && w.length <= 10 ? "+" + cc + " " : "") + w;
  return String(st.phone || "");
}
function sheetPayload(p){
  const st = TA.students[p.studentId] || {};
  return { studentName: st.name || p.studentId, studentId: p.studentId, course: matchCourse(p.course), mqId: p.studentId,
    classTime: /^\d{1,2}:\d{2}$/.test(p.time || "") ? p.time : "", subjects: [], joinDate: p.startDate || today(),
    whatsapp: "", phone: studentPhone(st), status: "Active", studyMaterial: "", hifzLink: "" };
}
/* the course has no match in this class sheet's courses: the form opens filled in, the admin picks the course */
function prefillForm(pl, dob, asCourse){
  openForm(null);
  $("fName").value = pl.studentName; $("fStudentId").value = pl.studentId; $("fMqId").value = pl.mqId;
  $("fClassTime").value = pl.classTime; $("fJoinDate").value = pl.joinDate; $("fPhone").value = pl.phone;
  if($("fSiDob")){ $("fSiDob").value = dob || ""; $("fSiOn").checked = false; }
  setTimeout(() => { const c = $("fCourse"); if(c) c.focus(); }, 260);
  toast("Choose the course (" + (asCourse || "—") + "), then Save");
}
async function makeSheet(planId, btn){
  const p = TA.plans.find(x => x.id === planId); if(!p) return;
  const st = TA.students[p.studentId] || {}, pl = sheetPayload(p);
  if(sheetsOf(String(p.studentId).toUpperCase()).some(c => !c["Course"] || sameCourse(c["Course"], p.course))){ toast("This class already has a sheet"); paintAsPanel(); return; }
  if(!pl.course){ prefillForm(pl, st.dob, p.course); return; }
  if(btn){ btn.disabled = true; btn.textContent = "Making…"; }
  let out = null;
  try{ out = await saveClass(pl); }catch(err){ out = { result: "error", error: String(err && err.message || err) }; }
  if(!out || out.result !== "success"){ if(btn){ btn.disabled = false; btn.textContent = "Create sheet"; } toast((out && out.error) || "Could not make the sheet", true); return; }
  await loadClasses();
  const c = classes.find(x => x["Share Token"] === out.token);
  let si = "";
  if(c && st.dob && digits(pl.phone).length >= 9 && !TA.siMissing){
    /* v7: the phone + date of birth are kept ready, the sign-in stays off until switched on in Edit */
    const r = await sAdmin("set", { classId: c["Class ID"], phone: pl.phone, dob: st.dob, on: false }).catch(() => null);
    if(r && r.result === "success") await siLoad();
  }
  WING.ref = null; paintAsPanel();
  snack("Class sheet made for " + (st.name || p.studentId) + "." + si + " Add its calendar next.", c ? [
    ["Add calendar", () => { location.href = "calendars.html?id=" + encodeURIComponent(c["Class ID"]); }],
    ["Share link", () => openShare(c)]] : []);
}

/* ---------------- + New class sheet: three ways ---------------- */
function ensureNewModal(){
  if($("taNewModal")) return;
  const d = document.createElement("div");
  d.className = "modal-backdrop"; d.id = "taNewModal";
  d.innerHTML = `<div class="modal ta-new"><div class="modal-head"><h3>New <span class="accent">class sheet</span></h3>
      <p>A class sheet belongs to a class in Academic Service, so the office sees the student and sets the fee.</p></div>
    <div class="modal-body" id="taNewBody"></div>
    <div class="modal-foot"><button class="btn-ghost" data-ta="newclose">Cancel</button></div></div>`;
  document.body.appendChild(d);
  d.addEventListener("click", ev => { if(ev.target === d) closeModal("taNewModal"); });
}
window.CLS_NEW = function(){
  if(window.NC && NC.open) return NC.open(null);   /* v15: one way to make a class — New class */
  ensureNewModal();
  const n = TA.loaded ? missingSheets().length : 0;
  $("taNewBody").innerHTML = `
    <button class="new-opt" data-ta="newfrom"><span class="no-ic">⇄</span><span><b>From Academic Service</b>
      <small>${n ? n + " class" + (n === 1 ? " is" : "es are") + " waiting for a sheet" : "A class already in Academic Service"} — one tap each</small></span></button>
    <button class="new-opt" data-ta="newboth"><span class="no-ic">＋</span><span><b>New student or new class</b>
      <small>Add them in the attendance sheet (+ Student / + Class). The office reviews it and sets the fee; the class then waits here for its sheet.</small></span></button>
    <button class="new-opt quiet" data-ta="newonly"><span class="no-ic">✎</span><span><b>Class sheet only</b>
      <small>Not in Academic Service — fill the form by hand</small></span></button>`;
  openModal("taNewModal");
};

/* ---------------- a small message with buttons ---------------- */
function snack(msg, acts){
  let s = $("taSnack");
  if(!s){ s = document.createElement("div"); s.id = "taSnack"; s.className = "ta-snack"; s.setAttribute("role", "status"); document.body.appendChild(s); }
  s._acts = acts || [];
  s.innerHTML = `<span class="sn-t">${e(msg)}</span>` + s._acts.map((a, i) => `<button class="sn-b" data-snack="${i}">${e(a[0])}</button>`).join("") +
    '<button class="sn-x" data-snack="x" aria-label="Close">✕</button>';
  s.classList.add("show"); clearTimeout(s._t); s._t = setTimeout(() => s.classList.remove("show"), 14000);
}
document.addEventListener("click", function(ev){
  const b = ev.target.closest("[data-snack]"); if(!b) return;
  const s = $("taSnack"); s.classList.remove("show");
  const i = b.dataset.snack; if(i !== "x" && s._acts[+i]) s._acts[+i][1]();
});

/* ---------------- the attendance sheet says a student / class was added ---------------- */
async function reloadAs(){
  try{
    const [ts, ps, ss] = await readAs();
    TA.teachers = ts.filter(t => (t.kind || "teacher") !== "staff")
      .sort((a, b) => ((a.status || "Active") !== "Active") - ((b.status || "Active") !== "Active") || String(a.name).localeCompare(String(b.name)));
    TA.plans = ps; TA.students = {}; ss.forEach(x => { TA.students[x.id] = x; });
    return true;
  }catch(x){ return false; }
}
/* v18: links from the attendance into a teacher's profile and the cover tool */
window.addEventListener("message", function(ev){
  if(ev.origin !== location.origin || !ev.data || ev.data.type !== "mq-att") return;
  const e = ev.data.ev; if(e !== "open-teacher" && e !== "open-cover") return;
  const tid = String(ev.data.teacherId || ""); if(!tid) return;
  if(!TA.loaded){ toast("The teachers are still loading — try again in a moment", true); return; }
  if(!teacher(tid)){ toast("That teacher is not on the list", true); return; }
  closeAtt();
  setTimeout(() => {
    if(e === "open-cover") openCover(tid, String(ev.data.date || "") >= today() ? String(ev.data.date) : today());
    else openTeacher(tid, ev.data.tab || "students");
  }, 280);
});
window.addEventListener("message", async function(ev){
  if(ev.origin !== location.origin || !ev.data || ev.data.type !== "mq-att" || !TA.loaded) return;
  if(ev.data.ev === "plan-paused" || ev.data.ev === "plan-stopped"){
    /* the attendance changed a class: refresh the rows (the change reaches Supabase a moment later) */
    for(const wait of [2500, 6000]){ await new Promise(r => setTimeout(r, wait)); if(await reloadAs()) break; }
    clsAfterLoad(); if(currentWs() === "teachers") paintWorkspace();
    if(ev.data.ev === "plan-stopped" && ev.data.endDate) snack("Class inactive after " + fmtD(ev.data.endDate) + " — its class sheet turns off then, and the student is signed out.");
    return;
  }
  if(ev.data.ev !== "plan-added" && ev.data.ev !== "student-added") return;
  let p = null;
  for(const wait of [2500, 5000]){
    await new Promise(r => setTimeout(r, wait));
    if(!(await reloadAs())) continue;
    if(ev.data.ev !== "plan-added") break;
    p = TA.plans.find(x => x.id === ev.data.planId) ||
        TA.plans.filter(x => x.studentId === ev.data.studentId && byLink(x)).sort((a, b) => String(b.addedAt || "").localeCompare(String(a.addedAt || "")))[0] || null;
    if(p) break;
  }
  WING.ref = null; paintAsPanel();
  if(currentWs() === "teachers") paintWorkspace();
  if(p && missingSheets().some(x => x.p.id === p.id)){
    const st = TA.students[p.studentId] || {};
    snack("New class in the attendance: " + (st.name || p.studentId) + " · " + (p.course || ""), [["Create class sheet", () => makeSheet(p.id)]]);
  }
});

/* ---------------- student sign-in (class sheet form) ---------------- */
async function siLoad(){
  const out = await sAdmin("get").catch(() => null);
  if(out && out.result === "success"){ TA.signins = out.signins || {}; TA.siMissing = false; }
  else if(out && out.missing) TA.siMissing = true;
  if(typeof applyView === "function" && typeof classes !== "undefined" && classes.length) applyView();
}
function siNote(c, si){
  if(TA.siMissing) return "Student sign-in is not set up on the server yet (run clsdemo-signin-wing-v1.sql).";
  if(si && si.on) return "On · " + si.devices + " phone" + (si.devices === 1 ? "" : "s") + " signed in" + (si.lastSeen ? " · last opened " + ago(si.lastSeen) : "");
  return c ? "Off — the link alone opens this sheet." : "Turns on when the contact number and the date of birth are filled.";
}
window.CLS_SI = {
  fill(c){
    if(!$("fSiField")) return;
    const si = c ? TA.signins[c["Class ID"]] : null;
    /* one phone number: the sign-in uses the sheet's contact number, so an empty contact takes the sign-in's */
    if(si && si.phone && !$("fPhone").value.trim()) $("fPhone").value = si.phone;
    $("fSiDob").value = si && si.dob ? si.dob : "";
    $("fSiOn").checked = c ? !!(si && si.on) : false;   // v7: off unless switched on
    $("fSiOut").hidden = !(si && si.devices);
    $("fSiNote").textContent = siNote(c, si);
    $("fSiField").classList.toggle("off", !!TA.siMissing);
  },
  async save(classId){
    if(!$("fSiField") || !classId || TA.siMissing) return;
    const prev = TA.signins[classId], dob = $("fSiDob").value, phone = $("fPhone").value.trim();
    let on = $("fSiOn").checked;
    if(!prev && !dob) return;
    if(on && (!dob || digits(phone).length < 9)){ on = false; toast("Sign-in stays off: it needs the contact number and the date of birth", true); }
    const out = await sAdmin("set", { classId: classId, phone: phone, dob: dob, on: on }).catch(() => null);
    if(out && out.result === "success") await siLoad();
    else if(out && out.missing) TA.siMissing = true;
    else toast((out && out.error) || "Could not save the sign-in", true);
  }
};
const siOut = $("fSiOut");
if(siOut) siOut.addEventListener("click", async function(){
  if(typeof editingId === "undefined" || !editingId) return;
  if(!confirm("Sign this student out on every phone? They sign in again with the phone number and date of birth.")) return;
  const out = await sAdmin("signout", { classId: editingId }).catch(() => null);
  if(out && out.result === "success"){ await siLoad(); CLS_SI.fill(classes.find(x => x["Class ID"] === editingId) || null); toast("Signed out on every phone"); }
  else toast((out && out.error) || "Could not sign out", true);
});

/* after the teachers load: teacher names on the rows, the waiting classes */
function clsAfterLoad(){
  WING.ref = null;
  paintAsPanel();
  if(typeof applyView === "function" && typeof classes !== "undefined" && classes.length) applyView();
}
/* the class list was repainted (a save, a refresh): the waiting classes may have changed */
(function(){
  const lc = $("listContent"); if(!lc) return;
  let tm = null;
  new MutationObserver(() => { clearTimeout(tm); tm = setTimeout(() => { WING.ref = null; if(TA.loaded) paintAsPanel(); }, 250); })
    .observe(lc, { childList: true });
})();

/* =================================================================
   v5 — ACADEMIC SERVICE THROUGH THE KEPT COPY
   ================================================================= */
async function readAs(){
  const v = null;   /* v15: the demo keeps its own lists — no kept copy of Academic Service to ask */
  if(v && v.result === "success"){
    TA.viaCopy = true;
    TA.backup = Object.assign({}, TA.backup || {}, { kept: v.kept || {}, gone: v.gone || {}, at: v.at || "" });
    return [v.teachers || [], v.plans || [], v.students || [], v.holidays || []];
  }
  TA.viaCopy = false;   // the backup SQL is not run yet: read Academic Service directly, as before
  return Promise.all([fetchAcTeachers(), fetchAcPlans(), fetchAcStudents(), fetchAcHolidays().catch(() => [])]);
}
async function readAsClasses(from, to){
  if(TA.viaCopy){
    const v = await asView({ action: "classes", from: from, to: to }).catch(() => null);
    if(v && v.result === "success") return v.classes || [];
  }
  return fetchAcClasses(from, to);
}
function goneTotal(){ const g = (TA.backup && TA.backup.gone) || {}; return (g.student || 0) + (g.teacher || 0) + (g.plan || 0); }
function goneLine(){
  const g = (TA.backup && TA.backup.gone) || {}, parts = [];
  if(g.student) parts.push(g.student + " student" + (g.student === 1 ? "" : "s"));
  if(g.teacher) parts.push(g.teacher + " teacher" + (g.teacher === 1 ? "" : "s"));
  if(g.plan) parts.push(g.plan + " class" + (g.plan === 1 ? "" : "es"));
  if(g.class) parts.push(g.class + " attendance mark" + (g.class === 1 ? "" : "s"));
  return parts.join(", ");
}
async function backupSync(force){
  const r = await asSync(force).catch(() => null);
  if(r && r.result === "success"){ TA.backup = { kept: r.kept || {}, gone: r.gone || {}, at: r.at || "", skipped: !!r.skipped }; }
  else if(r && r.missing) TA.backup = null;
  paintBackupBanner();
  if($("taBkInfo")) paintBackupInfo();
  return r;
}
function paintBackupBanner(){
  let b = $("bkBanner");
  const box = $("asPanel");
  if(!b && box){ b = document.createElement("div"); b.id = "bkBanner"; b.className = "bk-banner"; box.parentNode.insertBefore(b, box); }
  if(!b) return;
  const n = goneTotal();
  b.hidden = !n;
  if(n) b.innerHTML = `<span class="bk-ic" aria-hidden="true">⛁</span><span class="bk-t"><b>Academic Service no longer has ${e(goneLine())}.</b>
    <small>The class sheet keeps working from its own copy — they show “Not in Academic Service”.</small></span>`;
}
function paintBackupInfo(){
  const box = $("taBkInfo"); if(!box) return;
  if(!TA.backup){ box.innerHTML = '<span class="ta-p">The backup needs <code>clsdemo-cover-backup-v1.sql</code> in Supabase.</span>'; return; }
  const k = TA.backup.kept || {}, n = goneTotal();
  box.innerHTML = `<div class="bk-kept">${[["student","students"],["teacher","teachers"],["plan","classes"],["class","attendance marks"],["holiday","holidays"]]
      .map(([key, l]) => `<span><b>${k[key] || 0}</b> ${l}</span>`).join("")}</div>
    <span class="ta-p">Kept here from Academic Service${TA.backup.at ? " · last copy " + e(ago(TA.backup.at)) : ""}. Refreshed by itself every 3 hours while the admin is open.</span>
    ${n ? `<div class="ta-note warn">Academic Service no longer has ${e(goneLine())}. The class sheet is using its copy.</div>` : ""}`;
}

/* =================================================================
   v5 — BACKUP: review and send back to Academic Service (3 steps)
   ================================================================= */
const BK = { step: 1, items: [], months: [], pick: {}, busy: false, result: null };
function ensureBkModal(){
  if($("taBkModal")) return;
  const d = document.createElement("div");
  d.className = "modal-backdrop"; d.id = "taBkModal";
  d.innerHTML = `<div class="modal ta-bk"><div class="modal-head"><h3>Send back to <span class="accent">Academic Service</span></h3>
      <p>Records the class sheet still has, but Academic Service no longer has.</p></div>
    <div class="modal-body" id="taBkBody"></div>
    <div class="modal-foot" id="taBkFoot"></div></div>`;
  document.body.appendChild(d);
  d.addEventListener("click", ev => { if(ev.target === d && !BK.busy) closeModal("taBkModal"); });
}
async function openBackup(){
  ensureBkModal();
  BK.step = 1; BK.result = null;
  $("taBkBody").innerHTML = '<div class="loading"><div class="loading-spin"></div></div>'; $("taBkFoot").innerHTML = "";
  openModal("taBkModal");
  const out = await asRestore({ action: "preview" }).catch(() => null);
  if(!out || out.result !== "success"){
    $("taBkBody").innerHTML = `<div class="ta-note warn">${e((out && out.missing) ? "The backup needs clsdemo-cover-backup-v1.sql in Supabase." : (out && out.error) || "Could not read the backup.")}</div>`;
    $("taBkFoot").innerHTML = '<button class="btn-ghost" data-ta="bkclose">Close</button>'; return;
  }
  BK.items = out.items || []; BK.months = out.months || []; BK.pick = {};
  BK.items.forEach(x => { BK.pick[x.kind + "|" + x.id] = true; });
  BK.months.forEach(x => { BK.pick["m|" + x.planId + "|" + x.month] = true; });
  TA.backup = Object.assign({}, TA.backup || {}, { kept: out.kept || {}, gone: out.gone || {}, at: out.at || "" });
  paintBk();
}
function bkLabel(x){
  if(x.kind === "student") return [x.name || x.id, x.id + " · student"];
  if(x.kind === "teacher") return [x.name || x.id, x.id + " · teacher"];
  if(x.kind === "plan") return [studentName(x.studentId) + " · " + (x.course || "class"), x.id + " · class with " + ((teacher(x.teacherId) || {}).name || x.teacherId || "no teacher")];
  return [x.name || x.id, x.id + " · holiday " + (x.from || "") + (x.to && x.to !== x.from ? " – " + x.to : "")];
}
function bkChosen(){
  return { items: BK.items.filter(x => BK.pick[x.kind + "|" + x.id]).map(x => ({ kind: x.kind, id: x.id })),
           months: BK.months.filter(x => BK.pick["m|" + x.planId + "|" + x.month]).map(x => ({ planId: x.planId, month: x.month })) };
}
function paintBk(){
  const steps = `<div class="bk-steps">${["Review", "Check", "Confirm"].map((l, i) => `<span class="${BK.step === i + 1 ? "on" : BK.step > i + 1 ? "done" : ""}">${i + 1}. ${l}</span>`).join("")}</div>`;
  const ch = bkChosen(), n = ch.items.length + ch.months.length;
  let body = "", foot = "";
  if(BK.result){
    body = steps + `<div class="ta-note ok">Sent back: <b>${BK.result.restored || 0}</b> record${BK.result.restored === 1 ? "" : "s"}${BK.result.skipped ? " · " + BK.result.skipped + " skipped (Academic Service has them now)" : ""}.</div>
      <p class="ta-p">The office sees them after reloading Academic Service. Nothing that already existed there was changed.</p>`;
    foot = '<button class="btn-solid" data-ta="bkclose">Done</button>';
  } else if(!BK.items.length && !BK.months.length){
    body = steps + '<div class="ta-empty">Academic Service has every record the class sheet uses. Nothing to send back.</div>';
    foot = '<button class="btn-ghost" data-ta="bkclose">Close</button>';
  } else if(BK.step === 1){
    const row = (key, title, sub, forget) => `<label class="bk-row"><input type="checkbox" data-bk="${e(key)}" ${BK.pick[key] ? "checked" : ""}/>
      <span class="bk-mid"><b>${e(title)}</b><small>${e(sub)}</small></span>${forget ? `<button type="button" class="ta-link" data-ta="bkforget" data-v="${e(forget)}" title="It was deleted on purpose — stop keeping it here">Forget</button>` : ""}</label>`;
    body = steps + `<p class="ta-p">Tick what should go back. <b>Forget</b> = it was deleted on purpose; the class sheet stops keeping it.</p>
      <div class="bk-list">${BK.items.map(x => { const l = bkLabel(x); return row(x.kind + "|" + x.id, l[0], l[1] + " · gone " + ago(x.goneAt), x.kind + "|" + x.id); }).join("")}
      ${BK.months.map(x => row("m|" + x.planId + "|" + x.month, "Attendance · " + x.month, x.marks + " mark" + (x.marks === 1 ? "" : "s") + " of " + x.planId + " (" + studentName(((TA.plans.find(p => p.id === x.planId)) || {}).studentId) + ")", "")).join("")}</div>`;
    foot = `<button class="btn-ghost" data-ta="bkclose">Cancel</button><button class="btn-solid" data-ta="bknext" ${n ? "" : "disabled"}>Next · ${n} chosen</button>`;
  } else if(BK.step === 2){
    const by = {}; ch.items.forEach(x => { by[x.kind] = (by[x.kind] || 0) + 1; });
    body = steps + `<div class="bk-sum">${Object.keys(by).map(k => `<span><b>${by[k]}</b> ${k}${by[k] === 1 ? "" : "s"}</span>`).join("")}${ch.months.length ? `<span><b>${ch.months.length}</b> month${ch.months.length === 1 ? "" : "s"} of attendance</span>` : ""}</div>
      <ul class="bk-rules"><li>Each record goes back exactly as the class sheet last copied it, marked <i>restored from the class sheet</i>.</li>
        <li>A record that exists in Academic Service now is <b>never</b> changed.</li>
        <li>Attendance goes back only for a month that has no marks there now.</li>
        <li>Fees and payments are not part of this — they stay with the office.</li></ul>`;
    foot = '<button class="btn-ghost" data-ta="bkback">Back</button><button class="btn-solid" data-ta="bknext">Next</button>';
  } else {
    body = steps + `<p class="ta-p">Type <b>RESTORE</b> to send ${n} record${n === 1 ? "" : "s"} back to Academic Service.</p>
      <input id="bkWord" class="bk-word" autocomplete="off" autocapitalize="characters" placeholder="RESTORE" />`;
    foot = `<button class="btn-ghost" data-ta="bkback">Back</button><button class="btn-solid danger" data-ta="bkapply" id="bkApply" disabled>${BK.busy ? "Sending…" : "Send to Academic Service"}</button>`;
  }
  $("taBkBody").innerHTML = body; $("taBkFoot").innerHTML = foot;
  if(BK.step === 3 && !BK.result) setTimeout(() => { const w = $("bkWord"); if(w) w.focus(); }, 60);
}
async function bkApply(){
  if(BK.busy) return;
  const ch = bkChosen();
  BK.busy = true; paintBk(); $("bkWord") && ($("bkWord").value = "RESTORE");
  const out = await asRestore({ action: "apply", confirm: "RESTORE", items: ch.items, months: ch.months }).catch(() => null);
  BK.busy = false;
  if(out && out.result === "success"){
    BK.result = out; TA.backup = Object.assign({}, TA.backup || {}, { kept: out.kept || {}, gone: out.gone || {} });
    paintBk(); paintBackupBanner(); taLoad(true).then(() => { paintWorkspace(); clsAfterLoad(); });
  } else { paintBk(); toast((out && out.error) || "Could not send back", true); }
}
/* a JSON file the admin keeps: the class sheets (with calendars) + the kept Academic Service copy */
async function downloadBackup(){
  const v = TA.viaCopy ? await asView({ action: "lists" }).catch(() => null) : null;
  const data = { exportedAt: new Date().toISOString(), prefix: window.MQ_SUPABASE_PREFIX || "",
    classSheets: typeof classes !== "undefined" ? classes : [], batches: typeof batches !== "undefined" ? batches : [],
    academicService: v && v.result === "success" ? { teachers: v.teachers, students: v.students, plans: v.plans, holidays: v.holidays } : null,
    covers: TA.subs || [] };
  const blob = new Blob([JSON.stringify(data, null, 1)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "class-sheet-backup-" + today() + ".json";
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  toast("Backup downloaded — keep it somewhere safe; it holds the share links");
}

/* =================================================================
   v5 — COVER CLASSES
   ================================================================= */
const COVER = { tid: "", date: "", from: "", to: "", sel: {}, auto: {}, note: {}, busy: "", q: "", lang: "", bulk: false,
  link: {}, block: {}, all: false, only: null, sep: {}, gbusy: "", lv: null, lvNext: null };                   /* v23 · v24: sep, gbusy, lv */
/* v23: a leave for some classes only — just those */
function onlyF(list){ return COVER.only && COVER.only.length ? list.filter(p => COVER.only.indexOf(p.id) >= 0) : list; }
function onlyB(list){ return COVER.only && COVER.only.length ? list.filter(x => COVER.only.indexOf(x.batchId) >= 0 || COVER.only.indexOf("b:" + x.batchId) >= 0) : list; }
/* v17: batch classes in the cover tool. day[ds] = every batch with a class that day (clsdemo_batt_a 'day'); list = planned batch covers */
const BCOV = { day: {}, list: null, off: false };
/* v22: the attendance marks of a day, for the cover tool — { planId: { mark, status, coverBy } } */
const DAYM = {};
async function loadDayMarks(ds, force){
  if(DAYM[ds] && !force) return DAYM[ds];
  const out = await tSubAdmin({ action: "day", date: ds }).catch(() => null);
  DAYM[ds] = out && out.result === "success" ? (out.marks || {}) : {};
  return DAYM[ds];
}
const ATT_STOP = { P: 1, E: 1, L: 1 };
async function loadBatchDay(ds, force){
  if(BCOV.day[ds] && !force) return BCOV.day[ds];
  let out = null; try{ out = await mqAdminFn("batt_a", { action: "day", date: ds }); }catch(x){ out = null; }
  BCOV.off = !(out && out.result === "success");
  BCOV.day[ds] = BCOV.off ? [] : (out.items || []);
  return BCOV.day[ds];
}
async function loadBatchCovers(){
  let out = null; try{ out = await mqAdminFn("batt_a", { action: "covers" }); }catch(x){ out = null; }
  BCOV.list = out && out.result === "success" ? (out.covers || []) : [];
}
function batchesOn(tid, ds){ return (BCOV.day[ds] || []).filter(x => x.teacherId === tid && x.status !== "off"); }
/* v23: every leave day's batches and marks, for the All-days view */
async function loadAllDays(){ await Promise.all(coverDates().map(d => Promise.all([BCOV.day[d] ? null : loadBatchDay(d), loadDayMarks(d)]))); }
async function setCoverDay(ds){
  if(ds === "all"){ COVER.all = true; COVER.sel = {}; COVER.auto = {}; paintCover(); await loadAllDays(); if(COVER.all) paintCover(); return; }
  COVER.all = false;
  COVER.date = ds; COVER.sel = {}; COVER.auto = {}; paintCover();
  await Promise.all([BCOV.day[ds] ? null : loadBatchDay(ds), loadDayMarks(ds, true)]);      /* v22 */
  if(COVER.date === ds) paintCover();
}
async function loadSubs(){
  const out = await tSubAdmin({ action: "list", from: addDaysISO(today(), -30), to: addDaysISO(today(), 60) }).catch(() => null);
  if(out && out.result === "success"){ TA.subs = out.subs || []; TA.subsLoaded = true; TA.subsMissing = false; }
  else if(out && out.missing){ TA.subsMissing = true; }
}
function addDaysISO(ds, n){ const d = new Date(ds + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
/* tell an open attendance sheet (same site) to re-read the planned covers — never opens it */
function attQuiet(cmd){ const fr = $("attFrame"); if(!fr || !fr.dataset.ready) return; try{ fr.contentWindow.postMessage({ type: "mq-att-cmd", cmd: cmd }, location.origin); }catch(x){} }
function classesOn(tid, ds){
  const dw = dowOf(ds);
  return TA.plans.filter(p => p.teacherId === tid && planRunning(p, ds) && inWing(p) && !planPauseOn(p, ds) &&
    planDays(p).indexOf(dw) >= 0 && (!p.startDate || p.startDate <= ds))
    .sort((a, b) => (toMin(tOn(a, ds)) || 0) - (toMin(tOn(b, ds)) || 0));
}
function subOf(planId, ds){ return TA.subs.find(x => x.planId === planId && x.date === ds && x.status === "planned"); }
function holidayOn(ds){ return (TA.holidays || []).find(h => h.from && ds >= h.from && ds <= (h.to || h.from)); }
/* 0 free · 1 free time not set · 2 outside free time / day off · 3 busy (class, another cover, leave) */
function coverFit(tid, ds, a, b){
  const dw = dowOf(ds);
  const clash = TA.plans.find(p => p.teacherId === tid && (p.status || "Active") === "Active" && planDays(p).indexOf(dw) >= 0 &&
    (!p.startDate || p.startDate <= ds) && toMin(tOn(p, ds)) !== null && toMin(tOn(p, ds)) < b && toMin(tOn(p, ds)) + (+p.duration || 50) > a);
  if(clash) return [3, "Has a class then"];
  const cov = TA.subs.find(x => x.status === "planned" && x.subId === tid && x.date === ds && toMin(x.time) !== null && toMin(x.time) < b && toMin(x.time) + (+x.duration || 50) > a);
  if(cov) return [3, "Covering another class then"];
  if(a !== null && b !== null){
    const bc = (BCOV.day[ds] || []).find(x => toMin(x.time) !== null && toMin(x.time) < b && toMin(x.time) + (+x.minutes || 60) > a && x.status !== "off" && x.status !== "absent" &&
      ((x.teacherId === tid && !(x.plannedSub && x.plannedSub.subId)) || (x.plannedSub && x.plannedSub.subId === tid)));
    if(bc) return [3, bc.teacherId === tid ? "Has a batch class then" : "Covering a batch then"];
  }
  const lv = (TA.leaves || []).find(l => l.teacherId === tid && (l.leave || {}).status !== "declined" && ds >= l.leave.from && ds <= l.leave.to);
  if(lv) return [3, "On leave"];
  const av = TA.avail[tid];
  if(!av) return [1, "Free time not set"];
  if(dayOff(av, dw)) return [2, "Day off"];
  if(a === null) return [1, "No class time"];
  return rangesOf(av, dw).some(r => toMin(r[0]) <= a && toMin(r[1]) >= b) ? [0, "Free"] : [2, "Outside their free time"];
}
function coverCandidates(p, ds){
  const a = toMin(p.id && String(p.id).indexOf("b:") === 0 ? p.time : tOn(p, ds)), b = a === null ? null : a + (+p.duration || 50);
  return wingTeachers().filter(t => t.id !== p.teacherId && (t.status || "Active") === "Active")
    .map(t => ({ t: t, fit: coverFit(t.id, ds, a, b), prof: !!(TA.profiles[t.id] && TA.profiles[t.id].active), lang: !p.language || tLangs(t).indexOf(p.language) >= 0 }))
    .filter(c => tMatch(c.t, COVER.q || "", COVER.lang || ""))
    .sort((x, y) => x.fit[0] - y.fit[0] || (y.lang - x.lang) || (y.prof - x.prof) || String(x.t.name).localeCompare(String(y.t.name)));
}
function ensureCoverModal(){
  if($("taCoverModal")) return;
  const d = document.createElement("div");
  d.className = "modal-backdrop"; d.id = "taCoverModal";
  d.innerHTML = `<div class="modal ta-cover"><div class="modal-head"><h3>Cover a <span class="accent">class</span></h3>
      <p>Another teacher takes the class for one day. They see only the student's first name, course, time and material, and a Join that works on that day.</p></div>
    <div class="modal-body" id="taCoverBody"></div>
    <div class="modal-foot"><button class="btn-ghost" data-ta="covclose">Close</button></div></div>`;
  document.body.appendChild(d);
  d.addEventListener("click", ev => { if(ev.target === d){ closeModal("taCoverModal"); covBack(); } });
}
/* from/to: the days of an approved leave (the day chips then show those days) */
async function openCover(tid, ds, from, to, only){
  ensureCoverModal();
  if(!TA.loaded) await taLoad();
  COVER.tid = tid || ""; COVER.date = ds || today(); COVER.from = from || ""; COVER.to = to || ""; COVER.sel = {}; COVER.auto = {}; COVER.note = {};
  COVER.link = {}; COVER.block = {}; COVER.only = Array.isArray(only) && only.length ? only : null;            /* v23 */
  COVER.sep = {}; COVER.gbusy = ""; COVER.lv = null; COVER.lvNext = null;                                                          /* v24 */
  if(!TA.loaded) await taLoad();
  if(COVER.tid && !COVER.from) leaveSpan();                                                                  /* v24: on leave? its days */
  COVER.all = !!(COVER.from && COVER.to && COVER.to > COVER.from);
  if(COVER.all) await loadAllDays();
  $("taCoverBody").innerHTML = '<div class="loading"><div class="loading-spin"></div></div>';
  openModal("taCoverModal");
  await Promise.all([loadSubs(), loadBatchDay(COVER.date, true), loadBatchCovers(), loadDayMarks(COVER.date, true)]);
  paintCover();
}
function coverDates(){
  const out = [];
  if(COVER.from && COVER.to){ for(let d = COVER.from; d <= COVER.to && out.length < 14; d = addDaysISO(d, 1)) out.push(d); return out; }
  for(let i = 0; i < 7; i++) out.push(addDaysISO(today(), i));
  return out;
}
/* v23: one day's classes and batches in the cover tool */
function covDayHtml(ds, list, blist){
  const NS = COVER.all ? ds + "|" : "";
  const rows = list.map(p => {
    const cur = subOf(p.id, ds), when = (tOn(p, ds) ? formatTime(tOn(p, ds)) : "No time") + " · " + (p.duration || 50) + " min";
    if(cur) return `<div class="cov-row done"><div class="cov-mid"><b>${e(studentName(p.studentId))}</b><small>${e(p.course || "—")} · ${e(when)}</small></div>
      <div class="cov-who"><span class="ta-chip ok">${isEx(cur) ? e(exWord(cur)) + " · held by " : "Covered by "}${e(cur.sub)}</span>${cur.link ? '<span class="ta-chip">Own Meet link</span>' : ""}${cur.blockOwn !== false ? '<span class="ta-chip">' + e(String((teacher(cur.teacherId) || {}).name || "Own teacher").split(" ")[0]) + "'s Join closed</span>" : ""}
        ${isEx(cur) ? '<small class="dim">Change it in the attendance</small>' : `<button class="btn-ghost sm" data-ta="covcancel" data-id="${e(cur.id)}">Cancel cover</button>`}</div></div>`;
    const dm = (DAYM[ds] || {})[p.id];                                                                   /* v22: marked already? */
    if(dm && ATT_STOP[dm.mark]) return `<div class="cov-row done"><div class="cov-mid"><b>${e(studentName(p.studentId))}</b><small>${e(p.course || "—")} · ${e(when)}</small></div>
      <div class="cov-who"><span class="ta-chip warn">Marked ${e(dm.status || dm.mark)} in the attendance</span><small class="cov-why">Change the attendance first to arrange a cover.</small></div></div>`;
    const cands = coverCandidates(p, ds), best0 = cands.filter(c => c.fit[0] <= 1);
    if(!((NS + p.id) in COVER.sel) && best0[0]){ COVER.sel[NS + p.id] = best0[0].t.id; COVER.auto[NS + p.id] = true; }     /* v21: the best free teacher, chosen already */
    const pick = COVER.sel[NS + p.id] || "";
    const opts = '<option value="">' + (cands.length ? "Choose who covers…" : "No teacher matches the search") + '</option>' + cands.map(c => `<option value="${e(c.t.id)}" ${pick === c.t.id ? "selected" : ""}>${e(c.t.name)} — ${e(c.fit[1])}${tLangs(c.t).length ? " · " + e(tLangs(c.t).map(l => l.slice(0, 3)).join(" ")) : ""}${c.prof ? "" : " · no profile"}</option>`).join("") +
      (pick && !cands.some(c => c.t.id === pick) && teacher(pick) ? `<option value="${e(pick)}" selected>${e(teacher(pick).name)}</option>` : "");
    const best = cands.filter(c => c.fit[0] === 0).slice(0, 3);
    return `<div class="cov-row"><div class="cov-mid"><b>${e(studentName(p.studentId))}</b><small>${e(p.course || "—")}${p.language ? " · " + e(p.language) : ""} · ${e(when)}</small>
        ${dm && dm.mark === "A" ? '<div class="cov-absent">Marked <b>Student Absent</b> — a cover can still be kept; the cover teacher is recorded as present.</div>' : ""}
        ${best.length ? `<div class="cov-sugg">${best.map(c => `<button type="button" class="${pick === c.t.id ? "on" : ""}" data-ta="covpick" data-id="${e(NS + p.id)}" data-v="${e(c.t.id)}">${e(c.t.name.split(" ")[0])}</button>`).join("")}<span>free then</span></div>` : '<div class="cov-sugg"><span>No one is marked free then — check below.</span></div>'}</div>
      <div class="cov-form"><select class="cov-sub" data-plan="${e(NS + p.id)}">${opts}</select>
        <input class="cov-note" data-plan="${e(NS + p.id)}" placeholder="Note for them (lesson, page…)" value="${e(COVER.note[NS + p.id] || "")}" maxlength="300" />
        <div class="cov-opts"><input class="cov-link" data-plan="${e(NS + p.id)}" placeholder="Extra Meet link for this day (optional)" value="${e(COVER.link[NS + p.id] || "")}" inputmode="url" autocomplete="off" />
          <label class="cov-blk"><input type="checkbox" class="cov-block" data-plan="${e(NS + p.id)}"${COVER.block[NS + p.id] === false ? "" : " checked"} /><span>${e(String((teacher(p.teacherId) || {}).name || "The own teacher").split(" ")[0])} can't join that day <small>(the chat stays)</small></span></label></div>
        <button class="btn-solid sm" data-ta="covsave" data-id="${e(NS + p.id)}" ${COVER.busy === NS + p.id ? "disabled" : ""}>${COVER.busy === NS + p.id ? "Saving…" : "Save cover"}</button>
        <button type="button" class="ta-link cov-newt" data-ta="covnew" data-id="${e(NS + p.id)}">＋ New teacher for this class</button></div></div>`;
  }).join("");
  const brows = blist.map(x => {
    const key = NS + "b:" + x.batchId, when = (x.time ? formatTime(x.time) : "No time") + " · " + (x.minutes || 60) + " min";
    const head = `<b>${e(x.batchId)} <span class="ta-chip" style="margin-left:4px">Batch</span></b><small>${e(x.name || "")} · ${e(when)} · ${+x.total || 0} students</small>`;
    if(x.status === "sub" || x.status === "absent" || x.status === "held") return `<div class="cov-row done"><div class="cov-mid">${head}</div>
      <div class="cov-who"><span class="ta-chip ${x.status === "absent" ? "warn" : "ok"}">${x.status === "sub" ? "Marked Sub · " + e(x.takenByName || "") : x.status === "held" ? "Marked held" : "Marked teacher absent"}</span></div></div>`;
    if(x.plannedSub && x.plannedSub.subId) return `<div class="cov-row done"><div class="cov-mid">${head}</div>
      <div class="cov-who"><span class="ta-chip ok">Covered by ${e(x.plannedSub.name)}</span>
        <button class="btn-ghost sm" data-ta="bcovcancel" data-id="${e(x.plannedSub.id)}">Cancel cover</button></div></div>`;
    const pseudo = { id: key, teacherId: x.teacherId, time: x.time, duration: x.minutes || 60, language: "" };
    const cands = coverCandidates(pseudo, ds), best0 = cands.filter(c => c.fit[0] <= 1);
    if(!(key in COVER.sel) && best0[0]){ COVER.sel[key] = best0[0].t.id; COVER.auto[key] = true; }
    const pick = COVER.sel[key] || "";
    const opts = '<option value="">' + (cands.length ? "Choose who covers…" : "No teacher matches the search") + '</option>' + cands.map(c => `<option value="${e(c.t.id)}" ${pick === c.t.id ? "selected" : ""}>${e(c.t.name)} — ${e(c.fit[1])}${tLangs(c.t).length ? " · " + e(tLangs(c.t).map(l => l.slice(0, 3)).join(" ")) : ""}</option>`).join("") +
      (pick && !cands.some(c => c.t.id === pick) && teacher(pick) ? `<option value="${e(pick)}" selected>${e(teacher(pick).name)}</option>` : "");
    const best = cands.filter(c => c.fit[0] === 0).slice(0, 3);
    return `<div class="cov-row"><div class="cov-mid">${head}
        ${best.length ? `<div class="cov-sugg">${best.map(c => `<button type="button" class="${pick === c.t.id ? "on" : ""}" data-ta="covpick" data-id="${e(key)}" data-v="${e(c.t.id)}">${e(c.t.name.split(" ")[0])}</button>`).join("")}<span>free then</span></div>` : '<div class="cov-sugg"><span>No one is marked free then — check the list.</span></div>'}</div>
      <div class="cov-form"><select class="cov-sub" data-plan="${e(key)}">${opts}</select>
        <input class="cov-note" data-plan="${e(key)}" placeholder="Note for them (lesson, page…)" value="${e(COVER.note[key] || "")}" maxlength="300" />
        <button class="btn-solid sm" data-ta="covsave" data-id="${e(key)}" ${COVER.busy === key ? "disabled" : ""}>${COVER.busy === key ? "Saving…" : "Save cover"}</button></div></div>`;
  }).join("");
  return rows + brows;
}
function paintCover(){
  const box = $("taCoverBody"); if(!box) return;
  if(TA.subsMissing){ box.innerHTML = '<div class="ta-note warn">Covers need <code>clsdemo-cover-backup-v1.sql</code> in Supabase. Run it, then reload.</div>'; return; }
  const teachers = wingTeachers().filter(t => (t.status || "Active") === "Active");
  const ds = COVER.date, list = COVER.tid ? onlyF(classesOn(COVER.tid, ds)) : [], hol = holidayOn(ds);
  const dates = coverDates();
  const blist = COVER.tid ? onlyB(batchesOn(COVER.tid, ds)) : [];
  const dayHtml = !COVER.tid ? "" : COVER.all
    ? covGroups().map(covGroupHtml).join("")                                                                  /* v24 */
    : covDayHtml(ds, list, blist);
  const coming = TA.subs.filter(x => x.status === "planned" && x.date >= today()).slice(0, 30);
  const bcoming = (BCOV.list || []).filter(x => x.date >= today()).slice(0, 30);
  box.innerHTML = `
    <div class="cov-top">
      <div class="field"><label>Teacher on leave</label><select id="covTeacher"><option value="">Choose the teacher…</option>${teachers.map(t => `<option value="${e(t.id)}" ${COVER.tid === t.id ? "selected" : ""}>${e(t.name)}</option>`).join("")}</select></div>
      <div class="field cov-span"><label>From</label><input type="date" id="covDate" value="${e(COVER.all ? (COVER.from || ds) : ds)}" /></div>
      <div class="field cov-span"><label>To <small>(for more days)</small></label><input type="date" id="covTo" value="${e(COVER.all ? COVER.to : "")}" min="${e(COVER.all ? (COVER.from || ds) : ds)}" /></div>
    </div>
    ${COVER.lvNext && !COVER.all ? `<div class="ta-note cvg-lv">${cvIc("cal")}<span><b>${e(((teacher(COVER.tid) || {}).name || "").split(" ")[0])} is on leave ${e(fmtD(COVER.lvNext.from))} → ${e(fmtD(COVER.lvNext.to))}</b> <button type="button" class="btn-outline sm cvg-lvgo" data-ta="covleavego">${cvIc("cal")} Cover the leave days together</button></span></div>` : ""}
    ${COVER.lv && COVER.all ? `<div class="ta-note cvg-lv">${cvIc("cal")}<span><b>${e(((teacher(COVER.tid) || {}).name || "").split(" ")[0])} is on leave ${e(fmtD(COVER.lv.from))} → ${e(fmtD(COVER.lv.to))}</b> Every class of the leave is below once — one teacher covers all its days, or choose day by day.</span></div>` : ""}
    <div class="cov-days">${COVER.from && COVER.to && dates.length > 1 ? `<button class="${COVER.all ? "on" : ""}" data-ta="covday" data-v="all">All ${dates.length} days</button>` : ""}${dates.map(d => `<button class="${!COVER.all && d === ds ? "on" : ""}" data-ta="covday" data-v="${d}">${e(d === today() ? "Today" : fmtD(d))}</button>`).join("")}</div>
    ${COVER.only && COVER.only.length ? `<div class="ta-note">This leave is for ${COVER.only.length} class${COVER.only.length === 1 ? "" : "es"} only — the others go on as usual.</div>` : ""}
    ${COVER.tid && dayHtml ? `<div class="cov-tools">
      <div class="cov-find"><b>Find who covers</b>
        <input type="search" id="covQ" placeholder="Name, ID or language" value="${e(COVER.q)}" autocomplete="off" />
        <div class="ta-lf sm">${["", ...T_LANGS].map(l => `<button type="button" class="${COVER.lang === l ? "on" : ""}" data-ta="covlf" data-v="${l}">${l || "Any language"}</button>`).join("")}</div></div>
      <div class="cov-add"><b>Not on the list?</b><button type="button" class="btn-outline sm" data-ta="covnew" data-id="">＋ New teacher</button>
        <small>Joins Academic Service; the office confirms and sets the pay.</small></div></div>` : ""}
    ${hol && !COVER.all ? `<div class="ta-note warn">${e(fmtD(ds))} is a holiday (${e(hol.name || "holiday")}).</div>` : ""}
    ${!COVER.tid ? '<div class="ta-empty">Choose the teacher who is away.</div>'
      : dayHtml ? `<div class="cov-list">${dayHtml}</div>${saveAllBtn(list, blist, ds)}` : `<div class="ta-empty">${e((teacher(COVER.tid) || {}).name || "This teacher")} has no class here on ${COVER.all ? "these days" : e(fmtD(ds))}.</div>`}
    <h4 class="ta-h4">Coming covers</h4>
    ${coming.length || bcoming.length ? `<div class="cov-coming cv-cards">${coming.map(x => cvCard({ date: x.date, time: x.time, who: x.student, what: x.course, t: x.teacher, sub: x.sub, kind: x.kind,
        end: isEx(x) ? "" : `<button class="ta-link" data-ta="covcancel" data-id="${e(x.id)}">cancel</button>` })).join("")}${bcoming.map(x => cvCard({ date: x.date, time: x.time, who: x.batchId, what: x.name, batch: true,
        t: x.teacher || x.teacherId, sub: x.sub, end: `<button class="ta-link" data-ta="bcovcancel" data-id="${e(x.id)}">cancel</button>` })).join("")}</div>`
      : '<div class="ta-empty">No covers planned.</div>'}
    <p class="ta-foot">Both teachers get a notice. The covering teacher sees the class on their teacher page that day — Join, the material and the student's chat — and ticks <b>✓ Class done</b> after it; the attendance gets <b>Sub</b>. You can mark Sub yourself too.</p>`;
}
async function bcoverSave(bid, day, kk){
  day = day || COVER.date;
  const key = kk || "b:" + bid, subId = COVER.sel[key]; if(!subId){ toast("Choose who covers", true); return; }
  COVER.busy = key; paintCover();
  let out = null; try{ out = await mqAdminFn("batt_a", { action: "cover_save", batchId: bid, date: day, subId: subId, note: COVER.note[key] || "" }); }catch(x){ out = null; }
  COVER.busy = "";
  if(out && out.result === "success"){
    delete COVER.sel[key]; delete COVER.note[key];
    await Promise.all([loadBatchDay(day, true), loadBatchCovers()]); paintCover(); bcovRefresh();
    const t = teacher(subId) || {}, x = (BCOV.day[day] || []).find(y => y.batchId === bid) || {};
    const wa = digits(t.whatsapp) ? (digits(t.whatsappCC) || "91") + digits(t.whatsapp).slice(-10) : (digits(t.phone).length >= 10 ? "91" + digits(t.phone).slice(-10) : "");
    const msg = "Assalamu alaikum " + (t.name || "").split(" ")[0] + ",\nplease cover the batch class " + bid + " on " + fmtD(day) + (x.time ? " at " + formatTime(x.time) + " (IST)" : "") +
      (x.name ? " — " + x.name : "") + ".\nIt is in your teacher page under Today. Join works on that day, and you mark the students there.\n\n— ManzilulQuran office";
    const prof = !!(TA.profiles[subId] && TA.profiles[subId].active);
    if(!COVER.bulk) snack("Cover saved: " + (t.name || subId) + (prof ? " sees it on the teacher page." : " has no teacher profile — send it on WhatsApp."),
      wa ? [["WhatsApp " + (t.name || "").split(" ")[0], () => window.open("https://wa.me/" + wa + "?text=" + encodeURIComponent(msg), "_blank", "noopener")]] : []);
  } else { paintCover(); toast((out && out.error) || "Could not save the cover", true); }
}
async function bcoverCancel(id){
  if(!confirm("Cancel this batch cover?")) return;
  let out = null; try{ out = await mqAdminFn("batt_a", { action: "cover_cancel", id: Number(id) }); }catch(x){ out = null; }
  if(out && out.result === "success"){
    await Promise.all([COVER.date ? loadBatchDay(COVER.date, true) : null, loadBatchCovers()]);
    if($("taCoverModal") && $("taCoverModal").classList.contains("show")) paintCover();
    bcovRefresh(); toast("Cover cancelled"); covListRefresh();
  } else toast((out && out.error) || "Could not cancel", true);
}
/* an open teacher profile shows the change at once */
function bcovRefresh(){
  if(!TA.open || !$("taModal") || !$("taModal").classList.contains("show")) return;
  if(TA.tab === "covers") paintSheet();
  if(TA.tab === "batches"){ TA.btFor = ""; loadBatt(TA.open, TA.month).then(() => paintSheet()); }
}
/* ---------------- v21: COVER CLASSES — the list of every cover arranged ---------------- */
var COVL = { tab: "coming", open: "", back: false, asked: false };
function covCount(){
  if(!COVL) return 0;
  const t = today();
  if(!TA.subsLoaded && !TA.subsMissing && !COVL.asked){ COVL.asked = true; setTimeout(() => Promise.all([loadSubs(), loadBatchCovers()]).then(covBarRefresh).catch(() => null), 0); }
  return (TA.subs || []).filter(x => x.status === "planned" && x.date >= t).length + (BCOV.list || []).filter(x => x.date >= t).length;
}
function covItems(){
  const a = (TA.subs || []).filter(x => x.status === "planned").map(x => ({ k: "c", kind: x.kind || "cover", id: String(x.id), date: x.date, time: x.time || "", who: x.student || "", what: x.course || "",
    t: x.teacher || x.teacherId || "", tid: x.teacherId, sub: x.sub || x.subId || "", subId: x.subId, note: x.note || "", marked: x.marked || null, link: x.link || "", blockOwn: x.blockOwn !== false }));
  const b = (BCOV.list || []).map(x => ({ k: "b", id: String(x.id), date: x.date, time: x.time || "", who: x.batchId, what: x.name || "", t: x.teacher || x.teacherId || "", tid: x.teacherId,
    sub: x.sub || x.subId || "", subId: x.subId, note: x.note || "", marked: null }));
  return a.concat(b).sort((x, y) => x.date < y.date ? -1 : x.date > y.date ? 1 : (toMin(x.time) || 0) - (toMin(y.time) || 0));
}
function covState(x){
  const t = today();
  if(x.marked && x.marked.status === "Substitute" && x.marked.takenBy === x.subId) return ["ok", "✓ Done"];
  if(x.marked && x.marked.mark === "A" && x.marked.coverBy) return ["ok", x.marked.coverCount ? "✓ Came · counted as Sub" : "✓ Came · student absent"];   /* v22 */
  if(x.marked && x.marked.mark === "A") return ["warn", "Student absent"];
  if(x.marked && x.marked.status) return ["warn", "Marked " + x.marked.status];
  if(x.date < t) return x.k === "b" ? ["", "Past"] : ["warn", "Not marked"];
  if(x.date === t) return ["live", "Today"];
  return ["", "Planned"];
}
function ensureCovList(){
  if($("taCovList")) return;
  const d = document.createElement("div");
  d.className = "modal-backdrop"; d.id = "taCovList";
  d.innerHTML = `<div class="modal ta-cover cvx"><div class="modal-head cvx-head"><div><h3>Cover <span class="accent">classes</span></h3>
      <p>Classes another teacher takes for a day. Tap one to change or cancel it.</p></div>
      <button type="button" class="btn-solid cvx-add" data-ta="covadd" aria-label="Cover a class"><span aria-hidden="true">＋</span> Cover a class</button></div>
    <div class="modal-body" id="taCovListBody"></div>
    <div class="modal-foot"><button class="btn-ghost" data-ta="covlclose">Close</button></div></div>`;
  document.body.appendChild(d);
  d.addEventListener("click", ev => { if(ev.target === d || ev.target.closest('[data-ta="covlclose"]')) closeModal("taCovList"); });
}
async function openCovList(){
  ensureCovList(); COVL.back = false;
  if(!TA.subsLoaded) $("taCovListBody").innerHTML = '<div class="loading"><div class="loading-spin"></div></div>';
  else paintCovList();
  openModal("taCovList");
  await Promise.all([loadSubs(), loadBatchCovers()]);
  paintCovList(); covBarRefresh();
}
function covBack(){ if(COVL.back){ COVL.back = false; openCovList(); } }
function covListRefresh(){ const m = $("taCovList"); if(m && m.classList.contains("show")) paintCovList(); covBarRefresh(); }
function covBarRefresh(){ const b = document.querySelector(".cvx-bar"); if(!b) return; const n = covCount(); b.innerHTML = "Cover classes" + (n ? `<i class="cvx-n">${n}</i>` : ""); }
function paintCovList(){
  const box = $("taCovListBody"); if(!box) return;
  if(TA.subsMissing){ box.innerHTML = '<div class="ta-note warn">Covers need <code>clsdemo-cover-backup-v1.sql</code> in Supabase.</div>'; return; }
  const t = today(), all = covItems(), coming = all.filter(x => x.date >= t), past = all.filter(x => x.date < t).reverse();
  const list = COVL.tab === "past" ? past : coming;
  let h = `<div class="cvx-seg" role="tablist"><button role="tab" class="${COVL.tab !== "past" ? "on" : ""}" data-ta="covltab" data-v="coming">Today & coming <b>${coming.length}</b></button>
    <button role="tab" class="${COVL.tab === "past" ? "on" : ""}" data-ta="covltab" data-v="past">Last 30 days <b>${past.length}</b></button></div>`;
  if(!list.length){
    h += `<div class="ta-empty cvx-empty">${COVL.tab === "past" ? "No covers in the last 30 days." : "No cover classes coming."}<br><button type="button" class="btn-outline sm" data-ta="covadd">＋ Cover a class</button></div>`;
    box.innerHTML = h; return;
  }
  let day = "";
  list.forEach(x => {
    if(x.date !== day){ day = x.date; const nd = list.filter(y => y.date === day).length;
      h += `<h4 class="cvx-d cv-dh">${cvIc("cal")}<span>${e(x.date === t ? "Today · " + fmtD(x.date) : fmtD(x.date))}</span><i>${nd}</i></h4>`; }
    const key = x.k + x.id, st = covState(x), open = COVL.open === key, tsub = teacher(x.subId) || {};
    const wa = digits(tsub.whatsapp) ? (digits(tsub.whatsappCC) || "91") + digits(tsub.whatsapp).slice(-10) : (digits(tsub.phone).length >= 10 ? "91" + digits(tsub.phone).slice(-10) : "");
    const msg = "Assalamu alaikum " + String(x.sub || "").split(" ")[0] + ",\nplease cover " + (x.k === "b" ? "the batch class " + x.who : "a class — " + String(x.who).split(" ")[0] + (x.what ? " · " + x.what : "")) +
      " on " + fmtD(x.date) + (x.time ? " at " + formatTime(x.time) + " (IST)" : "") + ".\nIt is in your teacher page under Today. Join works on that day.\n\n— ManzilulQuran office";
    h += `<div class="cvx-r cv-vr${open ? " open" : ""} s-${st[0] || "plain"}">
      <button type="button" class="cvx-h" data-ta="covrow" data-id="${e(key)}" aria-expanded="${open}">
        <span class="cvx-t cv-tile">${cvIc(x.k === "b" ? "group" : "clock")}<b>${x.time ? e(formatTime(x.time)) : "—"}</b></span>
        <span class="cvx-m"><b>${e(x.who)}${x.k === "b" ? ' <span class="ta-chip">Batch</span>' : ""}${exBadge(x)}</b>${x.what ? `<small>${e(x.what)}</small>` : ""}${cvSwap(x.t, x.sub)}</span>
        <span class="ta-chip cvx-s cv-st ${st[0]}">${cvIc(st[0] === "ok" ? "check" : st[0] === "warn" ? "warn" : st[0] === "live" ? "live" : "clock")}<span>${e(st[1])}</span></span></button>
      ${open ? `<div class="cvx-x">
        ${x.note ? `<p class="cvx-note">“${e(x.note)}”</p>` : ""}
        <div class="cvx-acts">
          ${isEx(x) ? `<p class="cvx-note cvx-exnote">${e(exWord(x))} — change or take it away in the attendance (that day's Note).</p>` : ""}
          ${x.date >= t && !isEx(x) ? `<button type="button" class="btn-outline sm" data-ta="covchange" data-tid="${e(x.tid)}" data-v="${e(x.date)}">Change teacher</button>` : ""}
          ${x.date >= t && wa ? `<a class="btn-outline sm" href="https://wa.me/${wa}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp ${e(String(x.sub).split(" ")[0])}</a>` : ""}
          ${x.date >= t && !isEx(x) ? `<button type="button" class="btn-ghost sm cvx-cancel" data-ta="${x.k === "b" ? "bcovcancel" : "covcancel"}" data-id="${e(x.id)}">Cancel cover</button>` : ""}
          ${x.k === "c" && x.date >= t ? optsHtml(x) : ""}
          ${x.k === "c" && x.marked && x.marked.mark === "A" ? countBtn(x) : ""}
          ${x.date < t && !(x.k === "c" && x.marked && x.marked.mark === "A") ? `<span class="dim">${st[0] === "ok" ? "The class was taken and marked." : x.k === "b" ? "Marked in the batch attendance." : "Mark it Sub in the attendance, or ask " + e(String(x.sub).split(" ")[0]) + " to tick Class done."}</span>` : ""}
        </div></div>` : ""}
    </div>`;
  });
  box.innerHTML = h;
}
/* v21: the cover tool's "Save all" — every class with a teacher chosen, in one go */
function allKeys(){
  if(!COVER.all) return null;
  return Object.keys(COVER.sel).filter(k => k.indexOf("|") > 0 && COVER.sel[k]).filter(k => {
    const d = k.slice(0, k.indexOf("|")), id = k.slice(k.indexOf("|") + 1);
    if(id.indexOf("b:") === 0){ const x = (BCOV.day[d] || []).find(y => y.batchId === id.slice(2)); return x && !(x.plannedSub && x.plannedSub.subId) && ["sub", "absent", "held"].indexOf(x.status) < 0; }
    const dm = (DAYM[d] || {})[id];
    return !subOf(id, d) && !(dm && ATT_STOP[dm.mark]) && (!COVER.only || COVER.only.indexOf(id) >= 0);
  });
}
function saveAllBtn(list, blist, ds){
  if(COVER.all){                                                                                              /* v24 */
    const sv = allSaves(), nc = new Set(sv.map(x => x.g)).size;
    return sv.length > 1 ? `<div class="cvx-all"><button type="button" class="btn-solid cvg-all" data-ta="covsaveall"${COVER.busy || COVER.gbusy ? " disabled" : ""}>${COVER.gbusy === "all" ? '<i class="cvg-spin"></i> Saving…' : `${cvIc("check")} Save all covers · ${nc} class${nc === 1 ? "" : "es"} · ${sv.length} day${sv.length === 1 ? "" : "s"}`}</button>
      <small>Every class with a teacher chosen, on every day of the leave; both teachers get a notice.</small></div>` : "";
  }
  const ak = allKeys();
  if(ak) return ak.length > 1 ? `<div class="cvx-all"><button type="button" class="btn-solid" data-ta="covsaveall"${COVER.busy ? " disabled" : ""}>${COVER.busy === "all" ? "Saving…" : `Save all ${ak.length} covers`}</button>
    <small>Every day of the leave, each with the teacher chosen above; both teachers get a notice.</small></div>` : "";
  const keys = list.filter(p => !subOf(p.id, ds) && COVER.sel[p.id]).map(p => p.id)
    .concat(blist.filter(x => !(x.plannedSub && x.plannedSub.subId) && ["sub", "absent", "held"].indexOf(x.status) < 0 && COVER.sel["b:" + x.batchId]).map(x => "b:" + x.batchId));
  return keys.length > 1 ? `<div class="cvx-all"><button type="button" class="btn-solid" data-ta="covsaveall"${COVER.busy ? " disabled" : ""}>${COVER.busy === "all" ? "Saving…" : `Save all ${keys.length} covers`}</button>
    <small>Each teacher chosen above gets the class; both teachers get a notice.</small></div>` : "";
}
async function coverSaveAll(){
  if(COVER.all) return groupSave(null);                                                                      /* v24 */
  const ds = COVER.date, list = COVER.tid ? onlyF(classesOn(COVER.tid, ds)) : [], blist = COVER.tid ? onlyB(batchesOn(COVER.tid, ds)) : [];
  const keys = allKeys() || list.filter(p => !subOf(p.id, ds) && COVER.sel[p.id]).map(p => p.id)
    .concat(blist.filter(x => !(x.plannedSub && x.plannedSub.subId) && ["sub", "absent", "held"].indexOf(x.status) < 0 && COVER.sel["b:" + x.batchId]).map(x => "b:" + x.batchId));
  if(!keys.length) return;
  COVER.bulk = true; let n = 0;
  try{ for(const k of keys){ await coverSave(k); if(!(k in COVER.sel)) n++; } }
  finally{ COVER.bulk = false; }
  toast(n === keys.length ? `${n} covers saved — the teachers see them on their teacher page` : `${n} of ${keys.length} covers saved`, n !== keys.length);
  covListRefresh();
}
(function(){
  if($("ta22Css")) return;
  const st = document.createElement("style"); st.id = "ta22Css";
  st.textContent = `.cov-opts{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:2px 0}.cov-opts .cov-link,.cov-opts .cvo-link{flex:1 1 220px;min-width:0}
.cov-blk{display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--cream-dim);cursor:pointer}.cov-blk input{width:18px;height:18px;accent-color:#c9a961;flex:none}
.cov-blk small{color:var(--cream-faint)}.cov-opts-l{margin-top:8px;padding-top:8px;border-top:1px dashed rgba(250,246,238,.12)}
`;
  st.textContent += `.cov-absent{margin-top:6px;padding:6px 9px;border-radius:9px;font-size:12px;line-height:1.35;color:#f6cf9a;background:rgba(246,207,154,.08);border:1px dashed rgba(246,207,154,.35)}
.cov-why{display:block;margin-top:4px;font-size:11.5px;color:var(--cream-faint)}
.cov-count{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin-top:6px}.cov-count .btn-outline.on{border-color:#2dd4a4;color:#2dd4a4}
.ta-past{display:block;margin-top:3px;font-size:11.5px;font-weight:700;color:#f6cf9a}.ta-gone{opacity:.86}.ta-sum tr.gone td{color:var(--cream-dim)}`;
  document.head.appendChild(st);
})();
(function(){
  if($("cvxCss")) return;
  const st = document.createElement("style"); st.id = "cvxCss";
  st.textContent = `
.cvx-bar .cvx-n{display:inline-grid;place-items:center;min-width:20px;height:20px;margin-left:7px;padding:0 6px;border-radius:999px;font-style:normal;font-size:11px;font-weight:800;color:#1a1206;background:linear-gradient(135deg,#e4c987,#c9a961)}
.cvx-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.cvx-add{flex:none;white-space:nowrap}
.cvx-seg{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;border-radius:14px;background:rgba(0,0,0,.22);margin-bottom:12px}
.cvx-seg button{height:38px;border:0;border-radius:10px;background:none;color:var(--cream-dim);font:inherit;font-size:13px;font-weight:700;cursor:pointer}
.cvx-seg button b{margin-left:4px;color:var(--gold-light,#e4c987)}
.cvx-seg button.on{background:rgba(228,201,135,.16);color:var(--cream);box-shadow:inset 0 0 0 1px rgba(228,201,135,.35)}
.cvx-d{margin:14px 2px 6px;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--gold-light,#e4c987)}
.cvx-r{border-radius:14px;margin-bottom:6px;background:rgba(255,255,255,.035);border:1px solid rgba(250,246,238,.1);overflow:hidden;transition:border-color .2s,background .2s}
.cvx-r.open{border-color:rgba(228,201,135,.4);background:rgba(228,201,135,.06)}
.cvx-r.s-ok{border-left:3px solid #2dd4a4}.cvx-r.s-warn{border-left:3px solid #f6cf9a}.cvx-r.s-live{border-left:3px solid #e4c987}
.cvx-h{display:flex;align-items:center;gap:12px;width:100%;padding:11px 12px;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
.cvx-t{flex:none;width:64px;font-size:12.5px;font-weight:800;color:var(--cream-dim)}
.cvx-m{flex:1;min-width:0}.cvx-m b{display:block;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cvx-m small{display:block;font-size:12px;color:var(--cream-faint);margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cvx-m small b{display:inline;font-size:12px;color:var(--cream)}
.cvx-m small.cvx-w{white-space:normal;color:var(--cream-dim)}.cvx-w i{font-style:normal;color:var(--gold-light,#e4c987)}
.cvx-acts .btn-outline.sm,.cvx-acts .btn-ghost.sm{min-height:36px}
.cvx-s{flex:none}.cvx-s.live{color:#1a1206;background:#e4c987;border-color:transparent}
.cvx-x{padding:0 12px 12px 88px}
.cvx-note{margin:0 0 8px;font-size:13px;color:var(--cream-dim);font-style:italic}
.cvx-acts{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.cvx-acts a{text-decoration:none}
.cvx-cancel{color:#ffaaa5}
.cvx-empty{text-align:center;line-height:1.9}
.cvx-all{position:sticky;bottom:-1px;display:flex;flex-direction:column;align-items:stretch;gap:4px;margin:10px -2px 4px;padding:10px 2px 6px;background:linear-gradient(180deg,rgba(8,41,31,0),#08291f 30%)}
.cvx-all small{text-align:center;font-size:11.5px;color:var(--cream-faint)}
@media (max-width:560px){ .cvx-head{flex-direction:column} .cvx-add{align-self:stretch} .cvx-x{padding-left:12px} .cvx-t{width:54px} }`;
  document.head.appendChild(st);
})();
/* ---------------- v24: A LEAVE OF SEVERAL DAYS — each class once, for all its days ---------------- */
/* the teacher's leave on (or soon after) the chosen day: From/To become its days */
function leaveSpan(){
  const d0 = COVER.date || today(); COVER.lvNext = null;
  const all = (TA.leaves || []).map(l => { const x = Object.assign({}, l, l.leave || {}); x.to = x.to || x.from; return x; })
    .filter(l => l.teacherId === COVER.tid && l.from && ["declined", "cancelled"].indexOf(l.status || "pending") < 0 && l.to >= d0)
    .sort((a, b) => a.from < b.from ? -1 : 1);
  const lv = all.find(l => l.from <= d0);
  if(!lv){ const nx = all.find(l => l.from <= addDaysISO(d0, 7)); if(nx) COVER.lvNext = nx; return false; }    /* soon: a button, not a jump */
  return useLeave(lv);
}
function useLeave(lv){
  const from = lv.from > today() ? lv.from : today();
  COVER.lvNext = null;
  if(lv.to <= from){ COVER.date = from; return false; }
  COVER.lv = { from: lv.from, to: lv.to }; COVER.from = from; COVER.to = lv.to; COVER.date = from;
  if(lv.mode === "some" && Array.isArray(lv.plans) && lv.plans.length) COVER.only = lv.plans.slice();
  return true;
}
async function covSpan(a, b){
  COVER.from = a; COVER.to = b; COVER.date = a; COVER.all = true; COVER.sel = {}; COVER.auto = {}; COVER.sep = {};
  paintCover(); await loadAllDays(); if(COVER.all) paintCover();
}
const CVI = {
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  warn: '<path d="M12 8.5v4.5M12 16.4v.2"/><path d="M10.3 4.2L2.9 17.3A2 2 0 0 0 4.6 20.3h14.8a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 9.6h17M8 3v4M16 3v4"/>',
  group: '<circle cx="9" cy="9" r="3"/><circle cx="16.5" cy="10" r="2.4"/><path d="M3.6 19c.6-3 2.9-4.6 5.4-4.6s4.8 1.6 5.4 4.6M14.6 15.1c2.6-.4 4.9.9 5.6 3.4"/>',
  live: '<circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="7.5"/>', arrow: '<path d="M5 12h14M13.5 6.5L19 12l-5.5 5.5"/>',
  split: '<path d="M4 6h6l4 6-4 6H4M14 12h6"/>', join: '<path d="M4 7h7v10H4M13 12h7M17 9l3 3-3 3"/>', user: '<circle cx="12" cy="8.5" r="3.6"/><path d="M5 20c.8-3.8 3.6-5.6 7-5.6s6.2 1.8 7 5.6"/>'
};
/* v25: exams and class tests held by another teacher */
function isEx(x){ return !!x && (x.kind === "exam" || x.kind === "test"); }
function exWord(x){ return x && x.kind === "exam" ? "Exam" : "Class test"; }
function exBadge(x){ return isEx(x) ? ` <span class="ta-chip cv-ex">${cvIc("cal")}${e(exWord(x))}</span>` : ""; }
function cvIc(n){ return `<svg class="cv-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CVI[n] || CVI.check}</svg>`; }
function cvAv(name, cls){
  const n = String(name || "?").trim(), p = n.split(/\s+/), ini = ((p[0] || "?")[0] + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
  let h = 0; for(let i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) % 360;
  return `<i class="cv-av ${cls || ""}" style="--h:${h}" aria-hidden="true">${e(ini)}</i>`;
}
/* the own teacher → the cover teacher, as two faces */
function cvSwap(t, sub){
  return `<span class="cv-sw" title="${e((t || "—") + " → " + (sub || "—"))}">${cvAv(t, "from")}<span class="cv-swn">${e(String(t || "—").split(" ")[0])}</span><span class="cv-arr">${cvIc("arrow")}</span><span class="cv-tog">${cvAv(sub, "to")}<b class="cv-swn">${e(sub || "—")}</b></span></span>`;
}
/* a planned cover, as a card */
function cvCard(o){
  const dt = new Date((o.date || today()) + "T00:00:00");
  const dd = isNaN(dt) ? "" : dt.getDate(), wd = isNaN(dt) ? "" : dt.toLocaleDateString("en-IN", { weekday: "short" }), mo = isNaN(dt) ? "" : dt.toLocaleDateString("en-IN", { month: "short" });
  return `<div class="cov-c cv-card${o.date === today() ? " is-today" : ""}${o.past ? " is-past" : ""}">
    <span class="cv-date"><small>${e(wd)}</small><b>${e(String(dd))}</b><small>${e(mo)}</small></span>
    <span class="cv-body"><b>${o.batch ? cvIc("group") : ""}${e(o.who || "—")}${o.batch ? ' <span class="ta-chip">Batch</span>' : ""}${exBadge(o)}</b>
      <small>${o.time ? `<span class="cv-tm">${cvIc("clock")}${e(formatTime(o.time))}</span>` : ""}${o.what ? `<span>${e(o.what)}</span>` : ""}</small>${cvSwap(o.t, o.sub)}</span>
    <span class="cv-end">${o.end || ""}</span></div>`;
}
/* the classes of the chosen days, each once with its days */
function covGroups(){
  const G = new Map(), out = [];
  coverDates().forEach(d => {
    onlyF(classesOn(COVER.tid, d)).forEach(p => {
      let g = G.get(p.id); if(!g){ g = { id: p.id, k: "c", p: p, days: [] }; G.set(p.id, g); out.push(g); }
      const cur = subOf(p.id, d), dm = (DAYM[d] || {})[p.id];
      g.days.push({ d: d, st: cur ? "cov" : dm && ATT_STOP[dm.mark] ? "mark" : "pend", sub: cur ? cur.sub : "", why: dm && dm.status ? dm.status : "", time: tOn(p, d) });
    });
    onlyB(batchesOn(COVER.tid, d)).forEach(x => {
      const id = "b:" + x.batchId; let g = G.get(id);
      if(!g){ g = { id: id, k: "b", x: x, p: { id: id, teacherId: x.teacherId, time: x.time, duration: x.minutes || 60, language: "" }, days: [] }; G.set(id, g); out.push(g); }
      const cov = x.plannedSub && x.plannedSub.subId, done = ["sub", "absent", "held"].indexOf(x.status) >= 0;
      g.days.push({ d: d, st: cov ? "cov" : done ? "mark" : "pend", sub: cov ? x.plannedSub.name : "", why: done ? x.status : "", time: x.time, x: x });
    });
  });
  out.forEach(g => { g.pend = g.days.filter(y => y.st === "pend").map(y => y.d); g.t0 = toMin(g.days[0] && g.days[0].time) || 0; });
  return out.sort((a, b) => a.t0 - b.t0 || String(a.id).localeCompare(String(b.id)));
}
function fitOn(g, tid, d){
  const y = g.days.find(z => z.d === d) || {}, a = toMin(y.time), b = a === null ? null : a + (+g.p.duration || 50);
  return coverFit(tid, d, a, b);
}
function groupCands(g){
  const days = g.pend.length ? g.pend : g.days.map(y => y.d);
  return wingTeachers().filter(t => t.id !== g.p.teacherId && (t.status || "Active") === "Active" && tMatch(t, COVER.q || "", COVER.lang || ""))
    .map(t => {
      let worst = 0, ok = 0, why = "", busy = [];
      days.forEach(d => { const f = fitOn(g, t.id, d); if(f[0] <= 1) ok++; if(f[0] >= 3) busy.push(d); if(f[0] > worst){ worst = f[0]; why = f[1]; } });
      return { t: t, worst: worst, ok: ok, n: days.length, why: why, busy: busy, prof: !!(TA.profiles[t.id] && TA.profiles[t.id].active), lang: !g.p.language || tLangs(t).indexOf(g.p.language) >= 0 };
    })
    .sort((x, y) => x.worst - y.worst || y.ok - x.ok || (y.lang - x.lang) || (y.prof - x.prof) || String(x.t.name).localeCompare(String(y.t.name)));
}
function candTxt(c){ return c.ok === c.n ? (c.n > 1 ? "free all " + c.n + " days" : "free") + (c.worst === 1 ? " (free time not set)" : "") : "free " + c.ok + " of " + c.n + " days"; }
function dayChip(y){
  const dt = new Date(y.d + "T00:00:00"), wd = dt.toLocaleDateString("en-IN", { weekday: "short" }), dd = dt.getDate();
  const tip = y.st === "cov" ? "Covered by " + y.sub : y.st === "mark" ? "Marked " + (y.why || "") : "To cover";
  return `<span class="cvg-d st-${y.st}" title="${e(fmtD(y.d) + " · " + tip)}"><small>${e(wd)}</small><b>${e(String(dd))}</b><i aria-hidden="true">${y.st === "cov" ? cvIc("check") : y.st === "mark" ? "!" : ""}</i>${y.st === "cov" ? `<em>${e(String(y.sub || "").split(" ")[0])}</em>` : ""}</span>`;
}
function covGroupHtml(g){
  const own = String((teacher(g.p.teacherId) || {}).name || "The own teacher").split(" ")[0];
  const name = g.k === "b" ? `${e(g.x.batchId)} <span class="ta-chip">Batch</span>` : e(studentName(g.p.studentId));
  const t1 = g.days[0] && g.days[0].time, other = g.days.some(y => y.time !== t1);
  const sub = g.k === "b" ? `${e(g.x.name || "")} · ${+g.x.total || 0} students` : `${e(g.p.course || "—")}${g.p.language ? " · " + e(g.p.language) : ""}`;
  const when = (t1 ? formatTime(t1) : "No time") + (other ? " (some days other times)" : "") + " · " + (g.p.duration || 50) + " min";
  const head = `<div class="cvg-h"><span class="cvg-ic">${cvIc(g.k === "b" ? "group" : "user")}</span><span class="cvg-tx"><b>${name}</b><small>${sub}</small><small class="cvg-w">${cvIc("clock")}${e(when)}</small></span>
    <span class="cvg-n${g.pend.length ? "" : " ok"}">${g.pend.length ? `<b>${g.pend.length}</b> to cover` : cvIc("check") + " All covered"}</span></div>
    <div class="cvg-days">${g.days.map(dayChip).join("")}</div>`;
  if(!g.pend.length) return `<div class="cov-row cvg done">${head}</div>`;
  if(COVER.sep[g.id]){
    const rows = g.days.map(y => `<div class="cvg-dl">${cvIc("cal")}${e(fmtD(y.d))}</div>` + (g.k === "b" ? covDayHtml(y.d, [], [y.x]) : covDayHtml(y.d, [g.p], []))).join("");
    return `<div class="cov-row cvg sep">${head}<div class="cvg-bar"><span>${cvIc("split")} Day by day — choose a teacher for each day</span><button type="button" class="ta-link" data-ta="covtog" data-id="${e(g.id)}">${cvIc("join")} All days together</button></div><div class="cvg-sepl">${rows}</div></div>`;
  }
  const key = "G|" + g.id, cands = groupCands(g);
  if(!(key in COVER.sel)){ const b0 = cands.find(c => c.worst <= 1); if(b0){ COVER.sel[key] = b0.t.id; COVER.auto[key] = true; } }
  const pick = COVER.sel[key] || "", pc = cands.find(c => c.t.id === pick);
  const opts = '<option value="">' + (cands.length ? "Choose who covers…" : "No teacher matches the search") + '</option>' +
    cands.map(c => `<option value="${e(c.t.id)}" ${pick === c.t.id ? "selected" : ""}>${e(c.t.name)} — ${e(candTxt(c))}${c.ok < c.n && c.why ? " · " + e(c.why) : ""}${c.prof ? "" : " · no profile"}</option>`).join("") +
    (pick && !pc && teacher(pick) ? `<option value="${e(pick)}" selected>${e(teacher(pick).name)}</option>` : "");
  const best = cands.filter(c => c.ok === c.n).slice(0, 3);
  const willSave = pick ? g.pend.filter(d => fitOn(g, pick, d)[0] < 3) : [];
  const skip = pick ? g.pend.filter(d => fitOn(g, pick, d)[0] >= 3) : [];
  const busyNow = COVER.gbusy === "all" || COVER.gbusy === g.id;
  return `<div class="cov-row cvg${pick ? " picked" : ""}">${head}
    <div class="cov-form cvg-form">
      ${best.length ? `<div class="cov-sugg cvg-sugg"><small>Free all ${g.pend.length} day${g.pend.length === 1 ? "" : "s"}:</small>${best.map(c => `<button type="button" class="${pick === c.t.id ? "on" : ""}" data-ta="covpick" data-id="${e(key)}" data-v="${e(c.t.id)}">${cvAv(c.t.name)}${e(c.t.name.split(" ")[0])}</button>`).join("")}</div>`
        : `<div class="cvg-none">${cvIc("warn")} Nobody is free on all ${g.pend.length} days — choose who is free on most, or go day by day.</div>`}
      <select class="cov-sub" data-plan="${e(key)}">${opts}</select>
      ${skip.length ? `<div class="cvg-skip">${cvIc("warn")}<span>${e((teacher(pick) || {}).name || "They")} is busy on ${e(skip.map(fmtD).join(", "))} — those day${skip.length === 1 ? " stays" : "s stay"} to choose day by day.</span></div>` : ""}
      <input class="cov-note" data-plan="${e(key)}" placeholder="Note for them (lesson, page…) — for every day" value="${e(COVER.note[key] || "")}" maxlength="300" />
      ${g.k === "c" ? `<div class="cov-opts"><input class="cov-link" data-plan="${e(key)}" placeholder="Extra Meet link for these days (optional)" value="${e(COVER.link[key] || "")}" inputmode="url" autocomplete="off" />
        <label class="cov-blk"><input type="checkbox" class="cov-block" data-plan="${e(key)}"${COVER.block[key] === false ? "" : " checked"} /><span>${e(own)} can't join those days <small>(the chat stays)</small></span></label></div>` : ""}
      <div class="cvg-acts"><button class="btn-solid sm cvg-go" data-ta="covgsave" data-id="${e(g.id)}" ${!pick || !willSave.length || busyNow || COVER.busy ? "disabled" : ""}>${busyNow ? '<i class="cvg-spin"></i> Saving…' : `${cvIc("check")} Save for ${willSave.length || g.pend.length} day${(willSave.length || g.pend.length) === 1 ? "" : "s"}`}</button>
        ${g.pend.length > 1 || g.days.length > 1 ? `<button type="button" class="ta-link cvg-split" data-ta="covsep" data-id="${e(g.id)}">${cvIc("split")} Day by day</button>` : ""}
        <button type="button" class="ta-link cov-newt" data-ta="covnew" data-id="${e(key)}">＋ New teacher</button></div>
    </div></div>`;
}
/* every day to save: { k: "day|id", gk: "G|id" (from the class's one teacher), g: id } */
function allSaves(only){
  if(!COVER.all) return [];
  const out = [];
  covGroups().forEach(g => {
    if(only && g.id !== only) return;
    if(COVER.sep[g.id]){ g.pend.forEach(d => { const k = d + "|" + g.id; if(COVER.sel[k]) out.push({ k: k, g: g.id }); }); return; }
    const gk = "G|" + g.id, pick = COVER.sel[gk]; if(!pick) return;
    g.pend.forEach(d => { if(fitOn(g, pick, d)[0] < 3) out.push({ k: d + "|" + g.id, gk: gk, g: g.id }); });
  });
  return out;
}
/* "Day by day": each day starts with the class's one teacher (where free), its note and link */
function sepOn(id){
  const g = covGroups().find(x => x.id === id), gk = "G|" + id, pick = COVER.sel[gk];
  if(g) g.pend.forEach(d => { const k = d + "|" + id;
    if(pick && !(k in COVER.sel) && fitOn(g, pick, d)[0] < 3){ COVER.sel[k] = pick; }
    if(COVER.note[gk] && !COVER.note[k]) COVER.note[k] = COVER.note[gk];
    if(COVER.link[gk] && !COVER.link[k]) COVER.link[k] = COVER.link[gk];
    if(gk in COVER.block && !(k in COVER.block)) COVER.block[k] = COVER.block[gk]; });
  COVER.sep[id] = true;
}
async function groupSave(only){
  if(COVER.gbusy) return;
  const sv = allSaves(only); if(!sv.length){ toast("Choose who covers", true); return; }
  const bad = sv.find(x => x.gk && String(COVER.link[x.gk] || "").trim() && !/^https:\/\/\S+$/i.test(String(COVER.link[x.gk]).trim()));
  if(bad){ toast("The extra link should start with https://", true); return; }
  COVER.gbusy = only || "all"; COVER.bulk = true; paintCover();
  let n = 0; const fail = [];
  try{
    for(const x of sv){
      if(x.gk){ COVER.sel[x.k] = COVER.sel[x.gk]; COVER.note[x.k] = COVER.note[x.gk] || ""; if(x.k.indexOf("|b:") < 0){ COVER.link[x.k] = COVER.link[x.gk] || ""; COVER.block[x.k] = COVER.block[x.gk]; } }
      await coverSave(x.k);
      if(!(x.k in COVER.sel)) n++; else { fail.push(x); if(x.gk){ delete COVER.sel[x.k]; delete COVER.note[x.k]; delete COVER.link[x.k]; delete COVER.block[x.k]; } }
    }
  } finally { COVER.bulk = false; COVER.gbusy = ""; }
  /* a class whose days are all covered lets go of its pick; one with days left opens day by day */
  covGroups().forEach(g => { if(!g.pend.length){ delete COVER.sel["G|" + g.id]; delete COVER.sep[g.id]; } else if(sv.some(x => x.g === g.id)) COVER.sep[g.id] = true; });
  paintCover(); covListRefresh();
  const nc = new Set(sv.filter(x => fail.indexOf(x) < 0).map(x => x.g)).size, ds = sv.map(x => x.k.slice(0, 10)).sort();
  const span = ds.length ? (ds[0] === ds[ds.length - 1] ? fmtD(ds[0]) : fmtD(ds[0]) + " → " + fmtD(ds[ds.length - 1])) : "";
  if(n && window.Glide && Glide.done) Glide.done({ title: n === 1 ? "Cover saved" : n + " covers saved", icon: "check", tone: fail.length ? "muted" : "ok",
    sub: nc + " class" + (nc === 1 ? "" : "es") + " · " + span + (fail.length ? " · " + fail.length + " not saved" : "") });
  else toast(n === sv.length ? `${n} covers saved — the teachers see them on their teacher page` : `${n} of ${sv.length} covers saved`, n !== sv.length);
  if(fail.length && n) setTimeout(() => toast(fail.length + " day" + (fail.length === 1 ? "" : "s") + " not saved — choose day by day", true), 400);
}
(function(){
  if($("cvgCss")) return;
  const st = document.createElement("style"); st.id = "cvgCss";
  st.textContent = `
.cv-i{width:15px;height:15px;flex:none;vertical-align:-3px}
.cov-top .cov-span label small{font-weight:500;opacity:.7}
.cvg-lv{display:flex;align-items:flex-start;gap:10px}.cvg-lv .cv-i{width:20px;height:20px;color:var(--gold-light,#e4c987);margin-top:1px}.cvg-lv b{display:block;margin-bottom:2px}.cvg-lvgo{display:inline-flex;align-items:center;gap:6px;margin-top:7px}
.cv-av{display:inline-grid;place-items:center;flex:none;width:24px;height:24px;border-radius:50%;font-style:normal;font-size:9.5px;font-weight:800;letter-spacing:.02em;color:#fff;
  background:linear-gradient(140deg,hsl(var(--h) 55% 46%),hsl(calc(var(--h) + 40) 60% 34%));box-shadow:0 0 0 2px rgba(8,41,31,.9)}
.cv-av.from{opacity:.62;filter:saturate(.6)}.cv-av.to{box-shadow:0 0 0 2px rgba(8,41,31,.9),0 0 0 3.5px rgba(228,201,135,.75)}
.cv-sw{display:flex;align-items:center;gap:6px;margin-top:6px;min-width:0;font-size:12px;color:var(--cream-dim)}
.cv-swn{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:38%}b.cv-swn{color:var(--cream);font-weight:700}
.cv-tog{display:inline-flex;align-items:center;gap:6px;min-width:0;max-width:100%}
.cv-arr{display:inline-grid;place-items:center;color:var(--gold-light,#e4c987)}.cv-arr .cv-i{width:14px;height:14px;animation:cvArr 2.4s ease-in-out infinite}
@keyframes cvArr{0%,100%{transform:translateX(-1px)}50%{transform:translateX(2px)}}
.cv-cards{display:flex;flex-direction:column;gap:7px}
.cv-card{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.035);border:1px solid rgba(250,246,238,.1);transition:transform .2s,border-color .2s}
.cv-card.is-today{border-color:rgba(228,201,135,.45);background:rgba(228,201,135,.06)}.cv-card.is-past{opacity:.82}
.cv-date{flex:none;width:46px;padding:5px 0;border-radius:12px;text-align:center;line-height:1.05;background:rgba(228,201,135,.1);border:1px solid rgba(228,201,135,.28)}
.cv-date b{display:block;font-size:19px;font-weight:800;color:var(--gold-light,#e4c987)}.cv-date small{display:block;font-size:10px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--cream-faint)}
.cv-body{flex:1;min-width:0}.cv-body > b{display:flex;align-items:center;gap:5px;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cv-body > small{display:flex;flex-wrap:wrap;gap:2px 10px;margin-top:2px;font-size:12px;color:var(--cream-faint)}.cv-tm{display:inline-flex;align-items:center;gap:4px;color:var(--cream-dim);font-weight:700}
.cv-tm .cv-i{width:13px;height:13px}
.cv-end{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:5px}
.cv-tile{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;height:52px;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(250,246,238,.1)}
.cv-tile .cv-i{width:16px;height:16px;color:var(--gold-light,#e4c987)}.cv-tile b{font-size:11.5px;white-space:nowrap}
.cv-vr .cvx-m small.cvx-w{display:none}
.cv-vr .cvx-h{align-items:flex-start}.cv-vr .cvx-s{margin-top:2px}
.cv-vr .cv-sw,.cv-card .cv-sw{flex-wrap:wrap;row-gap:4px}.cv-vr .cv-swn,.cv-card .cv-swn{max-width:none;overflow:visible}
.cv-ex{display:inline-flex;align-items:center;gap:4px;color:#c4a5ff!important;border-color:rgba(196,165,255,.45)!important;background:rgba(196,165,255,.12)!important}.cv-ex .cv-i{width:12px;height:12px}
.cvo .nm{white-space:nowrap}.cvo-b{display:inline-grid;place-items:center;width:14px;height:14px;margin-left:3px;border-radius:4px;font-style:normal;font-size:9px;font-weight:900;color:#c4a5ff;background:rgba(196,165,255,.16);vertical-align:1px}
.cvo-chip{font-size:10px!important;padding:1px 7px!important;vertical-align:2px}.ta-kpis .k-S b{color:#c4a5ff}.ta-kpis .k-by b{color:#9fb0c6}
.cv-st{display:inline-flex;align-items:center;gap:5px}.cv-st .cv-i{width:13px;height:13px}.cv-st.live .cv-i{animation:cvLive 1.6s ease-in-out infinite}
@keyframes cvLive{50%{opacity:.35;transform:scale(.8)}}
.cv-dh{display:flex;align-items:center;gap:7px}.cv-dh .cv-i{width:14px;height:14px}.cv-dh i{margin-left:auto;font-style:normal;min-width:20px;height:18px;padding:0 6px;border-radius:999px;display:inline-grid;place-items:center;font-size:10.5px;letter-spacing:0;background:rgba(228,201,135,.14);color:var(--gold-light,#e4c987)}
.cvg{padding:0;overflow:hidden}.cvg.picked{border-color:rgba(228,201,135,.4)}
.cvg-h{display:flex;align-items:flex-start;gap:11px;padding:12px 12px 8px}
.cvg-ic{flex:none;width:38px;height:38px;border-radius:12px;display:grid;place-items:center;color:var(--gold-light,#e4c987);background:rgba(228,201,135,.12);border:1px solid rgba(228,201,135,.3)}.cvg-ic .cv-i{width:19px;height:19px}
.cvg-tx{flex:1;min-width:0}.cvg-tx b{display:block;font-size:14.5px}.cvg-tx small{display:block;font-size:12px;color:var(--cream-faint);margin-top:1px}
.cvg-w{display:flex!important;align-items:center;gap:5px;color:var(--cream-dim)!important;font-weight:700}.cvg-w .cv-i{width:13px;height:13px}
.cvg-n{flex:none;font-size:11.5px;font-weight:700;color:#f6cf9a;padding:4px 9px;border-radius:999px;background:rgba(246,207,154,.1);border:1px solid rgba(246,207,154,.3);white-space:nowrap}
.cvg-n b{font-size:13px}.cvg-n.ok{color:#2dd4a4;background:rgba(45,212,164,.1);border-color:rgba(45,212,164,.35);display:inline-flex;align-items:center;gap:4px}
.cvg-days{display:flex;gap:6px;overflow-x:auto;padding:2px 12px 10px;scrollbar-width:none}.cvg-days::-webkit-scrollbar{display:none}
.cvg-d{position:relative;flex:none;min-width:46px;padding:6px 6px 5px;border-radius:12px;text-align:center;line-height:1.1;border:1px dashed rgba(246,207,154,.5);background:rgba(246,207,154,.06)}
.cvg-d small{display:block;font-size:9.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--cream-faint)}.cvg-d b{display:block;font-size:15px}
.cvg-d i{position:absolute;top:-6px;right:-5px;width:17px;height:17px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:11px;font-weight:900}
.cvg-d i:empty{display:none}.cvg-d em{display:block;max-width:56px;font-style:normal;font-size:10px;color:#2dd4a4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cvg-d.st-cov{border:1px solid rgba(45,212,164,.45);background:rgba(45,212,164,.09)}.cvg-d.st-cov i{background:#2dd4a4;color:#06261b}.cvg-d.st-cov i .cv-i{width:11px;height:11px;stroke-width:3}
.cvg-d.st-mark{border:1px solid rgba(250,246,238,.18);background:rgba(255,255,255,.03);opacity:.7}.cvg-d.st-mark i{background:#f6cf9a;color:#2a1a04}
.cvg-form{padding:0 12px 12px}
.cvg-sugg{display:flex;flex-wrap:wrap;align-items:center;gap:6px}.cvg-sugg small{width:100%;font-size:11.5px;color:var(--cream-faint)}
.cvg-sugg button{display:inline-flex;align-items:center;gap:6px;padding-left:4px!important}.cvg-sugg .cv-av{width:22px;height:22px;font-size:9px}
.cvg-none,.cvg-skip{display:flex;align-items:flex-start;gap:7px;padding:7px 10px;border-radius:10px;font-size:12px;line-height:1.4;color:#f6cf9a;background:rgba(246,207,154,.08);border:1px dashed rgba(246,207,154,.35)}
.cvg-acts{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px}.cvg-go{display:inline-flex;align-items:center;gap:6px}
.cvg-split,.cvg-bar .ta-link{display:inline-flex;align-items:center;gap:5px}
.cvg-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 12px;margin:0 12px 8px;padding:8px 10px;border-radius:10px;font-size:12px;color:var(--cream-dim);background:rgba(255,255,255,.04)}
.cvg-bar span{display:inline-flex;align-items:center;gap:6px}
.cvg-sepl{padding:0 10px 10px;animation:cvIn .3s ease both}.cvg-sepl .cov-row{margin-bottom:6px}
.cvg-dl{display:flex;align-items:center;gap:6px;margin:10px 2px 5px;font-size:11px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--gold-light,#e4c987)}
@keyframes cvIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
.cvg-all{display:inline-flex;align-items:center;justify-content:center;gap:7px}
.cvg-spin{display:inline-block;width:13px;height:13px;border-radius:50%;border:2px solid currentColor;border-right-color:transparent;animation:cvSpin .7s linear infinite}
@keyframes cvSpin{to{transform:rotate(360deg)}}
@media (max-width:560px){ .cv-card{gap:10px;padding:9px 10px} .cv-end{max-width:38%} .cvg-h{padding:11px 10px 7px} .cvg-days{padding:2px 10px 9px} .cvg-form{padding:0 10px 11px} }
@media (prefers-reduced-motion:reduce){ .cv-arr .cv-i,.cv-st.live .cv-i,.cvg-sepl{animation:none} }`;
  document.head.appendChild(st);
})();
async function coverSave(key){
  const k = String(key), bar = k.indexOf("|"), day = bar > 0 ? k.slice(0, bar) : COVER.date, planId = bar > 0 ? k.slice(bar + 1) : k;
  if(planId.indexOf("b:") === 0) return bcoverSave(planId.slice(2), day, k);
  const subId = COVER.sel[k]; if(!subId){ toast("Choose who covers", true); return; }
  const lk = String(COVER.link[k] || "").trim();
  if(lk && !/^https:\/\/\S+$/i.test(lk)){ toast("The extra link should start with https://", true); return; }
  COVER.busy = k; paintCover();
  const out = await tSubAdmin({ action: "save", planId: planId, date: day, subId: subId, note: COVER.note[k] || "", link: lk, blockOwn: COVER.block[k] !== false, notify: true }).catch(() => null);
  COVER.busy = "";
  if(out && out.result === "success"){
    await Promise.all([loadSubs(), loadDayMarks(day, true)]); delete COVER.sel[k]; delete COVER.note[k]; delete COVER.link[k]; delete COVER.block[k]; paintCover(); attQuiet("subs");
    const t = teacher(subId) || {}, p = TA.plans.find(x => x.id === planId) || {};
    const wa = digits(t.whatsapp) ? (digits(t.whatsappCC) || "91") + digits(t.whatsapp).slice(-10) : (digits(t.phone).length >= 10 ? "91" + digits(t.phone).slice(-10) : "");
    const msg = "Assalamu alaikum " + (t.name || "").split(" ")[0] + ",\nplease cover a class on " + fmtD(day) + (tOn(p, day) ? " at " + formatTime(tOn(p, day)) + " (IST)" : "") +
      " — " + studentName(p.studentId).split(" ")[0] + " · " + (p.course || "") + ".\nIt is in your teacher page under Today. Join works on that day.\n\n— ManzilulQuran office";
    if(!COVER.bulk) snack("Cover saved: " + (t.name || subId) + (out.subHasProfile ? " sees it on the teacher page." : " has no teacher profile — send it on WhatsApp."),
      wa ? [["WhatsApp " + (t.name || "").split(" ")[0], () => window.open("https://wa.me/" + wa + "?text=" + encodeURIComponent(msg), "_blank", "noopener")]] : []);
    if(TA.open && $("taModal") && $("taModal").classList.contains("show") && TA.tab === "covers") paintSheet();
  } else { if(out && /already marked/i.test(out.error || "")) await loadDayMarks(day, true); paintCover(); toast((out && out.error) || "Could not save the cover", true); }
}
async function coverCancel(id){
  if(!confirm("Cancel this cover? Both teachers get a notice.")) return;
  const out = await tSubAdmin({ action: "cancel", id: Number(id), notify: true }).catch(() => null);
  if(out && out.result === "success"){ await loadSubs(); paintCover(); attQuiet("subs"); toast("Cover cancelled"); if(TA.open && TA.tab === "covers") paintSheet(); covListRefresh(); }
  else toast((out && out.error) || "Could not cancel", true);
}
/* v23: a class cover's options, changed after it was made (also one made from the attendance) */
function optsHtml(x){
  const own = String(x.t || "Own teacher").split(" ")[0];
  return `<div class="cov-opts cov-opts-l" data-cid="${e(x.id)}"><input class="cvo-link" placeholder="Extra Meet link for this day (optional)" value="${e(x.link || "")}" inputmode="url" autocomplete="off" />
    <label class="cov-blk"><input type="checkbox" class="cvo-block"${x.blockOwn !== false ? " checked" : ""} /><span>${e(own)} can't join that day <small>(the chat stays)</small></span></label>
    <button type="button" class="btn-outline sm" data-ta="covopts" data-id="${e(x.id)}">Save options</button></div>`;
}
async function coverOpts(id, el){
  const box = el.closest(".cov-opts-l"); if(!box) return;
  const lk = String(box.querySelector(".cvo-link").value || "").trim(), bo = !!box.querySelector(".cvo-block").checked;
  if(lk && !/^https:\/\/\S+$/i.test(lk)){ toast("The extra link should start with https://", true); return; }
  el.disabled = true;
  const out = await tSubAdmin({ action: "opts", id: Number(id), link: lk, blockOwn: bo }).catch(() => null);
  el.disabled = false;
  if(!(out && out.result === "success")){ toast((out && out.error) || "Not saved", true); return; }
  await loadSubs(); covListRefresh();
  toast(lk ? "Saved — the cover teacher and the student join on the extra link that day" : "Saved");
}
/* v22: an absent day with the cover teacher there — counted as a Sub for them only when the admin says so */
function countBtn(x){
  const on = !!(x.marked && x.marked.coverCount), first = String(x.sub || "").split(" ")[0];
  return `<span class="cov-count"><span class="dim">Student absent${x.marked && x.marked.coverBy ? ", " + e(first) + " came" : ""}.</span>
    <button type="button" class="btn-outline sm${on ? " on" : ""}" data-ta="covcount" data-id="${e(x.id)}" data-v="${on ? "0" : "1"}">${on ? "✓ Counted as Sub for " + e(first) + " · undo" : "Count as Sub for " + e(first)}</button></span>`;
}
async function coverCount(id, on){
  const out = await tSubAdmin({ action: "count", id: Number(id), on: on }).catch(() => null);
  if(!(out && out.result === "success")){ toast((out && out.error) || "Not saved", true); return; }
  await loadSubs(); covListRefresh(); attQuiet("subs");
  if(TA.open && $("taModal") && $("taModal").classList.contains("show") && TA.tab === "covers") paintSheet();
  toast(on ? "Counted as a Sub class" : "Not counted any more");
}
function coverMarkLine(x){
  if(x.marked && x.marked.status === "Substitute" && x.marked.takenBy === x.subId) return '<span class="ta-chip ok">Marked Sub ✓</span>';
  if(x.marked && x.marked.mark === "A") return (x.marked.coverBy ? `<span class="ta-chip ok">Came · student absent${x.marked.coverCount ? " · Sub ✓" : ""}</span>` : '<span class="ta-chip warn">Student absent</span>') + (x.date < today() || x.marked.coverBy ? countBtn(x) : "");
  if(x.marked && x.marked.status) return `<span class="ta-chip warn">Marked ${e(x.marked.status)}</span>`;
  return x.date < today() ? '<span class="ta-chip warn">Not marked yet</span>' : '<span class="ta-chip">Planned</span>';
}
function tabCovers(t){
  if(TA.subsMissing) return '<div class="ta-note warn">Covers need <code>clsdemo-cover-backup-v1.sql</code> in Supabase.</div>';
  if(!TA.subsLoaded) return '<div class="loading"><div class="loading-spin"></div></div>';
  const byD = (x, y) => x.date < y.date ? -1 : x.date > y.date ? 1 : (toMin(x.time) || 0) - (toMin(y.time) || 0);                 /* v24 */
  const mine = TA.subs.filter(x => x.teacherId === t.id && x.status === "planned").sort(byD), did = TA.subs.filter(x => x.subId === t.id && x.status === "planned").sort(byD);
  const row = (x, other) => cvCard({ date: x.date, time: x.time, who: x.student, what: x.course, t: x.teacher || x.teacherId, sub: x.sub, past: x.date < today(), kind: x.kind,
      end: coverMarkLine(x) + (x.date >= today() && !isEx(x) ? `<button class="ta-link" data-ta="covcancel" data-id="${e(x.id)}">cancel</button>` : "") });     /* v24 */
  if(BCOV.list === null){ loadBatchCovers().then(() => { if(TA.open === t.id && TA.tab === "covers") paintSheet(); }); }
  const bl = (BCOV.list || []).filter(x => x.date >= today()), bmine = bl.filter(x => x.teacherId === t.id), bdid = bl.filter(x => x.subId === t.id);
  const brow = (x, other) => cvCard({ date: x.date, time: x.time, who: x.batchId, what: x.name, batch: true, t: x.teacher || x.teacherId, sub: x.sub,
      end: `<button class="ta-link" data-ta="bcovcancel" data-id="${e(x.id)}">cancel</button>` });             /* v24 */
  const bsec = bmine.length || bdid.length ? `<h4 class="ta-h4">Batch classes</h4><div class="cov-coming cv-cards">${bmine.map(x => brow(x, "covered by <b>" + e(x.sub) + "</b>")).join("")}${bdid.map(x => brow(x, "covers for <b>" + e(x.teacher || x.teacherId) + "</b>")).join("")}</div>` : "";
  return `<div class="cov-bar"><button class="btn-solid sm" data-ta="coverteacher" data-id="${e(t.id)}">Arrange cover for ${e(t.name.split(" ")[0])}</button></div>
    <h4 class="ta-h4">${e(t.name.split(" ")[0])}'s classes covered by others</h4>
    ${mine.length ? `<div class="cov-coming cv-cards">${mine.map(x => row(x, "covered by <b>" + e(x.sub) + "</b>")).join("")}</div>` : '<div class="ta-empty">None in the last 30 days or coming.</div>'}
    <h4 class="ta-h4">Classes ${e(t.name.split(" ")[0])} covers</h4>
    ${did.length ? `<div class="cov-coming cv-cards">${did.map(x => row(x, "for <b>" + e(x.teacher) + "</b>")).join("")}</div>` : '<div class="ta-empty">None in the last 30 days or coming.</div>'}
    ${bsec}`;
}
document.addEventListener("change", function(ev){
  const el = ev.target;
  if(el.id === "covTeacher"){ COVER.tid = el.value; COVER.sel = {}; COVER.auto = {}; COVER.sep = {}; COVER.only = null;           /* v24 */
    COVER.from = ""; COVER.to = ""; COVER.lv = null; COVER.all = false;
    if(COVER.tid && leaveSpan()){ COVER.all = true; paintCover(); loadAllDays().then(() => { if(COVER.all) paintCover(); }); }
    else paintCover(); }
  else if(el.id === "covDate" && el.value){ if(COVER.to && COVER.to > el.value){ covSpan(el.value, COVER.to); } else { COVER.from = ""; COVER.to = ""; COVER.lv = null; setCoverDay(el.value); } }
  else if(el.id === "covTo"){ const a = COVER.all ? (COVER.from || COVER.date) : COVER.date;                                       /* v24 */
    if(el.value && el.value > a) covSpan(a, el.value); else { COVER.from = ""; COVER.to = ""; COVER.lv = null; setCoverDay(a); } }
  else if(el.classList && el.classList.contains("cov-sub")){ COVER.sel[el.dataset.plan] = el.value; delete COVER.auto[el.dataset.plan]; paintCover(); }
  else if(el.classList && el.classList.contains("cov-block")) COVER.block[el.dataset.plan] = !!el.checked;                       /* v23 */
  else if(el.dataset && el.dataset.bk){ BK.pick[el.dataset.bk] = el.checked; paintBk(); }
});
document.addEventListener("input", function(ev){
  const el = ev.target;
  if(el.classList && el.classList.contains("cov-note")) COVER.note[el.dataset.plan] = el.value;
  if(el.classList && el.classList.contains("cov-link")) COVER.link[el.dataset.plan] = el.value;                                  /* v23 */
  if(el.id === "covQ"){ COVER.q = el.value; clearTimeout(COVER._qt); COVER._qt = setTimeout(() => { paintCover(); const i = $("covQ"); if(i){ i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); }
  if(el.id === "bkWord"){ const b = $("bkApply"); if(b) b.disabled = el.value.trim().toUpperCase() !== "RESTORE"; }
});
document.addEventListener("click", async function(ev){
  const el = ev.target.closest("[data-ta]"); if(!el) return;
  const a = el.dataset.ta, id = el.dataset.id, v = el.dataset.v;
  if(a === "coverbar") openCover("", today());
  else if(a === "coverteacher") openCover(id, today());
  else if(a === "coverleave") openCover(TA.open, v, v, el.dataset.to, (el.dataset.only || "").split(",").filter(Boolean));
  else if(a === "covclose"){ closeModal("taCoverModal"); covBack(); }
  else if(a === "covlist") openCovList();
  else if(a === "covadd"){ COVL.back = true; closeModal("taCovList"); openCover("", today()); }
  else if(a === "covrow"){ COVL.open = COVL.open === id ? "" : id; paintCovList(); }
  else if(a === "covltab"){ COVL.tab = v; COVL.open = ""; paintCovList(); }
  else if(a === "covchange"){ COVL.back = true; closeModal("taCovList"); openCover(el.dataset.tid, v); }
  else if(a === "covsaveall") coverSaveAll();
  else if(a === "covgsave") groupSave(id);                                                                    /* v24 */
  else if(a === "covsep"){ sepOn(id); paintCover(); }
  else if(a === "covtog"){ delete COVER.sep[id]; paintCover(); }
  else if(a === "covleavego" && COVER.lvNext){ COVER.sel = {}; COVER.auto = {}; COVER.sep = {}; if(useLeave(COVER.lvNext)){ COVER.all = true; paintCover(); loadAllDays().then(() => { if(COVER.all) paintCover(); }); } else setCoverDay(COVER.date); }
  else if(a === "covday"){ setCoverDay(v); }
  else if(a === "covpick"){ COVER.sel[id] = v; delete COVER.auto[id]; paintCover(); }
  else if(a === "covlf"){ COVER.lang = v || ""; paintCover(); }
  else if(a === "covnew"){
    const pid = id && id.indexOf("|") > 0 ? id.slice(id.indexOf("|") + 1) : id;                              /* v24: day| and G| keys */
    const p = pid ? TA.plans.find(x => x.id === pid) : null;
    if(window.NT) NT.open({ lang: (p && p.language) || COVER.lang || "", title: 'New teacher <span class="accent">to cover</span>',
      onDone: t => { if(id) COVER.sel[id] = t.id; COVER.q = ""; paintCover(); } });
  }
  else if(a === "tfree"){ openFree(); }
  else if(a === "tnew"){ if(window.NT) NT.open({ lang: TA.lang || "", name: langOfQ(TA.q) ? "" : TA.q.trim(), onDone: t => { TA.q = ""; TA.lang = ""; paintWorkspace(); } }); }
  else if(a === "tlf"){ TA.lang = v || ""; const lf = document.querySelector("#wsTeachers .ta-lf"); if(lf) lf.innerHTML = langChips(); const box = document.querySelector("#wsTeachers .ta-list"); if(box) box.innerHTML = listHtml(); }
  else if(a === "covsave") coverSave(id);
  else if(a === "covcount") coverCount(id, v === "1");
  else if(a === "covopts") coverOpts(id, el);
  else if(a === "covcancel") coverCancel(id);
  else if(a === "bcovcancel") bcoverCancel(id);
  else if(a === "bkopen"){ if($("taSetModal") && $("taSetModal").classList.contains("show")) closeModal("taSetModal"); openBackup(); }
  else if(a === "bkclose" && !BK.busy) closeModal("taBkModal");
  else if(a === "bknext"){ BK.step = Math.min(3, BK.step + 1); paintBk(); }
  else if(a === "bkback"){ BK.step = Math.max(1, BK.step - 1); paintBk(); }
  else if(a === "bkapply"){ const w = $("bkWord"); if(w && w.value.trim().toUpperCase() === "RESTORE") bkApply(); }
  else if(a === "bkforget"){
    const [kind, rid] = String(v).split("|");
    if(!confirm("Stop keeping this record? Do this only when it was deleted in Academic Service on purpose.")) return;
    const out = await asRestore({ action: "forget", kind: kind, id: rid }).catch(() => null);
    if(out && out.result === "success"){ BK.items = BK.items.filter(x => !(x.kind === kind && x.id === rid)); delete BK.pick[v]; paintBk(); backupSync(false); }
    else toast((out && out.error) || "Could not forget it", true);
  }
  else if(a === "bksync"){ el.disabled = true; el.textContent = "Copying…"; await backupSync(true); el.disabled = false; el.textContent = "Copy now"; toast("Copied from Academic Service"); }
  else if(a === "bkdown") downloadBackup();
});
/* v15: "Who's free" and "Cover a class" live inside the Teachers tab */
const freeBtn = $("tFreeBtn"); if(freeBtn) freeBtn.addEventListener("click", openFree);
const setBtn = $("settingsBtn"); if(setBtn) setBtn.addEventListener("click", openSettings);

/* The attendance button lives only while the admin is signed in. */
function syncFab(){
  const on = $("adminView") && $("adminView").classList.contains("show");
  if(on && !TA.loaded && !TA.loading) setTimeout(() => taLoad().then(() => {
    if(!TA.loaded) return;
    $("wsCountTeachers").textContent = wingTeachers().filter(t => (t.status || "Active") === "Active").length;
    if(currentWs() === "teachers") paintWorkspace();
    clsAfterLoad();
  }), 300);
  if(on){
    buildFab(); $("attFab").hidden = false; if($("attTopBtn")) $("attTopBtn").hidden = false;
    tAdminSettings().then(out => { if(out && out.result === "success") setAttLink((out.settings || {}).attendanceLink || "", true); }).catch(() => {});
    siLoad();
  }
  else { const f = $("attFab"); if(f){ closeAtt(); f.hidden = true; } if($("attTopBtn")) $("attTopBtn").hidden = true; TA.loaded = false; }
}
new MutationObserver(syncFab).observe($("adminView"), { attributes: true, attributeFilter: ["class"] });
syncFab();
if(typeof currentWs === "function" && currentWs() === "teachers") window.taOpenWorkspace();
/* v8: what newclass.v1.js needs from this file */
window.TA_API = { TA: TA, paintSheet: paintSheet, taLoad: taLoad, sheetsOf: sheetsOf, sameCourse: sameCourse, studentPhone: studentPhone,
  reloadAs: reloadAs, clsAfterLoad: clsAfterLoad, paintWorkspace: paintWorkspace, attQuiet: attQuiet, siLoad: siLoad,
  planOfSheet: planOfSheet, planRunning: planRunning, planDays: planDays, dayName: dayName, snack: snack, closeAtt: closeAtt,
  plansOfSheet: plansOfSheet, teacher: teacher, paintAsPanel: paintAsPanel, today: today, tMatch: tMatch, langOfQ: langOfQ,
  rangesOf: rangesOf, fmtD: fmtD, wingTeachers: wingTeachers, attCommand: attCommand };
window.TA_OPEN = openTeacher;
})();

/* =================================================================
   v6 — sheets whose class ended turn off (once; switching on again sticks)
   ================================================================= */
let AUTOEND_DONE = false;
async function autoEnd(){
  if(AUTOEND_DONE || typeof sheetAutoEnd !== "function") return;
  AUTOEND_DONE = true;
  const out = await sheetAutoEnd().catch(() => null);
  if(out && out.result === "success" && out.ended > 0){
    try{ await loadClasses(); }catch(x){}
    snack((out.ended === 1 ? "1 class sheet was" : out.ended + " class sheets were") + " turned off — the class ended: " + (out.names || []).slice(0, 4).join(", ") + (out.ended > 4 ? "…" : "") + ". Switch on again if needed.");
  }
}
