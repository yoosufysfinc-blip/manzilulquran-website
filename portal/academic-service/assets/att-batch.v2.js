"use strict";
/* Academic Service engine — att-batch.v2.js. THE DEMO CLASS SHEET'S ATTENDANCE: BATCH TEACHERS' MONTH. 2026-12-11
   Loaded by portal/demo/attendance/ after att-touch.v4.js. Replaces att-batch.v1.js.
   v2: the teachers' month is inside Batches — the switch is Students · Batches again, and the batch chips start
       with a "Teachers" chip; a batch chip goes back to that batch. Everything below is as in v1.
   · The Sheet's switch has three: Students · Batches · Teachers
       Students — the individual classes' month sheet (as before)
       Batches  — pick a batch: its students' month sheet, with the Teacher row (as before, att-touch.v4.js)
       Teachers — NEW: every teacher who takes batch classes, one row each, the days of the month across:
                  how many batch classes they took each day, their absences, the days not marked yet, the covers;
                  at the end: Took · of them Sub · Absent · Not marked. Built from the same batch attendance the
                  teachers mark (and the admin, in Batches), so there is nothing new to fill in.
   · a tap on a teacher's day lists that day's batch classes; "Open" goes to that batch in Batches, on that day
   Server: clsdemo_bteach_a (clsdemo-bteach-v1.sql), read only. Only for the demo (prefix clsdemo_).
   PUBLISHED FILES ARE IMMUTABLE — create att-batch.v3.js to change this. */
(function(){
  if (typeof OWN === "undefined" || OWN.px !== "clsdemo_" || typeof attSheet !== "function" || typeof attTools !== "function") return;
  const KON = "mq_axb_on_" + OWN.px, KVIEW = "mq_axbt_view_" + OWN.px, KBID = "mq_axb_bid_" + OWN.px;
  const BT = { view: "batch", data: {}, busy: "", sheet: null };
  try { BT.view = localStorage.getItem(KVIEW) === "teachers" ? "teachers" : "batch"; } catch (e) {}
  const batchesOn = () => { try { return localStorage.getItem(KON) === "1"; } catch (e) { return false; } };
  const saveView = () => { try { localStorage.setItem(KVIEW, BT.view); } catch (e) {} };
  const curMonth = () => State.month || today().slice(0, 7);
  const teachersOn = () => batchesOn() && BT.view === "teachers";

  /* ---- Teachers is a chip in Batches, before the batches ---- */
  const TCHIP = n => '<button type="button" class="axb-chip axbt-chip' + (BT.view === "teachers" ? " on" : "") + '" data-btx="tview" role="tab" aria-selected="' + (BT.view === "teachers") + '">' +
    '<b><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3.2 2.9-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="17" cy="9" r="2.4"/><path d="M15.6 14.3c2.3.1 4.2 1.6 4.9 4.7"/></svg>Teachers</b>' +
    '<small>' + (n == null ? "All batches" : n + " teacher" + (n === 1 ? "" : "s")) + '</small></button>';
  const CHIPS_RE = /<div class="axb-chips" role="tablist">([\s\S]*?)<\/div>/;
  /* a batch chip (even the one already picked) goes back to that batch */
  document.addEventListener("click", function(e){
    const b = e.target.closest && e.target.closest('[data-bx="pick"]'); if (!b || BT.view !== "teachers") return;
    BT.view = "batch"; saveView();
    setTimeout(render, 0);
  }, true);

  /* ---- the sheet ---- */
  const sheet0 = attSheet;
  attSheet = function(month){
    if (!batchesOn()) { BT.shown = ""; return sheet0.apply(this, arguments); }
    const b0 = sheet0.apply(this, arguments), out = BT.data[month];
    if (!out && BT.view !== "teachers") load(month);                      /* the chip's count, quietly */
    const n = out && out.teachers ? out.teachers.length : null;
    if (BT.view !== "teachers") { BT.shown = ""; return b0.replace(CHIPS_RE, (m, inner) => '<div class="axb-chips" role="tablist">' + TCHIP(n) + inner + '</div>'); }
    const cm = b0.match(CHIPS_RE);
    const chips = '<div class="axb-chips" role="tablist">' + TCHIP(n) + (cm ? cm[1].replace(/ class="axb-chip on"/g, ' class="axb-chip"').replace(/aria-selected="true"/g, 'aria-selected="false"') : "") + '</div>';
    const h = tGrid(month).replace('<div class="ax-scroll axb axbt" id="axScroll">', '<div class="ax-scroll axb axbt" id="axScroll">' + chips);
    if (BT.shown !== month && h.indexOf('id="axbtGrid"') >= 0) {           /* first look at a month: today in view */
      BT.shown = month;
      requestAnimationFrame(() => {
        const sc = document.getElementById("axScroll"), th = sc && sc.querySelector("#axbtGrid th.axb-d.today"), s0 = sc && sc.querySelector("#axbtGrid thead .axb-s");
        if (sc && th) sc.scrollLeft = Math.max(0, th.offsetLeft - (s0 ? s0.offsetWidth : 140) - th.offsetWidth * 3);
      });
    }
    return h;
  };

  async function load(month, force){
    if (!force && (BT.data[month] || BT.busy === month)) return;
    BT.busy = month;
    const out = await ownRpc("bteach_a", { p: { month: month } });
    if (BT.busy === month) BT.busy = "";
    BT.data[month] = out && out.result === "success" ? Object.assign(out, { at: Date.now() })
      : { err: out && out.error === "not_set_up" ? "The batch teachers' sheet is not set up on the server yet." : out && out.error === "signed_out" ? "Sign in again." : (out && out.error) || "Could not load" };
    if (batchesOn() && attTab() === "sheet" && curMonth() === month) render();
  }
  const ini = n => String(n || "").trim().split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "?";
  const LABEL = { held: "Held", sub: "Took as substitute", absent: "Teacher absent", off: "No class", covered: "Covered by another teacher", cov: "Cover planned", "": "" };
  function cellOf(list, ds, td){
    if (!list || !list.length) return { c: "", t: "", n: 0 };
    const took = list.filter(x => x.s === "held" || x.s === "sub"), sub = took.some(x => x.s === "sub");
    const abs = list.some(x => x.s === "absent"), open = list.filter(x => x.s === "").length, cov = list.some(x => x.s === "cov");
    const extra = (took.length && (abs || (open && ds <= td))) ? " more" : "";
    if (took.length) return { c: (sub ? "t-sub" : "t-held") + extra, t: String(took.length), n: took.length };
    if (abs) return { c: "t-abs", t: "Ab" };
    if (open && ds < td) return { c: "t-open", t: "·" };
    if (open && ds === td) return { c: "t-today", t: "○" };
    if (cov) return { c: "t-cov", t: "C" };
    if (open) return { c: "t-plan", t: "○" };
    if (list.some(x => x.s === "covered")) return { c: "t-covd", t: "↷" };
    if (list.some(x => x.s === "off")) return { c: "t-off", t: "—" };
    return { c: "", t: "" };
  }
  function tGrid(month){
    const out = BT.data[month];
    let h = '<div class="ax-scroll axb axbt" id="axScroll">';
    if (!out) { load(month); return h + '<div class="axb-load"><i></i></div></div>'; }
    if (out.at && Date.now() - out.at > 45000) load(month, true);                 /* fresh again in the background */
    if (out.err) return h + '<div class="ax-empty"><h2>Batch teachers</h2><p>' + esc(out.err) + '</p></div></div>';
    const ts = out.teachers || [], td = out.today || today();
    const y = +month.slice(0, 4), mo = +month.slice(5, 7), nd = new Date(y, mo, 0).getDate();
    const days = []; for (let d = 1; d <= nd; d++) days.push(month + "-" + String(d).padStart(2, "0"));
    const by = {}; (out.items || []).forEach(x => { const k = x.t + "|" + x.d; (by[k] = by[k] || []).push(x); });
    const bname = {}; (out.batches || []).forEach(b => { bname[b.batchId] = b.name || ""; });
    h += '<div class="axb-h axbt-h"><div><b>Batch teachers</b><span>' + esc(monthLabel(month)) + '</span></div><small>' + ts.length + ' teacher' + (ts.length === 1 ? "" : "s") +
      ' · from the batch attendance the teachers mark</small></div>';
    if (!ts.length) return h + '<div class="ax-empty"><h2>No batch teachers</h2><p>A teacher shows here once a batch has them as its teacher.</p></div></div>';
    h += '<table class="axb-g axbt-g" id="axbtGrid"><thead><tr><th class="axb-s">Teacher</th>' + days.map(ds => {
      const dt = parseYMD(ds); return '<th class="axb-d' + (ds === td ? " today" : "") + (ds > td ? " fut" : "") + '"><b>' + dt.getDate() + '</b><i>' + DOW[dt.getDay()].slice(0, 2) + '</i></th>'; }).join("") +
      '<th class="axb-t axbt-k" title="Batch classes taken (their own and as substitute)">Took</th><th class="axb-t" title="Of them, as substitute">Sub</th>' +
      '<th class="axb-t" title="Teacher absent on their own batch">Abs</th><th class="axb-t" title="Their batch class days not marked yet">Unm.</th></tr></thead><tbody>';
    const daily = days.map(() => 0);
    ts.forEach(t => {
      let took = 0, sub = 0, abs = 0, unm = 0;
      const cells = days.map((ds, i) => {
        const list = by[t.id + "|" + ds] || [];
        list.forEach(x => { if (x.s === "held" || x.s === "sub") { took++; daily[i]++; if (x.s === "sub") sub++; } else if (x.s === "absent") abs++; else if (x.s === "" && ds < td) unm++; });
        const c = cellOf(list, ds, td), tip = list.map(x => x.b + " · " + (x.s === "" ? (ds < td ? "Not marked" : "Class day") : LABEL[x.s] || x.s)).join("\n");
        return '<td class="axbt-c ' + c.c + '"' + (list.length ? ' data-btx="day" data-t="' + esc(t.id) + '" data-d="' + ds + '" title="' + esc(fmtDate(ds) + "\n" + tip) + '"' : "") + '>' + esc(c.t) + '</td>';
      }).join("");
      h += '<tr><th class="axb-s"><b>' + esc(t.name || t.id) + '</b><small>' + esc((t.batches || []).join(" · ") || t.id) + '</small></th>' + cells +
        '<td class="axb-t axbt-k">' + took + '</td><td class="axb-t axbt-sb">' + (sub || "") + '</td><td class="axb-t a">' + (abs || "") + '</td><td class="axb-t axbt-u">' + (unm || "") + '</td></tr>';
    });
    h += '</tbody><tfoot><tr><th class="axb-s">Classes</th>' + daily.map((n, i) => '<td>' + (days[i] > td || !n ? "" : n) + '</td>').join("") +
      '<td class="axb-t axbt-k">' + daily.reduce((a, b) => a + b, 0) + '</td><td class="axb-t" colspan="3"></td></tr></tfoot></table>';
    h += '<div class="axbt-leg"><span><i class="t-held">1</i>Took (own batch)</span><span><i class="t-sub">1</i>Took as substitute</span><span><i class="t-abs">Ab</i>Teacher absent</span>' +
      '<span><i class="t-open">·</i>Not marked</span><span><i class="t-plan">○</i>Class day</span><span><i class="t-cov">C</i>Cover planned</span><span><i class="t-covd">↷</i>Covered by another</span></div>' +
      '<p class="axb-foot">The number is how many batch classes the teacher took that day. Tap a day to see the batches — marks are given in Batches, or by the teachers on their page.</p>';
    return h + '</div>';
  }

  /* ---- a teacher's day: the batches, and the way into Batches ---- */
  function daySheet(tid, ds){
    const out = BT.data[curMonth()]; if (!out || !out.items) return;
    const t = (out.teachers || []).find(x => x.id === tid) || { name: tid };
    const list = out.items.filter(x => x.t === tid && x.d === ds), td = out.today || today();
    const bname = {}; (out.batches || []).forEach(b => { bname[b.batchId] = b.name || ""; });
    close(true);
    const el = document.createElement("div"); el.className = "axb-sh"; el.id = "axbtSheet";
    el.innerHTML = '<div class="axb-shin" role="dialog" aria-modal="true"><span class="axb-grab"></span><div class="axb-shh"><b>' + esc(t.name || tid) + ' · ' + esc(fmtDate(ds)) + '</b><small>' +
      list.length + ' batch class' + (list.length === 1 ? "" : "es") + '</small></div><div class="axbt-list">' + list.map(x => {
        const st = x.s === "" ? (ds < td ? "Not marked" : ds === td ? "Today" : "Class day") : LABEL[x.s] || x.s;
        const c = x.s === "held" ? "t-held" : x.s === "sub" ? "t-sub" : x.s === "absent" ? "t-abs" : x.s === "cov" ? "t-cov" : x.s === "covered" ? "t-covd" : x.s === "off" ? "t-off" : ds < td ? "t-open" : "t-plan";
        return '<div class="axbt-r"><i class="' + c + '"></i><span><b>' + esc(x.b) + '</b><small>' + esc(bname[x.b] || "") + '</small></span><em>' + esc(st) + '</em>' +
          '<button type="button" class="axbt-go" data-btx="go" data-b="' + esc(x.b) + '" data-d="' + ds + '">Open</button></div>'; }).join("") + '</div></div>';
    document.body.appendChild(el); BT.sheet = el;
    requestAnimationFrame(() => el.classList.add("in"));
  }
  function close(now){
    const el = document.getElementById("axbtSheet"); BT.sheet = null; if (!el) return;
    if (now) { el.remove(); return; }
    el.classList.remove("in"); setTimeout(() => el.remove(), 220);
  }
  function waitFor(sel, ms){
    return new Promise(res => { const t0 = Date.now(); (function look(){ const n = document.querySelector(sel); if (n) return res(n); if (Date.now() - t0 > ms) return res(null); setTimeout(look, 120); })(); });
  }
  async function goBatch(bid, ds){
    close(true);
    BT.view = "batch"; saveView();
    try { localStorage.setItem(KBID, bid); } catch (e) {}
    render();
    const chip = await waitFor('.axb-chip[data-id="' + CSS.escape(bid) + '"]', 6000);
    if (chip && !chip.classList.contains("on")) chip.click();
    const day = await waitFor('#axbGrid [data-bx="day"][data-d="' + ds + '"]', 6000);
    if (day) { day.scrollIntoView({ block: "nearest", inline: "center" }); day.classList.add("axbt-flash"); setTimeout(() => day.classList.remove("axbt-flash"), 1600); }
  }
  document.addEventListener("click", function(e){
    const b = e.target.closest && e.target.closest("[data-btx]");
    if (!b) { if (BT.sheet && e.target.id === "axbtSheet") close(); return; }
    if (b.dataset.btx === "tview") { if (BT.view !== "teachers") { BT.view = "teachers"; saveView(); render(); } return; }
    if (b.dataset.btx === "day") daySheet(b.dataset.t, b.dataset.d);
    else if (b.dataset.btx === "go") goBatch(b.dataset.b, b.dataset.d);
  });
  document.addEventListener("keydown", function(e){ if (e.key === "Escape" && BT.sheet) close(); });

  /* ---- styles ---- */
  (function(){
    if (document.getElementById("axbtCss1")) return;
    const st = document.createElement("style"); st.id = "axbtCss1";
    st.textContent =
      ".axbt-chip b{display:inline-flex;align-items:center;gap:6px}.axbt-chip svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}" +
      ".axbt-chip{border-style:dashed}.axbt-chip.on{border-style:solid}" +
      ".axbt-h>div b{font-size:17px}" +
      ".axbt-g .axb-s{min-width:142px;max-width:142px}" +
      ".axbt-c{font-weight:800;font-size:12px;cursor:default;position:relative}" +
      ".axbt-c[data-btx]{cursor:pointer}.axbt-c[data-btx]:active{filter:brightness(1.3)}" +
      ".t-held{background:rgba(45,212,164,.16);color:#2dd4a4}" +
      ".t-sub{background:rgba(147,197,253,.16);color:#93c5fd}" +
      ".t-abs{background:rgba(255,154,166,.15);color:#ff9aa6;font-size:10.5px}" +
      ".t-open{color:#fcd34d;font-size:18px;line-height:1}" +
      ".t-today{color:#ffe6a6}" +
      ".t-plan{color:rgba(250,246,238,.32);font-size:11px}" +
      ".t-cov{color:#93c5fd;font-size:10.5px;box-shadow:inset 0 0 0 1px rgba(147,197,253,.45);border-radius:6px}" +
      ".t-covd{color:rgba(250,246,238,.45)}" +
      ".t-off{color:rgba(250,246,238,.35)}" +
      ".axbt-c.more::after{content:'';position:absolute;top:4px;right:4px;width:5px;height:5px;border-radius:50%;background:#fcd34d}" +
      ".axbt-k{color:#faf6ee;font-weight:800}.axbt-sb{color:#93c5fd}.axbt-u{color:#fcd34d}" +
      ".axbt-leg{position:sticky;left:0;display:flex;flex-wrap:wrap;gap:8px 14px;margin:12px 14px 0;font-size:11.5px;color:rgba(250,246,238,.68);max-width:min(620px,calc(100vw - 28px))}" +
      ".axbt-leg span{display:inline-flex;align-items:center;gap:6px}" +
      ".axbt-leg i{display:inline-grid;place-items:center;min-width:22px;height:20px;padding:0 3px;border-radius:6px;font-style:normal;font-weight:800;font-size:11px}" +
      ".axbt-list{display:flex;flex-direction:column;gap:8px;margin-top:12px}" +
      ".axbt-r{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;background:rgba(3,27,19,.45);border:1px solid rgba(201,169,110,.16)}" +
      ".axbt-r > i{flex:none;width:10px;height:10px;border-radius:50%;background:currentColor}" +
      ".axbt-r > i.t-plan,.axbt-r > i.t-off,.axbt-r > i.t-covd{background:rgba(250,246,238,.3)}.axbt-r > i.t-open{background:#fcd34d}" +
      ".axbt-r span{flex:1;min-width:0}.axbt-r b{display:block;font-size:14px}.axbt-r small{display:block;font-size:11.5px;color:rgba(250,246,238,.55);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      ".axbt-r em{font-style:normal;font-size:12px;font-weight:700;color:rgba(250,246,238,.8);white-space:nowrap}" +
      ".axbt-go{flex:none;height:34px;padding:0 14px;border-radius:999px;border:1px solid rgba(228,201,135,.45);background:rgba(228,201,135,.12);color:#f1dca3;font:700 12.5px/1 'Manrope',system-ui,sans-serif;cursor:pointer}" +
      "#axbGrid td.axbt-flash{animation:axbtFlash 1.5s ease}" +
      "@keyframes axbtFlash{0%,60%{box-shadow:inset 0 0 0 2px #ffe6a6;background:rgba(255,230,166,.18)}100%{box-shadow:none}}" +
      "@media (prefers-reduced-motion:reduce){#axbGrid td.axbt-flash{animation:none;box-shadow:inset 0 0 0 2px #ffe6a6}}";
    document.head.appendChild(st);
  })();
})();
