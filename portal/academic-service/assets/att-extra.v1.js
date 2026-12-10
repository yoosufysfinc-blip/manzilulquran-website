"use strict";
/* Academic Service engine — att-extra.v1.js. THE DEMO CLASS SHEET'S ATTENDANCE: MISSED CLASSES, MAKE-UPS, EXTRA CLASSES. 2026-12-10.
   Loaded by portal/demo/attendance/ after att-focus.v1.js, before att-touch.v3.js.
   · a class marked on a day with no class (a holiday, or a day that is not one of the class days) is a MAKE-UP when a
     class was missed before it, or an EXTRA class when nothing is owed
   · missed = the teacher's first (teacher absent, rescheduled), then the student's (absent, leave), in this month or the
     last; the oldest missed day is made up first; a missed day that was given this day as its make-up day goes first
   · the make-up is written into the class ("Make-up for" that day), so it stays put; a missed day can keep a make-up day
     (the student's absences and leaves too)
   · the sheet: a make-up has a gold frame, an extra class a dashed gold frame, a missed day that was made up a gold dot;
     Present counts the make-ups, Absent stays as marked, % leaves out absences that were made up; two more totals:
     Made up and Extra
   · Make-ups tab: one plain list — what is owed (teacher first, then student) with its day, Held; then what was made up
     and the extra classes
   · reports: Made up and Extra in the student and teacher reports, the frames in the day-by-day calendar
   No money here — fees and pay are worked out elsewhere.
   Only for the demo (prefix clsdemo_); nothing changes for any other page.
   PUBLISHED FILES ARE IMMUTABLE — create att-extra.v2.js to change this. */
(function(){
  if (typeof OWN === "undefined" || OWN.px !== "clsdemo_") return;
  const HELD = { P: 1, S: 1, E: 1, X: 1 }, MT = { T: 1, R: 1 }, MS = { A: 1, L: 1 };
  const isMiss = k => !!(MT[k] || MS[k]);
  const WHY = { T: "Teacher absent", R: "Rescheduled", A: "Student absent", L: "Leave" };
  const day = ds => DOW[parseYMD(ds).getDay()] + " " + fmtDate(ds);
  if (ATT_FIELDS.A.indexOf("makeup") < 0) ATT_FIELDS.A.push("makeup");      /* a missed day keeps its make-up day */
  if (ATT_FIELDS.L.indexOf("makeup") < 0) ATT_FIELDS.L.push("makeup");

  function classDay(pl, ds){ return attNoDays(pl) ? attPossible(pl, ds) : !!Logic.planDay(pl, ds); }

  /* ---- the links of one class: which missed day each make-up is for ---- */
  const MEMO = { m: {} };
  const forget = () => { MEMO.m = {}; };
  function links(pl){
    const hit = MEMO.m[pl.id]; if (hit) return hit;
    const recs = DataService.getClasses({ planId: pl.id }).slice().sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
    const by = {}; recs.forEach(c => { by[c.date] = c; });
    const held = recs.filter(c => HELD[markOf(c)]), miss = recs.filter(c => isMiss(markOf(c)) && classDay(pl, c.date));
    const made = {}, rec = {};
    const tie = (m, h) => { made[m] = h; rec[h] = m; };
    /* written links first: the class's "Make-up for", then the missed day's make-up day */
    held.forEach(h => { const m = h.makeup && by[h.makeup]; if (m && isMiss(markOf(m)) && classDay(pl, m.date) && !made[m.date] && !rec[h.date]) tie(m.date, h.date); });
    miss.forEach(m => { if (made[m.date] || !m.makeup) return; const h = by[m.makeup]; if (h && HELD[markOf(h)] && !rec[h.date]) tie(m.date, h.date); });
    /* a class on a day with no class and no link: the oldest day still owed */
    held.forEach(h => {
      if (rec[h.date] || classDay(pl, h.date)) return;
      const pick = owed(h.date, miss, made);
      if (pick) tie(pick.date, h.date);
    });
    return (MEMO.m[pl.id] = { made: made, rec: rec, by: by, miss: miss });
  }
  function owed(ds, miss, made){
    const lo = addMonths(monthOf(ds), -1) + "-01";
    const open = miss.filter(m => !made[m.date] && m.date < ds && m.date >= lo);
    return open.find(m => m.makeup === ds) || open.find(m => MT[markOf(m)]) || open.find(m => MS[markOf(m)]) || null;
  }
  /* what a day is: "rc" a make-up · "ex" an extra class · "mu" a missed day that was made up */
  function kind(pl, ds){
    const L = links(pl), c = L.by[ds]; if (!c) return "";
    const k = markOf(c);
    if (HELD[k] && !classDay(pl, ds)) return L.rec[ds] ? "rc" : "ex";
    if (isMiss(k) && classDay(pl, ds) && L.made[ds]) return "mu";
    return "";
  }
  window.AXE = { kind: kind, links: links, classDay: classDay, forget: forget };

  /* ---- a class marked on a day with no class: written as the make-up for the oldest day owed ---- */
  const write0 = attWrite;
  attWrite = function(list, label, noUndo){
    forget();
    if (Array.isArray(list) && label !== "note" && label !== "clear") {
      const more = [];
      list = list.map(function(it){
        if (!it || it.k !== "P" || (it.extra && it.extra.makeup)) return it;
        const pl = DataService.getPlan(it.planId); if (!pl || classDay(pl, it.ds)) return it;
        const cur = DataService.classAt(it.planId, it.ds);
        if (cur && HELD[markOf(cur)]) return it;                 /* a class is already there: it stays what it is */
        const L = links(pl), pick = owed(it.ds, L.miss, L.made);
        if (!pick) return it;                                    /* nothing owed: an extra class */
        if (MT[markOf(pick)] && !pick.makeup) more.push({ planId: it.planId, ds: pick.date, k: markOf(pick), extra: { makeup: it.ds } });
        return Object.assign({}, it, { extra: Object.assign({}, it.extra || {}, { makeup: pick.date }) });
      });
      list = list.concat(more);
    }
    const out = write0.call(this, list, label, noUndo);
    forget();
    return out;
  };
  const restore0 = attRestore;
  attRestore = function(){ forget(); const out = restore0.apply(this, arguments); forget(); return out; };
  const paint0 = attPaint;
  attPaint = function(){ forget(); return paint0.apply(this, arguments); };

  /* ---- totals ---- */
  attTotals = function(pl, month){
    const t = { p: 0, a: 0, t: 0, l: 0, s: 0, h: 0, rc: 0, ex: 0, mu: 0, ua: 0, pct: null };
    const L = links(pl);
    DataService.getClasses({ planId: pl.id, month: month }).forEach(function(c){
      const k = markOf(c), cd = classDay(pl, c.date);
      if (HELD[k]) {
        if (!cd) { if (L.rec[c.date]) t.rc++; else { t.ex++; return; } }
        if (k === "S") t.s++; else t.p++;
        return;
      }
      if (!cd) return;                                          /* a missed mark on a day with no class means nothing */
      const made = !!L.made[c.date];
      if (made && isMiss(k)) t.mu++;
      if (k === "A") { t.a++; if (!made) t.ua++; }
      else if (k === "T") t.t++;
      else if (k === "L") t.l++;
    });
    t.h = t.p + t.s + t.ua;
    t.pct = t.h ? Math.round((t.p + t.s) * 1000 / t.h) / 10 : null;
    return t;
  };

  /* ---- the sheet: the frames, the dot, two more totals ---- */
  const sheet0 = attSheet;
  attSheet = function(month, rows){
    const h = sheet0.apply(this, arguments);
    if (h.indexOf('id="axGrid"') < 0) return h;
    const tpl = document.createElement("template"); tpl.innerHTML = h;
    const grid = tpl.content.getElementById("axGrid"); if (!grid) return h;
    const hr = grid.tHead && grid.tHead.rows[0], ths = hr ? hr.querySelectorAll("th.tot") : [];
    const last = ths[ths.length - 1];
    if (last) {
      const w = last.style.width;
      last.insertAdjacentHTML("afterend", '<th class="tot axe-th" style="width:' + w + ';min-width:' + w + '" title="Make-up classes given this month (on a holiday or a free day)">Made up</th>' +
        '<th class="tot axe-th" style="width:' + w + ';min-width:' + w + '" title="Extra classes this month (nothing was owed)">Extra</th>');
    }
    Array.prototype.forEach.call(grid.tBodies[0] ? grid.tBodies[0].rows : [], function(tr){
      const pl = DataService.getPlan(tr.dataset.pid); if (!pl) return;
      const tt = attTotals(pl, month), L = links(pl);
      tr.querySelectorAll("td.dc").forEach(function(td){
        const ds = td.dataset.ds, kd = L.by[ds] ? kind(pl, ds) : ""; if (!kd) return;
        td.classList.add("axe-" + kd);
        const tip = kd === "rc" ? "Make-up for " + day(L.rec[ds]) : kd === "ex" ? "Extra class" : "Made up on " + day(L.made[ds]);
        td.title = (td.title ? td.title + " · " : "") + tip;
      });
      const pct = tr.querySelector("td.tot.k-pct");
      if (pct) pct.insertAdjacentHTML("afterend", '<td class="tot axe-n' + (tt.rc ? " on" : "") + '">' + (tt.rc || "") + '</td><td class="tot axe-n x' + (tt.ex ? " on" : "") + '">' + (tt.ex || "") + '</td>');
    });
    const fr = grid.tFoot && grid.tFoot.rows[0];
    if (fr && fr.cells.length) { const c = fr.cells[fr.cells.length - 1]; if (c.colSpan > 1) c.colSpan = c.colSpan + 2; }
    return tpl.innerHTML;
  };

  /* ---- Make-ups: one plain list ---- */
  attMakeups = function(month){
    const months = [addMonths(month, -1), month], td = today(), out = [];
    Logic.sheetPlans(month).forEach(function(pl){
      const L = links(pl);
      L.miss.forEach(function(c){
        if (months.indexOf(monthOf(c.date)) < 0) return;
        const k = markOf(c), done = L.made[c.date] ? L.by[L.made[c.date]] : null;
        const state = done ? "done" : !c.makeup ? (MT[k] ? "nodate" : "owed") : c.makeup < td ? "overdue" : "planned";
        out.push({ c: c, pl: pl, k: k, state: state, done: done });
      });
    });
    return out.sort((a, b) => (MT[a.k] ? 0 : 1) - (MT[b.k] ? 0 : 1) || String(a.c.date).localeCompare(String(b.c.date)));
  };
  function extras(month){
    const out = [];
    Logic.sheetPlans(month).forEach(function(pl){
      const L = links(pl);
      Object.keys(L.by).forEach(function(ds){ if (monthOf(ds) === month && kind(pl, ds) === "ex") out.push({ pl: pl, ds: ds, c: L.by[ds] }); });
    });
    return out.sort((a, b) => a.ds.localeCompare(b.ds));
  }
  attMakeupsHtml = function(month){
    const f = State.iatt, q = (f.q || "").toLowerCase().trim(), td = today();
    const keep = function(pl, c){
      if (f.teacher && (c ? c.teacherId : "") !== f.teacher && pl.teacherId !== f.teacher) return false;
      const st = DataService.getStudent(pl.studentId) || {};
      return !q || (String(st.name || "") + " " + (pl.course || "")).toLowerCase().indexOf(q) >= 0;
    };
    const all = attMakeups(month).filter(x => keep(x.pl, x.c)), ex = extras(month).filter(x => keep(x.pl, x.c));
    const open = all.filter(x => x.state !== "done"), done = all.filter(x => x.state === "done");
    const who = (pl, c) => { const st = DataService.getStudent(pl.studentId) || {}, t = DataService.getTeacher((c && c.teacherId) || pl.teacherId) || {}; return { name: st.name || pl.studentId, teacher: t.name || "—" }; };
    let h = '<div class="ax-h">Make-ups</div><div class="ax-sub">Classes missed in ' + esc(monthShort(addMonths(month, -1))) + ' and ' + esc(monthShort(month)) +
      ' — the teacher\'s first, then the student\'s. A class marked on a holiday or a free day is counted as the make-up by itself.</div>';
    if (!all.length && !ex.length) return '<div class="ax-scroll pad axe-tab" id="axScroll">' + h + '<div class="ax-empty"><h2>Nothing owed</h2><p>No missed classes in these two months.</p></div></div>';
    let i = 0;
    const row = function(x){
      const w = who(x.pl, x.c), late = x.state === "overdue";
      return '<div class="axe-r' + (late ? " late" : "") + '" style="--i:' + Math.min(i++, 16) + '">' +
        '<i class="axe-k ' + (MT[x.k] ? "t" : "s") + '" aria-hidden="true"></i>' +
        '<div class="axe-i"><b>' + esc(w.name) + '</b><small>' + esc(WHY[x.k] + " · " + day(x.c.date) + " · " + w.teacher) + '</small></div>' +
        '<label class="axe-d' + (x.c.makeup ? " on" : "") + '"><input type="date" data-axe="date" data-id="' + esc(x.pl.id) + '" data-ds="' + x.c.date + '" value="' + esc(x.c.makeup || "") +
          '" min="' + x.c.date + '" aria-label="Make-up day"><span>' + esc(x.c.makeup ? (late ? "Was " : "") + day(x.c.makeup) : "Set day") + '</span></label>' +
        '<button type="button" class="axe-h" data-axe="held" data-id="' + esc(x.pl.id) + '" data-ds="' + x.c.date + '"' + (x.c.makeup && x.c.makeup <= td ? "" : " disabled") +
          ' title="' + esc(x.c.makeup ? "The make-up on " + day(x.c.makeup) + " was held" : "Set the make-up day first") + '">Held</button></div>';
    };
    h += '<div class="axe-list">';
    if (open.length) h += '<div class="axe-g">Owed · ' + open.length + '</div>' + open.map(row).join("");
    if (done.length) h += '<div class="axe-g">Made up · ' + done.length + '</div>' + done.map(function(x){
      const w = who(x.pl, x.c);
      return '<div class="axe-r done" style="--i:' + Math.min(i++, 16) + '"><i class="axe-k ok" aria-hidden="true"></i><div class="axe-i"><b>' + esc(w.name) + '</b><small>' +
        esc(WHY[x.k] + " · " + day(x.c.date)) + '</small></div><span class="axe-ok">↻ ' + esc(day(x.done.date)) + '</span></div>';
    }).join("");
    if (ex.length) h += '<div class="axe-g">Extra classes · ' + ex.length + '</div>' + ex.map(function(x){
      const w = who(x.pl, x.c), hol = Logic.isHoliday(x.ds);
      return '<div class="axe-r ex" style="--i:' + Math.min(i++, 16) + '"><i class="axe-k x" aria-hidden="true"></i><div class="axe-i"><b>' + esc(w.name) + '</b><small>' +
        esc((hol ? hol.name : "Not a class day") + " · " + w.teacher) + '</small></div><span class="axe-ok x">+ ' + esc(day(x.ds)) + '</span></div>';
    }).join("");
    return '<div class="ax-scroll pad axe-tab" id="axScroll">' + h + '</div></div>';
  };
  document.addEventListener("change", function(e){
    const inp = e.target.closest && e.target.closest('[data-axe="date"]'); if (!inp) return;
    const pid = inp.dataset.id, ds = inp.dataset.ds, v = inp.value || "", c = DataService.classAt(pid, ds); if (!c) return;
    if (!attCanEdit(monthOf(ds))) { render(); return; }
    attWrite([{ planId: pid, ds: ds, k: markOf(c), extra: { makeup: v } }], "make-up day");
    toast(v ? "Make-up day: " + day(v) : "Make-up day cleared", "ok", 1800);
    render();
  });
  document.addEventListener("click", function(e){
    const b = e.target.closest && e.target.closest('[data-axe="held"]'); if (!b || b.disabled) return;
    const pid = b.dataset.id, c = DataService.classAt(pid, b.dataset.ds); if (!c || !c.makeup) return;
    const ds = c.makeup; if (!attCanEdit(monthOf(ds))) return;
    const cur = DataService.classAt(pid, ds);
    if (cur && HELD[markOf(cur)]) attWrite([{ planId: pid, ds: ds, k: markOf(cur), extra: { makeup: c.date } }], "make-up");
    else attWrite([{ planId: pid, ds: ds, k: "P", extra: { makeup: c.date } }], "make-up");
    toast("Made up on " + day(ds), "ok", 1800);
    render();
  });

  /* ---- reports: Made up and Extra ---- */
  const REP_CSS = '<style>.mk.axe-rc{box-shadow:inset 0 0 0 2px #B98A1E}.mk.axe-ex{outline:2px dashed #B98A1E;outline-offset:-2px}.mk.axe-mu{position:relative}' +
    '.mk.axe-mu::after{content:"";position:absolute;right:-3px;bottom:-3px;width:7px;height:7px;border-radius:50%;background:#B98A1E}' +
    '.kpi.g b{color:#9A7012}</style>';
  const LEG = '<div class="lg"><span><span class="mk m-P axe-rc">✓</span> Make-up class (on a holiday or a free day)</span><span><span class="mk m-P axe-ex">✓</span> Extra class</span>' +
    '<span><span class="mk m-T axe-mu">✕t</span> Missed day that was made up</span></div>';
  attStudentReport = function(planId, month){
    const pl = DataService.getPlan(planId); if (!pl) return;
    const st = DataService.getStudent(pl.studentId) || {}, t = DataService.getTeacher(pl.teacherId) || {}, tt = attTotals(pl, month);
    const rows = DataService.getClasses({ planId: pl.id, month: month, notes: true });
    const n = daysInMonth(month), first = (parseYMD(month + "-01").getDay() + 6) % 7;
    let cal = '<table class="cal"><tr>' + ATT_WEEK.map(d => '<th>' + d + '</th>').join("") + '</tr><tr>';
    for (let i = 0; i < first; i++) cal += '<td class="x"></td>';
    for (let d = 1; d <= n; d++) {
      const ds = month + "-" + pad2(d), c = DataService.classAt(pl.id, ds), k = markOf(c), hol = Logic.isHoliday(ds), kd = c ? kind(pl, ds) : "";
      if ((first + d - 1) % 7 === 0 && d > 1) cal += '</tr><tr>';
      cal += '<td' + (!attPossible(pl, ds) && !k ? ' class="x"' : "") + '><div class="d">' + d + (hol ? " · " + esc(hol.name) : "") + '</div>' +
        (k ? '<span class="mk m-' + k + (kd ? " axe-" + kd : "") + '">' + esc(k === "N" ? "✎" : attSym(k)) + '</span>' : "") + '</td>';
    }
    const tail = (7 - (first + n) % 7) % 7; for (let i = 0; i < tail; i++) cal += '<td class="x"></td>';
    cal += '</tr></table>';
    const notes = rows.filter(c => attNoteLine(c)).sort((a, b) => a.date.localeCompare(b.date));
    const res = rows.filter(c => c.activity === "Exam" || c.activity === "Test");
    const L = links(pl), mups = Object.keys(L.rec).filter(ds => monthOf(ds) === month && kind(pl, ds) === "rc").sort();
    attReportWindow("Attendance report · " + monthLabel(month), REP_CSS +
      '<div class="meta"><div><b>Student</b>' + esc(st.name || pl.studentId) + ' (' + esc(pl.studentId) + ')</div><div><b>Month</b>' + esc(monthLabel(month)) + '</div>' +
        '<div><b>Course</b>' + esc(pl.course || "—") + '</div><div><b>Teacher</b>' + esc(t.name || "—") + '</div>' +
        '<div><b>Class days</b>' + esc((pl.days || []).join(", ") || "—") + '</div><div><b>Time</b>' + esc(pl.time ? time12(pl.time) + " (IST)" : "—") + '</div></div>' +
      '<div class="kpis">' + [[tt.p, "Present"], [tt.s, "With substitute"], [tt.a, "Absent"], [tt.l, "Leave"], [tt.t, "Teacher absent"], [tt.rc, "Made up", "g"], [tt.ex, "Extra", "g"],
        [tt.pct === null ? "—" : tt.pct + "%", "Attendance"]].map(k => '<div class="kpi' + (k[2] ? " " + k[2] : "") + '"><b>' + k[0] + '</b><span>' + k[1] + '</span></div>').join("") + '</div>' +
      '<h2>Day by day</h2>' + cal + ATT_LEGEND + LEG +
      (mups.length ? '<h2>Make-ups</h2><table><tr><th>Make-up class</th><th>For the missed day</th></tr>' + mups.map(ds => '<tr><td>' + esc(day(ds)) + '</td><td>' + esc(day(L.rec[ds]) + " · " + WHY[markOf(L.by[L.rec[ds]])]) + '</td></tr>').join("") + '</table>' : "") +
      (res.length ? '<h2>Exams and tests</h2><table><tr><th>Date</th><th>Kind</th><th>Portion</th><th>Result</th></tr>' + res.map(c => '<tr><td>' + esc(fmtDate(c.date)) + '</td><td>' + esc(c.activity) + '</td><td>' + esc(c.portion || "—") + '</td><td><b>' + esc(c.result || "—") + '</b></td></tr>').join("") + '</table>' : "") +
      (notes.length ? '<h2>Notes</h2><table>' + notes.map(c => '<tr><td style="width:90px">' + esc(fmtDate(c.date)) + '</td><td>' + esc(attNoteLine(c)) + '</td></tr>').join("") + '</table>' : ""));
  };
  attTeacherReport = function(teacherId, month){
    const t = DataService.getTeacher(teacherId); if (!t) return;
    const own = DataService.getClasses({ month: month }).filter(c => c.teacherId === teacherId);
    const planIds = {}; own.forEach(c => planIds[c.planId] = 1);
    Logic.sheetPlans(month).filter(p => p.teacherId === teacherId).forEach(p => planIds[p.id] = 1);
    const lines = Object.keys(planIds).map(function(pid){
      const pl = DataService.getPlan(pid); if (!pl) return null;
      const st = DataService.getStudent(pl.studentId) || {};
      const L = { p: 0, a: 0, l: 0, t: 0, s: 0, rc: 0, ex: 0, ua: 0 };
      own.filter(c => c.planId === pid).forEach(function(c){
        const k = markOf(c), kd = kind(pl, c.date), cd = classDay(pl, c.date);
        if (HELD[k]) { if (kd === "ex") { L.ex++; return; } if (kd === "rc") L.rc++; if (k === "S") L.s++; else L.p++; return; }
        if (!cd) return;
        if (k === "A") { L.a++; if (kd !== "mu") L.ua++; } else if (k === "L") L.l++; else if (k === "T") L.t++;
      });
      const h = L.p + L.ua;
      return Object.assign(L, { name: st.name || pl.studentId, course: pl.course || "", days: (pl.days || []).join(" "), pct: h ? Math.round(L.p * 1000 / h) / 10 : null });
    }).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name));
    const subs = DataService.getClasses({ month: month }).filter(c => c.status === "Substitute" && c.takenBy === teacherId);
    const sum = k => lines.reduce((x, L) => x + L[k], 0);
    attReportWindow("Teacher attendance report · " + monthLabel(month), REP_CSS +
      '<div class="meta"><div><b>Teacher</b>' + esc(t.name) + ' (' + esc(t.id) + ')</div><div><b>Month</b>' + esc(monthLabel(month)) + '</div></div>' +
      '<div class="kpis">' + [[lines.length, "Students"], [sum("p"), "Classes taken"], [sum("rc"), "Of them make-ups", "g"], [sum("ex"), "Extra classes", "g"],
        [sum("a") + sum("l"), "Student absent / leave"], [sum("t"), "Teacher absent"], [sum("s"), "Taken by a substitute"], [subs.length, "Substitute classes for others"]]
        .map(k => '<div class="kpi' + (k[2] ? " " + k[2] : "") + '"><b>' + k[0] + '</b><span>' + k[1] + '</span></div>').join("") + '</div>' +
      '<h2>Students</h2><table><tr><th>Student</th><th>Course</th><th>Days</th><th class="n">Present</th><th class="n">Made up</th><th class="n">Extra</th><th class="n">Absent</th><th class="n">Leave</th><th class="n">Teacher absent</th><th class="n">Substitute</th><th class="n">Attend %</th></tr>' +
        lines.map(L => '<tr><td><b>' + esc(L.name) + '</b></td><td>' + esc(L.course) + '</td><td>' + esc(L.days || "—") + '</td><td class="n">' + L.p + '</td><td class="n">' + (L.rc || "") + '</td><td class="n">' + (L.ex || "") +
          '</td><td class="n">' + L.a + '</td><td class="n">' + L.l + '</td><td class="n">' + L.t + '</td><td class="n">' + L.s + '</td><td class="n">' + (L.pct === null ? "—" : L.pct + "%") + '</td></tr>').join("") + '</table>' +
      (subs.length ? '<h2>Classes taken as a substitute</h2><table><tr><th>Date</th><th>Student</th><th>Usual teacher</th></tr>' + subs.sort((a, b) => a.date.localeCompare(b.date)).map(function(c){
        const st = DataService.getStudent(c.studentId) || {}, reg = DataService.getTeacher(c.teacherId) || {};
        return '<tr><td>' + esc(fmtDate(c.date)) + '</td><td>' + esc(st.name || c.studentId) + '</td><td>' + esc(reg.name || "—") + '</td></tr>'; }).join("") + '</table>' : ""));
  };
})();
