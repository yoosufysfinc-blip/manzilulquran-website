/* =================================================================
   focus.v8.js — THE DEMO ADMIN CLASS SHEET, ONE STUDENT AT A TIME (2026-12-06)
   v8 (2026-12-30, needs clsdemo-lock-v1.sql) = v7 + the student sign-in is always on (Class tab → Access shows it, no
     switch); a date of birth added later in the Student tab goes to the sign-in at once.
   v7 (2026-12-17) = v6 + a Group button in the bar at the bottom (beside WhatsApp, Chat, Share link and Student
     view) that opens the student's WhatsApp group at once — shown when the class has a group link (Links → WhatsApp
     group). The bar fits however many buttons it has.
   v6 (2026-12-17) = v5 + the WhatsApp button (the bar at the bottom, and ⋯ → WhatsApp) opens a direct chat with the
     student's number — just a greeting with the name, no link (Share link, right beside it, sends the link).
   v5 (2026-12-11) = v4 + (styles: focus.v3.css, unchanged; a few more below)
   · OVERVIEW → LEARNING: what the student learns from, as one thread — each book with its lessons, the Hifz report,
     the Hifz Learning app — behind one button ("Books & Hifz · 3 ▾"). They open inside the page (inview.v1.js).
     They are still added in Class; "Change in Class ›" goes there.
   · the list shows a small "No Hifz link" label on a Hifz class without its report link
   · make-ups are off: Present counts every class held (an extra class too); Absent as marked
   v4 (2026-12-10) = v3 + (styles: focus.v3.css, unchanged)
   · Calendars: only the calendar running now (and one already given for later) is listed to edit — the old ones
     from before a renewal are not shown. With nothing running, the last calendar shows (to renew from).
   · ANOTHER TIME ON SOME DAYS (times.v1.js): the class's time on the card says it ("7:00 PM · Fri 7:30 PM"), the
     Class form has "Another time on some days?" under Time; who is free follows each day's time.
   · This month's card: make-ups and extra classes are counted inside Present; Absent leaves out the absences that
     were made up (the attendance's reading). No separate Made up / Extra boxes.
   v3 (2026-12-10) = v2 +
   · Calendars list: each calendar is one tidy row — the dates on top, "Now / Next / Done" beside them, the class
     days and links under them with a small Edit (and Remove for a coming one); a tap on the row edits it.
     (v2's Edit button took the width of a small window's class and squeezed the dates.)
   · Swipe the sheet left or right for the next or the last tab (Overview · Class · Student).
   · This month's card: make-ups and extra classes (extra.v1.js — the attendance's reading): Present counts the
     make-ups, "Made up" and "Extra" show when there are any.
   v2 (2026-12-09) = v1 +
   · PAUSE a class from the student sheet (⋯ → Pause class): first day off, restart day (or "not decided"),
     reason — the same pauses the attendance keeps on the class (plan.pauses). A card on the Overview shows
     the pause with Change · Restart · Remove.
   · A calendar's days can be changed later (Calendars → Edit: 30 → 35 / 40), as long as it does not run
     into the next calendar.
   · Overview: a Chat button beside WhatsApp / Share link when the class chat is on.
   · WhatsApp to the student carries the class sheet link.
   · Delete class sheet: a tick ("I understand…") before the delete buttons work.
   · Tabs slide left / right, quickly; the sheet's height follows smoothly (no jump on a phone).
     "No teacher" opens the Class tab and shows the teacher box without popping the phone's picker.
   Loaded last on /portal/demo/classes/ (after standalone.v1.js). Demo only (prefix clsdemo_).
   Replaces calpanel.v2.js and onetruth.v1.js on this page.

   · LIST — one calm row per class sheet: name, class time, course · teacher and the calendar
     (a thin bar + "Due 5 Jan" / "Ended 2 Dec" / "No calendar"). Chips on top filter by what needs a hand.
   · STUDENT SHEET (tap a row) — Overview (calendar + Renew, this month's attendance, what is missing),
     Class (course, language, teacher, days, time, minutes, joining date, calendar days, links, sign-in,
     chat) and Student (name and personal details). A save writes the MAIN record — the class
     (clsdemo_plans) or the student (clsdemo_students) — and the class sheet, its calendars and the
     sign-in follow. Changes made in the attendance reach the sheet the same way (checked after a load).
   · CALENDAR = the student's own cycle. The first one runs from the joining date, 36 days. Renew (fee
     paid) makes the next one from the DUE DATE — the joining day of the next month — 36 days, same Meet
     link; the old one's days from the due date on are cut, so the student sees one calendar. A late
     renewal keeps the due date; changing the start by hand moves the cycle to that day.
     Nothing makes calendars for everyone at once.
   · CHAT per student, OFF until switched on (Class → Access). Needs clsdemo-chat-switch-v1.sql.
   PUBLISHED FILES ARE IMMUTABLE — create focus.v9.js to change this.
   ================================================================= */
(function(){
"use strict";
if(String(window.MQ_SUPABASE_PREFIX || "").trim() !== "clsdemo_") return;
const A = window.TA_API, CS = window.CalSync;
if(!A || !CS){ console.error("focus.v3.js needs teachers-admin and calsync.v1.js"); return; }
const TA = A.TA;
const $ = id => document.getElementById(id);
const esc = s => escapeHtml(s == null ? "" : String(s));
const RM = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
const COARSE = window.matchMedia ? matchMedia("(pointer: coarse)") : { matches: false };
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const MON = MONTHS.map(m => m.slice(0, 3));
const WK = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const FULL = { Mon:"Monday", Tue:"Tuesday", Wed:"Wednesday", Thu:"Thursday", Fri:"Friday", Sat:"Saturday", Sun:"Sunday" };
const DOW = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const LANGS = ["Malayalam","English","Tamil","Urdu","Kannada","Hindi","Arabic"];
const MINS = [30, 40, 45, 50, 60];
const CCS = ["91","971","966","974","965","968","973","44","1","60","65"];
const CAL_DEFAULT = 36, CAL_MAX = 40, DUE_SOON = 5;
const PEND = [["guardian","Parent"], ["dob","Date of birth"], ["gender","Gender"], ["email","Email"], ["address","Address"]];
const SF = ["name","guardian","whatsappCC","whatsapp","phone","dob","gender","email","address","notes"];

/* ---------------- small helpers ---------------- */
const pad = n => String(n).padStart(2, "0");
const today = () => (typeof istTodayISO === "function" ? istTodayISO() : new Date(Date.now() + 330 * 6e4).toISOString().slice(0, 10));
const iso = v => { const s = String(v || ""); return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : (s && typeof toDateInput === "function" ? toDateInput(v) : ""); };
function addD(ds, n){ const d = new Date(ds + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function span(a, b){ return Math.round((Date.parse(b) - Date.parse(a)) / 864e5) + 1; }
function dim(y, m){ return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
function shiftMonth(ds, n, day){ let y = +ds.slice(0, 4), m = +ds.slice(5, 7) + n; while(m > 12){ m -= 12; y++; } while(m < 1){ m += 12; y--; } return y + "-" + pad(m) + "-" + pad(Math.min(day, dim(y, m))); }
function dowOf(ds){ return DOW[new Date(ds + "T00:00:00Z").getUTCDay()]; }
/* "5 Jan" — the year only for a date more than five months away */
function fmt(ds){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(ds || "")) return ds || "—";
  const d = new Date(ds + "T00:00:00Z"), far = Math.abs(Date.parse(ds) - Date.parse(today())) > 150 * 864e5;
  return d.getUTCDate() + " " + MON[d.getUTCMonth()] + (far ? " " + d.getUTCFullYear() : "");
}
const initials = n => String(n || "?").split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join("").toUpperCase();
const digitsOf = v => String(v || "").replace(/\D/g, "");
const last10 = v => digitsOf(v).slice(-10);
const ok = out => !!(out && out.result === "success");
const errOf = (out, fb) => (out && (out.missing ? "The server is not ready for this yet" : out.error)) || fb || "Not saved";
const rpc = (fn, body) => mqAdminFn(fn, body || {}).catch(err => ({ result: "error", error: String(err && err.message || err) }));
const sheets = () => (typeof classes !== "undefined" ? classes : []);
const sheetById = id => sheets().find(c => c["Class ID"] === id) || null;
const sid = c => String((c && (c["mqId"] || c["Student ID"])) || "").toUpperCase();
const isTestId = id => /^TEST-/i.test(String(id || ""));
const offOf = days => WK.filter(d => days.indexOf(d) < 0).map(d => FULL[d]);
const timeOf = (c, p) => (p && /^\d{1,2}:\d{2}$/.test(p.time || "") ? p.time : c["Class Time"] || "");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const linksOf = k => (Array.isArray(k && k.links) ? k.links : []).filter(x => x && x !== "#");
function cleanLink(v){ v = String(v || "").trim(); if(v && !/^https?:\/\//i.test(v) && /^[\w.-]+\.[a-z]{2,}/i.test(v)) v = "https://" + v; return v; }
const linkOk = v => /^https:\/\/\S+\.\S+/i.test(v);
const ICON = {
  more: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2a8.8 8.8 0 00-7.6 13.2L3.2 21l4.7-1.2A8.8 8.8 0 1012 3.2z"/><path d="M9 8.6c.2-.5.5-.5.8-.5h.5c.2 0 .4.1.5.4l.7 1.6c.1.3 0 .5-.1.7l-.5.6c.6 1.1 1.4 1.9 2.5 2.5l.6-.5c.2-.2.5-.2.7-.1l1.6.7c.3.1.4.3.4.5v.5c0 .3 0 .6-.5.8-.6.3-1.6.4-3.2-.4-1.5-.8-2.8-2.1-3.6-3.6-.8-1.6-.7-2.6-.4-3.2z"/></svg>',
  link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/></svg>',
  eye: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  chev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  pen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
  grp: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8.5" r="3"/><circle cx="16.5" cy="9.5" r="2.4"/><path d="M3.5 19c.6-3 2.9-4.6 5.5-4.6s4.9 1.6 5.5 4.6M14.6 15c2.6-.4 4.9.9 5.6 3.4"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 01-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1121 12z"/><path d="M8.5 11h.01M12 11h.01M15.5 11h.01"/></svg>'
};

/* =================================================================
   1 · THE MODEL — what a class sheet is, from its main records
   ================================================================= */
/* the class behind a sheet: the running one, else the student's latest */
function planOf(c){
  if(!c || !TA.loaded) return null;
  const run = A.planOfSheet(c); if(run) return run;
  const id = sid(c); if(!id) return null;
  const ps = (TA.plans || []).filter(p => String(p.studentId || "").toUpperCase() === id);
  if(!ps.length) return null;
  return ps.slice().sort((a, b) => (A.sameCourse(b.course, c["Course"]) - A.sameCourse(a.course, c["Course"])) ||
    String(b.startDate || "").localeCompare(String(a.startDate || "")))[0];
}
const stOf = c => (TA.students || {})[sid(c)] || null;
const tOf = id => (id ? (TA.teachers || []).find(t => t.id === id) || null : null);
const runs = p => !!p && A.planRunning(p, today());
function pauseOn(p, ds){ return (Array.isArray(p && p.pauses) ? p.pauses : []).find(z => z && z.from && z.from <= ds && (!z.until || z.until >= ds)) || null; }
const joinOf = (c, p) => iso(p && p.startDate) || iso(c && c["Join Date"]) || today();
const calDaysOf = p => Math.max(1, Math.min(CAL_MAX, Math.round(+(p && p.calDays) || CAL_DEFAULT)));
function calsOf(c){
  return (c && Array.isArray(c.calendars) ? c.calendars : [])
    .filter(k => k && k.active !== false && /^\d{4}-\d{2}-\d{2}/.test(String(k.startDate || "")))
    .map(k => { const s = String(k.startDate).slice(0, 10); return Object.assign({}, k, { s: s, e: addD(s, Math.max(1, +k.days || 1) - 1) }); })
    .sort((a, b) => a.s < b.s ? -1 : a.s > b.s ? 1 : 0);
}
/* the next due date after a calendar that started on `start`: the same day next month — a cycle
   clamped at a short month's end (31 → 28 Feb) goes back to the joining day afterwards */
function dueAfter(start, joinDay){
  const d = +start.slice(8, 10), last = dim(+start.slice(0, 4), +start.slice(5, 7));
  return shiftMonth(start, 1, d === last && joinDay > d ? joinDay : d);
}
/* the cycle running today: the latest due date on or before today (the joining day if it is ahead) */
function cycleStart(join){
  const t = today(); if(join >= t) return join;
  const jd = +join.slice(8, 10); let s = join;
  for(let i = 0; i < 400; i++){ const n = dueAfter(s, jd); if(n > t) return s; s = n; }
  return s;
}
function classDaysIn(k, from){
  const off = Array.isArray(k.weeklyOff) ? k.weeklyOff : [];
  let n = 0;
  for(let d = from && from > k.s ? from : k.s; d <= k.e; d = addD(d, 1)) if(off.indexOf(FULL[dowOf(d)]) < 0) n++;
  return n;
}
function infoOf(c){
  const p = planOf(c), st = stOf(c), t = today();
  const on = (c["Status"] || "Active") === "Active" && (!p || runs(p));
  const cals = calsOf(c), jd = +joinOf(c, p).slice(8, 10);
  const I = { c: c, p: p, st: st, on: on, cals: cals, cur: null, next: [], latest: null, due: "", state: "ok", tone: "calm", label: "", pct: 0, left: 0, bar: null };
  I.cur = cals.filter(k => k.s <= t && k.e >= t).pop() || null;
  I.next = cals.filter(k => k.s > t);
  I.latest = cals.length ? cals[cals.length - 1] : null;
  if(I.latest) I.due = dueAfter(I.latest.s, jd);
  if(!on){
    I.state = "off"; I.tone = "mute";
    const d = iso((p && (p.endDate || p.inactiveAt)) || "");
    I.label = d ? "Off since " + fmt(d) : "Inactive";
  } else if(!cals.length){ I.state = "none"; I.tone = "bad"; I.label = "No calendar"; }
  else if(!I.cur && !I.next.length){ I.state = "ended"; I.tone = "bad"; I.label = "Ended " + fmt(I.latest.e); }
  else if(I.next.length){ I.state = "renewed"; I.tone = "good"; I.label = "Till " + fmt(I.latest.e); }
  else {
    /* the fee's due date — unless this calendar runs out before it (a short calendar) */
    const dd = span(t, I.due) - 1, de = span(t, I.cur.e) - 1;
    if(de < dd && de <= DUE_SOON){ I.state = "due"; I.tone = "warn"; I.label = "Ends " + fmt(I.cur.e); }
    else {
      I.state = dd <= DUE_SOON ? "due" : "ok"; I.tone = I.state === "due" ? "warn" : "calm";
      I.label = (dd < 0 ? "Was due " : "Due ") + fmt(I.due);
    }
  }
  const z = on && p ? pauseOn(p, t) : null;
  if(z){ I.paused = z; I.state = "paused"; I.tone = "mute"; I.label = "Paused" + (z.until ? " · back " + fmt(addD(z.until, 1)) : ""); }
  const k = I.cur || (I.state === "ended" || !on ? I.latest : I.next[0]) || null;
  if(k){
    I.bar = k;
    I.pct = t < k.s ? 0 : t > k.e ? 1 : Math.min(1, span(k.s, t) / Math.max(1, +k.days || 1));
    I.left = I.cur ? classDaysIn(I.cur, t) : 0;
  }
  I.issues = issuesOf(I);
  return I;
}
function issuesOf(I){
  const out = [], p = I.p, c = I.c, st = I.st, t = today();
  if(!I.on) return out;
  if(p && !p.teacherId) out.push({ k: "teacher", t: "No teacher" });
  /* a Meet link is missing when the class says so, or a running / coming calendar has none (an ended one is the Ended state's matter) */
  const live = I.cals.filter(k => k.e >= t);
  if(p && (p.noMeet || (live.length && !live.some(k => linksOf(k).length)))) out.push({ k: "meet", t: "No Meet link" });
  if(st && !st.test && !isTestId(st.id)){
    const miss = PEND.filter(([k]) => !String(st[k] || "").trim()).map(x => x[1]);
    if(miss.length) out.push({ k: "details", t: miss.length + " detail" + (miss.length === 1 ? "" : "s") + " missing", sub: miss.join(", ") });
  }
  if(/hifz/i.test(String((p && p.course) || c["Course"] || "")) && !String(c["Hifz Link"] || "").trim()) out.push({ k: "hifz", t: "No Hifz link" });
  return out;
}
const RANK = { ended: 0, none: 1, due: 2, ok: 3, renewed: 4, paused: 5, off: 6 };

/* =================================================================
   2 · THE LIST
   ================================================================= */
const FS = { chip: "all", sig: "", rendered: 0, open: "", tab: "ov", F: null, F0: null, S: null, S0: null, busy: false,
  att: {}, chat: { on: {}, missing: false, loaded: false }, sync: { at: 0, busy: false }, rec: { at: 0, busy: false, tried: {} }, menu: false };
const CHIPS = [["all", "All"], ["due", "Due"], ["ended", "Ended"], ["none", "No calendar"], ["issues", "Missing"], ["paused", "Paused"], ["off", "Off"]];
const inChip = (I, k) => k === "all" ? true : k === "issues" ? (I.on && I.issues.length > 0) : I.state === k;

function rowHtml(I, i, enter){
  const c = I.c, p = I.p, t = p ? tOf(p.teacherId) : null, tm = timeOf(c, p), course = (p && p.course) || c["Course"] || "—";
  const test = isTestId(sid(c)) || (p && (p.testStudent || p.testCopy));
  const who = !p ? '<em class="fr-mute">No class</em>' : t ? esc(t.name) : '<em class="fr-warn">No teacher</em>';
  return `<button type="button" class="fr t-${I.tone}${enter && i < 14 ? " in" : ""}" style="--i:${Math.min(i, 13)}" data-fr="${esc(c["Class ID"])}">
    <span class="fr-dot ${I.on ? (I.paused ? "pz" : "on") : "off"}" aria-hidden="true"></span>
    <span class="fr-mid"><span class="fr-n"><b>${esc((I.st && I.st.name) || c["Student Name"] || sid(c) || "—")}</b>${I.issues.some(x => x.k === "hifz") ? '<em class="fr-hz">No Hifz link</em>' : ""}${I.issues.length ? `<i class="fr-iss" title="${esc(I.issues.map(x => x.t).join(" · "))}">${I.issues.length}</i>` : ""}${test ? '<em class="fr-tag">Test</em>' : ""}</span>
      <span class="fr-s">${esc(course)}<i aria-hidden="true">·</i>${who}</span></span>
    <span class="fr-r"><b class="fr-t"${p && window.MQTimes && MQTimes.extra(p).length ? ` title="${esc(MQTimes.label(p))}"` : ""}>${tm ? esc(formatTime(tm)) : "—"}${p && window.MQTimes && MQTimes.extra(p).length ? '<sup class="fr-tx" aria-label="another time on some days">+' + MQTimes.extra(p).length + '</sup>' : ""}</b><em class="fr-due">${esc(I.label)}</em></span>
    ${I.bar ? `<span class="fr-bar" aria-hidden="true"><i style="--p:${I.pct.toFixed(3)}"></i></span>` : ""}
  </button>`;
}
function sortInfos(list, how){
  const nm = I => String((I.st && I.st.name) || I.c["Student Name"] || "").toLowerCase();
  const tm = I => { const t = timeOf(I.c, I.p); return /^\d{1,2}:\d{2}$/.test(t) ? t.padStart(5, "0") : "99:99"; };
  if(how === "time") return list.sort((a, b) => (!a.on - !b.on) || tm(a).localeCompare(tm(b)) || nm(a).localeCompare(nm(b)));
  if(how === "nameAsc") return list.sort((a, b) => nm(a).localeCompare(nm(b)));
  if(how === "joinDesc") return list.sort((a, b) => joinOf(b.c, b.p).localeCompare(joinOf(a.c, a.p)));
  if(how === "createdDesc") return list;   /* applyView already put them in this order */
  return list.sort((a, b) => (RANK[a.state] - RANK[b.state]) || String(a.due || "9").localeCompare(String(b.due || "9")) || tm(a).localeCompare(tm(b)) || nm(a).localeCompare(nm(b)));
}
/* applyView (in the page) filters by search / course / status, then calls this */
renderList = function(items){
  const box = $("listContent"); if(!box) return;
  if(!sheets().length){
    box.innerHTML = `<div class="fs-empty"><b>No class sheets yet</b><span>Tap <b>+</b> to make the first class.</span></div>`;
    paintChips(); return;
  }
  const how = ($("sortBy") || {}).value || "due";
  const sig = [FS.chip, how, ($("filterCourse") || {}).value, ($("filterStatus") || {}).value, sheets().length, TA.loaded].join("|");
  const enter = sig !== FS.sig && !RM.matches;
  FS.sig = sig;
  const all = items.map(infoOf);
  const list = sortInfos(all.filter(I => inChip(I, FS.chip)), how);
  box.innerHTML = list.length ? `<div class="fr-list">${list.map((I, i) => rowHtml(I, i, enter)).join("")}</div>`
    : `<div class="fs-empty"><b>Nothing here</b><span>${FS.chip === "all" ? "No class sheet matches the search." : "No one in “" + esc((CHIPS.find(x => x[0] === FS.chip) || [, ""])[1]) + "” right now."}</span></div>`;
  paintChips();
  setTimeout(() => { const rc = $("resultCount"); if(rc) rc.textContent = list.length + " of " + sheets().length; }, 0);
};
/* the chips: how many need what — counted over every sheet, not the search */
function paintChips(){
  const host = $("fsChips"); if(!host) return;
  const infos = sheets().map(infoOf);
  const n = {}; CHIPS.forEach(([k]) => { n[k] = infos.filter(I => inChip(I, k)).length; });
  if(FS.chip !== "all" && !n[FS.chip]) FS.chip = "all";
  host.innerHTML = CHIPS.filter(([k]) => k === "all" || n[k]).map(([k, l]) =>
    `<button type="button" class="fs-chip c-${k}${FS.chip === k ? " on" : ""}" data-chip="${k}" aria-pressed="${FS.chip === k}">${l}<b>${n[k]}</b></button>`).join("");
}
updateStats = function(){
  const total = sheets().length, active = sheets().filter(c => (c["Status"] || "Active") === "Active").length;
  const wc = $("wsCountIndividual"); if(wc) wc.textContent = total;
  ["statTotal", "statActive", "statInactive"].forEach((id, i) => { const el = $(id); if(el) el.textContent = [total, active, total - active][i]; });
  paintChips();
};
/* "Needs attention" is now the chips and each row's own state */
renderAlerts = function(){ const b = $("alerts"); if(b){ b.classList.remove("show"); b.hidden = true; } };

function setupList(){
  const ws = $("wsIndividual"); if(!ws || $("fsChips")) return;
  const chips = document.createElement("div");
  chips.id = "fsChips"; chips.className = "fs-chips"; chips.setAttribute("role", "group"); chips.setAttribute("aria-label", "Show");
  const wrap = ws.querySelector(".list-wrap"); ws.insertBefore(chips, wrap);
  chips.addEventListener("click", ev => {
    const b = ev.target.closest("[data-chip]"); if(!b) return;
    FS.chip = FS.chip === b.dataset.chip && b.dataset.chip !== "all" ? "all" : b.dataset.chip;
    if(typeof applyView === "function") applyView();
  });
  $("listContent").addEventListener("click", ev => {
    const r = ev.target.closest("[data-fr]"); if(!r) return;
    openSheet(r.dataset.fr, "ov");
  });
  const st = $("sortBy");
  if(st && !st.querySelector('option[value="due"]')){
    st.insertAdjacentHTML("afterbegin", '<option value="due">Renewal first</option><option value="time">Class time</option>');
    st.value = "due";
  }
}

/* =================================================================
   3 · THE STUDENT SHEET
   ================================================================= */
function ensureSheet(){
  if($("fsModal")) return;
  const d = document.createElement("div");
  d.className = "modal-backdrop sheet-backdrop fs-back"; d.id = "fsModal";
  d.innerHTML = `<div class="modal fs-sheet" role="dialog" aria-modal="true" aria-labelledby="fsName">
    <div class="sheet-grab" aria-hidden="true"></div>
    <div class="fs-head" id="fsHead"></div>
    <div class="fs-tabs" role="tablist" id="fsTabs">
      <button type="button" role="tab" data-fs="tab" data-v="ov">Overview</button><button type="button" role="tab" data-fs="tab" data-v="class">Class</button><button type="button" role="tab" data-fs="tab" data-v="student">Student</button><i class="fs-thumb" aria-hidden="true"></i></div>
    <div class="fs-body" id="fsBody"></div>
    <div class="fs-foot" id="fsFoot" hidden></div>
    <div class="fs-menu" id="fsMenu" role="menu" hidden></div>
  </div>`;
  document.body.appendChild(d);
  d.addEventListener("click", onClick);
  d.addEventListener("input", onInput);
  d.addEventListener("change", onInput);
  if(typeof sheetDrag === "function") sheetDrag([d.querySelector(".sheet-grab"), $("fsHead")], d.querySelector(".fs-sheet"), () => closeSheet());
}
function dirty(){
  return (FS.F && FS.F0 && JSON.stringify(FS.F) !== JSON.stringify(FS.F0)) || (FS.S && FS.S0 && JSON.stringify(FS.S) !== JSON.stringify(FS.S0));
}
function closeSheet(force){
  if(!force && dirty() && !confirm("Leave without saving the changes?")) return;
  FS.open = ""; FS.F = FS.F0 = FS.S = FS.S0 = null; FS.menu = false;
  closeModal("fsModal");
  const u = new URL(location.href);
  if(u.searchParams.has("cal") || u.searchParams.has("s")){ u.searchParams.delete("cal"); u.searchParams.delete("s"); history.replaceState(null, "", u.toString()); }
}
function openSheet(classId, tab){
  const c = sheetById(classId); if(!c){ toast("Class sheet not found", true); return; }
  ensureSheet();
  FS.open = classId; FS.tab = tab || "ov"; FS.F = FS.F0 = FS.S = FS.S0 = null; FS.menu = false;
  paintSheet(true);
  openModal("fsModal");
  loadAtt(false).then(() => { if(FS.open === classId && FS.tab === "ov") paintBody(false); });
}
function curInfo(){ const c = sheetById(FS.open); return c ? infoOf(c) : null; }
function paintSheet(first){
  const I = curInfo(); if(!I){ closeSheet(true); return; }
  const c = I.c, st = I.st, name = (st && st.name) || c["Student Name"] || sid(c);
  const status = !I.on ? ["mute", "Off"] : I.paused ? ["mute", "Paused"] : ["good", "Active"];
  $("fsHead").innerHTML = `<span class="fs-av" aria-hidden="true">${esc(initials(name))}</span>
    <span class="fs-ht"><b id="fsName">${esc(name)}</b><small>${esc([sid(c), (I.p && I.p.course) || c["Course"]].filter(Boolean).join(" · "))}</small></span>
    <span class="fs-st t-${status[0]}">${status[1]}</span>
    <button type="button" class="fs-ib" data-fs="more" aria-label="More" aria-haspopup="menu" aria-expanded="${FS.menu}">${ICON.more}</button>
    <button type="button" class="fs-ib" data-fs="close" aria-label="Close">${ICON.x}</button>`;
  paintTabs();
  paintBody(first);
  paintMenu();
}
function paintTabs(){
  const tabs = $("fsTabs"); if(!tabs) return;
  const i = ["ov", "class", "student"].indexOf(FS.tab);
  tabs.style.setProperty("--x", i);
  tabs.querySelectorAll("[data-fs=tab]").forEach(b => { const on = b.dataset.v === FS.tab; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
}
function paintBody(anim){
  const I = curInfo(); if(!I) return;
  const body = $("fsBody"), foot = $("fsFoot"), sheet = body.closest(".fs-sheet");
  const h0 = (anim === 1 || anim === -1) && sheet && !RM.matches ? sheet.getBoundingClientRect().height : 0;
  if(FS.tab === "class" && !FS.F) startClassForm(I);
  if(FS.tab === "student" && !FS.S) startStudentForm(I);
  const keep = document.activeElement && body.contains(document.activeElement) ? (document.activeElement.dataset.ff || document.activeElement.dataset.sf || "") : "";
  const cls = anim === 1 ? " in fwd" : anim === -1 ? " in back" : anim ? " in" : "";
  body.innerHTML = `<div class="fs-pane${cls}">${FS.tab === "class" ? classHtml(I) : FS.tab === "student" ? studentHtml(I) : overviewHtml(I)}</div>`;
  if(anim === 1 || anim === -1) body.scrollTop = 0;
  if(keep){ const el = body.querySelector('[data-ff="' + keep + '"],[data-sf="' + keep + '"]'); if(el) try{ el.focus({ preventScroll: true }); }catch(x){} }
  foot.hidden = FS.tab === "ov";
  if(FS.tab === "class") foot.innerHTML = `<button type="button" class="btn-ghost" data-fs="undo"${dirty() ? "" : " disabled"}>Undo</button><button type="button" class="btn-solid" data-fs="saveclass"${FS.F && JSON.stringify(FS.F) !== JSON.stringify(FS.F0) && !FS.busy ? "" : " disabled"}>${FS.busy ? "Saving…" : "Save class"}</button>`;
  if(FS.tab === "student") foot.innerHTML = `<button type="button" class="btn-ghost" data-fs="undo"${dirty() ? "" : " disabled"}>Undo</button><button type="button" class="btn-solid" data-fs="savestudent"${FS.S && JSON.stringify(FS.S) !== JSON.stringify(FS.S0) && !FS.busy ? "" : " disabled"}>${FS.busy ? "Saving…" : "Save student"}</button>`;
  if(h0) glideHeight(sheet, h0);
}
/* v2 · the sheet grows / shrinks to the new tab smoothly instead of jumping */
function glideHeight(sheet, h0){
  const h1 = sheet.getBoundingClientRect().height;
  if(Math.abs(h1 - h0) < 4) return;
  clearTimeout(sheet._gh);
  sheet.style.transition = "none"; sheet.style.height = h0 + "px";
  void sheet.offsetHeight;
  sheet.style.transition = "height .24s cubic-bezier(.3,.85,.3,1)"; sheet.style.height = h1 + "px";
  sheet._gh = setTimeout(() => { sheet.style.height = ""; sheet.style.transition = ""; }, 280);
}
function refreshFoot(){
  const b = $("fsFoot"); if(!b || b.hidden) return;
  const ch = FS.tab === "class" ? FS.F && JSON.stringify(FS.F) !== JSON.stringify(FS.F0) : FS.S && JSON.stringify(FS.S) !== JSON.stringify(FS.S0);
  const s = b.querySelector("[data-fs=saveclass],[data-fs=savestudent]"), u = b.querySelector("[data-fs=undo]");
  if(s) s.disabled = !ch || FS.busy;
  if(u) u.disabled = !ch || FS.busy;
}

/* ---------------- Overview ---------------- */
function overviewHtml(I){
  const k = I.bar, t = today(), rn = I.state === "due" || I.state === "ended";
  let cal;
  if(!I.cals.length){
    cal = `<section class="fs-card fs-calc t-bad">
      <div class="fs-r1"><b>No calendar yet</b></div>
      <p class="fs-mute">The student sees no class days.</p>
      <div class="fs-acts">${I.on ? '<button type="button" class="btn-solid" data-fs="first">Make calendar</button>' : ""}</div></section>`;
  } else {
    const next = I.next[0];
    cal = `<section class="fs-card fs-calc t-${I.tone}">
      <div class="fs-r1"><b>${esc(fmt(k.s))} → ${esc(fmt(k.e, true))}</b><em class="fs-pill t-${I.tone}">${esc(I.label)}</em></div>
      <div class="fs-meter" aria-hidden="true"><i style="--p:${I.pct.toFixed(3)}"></i></div>
      <div class="fs-r2">${I.cur ? `<span><b>${I.left}</b> class${I.left === 1 ? "" : "es"} left</span>` : `<span>${k.s > t ? "Starts " + esc(fmt(k.s)) : "Ended " + esc(fmt(k.e))}</span>`}
        <span>${+k.days || 1} days</span>${I.due && I.state !== "renewed" && !/due/i.test(I.label) ? `<span>Due ${esc(fmt(I.due))}</span>` : ""}${next && I.cur ? `<span>Next from ${esc(fmt(next.s))}</span>` : ""}</div>
      ${I.on ? `<div class="fs-acts"><button type="button" class="${rn ? "btn-solid" : "btn-outline"} fs-renew" data-fs="renew">${rn ? "Renew" : "Renew early"}</button>
        <button type="button" class="fs-text" data-fs="cals" aria-expanded="${!!FS.calsOpen}">${liveCals(I).length > 1 ? "Calendars · " + liveCals(I).length : "Edit calendar"}<span class="fs-cv${FS.calsOpen ? " up" : ""}">${ICON.chev}</span></button></div>` : ""}
      ${FS.calsOpen ? `<div class="fs-cals">${liveCals(I).map(x => calRow(x)).join("")}</div>` : ""}
    </section>`;
  }
  const chatOn = !!(I.p && I.p.id && FS.chat.on[I.p.id]);
  const grp = groupLink(I), nq = 3 + (chatOn ? 1 : 0) + (grp ? 1 : 0);                                       /* v7 */
  return pauseHtml(I) + cal + attHtml(I) + learnHtml(I) + issuesHtml(I) + `<div class="fs-quick${nq > 3 ? " q4" : ""} qn" style="--qn:${nq}">
      <button type="button" data-fs="wa">${ICON.wa}<span>WhatsApp</span></button>
      ${grp ? `<button type="button" data-fs="grp" class="fs-grpb">${ICON.grp}<span>Group</span></button>` : ""}
      ${chatOn ? `<button type="button" data-fs="chat">${ICON.chat}<span>Chat</span></button>` : ""}
      <button type="button" data-fs="share">${ICON.link}<span>Share link</span></button>
      <button type="button" data-fs="view">${ICON.eye}<span>Student view</span></button></div>`;
}
/* v2 · the pause on the class (plan.pauses — the attendance keeps the same list) */
function pzList(p){ return Array.isArray(p && p.pauses) ? p.pauses.filter(z => z && z.from) : []; }
function pzCurrent(p){ const t = today(); return pzList(p).filter(z => !z.until || z.until >= t).sort((a, b) => a.from < b.from ? -1 : 1)[0] || null; }
function pzOverlap(list, from, until, skip){ const end = until || "9999-12-31"; return list.some(z => z !== skip && z.from <= end && (!z.until || z.until >= from)); }
function pzLabel(z){ const back = z.until ? addD(z.until, 1) : ""; return "Paused " + fmt(z.from) + (back ? " · back " + fmt(back) : " · until restarted"); }
function pauseHtml(I){
  const p = I.p, z = I.on && p ? pzCurrent(p) : null; if(!z) return "";
  const t = today(), now = z.from <= t;
  return `<section class="fs-card fs-pzc">
      <div class="fs-r1"><b>${now ? "Class paused" : "Pause from " + esc(fmt(z.from))}</b><em class="fs-pill t-mute">${z.until ? "Back " + esc(fmt(addD(z.until, 1))) : "Until restarted"}</em></div>
      <p class="fs-mute">${now ? "Since " + esc(fmt(z.from)) + " · " : ""}No class days, no join link for the student${z.reason ? " · " + esc(z.reason) : ""}</p>
      <div class="fs-acts">${now ? '<button type="button" class="btn-solid" data-fs="pzback">Restart</button>' : ""}<button type="button" class="btn-outline" data-fs="pzedit">Change</button>
        <button type="button" class="fs-text danger" data-fs="pzrm">Remove</button></div></section>`;
}
/* v4: a small line under this month's numbers (styles stay in focus.v3.css) */
(function(){ if(document.getElementById("fs4css")) return; const st = document.createElement("style"); st.id = "fs4css";
  st.textContent = ".fs-attc .fs-inc{margin:8px 2px 0;font-size:11.5px;color:#e4c987}.fr-t .fr-tx{margin-left:2px;font-size:9.5px;color:#e4c987;font-weight:800}" +
    ".fr-hz,.fs-hz{display:inline-block;margin-left:6px;padding:1px 7px;border-radius:999px;font-style:normal;font-size:10px;font-weight:800;letter-spacing:.02em;vertical-align:middle;color:#f6cf9a;background:rgba(246,207,154,.1);border:1px solid rgba(246,207,154,.35);white-space:nowrap}" +
    ".fs-learn .fs-h{display:flex;align-items:center;justify-content:space-between;gap:10px}" +
    ".fs-lbtn{display:inline-flex;align-items:center;gap:7px;height:36px;padding:0 12px;border-radius:999px;cursor:pointer;font:inherit;font-size:12.5px;font-weight:700;color:#faf6ee;background:rgba(255,255,255,.05);border:1px solid rgba(228,201,135,.32)}" +
    ".fs-lbtn svg{width:16px;height:16px;fill:none;stroke:#e4c987;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;flex:none}" +
    ".fs-lbtn[disabled]{opacity:.55;cursor:default}.fs-lbtn > svg:last-child{transition:transform .25s;transform:rotate(90deg)}.fs-learn.open .fs-lbtn > svg:last-child{transform:rotate(-90deg)}" +
    ".fs-lbtn > svg:last-child{stroke:currentColor;width:14px;height:14px}" +
    ".fs-thread{list-style:none;margin:12px 0 0;padding:0 0 0 6px;position:relative}" +
    ".fs-thread::before{content:'';position:absolute;left:21px;top:16px;bottom:16px;width:2px;border-radius:2px;background:linear-gradient(180deg,rgba(228,201,135,.55),rgba(228,201,135,.12))}" +
    ".fs-thread li{position:relative;margin:0 0 6px}" +
    ".fs-thread a,.fs-thread li.k-miss{display:flex;align-items:center;gap:12px;padding:8px 10px 8px 0;border-radius:12px;color:inherit;text-decoration:none}" +
    ".fs-thread a:active{background:rgba(228,201,135,.08)}" +
    ".fs-tm{position:relative;z-index:1;flex:none;width:32px;height:32px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:14px;color:#1a1206;background:linear-gradient(135deg,#f1dca3,#c9a961);box-shadow:0 0 0 4px #0a3326}" +
    ".fs-thread .k-hifz .fs-tm,.fs-thread .k-app .fs-tm{font-family:'Amiri Quran','Amiri',serif;font-size:17px}" +
    ".fs-thread .k-miss .fs-tm{color:#f6cf9a;background:rgba(246,207,154,.12);box-shadow:0 0 0 4px #0a3326,inset 0 0 0 1px rgba(246,207,154,.45)}" +
    ".fs-tt{flex:1;min-width:0}.fs-tt b{display:block;font-size:14px}.fs-tt small{display:block;font-size:12px;color:rgba(250,246,238,.6);margin-top:1px}" +
    ".fs-thread a > svg{width:16px;height:16px;flex:none;stroke:rgba(250,246,238,.5);fill:none;stroke-width:2}" +
    ".fs-lacts{margin-top:4px}";
  document.head.appendChild(st); })();
/* v4: the calendars to edit — the one running now and any given for later (not the old ones); none running → the last */
function liveCals(I){
  const t = today(), live = I.cals.filter(k => k.e >= t);
  return live.length ? live : I.cals.slice(-1);
}
function calRow(k){
  const t = today(), tag = k.s > t ? ["next", "Next"] : k.e < t ? ["done", "Done"] : ["now", "Now"];
  const ed = k.e >= addD(t, -40), n = linksOf(k).length;
  return `<div class="fs-calr${ed ? " ed" : ""}"${ed ? ` data-fs="caledit" data-v="${esc(k.calendarId)}" role="button" tabindex="0" aria-label="Edit the calendar ${esc(fmt(k.s))} to ${esc(fmt(k.e, true))}"` : ""}>
    <div class="fs-c1"><b>${esc(fmt(k.s))} – ${esc(fmt(k.e, true))}</b><em class="fs-tag ${tag[0]}">${tag[1]}</em></div>
    <div class="fs-c2"><small>${classDaysIn(k)} class days · ${n ? n + " link" + (n === 1 ? "" : "s") : "no link"}</small>
      <span class="fs-cacts">${ed ? `<button type="button" class="fs-cb" data-fs="caledit" data-v="${esc(k.calendarId)}">${ICON.pen}<span>Edit</span></button>` : ""}${k.s > t ? `<button type="button" class="fs-cb danger" data-fs="calrm" data-v="${esc(k.calendarId)}">Remove</button>` : ""}</span></div></div>`;
}
function attHtml(I){
  const p = I.p; if(!p) return "";
  const m = today().slice(0, 7), by = (FS.att[m] || {}).by;
  if(!by) return `<section class="fs-card fs-attc"><div class="fs-h"><b>${MONTHS[+m.slice(5) - 1]}</b><button type="button" class="fs-text" data-fs="att">Attendance ›</button></div>
    <div class="fs-nums sk">${"<span></span>".repeat(4)}</div></section>`;
  const s = attSummary(p, by);
  const n = (k, l) => `<span class="n m-${k}"><b>${s[k]}</b><small>${l}</small></span>`;
  const inc = s.EX ? s.EX + " extra class" + (s.EX > 1 ? "es" : "") : "";
  return `<section class="fs-card fs-attc"><div class="fs-h"><b>${MONTHS[+m.slice(5) - 1]}</b><button type="button" class="fs-text" data-fs="att">Attendance ›</button></div>
    <div class="fs-nums">${n("P", "Present")}${n("A", "Absent")}${n("L", "Leave")}${s.U ? n("U", "Unmarked") : n("T", "Teacher off")}</div>
    ${inc ? `<p class="fs-mute fs-inc">Present includes ${esc(inc)}</p>` : ""}</section>`;
}
/* v5 · LEARNING: the books, the Hifz report and the Hifz app, as one thread behind one button */
const LEARN_IC = { book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 016.5 3H20v15H6.5A2.5 2.5 0 004 20.5z"/><path d="M4 20.5A2.5 2.5 0 016.5 18H20v3H6.5A2.5 2.5 0 014 20.5z"/></svg>' };
function learnItems(I){
  const c = I.c, p = I.p || {}, out = [];
  let list = []; try{ list = typeof smParse === "function" ? smParse(c["Study Material"] || "") : []; }catch(x){ list = []; }
  list.forEach(m => { const b = typeof SM_CATALOG !== "undefined" ? SM_CATALOG[m.course] : null; if(!b) return;
    out.push({ k: "book", t: b.title, s: m.lessons && m.lessons.length ? "Lesson" + (m.lessons.length > 1 ? "s " : " ") + m.lessons.join(", ") : "The whole book",
      href: b.path + (m.lessons && m.lessons.length ? "#lesson" + m.lessons[0] : ""), mark: (b.title || "B").charAt(0) }); });
  const hz = String(c["Hifz Link"] || "").trim(), isH = /hifz/i.test(String(p.course || c["Course"] || ""));
  if(/^https?:\/\//i.test(hz)) out.push({ k: "hifz", t: "Hifz report", s: "Daily lessons, revision, juz progress", href: hz, mark: "ح" });
  if(isH) out.push({ k: "app", t: "Hifz Learning app", s: "The student's own memorising steps",
    href: "/portal/study-report/hifz-app/student.html?" + new URLSearchParams({ n: (I.st && I.st.name) || c["Student Name"] || "Student", k: p.id || c["Class ID"] || "" }).toString(), mark: "ق" });
  return { items: out, missingHifz: isH && !/^https?:\/\//i.test(hz) };
}
function learnHtml(I){
  const L = learnItems(I), n = L.items.length, open = !!FS.learnOpen;
  const books = L.items.filter(x => x.k === "book").length;
  const sum = [books ? books + " book" + (books > 1 ? "s" : "") : "", L.items.some(x => x.k === "hifz") ? "Hifz report" : "", L.items.some(x => x.k === "app") ? "Hifz app" : ""].filter(Boolean).join(" · ");
  return `<section class="fs-card fs-learn${open ? " open" : ""}">
    <div class="fs-h"><b>Learning</b><button type="button" class="fs-lbtn" data-fs="learn" aria-expanded="${open}"${n ? "" : " disabled"}>${LEARN_IC.book}<span>${n ? "Books & Hifz · " + n : "Nothing yet"}</span>${n ? ICON.chev : ""}</button></div>
    ${!open ? `<p class="fs-mute">${n ? esc(sum) : "No study material on this class sheet yet."}${L.missingHifz ? ' <em class="fs-hz">No Hifz link</em>' : ""}</p>` :
      `<ol class="fs-thread">${L.items.map(x => `<li class="k-${x.k}"><a href="${esc(x.href)}" data-inview="${esc(x.t)}" data-title="${esc(x.t)}" data-sub="${esc((I.st && I.st.name) || I.c["Student Name"] || "")}">
        <span class="fs-tm">${esc(x.mark)}</span><span class="fs-tt"><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span>${ICON.chev}</a></li>`).join("")}
        ${L.missingHifz ? '<li class="k-miss"><span class="fs-tm">!</span><span class="fs-tt"><b>No Hifz report link</b><small>Add it in Class → Hifz report link</small></span></li>' : ""}</ol>`}
    <div class="fs-acts fs-lacts"><button type="button" class="fs-text" data-fs="learnedit">Change in Class ›</button></div></section>`;
}
function issuesHtml(I){
  if(!I.issues.length) return "";
  return `<section class="fs-card fs-iss"><div class="fs-h"><b>Missing</b></div>${I.issues.map(x =>
    `<button type="button" class="fs-li" data-fs="fix" data-v="${x.k}"><span><b>${esc(x.t)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ""}</span>${ICON.chev}</button>`).join("")}</section>`;
}
/* this month's marks — one read for every class, kept a minute */
async function loadAtt(force){
  const m = today().slice(0, 7), c = FS.att[m];
  if(!force && c && Date.now() - c.at < 60000) return c.by;
  try{
    const rows = await fetchAcClasses(m + "-01", m + "-" + pad(dim(+m.slice(0, 4), +m.slice(5, 7))));
    const by = {};
    (rows || []).forEach(r => { if(r && r.planId && r.date) (by[r.planId] = by[r.planId] || {})[String(r.date).slice(0, 10)] = r; });
    FS.att[m] = { at: Date.now(), by: by };
    return by;
  }catch(x){ return c ? c.by : null; }
}
const MARK = { "Completed": "P", "Student Absent": "A", "Teacher Absent": "T", "Student Leave": "L", "Substitute": "S" };
function attSummary(p, by){
  const m = today().slice(0, 7), t = today(), marks = (by && by[p.id]) || {}, s = { P: 0, A: 0, L: 0, T: 0, U: 0, RC: 0, EX: 0 };
  const days = A.planDays(p), hol = ds => (TA.holidays || []).some(h => ds >= h.from && ds <= (h.to || h.until || h.from));
  const isClass = ds => !(p.startDate && ds < p.startDate) && !(p.endDate && ds > p.endDate) && !hol(ds) && days.indexOf(dowOf(ds)) >= 0;
  const kOf = r => { const k = r.mark || MARK[r.status] || ""; return k === "P" && r.activity === "Exam" ? "E" : k === "P" && r.activity === "Test" ? "X" : k; };
  Object.keys(marks).forEach(d => {
    const k = kOf(marks[d]);
    if(k === "P" || k === "S" || k === "E" || k === "X"){ s.P++; if(!isClass(d)) s.EX++; }   /* v5: an extra class counts as present */
    else if(s[k] !== undefined) s[k]++;
  });
  const end = p.endDate && p.endDate < addD(t, -1) ? p.endDate : addD(t, -1);
  for(let d = p.startDate && p.startDate > m + "-01" ? p.startDate : m + "-01"; d <= end; d = addD(d, 1))
    if(days.indexOf(dowOf(d)) >= 0 && !marks[d] && !pauseOn(p, d) && !hol(d)) s.U++;
  return s;
}

/* ---------------- Class (edit) ---------------- */
function startClassForm(I){
  const c = I.c, p = I.p || {}, k = I.cur || I.next[0] || I.latest, si = (TA.signins || {})[c["Class ID"]];
  FS.F = {
    course: p.course || c["Course"] || "", language: p.language || "", teacherId: p.teacherId || "",
    tFrom: p.teacherId ? today() : (p.startDate && p.startDate > today() ? p.startDate : today()),
    days: A.planDays(p), time: timeOf(c, p), times: window.MQTimes ? MQTimes.clean(MQTimes.timesOf(p), A.planDays(p), timeOf(c, p)) : {}, dur: String(+p.duration || 45), join: joinOf(c, p), calDays: String(p.calDays ? calDaysOf(p) : (I.cur && +I.cur.days) || CAL_DEFAULT),
    links: k ? linksOf(k).slice() : [], group: c["WhatsApp Group Link"] || "", hifz: c["Hifz Link"] || "",
    sm: (typeof smStringify === "function" && typeof smParse === "function") ? smStringify(smParse(c["Study Material"] || "")) : String(c["Study Material"] || ""),
    signin: !!(si && si.on), chat: !!(p.id && FS.chat.on[p.id])
  };
  if(!FS.F.links.length) FS.F.links = [""];
  FS.F0 = JSON.parse(JSON.stringify(FS.F));
}
function teacherOptions(F, p){
  const tm = F.time, a = toMin(tm), b = a === null ? null : a + (+F.dur || 45), days = F.days;
  const groups = { free: [], busy: [], unk: [], off: [] };
  (TA.teachers || []).forEach(t => {
    if((t.status || "Active") !== "Active"){ if(t.id === F.teacherId) groups.off.push([t, ""]); return; }
    let k = "unk", why = "";
    if(a !== null && days.length){
      let clash = null, cday = "";                                /* v4: each day at its own time, both classes */
      (TA.plans || []).some(x => {
        if(x.teacherId !== t.id || (p && x.id === p.id) || !runs(x)) return false;
        return A.planDays(x).some(d => {
          if(days.indexOf(d) < 0) return false;
          const a2 = toMin((F.times || {})[d] || tm), xt = window.MQTimes ? MQTimes.at(x, d) : x.time, x2 = toMin(xt);
          if(a2 === null || x2 === null) return false;
          if(x2 < a2 + (+F.dur || 45) && a2 < x2 + (+x.duration || 45)){ clash = Object.assign({}, x, { time: xt }); cday = d; return true; }
          return false;
        });
      });
      if(clash){ k = "busy"; why = "class at " + formatTime(clash.time) + (days.length > 1 ? " (" + cday + ")" : ""); }
      else {
        const av = (TA.avail || {})[t.id];
        if(av){ const fit = days.filter(d => A.rangesOf(av, d).some(r => toMin(r[0]) <= a && toMin(r[1]) >= b)).length;
          if(fit === days.length){ k = "free"; why = ""; } else { k = "busy"; why = fit ? "free " + fit + " of " + days.length + " days" : "not free then"; } }
      }
    }
    groups[k].push([t, why]);
  });
  const lang = F.language, sortL = arr => arr.sort((x, y) => ((y[0].languages || []).indexOf(lang) >= 0) - ((x[0].languages || []).indexOf(lang) >= 0) || String(x[0].name).localeCompare(String(y[0].name)));
  const opt = ([t, why]) => `<option value="${esc(t.id)}"${t.id === F.teacherId ? " selected" : ""}>${esc(t.name)}${why ? " — " + esc(why) : ""}${lang && (t.languages || []).length && (t.languages || []).indexOf(lang) < 0 ? " · no " + esc(lang) : ""}</option>`;
  const grp = (k, label) => groups[k].length ? `<optgroup label="${esc(label)}">${sortL(groups[k]).map(opt).join("")}</optgroup>` : "";
  return `<option value=""${F.teacherId ? "" : " selected"}>No teacher yet</option>` +
    grp("free", tm ? "Free at " + formatTime(tm) : "Free") + grp("unk", "Free time not set") + grp("busy", "Busy then") + grp("off", "Inactive");
}
function toMin(t){ const m = /^(\d{1,2}):(\d{2})$/.exec(t || ""); return m ? +m[1] * 60 + +m[2] : null; }
function courseNames(cur){
  const list = (typeof courses !== "undefined" ? courses : []).filter(c => c.active !== false).map(c => c.name);
  if(cur && list.indexOf(cur) < 0) list.unshift(cur);
  return list;
}
function classHtml(I){
  const F = FS.F, p = I.p, c = I.c, si = (TA.signins || {})[c["Class ID"]], st = I.st || {};
  if(!p) return `<div class="fs-note">This class sheet has no class in the attendance yet. Make the class with <b>+ New class</b>.</div>`;
  const isHifz = /hifz/i.test(F.course), chMoved = F.teacherId !== FS.F0.teacherId && FS.F0.teacherId;
  const canSign = !!(st.dob && digitsOf(c["Phone"] || A.studentPhone(st)).length >= 9);
  const smLbl = smCount(F.sm);
  return `<div class="fs-form">
    <div class="fs-g2">
      <label class="fs-f"><span>Course</span><select data-ff="course">${courseNames(F.course).map(n => `<option${n === F.course ? " selected" : ""}>${esc(n)}</option>`).join("")}</select></label>
      <label class="fs-f"><span>Language</span><select data-ff="language"><option value=""${F.language ? "" : " selected"}>—</option>${LANGS.map(l => `<option${l === F.language ? " selected" : ""}>${l}</option>`).join("")}</select></label>
    </div>
    <label class="fs-f"><span>Teacher</span><select data-ff="teacherId">${teacherOptions(F, p)}</select></label>
    ${F.teacherId !== FS.F0.teacherId ? `<label class="fs-f fs-sub"><span>${chMoved ? "New teacher from" : "Teacher from"}</span><input type="date" data-ff="tFrom" value="${esc(F.tFrom)}" /></label>` : ""}
    <div class="fs-f"><span>Class days</span><div class="fs-days" role="group" aria-label="Class days">${WK.map(d =>
      `<button type="button" class="fs-day${F.days.indexOf(d) >= 0 ? " on" : ""}" data-fs="day" data-v="${d}" aria-pressed="${F.days.indexOf(d) >= 0}">${d.slice(0, 2)}</button>`).join("")}</div></div>
    <div class="fs-g2">
      <label class="fs-f"><span>Time · IST</span><input type="time" step="300" data-ff="time" value="${esc(F.time)}" /></label>
      <label class="fs-f"><span>Minutes</span><select data-ff="dur">${MINS.concat(MINS.indexOf(+F.dur) < 0 ? [+F.dur] : []).sort((a, b) => a - b).map(m => `<option value="${m}"${String(m) === F.dur ? " selected" : ""}>${m} min</option>`).join("")}</select></label>
    </div>
    <div id="fsTimes">${window.MQTimes ? MQTimes.editor(F.days, F.time, F.times, FS.timesOpen) : ""}</div>
    <div class="fs-g2">
      <label class="fs-f"><span>Joined</span><input type="date" data-ff="join" value="${esc(F.join)}" /></label>
      <label class="fs-f"><span>Calendar days</span><input type="number" min="1" max="${CAL_MAX}" inputmode="numeric" data-ff="calDays" value="${esc(F.calDays)}" /></label>
    </div>
    <details class="fs-grp"${F.links.join("") !== FS.F0.links.join("") || !F.links[0] ? " open" : ""}><summary>Links</summary><div class="fs-gi">
      <div class="fs-f"><span>Meet link${F.links.length > 1 ? "s · used in turn" : ""}</span>${F.links.map((l, i) =>
        `<div class="fs-lr">${F.links.length > 1 ? `<i>L${i + 1}</i>` : ""}<input type="url" inputmode="url" data-fl="${i}" value="${esc(l)}" placeholder="https://meet.google.com/abc-defg-hij" autocomplete="off" />${F.links.length > 1 ? `<button type="button" class="fs-mini" data-fs="rmlink" data-v="${i}" aria-label="Remove link ${i + 1}">✕</button>` : ""}</div>`).join("")}
        <button type="button" class="fs-text sm" data-fs="addlink">+ Another link</button></div>
      <label class="fs-f"><span>WhatsApp group</span><input type="url" inputmode="url" data-ff="group" value="${esc(F.group)}" placeholder="https://chat.whatsapp.com/…" autocomplete="off" /></label>
      ${isHifz || F.hifz ? `<label class="fs-f"><span>Hifz report link</span><input type="url" inputmode="url" data-ff="hifz" value="${esc(F.hifz)}" placeholder="Hifz Command Center → share" autocomplete="off" /></label>` : ""}
      <div class="fs-f"><span>Study material</span><button type="button" class="fs-pick" data-fs="sm"><span>${esc(smLbl)}</span>${ICON.chev}</button></div>
    </div></details>
    <details class="fs-grp"${F.signin !== FS.F0.signin || F.chat !== FS.F0.chat ? " open" : ""}><summary>Access</summary><div class="fs-gi">
      <div class="fs-lock${canSign || F.signin ? "" : " no"}"><b>${canSign || F.signin ? "🔒 Student sign-in — always on" : "⚠️ The student cannot open the link yet"}</b><small>${canSign || F.signin ? "Phone + date of birth, once per phone" + (si && si.devices ? " · " + si.devices + " signed in" : "") : "Add the date of birth and phone in the Student tab"}</small></div>
      ${swRow("chat", "Chat", FS.chat.missing ? "Run clsdemo-chat-switch-v1.sql in Supabase first" : "Teacher and student can message here", F.chat, FS.chat.missing)}
      ${si && si.devices ? '<button type="button" class="fs-text sm danger" data-fs="signout">Sign out every phone</button>' : ""}
    </div></details>
    <p class="fs-id">${esc(p.id)}${p.teacherSetAt ? "" : ""}</p>
  </div>`;
}
function swRow(k, title, sub, on, off){
  return `<div class="fs-sw"><span><b>${title}</b><small>${esc(sub)}</small></span>
    <button type="button" role="switch" class="fs-switch${on ? " on" : ""}" data-fs="sw" data-v="${k}" aria-checked="${on}"${off ? " disabled" : ""} aria-label="${title}"><i></i></button></div>`;
}
function smCount(raw){
  try{ const l = typeof smParse === "function" ? smParse(raw) : []; return l.length ? l.length + " book" + (l.length === 1 ? "" : "s") + " open to the student" : "None"; }catch(x){ return "None"; }
}

/* ---------------- Student (edit) ---------------- */
function startStudentForm(I){
  const st = I.st || {};
  FS.S = {}; SF.forEach(k => { FS.S[k] = String(st[k] || (k === "whatsappCC" ? "91" : "")); });
  if(!FS.S.name) FS.S.name = I.c["Student Name"] || "";
  FS.S0 = Object.assign({}, FS.S);
}
function studentHtml(I){
  const S = FS.S, st = I.st;
  if(!st) return `<div class="fs-note">This student is not in the class sheet's students yet.</div>`;
  const test = !!(st.test || isTestId(st.id));
  const pend = k => !test && PEND.some(x => x[0] === k) && !String(S[k] || "").trim();
  const f = (k, l, inner) => `<label class="fs-f${pend(k) ? " pend" : ""}"><span>${l}${pend(k) ? "<em>missing</em>" : ""}</span>${inner}</label>`;
  const inp = (k, attrs) => `<input data-sf="${k}" value="${esc(S[k])}" ${attrs || 'autocomplete="off"'} />`;
  return `<div class="fs-form">
    ${f("name", "Name", inp("name"))}
    ${f("guardian", "Parent / guardian", inp("guardian"))}
    <div class="fs-f"><span>WhatsApp</span><div class="fs-wa"><select data-sf="whatsappCC" aria-label="Country code">${CCS.concat(CCS.indexOf(S.whatsappCC) < 0 && S.whatsappCC ? [S.whatsappCC] : []).map(c => `<option value="${c}"${c === S.whatsappCC ? " selected" : ""}>+${c}</option>`).join("")}</select>${inp("whatsapp", 'inputmode="tel" autocomplete="off"')}</div></div>
    ${f("phone", "Other phone", inp("phone", 'type="tel" inputmode="tel" autocomplete="off"'))}
    <div class="fs-g2">
      ${f("dob", "Date of birth", `<input type="date" data-sf="dob" value="${esc(S.dob)}" max="${today()}" />`)}
      ${f("gender", "Gender", `<select data-sf="gender"><option value=""${S.gender ? "" : " selected"}>—</option>${["Male", "Female"].map(g => `<option${g === S.gender ? " selected" : ""}>${g}</option>`).join("")}</select>`)}
    </div>
    ${f("email", "Email", inp("email", 'type="email" inputmode="email" autocomplete="off"'))}
    ${f("address", "Address", `<textarea rows="2" data-sf="address">${esc(S.address)}</textarea>`)}
    ${f("notes", "Notes", `<textarea rows="2" data-sf="notes">${esc(S.notes)}</textarea>`)}
    <p class="fs-id">${esc(st.id)}${test ? " · test student" : ""}</p>
  </div>`;
}

/* ---------------- the ⋯ menu ---------------- */
function paintMenu(){
  const m = $("fsMenu"); if(!m) return;
  const I = curInfo(); if(!I || !FS.menu){ m.hidden = true; m.innerHTML = ""; return; }
  const it = (k, l, cls) => `<button type="button" role="menuitem" class="${cls || ""}" data-fs="${k}">${l}</button>`;
  const pz = I.on && I.p ? pzCurrent(I.p) : null;
  m.innerHTML = it("share", "Share link") + it("view", "Student view") + it("wa", "WhatsApp") + it("att", "Attendance") +
    (window.SA && SA.openHistory ? it("hist", "History") : "") + '<i class="fs-sep"></i>' +
    (I.on && I.p ? (pz ? it("pzedit", "Change the pause") : it("pause", "Pause class")) : "") +
    (I.on ? it("off", "Make inactive", "warn") : it("onagain", "Make active")) + it("del", "Delete class sheet", "danger");
  m.hidden = false;
}

/* =================================================================
   4 · EVENTS
   ================================================================= */
function onClick(ev){
  const d = $("fsModal");
  if(ev.target === d){ closeSheet(); return; }
  if(FS.menu && !ev.target.closest("#fsMenu") && !ev.target.closest('[data-fs="more"]')){ FS.menu = false; paintMenu(); paintHeadMenu(); }
  const b = ev.target.closest("[data-fs]"); if(!b || b.disabled) return;
  const a = b.dataset.fs, v = b.dataset.v, I = curInfo(); if(!I) return;
  if(a === "close"){ closeSheet(); return; }
  if(a === "more"){ FS.menu = !FS.menu; paintMenu(); paintHeadMenu(); return; }
  if(FS.menu && b.closest("#fsMenu")){ FS.menu = false; paintMenu(); paintHeadMenu(); }
  if(a === "tab"){ if(FS.tab === v) return; const order = ["ov", "class", "student"], dir = order.indexOf(v) > order.indexOf(FS.tab) ? 1 : -1;
    FS.tab = v; paintTabs(); paintBody(dir); return; }
  if(a === "chat"){ openChat(I); return; }
  if(a === "pause"){ pauseDialog(I, null); return; }
  if(a === "pzedit"){ const z = I.p && pzCurrent(I.p); pauseDialog(I, z || null); return; }
  if(a === "pzback"){ restartPause(I); return; }
  if(a === "pzrm"){ removePause(I); return; }
  if(a === "caledit"){ editCal(I, v); return; }
  if(a === "renew"){ openRenew(I, "renew"); return; }
  if(a === "first"){ openRenew(I, "first"); return; }
  if(a === "cals"){ FS.calsOpen = !FS.calsOpen; paintBody(false); return; }
  if(a === "learn"){ FS.learnOpen = !FS.learnOpen; paintBody(false); return; }
  if(a === "learnedit"){ FS.tab = "class"; paintTabs(); paintBody(1); return; }
  if(a === "calrm"){ removeCal(I, v); return; }
  if(a === "att"){
    const q = String(I.c["Student Name"] || "").trim(); closeSheet(true);
    if(A.attCommand) A.attCommand("find", { q: q }); else { const f = $("attFab"); if(f) f.click(); }
    return;
  }
  if(a === "wa"){ whatsapp(I); return; }
  if(a === "grp"){ const g = groupLink(I); if(g) window.open(g, "_blank", "noopener"); else toast("No WhatsApp group link — add it under Links", true); return; }
  if(a === "share"){ if(typeof openShare === "function") openShare(I.c); return; }
  if(a === "view"){ window.open(shareUrl(I.c), "_blank"); return; }
  if(a === "hist"){ if(window.SA && SA.openHistory) SA.openHistory("student", sid(I.c)); return; }
  if(a === "off"){ onOff(I, false); return; }
  if(a === "onagain"){ onOff(I, true); return; }
  if(a === "del"){ delSheet(I); return; }
  if(a === "fix"){
    if(v === "details"){ FS.tab = "student"; paintTabs(); paintBody(true); return; }
    FS.tab = "class"; paintTabs(); paintBody(1);
    setTimeout(() => {
      const body = $("fsBody");
      const t = v === "teacher" ? body.querySelector('[data-ff="teacherId"]') : v === "meet" ? body.querySelector('[data-fl="0"]') : body.querySelector('[data-ff="hifz"]');
      if(!t) return;
      const g = t.closest("details"); if(g) g.open = true;
      const box = t.closest(".fs-f") || t, top = box.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop - body.clientHeight / 3;
      body.scrollTo({ top: Math.max(0, top), behavior: RM.matches ? "auto" : "smooth" });
      box.classList.remove("fs-hl"); void box.offsetWidth; box.classList.add("fs-hl");
      /* a phone opens its picker on focus — only a typed box gets the focus there */
      if(!(COARSE.matches && t.tagName === "SELECT")) try{ t.focus({ preventScroll: true }); }catch(x){}
    }, RM.matches ? 0 : 260);
    return;
  }
  if(a === "day" && FS.F){ const i = FS.F.days.indexOf(v); if(i >= 0) FS.F.days.splice(i, 1); else FS.F.days.push(v);
    FS.F.days.sort((x, y) => WK.indexOf(x) - WK.indexOf(y));
    b.classList.toggle("on", FS.F.days.indexOf(v) >= 0); b.setAttribute("aria-pressed", FS.F.days.indexOf(v) >= 0);
    repaintTimes(); repaintTeachers(); refreshFoot(); return; }
  if(a === "addlink" && FS.F){ readLinks(); FS.F.links.push(""); paintBody(false); const ins = $("fsBody").querySelectorAll("[data-fl]"); if(ins.length) ins[ins.length - 1].focus(); return; }
  if(a === "rmlink" && FS.F){ readLinks(); FS.F.links.splice(+v, 1); if(!FS.F.links.length) FS.F.links = [""]; paintBody(false); refreshFoot(); return; }
  if(a === "sw" && FS.F){ FS.F[v] = !FS.F[v]; b.classList.toggle("on", FS.F[v]); b.setAttribute("aria-checked", FS.F[v]); refreshFoot(); return; }
  if(a === "sm" && FS.F){ openSm(); return; }
  if(a === "signout"){ signOutAll(I); return; }
  if(a === "undo"){ if(FS.tab === "class") FS.F = JSON.parse(JSON.stringify(FS.F0)); else FS.S = Object.assign({}, FS.S0); paintBody(false); return; }
  if(a === "saveclass"){ saveClassForm(); return; }
  if(a === "savestudent"){ saveStudentForm(); return; }
}
function paintHeadMenu(){ const b = document.querySelector('#fsHead [data-fs="more"]'); if(b) b.setAttribute("aria-expanded", FS.menu); }
function readLinks(){ if(!FS.F) return; $("fsBody").querySelectorAll("[data-fl]").forEach(i => { FS.F.links[+i.dataset.fl] = i.value; }); }
function repaintTimes(){
  const box = $("fsTimes"); if(!box || !window.MQTimes || !FS.F) return;
  FS.F.times = MQTimes.clean(FS.F.times, FS.F.days, FS.F.time);
  box.innerHTML = MQTimes.editor(FS.F.days, FS.F.time, FS.F.times, FS.timesOpen || !!box.querySelector(".mqt-ed.open"));
}
function onInput(ev){
  const t = ev.target;
  if(t.dataset.mqtDay && FS.F){ FS.timesOpen = true; FS.F.times = MQTimes.read(t.closest("[data-mqt]"), FS.F.time); if(ev.type === "change") repaintTeachers(); refreshFoot(); return; }
  if(t.dataset.ff === "time" && FS.F && ev.type === "change" && window.MQTimes){ FS.F.time = t.value; repaintTimes(); }
  if(t.dataset.ff && FS.F){
    const k = t.dataset.ff;
    FS.F[k] = t.value;
    if(k === "teacherId" || k === "time" || k === "dur" || k === "language"){ if(ev.type === "change") repaintTeachers(k === "teacherId"); }
    if(k === "course" && ev.type === "change"){ const isH = /hifz/i.test(FS.F.course); if(isH !== !!$("fsBody").querySelector('[data-ff="hifz"]')) paintBody(false); }
    refreshFoot(); return;
  }
  if(t.dataset.fl != null && FS.F){ FS.F.links[+t.dataset.fl] = t.value; refreshFoot(); return; }
  if(t.dataset.sf && FS.S){ FS.S[t.dataset.sf] = t.value;
    const f = t.closest(".fs-f"); if(f && PEND.some(x => x[0] === t.dataset.sf)) f.classList.toggle("pend", !String(t.value).trim());
    refreshFoot(); }
}
/* the teacher list follows the days, time and minutes (who is free then) */
function repaintTeachers(full){
  if(full){ paintBody(false); return; }
  const I = curInfo(), sel = $("fsBody").querySelector('[data-ff="teacherId"]');
  if(I && sel && FS.F) sel.innerHTML = teacherOptions(FS.F, I.p);
}

/* =================================================================
   5 · SAVING — the main record first, then what follows it
   ================================================================= */
/* the class (plan) record: fields with no server step of their own */
async function planPatch(planId, patch){
  const token = await mqAdminToken(false); if(!token) throw new Error("Signed out — sign in again");
  const url = mqSbUrl() + "/rest/v1/clsdemo_plans?id=eq." + encodeURIComponent(planId);
  const h = { apikey: mqSbKey(), Authorization: "Bearer " + token };
  const r1 = await fetch(url + "&select=data", { headers: h });
  if(!r1.ok) throw new Error("Could not read the class (" + r1.status + ")");
  const rows = await r1.json(); if(!rows.length) throw new Error("The class " + planId + " was not found");
  const data = Object.assign({}, rows[0].data || {}, patch);
  const r2 = await fetch(url, { method: "PATCH", headers: Object.assign({ "Content-Type": "application/json", Prefer: "return=minimal" }, h), body: JSON.stringify({ data: data }) });
  if(!r2.ok) throw new Error("The class was not saved (" + r2.status + ")");
  const p = (TA.plans || []).find(x => x.id === planId); if(p) Object.assign(p, patch);
  return { result: "success" };
}
/* the class sheet row follows: every field is sent, the changed ones over the stored ones */
function sheetPayload(c, over){
  return Object.assign({
    classId: c["Class ID"], studentName: c["Student Name"] || "", studentId: c["Student ID"] || "", course: c["Course"] || "",
    mqId: c["mqId"] || "", classTime: c["Class Time"] || "", subjects: typeof smSubjects === "function" ? smSubjects(c) : [],
    joinDate: iso(c["Join Date"]), whatsapp: c["WhatsApp Group Link"] || "", phone: c["Phone"] || "", status: c["Status"] || "Active",
    studyMaterial: typeof smStringify === "function" && typeof smParse === "function" ? smStringify(smParse(c["Study Material"] || "")) : (c["Study Material"] || ""),
    hifzLink: c["Hifz Link"] || ""
  }, over || {});
}
async function sheetSave(c, over){
  const out = await updateClassApi(sheetPayload(c, over)).catch(err => ({ result: "error", error: String(err && err.message || err) }));
  if(!ok(out)) throw new Error("Class sheet: " + errOf(out));
  Object.keys(over).forEach(k => { const map = { studentName: "Student Name", course: "Course", classTime: "Class Time", joinDate: "Join Date", whatsapp: "WhatsApp Group Link", phone: "Phone", status: "Status", studyMaterial: "Study Material", hifzLink: "Hifz Link" }; if(map[k]) c[map[k]] = over[k]; });
  return out;
}
async function ensureCourse(name){
  const all = typeof courses !== "undefined" ? courses : [];
  if(!name || all.some(c => c.name === name && c.active !== false)) return;
  const off = all.find(c => c.name === name);
  const out = await saveCourseApi({ courseId: off ? off.courseId : "", name: name, subjects: off ? (off.subjects || []) : [], active: true }).catch(() => null);
  if(ok(out) && typeof loadCourses === "function") await loadCourses();
}
async function freshCals(c){
  const have = await fetchClassAdmin(c["Class ID"]).catch(() => null);
  if(!ok(have)) throw new Error("Could not read the calendars");
  return calsOf({ calendars: have.calendars || [] });
}
function calBody(classId, k, over){
  return Object.assign({ action: "updateCalendar", calendarId: k.calendarId, classId: classId, name: k.name || "Calendar", startDate: k.s, days: +k.days || 1,
    weeklyOff: k.weeklyOff || [], links: linksOf(k).length ? linksOf(k) : ["#"], active: k.active !== false, position: "end", relativeTo: "" }, over || {});
}
async function calSave(b){
  const out = await saveCalendarApi(b).catch(err => ({ result: "error", error: String(err && err.message || err) }));
  if(!ok(out)) throw new Error("Calendar: " + errOf(out));
  return out;
}

async function saveClassForm(){
  const I = curInfo(); if(!I || !I.p || !FS.F || FS.busy) return;
  readLinks();
  const F = FS.F, F0 = FS.F0, c = I.c, p = I.p, id = c["Class ID"];
  const links = F.links.map(cleanLink).filter(Boolean);
  const bad = !F.days.length ? "Choose at least one class day" : !/^\d{1,2}:\d{2}$/.test(F.time) ? "Set the class time" : !F.course ? "Choose the course"
    : links.some(l => !linkOk(l)) ? "A Meet link should start with https://" : F.group && !linkOk(cleanLink(F.group)) ? "The WhatsApp group link should start with https://"
    : !(+F.calDays >= 1 && +F.calDays <= CAL_MAX) ? "Calendar days: 1 to " + CAL_MAX : !/^\d{4}-\d{2}-\d{2}$/.test(F.join) ? "Set the joining date"
    : F.teacherId !== F0.teacherId && !/^\d{4}-\d{2}-\d{2}$/.test(F.tFrom) ? "Choose the day the teacher starts" : "";
  if(bad){ toast(bad, true); return; }
  const same = (k) => JSON.stringify(F[k]) === JSON.stringify(F0[k]);
  const steps = [];
  if(!same("teacherId")) steps.push(["Teacher", async () => { const o = await rpc("class_teacher", { planId: p.id, teacherId: F.teacherId, from: F.tFrom }); if(!ok(o)) throw new Error("Teacher: " + errOf(o)); }]);
  if(!same("days")) steps.push(["Class days", async () => { await CS.setDays(p.id, F.days); try{ await CS.follow(id, F.days); }catch(x){ throw new Error("The calendar did not follow the new days: " + (x && x.message || x)); } }]);
  if(!same("time") || !same("times")) steps.push(["Time", async () => {
    const o = await rpc("class_time", { planId: p.id, time: F.time, times: window.MQTimes ? MQTimes.clean(F.times, F.days, F.time) : {} });
    if(!ok(o)) throw new Error("Time: " + errOf(o));
    p.time = F.time; p.times = (o && o.times) || MQTimes.clean(F.times, F.days, F.time);
  }]);
  const pp = {};
  if(!same("course")) pp.course = F.course;
  if(!same("language")) pp.language = F.language;
  if(!same("dur")) pp.duration = +F.dur;
  if(!same("join")) pp.startDate = F.join;
  if(!same("calDays")) pp.calDays = +F.calDays;
  if(Object.keys(pp).length) steps.push(["Class", () => planPatch(p.id, pp)]);
  const so = {};
  if(!same("course")) so.course = F.course;
  if(!same("join")) so.joinDate = F.join;
  if(!same("time")) so.classTime = F.time;
  if(!same("group")) so.whatsapp = cleanLink(F.group);
  if(!same("hifz")) so.hifzLink = cleanLink(F.hifz);
  if(!same("sm")) so.studyMaterial = F.sm;
  if(Object.keys(so).length) steps.push(["Class sheet", async () => { if(so.course) await ensureCourse(so.course); await sheetSave(c, so); }]);
  if(links.join("|") !== F0.links.map(cleanLink).filter(Boolean).join("|")) steps.push(["Meet link", () => saveLinks(I, links)]);
  if(!same("calDays")) steps.push(["Calendar days", () => applyCalDays(I, +F.calDays)]);
  if(!same("signin")) steps.push(["Sign-in", () => saveSignin(I, F.signin)]);
  if(!same("chat")) steps.push(["Chat", async () => { const o = await rpc("chat_set", { planId: p.id, on: !!F.chat }); if(o && o.missing){ FS.chat.missing = true; throw new Error("Chat: run clsdemo-chat-switch-v1.sql in Supabase first"); } if(!ok(o)) throw new Error("Chat: " + errOf(o)); FS.chat.on[p.id] = !!F.chat; }]);
  if(!steps.length){ toast("Nothing changed"); return; }
  await runSteps(steps, "Class saved");
}
async function saveLinks(I, links){
  const c = I.c, p = I.p, t = today();
  const cals = await freshCals(c);
  const live = cals.filter(k => k.e >= t);
  for(const k of live) await calSave(calBody(c["Class ID"], k, { links: links.length ? links : ["#"] }));
  if(!live.length && links.length && !cals.length){
    const s = cycleStart(joinOf(c, p)), n = calDaysOf(Object.assign({}, p, { calDays: +FS.F.calDays }));
    await calSave({ action: "createCalendar", classId: c["Class ID"], name: MONTHS[+s.slice(5, 7) - 1] + " Session", startDate: s, days: n,
      weeklyOff: offOf(FS.F.days.length ? FS.F.days : A.planDays(p)), links: links, active: true, position: "end", relativeTo: "" });
  }
  if(p.noMeet && links.length){ const o = await rpc("plan_flag", { planId: p.id, noMeet: false }); if(ok(o)) p.noMeet = false; }
}
/* calendar days: the running calendar takes the new length when it still ends today or later */
async function applyCalDays(I, n){
  const c = I.c, t = today();
  const cals = await freshCals(c), k = cals.filter(x => x.s <= t && x.e >= t).pop();
  if(!k || +k.days === n) return;
  if(addD(k.s, n - 1) < t){ toast("The running calendar keeps " + k.days + " days (" + n + " would end it before today) — the next ones take " + n); return; }
  const nx = cals.find(x => x.s > k.s);
  if(nx && addD(k.s, n - 1) >= nx.s) n = span(k.s, addD(nx.s, -1));
  await calSave(calBody(c["Class ID"], k, { days: n }));
}
async function saveSignin(I, on){
  const c = I.c, st = I.st || {}, si = (TA.signins || {})[c["Class ID"]];
  const phone = c["Phone"] || A.studentPhone(st), dob = (si && si.dob) || st.dob || "";
  if(on && (!dob || digitsOf(phone).length < 9)) throw new Error("Sign-in needs the date of birth and the phone (Student tab)");
  const o = await sAdmin("set", { classId: c["Class ID"], phone: phone, dob: dob, on: !!on }).catch(() => null);
  if(o && o.missing) throw new Error("Student sign-in is not set up on the server");
  if(!ok(o)) throw new Error("Sign-in: " + errOf(o));
}
async function signOutAll(I){
  if(!confirm("Sign this student out on every phone? They sign in again with the phone and date of birth.")) return;
  const o = await sAdmin("signout", { classId: I.c["Class ID"] }).catch(() => null);
  if(ok(o)){ await A.siLoad(); toast("Signed out on every phone"); paintBody(false); } else toast(errOf(o, "Could not sign out"), true);
}
async function saveStudentForm(){
  const I = curInfo(); if(!I || !I.st || !FS.S || FS.busy) return;
  const S = FS.S, S0 = FS.S0, st = I.st, c = I.c, f = {};
  SF.forEach(k => { const v = String(S[k] || "").trim(); if(v !== String(S0[k] || "").trim()) f[k] = v; });
  if(!Object.keys(f).length){ toast("Nothing changed"); return; }
  if(f.name !== undefined && f.name.length < 2){ toast("Type the student's name", true); return; }
  if(f.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)){ toast("The email does not look right", true); return; }
  if(f.whatsapp && digitsOf(f.whatsapp).length < 7){ toast("The WhatsApp number looks short", true); return; }
  const steps = [["Student", async () => {
    const o = await rpc("student_edit", { studentId: st.id, fields: f });
    if(!ok(o)) throw new Error("Student: " + errOf(o));
    TA.students[st.id] = Object.assign({}, TA.students[st.id], f, o.student || {});
  }]];
  /* what follows the student: the sheet's name and contact number, the sign-in's phone and date of birth */
  steps.push(["Class sheet", async () => {
    const nst = TA.students[st.id] || {}, over = {};
    if(nst.name && nst.name !== c["Student Name"]) over.studentName = nst.name;
    const ph = A.studentPhone(nst); if(ph && last10(ph) !== last10(c["Phone"])) over.phone = ph;
    if(Object.keys(over).length) await sheetSave(c, over);
    const si = (TA.signins || {})[c["Class ID"]];
    if((si || nst.dob) && (f.dob !== undefined || over.phone)){
      const o = await sAdmin("set", { classId: c["Class ID"], phone: over.phone || c["Phone"] || ph, dob: nst.dob || (si && si.dob) || "", on: true }).catch(() => null);
      if(o && !ok(o) && !o.missing) throw new Error("Sign-in: " + errOf(o));
    }
  }]);
  await runSteps(steps, "Student saved");
}
async function runSteps(steps, done){
  FS.busy = true; refreshFoot();
  const b = $("fsFoot").querySelector(".btn-solid"); if(b) b.textContent = "Saving…";
  const doneSteps = [];
  try{
    for(const [label, fn] of steps){ await fn(); doneSteps.push(label); }
  }catch(err){
    FS.busy = false;
    toast(String(err && err.message || err) + (doneSteps.length ? " · saved: " + doneSteps.join(", ") : ""), true);
    await afterSave(false);
    return;
  }
  FS.busy = false;
  toast(done);
  await afterSave(true);
}
async function afterSave(okAll){
  try{ await A.reloadAs(); }catch(x){}
  try{ await A.siLoad(); }catch(x){}
  await loadChat(true);
  const id = FS.open;
  try{ await loadClasses(); }catch(x){}
  A.attQuiet("refresh");
  if(!id || !sheetById(id)){ closeSheet(true); return; }
  FS.F = FS.F0 = FS.S = FS.S0 = null;
  paintSheet(false);
  if(okAll && window.MQMotion && !RM.matches) MQMotion.flash("#fsBody .fs-form");
}

/* ---------------- study material: the page's picker, for this sheet ---------------- */
let SMON = false;
function openSm(){
  if(typeof smBuild !== "function" || !$("smModal")) return;
  smBuild(typeof smParse === "function" ? smParse(FS.F.sm) : []);
  SMON = true; openModal("smModal");
}
(function(){
  const done = $("smDoneBtn"); if(!done) return;
  done.addEventListener("click", () => {
    if(!SMON || !FS.F) return; SMON = false;
    try{ FS.F.sm = smStringify(smCollect()); }catch(x){}
    setTimeout(() => { paintBody(false); }, 0);
  }, true);
})();

/* =================================================================
   6 · CALENDAR — renew from the due date, the first calendar, remove one not started
   ================================================================= */
function ensureRenew(){
  if($("fsRenew")) return;
  const d = document.createElement("div");
  d.className = "modal-backdrop fs-back fs-small"; d.id = "fsRenew";
  d.innerHTML = `<div class="modal fs-mini" role="dialog" aria-modal="true" aria-labelledby="fsRnT">
    <div class="fs-mh"><b id="fsRnT"></b><small id="fsRnS"></small></div>
    <div class="fs-mb" id="fsRnB"></div>
    <div class="fs-mf"><button type="button" class="btn-ghost" data-rn="no">Cancel</button><button type="button" class="btn-solid" data-rn="yes" id="fsRnGo"></button></div></div>`;
  document.body.appendChild(d);
  d.addEventListener("click", ev => {
    if(ev.target === d){ closeModal("fsRenew"); return; }
    const b = ev.target.closest("[data-rn]"); if(!b || b.disabled) return;
    if(b.dataset.rn === "no") closeModal("fsRenew");
    else if(b.dataset.rn === "yes") doRenew();
    else if(b.dataset.rn === "due"){ RN.start = RN.due; paintRenew(); }
  });
  d.addEventListener("input", ev => {
    const t = ev.target;
    if(t.id === "fsRnFrom" && /^\d{4}-\d{2}-\d{2}$/.test(t.value)){ RN.start = t.value; paintRenewLine(); }
    if(t.id === "fsRnDays"){ RN.days = Math.round(+t.value) || 0; paintRenewLine(); }
    if(t.id === "fsRnLink"){ RN.link = t.value; }
  });
}
const RN = { id: "", mode: "", start: "", due: "", days: CAL_DEFAULT, link: "", links: [], busy: false };
function openRenew(I, mode){
  ensureRenew();
  const p = I.p || {}, base = I.latest;
  RN.id = I.c["Class ID"]; RN.mode = mode; RN.busy = false;
  /* renew: the next due date — or, when months were missed, the due date of the cycle running today (same day of the month) */
  let due = mode === "first" ? cycleStart(joinOf(I.c, p)) : I.due;
  if(mode !== "first" && due){ const jd = +joinOf(I.c, p).slice(8, 10); for(let g = 0; g < 400 && dueAfter(due, jd) <= today(); g++) due = dueAfter(due, jd); }
  RN.due = due;
  RN.start = RN.due; RN.days = calDaysOf(p);
  RN.links = base ? linksOf(base) : []; RN.link = RN.links[0] || "";
  $("fsRnT").textContent = mode === "first" ? "Make calendar" : "Renew";
  $("fsRnS").textContent = ((I.st && I.st.name) || I.c["Student Name"]) + (mode === "first" ? " · cycle from the " + ordinal(+RN.due.slice(8)) : " · due " + fmt(RN.due, true));
  $("fsRnGo").textContent = mode === "first" ? "Make calendar" : "Renew";
  paintRenew();
  openModal("fsRenew");
}
function ordinal(n){ const s = ["th", "st", "nd", "rd"], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
function paintRenew(){
  $("fsRnB").innerHTML = `<div class="fs-g2">
      <label class="fs-f"><span>From</span><input type="date" id="fsRnFrom" value="${esc(RN.start)}" /></label>
      <label class="fs-f"><span>Days</span><input type="number" id="fsRnDays" min="1" max="${CAL_MAX}" inputmode="numeric" value="${RN.days}" /></label>
    </div>
    ${RN.links.length ? "" : `<label class="fs-f"><span>Meet link</span><input type="url" inputmode="url" id="fsRnLink" value="${esc(RN.link)}" placeholder="https://meet.google.com/abc-defg-hij" autocomplete="off" /></label>`}
    <div class="fs-rl" id="fsRnL"></div>`;
  paintRenewLine();
}
function paintRenewLine(){
  const c = sheetById(RN.id), I = c ? infoOf(c) : null, el = $("fsRnL"); if(!I || !el) return;
  const okDays = RN.days >= 1 && RN.days <= CAL_MAX, okStart = /^\d{4}-\d{2}-\d{2}$/.test(RN.start);
  const days = I.p ? A.planDays(I.p) : [];
  let line = "";
  if(okDays && okStart){
    const end = addD(RN.start, RN.days - 1), k = { s: RN.start, e: end, weeklyOff: offOf(days.length ? days : WK) };
    const cut = I.cals.filter(x => x.s < RN.start && x.e >= RN.start), gap = gapCal(I.cals, RN.start);
    const later = I.cals.filter(x => x.s >= RN.start);
    line = `<b>${esc(fmt(RN.start))} → ${esc(fmt(end, true))}</b><span>${classDaysIn(k)} class days${RN.links.length ? " · same Meet link" : ""}</span>` +
      (cut.length ? `<small>The current calendar ends ${esc(fmt(addD(RN.start, -1)))}.</small>` : "") +
      (gap ? `<small>The current calendar runs on to ${esc(fmt(addD(RN.start, -1)))} — no days without a calendar.</small>` : "") +
      (later.length ? `<small class="warn">A calendar from ${esc(fmt(later[0].s))} is already there — remove it first, or start after it.</small>` : "") +
      (RN.mode === "renew" && RN.start !== RN.due ? `<small>Next due date: ${esc(fmt(dueAfter(RN.start, +RN.start.slice(8))))} · <button type="button" class="fs-text sm" data-rn="due">Back to the ${esc(ordinal(+RN.due.slice(8)))}</button></small>` : "");
    $("fsRnGo").disabled = !!later.length || RN.busy;
  } else { line = `<small class="warn">${okStart ? "Days: 1 to " + CAL_MAX : "Choose the first day"}</small>`; $("fsRnGo").disabled = true; }
  el.innerHTML = line;
}
/* a calendar of the cycle just before that stops short of the new start (an old "till month end" one):
   it runs on to the day before, so the paid month has no empty days */
function gapCal(cals, start){
  const prev = cals.filter(x => x.s < start).pop();
  return prev && addD(prev.e, 1) < start && prev.s >= addD(start, -32) ? prev : null;
}
async function doRenew(){
  const c = sheetById(RN.id); if(!c || RN.busy) return;
  const I = infoOf(c), p = I.p || {};
  const links = RN.links.length ? RN.links : [cleanLink(RN.link)].filter(Boolean);
  if(!links.length || links.some(l => !linkOk(l))){ toast("Add the Meet link (https://…)", true); return; }
  if(!(RN.days >= 1 && RN.days <= CAL_MAX)){ toast("Days: 1 to " + CAL_MAX, true); return; }
  RN.busy = true; const go = $("fsRnGo"); go.disabled = true; go.textContent = "Saving…";
  try{
    const cals = await freshCals(c);
    if(cals.some(x => x.s >= RN.start)) throw new Error("A calendar from " + fmt(cals.find(x => x.s >= RN.start).s) + " is already there");
    for(const k of cals.filter(x => x.s < RN.start && x.e >= RN.start)) await calSave(calBody(c["Class ID"], k, { days: span(k.s, addD(RN.start, -1)) }));
    const gap = gapCal(cals, RN.start);
    if(gap) await calSave(calBody(c["Class ID"], gap, { days: span(gap.s, addD(RN.start, -1)) }));
    const days = A.planDays(p);
    await calSave({ action: "createCalendar", classId: c["Class ID"], name: MONTHS[+RN.start.slice(5, 7) - 1] + " Session", startDate: RN.start, days: RN.days,
      weeklyOff: offOf(days.length ? days : WK), links: links, active: true, position: "end", relativeTo: "" });
    if(p.id && p.noMeet){ const o = await rpc("plan_flag", { planId: p.id, noMeet: false }); if(ok(o)) p.noMeet = false; }
    closeModal("fsRenew");
    toast((RN.mode === "first" ? "Calendar made · " : "Renewed · ") + fmt(RN.start) + " → " + fmt(addD(RN.start, RN.days - 1), true));
    await loadClasses();
    if(FS.open === RN.id){ paintSheet(false); const m = document.querySelector("#fsBody .fs-calc"); if(m && !RM.matches){ m.classList.remove("pop"); void m.offsetWidth; m.classList.add("pop"); } }
  }catch(err){ toast(String(err && err.message || err), true); }
  finally{ RN.busy = false; if($("fsRnGo")){ $("fsRnGo").textContent = RN.mode === "first" ? "Make calendar" : "Renew"; paintRenewLine(); } }
}
async function removeCal(I, calId){
  const k = I.cals.find(x => String(x.calendarId) === String(calId)); if(!k) return;
  if(k.s <= today()){ toast("A calendar that has started stays", true); return; }
  if(!confirm("Remove the calendar " + fmt(k.s) + " – " + fmt(k.e, true) + "? The one before it keeps its own days.")) return;
  const out = await deleteCalendarApi(k.calendarId).catch(err => ({ result: "error", error: String(err && err.message || err) }));
  if(!ok(out)){ toast(errOf(out, "Not removed"), true); return; }
  toast("Calendar removed");
  await loadClasses(); if(FS.open) paintSheet(false);
}

/* =================================================================
   7 · MORE — WhatsApp, inactive / active, delete
   ================================================================= */
/* v7: the class's WhatsApp group link (Links → WhatsApp group) */
function groupLink(I){ const g = String((I && I.c && I.c["WhatsApp Group Link"]) || "").trim(); return /^https:\/\/\S+$/i.test(g) ? g : ""; }
function whatsapp(I){
  const st = I.st || {}, ph = digits(A.studentPhone(st) || I.c["Phone"]);
  if(!ph){ toast("No WhatsApp number saved — add it in the Student tab", true); return; }
  const name = String(st.guardian || st.name || I.c["Student Name"] || "").trim();
  const msg = "Assalamu Alaikum" + (name ? " " + name.split(" ")[0] : "") + " 🌙\n\n";                       /* v6: a direct chat — no link */
  window.open("https://wa.me/" + ph + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
}
function ensureAsk(){
  if($("fsAsk")) return;
  const d = document.createElement("div");
  d.className = "modal-backdrop fs-back fs-small"; d.id = "fsAsk";
  d.innerHTML = `<div class="modal fs-mini" role="dialog" aria-modal="true" aria-labelledby="fsAkT"><div class="fs-mh"><b id="fsAkT"></b><small id="fsAkS"></small></div>
    <div class="fs-mb" id="fsAkB"></div><div class="fs-mf" id="fsAkF"></div></div>`;
  document.body.appendChild(d);
  d.addEventListener("click", ev => {
    if(ev.target === d){ answer(null); return; }
    const ch = ev.target.closest("[data-day]"); if(ch){ const i = $("fsAkDay"); if(i) i.value = ch.dataset.day; d.querySelectorAll("[data-day]").forEach(x => x.classList.toggle("on", x === ch)); return; }
    const b = ev.target.closest("[data-ak]"); if(!b || b.disabled) return;
    answer(b.dataset.ak === "no" ? null : { how: b.dataset.ak, day: ($("fsAkDay") && $("fsAkDay").value) || today(), reason: (($("fsAkWhy") || {}).value || "").trim() });
  });
}
let ASK = null;
function answer(v){ closeModal("fsAsk"); const r = ASK; ASK = null; if(r) r(v); }
function ask(title, sub, body, buttons){
  ensureAsk();
  $("fsAkT").textContent = title; $("fsAkS").textContent = sub || ""; $("fsAkB").innerHTML = body || "";
  $("fsAkF").innerHTML = '<button type="button" class="btn-ghost" data-ak="no">Cancel</button>' + buttons.map(([k, l, cls]) => `<button type="button" class="${cls || "btn-solid"}" data-ak="${k}">${l}</button>`).join("");
  openModal("fsAsk");
  return new Promise(r => { ASK = r; });
}
function lastDayBox(p){
  const t = today();
  return `<div class="fs-f"><span>Last class day</span><div class="fs-seg"><button type="button" class="on" data-day="${t}">Today</button><button type="button" data-day="${addD(t, -1)}">Yesterday</button></div>
      <input type="date" id="fsAkDay" value="${t}" min="${esc((p && p.startDate) || "")}" /></div>
    <label class="fs-f"><span>Reason <small>optional</small></span><input id="fsAkWhy" placeholder="finished, moved, fees…" autocomplete="off" /></label>`;
}
async function onOff(I, on){
  const p = I.p, c = I.c, name = (I.st && I.st.name) || c["Student Name"];
  const a = await ask(on ? "Make active again" : "Make inactive", name + (p ? " · " + p.course : ""),
    on ? `<p class="fs-p">The class sheet opens again; the attendance and the teacher page show the class from today.</p>` : `<p class="fs-p">The class sheet turns off now; the attendance and the teacher page keep the class until the last day.</p>${lastDayBox(p)}`,
    [["go", on ? "Make active" : "Make inactive", on ? "btn-solid" : "btn-solid danger"]]);
  if(!a) return;
  try{
    if(p && (on ? !runs(p) || p.endDate : runs(p))){
      const o = await rpc("class_onoff", { planId: p.id, on: on, lastDay: a.day, reason: a.reason });
      if(!ok(o) && !(o && o.missing)) throw new Error(errOf(o));
    }
    await sheetSave(c, { status: on ? "Active" : "Inactive" });
    toast(on ? "Active again" : "Inactive · last class " + fmt(a.day));
  }catch(err){ toast(String(err && err.message || err), true); }
  await afterSave(true);
}
async function delSheet(I){
  const p = I.p, c = I.c, name = (I.st && I.st.name) || c["Student Name"];
  if(p && (p.testStudent || p.testCopy || isTestId(p.studentId)) && window.NC && NC.removeClass){ closeSheet(true); NC.removeClass(p.id); return; }
  const running = p && runs(p);
  const tick = `<label class="fs-tick"><input type="checkbox" id="fsAkOk" /><span>I understand: <b>${esc(name)}</b>'s class sheet, its calendars and its link are deleted. This cannot be undone.</span></label>`;
  const asked = ask("Delete the class sheet", name + " · the share link stops working",
    (running ? `<p class="fs-p">The class (${esc(p.course || "")}) still runs in the attendance.</p>${lastDayBox(p)}` : `<p class="fs-p">The sheet and its calendars are deleted. The student and the attendance stay.</p>`) + tick,
    running ? [["only", "Sheet only", "btn-ghost"], ["both", "Delete both", "btn-solid danger"]] : [["only", "Delete", "btn-solid danger"]]);
  const lock = () => { const on = !!($("fsAkOk") && $("fsAkOk").checked); document.querySelectorAll('#fsAkF [data-ak="only"],#fsAkF [data-ak="both"]').forEach(b => { b.disabled = !on; }); };
  lock(); const tk = $("fsAkOk"); if(tk) tk.addEventListener("change", lock);
  const a = await asked;
  if(!a) return;
  if(!($("fsAkOk") && $("fsAkOk").checked)) return;
  try{
    if(a.how === "both"){ const o = await rpc("class_onoff", { planId: p.id, on: false, lastDay: a.day, reason: a.reason }); if(!ok(o) && !(o && o.missing)) throw new Error(errOf(o)); }
    const out = await deleteClassApi(c["Class ID"]);
    if(!ok(out)) throw new Error(errOf(out, "Delete failed"));
    toast(a.how === "both" ? "Deleted · the class ends " + fmt(a.day) : "Class sheet deleted");
    closeSheet(true);
    try{ await A.reloadAs(); }catch(x){}
    await loadClasses();
  }catch(err){ toast(String(err && err.message || err), true); }
}

/* =================================================================
   7b · v2 — CHAT, PAUSE, A CALENDAR'S DAYS
   ================================================================= */
function openChat(I){
  const p = I.p; if(!p || !p.id) return;
  if(window.MQChatAdminStart) window.MQChatAdminStart();
  if(!window.MQChat3){ toast("Chat is not ready yet — try again in a moment", true); return; }
  const go = () => MQChat3.open("class", p.id);
  (MQChat3.refresh ? Promise.resolve(MQChat3.refresh()).catch(() => null) : Promise.resolve()).then(go);
}
function pzChips(k, list){
  return `<div class="fs-seg fs-pzs" data-pzk="${k}">${list.map(([l, d], i) => `<button type="button" data-pz="${k}" data-d="${esc(d)}">${esc(l)}</button>`).join("")}</div>`;
}
function ensurePzChips(){
  const d = $("fsAsk"); if(!d || d._pz) return; d._pz = true;
  d.addEventListener("click", ev => {
    const b = ev.target.closest("[data-pz]"); if(!b) return;
    const k = b.dataset.pz, inp = $(k === "from" ? "fsPzFrom" : "fsPzBack"); if(!inp) return;
    let v = b.dataset.d;
    if(/^\+\d+$/.test(v)){ const f = ($("fsPzFrom") || {}).value || today(); v = addD(f, +v.slice(1)); }
    inp.value = v;
    b.parentNode.querySelectorAll("[data-pz]").forEach(x => x.classList.toggle("on", x === b));
    pzLine();
  });
  d.addEventListener("input", ev => { if(ev.target && /^fsPz/.test(ev.target.id)) pzLine(); });
}
function pzLine(){
  const el = $("fsPzL"); if(!el) return;
  const f = ($("fsPzFrom") || {}).value || "", b = ($("fsPzBack") || {}).value || "";
  if(!/^\d{4}-\d{2}-\d{2}$/.test(f)){ el.innerHTML = '<small class="warn">Choose the first day with no class</small>'; return; }
  if(b && b <= f){ el.innerHTML = '<small class="warn">The restart day must be after the first day off</small>'; return; }
  el.innerHTML = `<b>${esc(fmt(f))} → ${b ? esc(fmt(addD(b, -1))) : "until restarted"}</b><span>${b ? span(f, addD(b, -1)) + " days off · back " + esc(fmt(b)) : "Restart it from here when classes start again"}</span>`;
}
async function pauseDialog(I, z){
  const p = I.p; if(!p || !p.id){ toast("This class sheet has no class in the attendance", true); return; }
  const t = today(), name = (I.st && I.st.name) || I.c["Student Name"];
  const from = z ? z.from : t, back = z && z.until ? addD(z.until, 1) : "";
  const started = !!(z && z.from <= t);
  const body = `<div class="fs-f"><span>First day with no class</span>${started ? "" : pzChips("from", [["Today", t], ["Tomorrow", addD(t, 1)]])}
      <input type="date" id="fsPzFrom" value="${esc(from)}" min="${esc(p.startDate || "")}"${started ? " readonly" : ""} /></div>
    <div class="fs-f"><span>Classes restart on</span>${pzChips("back", [["1 week", "+7"], ["2 weeks", "+14"], ["1 month", "+30"], ["Not decided", ""]])}
      <input type="date" id="fsPzBack" value="${esc(back)}" /></div>
    <label class="fs-f"><span>Reason <small>optional</small></span><input id="fsPzWhy" value="${esc((z && z.reason) || "")}" placeholder="exams, travel, illness…" autocomplete="off" /></label>
    <div class="fs-rl" id="fsPzL"></div>
    <p class="fs-p fs-mute">These days are not class days: no unmarked days in the attendance, the teacher sees “Paused”, the student's class sheet has no join link. The calendar and the fee stay as they are.</p>`;
  const asked = ask(z ? "Change the pause" : "Pause class", name + " · " + (p.course || ""), body, [["go", z ? "Save" : "Pause"]]);
  ensurePzChips(); pzLine();
  const a = await asked; if(!a) return;
  const f = ($("fsPzFrom") || {}).value || "", b = ($("fsPzBack") || {}).value || "", why = (($("fsPzWhy") || {}).value || "").trim();
  if(!/^\d{4}-\d{2}-\d{2}$/.test(f)){ toast("Choose the first day with no class", true); return; }
  if(p.startDate && f < p.startDate){ toast("The class starts on " + fmt(p.startDate), true); return; }
  if(p.endDate && f > p.endDate){ toast("The class ends on " + fmt(p.endDate), true); return; }
  if(b && b <= f){ toast("The restart day must be after the first day off", true); return; }
  const until = b ? addD(b, -1) : "";
  const list = pzList(p).map(x => Object.assign({}, x));
  const me = z ? list.find(x => x.from === z.from) : null;
  if(pzOverlap(list, f, until, me)){ toast("These days overlap another pause", true); return; }
  const who = (window.ATT_ACTOR && ATT_ACTOR.name) || "Admin", at = new Date().toISOString();
  if(me){ me.from = f; me.until = until; me.reason = why; me.by = who; me.at = at; }
  else list.push({ from: f, until: until, reason: why, by: who, at: at });
  await savePauses(I, list, (z ? "Pause changed · " : "") + pzLabel({ from: f, until: until }));
}
async function restartPause(I){
  const p = I.p, z = p && pzCurrent(p); if(!z) return;
  const t = today(), name = (I.st && I.st.name) || I.c["Student Name"];
  const body = `<div class="fs-f"><span>Classes restart on</span>${pzChips("back", [["Today", t], ["Tomorrow", addD(t, 1)]])}
      <input type="date" id="fsPzBack" value="${esc(t)}" /><input type="hidden" id="fsPzFrom" value="${esc(z.from)}" /></div><div class="fs-rl" id="fsPzL"></div>`;
  const asked = ask("Restart classes", name + " · paused since " + fmt(z.from), body, [["go", "Restart"]]);
  ensurePzChips(); pzLine();
  const a = await asked; if(!a) return;
  const b = ($("fsPzBack") || {}).value || t;
  const list = pzList(p).map(x => Object.assign({}, x)), me = list.find(x => x.from === z.from); if(!me) return;
  if(b <= me.from) list.splice(list.indexOf(me), 1);           /* restarted on its first day: no pause at all */
  else me.until = addD(b, -1);
  if(list.indexOf(me) >= 0 && pzOverlap(list, me.from, me.until, me)){ toast("These days overlap another pause", true); return; }
  await savePauses(I, list, "Classes restart " + fmt(b));
}
async function removePause(I){
  const p = I.p, z = p && pzCurrent(p); if(!z) return;
  const a = await ask("Remove this pause?", pzLabel(z), `<p class="fs-p">The class runs as usual on these days.</p>`, [["go", "Remove", "btn-solid danger"]]);
  if(!a) return;
  await savePauses(I, pzList(p).filter(x => x.from !== z.from), "Pause removed");
}
async function savePauses(I, list, msg){
  try{ await planPatch(I.p.id, { pauses: list }); toast(msg); }
  catch(err){ toast(String(err && err.message || err), true); return; }
  await afterSave(true);
}
/* a calendar's days, later (a 30-day renewal made 35 or 40) — it must not run into the next one */
async function editCal(I, calId){
  const k = I.cals.find(x => String(x.calendarId) === String(calId)); if(!k) return;
  const nxt = I.cals.find(x => x.s > k.s), maxD = Math.min(CAL_MAX, nxt ? span(k.s, addD(nxt.s, -1)) : CAL_MAX);
  const days0 = Math.max(1, +k.days || 1);
  const line = n => {
    const e = addD(k.s, n - 1);
    return n >= 1 && n <= CAL_MAX ? (nxt && e >= nxt.s ? `<small class="warn">Runs into the calendar from ${esc(fmt(nxt.s))} — up to ${maxD} days here</small>`
      : `<b>${esc(fmt(k.s))} → ${esc(fmt(e, true))}</b><span>${classDaysIn({ s: k.s, e: e, weeklyOff: k.weeklyOff })} class days</span>`) : `<small class="warn">Days: 1 to ${CAL_MAX}</small>`;
  };
  const body = `<div class="fs-f"><span>Days</span><div class="fs-seg fs-pzs">${[30, 35, 36, 40].filter(n => n <= maxD || n === days0).map(n => `<button type="button" data-cd="${n}"${n === days0 ? ' class="on"' : ""}>${n}</button>`).join("")}</div>
      <input type="number" id="fsCdN" min="1" max="${CAL_MAX}" inputmode="numeric" value="${days0}" /></div><div class="fs-rl" id="fsCdL">${line(days0)}</div>`;
  const asked = ask("Calendar days", fmt(k.s) + " – " + fmt(k.e, true) + " · now " + days0 + " days", body, [["go", "Save"]]);
  const d = $("fsAsk"), paint = () => { const n = Math.round(+(($("fsCdN") || {}).value)) || 0; const l = $("fsCdL"); if(l) l.innerHTML = line(n);
    const g = document.querySelector('#fsAkF [data-ak="go"]'); if(g) g.disabled = !(n >= 1 && n <= maxD) || n === days0; };
  if(d && !d._cd){ d._cd = true;
    d.addEventListener("click", ev => { const b = ev.target.closest("[data-cd]"); if(!b) return; $("fsCdN").value = b.dataset.cd; b.parentNode.querySelectorAll("[data-cd]").forEach(x => x.classList.toggle("on", x === b)); paint(); });
    d.addEventListener("input", ev => { if(ev.target && ev.target.id === "fsCdN"){ d.querySelectorAll("[data-cd]").forEach(x => x.classList.toggle("on", x.dataset.cd === ev.target.value)); paint(); } }); }
  paint();
  const a = await asked; if(!a) return;
  const n = Math.round(+(($("fsCdN") || {}).value)) || 0;
  if(!(n >= 1 && n <= maxD) || n === days0) return;
  try{
    const cals = await freshCals(I.c), cur = cals.find(x => String(x.calendarId) === String(calId));
    if(!cur) throw new Error("The calendar was not found — reload the page");
    const nx = cals.find(x => x.s > cur.s);
    if(nx && addD(cur.s, n - 1) >= nx.s) throw new Error("Runs into the calendar from " + fmt(nx.s));
    await calSave(calBody(I.c["Class ID"], cur, { days: n }));
    toast("Calendar · " + fmt(cur.s) + " → " + fmt(addD(cur.s, n - 1), true) + " · " + n + " days");
    await loadClasses();
    if(FS.open){ paintSheet(false); const m = document.querySelector("#fsBody .fs-calc"); if(m && !RM.matches){ m.classList.remove("pop"); void m.offsetWidth; m.classList.add("pop"); } }
  }catch(err){ toast(String(err && err.message || err), true); }
}
/* v2 · styles for what is new here (one file less to load) */
(function(){
  if(document.getElementById("fsV2css")) return;
  const st = document.createElement("style"); st.id = "fsV2css";
  st.textContent = `
.fs-pane.in.fwd{animation:fsSlideF .2s cubic-bezier(.25,.8,.3,1) both}
.fs-pane.in.back{animation:fsSlideB .2s cubic-bezier(.25,.8,.3,1) both}
@keyframes fsSlideF{from{opacity:0;transform:translate3d(22px,0,0)}}
@keyframes fsSlideB{from{opacity:0;transform:translate3d(-22px,0,0)}}
.fs-sheet{will-change:height}
.fs-quick.q4{grid-template-columns:repeat(4,1fr)}
.fs-quick.q4 button span{font-size:11.5px}
.fs-quick.qn{grid-template-columns:repeat(var(--qn,3),minmax(0,1fr))}
.fs-quick.qn button span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.fs-quick.qn[style*="--qn:5"]{gap:6px}.fs-quick.qn[style*="--qn:5"] button span{font-size:10.5px}
.fs-grpb svg{color:#25d366}
.fs-lock{padding:10px 0}.fs-lock b{display:block;font-size:14px}.fs-lock small{display:block;margin-top:2px;font-size:12px;opacity:.7}.fs-lock.no b{color:#f6cf9a}
.fs-pzc{border-color:rgba(232,169,92,.35)!important;background:rgba(232,169,92,.07)!important}
.fs-pzc .fs-acts{flex-wrap:wrap}
.fs-pzs{margin:0 0 6px;flex-wrap:wrap}
.fs-pzs button:active,.fs-tick:active{transform:scale(.96)}

.fs-tick{display:flex;gap:10px;align-items:flex-start;margin:12px 0 2px;padding:11px 12px;border-radius:12px;cursor:pointer;
  border:1px solid rgba(244,114,114,.35);background:rgba(244,114,114,.07);font-size:13px;line-height:1.45;transition:transform .12s}
.fs-tick input{flex:none;width:20px;height:20px;margin:1px 0 0;accent-color:#f47272}
#fsAkF button:disabled{opacity:.45;cursor:not-allowed}
.fs-hl{animation:fsHl 1.1s ease}
@keyframes fsHl{0%,100%{box-shadow:none}25%{box-shadow:0 0 0 3px rgba(232,169,92,.55);border-radius:12px}}
@media (prefers-reduced-motion: reduce){.fs-pane.in.fwd,.fs-pane.in.back,.fs-hl{animation:none!important}}`;
  document.head.appendChild(st);
})();

/* =================================================================
   8 · CHAT SWITCHES, KEEPING SHEETS IN STEP, MESSAGES
   ================================================================= */
async function loadChat(force){
  if(!force && FS.chat.loaded && Date.now() - FS.chat.at < 60000) return;
  const o = await rpc("chat_list", {});
  FS.chat.at = Date.now(); FS.chat.loaded = true;
  if(o && o.missing){ FS.chat.missing = true; FS.chat.on = {}; return; }
  if(ok(o)){ FS.chat.missing = false; FS.chat.on = o.on || {}; }
}
/* the server keeps a sheet's name, time and joining date with its class; this page asks it now and then */
async function syncSheets(){
  if(FS.sync.busy || Date.now() - FS.sync.at < 300000) return;
  FS.sync.busy = true; FS.sync.at = Date.now();
  const out = await rpc("sheet_sync", {});
  FS.sync.busy = false;
  if(ok(out) && out.changed > 0) await loadClasses();
}
/* edits made anywhere end up on the sheet: course and contact number from the main records */
async function reconcile(){
  const R = FS.rec;
  if(R.busy || !TA.loaded || !sheets().length || Date.now() - R.at < 300000) return;
  R.busy = true; R.at = Date.now();
  let n = 0;
  try{
    for(const c of sheets().slice()){
      if(n >= 8) break;
      if((c["Status"] || "Active") !== "Active") continue;
      const p = A.planOfSheet(c), st = stOf(c); if(!p || !st) continue;
      const over = {};
      if(p.course && String(p.course).trim().toLowerCase() !== String(c["Course"] || "").trim().toLowerCase()) over.course = p.course;
      if(st.name && st.name !== c["Student Name"]) over.studentName = st.name;
      const ph = A.studentPhone(st); if(ph && last10(ph).length >= 7 && last10(ph) !== last10(c["Phone"])) over.phone = ph;
      if(/^\d{1,2}:\d{2}$/.test(p.time || "") && p.time !== String(c["Class Time"] || "")) over.classTime = p.time;
      if(/^\d{4}-\d{2}-\d{2}$/.test(p.startDate || "") && p.startDate !== iso(c["Join Date"])) over.joinDate = p.startDate;
      if(!Object.keys(over).length) continue;
      const key = c["Class ID"] + JSON.stringify(over); if(R.tried[key]) continue; R.tried[key] = 1;
      try{
        if(over.course) await ensureCourse(over.course);
        await sheetSave(c, over); n++;
        const si = (TA.signins || {})[c["Class ID"]];
        if(over.phone && si) await sAdmin("set", { classId: c["Class ID"], phone: over.phone, dob: si.dob || st.dob || "", on: !!si.on }).catch(() => null);
      }catch(x){ console.warn("focus: sheet not brought in step", c["Class ID"], x); }
    }
  }finally{ R.busy = false; }
  if(n){ await loadClasses(); }
}
window.addEventListener("message", ev => {
  if(ev.origin !== location.origin || !ev.data || ev.data.type !== "mq-att") return;
  const e = ev.data.ev;
  if(e === "open-calendar" || e === "open-student"){
    const all = A.sheetsOf(String(ev.data.studentId || "").toUpperCase());
    const c = all.find(x => { const p = A.planOfSheet(x); return p && p.id === ev.data.planId; }) || all[0];
    if(!c){ toast("This student has no class sheet", true); return; }
    if(A.closeAtt) A.closeAtt();
    openSheet(c["Class ID"], ["class", "student"].indexOf(ev.data.tab) >= 0 ? ev.data.tab : "ov"); return;
  }
  if(["student-edited", "plan-edited", "plan-paused", "plan-stopped", "days-changed", "plan-added", "student-added"].indexOf(e) >= 0){
    clearTimeout(FS.msgT);
    FS.msgT = setTimeout(async () => {
      try{ await A.reloadAs(); }catch(x){}
      FS.rec.at = 0; FS.att = {};
      try{ await loadClasses(); }catch(x){}
      reconcile();
      if(FS.open && !dirty()) paintSheet(false);
    }, 1500);
  }
});

/* the class time is the CLASS's time (the Live list's time button, the menu's class times): the sheet follows */
async function classTimeOf(classId, time){
  const c = sheetById(classId), p = c && TA.loaded ? A.planOfSheet(c) : null;
  if(!p) return null;
  const o = await rpc("class_time", { planId: p.id, time: time || "" });
  if(o && o.missing) return null;
  if(ok(o)){ p.time = o.classTime || time; A.attQuiet("refresh"); }
  return o;
}
if(typeof setClassTimeApi === "function"){
  const _one = setClassTimeApi;
  setClassTimeApi = async function(classId, time){
    const o = await classTimeOf(classId, time);
    if(o === null) return _one(classId, time);
    return ok(o) ? { result: "success", classTime: o.classTime || time } : o;
  };
}
if(typeof setClassTimesApi === "function"){
  const _many = setClassTimesApi;
  setClassTimesApi = async function(entries){
    let saved = 0; const refused = [], rest = [];
    for(const x of (entries || [])){
      const o = await classTimeOf(x.classId, x.classTime);
      if(o === null) rest.push(x); else if(ok(o)) saved++; else refused.push(x.classId);
    }
    if(rest.length){ const o = await _many(rest); if(ok(o)){ saved += +o.saved || 0; (o.refused || []).forEach(r => refused.push(r)); } else rest.forEach(x => refused.push(x.classId)); }
    return { result: "success", saved: saved, refused: refused };
  };
}

/* =================================================================
   9 · START
   ================================================================= */
setupList();
/* after each load of the list: the chat switches, the server's sheet sync, then the sheets in step */
if(typeof loadClasses === "function"){
  const _load = loadClasses;
  loadClasses = async function(){
    const r = await _load.apply(this, arguments);
    if(TA.loaded){ loadChat(false).then(() => { if(FS.open && FS.tab === "class" && !dirty()) paintBody(false); }); syncSheets(); setTimeout(reconcile, 1500); }
    return r;
  };
}
(function wait(n){
  if(TA.loaded && sheets().length){ loadChat(false); syncSheets(); setTimeout(reconcile, 2500); if(typeof applyView === "function") applyView(); return; }
  if(n < 120) setTimeout(() => wait(n + 1), 500);
})(0);
/* old calendar addresses and ?s=<Class ID> open the student */
(function(){
  const q = new URLSearchParams(location.search), id = q.get("cal") || q.get("s"); if(!id) return;
  let n = 0;
  const t = setInterval(() => { n++; if(sheetById(id) && TA.loaded){ clearInterval(t); openSheet(id, "ov"); } else if(n > 80) clearInterval(t); }, 250);
})();
/* calendar buttons anywhere on the page (Live list, old links) open the student */
document.addEventListener("click", ev => {
  const b = ev.target.closest('a[href^="calendars.html?id="], [data-cal]');
  if(!b || b.closest("#fsModal")) return;
  const id = b.dataset.cal || new URL(b.getAttribute("href"), location.href).searchParams.get("id");
  if(!id || !sheetById(id)) return;
  ev.preventDefault(); ev.stopPropagation(); openSheet(id, "ov");
}, true);
document.addEventListener("keydown", ev => {
  if(ev.key === "Escape" && FS.menu){ FS.menu = false; paintMenu(); paintHeadMenu(); }
  if((ev.key === "Enter" || ev.key === " ") && ev.target.classList && ev.target.classList.contains("fs-calr")){ ev.preventDefault(); ev.target.click(); }
});

/* v3 · swipe the sheet left or right for the next or the last tab */
(function(){
  const W = { on: false, x: 0, y: 0, t: 0 };
  const sideways = (el, stop) => { for(let n = el; n && n !== stop; n = n.parentElement){ if(n.scrollWidth > n.clientWidth + 4){ const ox = getComputedStyle(n).overflowX; if(ox === "auto" || ox === "scroll") return true; } } return false; };
  document.addEventListener("touchstart", ev => {
    const b = ev.target.closest && ev.target.closest("#fsBody");
    W.on = !!b && ev.touches.length === 1 && !ev.target.closest("input,textarea,select,[contenteditable],.fs-menu") && !sideways(ev.target, b);
    if(W.on){ W.x = ev.touches[0].clientX; W.y = ev.touches[0].clientY; W.t = Date.now(); }
  }, { passive: true });
  document.addEventListener("touchend", ev => {
    if(!W.on) return; W.on = false;
    const t = ev.changedTouches && ev.changedTouches[0]; if(!t || !FS.open) return;
    const dx = t.clientX - W.x, dy = t.clientY - W.y;
    if(Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 2 || Date.now() - W.t > 700) return;
    const order = ["ov", "class", "student"], v = order[order.indexOf(FS.tab) + (dx < 0 ? 1 : -1)];
    const b = v && document.querySelector('#fsTabs [data-fs="tab"][data-v="' + v + '"]');
    if(b){ b.click(); try{ if(navigator.vibrate) navigator.vibrate(6); }catch(x){} }
  }, { passive: true });
})();

window.FOCUS = { open: openSheet, info: id => { const c = sheetById(id); return c ? infoOf(c) : null; }, dueAfter: dueAfter, cycleStart: cycleStart };
})();
