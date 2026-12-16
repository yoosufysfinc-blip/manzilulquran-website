/* phase3.v2.js — DEMO ADMIN CLASS SHEET (/portal/demo/classes/), 2026-12-15. Replaces phase3.v1.js.
   Needs clsdemo-phase3-v1.sql (and clsdemo-phase4-v1.sql for "an admin stays an admin" on the server).
   v2 · ADMINS (E3, as the office asked):
     · no Teacher / Admin switch in a profile any more — once a person is an admin, they stay an admin;
     · an admin is a small, plain card in the teachers list (the Admin mark, the ID) — nothing else special;
     · no "+ New admin" button: HOLD "New teacher" (the header + or the one in the list) for 2 seconds and the
       admin's registration form opens (the same form as a teacher's). A short tap still adds a teacher.
       Using an existing person from that form asks first, because it cannot be undone.
   ---- v1 ----
   Loaded after phase2.v1.js (and standalone.v1.js, whose History and Changes it takes over).
   · HISTORY (F1): ☰ → Settings → Changes, now "History": everything that happened — added, inactive / active
     again, paused (with the reason), teacher changes (with the note), time and day changes, covers (with the note),
     holidays, teachers' leave (reason and note), calendars, chat on/off, parents' requests — by day, with who did it.
     A date range (today, 7 days, 30 days, this month, last month, or any two days), kinds, and a search.
   · A PERSON'S HISTORY (F2, F3): a student's in parts — Teachers (each class, every teacher with the days from–to
     and the note), Schedule, Status, Covers, Calendars, Requests; the same family (same WhatsApp or parent).
     A teacher's — Students (each one with this teacher's own days from–to), Covers (taken and given), Leave,
     Status, Batches.
   · REPORT (F4): any of these, for the chosen days, as a clean page to print or save as PDF.
   · CHECK LIST (G): a button by the chats with a dot — yesterday's classes and batches with no mark, covers whose
     day went by with no mark, fees due on class sheets, parents' requests, leave waiting. Each goes to its place.
   · TEACHERS LIST (E3): each person is a Teacher or an Admin. An admin has the same ID series, profile, free time
     and covers as a teacher; the list says "Admin" and never "0 students".
   · OFFICE WHATSAPP (E1): a person's own office number (Access tab) — else the one in Settings.
   · PARENTS' REQUESTS (C6): the requests from the class sheets — Done / Close, with the office's own note.
   · A teacher change can carry a note (the Change teacher window) — it shows in the history.
   PUBLISHED FILES ARE IMMUTABLE — create phase3.v3.js to change this. */
(function(){
"use strict";
if(String(window.MQ_SUPABASE_PREFIX || "").trim() !== "clsdemo_") return;
const A = window.TA_API; if(!A) return;
const TA = A.TA;
const $ = id => document.getElementById(id);
const esc = s => escapeHtml(s == null ? "" : String(s));
const MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const DOW = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const todayIST = () => (typeof istTodayISO === "function" ? istTodayISO() : new Date(Date.now() + 330 * 6e4).toISOString().slice(0, 10));
const isD = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || "").slice(0, 10));
const fmt = (ds, y) => { if(!isD(ds)) return ds || ""; ds = String(ds).slice(0, 10); const d = new Date(ds + "T00:00:00Z");
  return d.getUTCDate() + " " + MON[d.getUTCMonth()] + (y || d.getUTCFullYear() !== +todayIST().slice(0, 4) ? " " + d.getUTCFullYear() : ""); };
const fmtW = ds => { if(!isD(ds)) return ds || ""; const d = new Date(String(ds).slice(0, 10) + "T00:00:00Z"); return DOW[d.getUTCDay()] + ", " + fmt(ds); };
const addD = (ds, n) => { const d = new Date(ds + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const initials = n => String(n || "?").split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join("").toUpperCase();
const tm = t => (t && /^\d{1,2}:\d{2}/.test(t) && typeof formatTime === "function") ? formatTime(t) : (t || "");
const rpc = (fn, body) => mqAdminFn(fn, body || {}).catch(err => ({ result: "error", error: String(err && err.message || err) }));
const who = b => String(b || "").replace(/@.*/, "");
function tOf(id){ return (TA.teachers || []).find(t => t.id === id) || null; }
function tN(id){ const t = tOf(id); return t ? t.name : (id || "—"); }
function sOf(id){ return (TA.students || {})[String(id || "").toUpperCase()] || null; }
function sN(id){ const s = sOf(id); return s ? s.name : (id || ""); }
const isAdm = t => !!t && String(t.kind || "") === "admin";
const STY = (id, css) => { if($(id)) return; const s = document.createElement("style"); s.id = id; s.textContent = css; document.head.appendChild(s); };

/* =================================================================
   1 · WHAT A HISTORY LINE SAYS
   ================================================================= */
const CATS = [["", "All"], ["teacher", "Teachers"], ["schedule", "Time & days"], ["status", "Status & pauses"], ["cover", "Covers"],
  ["leave", "Leave"], ["calendar", "Calendars"], ["holiday", "Holidays"], ["request", "Parents' requests"], ["chat", "Chat"], ["batch", "Batches"], ["other", "Other"]];
function catOf(x){
  const w = x.what || "";
  if(x.kind === "batch") return /^cover/.test(w) ? "cover" : "batch";
  if(x.kind === "holiday") return "holiday";
  if(/^cover/.test(w)) return "cover";
  if(/^leave/.test(w)) return "leave";
  if(w === "calendar added") return "calendar";
  if(w === "parent request" || /^request /.test(w)) return "request";
  if(/^teacher (added|changed)$/.test(w) || w === "sector changed") return "teacher";
  if(w === "schedule changed") return "schedule";
  if(/^Chat /.test(w)) return "chat";
  if(["inactive", "active again", "paused", "pause changed", "pause removed", "added", "removed"].indexOf(w) >= 0) return "status";
  return "other";
}
const rng = (a, b) => isD(a) ? (fmt(a) + (b && b !== a ? " → " + fmt(b) : b === "" || b == null ? "" : "")) : "";
const plus = arr => arr.filter(Boolean).join(" · ");
function chTxt(ch){
  if(!ch || typeof ch !== "object") return "";
  const L = { time: "Time", days: "Days", duration: "Minutes", course: "Course", language: "Language" };
  return Object.keys(ch).map(k => { const v = ch[k] || {}; const f = Array.isArray(v.from) ? v.from.join(" ") : v.from, t = Array.isArray(v.to) ? v.to.join(" ") : v.to;
    return (L[k] || k) + " " + (k === "time" ? tm(f) + " → " + tm(t) : (f || "—") + " → " + (t || "—")); }).join(" · ");
}
/* { t: the line, n: its note, ic } */
function line(x){
  const w = x.what || "", N = x.note || x.reason || "";
  switch(w){
    case "teacher changed": return { t: (x.kind === "batch" ? "Batch teacher: " : "Teacher: ") + tN(x.from) + " → " + tN(x.to) + (isD(x.on) ? " · from " + fmt(x.on) : ""), n: x.note, ic: "t" };
    case "teacher added": return { t: "Teacher: " + tN(x.teacherId) + (isD(x.on) ? " · from " + fmt(x.on) : ""), n: x.note, ic: "t" };
    case "sector changed": return { t: "Sector: " + (x.now === "admin" ? "Admin" : "Teacher") + " (was " + (x.was === "admin" ? "Admin" : "Teacher") + ")", ic: "t" };
    case "office WhatsApp set": return { t: x.number ? "Own office WhatsApp: +" + x.number : "Office WhatsApp: the Settings number", ic: "add" };
    case "schedule changed": return { t: chTxt(x.changes) || "Time or days changed", ic: "t" };
    case "inactive": return { t: "Inactive" + (isD(x.on) ? " from " + fmt(x.on) : ""), n: x.reason, ic: "off" };
    case "active again": return { t: "Active again" + (isD(x.on) ? " from " + fmt(x.on) : ""), ic: "ok" };
    case "paused": return { t: "Paused " + (isD(x.start) ? fmt(x.start) + " → " + (isD(x.end) ? fmt(x.end) : "until restarted") : ""), n: x.reason, ic: "off" };
    case "pause changed": return { t: "Pause now " + (isD(x.end) ? "till " + fmt(x.end) : "until restarted") + (isD(x.was) ? " (was " + fmt(x.was) + ")" : ""), n: x.reason, ic: "off" };
    case "pause removed": return { t: "Pause removed" + (isD(x.start) ? " (" + fmt(x.start) + (isD(x.end) ? " → " + fmt(x.end) : "") + ")" : ""), n: x.reason, ic: "ok" };
    case "cover planned": return { t: "Cover " + fmtW(x.date) + ": " + tN(x.subId) + (x.teacherId ? " for " + tN(x.teacherId) : ""), n: plus([x.note, x.extraLink ? "own Meet link" : "", x.ownJoinClosed && x.kind === "class" ? "own teacher's Join closed" : ""]), ic: "t" };
    case "cover changed": return { t: "Cover " + fmtW(x.date) + " now " + tN(x.subId) + (x.was ? " (was " + tN(x.was) + ")" : ""), n: plus([x.note, x.extraLink ? "own Meet link" : ""]), ic: "t" };
    case "cover cancelled": return { t: "Cover " + fmtW(x.date) + " cancelled (" + tN(x.subId) + ")", n: x.note, ic: "off" };
    case "holiday added": case "holiday changed": case "holiday removed":
      return { t: (w === "holiday removed" ? "Holiday removed: " : w === "holiday changed" ? "Holiday changed: " : "Holiday: ") + (x.name || "") + " · " + rng(x.start, x.end), n: x.keep ? x.keep + " class" + (x.keep > 1 ? "es" : "") + " still have class" : "", ic: w === "holiday removed" ? "off" : "add" };
    case "leave asked": case "leave approved": case "leave declined": case "leave cancelled":
      return { t: "Leave " + w.slice(6) + " · " + rng(x.start, x.end), n: plus([x.reason, x.note]), ic: w === "leave approved" ? "ok" : w === "leave asked" ? "t" : "off" };
    case "calendar added": return { t: "Calendar" + (x.name ? " " + x.name : "") + (isD(x.start) ? " from " + fmt(x.start) : "") + (x.days ? " · " + x.days + " days" : ""), ic: "add" };
    case "parent request": return { t: "Parent asked for another teacher" + (x.teacherId ? " (now " + tN(x.teacherId) + ")" : ""), n: plus([x.reason, x.gender ? x.gender + " teacher" : "", x.times ? "Times: " + x.times : "", x.note]), ic: "t" };
    case "request done": case "request closed": case "request opened again": return { t: "Parents' request " + w.slice(8), n: x.note, ic: w === "request done" ? "ok" : "off" };
    case "added": return { t: x.kind === "class" ? "Class added" + (x.teacherId ? " · " + tN(x.teacherId) : " · no teacher") : x.kind === "student" ? "Student added" : x.kind === "teacher" ? "Added to the teachers" : "Added", ic: "add" };
    case "removed": return { t: "Removed", ic: "off" };
    case "renewed": case "access given": case "access date set": return { t: w.charAt(0).toUpperCase() + w.slice(1) + (x.name ? " · " + x.name : "") + (isD(x.from) || isD(x.till) ? " · " + rng(x.from || x.till, x.till) : ""), ic: "add" };
    case "joined": case "left": case "renewal undone": return { t: w.charAt(0).toUpperCase() + w.slice(1) + (x.name ? " · " + x.name : ""), ic: w === "joined" ? "add" : "off" };
    case "changed": return { t: "Changed" + (x.changes ? " · " + Object.keys(x.changes).join(", ") : ""), ic: "t" };
  }
  return { t: w.charAt(0).toUpperCase() + w.slice(1) + (x.kind === "batch" && x.name ? " · " + x.name : ""), n: N, ic: "add" };
}
function refOf(x){
  if(x.kind === "student") return [sN(x.ref) || x.ref, x.ref, "student", x.ref];
  if(x.kind === "teacher") return [tN(x.ref) || x.name || x.ref, x.ref, "teacher", x.ref];
  if(x.kind === "holiday") return [x.name || "Holiday", x.ref, "", ""];
  if(x.kind === "batch") return [x.name || x.ref, x.ref, "", ""];
  if(x.kind === "settings") return ["Settings", "", "", ""];
  return [(sN(x.studentId) || x.studentId || x.ref) + (x.course ? " · " + x.course : ""), x.ref, x.studentId ? "student" : "", x.studentId || ""];
}
function rowHtml(x, i, opt){
  const L = line(x), R = refOf(x), day = opt && opt.byOn ? (x.on || x.day) : x.day;
  const tag = R[2] ? `button type="button" data-p3="person" data-k="${R[2]}" data-v="${esc(R[3])}"` : "div";
  return `<${tag} class="sa-lr p3-lr"${i < 18 ? ` style="--i:${i}"` : ""}>
    <i class="sa-ic ${L.ic}" aria-hidden="true"></i><span class="sa-mid">${opt && opt.noRef ? "" : `<b>${esc(R[0])} <small>${esc(R[1])}</small></b>`}<span class="p3-t">${esc(L.t)}</span>${L.n ? `<span class="p3-n">${esc(L.n)}</span>` : ""}
    ${opt && opt.dayIn ? `<small class="p3-d">${esc(fmt(day, true))}</small>` : ""}</span>
    <span class="sa-by">${esc(who(x.by))}${x.at ? `<small>${esc(String(new Date(x.at).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })))}</small>` : ""}</span></${tag.split(" ")[0]}>`;
}
function rowsByDay(rows, opt){
  let last = "", h = "";
  rows.forEach((x, i) => { const day = opt && opt.byOn ? (x.on || x.day) : x.day;
    if(day !== last){ h += `<div class="sa-day">${esc(fmtW(day))}${day === todayIST() ? " · today" : ""}</div>`; last = day; }
    h += rowHtml(x, i, opt); });
  return h;
}

/* =================================================================
   2 · THE DAYS: presets + any two days
   ================================================================= */
function presets(){
  const t = todayIST(), m0 = t.slice(0, 8) + "01";
  const pm = new Date(m0 + "T00:00:00Z"); pm.setUTCMonth(pm.getUTCMonth() - 1);
  const pm0 = pm.toISOString().slice(0, 10), pmE = addD(m0, -1);
  return { today: [t, t, "Today"], d7: [addD(t, -6), t, "7 days"], d30: [addD(t, -29), t, "30 days"], month: [m0, t, "This month"], last: [pm0, pmE, "Last month"], all: ["", "", "All time"] };
}
function rangeBar(S, key){
  const P = presets();
  return `<div class="sa-show p3-pre">${Object.keys(P).map(k => `<button type="button" class="${S.preset === k ? "on" : ""}" data-p3="pre" data-w="${key}" data-v="${k}">${P[k][2]}</button>`).join("")}</div>
    <div class="p3-range"><label>From<input type="date" data-p3r="${key}" data-e="from" value="${esc(S.from)}" max="${todayIST()}" /></label>
      <label>To<input type="date" data-p3r="${key}" data-e="to" value="${esc(S.to)}" /></label></div>`;
}
const inRange = (x, S) => { if(!S.from && !S.to) return true; const d = x.day || "", o = x.on || "";
  const ok = v => isD(v) && (!S.from || v >= S.from) && (!S.to || v <= S.to); return ok(d) || ok(o); };

/* =================================================================
   3 · HISTORY (Settings → History)
   ================================================================= */
const H = { preset: "d30", from: "", to: "", cat: "", q: "", rows: null, key: "" };
function ensureH(){
  if($("p3H")) return;
  const d = document.createElement("div"); d.className = "modal-backdrop sa-back"; d.id = "p3H";
  d.innerHTML = `<div class="modal sa-m sa-wide p3-m" role="dialog" aria-modal="true" aria-labelledby="p3HT"><span class="nc-grab" aria-hidden="true"></span>
    <div class="modal-head"><h3 id="p3HT"><span class="accent">History</span></h3><p>Everything that happened — with the notes, the day it counts from, and who did it.</p>
      <div id="p3HR"></div><div class="sa-show sm p3-cats" id="p3HC"></div>
      <label class="list-search p3-q"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input type="search" id="p3HQ" placeholder="Name, ID or a word in the note" autocomplete="off" aria-label="Search the history" /></label></div>
    <div class="modal-body" id="p3HB"></div>
    <div class="modal-foot"><button class="btn-ghost" data-p3="x" data-v="p3H">Close</button><button class="btn-solid" data-p3="hprint">Print / PDF</button></div></div>`;
  document.body.appendChild(d);
  d.addEventListener("click", ev => { if(ev.target === d) closeModal("p3H"); });
}
async function openH(){
  if(!TA.loaded) await A.taLoad();
  ensureH();
  if(!H.from && H.preset !== "all"){ const P = presets()[H.preset]; H.from = P[0]; H.to = P[1]; }
  paintHHead(); $("p3HB").innerHTML = '<div class="loading"><div class="loading-spin"></div></div>';
  openModal("p3H");
  await loadH();
}
async function loadH(){
  const key = H.from + "|" + H.to; H.key = key;
  const r = await rpc("log_list", Object.assign({ limit: 2000 }, H.from ? { from: H.from } : {}, H.to ? { to: H.to } : {}));
  if(H.key !== key) return;
  H.rows = r && r.result === "success" ? (r.rows || []) : null;
  if(!H.rows){ $("p3HB").innerHTML = `<div class="empty-state">${esc((r && r.error) || "Could not read the history")}</div>`; return; }
  paintHHead(); paintH();
}
function hPick(){
  const q = H.q.trim().toLowerCase();
  return (H.rows || []).filter(x => inRange(x, H) && (!H.cat || catOf(x) === H.cat) && (!q || (() => {
    const L = line(x), R = refOf(x); return [L.t, L.n, R[0], R[1], x.by, x.studentId, x.teacherId].join(" ").toLowerCase().indexOf(q) >= 0; })()));
}
function paintHHead(){
  $("p3HR").innerHTML = rangeBar(H, "h");
  const all = (H.rows || []).filter(x => inRange(x, H)), n = {};
  all.forEach(x => { const c = catOf(x); n[c] = (n[c] || 0) + 1; });
  $("p3HC").innerHTML = CATS.filter(([k]) => !k || n[k] || H.cat === k).map(([k, l]) => `<button type="button" class="${H.cat === k ? "on" : ""}" data-p3="hcat" data-v="${k}">${l}<i>${k ? n[k] || 0 : all.length}</i></button>`).join("");
}
function paintH(){
  const rows = hPick();
  $("p3HB").innerHTML = rows.length ? rowsByDay(rows) + (H.rows.length >= 2000 ? '<p class="ta-p">Showing the latest 2000 — choose fewer days for the rest.</p>' : "")
    : '<div class="empty-state">Nothing in these days' + (H.cat || H.q ? " for this filter" : "") + '.</div>';
}

/* =================================================================
   4 · A PERSON'S HISTORY (student / teacher)
   ================================================================= */
const PH = { kind: "", id: "", tab: "", preset: "all", from: "", to: "", rows: null };
function ensurePH(){
  if($("p3P")) return;
  const d = document.createElement("div"); d.className = "modal-backdrop sa-back"; d.id = "p3P";
  d.innerHTML = `<div class="modal sa-m sa-wide p3-m" role="dialog" aria-modal="true" aria-labelledby="p3PT"><span class="nc-grab" aria-hidden="true"></span>
    <div class="modal-head"><h3 id="p3PT"></h3><p id="p3PS"></p><div id="p3PR"></div><div class="sa-show sm p3-cats" id="p3PC"></div></div>
    <div class="modal-body" id="p3PB"></div>
    <div class="modal-foot"><button class="btn-ghost" data-p3="x" data-v="p3P">Close</button><button class="btn-solid" data-p3="pprint">Print / PDF</button></div></div>`;
  document.body.appendChild(d);
  d.addEventListener("click", ev => { if(ev.target === d) closeModal("p3P"); });
}
function plansOfStudent(sid){ sid = String(sid || "").toUpperCase(); return (TA.plans || []).filter(p => String(p.studentId || "").toUpperCase() === sid); }
function plansOfTeacher(tid){ return (TA.plans || []).filter(p => p.teacherId === tid || (Array.isArray(p.teacherLog) && p.teacherLog.some(x => x.teacherId === tid))); }
const tl = p => (window.SA && SA.timeline) ? SA.timeline(p) : [];
function family(sid){
  const s = sOf(sid); if(!s) return [];
  const w = String(s.whatsapp || s.phone || "").replace(/\D/g, "").slice(-9), g = String(s.guardian || "").trim().toLowerCase();
  return Object.values(TA.students || {}).filter(o => o.id !== s.id && ((w.length === 9 && String(o.whatsapp || o.phone || "").replace(/\D/g, "").slice(-9) === w) || (g && String(o.guardian || "").trim().toLowerCase() === g)));
}
function tabsFor(kind){
  return kind === "teacher"
    ? [["", "All"], ["students", "Students"], ["cover", "Covers"], ["leave", "Leave"], ["status", "Status"], ["batch", "Batches"]]
    : [["", "All"], ["teacher", "Teachers"], ["schedule", "Time & days"], ["status", "Status & pauses"], ["cover", "Covers"], ["calendar", "Calendars"], ["request", "Requests"]];
}
async function openPH(kind, id){
  if(!TA.loaded) await A.taLoad();
  const r = kind === "teacher" ? tOf(id) : sOf(id);
  if(!r){ toast("Not found", true); return; }
  ensurePH(); Object.assign(PH, { kind: kind, id: id, tab: "", rows: null });
  if(PH.preset !== "all" && !PH.from){ const P = presets()[PH.preset]; PH.from = P[0]; PH.to = P[1]; }
  $("p3PT").innerHTML = esc(r.name) + ' <span class="accent">history</span>';
  const off = (r.status || "Active") !== "Active";
  $("p3PS").innerHTML = esc(r.id) + (kind === "teacher" ? " · " + (isAdm(r) ? "Admin" : "Teacher") : "") + (off ? " · inactive since " + esc(fmt(r.inactiveAt, true)) : " · active") +
    (r.addedAt ? " · added " + esc(fmt(String(r.addedAt).slice(0, 10), true)) : "") +
    ` <button type="button" class="p3-chip" data-sastatus="${kind}" data-id="${esc(r.id)}">${off ? "Make active" : "Make inactive"}</button>`;
  paintPHHead(); $("p3PB").innerHTML = '<div class="loading"><div class="loading-spin"></div></div>';
  if($("saHi") && $("saHi").classList.contains("show")) closeModal("saHi");
  openModal("p3P");
  const lg = await rpc("log_list", { ref: id, limit: 2000 });
  if(PH.id !== id) return;
  PH.rows = lg && lg.result === "success" ? (lg.rows || []) : [];
  if(!(lg && lg.result === "success")) toast((lg && lg.error) || "Could not read the history", true);
  paintPHHead(); paintPH();
}
function phPick(){
  const k = PH.kind, id = PH.id;
  return (PH.rows || []).filter(x => inRange(x, PH)).filter(x => {
    if(!PH.tab) return true;
    const c = catOf(x);
    if(k === "teacher"){
      if(PH.tab === "students") return c === "teacher" || c === "schedule";
      if(PH.tab === "batch") return x.kind === "batch" && !/^cover/.test(x.what);
      return c === PH.tab;
    }
    return c === PH.tab;
  });
}
function paintPHHead(){
  $("p3PR").innerHTML = rangeBar(PH, "p");
  $("p3PC").innerHTML = tabsFor(PH.kind).map(([k, l]) => `<button type="button" class="${PH.tab === k ? "on" : ""}" data-p3="ptab" data-v="${k}">${l}</button>`).join("");
}
/* a student's classes: each teacher with their days, the note of the change */
function teachersBlock(ps, rows){
  if(!ps.length) return '<p class="ta-p">No classes.</p>';
  return ps.map(p => { const T = tl(p), run = A.planRunning(p, todayIST());
    const notes = rows.filter(x => x.ref === p.id && x.what === "teacher changed" && x.note);
    return `<div class="sa-cls${run ? "" : " off"}"><div class="sa-ch"><b>${esc(p.course || "Class")}</b><small>${esc(p.id)} · from ${esc(fmt(p.startDate, true))}${p.inactiveAt && !run ? " · off since " + esc(fmt(p.inactiveAt, true)) : ""}${p.stopReason ? " · " + esc(p.stopReason) : ""}</small></div>
      <ol class="sa-tl2">${T.length ? T.map((x, i) => { const nt = notes.find(r => r.to === x.id);
        return `<li class="sa-tli${x.now && i === T.length - 1 ? " now" : ""}"><b>${esc(tN(x.id))}</b><small>${x.from ? esc(fmt(x.from, true)) : "—"} → ${x.to ? esc(fmt(x.to, true)) : (x.now ? "now" : "—")}${x.from && (x.to || x.now) ? " · " + daysTxt(x.from, x.to || todayIST()) : ""}</small>${nt ? `<span class="p3-n">${esc(nt.note)}</span>` : ""}</li>`; }).join("")
        : '<li class="sa-tli warn"><b>No teacher yet</b></li>'}</ol></div>`; }).join("");
}
function daysTxt(a, b){ const n = Math.round((new Date(b + "T00:00:00Z") - new Date(a + "T00:00:00Z")) / 864e5) + 1; return n > 0 ? n + " day" + (n === 1 ? "" : "s") : ""; }
/* a teacher's students: this teacher's own days on each */
function studentsBlock(tid){
  const items = [];
  plansOfTeacher(tid).forEach(p => tl(p).forEach(x => { if(x.id === tid) items.push({ p: p, from: x.from, to: x.to, now: x.now }); }));
  items.sort((a, b) => (b.now - a.now) || String(b.from).localeCompare(String(a.from)));
  if(!items.length) return '<p class="ta-p">' + (isAdm(tOf(tid)) ? "No students with this admin." : "No students yet.") + '</p>';
  return `<div class="p3-st">${items.map(x => `<button type="button" class="p3-sr${x.now ? " now" : ""}" data-p3="person" data-k="student" data-v="${esc(x.p.studentId)}">
    <span class="nc-av sm">${esc(initials(sN(x.p.studentId)))}</span><span class="p3-sm"><b>${esc(sN(x.p.studentId) || x.p.studentId)}</b><small>${esc(x.p.course || "")} · ${esc(x.p.studentId)}</small></span>
    <span class="p3-ft">${x.from ? esc(fmt(x.from, true)) : "—"} → ${x.to ? esc(fmt(x.to, true)) : x.now ? "<b>now</b>" : "—"}<small>${x.from ? daysTxt(x.from, x.to || todayIST()) : ""}</small></span></button>`).join("")}</div>`;
}
function paintPH(){
  const rows = phPick(), k = PH.kind, id = PH.id;
  let top = "";
  if(k === "student"){
    const ps = plansOfStudent(id), fam = family(id);
    const tset = new Set(); ps.forEach(p => tl(p).forEach(x => tset.add(x.id)));
    top = `<div class="sa-nums"><span><b>${ps.length}</b>class${ps.length === 1 ? "" : "es"}</span><span><b>${tset.size}</b>teacher${tset.size === 1 ? "" : "s"}</span>
      <span><b>${(PH.rows || []).filter(x => /^cover (planned)$/.test(x.what)).length}</b>covers</span><span><b>${(PH.rows || []).filter(x => x.what === "paused").length}</b>pauses</span></div>
      ${fam.length ? `<div class="p3-fam"><b>Same family</b>${fam.map(o => `<button type="button" class="p3-chip" data-p3="person" data-k="student" data-v="${esc(o.id)}">${esc(o.name)} · ${esc(o.id)}</button>`).join("")}</div>` : ""}`;
    if(!PH.tab || PH.tab === "teacher") top += `<h4 class="sa-h">Classes and their teachers</h4>${teachersBlock(ps, PH.rows || [])}`;
  } else {
    const now = plansOfTeacher(id).filter(p => p.teacherId === id && A.planRunning(p, todayIST())).length;
    const cv = (PH.rows || []).filter(x => x.what === "cover planned");
    top = `<div class="sa-nums"><span><b>${now}</b>teaching now</span><span><b>${cv.filter(x => x.subId === id).length}</b>covers taken</span><span><b>${cv.filter(x => x.teacherId === id && x.subId !== id).length}</b>covered by others</span><span><b>${(PH.rows || []).filter(x => x.what === "leave approved").length}</b>leave</span></div>`;
    if(!PH.tab || PH.tab === "students") top += `<h4 class="sa-h">Students — with ${esc(tN(id).split(" ")[0])}'s own days</h4>${studentsBlock(id)}`;
  }
  const opt = { dayIn: false, noRef: false };
  $("p3PB").innerHTML = top + `<h4 class="sa-h">${PH.tab ? esc((tabsFor(k).find(t => t[0] === PH.tab) || [0, ""])[1]) : "Every change"}${PH.from || PH.to ? " · " + esc(rng(PH.from || PH.to, PH.to)) : ""}</h4>` +
    (rows.length ? rowsByDay(rows, opt) : '<p class="ta-p">Nothing here' + (PH.from || PH.to ? " in these days" : "") + '.</p>');
}

/* =================================================================
   5 · REPORT (print / save as PDF)
   ================================================================= */
function report(title, sub, sections){
  const css = `*{box-sizing:border-box}body{font:12px/1.45 -apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#1c1c1c;margin:28px}
    header{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #0d3b2e;padding-bottom:10px;margin-bottom:16px}
    header b{font-size:17px;color:#0d3b2e}header small{display:block;color:#666;font-size:11px}h1{font-size:20px;margin:0 0 2px}h2{font-size:13px;margin:18px 0 6px;color:#0d3b2e;text-transform:uppercase;letter-spacing:.06em}
    table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #e4e0d6;vertical-align:top}th{font-size:10.5px;text-transform:uppercase;letter-spacing:.05em;color:#666;background:#f6f3ec}
    td.d{white-space:nowrap;width:92px}td.b{color:#666;width:90px}td small{display:block;color:#7a6a3a}.k{color:#555}footer{margin-top:22px;color:#888;font-size:10.5px;text-align:center}
    @page{margin:14mm}@media print{body{margin:0}}`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>${css}</style></head><body>
    <header><div><b>ManzilulQuran E-learning Academy</b><small>Class sheet report</small></div><div style="text-align:right"><small>Made ${esc(fmt(todayIST(), true))}</small></div></header>
    <h1>${esc(title)}</h1><div class="k">${esc(sub)}</div>
    ${sections.map(s => `<h2>${esc(s.h)}</h2>${s.html || (s.rows.length ? `<table><thead><tr><th>Date</th><th>About</th><th>What</th><th>By</th></tr></thead><tbody>${s.rows.map(x => { const L = line(x), R = refOf(x);
      return `<tr><td class="d">${esc(fmt(x.day, true))}</td><td>${esc(R[0])}</td><td>${esc(L.t)}${L.n ? `<small>${esc(L.n)}</small>` : ""}</td><td class="b">${esc(who(x.by))}</td></tr>`; }).join("")}</tbody></table>` : "<p>Nothing in these days.</p>")}`).join("")}
    <footer>manzilulquran.in</footer></body></html>`;
  let f = $("p3Print"); if(f) f.remove();
  f = document.createElement("iframe"); f.id = "p3Print"; f.setAttribute("aria-hidden", "true");
  f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
  document.body.appendChild(f);
  const w = f.contentWindow; w.document.open(); w.document.write(html); w.document.close();
  setTimeout(() => { try{ w.focus(); w.print(); }catch(x){ toast("Could not open printing", true); } }, 350);
}
const rangeTxt = S => S.from || S.to ? (fmt(S.from || "", true) || "the start") + " → " + (fmt(S.to || "", true) || "today") : "All time";
function printH(){
  const rows = hPick(); if(!rows.length){ toast("Nothing to print in these days", true); return; }
  const cat = (CATS.find(c => c[0] === H.cat) || ["", "All"])[1];
  report("History", rangeTxt(H) + (H.cat ? " · " + cat : "") + (H.q ? " · “" + H.q.trim() + "”" : "") + " · " + rows.length + " line" + (rows.length === 1 ? "" : "s"), [{ h: "What happened", rows: rows }]);
}
function printPH(){
  const r = PH.kind === "teacher" ? tOf(PH.id) : sOf(PH.id); if(!r) return;
  const rows = phPick(), S = [];
  if(PH.kind === "student" && (!PH.tab || PH.tab === "teacher")){
    const ps = plansOfStudent(PH.id);
    S.push({ h: "Classes and their teachers", html: `<table><thead><tr><th>Class</th><th>Teacher</th><th>From</th><th>To</th></tr></thead><tbody>${ps.map(p => tl(p).map(x =>
      `<tr><td>${esc(p.course || "")} <small>${esc(p.id)}</small></td><td>${esc(tN(x.id))}</td><td class="d">${esc(fmt(x.from, true))}</td><td class="d">${x.to ? esc(fmt(x.to, true)) : x.now ? "now" : "—"}</td></tr>`).join("")).join("")}</tbody></table>` });
  }
  if(PH.kind === "teacher" && (!PH.tab || PH.tab === "students")){
    const items = []; plansOfTeacher(PH.id).forEach(p => tl(p).forEach(x => { if(x.id === PH.id) items.push([p, x]); }));
    S.push({ h: "Students", html: `<table><thead><tr><th>Student</th><th>Class</th><th>From</th><th>To</th></tr></thead><tbody>${items.map(([p, x]) =>
      `<tr><td>${esc(sN(p.studentId))} <small>${esc(p.studentId)}</small></td><td>${esc(p.course || "")}</td><td class="d">${esc(fmt(x.from, true))}</td><td class="d">${x.to ? esc(fmt(x.to, true)) : x.now ? "now" : "—"}</td></tr>`).join("") || '<tr><td colspan="4">No students.</td></tr>'}</tbody></table>` });
  }
  S.push({ h: PH.tab ? (tabsFor(PH.kind).find(t => t[0] === PH.tab) || [0, "Changes"])[1] : "Every change", rows: rows });
  report(r.name + " · " + r.id, (PH.kind === "teacher" ? (isAdm(r) ? "Admin" : "Teacher") : "Student") + " · " + rangeTxt(PH), S);
}

/* =================================================================
   6 · CHECK LIST (the button by the chats)
   ================================================================= */
const CK = { data: null, at: 0, busy: false, open: false };
function ensureCkBtn(){
  if($("p3CkBtn")) return;
  const ref = $("chatBtn") || $("liveBtn"); if(!ref) return;
  const b = document.createElement("button"); b.className = "mq3-hbtn p3-ckb"; b.id = "p3CkBtn"; b.type = "button"; b.setAttribute("aria-label", "Check list");
  b.innerHTML = '<svg class="mq3-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4h6v3H9z"/><path d="M8 5.5H6.5A1.5 1.5 0 005 7v12.5A1.5 1.5 0 006.5 21h11a1.5 1.5 0 001.5-1.5V7a1.5 1.5 0 00-1.5-1.5H16"/><path d="M8.5 13.5l2.2 2.2 4.8-4.8"/></svg><span class="p3-dot" id="p3CkN" hidden>0</span>';
  ref.parentNode.insertBefore(b, ref);
  b.addEventListener("click", openCk);
}
function dues(){
  const out = [];
  if(typeof classes === "undefined" || !window.FOCUS || !FOCUS.info) return out;
  classes.forEach(c => { let I = null; try{ I = FOCUS.info(c["Class ID"]); }catch(x){ I = null; }
    if(!I || !I.on || I.paused) return;
    if(I.state === "due" || I.state === "ended" || I.state === "none") out.push({ id: c["Class ID"], name: (I.st && I.st.name) || c["Student Name"] || c["Class ID"], sid: c["mqId"] || c["Student ID"] || "", label: I.label, tone: I.state }); });
  const w = x => x.tone === "due" ? 1 : 0;
  return out.sort((a, b) => w(a) - w(b) || String(a.name).localeCompare(String(b.name)));
}
function ckCount(d){
  if(!d) return 0;
  return (d.unmarked || []).length + (d.bunmarked || []).length + (d.covers || []).length + (d.bcovers || []).length + (d.requests || []).length + (d.leaves || []).length + (d.dues || []).length;
}
async function loadCk(force){
  if(CK.busy || (!force && CK.data && Date.now() - CK.at < 120000)) return CK.data;
  CK.busy = true;
  try{
    const r = await rpc("check_a", {});
    if(r && r.result === "success"){ CK.data = r; CK.data.dues = dues(); CK.at = Date.now(); }
  }finally{ CK.busy = false; }
  paintCkDot();
  return CK.data;
}
function paintCkDot(){
  const n = ckCount(CK.data), el = $("p3CkN"); if(!el) return;
  el.hidden = !n; el.textContent = n > 99 ? "99+" : n;
  const b = $("p3CkBtn"); if(b) b.classList.toggle("has", !!n);
}
function ensureCk(){
  if($("p3Ck")) return;
  const d = document.createElement("div"); d.className = "modal-backdrop sa-back"; d.id = "p3Ck";
  d.innerHTML = `<div class="modal sa-m p3-m" role="dialog" aria-modal="true" aria-labelledby="p3CkT"><span class="nc-grab" aria-hidden="true"></span>
    <div class="modal-head"><h3 id="p3CkT">Check <span class="accent">list</span></h3><p id="p3CkS">What needs a hand today.</p></div>
    <div class="modal-body" id="p3CkB"></div>
    <div class="modal-foot"><button class="btn-ghost" data-p3="ckre">Refresh</button><button class="btn-solid" data-p3="x" data-v="p3Ck">Close</button></div></div>`;
  document.body.appendChild(d);
  d.addEventListener("click", ev => { if(ev.target === d) closeModal("p3Ck"); });
}
async function openCk(){
  if(!TA.loaded) await A.taLoad();
  ensureCk(); $("p3CkB").innerHTML = '<div class="loading"><div class="loading-spin"></div></div>'; openModal("p3Ck");
  await loadCk(true); paintCk();
}
function sec(title, n, body, tone){ return n ? `<section class="p3-sec ${tone || ""}"><h4><span>${title}</span><i>${n}</i></h4>${body}</section>` : ""; }
function paintCk(){
  const d = CK.data;
  if(!d){ $("p3CkB").innerHTML = '<div class="empty-state">Could not read the check list.</div>'; return; }
  const day = fmtW(d.day);
  const sheetOf = sid => ((A.sheetsOf && A.sheetsOf(String(sid || "").toUpperCase())) || [])[0];
  let h = "";
  h += sec("Not marked · " + esc(day), (d.unmarked || []).length + (d.bunmarked || []).length,
    (d.unmarked || []).map(x => { const c = sheetOf(x.studentId);
      return `<button type="button" class="p3-ci" ${c ? `data-p3="sheet" data-v="${esc(c["Class ID"])}"` : `data-p3="attopen"`}><b>${esc(x.student)}</b><small>${esc(plus([x.course, tm(x.time), x.teacher]))}</small><em>Mark</em></button>`; }).join("") +
    (d.bunmarked || []).map(x => `<button type="button" class="p3-ci" data-p3="attopen"><b>${esc(x.name)}</b><small>Batch · ${esc(x.teacher || x.batchId)}</small><em>Mark</em></button>`).join("") +
    `<button type="button" class="nc-link p3-att" data-p3="attopen">Open the attendance</button>`, "warn");
  h += sec("Covers with no mark", (d.covers || []).length + (d.bcovers || []).length,
    (d.covers || []).map(x => `<button type="button" class="p3-ci" data-p3="tcovers" data-v="${esc(x.subId)}"><b>${esc(x.student)}</b><small>${esc(plus([fmtW(x.date), x.course, "cover: " + x.sub]))}</small><em>Check</em></button>`).join("") +
    (d.bcovers || []).map(x => `<button type="button" class="p3-ci" data-p3="tcovers" data-v="${esc(x.subId)}"><b>${esc(x.batchId)}</b><small>${esc(plus([fmtW(x.date), "batch cover: " + x.sub]))}</small><em>Check</em></button>`).join(""), "warn");
  h += sec("Parents' requests", (d.requests || []).length, (d.requests || []).map(reqHtml).join(""), "gold");
  h += sec("Leave waiting", (d.leaves || []).length,
    (d.leaves || []).map(x => `<button type="button" class="p3-ci" data-p3="tnotices" data-v="${esc(x.teacherId)}"><b>${esc(x.teacher)}</b><small>${esc(plus([rng(x.from, x.to), x.reason]))}</small><em>Review</em></button>`).join(""), "gold");
  h += sec("Fees due on class sheets", (d.dues || []).length,
    (d.dues || []).map(x => `<button type="button" class="p3-ci" data-p3="sheet" data-v="${esc(x.id)}"><b>${esc(x.name)}</b><small>${esc(plus([x.sid, x.label]))}</small><em>${x.tone === "due" ? "Due" : "Renew"}</em></button>`).join("") +
    '<p class="ta-p">The fee is taken in Academic Service — this is the class sheets\' due day.</p>', "");
  $("p3CkS").textContent = ckCount(d) ? ckCount(d) + " thing" + (ckCount(d) === 1 ? "" : "s") + " need a hand." : "All clear.";
  $("p3CkB").innerHTML = h || '<div class="empty-state p3-clear"><b>All clear</b>Every class yesterday is marked, no cover is waiting and no request is open.</div>';
}
/* a parent's request: Done / Close with the office's own note */
function reqHtml(x){
  return `<div class="p3-rq" data-rq="${x.id}"><div class="p3-rqh"><b>${esc(x.student)}</b><small>${esc(plus([x.course, x.teacher ? "now " + x.teacher : "", fmt(String(x.at || "").slice(0, 10))]))}</small></div>
    <p class="p3-rqr">${esc(x.reason)}${x.gender ? " · " + esc(x.gender) + " teacher" : ""}${x.times ? " · times: " + esc(x.times) : ""}</p>${x.msg ? `<p class="p3-rqm">“${esc(x.msg)}”${x.by ? " — " + esc(x.by) : ""}</p>` : ""}
    <input class="p3-rqn" placeholder="Office note (only the office sees it)" maxlength="600" value="${esc(x.note || "")}" />
    <div class="p3-rqa"><button type="button" class="btn-outline sm" data-p3="rq" data-v="closed" data-id="${x.id}">Close</button>
      <button type="button" class="btn-outline sm" data-p3="person" data-k="student" data-v="${esc(x.studentId)}">History</button>
      ${x.planId ? `<button type="button" class="btn-outline sm" data-p3="tchange" data-v="${esc(x.planId)}">Change teacher</button>` : ""}
      <button type="button" class="btn-solid sm" data-p3="rq" data-v="done" data-id="${x.id}">Done</button></div></div>`;
}
async function setReq(id, st, el){
  const box = el.closest(".p3-rq"), note = box ? box.querySelector(".p3-rqn").value : "";
  el.disabled = true;
  const r = await rpc("preq_a", { action: "set", id: Number(id), status: st, note: note });
  el.disabled = false;
  if(!(r && r.result === "success")){ toast((r && r.error) || "Not saved", true); return; }
  toast(st === "done" ? "Marked done" : "Closed");
  await loadCk(true); if($("p3Ck") && $("p3Ck").classList.contains("show")) paintCk();
}

/* =================================================================
   7 · TEACHERS LIST: Teacher or Admin; the person's own office WhatsApp
   ================================================================= */
/* the list card: a small, plain card for an admin — the Admin mark and the ID */
new MutationObserver(() => decorateCards()).observe(document.body, { childList: true, subtree: true });
function decorateCards(){
  document.querySelectorAll(".ta-card[data-id]:not([data-p3d])").forEach(c => {
    c.dataset.p3d = "1";
    const t = tOf(c.dataset.id); if(!isAdm(t)) return;
    c.classList.add("p3-adm");
    const chips = c.querySelector(".ta-chips"); if(chips) chips.insertAdjacentHTML("afterbegin", '<span class="ta-chip adm">Admin</span>');
    const sm = c.querySelector(".ta-mid > small"); if(sm) sm.textContent = t.id;
    const nums = c.querySelector(".ta-nums"); const n = nums ? +((nums.querySelector("b") || {}).textContent || 0) : 0;
    if(nums){ if(n && sm) sm.textContent = t.id + " · " + n + " student" + (n > 1 ? "s" : ""); nums.remove(); }
    const ll = c.querySelector(".ta-lline"); if(ll) ll.remove();
  });
  const sheet = $("taSheetIn"); if(!sheet || !TA.open) return;
  const t = tOf(TA.open); if(!t) return;
  const sm = sheet.querySelector(".ta-hmid > small");
  if(sm && isAdm(t) && !sm.dataset.p3){ sm.dataset.p3 = "1"; sm.textContent = sm.textContent.replace(/· 0 students/, "· Admin").replace(/· (\d+) students/, "· Admin · $1 students"); }
  const emp = sheet.querySelector("#taBody .empty-state");
  if(emp && isAdm(t) && /No students yet/.test(emp.textContent)) emp.textContent = "No students with this admin. An admin can take classes and covers the same way as a teacher.";
  /* Access tab: this person's own office WhatsApp number */
  if(TA.tab === "access" && !TA.student && !sheet.querySelector(".p3-wa")){
    const body = $("taBody"); if(body){
      const own = t.officeWa || "", set = (window.MQ_CSET && MQ_CSET.v && MQ_CSET.v.officeWa) || "";
      body.insertAdjacentHTML("beforeend", `<div class="p3-wa"><b>Office WhatsApp for ${esc(t.name.split(" ")[0])}</b>
        <small>The teacher page's WhatsApp button and leave requests go here. Empty = the number in Settings${set ? " (+" + esc(set) + ")" : ""}.</small>
        <div class="p3-war"><input type="tel" inputmode="tel" id="p3Wa" value="${esc(own)}" placeholder="${esc(set || "917025070415")}" aria-label="Own office WhatsApp number" />
        <button type="button" class="btn-solid sm" data-p3="wa">Save</button></div></div>`);
    }
  }
}
async function setWa(el){
  const t = tOf(TA.open); if(!t) return;
  const v = ($("p3Wa") || {}).value || "";
  el.disabled = true;
  const r = await rpc("staff_a", { action: "wa", teacherId: t.id, officeWa: v });
  el.disabled = false;
  if(!(r && r.result === "success")){ toast((r && r.error) || "Not saved", true); return; }
  t.officeWa = (r.teacher && r.teacher.officeWa) || "";
  if($("p3Wa")) $("p3Wa").value = t.officeWa;
  toast(t.officeWa ? "Saved — " + t.name.split(" ")[0] + "'s office WhatsApp is +" + t.officeWa : "Saved — uses the number in Settings");
}
/* NEW ADMIN: hold "New teacher" (the header + or the list's button) for 2 seconds → the admin's registration form.
   A short tap is untouched (a teacher). The hold shows itself: the button fills, a label says what is coming,
   and at 2 seconds a small tick (and a buzz on phones) — then the form opens. */
const HOLD_MS = 2000;
const HOLD_SEL = '#newTeacherBtn, .ta-acts [data-ta="tnew"]';
const ADM_P = "Same ID series, profile, free time and covers as a teacher. An admin stays an admin.";
const H0 = { b: null, t0: 0, x: 0, y: 0, tm: 0, lab: 0, raf: 0, done: false, eat: null, eatT: 0, pid: null };
function holdLayer(){
  let L = $("p3Hold"); if(L) return L;
  L = document.createElement("div"); L.id = "p3Hold"; L.setAttribute("aria-hidden", "true");
  L.innerHTML = '<span class="p3h-fill"></span><span class="p3h-ring"></span><span class="p3h-tip"><b>New admin</b><small>keep holding</small><i class="p3h-bar"><i></i></i></span>';
  document.body.appendChild(L); return L;
}
function holdPlace(L, b){
  const r = b.getBoundingClientRect(), cs = getComputedStyle(b);
  Object.assign(L.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px", borderRadius: cs.borderRadius });
  const tip = L.querySelector(".p3h-tip"); const below = r.top < 90;
  tip.classList.toggle("below", below);
  const tw = 172, cx = Math.min(Math.max(r.left + r.width / 2, tw / 2 + 8), innerWidth - tw / 2 - 8);
  tip.style.left = (cx - r.left) + "px";
}
function holdStart(b, ev){
  holdStop(true);
  Object.assign(H0, { b: b, t0: performance.now(), x: ev.clientX, y: ev.clientY, done: false, pid: ev.pointerId });
  const L = holdLayer(); holdPlace(L, b);
  L.className = ""; void L.offsetWidth;
  /* nothing shows for a normal tap: the fill starts after a moment */
  H0.lab = setTimeout(() => { if(H0.b !== b) return; L.classList.add("on"); L.style.setProperty("--p3h", ((HOLD_MS - 260) / 1000) + "s"); }, 260);
  H0.tm = setTimeout(() => holdFire(b), HOLD_MS);
}
function holdStop(quiet){
  clearTimeout(H0.tm); clearTimeout(H0.lab);
  const L = $("p3Hold"); if(L && !H0.done){ if(quiet) L.className = ""; else { L.classList.remove("on"); L.classList.add("off"); setTimeout(() => { if(!H0.b) L.className = ""; }, 260); } }
  H0.b = null; H0.pid = null;
}
function holdFire(b){
  if(H0.b !== b) return;
  H0.done = true; H0.eat = b; H0.eatT = Date.now();
  const L = $("p3Hold"); if(L){ L.classList.add("done"); setTimeout(() => { L.className = ""; H0.done = false; }, 620); }
  try{ if(navigator.vibrate) navigator.vibrate([12, 40, 18]); }catch(x){}
  H0.b = null;
  setTimeout(newAdmin, 180);
}
document.addEventListener("pointerdown", ev => {
  if(ev.button && ev.button !== 0) return;
  const b = ev.target.closest && ev.target.closest(HOLD_SEL); if(!b || b.disabled) return;
  holdStart(b, ev);
}, true);
document.addEventListener("pointermove", ev => {
  if(!H0.b || (H0.pid != null && ev.pointerId !== H0.pid)) return;
  if(Math.abs(ev.clientX - H0.x) > 12 || Math.abs(ev.clientY - H0.y) > 12) holdStop(false);
}, true);
["pointerup", "pointercancel"].forEach(n => document.addEventListener(n, ev => { if(H0.b && (H0.pid == null || ev.pointerId === H0.pid)) holdStop(false); }, true));
window.addEventListener("scroll", () => { if(H0.b) holdStop(false); }, { passive: true, capture: true });
window.addEventListener("blur", () => { if(H0.b) holdStop(true); });
/* the long press must not open the phone's own menu */
document.addEventListener("contextmenu", ev => { if(ev.target.closest && ev.target.closest(HOLD_SEL)) ev.preventDefault(); }, true);
/* the click that follows a finished hold is not a "New teacher" tap */
window.addEventListener("click", ev => {
  if(!H0.eat) return;
  const b = ev.target.closest && ev.target.closest(HOLD_SEL);
  if(b && (b === H0.eat || Date.now() - H0.eatT < 1500)){ ev.preventDefault(); ev.stopImmediatePropagation(); }
  H0.eat = null;
}, true);
/* the buttons say what a hold does */
new MutationObserver(() => {
  document.querySelectorAll(HOLD_SEL).forEach(b => { if(b.dataset.p3h) return; b.dataset.p3h = "1"; b.title = "Tap: new teacher · Hold 2 seconds: new admin"; });
}).observe(document.body, { childList: true, subtree: true });
/* the admin's form: the teacher's form with its own title and line */
if(window.NT && NT.open && !NT.open._p3){
  const open0 = NT.open;
  NT.open = function(o){
    const r = open0.apply(this, arguments);
    const P = $("ntP"), M = $("ntModal"), adm = !!(o && o.p3admin);
    if(P){ if(P.dataset.p3t == null) P.dataset.p3t = P.innerHTML; P.innerHTML = adm ? esc(ADM_P) : P.dataset.p3t; }
    if(M) M.classList.toggle("p3-admform", adm);
    return r;
  };
  NT.open._p3 = true;
  /* the admin's form says "admin" on its buttons too (the form redraws them) */
  const fixBtn = () => {
    const M = $("ntModal"); if(!M || !M.classList.contains("p3-admform")) return;
    M.querySelectorAll('#ntF [data-nt="save"] span').forEach(sp => {
      const t = sp.textContent, n = t.replace(/^Add teacher$/, "Add admin").replace(/new teacher$/, "new admin");
      if(n !== t) sp.textContent = n;
    });
  };
  new MutationObserver(fixBtn).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["class"] });
}
function newAdmin(){
  if(!window.NT || !NT.open){ toast("New teacher is not ready yet", true); return; }
  NT.open({ p3admin: true, title: 'New <span class="accent">admin</span>', onDone: async (t, isNew) => {
    if(!t || !t.id) return;
    const x = tOf(t.id);
    if(isAdm(x)){ toast((t.name || t.id) + " is already an admin"); return; }
    if(!isNew && !window.confirm("Make " + (t.name || t.id) + " an admin?\n\nAn admin stays an admin — this cannot be changed back.")) return;
    const r = await rpc("staff_a", { action: "kind", teacherId: t.id, kind: "admin" });
    if(r && r.result === "success"){ if(x) x.kind = "admin"; toast((t.name || t.id) + " is an admin"); }
    else toast((r && r.error) || "Could not make an admin", true);
    try{ await A.reloadAs(); }catch(er){} A.paintWorkspace();
    document.querySelectorAll(".ta-card[data-p3d]").forEach(c => delete c.dataset.p3d); decorateCards();
  } });
}

/* =================================================================
   8 · A NOTE WITH A TEACHER CHANGE (the Change teacher window)
   ================================================================= */
new MutationObserver(() => {
  const b = $("saTpB"); if(!b || b.querySelector("#p3TpN")) return;
  const f = b.querySelector("#saTpF"); if(!f) return;
  f.closest(".field").insertAdjacentHTML("afterend", '<div class="field" style="margin-top:10px"><label for="p3TpN">Note <small class="dim">(optional — shows in the history)</small></label><input id="p3TpN" maxlength="300" placeholder="Parents asked · time clash · …" autocomplete="off" /></div>');
}).observe(document.body, { childList: true, subtree: true });
(function(){
  if(typeof mqAdminFn !== "function" || mqAdminFn._p3) return;
  const base = mqAdminFn;
  const wrapped = async function(fn, body){
    const out = await base(fn, body);
    if(fn === "class_teacher" && out && out.result === "success"){
      const n = $("p3TpN") ? $("p3TpN").value.trim() : "";
      if(n && body && body.planId){ base("log_note", { ref: body.planId, note: n }).catch(() => null); $("p3TpN").value = ""; }
    }
    return out;
  };
  wrapped._p3 = true;
  window.mqAdminFn = wrapped; try{ mqAdminFn = wrapped; }catch(x){}
})();

/* =================================================================
   9 · CLICKS — taken before standalone's (window, capture)
   ================================================================= */
window.addEventListener("click", ev => {
  const t = ev.target;
  const sh = t.closest && t.closest('[data-sa="hist"]');
  if(sh && sh.dataset.v){ ev.preventDefault(); ev.stopPropagation(); openPH(sh.dataset.k || "student", sh.dataset.v); return; }
  const lg = t.closest && t.closest('[data-sa="log"]');
  if(lg){ ev.preventDefault(); ev.stopPropagation(); if($("taSetModal")) closeModal("taSetModal"); if($("csModal") && $("csModal").classList.contains("show")) closeModal("csModal"); openH(); return; }
  const b = t.closest && t.closest("[data-p3]"); if(!b) return;
  const a = b.dataset.p3, v = b.dataset.v;
  ev.preventDefault(); ev.stopPropagation();
  if(a === "x"){ closeModal(v); return; }
  if(a === "person"){ if(v) openPH(b.dataset.k || "student", v); return; }
  if(a === "pre"){ const S = b.dataset.w === "h" ? H : PH, P = presets()[v]; S.preset = v; S.from = P[0]; S.to = P[1];
    if(S === H){ paintHHead(); $("p3HB").innerHTML = '<div class="loading"><div class="loading-spin"></div></div>'; loadH(); } else { paintPHHead(); paintPH(); } return; }
  if(a === "hcat"){ H.cat = v; paintHHead(); paintH(); return; }
  if(a === "ptab"){ PH.tab = v; paintPHHead(); paintPH(); return; }
  if(a === "hprint"){ printH(); return; }
  if(a === "pprint"){ printPH(); return; }
  if(a === "ckre"){ $("p3CkB").innerHTML = '<div class="loading"><div class="loading-spin"></div></div>'; loadCk(true).then(paintCk); return; }
  if(a === "sheet"){ closeModal("p3Ck"); if(window.FOCUS) FOCUS.open(v); return; }
  if(a === "attopen"){ closeModal("p3Ck"); const f = $("attFab"); if(f) f.click(); else location.href = "/portal/demo/attendance/"; return; }
  if(a === "tcovers"){ closeModal("p3Ck"); if(v) TA_OPEN(v, "covers"); return; }
  if(a === "tnotices"){ closeModal("p3Ck"); if(v) TA_OPEN(v, "notices"); return; }
  if(a === "tchange"){ closeModal("p3Ck"); if(window.SA && SA.pickTeacher) SA.pickTeacher(v); return; }
  if(a === "rq"){ setReq(b.dataset.id, v, b); return; }
  if(a === "wa"){ setWa(b); return; }
}, true);
document.addEventListener("input", ev => {
  if(ev.target.id === "p3HQ"){ H.q = ev.target.value; paintH(); return; }
});
document.addEventListener("change", ev => {
  const el = ev.target; if(!el.dataset || !el.dataset.p3r) return;
  const S = el.dataset.p3r === "h" ? H : PH;
  S[el.dataset.e] = el.value; S.preset = "";
  if(S.from && S.to && S.from > S.to){ const x = S.from; S.from = S.to; S.to = x; }
  if(S === H){ paintHHead(); $("p3HB").innerHTML = '<div class="loading"><div class="loading-spin"></div></div>'; loadH(); } else { paintPHHead(); paintPH(); }
});
if(window.SA){ SA.openHistory = (k, id) => openPH(k, id); SA.openChanges = () => openH(); }

/* Settings: the row for History & reports */
new MutationObserver(() => {
  const body = $("csBody"); if(!body || body.querySelector(".p3-setrow")) return;
  body.insertAdjacentHTML("afterbegin", `<button type="button" class="p3-setrow" data-sa="log"><span class="p3-si">⟲</span><span><b>History &amp; reports</b><small>Everything that happened, with the notes · any days · print or PDF</small></span><em>›</em></button>`);
}).observe(document.body, { childList: true, subtree: true });

/* =================================================================
   10 · START: the check list button, its dot, now and every few minutes
   ================================================================= */
function start(){
  ensureCkBtn();
  let tries = 0;
  const go = () => { if(TA.loaded && typeof classes !== "undefined" && classes.length) loadCk(true); else if(++tries < 20) setTimeout(go, 2000); else loadCk(true); };
  setTimeout(go, 2500);
  setInterval(() => { if(!document.hidden) loadCk(false); }, 300000);
  document.addEventListener("visibilitychange", () => { if(!document.hidden) loadCk(false); });
}
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
window.MQ_P3 = { history: openH, person: openPH, check: openCk, reload: () => loadCk(true) };

STY("p3Css", `
.p3-m .modal-head{position:relative}.p3-pre{margin-top:10px}.p3-range{display:flex;gap:10px;margin:8px 0 2px}.p3-range label{flex:1;display:flex;flex-direction:column;gap:4px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--cream-faint)}
.p3-range input{min-width:0;width:100%;box-sizing:border-box;padding:9px 10px;border-radius:12px;border:1px solid rgba(250,246,238,.14);background:rgba(0,0,0,.25);color:var(--cream);font:inherit;font-size:14px}
.p3-cats{margin-top:8px}.p3-cats button i{font-style:normal;opacity:.65;margin-left:6px;font-size:11px}.p3-q{margin-top:10px;display:flex}
.p3-lr .p3-t{display:block;font-size:13px;color:var(--cream);line-height:1.35}.p3-lr .p3-n{display:block;margin-top:3px;font-size:12px;color:#e4c987;line-height:1.35}.p3-lr .p3-n::before{content:"“"}.p3-lr .p3-n::after{content:"”"}
.p3-lr .sa-by small{display:block;font-size:10.5px;opacity:.7}.sa-tli .p3-n{display:block;margin-top:2px;font-size:12px;color:#e4c987}
.p3-chip{display:inline-flex;align-items:center;gap:4px;padding:4px 11px;border-radius:999px;border:1px solid rgba(201,169,97,.4);background:rgba(201,169,97,.1);color:#e4c987;font:inherit;font-size:12px;font-weight:600;cursor:pointer;vertical-align:1px}
.p3-chip:active{transform:scale(.96)}
.p3-fam{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:4px 0 8px}.p3-fam b{font-size:12px;color:var(--cream-dim);margin-right:2px}
.p3-st{display:flex;flex-direction:column;gap:6px}.p3-sr{display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:10px 12px;border-radius:14px;border:1px solid rgba(250,246,238,.08);background:rgba(255,255,255,.03);color:inherit;font:inherit;cursor:pointer}
.p3-sr.now{border-color:rgba(201,169,97,.35);background:rgba(201,169,97,.06)}.p3-sm{flex:1;min-width:0}.p3-sm b{display:block;font-size:14px}.p3-sm small{color:var(--cream-faint);font-size:12px}
.p3-ft{text-align:right;font-size:12px;color:var(--cream-dim);max-width:52%}.p3-ft b{color:#e4c987}.p3-ft small{display:block;font-size:11px;color:var(--cream-faint)}
.p3-ckb{position:relative}.p3-ckb .p3-dot{position:absolute;top:-3px;right:-3px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:linear-gradient(135deg,#f0d48a,#c9a961);color:#1a1206;font:700 10.5px/18px system-ui;text-align:center;box-shadow:0 0 0 2px #0b241c,0 0 14px rgba(240,212,138,.55)}
.p3-ckb.has .mq3-i{color:#e4c987}
.p3-sec{margin:0 0 14px}.p3-sec h4{display:flex;align-items:center;justify-content:space-between;margin:0 0 8px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--cream-dim)}
.p3-sec h4 i{font-style:normal;min-width:22px;height:22px;padding:0 7px;border-radius:11px;background:rgba(255,255,255,.08);font-size:12px;line-height:22px;text-align:center;letter-spacing:0}
.p3-sec.warn h4 i{background:rgba(246,170,120,.18);color:#f6c49a}.p3-sec.gold h4 i{background:rgba(201,169,97,.2);color:#e4c987}
.p3-ci{display:grid;grid-template-columns:1fr auto;grid-template-areas:"b e" "s e";gap:1px 10px;width:100%;text-align:left;padding:10px 12px;margin-bottom:6px;border-radius:13px;border:1px solid rgba(250,246,238,.08);background:rgba(255,255,255,.035);color:inherit;font:inherit;cursor:pointer}
.p3-ci b{grid-area:b;font-size:14px}.p3-ci small{grid-area:s;font-size:12px;color:var(--cream-faint)}.p3-ci em{grid-area:e;align-self:center;font-style:normal;font-size:12px;color:#e4c987}
.p3-att{display:inline-block;margin:2px 0 0}.p3-clear{display:flex;flex-direction:column;gap:6px}.p3-clear b{font-size:18px;color:#8fe3b4}
.p3-rq{padding:12px;margin-bottom:8px;border-radius:14px;border:1px solid rgba(201,169,97,.3);background:linear-gradient(180deg,rgba(201,169,97,.08),rgba(201,169,97,.02))}
.p3-rqh b{display:block;font-size:14.5px}.p3-rqh small{font-size:12px;color:var(--cream-faint)}.p3-rqr{margin:6px 0 2px;font-size:13px;color:var(--cream)}.p3-rqm{margin:2px 0 6px;font-size:13px;color:#e4c987}
.p3-rqn{width:100%;box-sizing:border-box;margin:6px 0 8px;padding:9px 11px;border-radius:11px;border:1px solid rgba(250,246,238,.14);background:rgba(0,0,0,.25);color:var(--cream);font:inherit;font-size:13px}
.p3-rqa{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end}
.ta-chip.adm,.ta-nums b.adm{background:rgba(125,211,252,.12);color:#9adcfb;border-color:rgba(125,211,252,.35)}.ta-nums b.adm{font-size:13px;padding:3px 8px;border-radius:9px;border:1px solid rgba(125,211,252,.35)}
.ta-card.p3-adm{min-height:0;padding-top:10px;padding-bottom:10px;align-items:center}
.ta-card.p3-adm .ta-av{width:36px;height:36px;font-size:13px;box-shadow:0 0 0 1.5px rgba(125,211,252,.45)}
.ta-card.p3-adm .ta-mid b{font-size:14.5px}.ta-card.p3-adm .ta-mid small{font-size:12px}
.ta-card.p3-adm .ta-chips{margin-top:3px}
#newTeacherBtn,.ta-acts [data-ta="tnew"]{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
#p3Hold{position:fixed;z-index:2147482990;pointer-events:none;opacity:0;--p3h:1.74s}
#p3Hold .p3h-fill{position:absolute;inset:0;border-radius:inherit;overflow:hidden;background:linear-gradient(90deg,rgba(228,201,135,.34),rgba(228,201,135,.18));transform:scaleX(0);transform-origin:left center}
#p3Hold .p3h-ring{position:absolute;inset:-3px;border-radius:inherit;box-shadow:0 0 0 1.5px rgba(228,201,135,.0);opacity:0}
#p3Hold .p3h-tip{position:absolute;left:50%;bottom:calc(100% + 10px);width:172px;margin-left:-86px;display:flex;flex-direction:column;align-items:center;gap:1px;padding:8px 12px 9px;border-radius:14px;
  background:rgba(8,40,30,.96);border:1px solid rgba(228,201,135,.42);box-shadow:0 10px 26px -10px rgba(0,0,0,.7),0 0 16px -8px rgba(228,201,135,.45);
  opacity:0;translate:0 6px;scale:.94;transition:opacity .2s,translate .3s cubic-bezier(.3,1.5,.5,1),scale .3s cubic-bezier(.3,1.5,.5,1)}
#p3Hold .p3h-tip.below{bottom:auto;top:calc(100% + 10px);translate:0 -6px}
#p3Hold .p3h-tip b{font-size:13.5px;color:#f0d48a;letter-spacing:.01em}#p3Hold .p3h-tip small{font-size:11px;color:var(--cream-faint)}
#p3Hold .p3h-bar{display:block;width:100%;height:3px;margin-top:6px;border-radius:2px;background:rgba(250,246,238,.12);overflow:hidden}
#p3Hold .p3h-bar i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#c9a961,#f0d48a);transform:scaleX(0);transform-origin:left center}
#p3Hold.on{opacity:1}
#p3Hold.on .p3h-fill,#p3Hold.on .p3h-bar i{transform:scaleX(1);transition:transform var(--p3h) linear}
#p3Hold.on .p3h-tip{opacity:1;translate:0 0;scale:1}
#p3Hold.off{opacity:0;transition:opacity .22s}
#p3Hold.done{opacity:1}
#p3Hold.done .p3h-fill{transform:scaleX(1);background:rgba(228,201,135,.42)}
#p3Hold.done .p3h-bar i{transform:scaleX(1)}
#p3Hold.done .p3h-ring{animation:p3hRing .6s cubic-bezier(.2,.8,.2,1) both}
#p3Hold.done .p3h-tip{opacity:1;translate:0 0;scale:1;animation:p3hTip .62s ease both}
#p3Hold.done .p3h-tip small{visibility:hidden}
@keyframes p3hRing{0%{opacity:1;box-shadow:0 0 0 1.5px rgba(228,201,135,.75),0 0 14px rgba(228,201,135,.4)}100%{opacity:0;transform:scale(1.35);box-shadow:0 0 0 1px rgba(228,201,135,0),0 0 0 rgba(228,201,135,0)}}
@keyframes p3hTip{0%{scale:1}25%{scale:1.06}60%{opacity:1}100%{opacity:0;scale:1}}
#ntModal.p3-admform .modal-head h3 .accent{color:#9adcfb}
@media (prefers-reduced-motion:reduce){#p3Hold *{transition:none !important;animation:none !important}#p3Hold.on .p3h-fill,#p3Hold.on .p3h-bar i{transition:transform var(--p3h) linear !important}}
.p3-wa{margin-top:14px;padding:12px;border-radius:14px;border:1px solid rgba(250,246,238,.1);background:rgba(255,255,255,.03)}.p3-wa b{display:block;font-size:14px}.p3-wa small{display:block;margin-top:2px;font-size:12px;color:var(--cream-faint)}
.p3-war{display:flex;gap:8px;margin-top:8px}.p3-war input{flex:1;min-width:0;padding:9px 11px;border-radius:11px;border:1px solid rgba(250,246,238,.14);background:rgba(0,0,0,.25);color:var(--cream);font:inherit}
.p3-setrow{display:flex;align-items:center;gap:12px;width:100%;text-align:left;margin:0 0 12px;padding:13px 14px;border-radius:16px;border:1px solid rgba(201,169,97,.35);background:linear-gradient(135deg,rgba(201,169,97,.12),rgba(201,169,97,.03));color:inherit;font:inherit;cursor:pointer}
.p3-setrow .p3-si{width:34px;height:34px;border-radius:11px;display:grid;place-items:center;background:rgba(201,169,97,.2);color:#f0d48a;font-size:18px}.p3-setrow span:nth-child(2){flex:1}.p3-setrow b{display:block;font-size:14.5px}.p3-setrow small{font-size:12px;color:var(--cream-faint)}.p3-setrow em{font-style:normal;color:#e4c987;font-size:18px}
`);
})();
