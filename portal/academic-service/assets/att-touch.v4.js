"use strict";
/* Academic Service engine — att-touch.v4.js. THE DEMO CLASS SHEET'S ATTENDANCE ON A PHONE (and with a mouse), 2026-12-10.
   Loaded by portal/demo/attendance/ after att-extra.v2.js, before ownInit(). Replaces att-touch.v3.js.
   v4: · on a phone Present · Absent · % are back at the right end of the days (after the last day), not in the names pane
       · full screen: the way out is a small button at the top right corner (the top left corner is "#" again)
       · Class days: Show and Sort sit inside one button — a small menu (Show · Sort by · order)
       · a class with ANOTHER TIME ON SOME DAYS (times.v1.js) says so: the time shows "+1" with the days in its
         tip on the sheet, and "7:00 PM · Fr 7:30 PM" in Class days (changed in the student's Class form)
   v3: · no Undo bar after each mark — Undo · Redo sit in one small pill at the top, with Full screen beside them;
         an undo (or redo) picks the day it changed, so the change shows
       · a tap picks a day; a tap on the picked day opens its note right there — a small editor grows out of the day
         (Enter or a tap outside saves; More… opens the full Note window). No hold.
       · a day with a note is tinted note-yellow with a folded corner; a tap on it shows the note in a bubble
       · ● "Note only" left the bar of marks: a note on an empty day shows a note sign, and a class day with only a
         note still counts as not marked. Clearing a mark keeps the day's note.
       · on a phone the names and the days are two panes: swipe the days for the other days, swipe the names for
         time and teacher; both go up and down together. The » / « button is gone.
       · the picked day lights up: a strong ring, its row in both panes and its date
       · Full screen: only the names and the days, first to last; the marks float up only when a day is picked
         (with Undo and Done) and the last row stays clear above them
       · gestures: swipe the month bar for the next or last month · tap with two fingers to undo · in full screen
         swipe the floating marks down to put them away
   v2: · BATCHES in the Sheet view (Students | Batches): one batch's month as a grid — a "Teacher" row with who took
         each class, the students' P / A, totals. Server: clsdemo_batt_a 'grid' and 'gmark' (clsdemo-batch-att.sql)
       · a tap on an empty part of a view hides the tabs along the bottom; another tap brings them back
       · a small press animation on every button
   v1: · no Brush: tap a day, tap a mark — the mark is saved and the next class day of that student is picked
       · only a TAP picks a day: a swipe, a drag, a scroll, a pinch or two fingers never pick one
       · the Note window is a compact sheet, with links into the class sheet: Calendar · Edit class · Student ·
         Teacher · Arrange cover
   Only for the demo (prefix clsdemo_); nothing changes for any other page.
   PUBLISHED FILES ARE IMMUTABLE — create att-touch.v5.js to change this. */
(function(){
  if (typeof OWN === "undefined" || OWN.px !== "clsdemo_") return;
  const IN = typeof OWN_IN_SHEET !== "undefined" && OWN_IN_SHEET;
  const tell = (ev, d) => { if (typeof admTell === "function") admTell(ev, d); };
  const coarse = () => { try { return window.matchMedia("(pointer: coarse)").matches; } catch (e) { return false; } };
  const buzz = () => { try { if (coarse() && navigator.vibrate) navigator.vibrate(8); } catch (e) {} };
  const calm = () => { try { return attCalm(); } catch (e) { return false; } };     /* reduced motion; the small moves here are cheap */
  const phone = () => window.innerWidth < 761;
  const once = k => { try { if (localStorage.getItem("mq_axv_" + k)) return false; localStorage.setItem("mq_axv_" + k, "1"); } catch (e) { return false; } return true; };
  const cellEl = (pid, ds) => document.querySelector('#axGrid td.dc[data-pid="' + CSS.escape(pid) + '"][data-ds="' + ds + '"]');
  const hasNote = c => !!(c && String(c.notes || "").trim());
  const svg = p => '<svg class="axv-i" viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>';
  const IC = {
    undo: svg('<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 010 11H11"/>'),
    redo: svg('<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 000 11H13"/>'),
    full: svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
    shrink: svg('<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>'),
    x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    prev: svg('<path d="M15 6l-6 6 6 6"/>'),
    next: svg('<path d="M9 6l6 6-6 6"/>')
  };
  const NOTE_SIGN = '<svg class="axv-ni" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 4.5h9M3.5 8h9M3.5 11.5h5.5"/></svg>';
  const monShort = m => { const p = String(m).split("-"); return (MONTHS[+p[1] - 1] || "").slice(0, 3) + " " + p[0]; };

  const AXV = { lastSel: "", db: 0, dockUp: false, slide: 0 };
  const FS = { on: false };
  const UR = { bump: 0 };
  const BG = { on: false, bid: "", data: {}, busy: "", sheet: null };
  try { BG.on = localStorage.getItem("mq_axb_on_" + OWN.px) === "1"; BG.bid = localStorage.getItem("mq_axb_bid_" + OWN.px) || ""; } catch (e) {}
  const sheetTab = () => attTab() === "sheet" && !BG.on;
  const splitOn = () => phone() && sheetTab();

  /* ---- 1. no Brush; no ● in the bar of marks ---- */
  State.iatt.mode = "select";
  State.iatt.shrink = false;                    /* every column is there; on a phone the names pane scrolls sideways */
  const strip = h => String(h || "")
    .replace(/<div class="ax-seg modeseg"[\s\S]*?<\/button><\/div>/, "")
    .replace(/<div class="modes">[\s\S]*?<\/button><\/div>/, "");
  const noN = h => h.replace(/<button type="button" class="mkb m-N[^"]*"[^>]*>[\s\S]*?<\/button>/g, "");
  function urPill(tab){
    return '<div class="axv-ur" role="group" aria-label="Undo and redo">' +
      '<button type="button" class="axv-b" data-act="att-undo" title="Undo (or tap the sheet with two fingers)" aria-label="Undo"' + (ATT_UNDO.length ? "" : " disabled") + '>' + IC.undo + '</button>' +
      '<button type="button" class="axv-b" data-act="att-redo" title="Redo" aria-label="Redo"' + (ATT_REDO.length ? "" : " disabled") + '>' + IC.redo + '</button>' +
      (tab === "sheet" && !BG.on ? '<i class="axv-sep" aria-hidden="true"></i><button type="button" class="axv-b" data-act="axv-full" title="Full screen" aria-label="Full screen">' + IC.full + '</button>' : "") +
    '</div>';
  }
  function bSwitch(){
    return '<div class="axb-sw" role="tablist" aria-label="Show"><button type="button" class="' + (BG.on ? "" : "on") + '" data-bx="mode" data-v="0" role="tab" aria-selected="' + !BG.on + '">Students</button>' +
      '<button type="button" class="' + (BG.on ? "on" : "") + '" data-bx="mode" data-v="1" role="tab" aria-selected="' + BG.on + '">Batches</button></div>';
  }
  const tools0 = attTools;
  attTools = function(tab){
    let h = noN(strip(tools0.apply(this, arguments)));
    h = h.replace(/<div class="ax-ur">[\s\S]*?<\/div>/, urPill(tab));
    if (tab === "sheet") h = h.replace(/(<div class="ax-tools[^"]*"[^>]*>)/, "$1" + bSwitch());
    return h;
  };
  const dock0 = attDock;
  attDock = function(tab){
    if (BG.on && tab === "sheet") return "";
    let h = noN(strip(dock0.apply(this, arguments)));
    if (!h) return h;
    if (FS.on) h = h.replace(/(<\/div><\/div>)$/, '<button type="button" class="mkb axv-du" data-act="att-undo" title="Undo" aria-label="Undo"' + (ATT_UNDO.length ? "" : " disabled") + '>' + IC.undo + '</button>' +
      '<button type="button" class="mkb axv-dx" data-act="att-unsel" title="Done" aria-label="Done">' + IC.x + '</button>$1');
    return State.iatt.sel ? h : h.replace('class="ax-dock"', 'class="ax-dock nosel"');
  };
  Actions["ax-mode"] = function(){ State.iatt.mode = "select"; render(); };
  Actions["ax-shrink"] = function(){};
  const mk0 = Actions["ax-mk"];
  Actions["ax-mk"] = function(k){
    const f = State.iatt; f.mode = "select";
    if (!f.sel || attTab() !== "sheet") { toast("Tap a day in the sheet first, then the mark", "warn", 2200); return; }
    buzz();
    return mk0.apply(this, arguments);
  };
  const set0 = Actions["att-set"];
  if (set0) Actions["att-set"] = function(){ buzz(); return set0.apply(this, arguments); };

  /* clearing a mark keeps the day's note (the day becomes a note only) */
  const write0 = attWrite;
  attWrite = function(list, label, noUndo){
    if (label !== "note" && Array.isArray(list)) {
      const one = list.length === 1 ? list[0] : null;
      if (label === "mark" && one && one.k && !(one.extra && Object.keys(one.extra).length)) {
        const cur = DataService.classAt(one.planId, one.ds);
        if (cur && markOf(cur) === one.k && hasNote(cur)) {      /* the same mark again clears it — the note stays */
          try { ADM_TOGGLED = true; setTimeout(() => { ADM_TOGGLED = false; }, 0); } catch (e) {}
          return write0.call(this, [{ planId: one.planId, ds: one.ds, k: "N" }], "clear", noUndo);
        }
      }
      list = list.map(function(it){
        if (it && !it.k) { const cur = DataService.classAt(it.planId, it.ds); if (hasNote(cur) && markOf(cur) !== "N") return Object.assign({}, it, { k: "N" }); }
        return it;
      });
    }
    return write0.call(this, list, label, noUndo);
  };

  /* ---- 2. a tap picks a day; a tap on the picked day opens its note; nothing else does ---- */
  const T = { key: "", x: 0, y: 0, multi: 0, mouse: false };
  document.addEventListener("touchstart", function(e){ if (e.touches.length > 1) { T.multi = Date.now(); T.key = ""; } }, { capture: true, passive: true });
  document.addEventListener("touchmove", function(e){ if (e.touches.length > 1) { T.multi = Date.now(); T.key = ""; } }, { capture: true, passive: true });
  window.addEventListener("pointerdown", function(e){
    if (BUB.el) bubHide();                       /* the bubble lets taps through to the days under it */
    const td = e.target.closest && e.target.closest("#axGrid td.dc"); if (!td) return;
    e.stopPropagation();                         /* the sheet's own handler picked the day as soon as a finger touched it */
    T.mouse = e.pointerType === "mouse";
    if (!e.isPrimary || e.button !== 0) { T.key = ""; if (!e.isPrimary) T.multi = Date.now(); return; }
    T.key = td.dataset.pid + "|" + td.dataset.ds; T.x = e.clientX; T.y = e.clientY;
    if (State.iatt.menu || State.iatt.add) { State.iatt.menu = false; State.iatt.add = false; T.key = ""; render(); }
  }, true);
  window.addEventListener("pointermove", function(e){
    if (T.key && e.isPrimary && Math.hypot(e.clientX - T.x, e.clientY - T.y) > 10) T.key = "";
  }, true);
  window.addEventListener("pointercancel", function(){ T.key = ""; }, true);
  /* a right-click (mouse) opens the note; a finger held on a day does nothing */
  document.addEventListener("contextmenu", function(e){
    const td = e.target.closest && e.target.closest("#axGrid td.dc"); if (!td) return;
    e.preventDefault();
    if (!T.mouse) return;
    State.iatt.mode = "select"; State.iatt.sel = { planId: td.dataset.pid, ds: td.dataset.ds }; render();
    edOpen(td.dataset.pid, td.dataset.ds);
  }, true);
  /* the note editor: a tap outside it saves it (registered first, on the window, so it runs before the day's tap) */
  window.addEventListener("click", function(e){
    if (!ED.el) return;
    if (ED.el.contains(e.target)) return;
    const td = e.target.closest && e.target.closest("#axGrid td.dc");
    const same = td && td.dataset.pid === ED.pid && td.dataset.ds === ED.ds;
    edCommit();
    if (same) { e.stopPropagation(); e.preventDefault(); T.key = ""; }
  }, true);
  document.addEventListener("click", function(e){
    const td = e.target.closest && e.target.closest("#axGrid td.dc"); if (!td) return;
    const pid = td.dataset.pid, ds = td.dataset.ds, key = pid + "|" + ds, ok = T.key === key && Date.now() - T.multi > 450;
    T.key = "";
    if (!ok) return;
    const s = State.iatt.sel;
    if (s && s.planId === pid && s.ds === ds) { edOpen(pid, ds); return; }
    State.iatt.mode = "select";
    State.iatt.sel = { planId: pid, ds: ds };
    render();
    const c = DataService.classAt(pid, ds);
    if (hasNote(c)) bubShow(pid, ds);
    else if (attCanEditQuiet(ds) && once("tap2")) bubShow(pid, ds, "Tap the day again to write a note");
  }, true);
  /* no line pops up for the picked day — the ring and the lit row show it */
  attPick = function(){ return ""; };
  function attCanEditQuiet(ds){ try { return !attLocked(monthOf(ds)); } catch (e) { return true; } }

  /* ---- 3. the picked day stays in view ---- */
  function keepInView(){
    const sc = document.getElementById("axScroll"), td = sc && sc.querySelector("td.dc.sel"); if (!td) return;
    const split = !!document.getElementById("axNames");
    const r = td.getBoundingClientRect(), b = sc.getBoundingClientRect();
    const th = sc.querySelector("thead"), tf = sc.querySelector("tfoot");
    const left = b.left + (split ? 0 : (attCols().width || 0)), top = b.top + (th ? th.offsetHeight : 40);
    const bottom = b.bottom - (tf ? tf.offsetHeight : 0) - (FS.on ? AXV.db : 0);
    let dx = 0, dy = 0;
    if (r.left < left) dx = r.left - left - 4; else if (r.right > b.right) dx = r.right - b.right + 4;
    if (r.top < top) dy = r.top - top - 4; else if (r.bottom > bottom) dy = r.bottom - bottom + 4;
    if (!dx && !dy) return;
    syncLead(sc, false);
    try { sc.scrollBy({ left: dx, top: dy, behavior: calm() ? "auto" : "smooth" }); } catch (e) { sc.scrollLeft += dx; sc.scrollTop += dy; }
  }

  /* ---- 4. the sheet: notes, the lit row, and on a phone the two panes ---- */
  const sheet0 = attSheet;
  attSheet = function(month, rows){
    if (BG.on) return bGrid(month);
    State.iatt.shrink = false;
    return dressSheet(sheet0.apply(this, arguments), month);
  };
  function dressSheet(h, month){
    if (h.indexOf('id="axGrid"') < 0) return h;
    const tpl = document.createElement("template"); tpl.innerHTML = h;
    const frag = tpl.content, grid = frag.getElementById("axGrid"), sc = frag.getElementById("axScroll");
    if (!grid || !sc) return h;
    if (window.MQTimes) grid.querySelectorAll("tbody tr[data-pid] td.k-time").forEach(function(td){       /* v4: another time on some days */
      const pl = DataService.getPlan(td.closest("tr").dataset.pid), x = pl ? MQTimes.extra(pl) : [];
      if (!x.length) return;
      td.title = MQTimes.label(pl); td.classList.add("axv-tm");
      td.insertAdjacentHTML("beforeend", '<sup class="axv-tx">+' + x.length + '</sup>');
    });
    const y = parseYMD(today()); y.setDate(y.getDate() - 1); const yday = ymd(y);
    grid.querySelectorAll("tbody td.dc.nt, tbody td.dc.m-N").forEach(function(td){
      const c = DataService.classAt(td.dataset.pid, td.dataset.ds);
      if (hasNote(c)) td.classList.add("axv-nt");
      if (td.classList.contains("m-N")) {
        td.innerHTML = NOTE_SIGN;
        const pl = DataService.getPlan(td.dataset.pid), cl = " " + td.className + " ";
        if (pl && !/ (hol|out|off) /.test(cl) && td.dataset.ds <= yday && !attNoDays(pl)) td.classList.add("um");
      }
    });
    grid.querySelectorAll("thead .ax-shr").forEach(b => b.remove());
    const sel = State.iatt.sel;
    if (sel && monthOf(sel.ds) === month) {
      const tr = grid.querySelector('tbody tr[data-pid="' + CSS.escape(sel.planId) + '"]'); if (tr) tr.classList.add("axv-on");
      const th = grid.querySelectorAll("thead th.dh")[+sel.ds.slice(8) - 1]; if (th) th.classList.add("axv-col");
    }
    if (splitOn()) splitPanes(frag, grid, sc);
    if (FS.on) corner(frag, month);
    return tpl.innerHTML;
  }
  function splitPanes(frag, grid, sc){
    const z = attZoom(), w = v => Math.round(v * z);
    const W = { idx: w(32), student: w(136), time: w(68), teacher: w(110) };
    const L = document.createElement("table"); L.className = "ax-g axv-names"; L.id = "axNames";
    ["thead", "tbody", "tfoot"].forEach(function(tag){
      const src = grid.querySelector(tag); if (!src) return;
      const dst = document.createElement(tag); L.appendChild(dst);
      Array.prototype.slice.call(src.rows).forEach(function(tr){
        const tr2 = document.createElement("tr");
        if (tr.dataset.pid) tr2.dataset.pid = tr.dataset.pid;
        if (tr.className) tr2.className = tr.className;
        const cells = Array.prototype.slice.call(tr.cells);
        const stk = cells.filter(c => c.classList.contains("stk"));
        stk.forEach(function(c){
          const key = (/\bk-(idx|student|time|teacher)\b/.exec(c.className) || [])[1];
          c.classList.remove("edge");
          if (key === "idx") c.style.cssText = "left:0;width:" + W.idx + "px;min-width:" + W.idx + "px;max-width:" + W.idx + "px";
          else if (key) { c.classList.remove("stk"); c.style.cssText = "width:" + W[key] + "px;min-width:" + W[key] + "px;max-width:" + W[key] + "px"; }
          if (key === "idx" && tag === "tbody" && tr.dataset.pid) { c.removeAttribute("title"); c.dataset.act = "att-row"; c.dataset.id = tr.dataset.pid; }
          tr2.appendChild(c);
        });
        if (tag === "tfoot") {
          const lb = tr2.querySelector("td.lbl"), stu = tr2.querySelector("td.k-student");
          if (lb && stu && lb !== stu) { stu.textContent = lb.textContent; stu.classList.add("lbl"); lb.textContent = ""; lb.classList.remove("lbl"); }
        }
        dst.appendChild(tr2);
      });
    });
    const wrap = document.createElement("div"); wrap.className = "axv-split"; wrap.id = "axvSplit";
    wrap.style.setProperty("--axv-lw", (W.idx + W.student) + "px");
    const lp = document.createElement("div"); lp.className = "axv-lp"; lp.id = "axvLeft"; lp.setAttribute("aria-label", "Students");
    lp.appendChild(L);
    sc.parentNode.insertBefore(wrap, sc); wrap.appendChild(lp); wrap.appendChild(sc);
    sc.classList.add("axv-rp");
  }
  /* full screen: the corner holds the month; the way out is the button at the top right (exitBtn) */
  function corner(frag, month){
    const thI = frag.querySelector("thead th.k-idx"), thS = frag.querySelector("thead th.k-student");
    if (thI) thI.classList.add("axv-cc");
    if (thS) { thS.classList.add("axv-cc"); thS.innerHTML = '<span class="axv-mn"><button type="button" data-act="ax-month" data-id="-1" aria-label="Last month">' + IC.prev + '</button><b>' + esc(monShort(month)) +
      '</b><button type="button" data-act="ax-month" data-id="1" aria-label="Next month">' + IC.next + '</button></span>'; }
  }
  /* the two panes go up and down together; the pane a finger (or the wheel) is on leads, and keeps the lead while
     it glides on after the finger is up; with no lead, either pane brings the other along */
  const SYNC = { drv: null, held: false, t: 0 };
  function syncRelease(){ clearTimeout(SYNC.t); SYNC.t = setTimeout(() => { SYNC.drv = null; }, 170); }
  function syncLead(el, held){ SYNC.drv = el; SYNC.held = !!held; clearTimeout(SYNC.t); if (!held) syncRelease(); }
  ["touchend", "touchcancel", "pointerup", "pointercancel"].forEach(n => document.addEventListener(n, function(){
    if (SYNC.held) { SYNC.held = false; syncRelease(); }
  }, { capture: true, passive: true }));
  function syncWire(L, R){
    [L, R].forEach(el => {
      el.addEventListener("touchstart", () => syncLead(el, true), { passive: true });
      el.addEventListener("pointerdown", e => { if (e.pointerType === "mouse") syncLead(el, true); }, { passive: true });
      el.addEventListener("wheel", () => syncLead(el, false), { passive: true });
    });
    const follow = (a, b) => function(){
      if (BUB.el && !BUB.raf) BUB.raf = requestAnimationFrame(() => { BUB.raf = 0; bubPlace(); });
      if (ED.el && !ED.raf) ED.raf = requestAnimationFrame(() => { ED.raf = 0; edPlace(false); });
      if (SYNC.drv && SYNC.drv !== a) return;
      if (SYNC.drv === a && !SYNC.held) syncRelease();
      if (Math.abs(b.scrollTop - a.scrollTop) > 1) b.scrollTop = a.scrollTop;
    };
    L.addEventListener("scroll", follow(L, R), { passive: true });
    R.addEventListener("scroll", follow(R, L), { passive: true });
  }
  /* rows the same height in both panes */
  function rowsEven(){
    const L = document.getElementById("axNames"), R = document.getElementById("axGrid"); if (!L || !R) return;
    if (Math.abs(L.offsetHeight - R.offsetHeight) < 1) return;
    const lr = L.rows, rr = R.rows; if (lr.length !== rr.length) return;
    for (let i = 0; i < lr.length; i++) {
      const a = lr[i].getBoundingClientRect().height, b = rr[i].getBoundingClientRect().height;
      if (Math.abs(a - b) > .5) { const h = Math.max(a, b) + "px"; lr[i].style.height = h; rr[i].style.height = h; }
    }
  }

  /* ---- 5. paint: keep the names pane where it was, the picked day in view, the floating marks measured ---- */
  const paint0 = attPaint;
  attPaint = function(){
    const L0 = document.getElementById("axvLeft"), lx = L0 ? L0.scrollLeft : 0;
    const fresh = ATT_VIEW.key !== attTab() + "|" + State.month;
    document.documentElement.classList.toggle("axb-mode", BG.on && State.page === "iAtt" && attTab() === "sheet");
    if (FS.on && (State.page !== "iAtt" || !sheetTab())) fsSet(false, true);
    const out = paint0.apply(this, arguments);
    try { afterPaint(fresh, lx); } catch (e) { console.warn("att-touch.v3", e); }
    return out;
  };
  function afterPaint(fresh, lx){
    const app = document.getElementById("attApp"); if (!app) return;
    const L = document.getElementById("axvLeft"), R = document.getElementById("axScroll");
    if (L && R) {
      SYNC.drv = null; SYNC.held = false;
      if (fresh) {
        const th = R.querySelector("th.dh.today"), C = attCols();
        R.scrollLeft = th ? Math.max(0, th.offsetLeft - C.day * 2) : 0;
        L.scrollLeft = 0;
      } else L.scrollLeft = lx;
      L.scrollTop = R.scrollTop;
      syncWire(L, R);
      rowsEven();
    }
    /* full screen: the marks float up only with a picked day; the sheet keeps room under its last row */
    if (FS.on) {
      const d = app.querySelector(".ax-dock"), up = !!(d && !d.classList.contains("nosel"));
      if (up && !AXV.dockUp && !calm()) d.classList.add("axv-rise");
      AXV.dockUp = up;
      AXV.db = up ? Math.ceil(d.getBoundingClientRect().height) + 22 : 0;
      app.style.setProperty("--axv-db", AXV.db + "px");
    } else { AXV.dockUp = false; AXV.db = 0; app.style.removeProperty("--axv-db"); }
    if (Date.now() - UR.bump < 700 && !calm()) { const u = app.querySelector('.axv-ur [data-act="att-undo"]'); if (u) u.classList.add("bump"); }
    if (AXV.slide) {
      const box = app.querySelector(".axv-split") || app.querySelector(".ax-scroll");
      if (box && !calm()) { box.classList.add(AXV.slide > 0 ? "axv-sl" : "axv-sr"); }
      AXV.slide = 0;
    }
    const s = State.iatt.sel, k = s && sheetTab() ? s.planId + "|" + s.ds : "";
    if (k && k !== AXV.lastSel) requestAnimationFrame(keepInView);
    AXV.lastSel = k;
    if (BG.on && attTab() === "sheet") { const m = curMonth(); if (!BG.data[(BG.bid || "") + "|" + m]) bLoad(m, BG.bid); }
    if (ED.el) edPlace(false);
  }

  /* ---- 6. Undo · Redo: no bar after each mark; an undo picks the day it changed ---- */
  admUndoBar = function(){ UR.bump = Date.now(); const ub = document.getElementById("admUndo"); if (ub) ub.classList.remove("show"); };
  ["att-undo", "att-redo"].forEach(function(a){
    const f0 = Actions[a]; if (!f0) return;
    Actions[a] = function(){
      const st = a === "att-undo" ? ATT_UNDO : ATT_REDO, top = st[st.length - 1];
      if (!top) return;
      const it = (top.items || [])[0];
      edClose(true); bubHide(true);
      const t0 = toast; toast = function(){};
      try { f0.apply(this, arguments); } finally { toast = t0; }
      buzz();
      if (it && sheetTab() && monthOf(it.ds) === State.month) { State.iatt.sel = { planId: it.planId, ds: it.ds }; render(); }
    };
  });

  /* ---- 7. a note in the day: the bubble, the editor ---- */
  const BUB = { el: null, t: 0, raf: 0 };
  function bubShow(pid, ds, hint){
    const td = cellEl(pid, ds); if (!td) return;
    const c = DataService.classAt(pid, ds), note = hint || (c && c.notes) || ""; if (!String(note).trim()) return;
    bubHide(true);
    const b = document.createElement("div"); b.id = "axvBub"; b.className = "axv-bub" + (hint ? " hint" : ""); b.setAttribute("role", "status");
    b.dataset.pid = pid; b.dataset.ds = ds;
    b.innerHTML = '<p>' + esc(String(note).trim()).replace(/\n/g, "<br>") + '</p>' + (hint ? "" : '<small>Tap again to edit</small>');
    document.body.appendChild(b);
    BUB.el = b;
    bubPlace();
    requestAnimationFrame(() => b.classList.add("in"));
    clearTimeout(BUB.t);
    BUB.t = setTimeout(() => bubHide(), Math.min(7000, 2400 + String(note).length * 45));
  }
  /* the bubble stays on its day while the sheet moves; it goes when the day leaves the view */
  function bubPlace(){
    const b = BUB.el; if (!b) return;
    const td = cellEl(b.dataset.pid, b.dataset.ds), R = document.getElementById("axScroll");
    if (!td || !R) { bubHide(true); return; }
    const r = td.getBoundingClientRect(), v = R.getBoundingClientRect();
    if (r.right < v.left + 4 || r.left > v.right - 4 || r.bottom < v.top + 4 || r.top > v.bottom - 4) { bubHide(); return; }
    const W = innerWidth, bw = b.offsetWidth, bh = b.offsetHeight;
    let x = Math.round(r.left + r.width / 2 - bw / 2); x = Math.max(8, Math.min(W - bw - 8, x));
    const head = R.querySelector("thead"), hb = head ? head.getBoundingClientRect().bottom : v.top;
    let y = r.top - bh - 10, below = false;
    if (y < Math.max(6, hb - 34)) { y = r.bottom + 10; below = true; }
    b.style.left = x + "px"; b.style.top = Math.round(y) + "px";
    b.style.setProperty("--tx", Math.round(Math.max(14, Math.min(bw - 14, r.left + r.width / 2 - x))) + "px");
    b.classList.toggle("below", below);
  }
  function bubHide(now){
    const b = BUB.el; BUB.el = null; clearTimeout(BUB.t); if (BUB.raf) { cancelAnimationFrame(BUB.raf); BUB.raf = 0; } if (!b) return;
    if (now || calm()) { b.remove(); return; }
    b.classList.remove("in"); setTimeout(() => b.remove(), 200);
  }

  const ED = { el: null, pid: "", ds: "", raf: 0 };
  function edOpen(pid, ds){
    bubHide(true);
    if (!attCanEdit(monthOf(ds))) return;
    const pl = DataService.getPlan(pid); if (!pl) return;
    edClose(true);
    const td = cellEl(pid, ds); if (!td) return;
    const c = DataService.classAt(pid, ds), st = DataService.getStudent(pl.studentId) || {}, k = c ? markOf(c) : "";
    const was = (c && c.notes) || "";
    const el = document.createElement("div"); el.id = "axvEd"; el.className = "axv-ed";
    el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Note for this day");
    el.innerHTML = '<div class="axv-edh"><b>' + esc(String(st.name || pl.studentId || "").split(" ")[0]) + '</b><span>' + esc(DOW[parseYMD(ds).getDay()] + " " + fmtDate(ds)) + '</span>' +
      (k && k !== "N" ? '<i class="axv-mk m-' + k + '">' + esc(attSym(k)) + '</i>' : "") + '</div>' +
      '<textarea class="axv-edt" rows="3" maxlength="600" enterkeyhint="done" placeholder="Note for this day" aria-label="Note"></textarea>' +
      '<div class="axv-edf"><button type="button" class="axv-eb" data-axve="more">More…</button>' +
      (was ? '<button type="button" class="axv-eb bad" data-axve="del">Delete</button>' : "") +
      '<span class="sp"></span><button type="button" class="axv-eb" data-axve="x">Cancel</button><button type="button" class="axv-eb pri" data-axve="ok">Save</button></div>';
    const ta = el.querySelector("textarea"); ta.value = was;
    ta.addEventListener("keydown", function(e){
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); edCommit(); }
      else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); edClose(); render(); }
    });
    document.body.appendChild(el);
    ED.el = el; ED.pid = pid; ED.ds = ds;
    lift(td, el.offsetHeight);
    edPlace(true);
    try { ta.focus({ preventScroll: true }); } catch (e) { ta.focus(); }
    try { const n = ta.value.length; ta.setSelectionRange(n, n); } catch (e) {}
    buzz();
  }
  /* on a phone the keyboard takes the lower half: move the day up first, so the editor fits under it */
  function lift(td, h){
    if (!coarse()) return;
    const R = document.getElementById("axScroll"); if (!R) return;
    const r = td.getBoundingClientRect(), limit = innerHeight * .55;
    const need = r.bottom + 10 + h - limit; if (need <= 0) return;
    const head = R.querySelector("thead"), hb = head ? head.getBoundingClientRect().bottom : R.getBoundingClientRect().top;
    const can = Math.max(0, r.top - hb - 6);
    const by = Math.min(need, can, R.scrollHeight - R.clientHeight - R.scrollTop);
    if (by > 0) { syncLead(R, false); R.scrollTop += by; const L = document.getElementById("axvLeft"); if (L) L.scrollTop = R.scrollTop; }
  }
  function edPlace(grow){
    const el = ED.el; if (!el) return;
    const td = cellEl(ED.pid, ED.ds);
    if (!td) { edCommit(); return; }
    td.classList.add("axv-editing");
    const r = td.getBoundingClientRect(), W = innerWidth, H = innerHeight;
    const w = Math.min(300, W - 16); el.style.width = w + "px";
    const h = el.offsetHeight || 150, limit = coarse() ? H * .58 : H - 8;       /* under it, a phone's keyboard */
    let x = Math.round(r.left + r.width / 2 - w / 2); x = Math.max(8, Math.min(W - w - 8, x));
    let y = r.bottom + 10, below = true;
    if (y + h > limit && r.top - 10 - h >= 8) { y = r.top - 10 - h; below = false; }
    else if (y + h > H - 8) y = Math.max(8, H - 8 - h);
    el.style.left = x + "px"; el.style.top = y + "px";
    el.style.setProperty("--tx", Math.round(Math.max(14, Math.min(w - 14, r.left + r.width / 2 - x))) + "px");
    el.classList.toggle("up", !below);
    if (grow && !calm() && el.animate) {
      el.style.transformOrigin = Math.round(r.left + r.width / 2 - x) + "px " + Math.round(below ? -10 : h + 10) + "px";
      el.animate([{ transform: "scale(.1)", opacity: 0 }, { transform: "scale(1.015)", opacity: 1, offset: .72 }, { transform: "none", opacity: 1 }],
        { duration: 300, easing: "cubic-bezier(.2,.9,.3,1)" });
    }
  }
  function saveNote(pid, ds, v, quiet){
    const c = DataService.classAt(pid, ds), was = String((c && c.notes) || "").trim(); v = String(v || "").trim();
    if (v === was) return false;
    const k = c ? markOf(c) : "";
    if (!v && (!c || k === "N") && !(c && ((c.tags || []).length || c.portion || c.result))) { if (c) attWrite([{ planId: pid, ds: ds, k: "" }], "note"); }
    else attWrite([{ planId: pid, ds: ds, k: k || "N", extra: { notes: v } }], "note");
    if (!quiet) buzz();
    return true;
  }
  function edCommit(){
    const el = ED.el; if (!el) return;
    const v = el.querySelector("textarea").value, pid = ED.pid, ds = ED.ds;
    edClose();
    saveNote(pid, ds, v);
    render();
  }
  function edClose(now){
    const el = ED.el; if (!el) return;
    ED.el = null; if (ED.raf) { cancelAnimationFrame(ED.raf); ED.raf = 0; }
    const td = cellEl(ED.pid, ED.ds); if (td) td.classList.remove("axv-editing");
    try { el.querySelector("textarea").blur(); } catch (e) {}
    if (now || calm()) { el.remove(); return; }
    el.classList.add("out"); setTimeout(() => el.remove(), 170);
  }
  document.addEventListener("click", function(e){
    const b = e.target.closest && e.target.closest("#axvEd [data-axve]"); if (!b || !ED.el) return;
    const a = b.dataset.axve, pid = ED.pid, ds = ED.ds, v = ED.el.querySelector("textarea").value;
    if (a === "ok") edCommit();
    else if (a === "x") { edClose(); render(); }
    else if (a === "del") { edClose(); saveNote(pid, ds, ""); render(); }
    else if (a === "more") { edClose(true); saveNote(pid, ds, v, true); render(); attNote(pid, ds); }
  });
  window.addEventListener("resize", function(){ if (ED.el) edPlace(false); bubHide(true); });

  /* ---- 8. the Note window as a compact sheet, with links into the class sheet ---- */
  const note0 = attNote;
  attNote = function(planId, ds){
    edClose(true); bubHide(true);
    const out = note0.apply(this, arguments);
    setTimeout(() => dress(planId, ds), 0);      /* after the substitute finder mounts (att-classdays) */
    return out;
  };
  function links(pl, ds){
    if (!IN) return "";
    const b = (a, label) => '<button type="button" class="axn-l" data-axl="' + a + '">' + label + '</button>';
    return '<div class="axn-links" role="group" aria-label="Open in the class sheet">' +
      b("cal", "Calendar") + b("class", "Edit class") + b("student", "Student") +
      (pl.teacherId ? b("teacher", "Teacher") : "") + (pl.teacherId && ds >= today() ? b("cover", "Arrange cover") : "") + '</div>';
  }
  function dress(planId, ds){
    const sc = document.getElementById("mScrim"), m = sc && sc.querySelector(".modal"), form = m && m.querySelector("#mForm");
    const sel = form && form.querySelector('select[name="k"][data-act="att-nk"]');
    if (!sel || m.classList.contains("axn")) return;
    const pl = DataService.getPlan(planId) || {}, st = DataService.getStudent(pl.studentId) || {};
    m.classList.add("axn"); sc.classList.add("axn-s"); m.dataset.pid = planId; m.dataset.ds = ds;
    const h3 = m.querySelector(".modal-hd h3");
    if (h3) h3.innerHTML = '<b>' + esc(st.name || pl.studentId || "") + '</b><small>' +
      esc([DOW[parseYMD(ds).getDay()] + " " + fmtDate(ds), pl.time ? time12(pl.time) : "", pl.course || "", attTeacherName(pl) !== "~" ? attTeacherName(pl) : ""].filter(Boolean).join(" · ")) + '</small>';
    const hd = m.querySelector(".modal-hd"); if (hd) hd.insertAdjacentHTML("afterend", links(pl, ds));
    const kf = sel.closest(".field");
    if (kf) {
      kf.classList.add("axn-kf");
      sel.insertAdjacentHTML("afterend", '<div class="axn-mk" role="radiogroup" aria-label="Mark">' + ATT_MARKS.map(x =>
        '<button type="button" class="mkb m-' + x.k + (sel.value === x.k ? " on" : "") + '" data-axk="' + x.k + '" role="radio" aria-checked="' + (sel.value === x.k) +
        '" title="' + esc(x.k === "N" ? "No mark — the note only" : x.name) + '"><b>' + esc(x.k === "N" ? "—" : x.sym) + '</b><small>' + esc(x.k === "N" ? "No mark" : (ATT_LABEL[x.k] || x.name)) + '</small></button>').join("") + '</div>');
    }
    const tg = form.querySelector('.chips input[name^="tag_"]'), tf = tg && tg.closest(".field");
    if (tf) {
      const chips = tf.querySelector(".chips"), lab = tf.querySelector(":scope > label"), n = tf.querySelectorAll('input[name^="tag_"]:checked').length;
      const d = document.createElement("details"); d.className = "axn-tags"; if (n) d.open = true;
      d.innerHTML = '<summary>Tags<span class="axn-n">' + (n || "") + '</span></summary>';
      if (lab) lab.remove();
      tf.insertBefore(d, chips); d.appendChild(chips);
    }
    const ta = form.querySelector('textarea[name="notes"]'); if (ta) { ta.rows = 2; ta.placeholder = "Note for this day"; }
    const fb = m.querySelector('.modal-ft [type="submit"]'); if (fb) fb.textContent = "Save";
  }
  document.addEventListener("click", function(e){
    const m = e.target.closest && e.target.closest(".modal.axn"); if (!m) return;
    const kb = e.target.closest("[data-axk]");
    if (kb) {
      const sel = m.querySelector('select[name="k"]'); if (!sel) return;
      sel.value = kb.dataset.axk; sel.dispatchEvent(new Event("change", { bubbles: true }));
      m.querySelectorAll("[data-axk]").forEach(b => { const on = b === kb; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); });
      buzz(); return;
    }
    const lb = e.target.closest("[data-axl]"); if (!lb) return;
    const pl = DataService.getPlan(m.dataset.pid); if (!pl) return;
    const a = lb.dataset.axl, ds = m.dataset.ds;
    try { closeModal(true); } catch (x) {}
    if (FS.on) fsSet(false, true);
    if (a === "teacher") tell("open-teacher", { teacherId: pl.teacherId, tab: "students" });
    else if (a === "cover") tell("open-cover", { teacherId: pl.teacherId, date: ds });
    else tell("open-student", { planId: pl.id, studentId: pl.studentId, tab: a === "cal" ? "ov" : a });
  });
  document.addEventListener("click", function(e){
    const b = e.target.closest && e.target.closest("[data-axe]"); if (!b) return;
    if (["class", "student", "ov"].indexOf(b.dataset.axe) < 0) return;      /* v4: the Make-ups buttons (date, held) are not links */
    const pl = DataService.getPlan(b.dataset.id); if (!pl) return;
    tell("open-student", { planId: pl.id, studentId: pl.studentId, tab: b.dataset.axe });
  });
  document.addEventListener("change", function(e){
    const m = e.target.closest && e.target.closest(".modal.axn"); if (!m || !/^tag_/.test(e.target.name || "")) return;
    const n = m.querySelectorAll('input[name^="tag_"]:checked').length, s = m.querySelector(".axn-n"); if (s) s.textContent = n || "";
  });

  /* ---- 9. full screen: the names and the days only ---- */
  function fsSet(on, quiet){
    on = !!on; if (FS.on === on) return;
    FS.on = on;
    edClose(true); bubHide(true);
    document.documentElement.classList.toggle("axv-fs", on);
    exitBtn(on);
    tell("fullscreen", { on: on });
    if (window.parent === window) {                /* the page on its own: the browser's full screen too, where there is one */
      try {
        if (on && document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
        else if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
      } catch (e) {}
    }
    if (!quiet) render();
  }
  Actions["axv-full"] = function(){ buzz(); fsSet(!FS.on); };
  /* the way out of full screen: one small button at the top right, over the dates */
  function exitBtn(on){
    let b = document.getElementById("axvExit");
    if (!on) { if (b) b.remove(); return; }
    if (b) return;
    b = document.createElement("button"); b.type = "button"; b.id = "axvExit"; b.className = "axv-xb";
    b.setAttribute("aria-label", "Leave full screen"); b.title = "Leave full screen";
    b.innerHTML = IC.shrink;
    b.addEventListener("click", function(e){ e.preventDefault(); e.stopPropagation(); buzz(); fsSet(false); });
    document.body.appendChild(b);
  }
  document.addEventListener("fullscreenchange", function(){ if (!document.fullscreenElement && FS.on && window.parent === window) fsSet(false); });
  window.addEventListener("message", function(e){
    if (e.origin !== location.origin || !e.data || e.data.type !== "mq-att-cmd") return;
    if (e.data.cmd === "pause" && FS.on) fsSet(false);
    if (e.data.cmd === "fullscreen-off" && FS.on) fsSet(false);
  });
  document.addEventListener("keydown", function(e){
    if (e.key !== "Escape" || !FS.on || ED.el || document.getElementById("mScrim")) return;
    if (State.iatt.sel) return;                     /* the sheet's Escape drops the picked day first */
    fsSet(false);
  });
  /* Enter on a picked day writes its note right there (the full Note window stays on More…) */
  window.addEventListener("keydown", function(e){
    if (e.key !== "Enter" || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || ED.el || State.page !== "iAtt" || document.getElementById("mScrim")) return;
    const tg = e.target && e.target.tagName; if (tg === "INPUT" || tg === "SELECT" || tg === "TEXTAREA" || tg === "BUTTON") return;
    const s = State.iatt.sel; if (!s || !sheetTab()) return;
    e.preventDefault(); e.stopPropagation();
    edOpen(s.planId, s.ds);
  }, true);

  /* ---- 10. gestures ---- */
  /* the month bar (and the full-screen corner): swipe for the next or the last month */
  const SW = { on: false, x: 0, y: 0, t: 0, kill: 0 };
  document.addEventListener("pointerdown", function(e){
    SW.on = !!(e.isPrimary && e.target.closest && e.target.closest(".ax-top, .axv-mn")) && State.page === "iAtt";
    if (SW.on) { SW.x = e.clientX; SW.y = e.clientY; SW.t = Date.now(); }
  }, true);
  document.addEventListener("pointerup", function(e){
    if (!SW.on) return; SW.on = false;
    const dx = e.clientX - SW.x, dy = e.clientY - SW.y;
    if (Math.abs(dx) < 46 || Math.abs(dx) < Math.abs(dy) * 1.6 || Date.now() - SW.t > 800) return;
    SW.kill = Date.now();
    AXV.slide = dx < 0 ? 1 : -1;
    buzz();
    Actions["ax-month"](dx < 0 ? 1 : -1);
  }, true);
  document.addEventListener("pointercancel", function(){ SW.on = false; }, true);
  document.addEventListener("click", function(e){
    if (Date.now() - SW.kill > 450 || !(e.target.closest && e.target.closest(".ax-top, .axv-mn"))) return;
    e.preventDefault(); e.stopPropagation();
  }, true);
  const month0 = Actions["ax-month"];
  Actions["ax-month"] = function(n){ if (!AXV.slide) AXV.slide = +n > 0 ? 1 : -1; edClose(true); bubHide(true); return month0.apply(this, arguments); };

  /* two fingers tapped on the sheet: undo */
  const TT = { n: 0, t: 0, p: [], moved: false };
  document.addEventListener("touchstart", function(e){
    if (!(e.target.closest && e.target.closest("#attApp .ax-stage"))) { TT.n = 0; return; }
    if (e.touches.length === 2) { TT.n = 2; TT.t = Date.now(); TT.moved = false; TT.p = Array.prototype.map.call(e.touches, t => [t.clientX, t.clientY]); }
    else if (e.touches.length > 2) TT.n = 0;
  }, { capture: true, passive: true });
  document.addEventListener("touchmove", function(e){
    if (!TT.n) return;
    Array.prototype.forEach.call(e.touches, (t, i) => { const p = TT.p[i]; if (p && Math.hypot(t.clientX - p[0], t.clientY - p[1]) > 12) TT.moved = true; });
  }, { capture: true, passive: true });
  document.addEventListener("touchcancel", function(){ TT.n = 0; }, { capture: true, passive: true });
  document.addEventListener("touchend", function(){
    if (TT.n !== 2) return;                         /* the first finger up decides (the sheet may redraw right after) */
    const ok = !TT.moved && Date.now() - TT.t < 320; TT.n = 0;
    if (!ok || BG.on || ED.el || document.getElementById("mScrim")) return;
    if (ATT_UNDO.length) setTimeout(() => Actions["att-undo"](), 0);
  }, { capture: true, passive: true });

  /* full screen: swipe the floating marks down to put them away */
  const DS = { on: false, x: 0, y: 0, kill: 0 };
  document.addEventListener("pointerdown", function(e){
    DS.on = FS.on && e.isPrimary && !!(e.target.closest && e.target.closest(".ax-dock"));
    if (DS.on) { DS.x = e.clientX; DS.y = e.clientY; }
  }, true);
  document.addEventListener("pointermove", function(e){
    if (!DS.on) return;
    const d = document.querySelector("#attApp .ax-dock"), dy = e.clientY - DS.y;
    if (d && dy > 6) { d.style.transition = "none"; d.style.transform = "translateY(" + Math.round(dy - 6) + "px)"; }
  }, true);
  const dsEnd = function(e){
    if (!DS.on) return; DS.on = false;
    const d = document.querySelector("#attApp .ax-dock"), dy = e && e.type === "pointerup" ? e.clientY - DS.y : 0;
    if (dy > 46 && Math.abs(e.clientX - DS.x) < dy) {
      DS.kill = Date.now();
      if (d && !calm() && d.animate) {
        const a = d.animate([{ transform: d.style.transform || "none", opacity: 1 }, { transform: "translateY(110%)", opacity: 0 }], { duration: 170, easing: "ease-in" });
        a.onfinish = () => { State.iatt.sel = null; render(); };
      } else { State.iatt.sel = null; render(); }
      return;
    }
    if (d) { d.style.transition = ""; d.style.transform = ""; }
  };
  document.addEventListener("pointerup", dsEnd, true);
  document.addEventListener("pointercancel", dsEnd, true);
  document.addEventListener("click", function(e){
    if (Date.now() - DS.kill < 450 && e.target.closest && e.target.closest(".ax-dock")) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  /* ---- v4: the Today tab — each class at that day's time (another time on some days, times.v1.js) ---- */
  if (typeof attToday === "function" && window.MQTimes) {
    const today0 = attToday;
    attToday = function(){
      const h = today0.apply(this, arguments);
      if (h.indexOf("ax-list") < 0) return h;
      const ds = State.iatt.date || today();
      const tpl = document.createElement("template"); tpl.innerHTML = h;
      const list = tpl.content.querySelector(".ax-list"); if (!list) return h;
      let moved = false;
      list.querySelectorAll(".ax-row").forEach(function(row){
        const b = row.querySelector('.ax-namebtn[data-id]'), sm = row.querySelector(".info > small"); if (!b || !sm) return;
        const pl = DataService.getPlan(b.dataset.id); if (!pl || !pl.time) return;
        const on = MQTimes.on(pl, ds); row.dataset.tm = on || pl.time;
        if (!on || on === pl.time) return;
        const tn = sm.firstChild, was = time12(pl.time);
        if (tn && tn.nodeType === 3 && tn.nodeValue.indexOf(was) === 0) {
          tn.nodeValue = tn.nodeValue.slice(was.length);
          sm.insertBefore(document.createRange().createContextualFragment('<b class="axv-dt" title="' + esc(DOW[parseYMD(ds).getDay()] + " — usually " + was) + '">' + esc(time12(on)) + '</b>'), tn);
          moved = true;
        }
      });
      if (moved) {                                              /* the day's order by that day's times (rows before "Class days not set") */
        const kids = Array.prototype.slice.call(list.children), cut = kids.findIndex(k => k.classList.contains("ax-grp"));
        const head = (cut < 0 ? kids : kids.slice(0, cut)).filter(k => k.classList.contains("ax-row"));
        const key = r => { const t = r.dataset.tm || ""; return /^\d{2}:\d{2}$/.test(t) ? t : "99:99"; };
        head.slice().sort((a, b) => key(a).localeCompare(key(b))).forEach(r => list.insertBefore(r, cut < 0 ? null : kids[cut]));
      }
      return tpl.innerHTML;
    };
  }

  /* ---- v4: Class days — Show and Sort inside one button ---- */
  const SM = { el: null, btn: null, cnt: {} };
  if (typeof attDays === "function" && typeof CDX !== "undefined") {
    const days0 = attDays;
    attDays = function(){
      const h = days0.apply(this, arguments);
      if (h.indexOf("cdx-bar") < 0) return h;
      const tpl = document.createElement("template"); tpl.innerHTML = h;
      const bar = tpl.content.querySelector(".cdx-bar"), hd = tpl.content.querySelector(".cdx-hd");
      if (!bar || !hd) return h;
      SM.cnt = {};
      bar.querySelectorAll('[data-act="cdx-show"]').forEach(function(b){ const em = b.querySelector("em"); SM.cnt[b.dataset.id] = em ? em.textContent : ""; });
      bar.remove();
      if (window.MQTimes) tpl.content.querySelectorAll('.cd-h[data-act="cdx-row"]').forEach(function(b){      /* v4: another time on some days */
        const pl = DataService.getPlan(b.dataset.id), sm = b.querySelector(".cd-r small");
        if (pl && sm && MQTimes.extra(pl).length) { sm.textContent = MQTimes.label(pl, true) + (pl.duration ? " · " + pl.duration + "m" : ""); sm.title = MQTimes.label(pl); }
      });
      const sortL = (CDX_SORTS.find(x => x[0] === CDX.sort) || CDX_SORTS[0])[1], showL = (CDX_SHOWS.find(x => x[0] === CDX.show) || CDX_SHOWS[0])[1];
      const b = document.createElement("button"); b.type = "button"; b.className = "axv-sb" + (CDX.show !== "all" ? " flt" : "");
      b.dataset.act = "axv-sortm"; b.setAttribute("aria-haspopup", "menu"); b.setAttribute("aria-expanded", "false");
      b.setAttribute("aria-label", "Show " + showL + ", sorted by " + sortL + (CDX.dir > 0 ? ", A to Z" : ", Z to A") + " — change");
      b.innerHTML = svg('<path d="M4 7h11M4 12h7M4 17h4"/><path d="M18 5v14M15 16l3 3 3-3"/>') +
        '<span>' + (CDX.show !== "all" ? '<em>' + esc(showL) + '</em> · ' : "") + esc(sortL) + '</span><i aria-hidden="true">' + (CDX.dir > 0 ? "↑" : "↓") + '</i>';
      const sel = hd.querySelector(".cdx-selb");
      if (sel) hd.insertBefore(b, sel); else hd.appendChild(b);
      return tpl.innerHTML;
    };
  }
  function smClose(){
    if (SM.el) { const el = SM.el; SM.el = null; if (calm()) el.remove(); else { el.classList.add("out"); setTimeout(() => el.remove(), 160); } }
    if (SM.btn) { SM.btn.setAttribute("aria-expanded", "false"); SM.btn = null; }
  }
  function smOpen(btn){
    if (SM.el) { smClose(); return; }
    const opt = (act, id, label, on, extra) => '<button type="button" role="menuitemradio" aria-checked="' + on + '" class="axv-so' + (on ? " on" : "") + '" data-sm="' + act + '" data-v="' + id + '">' +
      '<span>' + esc(label) + '</span>' + (extra ? '<em>' + esc(extra) + '</em>' : "") + '<i aria-hidden="true">' + (on ? "✓" : "") + '</i></button>';
    const el = document.createElement("div"); el.className = "axv-sm"; el.id = "axvSortM"; el.setAttribute("role", "menu"); el.setAttribute("aria-label", "Show and sort");
    el.innerHTML = '<div class="axv-sh">Show</div><div class="axv-sg">' + CDX_SHOWS.map(x => opt("show", x[0], x[1], CDX.show === x[0], SM.cnt[x[0]])).join("") + '</div>' +
      '<div class="axv-sh">Sort by</div><div class="axv-sg two">' + CDX_SORTS.map(x => opt("sort", x[0], x[1], CDX.sort === x[0])).join("") + '</div>' +
      '<div class="axv-sd" role="group" aria-label="Order"><button type="button" class="' + (CDX.dir > 0 ? "on" : "") + '" data-sm="dir" data-v="1">↑ A → Z</button>' +
      '<button type="button" class="' + (CDX.dir < 0 ? "on" : "") + '" data-sm="dir" data-v="-1">↓ Z → A</button></div>';
    document.body.appendChild(el);
    SM.el = el; SM.btn = btn; btn.setAttribute("aria-expanded", "true");
    const r = btn.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight, w = Math.min(300, vw - 16);
    el.style.width = w + "px";
    el.style.left = Math.max(8, Math.min(vw - w - 8, r.right - w)) + "px";
    const below = vh - r.bottom - 10, mh = el.offsetHeight;
    if (below >= Math.min(mh, 260) || below >= r.top) { el.style.top = (r.bottom + 6) + "px"; el.style.maxHeight = (below - 4) + "px"; }
    else { el.classList.add("up"); el.style.bottom = (vh - r.top + 6) + "px"; el.style.maxHeight = (r.top - 16) + "px"; }
    const f = el.querySelector(".axv-so.on"); if (f && !coarse()) f.focus({ preventScroll: true });
  }
  Actions["axv-sortm"] = function(_, el){ buzz(); smOpen(el || document.querySelector(".axv-sb")); };
  document.addEventListener("click", function(e){
    const o = e.target.closest && e.target.closest("[data-sm]");
    if (o && SM.el && SM.el.contains(o)) {
      e.preventDefault(); e.stopPropagation();
      const a = o.dataset.sm, v = o.dataset.v;
      smClose();
      if (a === "show") CDX.show = v; else if (a === "sort") CDX.sort = v; else CDX.dir = +v > 0 ? 1 : -1;
      cdxKeep(); render(); return;
    }
    if (SM.el && !SM.el.contains(e.target) && !(e.target.closest && e.target.closest(".axv-sb"))) smClose();
  }, true);
  document.addEventListener("keydown", function(e){ if (e.key === "Escape" && SM.el) { e.stopPropagation(); smClose(); } }, true);
  window.addEventListener("resize", () => { if (SM.el) smClose(); });
  document.addEventListener("scroll", e => { if (SM.el && !SM.el.contains(e.target)) smClose(); }, true);

  /* ---- v2: a tap on an empty part hides the tabs (and the idle bar of marks); another tap brings them back ---- */
  const ZEN = { x: 0, y: 0, ok: false, told: false };
  const BUSY = "button,a,input,select,textarea,label,summary,details,[data-act],[data-axl],[data-axk],[data-bx],table,.ax-row,.ax-tabs,.ax-dock,.ax-top,.ax-tools,.modal,.axb-sh";
  document.addEventListener("pointerdown", function(e){ ZEN.x = e.clientX; ZEN.y = e.clientY; ZEN.ok = e.isPrimary && e.button === 0; }, true);
  document.addEventListener("click", function(e){
    if (FS.on || !ZEN.ok || Math.hypot(e.clientX - ZEN.x, e.clientY - ZEN.y) > 10 || Date.now() - T.multi < 450) return;
    const app = document.getElementById("attApp"); if (!app || !app.contains(e.target)) return;
    if (!e.target.closest(".ax-stage") || e.target.closest(BUSY)) return;
    const on = !document.documentElement.classList.contains("axt-zen");
    document.documentElement.classList.toggle("axt-zen", on);
    if (on && !ZEN.told) { ZEN.told = true; toast("Tap an empty spot again to bring the tabs back", "info", 1800); }
  });

  /* ---- v2: BATCHES — one batch's month as a grid ---- */
  const keep = () => { try { localStorage.setItem("mq_axb_on_" + OWN.px, BG.on ? "1" : "0"); localStorage.setItem("mq_axb_bid_" + OWN.px, BG.bid || ""); } catch (e) {} };
  const call = p => ownRpc("batt_a", { p: p });
  const ini = n => String(n || "").trim().split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "?";
  const curMonth = () => State.month || today().slice(0, 7);
  async function bLoad(month, bid, force){
    const key = (bid || "") + "|" + month;
    if (!force && (BG.data[key] || BG.busy === key)) return;
    BG.busy = key;
    const out = await call({ action: "grid", month: month, batchId: bid || "" });
    if (BG.busy === key) BG.busy = "";
    if (out && out.result === "success") {
      BG.list = out.batches || []; BG.teachers = out.teachers || []; BG.today = out.today || today();
      if (!bid && BG.list.length) {
        BG.bid = (BG.list.find(x => x.batchId === BG.bid) || BG.list[0]).batchId; keep();
        if (out.grid && out.grid.batchId === BG.bid) BG.data[BG.bid + "|" + month] = out;
        else { BG.data[key] = out; return bLoad(month, BG.bid, true); }
      }
      BG.data[key] = out;
    } else BG.data[key] = { err: out && out.error === "not_set_up" ? "Batch attendance is not set up on the server yet." : out && out.error === "signed_out" ? "Sign in again." : (out && out.error) || "Could not load" };
    if (BG.on && attTab() === "sheet") render();
  }
  function bStatus(d){
    const fut = d.day > (BG.today || today());
    if (d.status === "held") return { c: "held", t: ini(d.takenByName), tip: "Held · " + (d.takenByName || "") };
    if (d.status === "sub") return { c: "sub", t: ini(d.takenByName), tip: "Substitute · " + (d.takenByName || "") };
    if (d.status === "absent") return { c: "abs", t: "Ab", tip: "Teacher absent · no class" };
    if (d.status === "off") return { c: "off", t: "—", tip: "No class" };
    if (fut) return d.cover ? { c: "cov", t: ini(d.cover), tip: "Cover planned · " + d.cover } : { c: "fut", t: "", tip: "Coming" };
    return { c: "none", t: "·", tip: d.scheduled ? "Not marked yet" : "Extra day" };
  }
  function bGrid(month){
    const lst = BG.list || [], bid = BG.bid, out = BG.data[(bid || "") + "|" + month];
    let h = '<div class="ax-scroll axb" id="axScroll">';
    if (!out) { bLoad(month, bid); return h + '<div class="axb-load"><i></i></div></div>'; }
    if (out.err) return h + '<div class="ax-empty"><h2>Batches</h2><p>' + esc(out.err) + '</p></div></div>';
    if (!lst.length) return h + '<div class="ax-empty"><h2>No batches</h2><p>Batches made in the class sheet show here.</p></div></div>';
    h += '<div class="axb-chips" role="tablist">' + lst.map(b => '<button type="button" class="axb-chip' + (b.batchId === bid ? " on" : "") + '" data-bx="pick" data-id="' + esc(b.batchId) +
      '" role="tab" aria-selected="' + (b.batchId === bid) + '"><b>' + esc(b.batchId) + '</b><small>' + esc(b.teacherName || "No teacher") + '</small></button>').join("") + '</div>';
    const g = out.grid;
    if (!g) return h + '<div class="axb-load"><i></i></div></div>';
    const days = g.days || [], st = g.students || [], td = BG.today || today();
    const who = {}; days.forEach(d => { if ((d.status === "held" || d.status === "sub") && d.takenByName) who[ini(d.takenByName)] = d.takenByName; if (d.cover && d.day > td) who[ini(d.cover)] = d.cover; });
    const binfo = lst.find(b => b.batchId === g.batchId) || {};
    h += '<div class="axb-h"><div><b>' + esc(g.batchId) + '</b><span>' + esc(g.teacherName || "No teacher") + '</span></div><small>' + esc(g.name || "") +
      (binfo.days && binfo.days.length ? " · " + esc(binfo.days.join(" ")) : "") + (binfo.time ? " · " + esc(typeof time12 === "function" ? time12(binfo.time) : binfo.time) : "") + '</small>' +
      (Object.keys(who).length ? '<div class="axb-who">' + Object.keys(who).map(k => '<span><i>' + esc(k) + '</i>' + esc(who[k]) + '</span>').join("") + '</div>' : "") + '</div>';
    if (!days.length) return h + '<div class="ax-empty"><h2>No class days in ' + esc(monthLabel(month)) + '</h2><p>Class days come from the batch\'s days.</p></div></div>';
    const inRange = (s, ds) => (!s.from || s.from <= ds) && (!s.till || s.till > ds);
    h += '<table class="axb-g" id="axbGrid"><thead><tr><th class="axb-s">Student</th>' + days.map(d => {
      const dt = parseYMD(d.day); return '<th class="axb-d' + (d.day === td ? " today" : "") + (d.day > td ? " fut" : "") + '"><b>' + dt.getDate() + '</b><i>' + DOW[dt.getDay()].slice(0, 2) + '</i></th>'; }).join("") +
      '<th class="axb-t">P</th><th class="axb-t">A</th><th class="axb-t">%</th></tr>';
    h += '<tr class="axb-tr"><th class="axb-s">Teacher</th>' + days.map(d => { const x = bStatus(d);
      return '<td class="axb-c c-' + x.c + '" data-bx="day" data-d="' + d.day + '" title="' + esc(fmtDate(d.day) + " · " + x.tip) + '">' + esc(x.t) + '</td>'; }).join("") + '<td class="axb-t" colspan="3"></td></tr></thead><tbody>';
    const daily = days.map(() => 0);
    st.forEach(s => {
      let p = 0, a = 0;
      const cells = days.map((d, i) => {
        const m = (d.marks || {})[s.id] || "", out = !inRange(s, d.day), noc = d.status === "absent" || d.status === "off", fut = d.day > td;
        if (m === "P") { p++; daily[i]++; } else if (m === "A") a++;
        const c = out ? "out" : noc ? "noc" : fut ? "fut" : s.paused ? "pz" : m === "P" ? "m-P" : m === "A" ? "m-A" : "none";
        const can = !out && !noc && !fut && !s.paused;
        return '<td class="axb-m ' + c + '"' + (can ? ' data-bx="mk" data-s="' + esc(s.id) + '" data-d="' + d.day + '"' : "") + '>' + (m === "P" ? "✓" : m === "A" ? "✕" : "") + '</td>';
      }).join("");
      const pct = p + a ? Math.round(p * 100 / (p + a)) + "%" : "—";
      h += '<tr><th class="axb-s"><b>' + esc(s.name) + '</b><small>' + esc(s.id) + (s.paused ? " · paused" : "") + '</small></th>' + cells +
        '<td class="axb-t p">' + p + '</td><td class="axb-t a">' + a + '</td><td class="axb-t">' + pct + '</td></tr>';
    });
    h += '</tbody><tfoot><tr><th class="axb-s">Present</th>' + daily.map((n, i) => '<td>' + (days[i].day > td ? "" : n) + '</td>').join("") + '<td class="axb-t" colspan="3"></td></tr></tfoot></table>';
    h += '<p class="axb-foot">Tap a student\'s day: ✓ → ✕ → clear. Tap the Teacher row to mark the class. Separate from the students\' class attendance.</p>';
    return h + '</div>';
  }
  function findDay(ds){ const o = BG.data[BG.bid + "|" + curMonth()]; return o && o.grid ? (o.grid.days || []).find(d => d.day === ds) : null; }
  async function mark(sid, ds){
    const d = findDay(ds); if (!d) return;
    const k = sid + "|" + ds; if (BG.last === k && Date.now() - BG.lastAt < 350) return;
    BG.last = k; BG.lastAt = Date.now();
    const cur = (d.marks || {})[sid] || "", next = cur === "" ? "P" : cur === "P" ? "A" : "";
    const before = { marks: Object.assign({}, d.marks), status: d.status, takenBy: d.takenBy, takenByName: d.takenByName };
    d.marks = Object.assign({}, d.marks); if (next) d.marks[sid] = next; else delete d.marks[sid];
    buzz(); render();
    const out = await call({ action: "gmark", batchId: BG.bid, date: ds, studentId: sid, v: next });
    const d2 = findDay(ds); if (!d2) return;
    if (out && out.result === "success") {
      d2.marks = out.marks || d2.marks;
      if (out.day) { d2.status = out.day.status || ""; d2.takenBy = out.day.takenBy || null; d2.takenByName = out.day.takenByName || null; }
    } else { Object.assign(d2, before); toast((out && out.error) || "Could not save", "error"); }
    render();
  }
  function daySheet(ds){
    const d = findDay(ds); if (!d) return;
    const o = BG.data[BG.bid + "|" + curMonth()], g = o.grid, fut = ds > (BG.today || today()), x = bStatus(d);
    closeDaySheet(true);
    const el = document.createElement("div"); el.className = "axb-sh"; el.id = "axbSheet";
    const btn = (st, label, dis) => '<button type="button" class="axb-st s-' + st + (d.status === st ? " on" : "") + '" data-bx="set" data-v="' + st + '"' + (dis ? " disabled" : "") + '>' + label + '</button>';
    el.innerHTML = '<div class="axb-shin" role="dialog" aria-modal="true"><span class="axb-grab"></span><div class="axb-shh"><b>' + esc(g.batchId) + ' · ' + esc(fmtDate(ds)) + '</b><small>' + esc(x.tip) + '</small></div>' +
      '<div class="axb-sts">' + btn("held", "Held · " + esc((g.teacherName || "teacher").split(" ")[0]), fut) + btn("absent", "Teacher absent", fut) + btn("off", "No class", false) +
      (d.status ? '<button type="button" class="axb-st s-clr" data-bx="set" data-v="">Clear</button>' : "") + '</div>' +
      '<label class="axb-subl">Substitute took it<select data-bx="sub"' + (fut ? " disabled" : "") + '><option value="">Choose the teacher…</option>' +
      (BG.teachers || []).filter(t => t.id !== g.teacherId).map(t => '<option value="' + esc(t.id) + '"' + (d.status === "sub" && d.takenBy === t.id ? " selected" : "") + '>' + esc(t.name) + '</option>').join("") + '</select></label>' +
      (fut ? '<p class="axb-foot">A coming day can only be marked "No class". Plan a cover in the class sheet: Batch → the batch → Classes.</p>' : "") + '</div>';
    document.body.appendChild(el);
    BG.sheet = ds;
    requestAnimationFrame(() => el.classList.add("in"));
  }
  function closeDaySheet(now){
    const el = document.getElementById("axbSheet"); BG.sheet = null; if (!el) return;
    if (now) { el.remove(); return; }
    el.classList.remove("in"); setTimeout(() => el.remove(), 220);
  }
  async function setDay(ds, st, sub){
    const d = findDay(ds); if (!d) return;
    closeDaySheet();
    const before = { status: d.status, takenBy: d.takenBy, takenByName: d.takenByName };
    d.status = st; d.takenBy = st === "sub" ? sub : null; d.takenByName = st === "sub" ? ((BG.teachers || []).find(t => t.id === sub) || {}).name : st === "held" ? (BG.data[BG.bid + "|" + curMonth()].grid.teacherName) : null;
    buzz(); render();
    const out = await call({ action: "set", batchId: BG.bid, date: ds, status: st, takenBy: sub || "" });
    const d2 = findDay(ds); if (!d2) return;
    if (out && out.result === "success" && out.day) { d2.status = out.day.status || ""; d2.takenBy = out.day.takenBy || null; d2.takenByName = out.day.takenByName || null; toast(out.day.batchId + " · " + fmtDate(ds) + " saved", "success", 1500); }
    else { Object.assign(d2, before); toast((out && out.error) || "Could not save", "error"); }
    render();
  }
  document.addEventListener("click", function(e){
    const b = e.target.closest && e.target.closest("[data-bx]"); if (!b) {
      if (BG.sheet && e.target.id === "axbSheet") closeDaySheet();
      return;
    }
    const a = b.dataset.bx;
    if (a === "mode") { BG.on = b.dataset.v === "1"; keep(); State.iatt.sel = null; if (BG.on && FS.on) fsSet(false, true); if (typeof ATT_VIEW === "object") ATT_VIEW.key = ""; render(); }
    else if (a === "pick") { if (BG.bid !== b.dataset.id) { BG.bid = b.dataset.id; keep(); render(); } }
    else if (a === "mk") { if ((Math.hypot(e.clientX - ZEN.x, e.clientY - ZEN.y) <= 10 || !e.clientX) && Date.now() - T.multi > 450) mark(b.dataset.s, b.dataset.d); }
    else if (a === "day") daySheet(b.dataset.d);
    else if (a === "set") setDay(BG.sheet, b.dataset.v);
  });
  document.addEventListener("change", function(e){
    if (e.target.dataset && e.target.dataset.bx === "sub" && e.target.value && BG.sheet) setDay(BG.sheet, "sub", e.target.value);
  });
  document.addEventListener("keydown", function(e){ if (e.key === "Escape" && BG.sheet) closeDaySheet(); });
})();
