"use strict";
/* Academic Service engine — att-phase1.v1.js. THE DEMO CLASS SHEET'S ATTENDANCE · PHASE 1. 2026-12-15.
   Loaded by portal/demo/attendance/ after att-batch.v2.js. Needs clsdemo-phase1-v1.sql. Only for the demo (prefix clsdemo_).
   · INACTIVE TEACHER: a class whose teacher is inactive takes no mark from the teacher's inactive day on (only Sub, or
     clearing a mark) — "Give this class a new teacher first". The teacher's name on the sheet says "(inactive)".
   · STUDENT ABSENT + COVER: an absent day on which the cover teacher still came (they ticked Class done) has a small
     corner mark and says "cover teacher came" — the student stays absent; counting it as a Sub for the cover
     teacher is the admin's choice, in Cover classes.
   · HOLIDAYS THAT KEEP SOME CLASSES: a holiday (class sheet → Settings → Holidays) may keep some classes running
     (holiday.except). Those classes are class days as usual — the sheet, Today, the unmarked count and the totals —
     every other class has the holiday.
   PUBLISHED FILES ARE IMMUTABLE — create att-phase1.v2.js to change this. */
(function(){
  if (typeof OWN === "undefined" || OWN.px !== "clsdemo_" || typeof attSheet !== "function" || typeof DataService === "undefined") return;

  /* ---------------- holidays with kept classes ----------------
     The engine asks Logic.isHoliday(day) without the class. Two hints say which class it is about:
     · a call made for one class (Logic.planDay, attPossible, attTotals) holds it while it runs
     · DataService.classAt(class, day) just before Logic.isHoliday(day) — used once, for that day only */
  let HOLD = null, ONE = null;
  const DAY = "__day__";                     /* Today's own question about the day: open when a class is kept */
  const kept = (h, pid) => !!(h && pid && Array.isArray(h.except) && h.except.indexOf(pid) >= 0);
  const isHol0 = Logic.isHoliday.bind(Logic);
  Logic.isHoliday = function(date){
    const h = isHol0(date);
    let pid = HOLD;
    if (ONE && ONE.ds === date) { if (!HOLD || HOLD === DAY) pid = ONE.pid; ONE = null; }   /* a call for one class wins */
    if (!h) return h;
    if (pid === DAY) return Array.isArray(h.except) && h.except.length ? null : h;
    if (kept(h, pid)) return null;
    return h;
  };
  const classAt0 = DataService.classAt;
  DataService.classAt = function(planId, date){ ONE = { pid: planId, ds: date }; return classAt0.apply(this, arguments); };
  const hold = fn => function(pl){ const was = HOLD; HOLD = (pl && pl.id) || HOLD; try { return fn.apply(this, arguments); } finally { HOLD = was; } };
  /* a class whose teacher is inactive has no class day after that day (nothing to mark, nothing "unmarked") */
  const planDay0 = Logic.planDay;
  Logic.planDay = hold(function(pl, ds){ return offTeacher(pl, ds) ? false : planDay0.apply(this, arguments); });
  if (typeof attPossible === "function") { const pos0 = attPossible; attPossible = hold(function(pl, ds){ return offTeacher(pl, ds) ? false : pos0.apply(this, arguments); }); }
  if (typeof attTotals === "function") attTotals = hold(attTotals);
  if (typeof attStudentReport === "function") { const r0 = attStudentReport; attStudentReport = function(planId){ const was = HOLD; HOLD = planId; try { return r0.apply(this, arguments); } finally { HOLD = was; } }; }
  /* the sheet: a column stays a holiday; the cells of a kept class do not */
  const sheet0 = attSheet;
  attSheet = function(){ HOLD = null; ONE = null; const h = sheet0.apply(this, arguments); ONE = null; return decorate(h); };
  /* Today on a holiday that keeps some classes: the day is open, each class asks for itself (attPossible) */
  if (typeof attToday === "function") {
    const today0 = attToday;
    attToday = function(){
      const ds = (State.iatt && State.iatt.date) || today(), h = isHol0(ds);
      if (!h || !Array.isArray(h.except) || !h.except.length) return today0.apply(this, arguments);
      const was = HOLD; HOLD = DAY; ONE = null;
      let out; try { out = today0.apply(this, arguments); } finally { HOLD = was; }
      return out.replace(/(<\/div>)(<div class="ax-(?:progress|empty)")/, '$1<div class="p1-holnote">Holiday · ' + esc(h.name || "") + ' — only the classes kept for this day</div>$2');
    };
  }

  /* ---------------- inactive teacher: no marks after the inactive day ---------------- */
  function offTeacher(pl, ds){
    const t = pl && DataService.getTeacher(pl.teacherId);
    if (!t || (t.status || "Active") === "Active") return null;
    const from = t.inactiveAt || "";
    return !from || ds >= from ? t : null;
  }
  if (typeof attWrite === "function") {
    const write0 = attWrite;
    attWrite = function(list, label, noUndo){
      const blocked = [];
      const ok = (list || []).filter(function(it){
        if (!it || !it.k || it.k === "S") return true;
        const pl = DataService.getPlan(it.planId), t = offTeacher(pl, it.ds);
        if (t) { blocked.push({ t: t, pl: pl }); return false; }
        return true;
      });
      if (blocked.length) {
        const b = blocked[0], st = DataService.getStudent(b.pl.studentId) || {};
        toast((b.t.name || "The teacher") + " is inactive" + (b.t.inactiveAt ? " from " + fmtDate(b.t.inactiveAt) : "") + " — give " + (st.name ? st.name.split(" ")[0] + "'s" : "this") +
          " class a new teacher first (class sheet → the student → Teacher). Only Sub can be marked.", "warn", 6500);
      }
      if (!ok.length) return 0;
      return write0.call(this, ok, label, noUndo);
    };
  }
  if (typeof attRows === "function") {
    const rows0 = attRows;
    attRows = function(month){
      const R = rows0.apply(this, arguments);
      (R.rows || []).forEach(r => { const t = DataService.getTeacher(r.pl.teacherId); if (t && (t.status || "Active") !== "Active") r.teacher = (t.name || "—") + " (inactive)"; });
      return R;
    };
  }

  /* ---------------- the sheet's marks: absent + cover came · inactive-teacher days ---------------- */
  function decorate(h){
    if (h.indexOf('id="axGrid"') < 0) return h;
    const tpl = document.createElement("template"); tpl.innerHTML = h;
    const grid = tpl.content.getElementById("axGrid"); if (!grid || !grid.tBodies[0]) return h;
    Array.prototype.forEach.call(grid.tBodies[0].rows, function(tr){
      const pl = DataService.getPlan(tr.dataset.pid); if (!pl) return;
      tr.querySelectorAll("td.dc[data-ds]").forEach(function(td){
        const ds = td.dataset.ds, c = classAt0.call(DataService, pl.id, ds);
        if (c && markOf(c) === "A" && c.coverBy) {
          const who = DataService.getTeacher(c.coverBy);
          td.classList.add("p1-cov"); td.title = (td.title ? td.title + " · " : "") + "Cover teacher came" + (who ? " (" + who.name + ")" : "") + (c.coverCount ? " · counted as Sub" : "");
        }
        if (offTeacher(pl, ds) && !(c && markOf(c))) { td.classList.add("p1-toff"); td.classList.remove("um"); td.title = "No teacher from " + fmtDate((DataService.getTeacher(pl.teacherId) || {}).inactiveAt || ds) + " — give this class a new teacher"; }
      });
    });
    return tpl.innerHTML;
  }

  const st = document.createElement("style");
  st.textContent = ".p1-cov{position:relative}.p1-cov::after{content:'';position:absolute;right:2px;bottom:2px;width:7px;height:7px;border-radius:50%;background:#7cc8ff;box-shadow:0 0 0 1.5px rgba(0,0,0,.35)}" +
    ".p1-toff{background-image:repeating-linear-gradient(135deg,rgba(255,170,165,.10) 0 4px,transparent 4px 8px)}" +
    ".p1-holnote{margin:8px 2px 10px;padding:8px 11px;border-radius:11px;font-size:12.5px;font-weight:700;color:#f6cf9a;background:rgba(246,207,154,.08);border:1px dashed rgba(246,207,154,.35)}";
  document.head.appendChild(st);
})();
