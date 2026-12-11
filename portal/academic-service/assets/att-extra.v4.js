/* Academic Service engine — att-extra.v4.js. THE DEMO CLASS SHEET'S ATTENDANCE: NO MAKE-UPS FOR NOW, EXTRA CLASSES COUNT. 2026-12-11.
   Loaded by portal/demo/attendance/ after att-focus.v1.js, before att-touch.v4.js. Replaces att-extra.v3.js (styles: att-extra.v4.css).
   v4 = v3 +
   · THE SHEET'S TOTALS, each on its own: Attended (every class held, extra classes too) · Extra (of them) ·
     Abs-S (student absent) · Abs-T (teacher absent) · Sub · Leave · % · and last Class days — the month's class
     days without the leave days and holidays
   · SUB, from the marks: the note window shows only what a substitute class needs — the substitute teacher
     (with the finder), the class minutes and a note; not the marks, the links or the tags again
   · the picked day and its date: a soft glow instead of the thick ring and underline (att-extra.v4.css)
   · MAKE-UPS ARE OFF: no Make-ups tab, no "make-up for / make-up on" in the Note window, nothing links one day to
     another. (Make-up days already written stay in the records; nothing deletes them.)
   · EXTRA CLASSES COUNT AS THEY ARE: a class marked on a day with no class (a holiday, a day off, outside the
     plan) counts in Present and in %, like any class held; it has a thin dashed frame on the sheet.
     Absent counts the student-absent marks on class days, as marked.
   PUBLISHED FILES ARE IMMUTABLE — create att-extra.v5.js to change this. */
(function(){
  "use strict";
  if (typeof attSheet !== "function" || typeof DataService === "undefined") return;
  const HELD = { P: 1, S: 1, E: 1, X: 1 };

  /* the Note window: no make-up field */
  Object.keys(ATT_FIELDS).forEach(function(k){ const i = ATT_FIELDS[k].indexOf("makeup"); if (i >= 0) ATT_FIELDS[k].splice(i, 1); });

  /* a day the plan has a class on (the engine's own reading) */
  function classDay(pl, ds){ return attNoDays(pl) ? attPossible(pl, ds) : !!Logic.planDay(pl, ds); }

  /* the month's totals: every class held counts (extra classes too); A, T, L on class days */
  attTotals = function(pl, month){
    const t = { p: 0, a: 0, t: 0, l: 0, s: 0, h: 0, ex: 0, pct: null };
    DataService.getClasses({ planId: pl.id, month: month }).forEach(function(c){
      const k = markOf(c), cd = classDay(pl, c.date);
      if (HELD[k]) { if (!cd) t.ex++; if (k === "S") t.s++; else t.p++; return; }
      if (!cd) return;
      if (k === "A") t.a++; else if (k === "T") t.t++; else if (k === "L") t.l++;
    });
    t.h = t.p + t.s + t.a; t.pct = t.h ? Math.round((t.p + t.s) * 1000 / t.h) / 10 : null;
    return t;
  };

  /* the sheet: a dashed frame on an extra class */
  const sheet0 = attSheet;
  attSheet = function(){
    const h = sheet0.apply(this, arguments);
    if (h.indexOf('id="axGrid"') < 0) return h;
    const tpl = document.createElement("template"); tpl.innerHTML = h;
    const grid = tpl.content.getElementById("axGrid"); if (!grid) return h;
    const ths = grid.tHead && grid.tHead.rows[0] ? grid.tHead.rows[0].querySelectorAll("th.tot") : [];
    if (ths[0]) ths[0].title = "Classes held with the student there — extra classes too (a substitute class counts)";
    Array.prototype.forEach.call(grid.tBodies[0] ? grid.tBodies[0].rows : [], function(tr){
      const pl = DataService.getPlan(tr.dataset.pid); if (!pl) return;
      tr.querySelectorAll("td.dc[data-ds]").forEach(function(td){
        const c = DataService.classAt(pl.id, td.dataset.ds); if (!c || !HELD[markOf(c)] || classDay(pl, td.dataset.ds)) return;
        td.classList.add("axe-ex"); td.title = (td.title ? td.title + " · " : "") + "Extra class — counts in Present";
      });
    });
    totals(grid, arguments[0] || State.month);
    return tpl.innerHTML;
  };

  /* v4 · the totals, each on its own; Class days last */
  const COLS = [["att", "Att.", "Attended — every class held with the student there, extra classes too (a substitute class counts)"],
    ["ex", "Extra", "Of them, extra classes (on a day with no class)"], ["a", "Abs-S", "Student absent"], ["t", "Abs-T", "Teacher absent"],
    ["s", "Sub", "Substitute classes"], ["l", "Leave", "Student leave"], ["pct", "%", "Attendance this month"],
    ["days", "Days", "Class days this month — without the leave days and holidays"]];
  function classDays(pl, month){
    const n = daysInMonth(month); let d = 0, lv = 0;
    for (let i = 1; i <= n; i++) {
      const ds = month + "-" + pad2(i);
      if (Logic.isHoliday(ds) || (pl.startDate && ds < pl.startDate) || (pl.endDate && ds > pl.endDate) || !classDay(pl, ds)) continue;
      d++; if (markOf(DataService.classAt(pl.id, ds)) === "L") lv++;
    }
    return d - lv;
  }
  function totals(grid, month){
    const head = grid.tHead && grid.tHead.rows[0]; if (!head) return;
    const ths = head.querySelectorAll("th.tot"); if (!ths.length) return;
    const w = ths[0].style.width;
    ths.forEach(th => th.remove());
    COLS.forEach((c, i) => { const th = document.createElement("th"); th.className = "tot axt-" + c[0] + (i === 0 ? " first" : ""); th.style.width = w; th.style.minWidth = w;
      th.title = c[2]; th.textContent = c[1]; head.appendChild(th); });
    Array.prototype.forEach.call(grid.tBodies[0] ? grid.tBodies[0].rows : [], function(tr){
      const pl = DataService.getPlan(tr.dataset.pid); if (!pl) return;
      tr.querySelectorAll("td.tot").forEach(td => td.remove());
      const t = attTotals(pl, month), v = { att: t.p + t.s, ex: t.ex, a: t.a, t: t.t, s: t.s, l: t.l, days: classDays(pl, month) };
      COLS.forEach((c, i) => {
        const td = document.createElement("td"); td.className = "tot axt-" + c[0] + (i === 0 ? " first" : "");
        if (c[0] === "pct") { td.className += " k-pct" + (t.pct === null ? "" : t.pct >= 80 ? " good" : t.pct < 50 ? " bad" : ""); td.textContent = t.pct === null ? "–" : Math.round(t.pct) + "%"; }
        else td.textContent = c[0] === "att" || c[0] === "days" ? String(v[c[0]]) : (v[c[0]] || "");
        tr.appendChild(td);
      });
    });
    const ft = grid.tFoot && grid.tFoot.rows[0];
    if (ft) { const f = ft.querySelector("td.first"); let x = f && f.nextElementSibling; if (x && x.colSpan > 1) x.colSpan = COLS.length - 1; }
  }

  /* v4 · Sub from the marks: only what a substitute class needs */
  if (typeof attNote === "function") {
    const note0 = attNote;
    attNote = function(planId, ds, preset){
      const out = note0.apply(this, arguments);
      if (preset === "S") setTimeout(function(){
        const m = document.querySelector("#mScrim .modal.axn") || document.querySelector("#mScrim .modal"); if (!m) return;
        const k = m.querySelector('select[name="k"]'); if (!k || k.value !== "S") return;
        m.classList.add("axs-only");
        const bd = m.querySelector(".modal-bd");
        if (bd && !bd.querySelector(".axs-h")) { const h = document.createElement("div"); h.className = "axs-h"; h.innerHTML = '<i>Sub</i><span>Substitute class — choose who takes it</span>'; bd.insertBefore(h, bd.firstChild); }
        const hideTags = () => { const tg = m.querySelector("details.axn-tags"); if (tg && tg.closest(".field")) tg.closest(".field").classList.add("axs-hide"); };
        hideTags(); setTimeout(hideTags, 80); setTimeout(hideTags, 400);
      }, 0);
      return out;
    };
  }

  /* no Make-ups tab */
  if (typeof attTabs === "function") {
    const tabs0 = attTabs;
    attTabs = function(){
      const h = tabs0.apply(this, arguments);
      return h.replace(/<button[^>]*data-id="makeups"[^>]*>[\s\S]*?<\/button>/, "");
    };
  }
  if (State.iatt && State.iatt.tab === "makeups") State.iatt.tab = "sheet";
  const render0 = typeof render === "function" ? render : null;
  if (render0) render = function(){ if (State.iatt && State.iatt.tab === "makeups") State.iatt.tab = "sheet"; return render0.apply(this, arguments); };
  window.AXE = { classDay: classDay };
})();
