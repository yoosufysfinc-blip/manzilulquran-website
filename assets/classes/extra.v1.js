/* =================================================================
   ManzilulQuran — extra.v1.js (2026-12-10). MAKE-UPS AND EXTRA CLASSES, read the same way everywhere.
   The attendance (portal/demo/attendance/, att-extra.v1.js) decides it; the teacher sheet, the teacher page and each
   student's class sheet show it with this:
   · a class on a day with no class (a holiday, or a day that is not one of the class days) is a MAKE-UP when a class
     was missed before it (this month or the last), or an EXTRA class when nothing is owed
   · missed = the teacher's first (teacher absent, rescheduled), then the student's (absent, leave); the oldest first;
     a missed day that was given that day as its make-up day goes first; a written link ("make-up for") always wins
   Nothing is saved here. No money here.
   window.MQExtra.classify(records, isClassDay) → { kind: { date: "rc" | "ex" | "mu" }, rec, made, rc, ex }
     records: [{ date, k, makeup }] of one class — k is the mark letter (P S E X A L T R …)
   PUBLISHED FILES ARE IMMUTABLE — create extra.v2.js to change this.
   ================================================================= */
(function(){
  "use strict";
  const HELD = { P: 1, S: 1, E: 1, X: 1 }, MT = { T: 1, R: 1 }, MS = { A: 1, L: 1 };
  const prevMonthStart = ds => { const y = +ds.slice(0, 4), m = +ds.slice(5, 7); return (m === 1 ? (y - 1) + "-12" : y + "-" + String(m - 1).padStart(2, "0")) + "-01"; };
  function classify(records, isClassDay){
    const recs = (records || []).filter(r => r && r.date).slice().sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
    const by = {}; recs.forEach(r => { by[r.date] = r; });
    const cd = ds => { try { return !!isClassDay(ds); } catch (e) { return true; } };
    const held = recs.filter(r => HELD[r.k]), miss = recs.filter(r => (MT[r.k] || MS[r.k]) && cd(r.date));
    const made = {}, rec = {};
    const tie = (m, h) => { made[m] = h; rec[h] = m; };
    held.forEach(h => { const m = h.makeup && by[h.makeup]; if (m && (MT[m.k] || MS[m.k]) && cd(m.date) && !made[m.date] && !rec[h.date]) tie(m.date, h.date); });
    miss.forEach(m => { if (made[m.date] || !m.makeup) return; const h = by[m.makeup]; if (h && HELD[h.k] && !rec[h.date]) tie(m.date, h.date); });
    held.forEach(h => {
      if (rec[h.date] || cd(h.date)) return;
      if (h.makeup && !by[h.makeup]) { rec[h.date] = h.makeup; return; }    /* written for a day not in view: it stays a make-up */
      const lo = prevMonthStart(h.date);
      const open = miss.filter(m => !made[m.date] && m.date < h.date && m.date >= lo);
      const pick = open.find(m => m.makeup === h.date) || open.find(m => MT[m.k]) || open.find(m => MS[m.k]);
      if (pick) tie(pick.date, h.date);
    });
    const kind = {}; let rc = 0, ex = 0;
    held.forEach(h => { if (cd(h.date)) return; if (rec[h.date]) { kind[h.date] = "rc"; rc++; } else { kind[h.date] = "ex"; ex++; } });
    miss.forEach(m => { if (made[m.date]) kind[m.date] = "mu"; });
    return { kind: kind, rec: rec, made: made, rc: rc, ex: ex };
  }
  /* the counts of one month from a classify() result */
  function month(res, m){
    const o = { rc: 0, ex: 0, mu: 0 };
    Object.keys(res.kind || {}).forEach(ds => { if (ds.slice(0, 7) === m) o[res.kind[ds]]++; });
    return o;
  }
  window.MQExtra = { classify: classify, month: month, HELD: HELD };
})();
