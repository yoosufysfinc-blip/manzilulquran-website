"use strict";
/* Academic Service engine — att-touch.v2.js. THE DEMO CLASS SHEET'S ATTENDANCE ON A PHONE (and with a mouse), 2026-12-09.
   Loaded by portal/demo/attendance/ after att-focus.v1.js, before ownInit(). Replaces att-touch.v1.js.
   v2: · a tap on a day only picks it — no line pops up below; HOLD the day (or right-click) for its Note
       · a tap on an empty part of a view hides the tabs along the bottom (and the bar of marks when no day is
         picked); another tap brings them back — more room for the sheet
       · BATCHES in the Sheet view (Students | Batches): one batch's month as a grid — a "Teacher" row with who took
         each class (the teacher, a substitute, absent, no class), the students' P / A, totals. Tap a student's day:
         P → A → clear. Tap the Teacher row: Held · Substitute · Teacher absent · No class. Server: clsdemo_batt_a
         'grid' and 'gmark' (clsdemo-batch-att.sql); batch attendance stays its own records
       · a small press animation on every button
   v1:
   · no Brush: tap a day, tap a mark — the mark is saved and the next class day of that student is picked
   · only a TAP picks a day: a swipe, a drag, a scroll, a pinch or two fingers never pick one
   · tap the picked day again for its Note
   · the phone bar shows every mark at once (two rows), no sideways swipe
   · the Note window is a compact sheet: the marks as chips, the fields two by two, the tags folded away
   · links from the Note into the class sheet: Calendar · Edit class · Student · Teacher · Arrange cover
   · the picked day stays in view when the marking moves on
   Only for the demo (prefix clsdemo_); nothing changes for any other page.
   PUBLISHED FILES ARE IMMUTABLE — create att-touch.v2.js to change this. */
(function(){
  if (typeof OWN === "undefined" || OWN.px !== "clsdemo_") return;
  const IN = typeof OWN_IN_SHEET !== "undefined" && OWN_IN_SHEET;
  const tell = (ev, d) => { if (typeof admTell === "function") admTell(ev, d); };
  const coarse = () => { try { return window.matchMedia("(pointer: coarse)").matches; } catch (e) { return false; } };
  const buzz = () => { try { if (coarse() && navigator.vibrate) navigator.vibrate(8); } catch (e) {} };

  /* ---- 1. no Brush ---- */
  State.iatt.mode = "select";
  const strip = h => String(h || "")
    .replace(/<div class="ax-seg modeseg"[\s\S]*?<\/button><\/div>/, "")
    .replace(/<div class="modes">[\s\S]*?<\/button><\/div>/, "");
  const tools0 = attTools;
  attTools = function(){ return strip(tools0.apply(this, arguments)); };
  const dock0 = attDock;
  attDock = function(tab){
    const h = strip(dock0.apply(this, arguments));
    return State.iatt.sel ? h : h.replace('class="ax-dock"', 'class="ax-dock nosel"');
  };
  Actions["ax-mode"] = function(){ State.iatt.mode = "select"; render(); };
  const mk0 = Actions["ax-mk"];
  Actions["ax-mk"] = function(k){
    const f = State.iatt; f.mode = "select";
    if (!f.sel || attTab() !== "sheet") { toast("Tap a day in the sheet first, then the mark", "warn", 2200); return; }
    buzz();
    return mk0.apply(this, arguments);
  };
  const set0 = Actions["att-set"];
  if (set0) Actions["att-set"] = function(){ buzz(); return set0.apply(this, arguments); };

  /* ---- 2. a tap picks a day; nothing else does ---- */
  const T = { key: "", x: 0, y: 0, multi: 0, lp: 0, lpAt: 0 };
  document.addEventListener("touchstart", function(e){ if (e.touches.length > 1) { T.multi = Date.now(); T.key = ""; } }, { capture: true, passive: true });
  document.addEventListener("touchmove", function(e){ if (e.touches.length > 1) { T.multi = Date.now(); T.key = ""; } }, { capture: true, passive: true });
  window.addEventListener("pointerdown", function(e){
    const td = e.target.closest && e.target.closest("#axGrid td.dc"); if (!td) return;
    e.stopPropagation();                         /* the sheet's own handler picked the day as soon as a finger touched it */
    clearTimeout(T.lp);
    if (!e.isPrimary || e.button !== 0) { T.key = ""; if (!e.isPrimary) T.multi = Date.now(); return; }
    T.key = td.dataset.pid + "|" + td.dataset.ds; T.x = e.clientX; T.y = e.clientY;
    if (State.iatt.menu || State.iatt.add) { State.iatt.menu = false; State.iatt.add = false; T.key = ""; render(); return; }
    /* v2: hold the day for its note */
    const key = T.key, pid = td.dataset.pid, ds = td.dataset.ds;
    T.lp = setTimeout(function(){
      if (T.key !== key || Date.now() - T.multi < 450) return;
      T.key = ""; T.lpAt = Date.now(); buzz();
      State.iatt.mode = "select"; State.iatt.sel = { planId: pid, ds: ds }; render();
      attNote(pid, ds);
    }, 520);
  }, true);
  window.addEventListener("pointermove", function(e){
    if (T.key && e.isPrimary && Math.hypot(e.clientX - T.x, e.clientY - T.y) > 10) { T.key = ""; clearTimeout(T.lp); }
  }, true);
  window.addEventListener("pointercancel", function(){ T.key = ""; clearTimeout(T.lp); }, true);
  window.addEventListener("pointerup", function(){ clearTimeout(T.lp); }, true);
  document.addEventListener("contextmenu", function(e){
    const td = e.target.closest && e.target.closest("#axGrid td.dc"); if (!td) return;
    e.preventDefault();
    if (Date.now() - (T.lpAt || 0) < 900) return;          /* the hold already opened it */
    State.iatt.mode = "select"; State.iatt.sel = { planId: td.dataset.pid, ds: td.dataset.ds }; render();
    attNote(td.dataset.pid, td.dataset.ds);
  }, true);
  document.addEventListener("click", function(e){
    const td = e.target.closest && e.target.closest("#axGrid td.dc"); if (!td) return;
    const key = td.dataset.pid + "|" + td.dataset.ds, ok = T.key === key && Date.now() - T.multi > 450 && Date.now() - (T.lpAt || 0) > 700;
    T.key = "";
    if (!ok) return;
    const s = State.iatt.sel;
    if (s && s.planId === td.dataset.pid && s.ds === td.dataset.ds) return;
    State.iatt.mode = "select";
    State.iatt.sel = { planId: td.dataset.pid, ds: td.dataset.ds };
    render();
  }, true);
  /* v2: no line pops up for the picked day — the outline shows it; hold the day for its note */
  attPick = function(){ return ""; };

  /* ---- 3. the picked day stays in view ---- */
  let lastSel = "";
  function keepInView(){
    const sc = document.getElementById("axScroll"), td = sc && sc.querySelector("td.dc.sel"); if (!td) return;
    const C = attCols(), r = td.getBoundingClientRect(), b = sc.getBoundingClientRect();
    const th = sc.querySelector("thead"), tf = sc.querySelector("tfoot"), pk = document.querySelector(".ax-pick");
    const left = b.left + (C.width || 0), top = b.top + (th ? th.offsetHeight : 40);
    let bottom = b.bottom - (tf ? tf.offsetHeight : 0);
    if (pk) { const p = pk.getBoundingClientRect(); if (p.top < bottom && p.bottom > b.top) bottom = Math.min(bottom, p.top - 6); }
    let dx = 0, dy = 0;
    if (r.left < left) dx = r.left - left - 4; else if (r.right > b.right) dx = r.right - b.right + 4;
    if (r.top < top) dy = r.top - top - 4; else if (r.bottom > bottom) dy = r.bottom - bottom + 4;
    if (dx || dy) { try { sc.scrollBy({ left: dx, top: dy, behavior: attCalm() ? "auto" : "smooth" }); } catch (e) { sc.scrollLeft += dx; sc.scrollTop += dy; } }
  }
  const paint0 = attPaint;
  attPaint = function(){
    const out = paint0.apply(this, arguments);
    const s = State.iatt.sel, k = s && attTab() === "sheet" ? s.planId + "|" + s.ds : "";
    if (k && k !== lastSel) requestAnimationFrame(keepInView);
    lastSel = k;
    return out;
  };

  /* ---- 4. the Note window as a compact sheet, with links into the class sheet ---- */
  const note0 = attNote;
  attNote = function(planId, ds){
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
    /* the marks as chips; the select stays in the form */
    const kf = sel.closest(".field");
    if (kf) {
      kf.classList.add("axn-kf");
      sel.insertAdjacentHTML("afterend", '<div class="axn-mk" role="radiogroup" aria-label="Mark">' + ATT_MARKS.map(x =>
        '<button type="button" class="mkb m-' + x.k + (sel.value === x.k ? " on" : "") + '" data-axk="' + x.k + '" role="radio" aria-checked="' + (sel.value === x.k) +
        '" title="' + esc(x.name) + '"><b>' + esc(x.sym) + '</b><small>' + esc(ATT_LABEL[x.k] || x.name) + '</small></button>').join("") + '</div>');
    }
    /* the tags fold away (open when the day has some) */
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
    if (a === "teacher") tell("open-teacher", { teacherId: pl.teacherId, tab: "students" });
    else if (a === "cover") tell("open-cover", { teacherId: pl.teacherId, date: ds });
    else tell("open-student", { planId: pl.id, studentId: pl.studentId, tab: a === "cal" ? "ov" : a });
  });
  /* the picked day's "Edit class": the class sheet's Class tab */
  document.addEventListener("click", function(e){
    const b = e.target.closest && e.target.closest("[data-axe]"); if (!b) return;
    const pl = DataService.getPlan(b.dataset.id); if (!pl) return;
    tell("open-student", { planId: pl.id, studentId: pl.studentId, tab: b.dataset.axe });
  });
  document.addEventListener("change", function(e){
    const m = e.target.closest && e.target.closest(".modal.axn"); if (!m || !/^tag_/.test(e.target.name || "")) return;
    const n = m.querySelectorAll('input[name^="tag_"]:checked').length, s = m.querySelector(".axn-n"); if (s) s.textContent = n || "";
  });

  /* ---- v2: a tap on an empty part hides the tabs (and the idle bar of marks); another tap brings them back ---- */
  const ZEN = { x: 0, y: 0, ok: false, told: false };
  const BUSY = "button,a,input,select,textarea,label,summary,details,[data-act],[data-axl],[data-axk],[data-bx],table,.ax-row,.ax-tabs,.ax-dock,.ax-top,.ax-tools,.modal,.axb-sh";
  document.addEventListener("pointerdown", function(e){ ZEN.x = e.clientX; ZEN.y = e.clientY; ZEN.ok = e.isPrimary && e.button === 0; }, true);
  document.addEventListener("click", function(e){
    if (!ZEN.ok || Math.hypot(e.clientX - ZEN.x, e.clientY - ZEN.y) > 10 || Date.now() - T.multi < 450) return;
    const app = document.getElementById("attApp"); if (!app || !app.contains(e.target)) return;
    if (!e.target.closest(".ax-stage") || e.target.closest(BUSY)) return;
    const on = !document.documentElement.classList.contains("axt-zen");
    document.documentElement.classList.toggle("axt-zen", on);
    if (on && !ZEN.told) { ZEN.told = true; toast("Tap an empty spot again to bring the tabs back", "info", 1800); }
  });

  /* ---- v2: BATCHES — one batch's month as a grid ---- */
  const BG = { on: false, bid: "", data: {}, busy: "", sheet: null };
  try { BG.on = localStorage.getItem("mq_axb_on_" + OWN.px) === "1"; BG.bid = localStorage.getItem("mq_axb_bid_" + OWN.px) || ""; } catch (e) {}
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
      if (!bid && BG.list.length) {                       /* no batch chosen yet: the first one */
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
  const sheet0 = attSheet;
  attSheet = function(month, rows){ return BG.on ? bGrid(month) : sheet0.apply(this, arguments); };
  const tools1 = attTools;
  attTools = function(tab){
    const h = tools1.apply(this, arguments);
    if (tab !== "sheet") return h;
    const sw = '<div class="axb-sw" role="tablist" aria-label="Show"><button type="button" class="' + (BG.on ? "" : "on") + '" data-bx="mode" data-v="0" role="tab" aria-selected="' + !BG.on + '">Students</button>' +
      '<button type="button" class="' + (BG.on ? "on" : "") + '" data-bx="mode" data-v="1" role="tab" aria-selected="' + BG.on + '">Batches</button></div>';
    return h.replace(/(<div class="ax-tools[^"]*"[^>]*>)/, "$1" + sw);
  };
  const dock1 = attDock;
  attDock = function(tab){ return BG.on && tab === "sheet" ? "" : dock1.apply(this, arguments); };
  function findDay(ds){ const o = BG.data[BG.bid + "|" + curMonth()]; return o && o.grid ? (o.grid.days || []).find(d => d.day === ds) : null; }
  async function mark(sid, ds){
    const d = findDay(ds); if (!d) return;
    const k = sid + "|" + ds; if (BG.last === k && Date.now() - BG.lastAt < 350) return;   /* a double tap counts once */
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
    if (a === "mode") { BG.on = b.dataset.v === "1"; keep(); State.iatt.sel = null; if (typeof ATT_VIEW === "object") ATT_VIEW.key = ""; render(); }
    else if (a === "pick") { if (BG.bid !== b.dataset.id) { BG.bid = b.dataset.id; keep(); render(); } }
    else if (a === "mk") { if ((Math.hypot(e.clientX - ZEN.x, e.clientY - ZEN.y) <= 10 || !e.clientX) && Date.now() - T.multi > 450) mark(b.dataset.s, b.dataset.d); }
    else if (a === "day") daySheet(b.dataset.d);
    else if (a === "set") setDay(BG.sheet, b.dataset.v);
  });
  document.addEventListener("change", function(e){
    if (e.target.dataset && e.target.dataset.bx === "sub" && e.target.value && BG.sheet) setDay(BG.sheet, "sub", e.target.value);
  });
  document.addEventListener("keydown", function(e){ if (e.key === "Escape" && BG.sheet) closeDaySheet(); });
  /* the month changes: load that month */
  const paint1 = attPaint;
  attPaint = function(){
    document.documentElement.classList.toggle("axb-mode", BG.on && State.page === "iAtt" && attTab() === "sheet");
    const out = paint1.apply(this, arguments);
    if (BG.on && attTab() === "sheet") { const m = curMonth(); if (!BG.data[(BG.bid || "") + "|" + m]) bLoad(m, BG.bid); }
    return out;
  };
})();
