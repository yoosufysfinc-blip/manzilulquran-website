"use strict";
/* Academic Service engine — att-focus.v1.js. THE DEMO CLASS SHEET'S ATTENDANCE: CALM, LIGHT, IN STEP.
   Needs nothing new on the server. Loaded by portal/demo/attendance/ after att-standalone.v1.js, before ownInit().
   · quiet while the class sheet keeps it closed ("pause"): no pulls and no redraws; one catch-up on "resume"
   · "waiting to send" is counted after a change, not by reading every record every 2.5 seconds
   · a new student or class is made in the class sheet's New class — no "search first" list, no + Add here
   · the month is open on its own: no month set-up (each student's calendar is renewed in the class sheet)
   · course names are the class sheet's Courses (clsdemo_list_courses), so a class keeps one course name everywhere
   · a change to a class or a student made here tells the class sheet ("plan-edited" / "student-edited"),
     and the class sheet brings the student's sheet in step
   · "find" from the class sheet shows one student (the student's ⋯ → Attendance)
   Only for the demo (prefix clsdemo_); nothing changes for any other page.
   PUBLISHED FILES ARE IMMUTABLE — create att-focus.v2.js to change this. */
(function(){
  if (typeof OWN === "undefined" || OWN.px !== "clsdemo_") return;
  const F = { paused: false, stale: false, touch: Date.now(), courses: null };

  /* ---- quiet while closed ---- */
  const pull0 = attPull;
  attPull = function(force){
    if (F.paused) { F.stale = true; return Promise.resolve({ changed: 0 }); }
    return pull0.apply(this, arguments);
  };
  function wake(){
    F.paused = false;
    if (!F.stale) return;
    F.stale = false; F.touch = Date.now();
    pull0(true).then(r => { if (r && r.changed) attRedraw(); }).catch(() => {});
  }

  /* ---- "waiting to send": worked out right after a change, otherwise twice a minute ---- */
  ["pointerup", "keyup", "change"].forEach(t => document.addEventListener(t, () => { F.touch = Date.now(); }, true));
  window.addEventListener("online", () => { F.touch = Date.now(); });
  function memo(fn){
    let v = 0, at = 0;
    return function(){
      const now = Date.now();
      if (F.paused) return v;
      if (at && now - at < (now - F.touch < 20000 ? 0 : 30000)) return v;
      at = now; v = fn.apply(this, arguments); return v;
    };
  }
  if (typeof admPending === "function") admPending = memo(admPending);
  if (typeof attPending === "function") attPending = memo(attPending);

  /* ---- New class lives in the class sheet ---- */
  ATT_HOOKS.addItems = () => [];
  ATT_HOOKS.toolbar = () => "";
  if (typeof OWN_IN_SHEET !== "undefined" && OWN_IN_SHEET) {
    Actions["adm-student"] = function(){ closeModal(true); admTell("new-class", {}); };
    Actions["adm-student-new"] = Actions["adm-student"];
  }

  /* ---- one place to edit a student: the class sheet's Class and Student tabs ---- */
  if (typeof OWN_IN_SHEET !== "undefined" && OWN_IN_SHEET) {
    const openIn = (planId, tab) => {
      const pl = DataService.getPlan(planId); if (!pl) return;
      try { closeModal(true); } catch (e) {}
      admTell("open-student", { planId: planId, studentId: pl.studentId, tab: tab });
    };
    Actions["adm-edit-plan"] = id => openIn(id, "class");
    Actions["adm-edit-student"] = id => openIn(id, "student");
    Actions["cdx-edit"] = id => openIn(id, "class");
    /* the profile's two Edit links: Class → Class tab, Student → Student tab */
    document.addEventListener("click", function(e){
      const b = e.target.closest && e.target.closest('.ap-sec [data-act="cdx-edit"], .ap-sec [data-act="adm-edit-plan"], .ap-sec [data-act="adm-edit-student"]');
      if (!b) return;
      e.preventDefault(); e.stopPropagation();
      const h = b.closest(".ap-sec").querySelector(".ap-sh b");
      openIn(b.dataset.id, h && /student/i.test(h.textContent) ? "student" : "class");
    }, true);
    /* tap a student: Open student first; the edits that live in the class sheet leave this menu */
    const menu0 = cdxMenu;
    cdxMenu = function(planId){
      menu0.apply(this, arguments);
      const m = document.getElementById("cdxMenu"); if (!m || m.dataset.id !== planId) return;
      m.querySelectorAll('[data-mact="edit"], [data-mact="days"]').forEach(b => b.remove());
      const g = m.querySelector(".cdx-mg"), cal = m.querySelector('[data-mact="cal"]'), pr = m.querySelector('[data-mact="profile"]');
      if (pr) pr.innerHTML = "<b>This month</b><small>attendance · pauses</small>";
      if (g && cal) {
        cal.innerHTML = "<b>Open student</b><small>class · student · calendar</small>";
        g.insertBefore(cal, g.firstChild);
        try { cal.focus({ preventScroll: true }); } catch (e) {}
      }
    };
  }

  /* ---- Class days: one student at a time (no pick-several) ---- */
  try { Object.defineProperty(CDX, "selOn", { get: () => false, set: () => {}, configurable: true }); } catch (e) {}
  const days0 = attDays;
  attDays = function(){ return String(days0.apply(this, arguments)).replace(" · long-press to pick several.", "."); };

  /* ---- the month is open on its own ---- */
  if (typeof admMonthReady === "function") admMonthReady = function(){ return true; };

  /* ---- the class sheet's course names ---- */
  const rank = c => { const n = String(c).toLowerCase(); return /hifz|hifdh/.test(n) ? 0 : /madras+a/.test(n) ? 1 : /tart?h?eel/.test(n) ? 2 : 3; };
  (async function(){
    try {
      const key = String(window.MQ_SUPABASE_KEY || "");
      const h = { apikey: key, "Content-Type": "application/json" };
      if (/^eyJ/.test(key)) h.Authorization = "Bearer " + key;
      const r = await fetch(String(window.MQ_SUPABASE_URL || "").replace(/\/+$/, "") + "/rest/v1/rpc/" + OWN.px + "list_courses", { method: "POST", headers: h, body: "{}" });
      if (!r.ok) return;
      const o = await r.json();
      if (!o || o.result !== "success") return;
      const l = (o.courses || []).filter(c => c && c.name && c.active !== false).map(c => String(c.name));
      if (l.length) F.courses = l.map((c, i) => [c, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(x => x[0]);
    } catch (e) {}
  })();
  const courseOpts0 = courseOpts;
  courseOpts = function(s, ph){
    if (!F.courses) return courseOpts0(s, ph);
    const l = F.courses.slice();
    if (s && l.indexOf(s) < 0) l.push(s);
    return optList(l, s, ph === undefined ? "All courses" : ph);
  };

  /* ---- a change here tells the class sheet ---- */
  const PLAN_KEYS = ["course", "language", "duration", "startDate", "teacherId", "time", "status", "endDate"];
  const ST_KEYS = ["name", "whatsapp", "whatsappCC", "phone", "dob", "guardian", "gender", "email", "address", "status"];
  const sig = (r, keys) => JSON.stringify(keys.map(k => r ? (r[k] === undefined ? "" : String(r[k])) : ""));
  const sp0 = DataService.savePlan.bind(DataService);
  DataService.savePlan = function(rec){
    const was = rec && rec.id ? (DB.plans || []).find(x => x.id === rec.id) : null;
    const before = was ? sig(was, PLAN_KEYS) : "";
    const id = sp0(rec);
    const now = (DB.plans || []).find(x => x.id === id);
    if (was && now && sig(now, PLAN_KEYS) !== before) admTell("plan-edited", { planId: id, studentId: now.studentId });
    return id;
  };
  const ss0 = DataService.saveStudent.bind(DataService);
  DataService.saveStudent = function(rec){
    const was = rec && rec.id ? (DB.students || []).find(x => x.id === rec.id) : null;
    const before = was ? sig(was, ST_KEYS) : "";
    const id = ss0(rec);
    const now = (DB.students || []).find(x => x.id === id);
    if (was && now && sig(now, ST_KEYS) !== before) admTell("student-edited", { studentId: id, name: now.name || "" });
    return id;
  };

  /* ---- what the class sheet asks ---- */
  window.addEventListener("message", function(e){
    if (e.origin !== location.origin || !e.data || e.data.type !== "mq-att-cmd") return;
    const c = e.data.cmd;
    if (c === "pause") { F.paused = true; return; }
    if (c === "resume") { wake(); return; }
    if (c === "find") {
      const q = String(e.data.q || "").trim();
      State.iatt.q = q; State.iatt.teacher = ""; State.iatt.unmarked = false;
      try { render(); } catch (x) {}          /* before the first load the filter waits in State for the first draw */
    }
  });
})();
