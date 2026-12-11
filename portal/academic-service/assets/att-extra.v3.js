/* Academic Service engine — att-extra.v3.js. THE DEMO CLASS SHEET'S ATTENDANCE: NO MAKE-UPS FOR NOW, EXTRA CLASSES COUNT. 2026-12-11.
   Loaded by portal/demo/attendance/ after att-focus.v1.js, before att-touch.v4.js. Replaces att-extra.v2.js.
   · MAKE-UPS ARE OFF: no Make-ups tab, no "make-up for / make-up on" in the Note window, nothing links one day to
     another. (Make-up days already written stay in the records; nothing deletes them.)
   · EXTRA CLASSES COUNT AS THEY ARE: a class marked on a day with no class (a holiday, a day off, outside the
     plan) counts in Present and in %, like any class held; it has a thin dashed frame on the sheet.
     Absent counts the student-absent marks on class days, as marked.
   PUBLISHED FILES ARE IMMUTABLE — create att-extra.v4.js to change this. */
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
    return tpl.innerHTML;
  };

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
