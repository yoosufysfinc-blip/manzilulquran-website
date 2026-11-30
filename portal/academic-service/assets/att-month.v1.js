"use strict";
/* Academic Service — att-month.v1.js. THE DEMO CLASS SHEET'S ATTENDANCE: the month set-up, done once for every device,
   as one check an admin can trust; and a teacher change that keeps each teacher's own classes.
   Needs clsdemo-month-v1.sql. Loaded on /portal/demo/attendance/ after att-classdays.v4.js.

   MONTH SET-UP
   · Which months are set up is kept on the server (clsdemo_months) — set up on the phone, the computer knows too.
   · The set-up window walks the admin through the month, in order:
       1. last month's unmarked class days (finish them first — one tap shows them),
       2. "Stopped coming?" — running classes with no class taken in the last two weeks: Left (one tap) or Still studying,
       3. Left — not in the new month (Undo brings one back),
       4. New students — each with its checks: teacher, days, time, class sheet (on), calendar, the office's fee,
       5. teacher changes, classes that need days or time, stops and pauses inside the month, everyone continuing.
     Setting up makes the month's calendars in the class sheet (as before).
   TEACHER CHANGE
   · A new mark goes to the teacher who had the class that day (a class's earlier teachers are kept with the date they
     ended), so marking an old day after a change still counts for the old teacher.
   · Filtering the sheet by a teacher shows the students they taught this month, also ones who moved to another teacher;
     the row shows "A → B". The day view names the teacher of that day.
   PUBLISHED FILES ARE IMMUTABLE — create att-month.v2.js to change this. */

/* =================================================================
   TEACHER OF A DAY — the class's earlier teachers, kept on a change
   ================================================================= */
function amAddDays(ds, n){ const d = parseYMD(ds); d.setDate(d.getDate() + n); return ymd(d); }
function amTeacherOn(pl, ds){
  const log = Array.isArray(pl && pl.teacherLog) ? pl.teacherLog.slice().sort((a, b) => String(a.until).localeCompare(String(b.until))) : [];
  const hit = log.find(x => x && x.teacherId && x.until && ds <= x.until);
  return hit ? hit.teacherId : (pl && pl.teacherId) || "";
}
(function(){
  const save = DataService.savePlan.bind(DataService);
  DataService.savePlan = function(rec){
    const was = rec && rec.id ? (DB.plans || []).find(x => x.id === rec.id) : null;
    if (was && rec.teacherId && was.teacherId && rec.teacherId !== was.teacherId) {
      const from = rec.teacherChangedFrom && rec.teacherChangedFrom !== was.teacherChangedFrom ? rec.teacherChangedFrom : today();
      const log = (Array.isArray(was.teacherLog) ? was.teacherLog : []).filter(x => x && x.until < from);
      log.push({ teacherId: was.teacherId, until: amAddDays(from, -1) });
      rec = Object.assign({}, rec, { teacherLog: log.slice(-12), teacherChangedFrom: from });
    }
    return save(rec);
  };
  /* a new mark: the teacher of that day */
  const rec0 = attRecord;
  attRecord = function(pl, ds, k, extra, cur){
    const r = rec0(pl, ds, k, extra, cur);
    if (!(cur && cur.teacherId) && pl) r.teacherId = amTeacherOn(pl, ds) || r.teacherId;
    return r;
  };
})();
function amTaughtIn(pl, month, tid){
  if (pl.teacherId === tid) return true;
  if ((pl.teacherLog || []).some(x => x.teacherId === tid && x.until >= month + "-01")) return true;
  return DataService.getClasses({ month: month }).some(c => c.planId === pl.id && c.teacherId === tid);
}
function amTeacherLabel(pl, month){
  const t = DataService.getTeacher(pl.teacherId) || {};
  const prev = (pl.teacherLog || []).filter(x => x.until >= month + "-01" && x.until < month + "-" + pad2(daysInMonth(month))).sort((a, b) => a.until.localeCompare(b.until)).pop();
  if (!prev) return t.name || "—";
  const o = DataService.getTeacher(prev.teacherId) || {};
  return (o.name || prev.teacherId) + " → " + (t.name || "—");
}
attRows = function(month){
  const f = State.iatt, q = (f.q || "").toLowerCase().trim();
  const um = Logic.unmarked(month);
  const umSet = {}; um.lines.forEach(l => umSet[l.planId] = l.dates.length);
  return { um: um, rows: attOrdered(Logic.sheetPlans(month)).map(function(pl){
    const st = DataService.getStudent(pl.studentId) || {};
    return { pl: pl, st: st, name: st.name || pl.studentId, teacher: amTeacherLabel(pl, month), unmarked: umSet[pl.id] || 0 };
  }).filter(function(r){
    if (f.teacher && !amTaughtIn(r.pl, month, f.teacher)) return false;
    if (f.unmarked && !r.unmarked) return false;
    return !q || (r.name + " " + r.pl.studentId + " " + r.teacher + " " + (r.pl.course || "")).toLowerCase().indexOf(q) >= 0;
  }) };
};
/* the day view: each class shows (and filters by) the teacher of that day */
(function(){
  const day = attToday;
  attToday = function(R){
    const ds = State.iatt.date || today(), sp = Logic.sheetPlans;
    Logic.sheetPlans = function(m){ return sp.call(Logic, m).map(pl => { const t = amTeacherOn(pl, ds); return t === pl.teacherId ? pl : Object.assign({}, pl, { teacherId: t }); }); };
    try { return day(R); } finally { Logic.sheetPlans = sp; }
  };
})();

/* =================================================================
   MONTH SET-UP — kept on the server
   ================================================================= */
const AM = { months: null, check: {}, keep: {} };
async function amLoadMonths(){
  const out = await ownRpc("months", { p: { action: "list" } });
  if (out && out.result === "success") { AM.months = {}; (out.months || []).forEach(x => { AM.months[x.month] = x; }); render(); }
  else if (out && out.error === "not_set_up") AM.missing = true;
}
(function(){
  const local = admMonthsReady;
  admMonthsReady = function(){
    const l = local();
    return AM.months ? Array.from(new Set(Object.keys(AM.months).concat(l))) : l;
  };
  const setReady = admSetReady;
  admSetReady = function(m){
    setReady(m);
    const g = admSetupGroups(m);
    ownRpc("months", { p: { action: "set", month: m, counts: { classes: g.running.length, left: g.ended.length, new: g.starting.length } } }).then(out => {
      if (out && out.result === "success") { AM.months = {}; (out.months || []).forEach(x => { AM.months[x.month] = x; }); }
    });
  };
  setTimeout(amLoadMonths, 900);
})();

/* stopped coming? a running class with class days in the last two weeks of last month and no class taken */
function amQuiet(m){
  const prev = addMonths(m, -1), pe = prev + "-" + pad2(daysInMonth(prev)), from = amAddDays(pe, -13);
  const ms = m + "-01", held = k => k === "P" || k === "E" || k === "X" || k === "S";
  return DataService.getPlans().filter(p => DataService.getStudent(p.studentId) && p.status === "Active" && !p.endDate && (!p.startDate || p.startDate < from) && !AM.keep[m + "|" + p.id])
    .map(function(p){
      let due = 0, took = 0, abs = 0;
      for (let ds = from; ds <= pe; ds = amAddDays(ds, 1)) {
        if (!attPossible(p, ds)) continue; due++;
        const k = markOf(DataService.classAt(p.id, ds));
        if (held(k)) took++; else if (k === "A" || k === "L") abs++;
      }
      return { p: p, due: due, took: took, abs: abs };
    }).filter(x => x.due >= 3 && x.took === 0 && x.abs >= 2 && x.p.startDate < ms);
}
function amLastHeld(p){
  const held = DataService.getClasses({ planId: p.id }).filter(c => /^(P|E|X|S)$/.test(markOf(c) || "")).map(c => c.date).sort();
  return held.length ? held[held.length - 1] : "";
}
function amChip(ok, label, warn){ return '<span class="am-ck ' + (ok ? "ok" : warn ? "wn" : "no") + '">' + (ok ? "✓" : warn ? "!" : "✕") + " " + esc(label) + "</span>"; }
function amRow(p, why, btns){
  const st = DataService.getStudent(p.studentId) || {}, t = DataService.getTeacher(p.teacherId) || {};
  const days = (p.days || []).length ? p.days.map(d => String(d).slice(0, 2)).join(" ") : "no days";
  return '<div class="ms-row am-row" data-amid="' + esc(p.id) + '"><div class="ms-mid"><b>' + esc(st.name || p.studentId) + '</b><small>' +
    esc([t.name, p.course, days, p.time ? time12(p.time) : "no time"].filter(Boolean).join(" · ")) + '</small>' + (why ? '<span class="ms-why">' + why + '</span>' : "") + '</div>' +
    '<div class="am-acts">' + (btns || "") + '<button type="button" class="ap-ed" data-act="adm-msedit" data-id="' + esc(p.id) + '">Edit</button></div></div>';
}
function amNewChecks(p, m, ready){
  const c = AM.check[m] && AM.check[m][p.id];
  const parts = [amChip(!!DataService.getTeacher(p.teacherId), "Teacher"), amChip(!attNoDays(p), "Days"), amChip(!!p.time, "Time")];
  if (!c) parts.push('<span class="am-ck wt">… class sheet</span>');
  else {
    parts.push(amChip(c.sheet && c.sheetOn, c.sheet ? (c.sheetOn ? "Class sheet" : "Class sheet is off") : "No class sheet"));
    if (c.sheet) parts.push(c.calendar ? amChip(true, "Calendar") : !ready ? '<span class="am-ck wt">Calendar · made at set-up</span>' : amChip(false, "No calendar yet", true));
  }
  parts.push(p.setupNeeded ? '<span class="am-ck wt">Office: fee to set</span>' : amChip(true, "Fee"));
  return '<div class="am-cks">' + parts.join("") + '</div>' + (c && !c.sheet ? '<small class="am-hint">Class sheet → “Classes without a class sheet” → Create sheet.</small>' : "");
}
function amProblems(p, m){
  const c = AM.check[m] && AM.check[m][p.id];
  return !DataService.getTeacher(p.teacherId) || attNoDays(p) || !p.time || (c && (!c.sheet || !c.sheetOn));
}
async function amLoadCheck(m){
  const out = await ownRpc("month_check", { p: { month: m } });
  if (out && out.result === "success") { AM.check[m] = out.plans || {}; if (ADM_SETUP === m) admMonthSetup(m, true); }
}
admMonthSetup = function(m, again){
  ADM_SETUP = m;
  if (!again) { AM.check[m] = AM.check[m] || null; amLoadCheck(m); }
  const g = admSetupGroups(m), P = admPP(), ms = m + "-01", prev = addMonths(m, -1);
  const ready = admMonthsReady().indexOf(m) >= 0, done = AM.months && AM.months[m];
  const um = Logic.unmarked(prev), quiet = amQuiet(m).filter(x => g.ended.indexOf(x.p) < 0);
  const newBad = g.starting.filter(p => amProblems(p, m)).length;
  const changes = DataService.getPlans().filter(p => (p.teacherLog || []).some(x => x.until >= prev + "-01"));
  const sec = (title, note, list, row, cls, open) => list.length ? '<section class="ms-sec ' + (cls || "") + '"><div class="ms-h"><b>' + esc(title) + '</b><span>' + list.length + '</span></div>' +
    (note ? '<p class="ms-note">' + note + '</p>' : "") + list.map(row).join("") + '</section>' : "";
  const step = (ok, label) => '<span class="am-step ' + (ok ? "ok" : "todo") + '">' + (ok ? "✓" : "•") + " " + label + "</span>";
  const body = '<div class="ms am-wrap">' +
    (done ? '<p class="am-done">Set up ' + esc(fmtDate(String(done.at || "").slice(0, 10))) + (done.by ? " by " + esc(done.by) : "") + ' — you can check again any time.</p>' : "") +
    '<div class="am-steps">' + step(!um.count, um.count ? um.count + " unmarked in " + monthLabel(prev) : monthLabel(prev) + " marked") +
      step(!quiet.length, quiet.length ? quiet.length + " may have stopped" : "No one quiet") + step(true, g.ended.length + " left") +
      step(!newBad, g.starting.length + " new" + (newBad ? " · " + newBad + " to fix" : "")) + step(!g.fix.length, g.fix.length ? g.fix.length + " without days/time" : "Days and times set") + '</div>' +
    (um.count ? '<section class="ms-sec warn"><div class="ms-h"><b>Finish ' + esc(monthLabel(prev)) + ' first</b><span>' + um.count + '</span></div>' +
      '<p class="ms-note">' + um.count + ' class day' + (um.count === 1 ? "" : "s") + ' of ' + um.lines.length + ' student' + (um.lines.length === 1 ? "" : "s") + ' have no mark yet — fees and teacher pay use these marks.</p>' +
      '<button type="button" class="ax-pill primary am-go" data-act="am-unmarked" data-id="' + prev + '">Show the unmarked days</button></section>' : "") +
    sec("Stopped coming?", "No class taken in the last two weeks of " + esc(monthLabel(prev)) + ". If the student has left, tap <b>Left</b> — the last class day is the last class taken.",
      quiet, x => amRow(x.p, x.abs + " absent/leave · " + (x.due - x.abs) + " unmarked of " + x.due + " class days" + (amLastHeld(x.p) ? " · last class " + esc(fmtDate(amLastHeld(x.p))) : ""),
        '<button type="button" class="am-b danger" data-act="am-left" data-id="' + esc(x.p.id) + '">Left</button><button type="button" class="am-b" data-act="am-keep" data-id="' + esc(x.p.id) + '">Still studying</button>'), "quiet") +
    sec("Left — not in " + esc(monthLabel(m)), "They are not on the " + esc(monthLabel(m)) + " sheet and their class sheet is off. Undo brings one back.",
      g.ended, p => amRow(p, "Last class " + esc(p.endDate ? fmtDate(p.endDate) : "—") + (p.stopReason ? " · " + esc(p.stopReason) : ""),
        '<button type="button" class="am-b" data-act="am-undo" data-id="' + esc(p.id) + '">Undo</button>'), "left") +
    sec("New students", "Each needs a teacher, days, time and a class sheet. The calendar is made when you set up the month.",
      g.starting, p => amRow(p, "Starts " + esc(fmtDate(p.startDate || ms)), "") .replace('</div><div class="am-acts">', amNewChecks(p, m, ready) + '</div><div class="am-acts">'), "new") +
    sec("Teacher changed", "Marks before the change stay with the old teacher.", changes, p => {
      const x = (p.teacherLog || []).slice().sort((a, b) => a.until.localeCompare(b.until)).pop(), o = DataService.getTeacher(x.teacherId) || {}, t = DataService.getTeacher(p.teacherId) || {};
      return amRow(p, esc((o.name || x.teacherId) + " → " + (t.name || "—") + " from " + fmtDate(amAddDays(x.until, 1))), ""); }) +
    sec("Needs class days or time", "These cannot be marked well until the days and time are set.", g.fix, p => amRow(p, attNoDays(p) ? "No class days" : "No class time", ""), "warn") +
    sec("Stop during the month", "", g.stopping, p => amRow(p, "Last class " + esc(fmtDate(p.endDate)), ""), "left") +
    sec("Paused in " + esc(monthLabel(m)), "", g.paused, p => amRow(p, esc(P.list(p).filter(x => !x.until || x.until >= ms).map(x => fmtDate(x.from) + " – " + (x.until ? fmtDate(x.until) : "until restarted")).join(", ")), ""), "pz") +
    '<section class="ms-sec"><div class="ms-h"><b>All classes in ' + esc(monthLabel(m)) + '</b><span>' + g.running.length + '</span></div>' +
      '<details class="ms-all"><summary>Show the list</summary>' + g.running.map(p => amRow(p, "", "")).join("") + '</details></section>' +
    '<label class="ms-ok"><input type="checkbox" name="checked"' + (ready ? " checked" : "") + '> I checked who left and the new students</label>' +
  '</div>';
  openModal({ title: (ready ? "Check " : "Set up ") + monthLabel(m), wide: true, submitText: ready ? "Done" : "Set up " + monthLabel(m), noFocus: true, body: body,
    onSubmit: function(d){
      if (!d.checked) { toast("Tick the box after checking", "warn"); return false; }
      if (!ready) admSetReady(m);
      ADM_SETUP = "";
      if (m !== State.month) Actions["ax-setmonth"](m); else render();
      toast(ready ? monthLabel(m) + " checked" : monthLabel(m) + " is set up — every device sees it", "ok", 3500);
    } });
};
Object.assign(Actions, {
  "am-left": function(planId){
    const cur = DataService.getPlan(planId); if (!cur) return;
    const last = amLastHeld(cur) || amAddDays(ADM_SETUP + "-01", -1), end = cur.startDate && last < cur.startDate ? cur.startDate : last;
    cdxInactive(cur, end, "Left");
    toast((cdxStu(cur).name || cur.studentId) + " — left after " + fmtDate(end), "ok", 3500);
    if (ADM_SETUP) admMonthSetup(ADM_SETUP, true);
  },
  "am-keep": function(planId){ AM.keep[ADM_SETUP + "|" + planId] = 1; if (ADM_SETUP) admMonthSetup(ADM_SETUP, true); },
  "am-undo": function(planId){
    const cur = DataService.getPlan(planId); if (!cur) return;
    cdxActive(cur); toast((cdxStu(cur).name || cur.studentId) + " is active again", "ok");
    if (ADM_SETUP) admMonthSetup(ADM_SETUP, true);
  },
  "am-unmarked": function(month){
    ADM_SETUP = ""; closeModal();
    State.iatt.unmarked = true; State.iatt.tab = "sheet";
    if (month !== State.month) Actions["ax-setmonth"](month); else render();
  }
});
