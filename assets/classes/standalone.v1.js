/* standalone.v1.js — THE DEMO CLASS SHEET STANDS ON ITS OWN (admin page, /portal/demo/classes/).
   Needs clsdemo-standalone-v1.sql. Loaded last (after newclass.v6.js and teachers-admin.v14.js).
   · its students, teachers, holidays and classes are read from its own tables (never Academic Service)
   · the class list marks what needs a hand: "No teacher" (tap → pick one, from a day), "No Meet link"
     (tap → the calendar; the mark goes when the calendar has a link), "N teachers" (tap → history),
     "Off since <day>"
   · STUDENTS & TEACHERS (Settings, and the menu): make a student, make someone inactive / active again with
     the day, each one's history — every class with its teachers and the days they changed
   · CHANGES (Settings): everything added, made inactive or active again, every teacher change — by day
   PUBLISHED FILES ARE IMMUTABLE — create standalone.v2.js to change this. */
(function(){
"use strict";
if(String(window.MQ_SUPABASE_PREFIX || "").trim() !== "clsdemo_") return;
const A = window.TA_API;
if(!A){ console.error("standalone.v1.js needs teachers-admin.v14.js"); return; }
const TA = A.TA;
const $ = id => document.getElementById(id);
const esc = s => escapeHtml(s == null ? "" : String(s));
const MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const todayIST = () => (typeof istTodayISO === "function" ? istTodayISO() : new Date(Date.now() + 330 * 6e4).toISOString().slice(0, 10));
const fmt = (ds, y) => { if(!/^\d{4}-\d{2}-\d{2}/.test(ds || "")) return ds || ""; const d = new Date(ds.slice(0, 10) + "T00:00:00Z"); return d.getUTCDate() + " " + MON[d.getUTCMonth()] + (y !== false && d.getUTCFullYear() !== +todayIST().slice(0, 4) ? " " + d.getUTCFullYear() : ""); };
const addD = (ds, n) => { const d = new Date(ds + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const initials = n => String(n || "?").split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join("").toUpperCase();
const off = r => (r && (r.status || "Active")) !== "Active";
const rpc = (fn, body) => mqAdminFn(fn, body || {}).catch(err => ({ result: "error", error: String(err && err.message || err) }));

/* =================================================================
   1 · READS: the demo's own tables (when the kept-copy view is not there)
   ================================================================= */
const OWN = { mq_teachers: "clsdemo_teachers", mq_students: "clsdemo_students", mq_holidays: "clsdemo_holidays", mq_plans: "clsdemo_plans", mq_classes: "clsdemo_att" };
if(typeof mqAcRead === "function"){
  const base = mqAcRead;
  mqAcRead = async function(table, filters, cols){
    const t = OWN[table]; if(!t) return base(table, filters, cols);
    const token = await mqAdminToken(false); if(!token) throw new Error("Signed out");
    const out = [];
    for(let from = 0, guard = 0; guard < 200; guard++){
      const q = new URLSearchParams(); q.set("select", cols || "id,data,deleted"); q.set("order", "id.asc");
      (filters || []).forEach(f => q.append(f[0], f[1]));
      const res = await fetch(mqSbUrl() + "/rest/v1/" + t + "?" + q.toString(), { headers: { apikey: mqSbKey(), Authorization: "Bearer " + token, "Range-Unit": "items", Range: from + "-" + (from + 999) } });
      if(!res.ok) throw new Error(t + ": HTTP " + res.status);
      const rows = await res.json();
      rows.forEach(r => { if(!r.deleted) out.push(Object.assign({ id: r.id }, r.data || {})); });
      if(rows.length < 1000) break; from += rows.length;
    }
    return out;
  };
}

/* =================================================================
   2 · THE CLASS LIST: what needs a hand
   ================================================================= */
function studentOf(id){ return (TA.students || {})[String(id || "").toUpperCase()] || null; }
function teacherOf(id){ return (TA.teachers || []).find(t => t.id === id) || null; }
function tName(id){ const t = teacherOf(id); return t ? t.name : id || "—"; }
/* the teachers of a class, in order, with their days */
function timeline(p){
  const log = (Array.isArray(p.teacherLog) ? p.teacherLog : []).filter(x => x && x.teacherId && x.until).slice().sort((a, b) => String(a.until).localeCompare(String(b.until)));
  const runs = A.planRunning(p, todayIST()), out = [];
  let from = p.teacherSetAt || p.startDate || "";
  log.forEach(x => { out.push({ id: x.teacherId, from: from, to: x.until }); from = addD(x.until, 1); });
  if(p.teacherId) out.push({ id: p.teacherId, from: log.length ? (p.teacherChangedFrom || from) : (p.teacherSetAt || p.startDate || ""), to: runs ? "" : (p.endDate || p.inactiveAt || ""), now: runs });
  return out;
}
function studentPlans(sid){ sid = String(sid || "").toUpperCase(); return (TA.plans || []).filter(p => String(p.studentId || "").toUpperCase() === sid); }
function teacherCount(sid){ const set = new Set(); studentPlans(sid).forEach(p => timeline(p).forEach(x => set.add(x.id))); return set.size; }
function changeCount(sid){ return studentPlans(sid).reduce((n, p) => n + (Array.isArray(p.teacherLog) ? p.teacherLog.length : 0), 0); }

(function(){
  const row = window.CLS_ROW;
  window.CLS_ROW = function(c){
    let h = row ? row(c) : "";
    if(!TA.loaded) return h;
    const p = A.planOfSheet(c); if(!p) return h;
    const runs = A.planRunning(p, todayIST());
    if(runs && !p.teacherId) h += `<button type="button" class="row-note sa-warn" data-sa="teacher" data-v="${esc(p.id)}" title="Made without a teacher — tap to add one">No teacher</button>`;
    if(runs && p.noMeet) h += `<button type="button" class="row-note sa-warn" data-sa="meet" data-v="${esc(c["Class ID"])}" title="The calendar waits for the Meet link — tap to add it">No Meet link</button>`;
    const n = teacherCount(p.studentId);
    if(n > 1) h += `<button type="button" class="row-note sa-tc" data-sa="hist" data-k="student" data-v="${esc(p.studentId)}" title="${changeCount(p.studentId)} teacher change(s) — tap for the history">${n} teachers</button>`;
    if(!runs && p.inactiveAt) h += `<span class="row-note sa-off" title="Inactive since ${esc(fmt(p.inactiveAt, true))}">Off since ${esc(fmt(p.inactiveAt))}</span>`;
    return h;
  };
})();
/* the "No Meet link" mark goes once the class's calendar has a link (checked quietly, once per load) */
const MEET = { at: 0, busy: false };
async function checkMeet(){
  if(MEET.busy || Date.now() - MEET.at < 60000 || typeof classes === "undefined") return;
  MEET.busy = true; MEET.at = Date.now();
  let changed = 0;
  try{
    for(const p of (TA.plans || []).filter(x => x.noMeet && A.planRunning(x, todayIST()))){
      const c = (A.sheetsOf(String(p.studentId).toUpperCase()) || [])[0]; if(!c) continue;
      const have = await fetchClassAdmin(c["Class ID"]).catch(() => null);
      const ok = ((have && have.calendars) || []).some(k => (k.links || []).some(l => l && l !== "#"));
      if(ok){ const r = await rpc("plan_flag", { planId: p.id, noMeet: false }); if(r && r.result === "success"){ p.noMeet = false; changed++; } }
    }
  }finally{ MEET.busy = false; }
  if(changed && typeof applyView === "function") applyView();
}

/* =================================================================
   3 · PICK THE TEACHER of a class (added later, or changed from a day)
   ================================================================= */
const TP = { pid: "", q: "", tid: "", from: "" };
function ensureTp(){
  if($("saTp")) return;
  const d = document.createElement("div"); d.className = "modal-backdrop sa-back"; d.id = "saTp";
  d.innerHTML = `<div class="modal sa-m" role="dialog" aria-modal="true" aria-labelledby="saTpT"><span class="nc-grab" aria-hidden="true"></span>
    <div class="modal-head"><h3 id="saTpT"></h3><p id="saTpS"></p></div>
    <div class="modal-body" id="saTpB"></div>
    <div class="modal-foot"><button class="btn-ghost" data-sa="x" data-v="saTp">Cancel</button><button class="btn-solid" data-sa="tpsave" id="saTpGo">Save</button></div></div>`;
  document.body.appendChild(d);
  d.addEventListener("click", ev => { if(ev.target === d) closeModal("saTp"); });
  d.addEventListener("input", ev => { if(ev.target.id === "saTpQ"){ TP.q = ev.target.value; paintTpList(); } if(ev.target.id === "saTpF") TP.from = ev.target.value; });
}
function openTp(pid){
  const p = (TA.plans || []).find(x => x.id === pid); if(!p) return;
  ensureTp();
  const st = studentOf(p.studentId) || { name: p.studentId };
  TP.pid = pid; TP.q = ""; TP.tid = p.teacherId || "";
  TP.from = p.teacherId ? todayIST() : (p.startDate && p.startDate > todayIST() ? p.startDate : todayIST());
  $("saTpT").innerHTML = (p.teacherId ? "Change the " : "") + 'Teacher for <span class="accent">' + esc(st.name) + '</span>';
  $("saTpS").textContent = [p.course, (p.days || []).join(" "), p.time ? formatTime(p.time) : "", p.id].filter(Boolean).join(" · ");
  $("saTpB").innerHTML = `<div class="nc-search sm"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input class="nc-in" id="saTpQ" placeholder="Find a teacher by name" autocomplete="off" /></div>
    <div class="sa-tl" id="saTpL"></div>
    <div class="field" style="margin-top:12px"><label for="saTpF">${p.teacherId ? "Teaches from" : "From"}</label><input type="date" id="saTpF" value="${esc(TP.from)}" />
      <span class="ta-p">${p.teacherId ? "The days before stay with " + esc(tName(p.teacherId)) + "." : "The class's first teacher."}</span></div>`;
  paintTpList();
  openModal("saTp");
}
function busyFor(t, p){
  const tm = /^(\d{2}):(\d{2})$/.exec(p.time || ""); if(!tm) return "";
  const a = +tm[1] * 60 + +tm[2], b = a + (+p.duration || 45);
  const hit = (TA.plans || []).find(x => x.id !== p.id && x.teacherId === t.id && A.planRunning(x, todayIST()) && /^\d{2}:\d{2}$/.test(x.time || "") &&
    (x.days || []).some(d => (p.days || []).indexOf(d) >= 0) && (() => { const s = +x.time.slice(0, 2) * 60 + +x.time.slice(3); return s < b && a < s + (+x.duration || 45); })());
  return hit ? "Class at " + formatTime(hit.time) : "";
}
function paintTpList(){
  const p = (TA.plans || []).find(x => x.id === TP.pid); if(!p) return;
  const q = TP.q.trim().toLowerCase();
  const list = (TA.teachers || []).filter(t => !off(t) && (!q || String(t.name).toLowerCase().indexOf(q) >= 0 || String(t.id).toLowerCase() === q));
  $("saTpL").innerHTML = list.map(t => { const b = busyFor(t, p), on = TP.tid === t.id;
    return `<button type="button" class="nc-t${on ? " on" : ""}${b ? " busy" : ""}" data-sa="tppick" data-v="${esc(t.id)}" aria-pressed="${on}"><span class="nc-av sm">${esc(initials(t.name))}</span>
      <span class="nc-pm"><b>${esc(t.name)}</b><small>${esc(t.id)}${b ? " · " + esc(b) : ""}${(t.languages || []).length ? " · " + esc(t.languages.join(", ")) : ""}</small></span></button>`; }).join("")
    || '<span class="nc-hint">No active teacher' + (q ? " for “" + esc(TP.q.trim()) + "”" : " yet — add one in the Teachers tab") + '.</span>';
}
async function saveTp(btn){
  const p = (TA.plans || []).find(x => x.id === TP.pid); if(!p) return;
  if(!TP.tid || TP.tid === p.teacherId){ toast("Pick the teacher", true); return; }
  if(!/^\d{4}-\d{2}-\d{2}$/.test(TP.from)){ toast("Choose the day", true); return; }
  btn.disabled = true; btn.textContent = "Saving…";
  const r = await rpc("class_teacher", { planId: p.id, teacherId: TP.tid, from: TP.from });
  btn.disabled = false; btn.textContent = "Save";
  if(!r || r.result !== "success"){ toast((r && r.error) || "Not saved", true); return; }
  closeModal("saTp");
  toast(tName(TP.tid) + (p.teacherId ? " teaches from " + fmt(TP.from) : " is the teacher now"));
  await refreshAll();
}
async function refreshAll(){ try{ await A.reloadAs(); }catch(x){} A.clsAfterLoad(); if(typeof currentWs === "function" && currentWs() === "teachers") A.paintWorkspace(); if($("saPp") && $("saPp").classList.contains("show")) paintPp(); }

/* =================================================================
   4 · STUDENTS & TEACHERS
   ================================================================= */
const PP = { tab: "students", q: "", show: "active", newOpen: false };
function ensurePp(){
  if($("saPp")) return;
  const d = document.createElement("div"); d.className = "modal-backdrop sa-back"; d.id = "saPp";
  d.innerHTML = `<div class="modal sa-m sa-wide" role="dialog" aria-modal="true" aria-labelledby="saPpT"><span class="nc-grab" aria-hidden="true"></span>
    <div class="modal-head"><h3 id="saPpT">Students &amp; <span class="accent">teachers</span></h3><p>This class sheet's own. Inactive ones keep the day they stopped.</p>
      <div class="sa-seg" role="tablist"><button type="button" role="tab" data-sa="pptab" data-v="students">Students</button><button type="button" role="tab" data-sa="pptab" data-v="teachers">Teachers</button><i aria-hidden="true"></i></div></div>
    <div class="modal-body" id="saPpB"></div>
    <div class="modal-foot"><button class="btn-solid" data-sa="x" data-v="saPp">Done</button></div></div>`;
  document.body.appendChild(d);
  d.addEventListener("click", ev => { if(ev.target === d) closeModal("saPp"); });
  d.addEventListener("input", ev => {
    if(ev.target.id === "saPpQ"){ PP.q = ev.target.value; const l = $("saPpL"); if(l) l.innerHTML = ppRows(); }
  });
}
async function openPp(tab){
  if(!TA.loaded) await A.taLoad();
  ensurePp(); PP.tab = tab || PP.tab; PP.q = ""; PP.newOpen = false;
  paintPp(); openModal("saPp");
}
function ppList(){
  const q = PP.q.trim().toLowerCase(), qd = q.replace(/\D/g, "");
  const all = PP.tab === "students" ? Object.values(TA.students || {}).filter(s => s && s.id) : (TA.teachers || []).filter(t => t && t.id && !t._gone);
  return all.filter(r => (PP.show === "all" || (PP.show === "off") === off(r)))
    .filter(r => !q || String(r.name || "").toLowerCase().indexOf(q) >= 0 || String(r.id).toLowerCase() === q || (qd.length >= 4 && String(r.whatsapp || r.phone || "").replace(/\D/g, "").indexOf(qd) >= 0))
    .sort((a, b) => off(a) - off(b) || (off(a) ? String(b.inactiveAt || "").localeCompare(String(a.inactiveAt || "")) : String(a.name || "").localeCompare(String(b.name || ""))));
}
function paintPp(){
  const seg = document.querySelector("#saPp .sa-seg"); if(seg){ seg.style.setProperty("--x", PP.tab === "teachers" ? 1 : 0); seg.querySelectorAll("button").forEach(b => { const on = b.dataset.v === PP.tab; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); }); }
  const all = PP.tab === "students" ? Object.values(TA.students || {}).filter(s => s && s.id) : (TA.teachers || []).filter(t => t && !t._gone);
  const nOff = all.filter(off).length;
  $("saPpB").innerHTML = `<div class="sa-tools">
      <div class="nc-search sm"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input class="nc-in" id="saPpQ" value="${esc(PP.q)}" placeholder="Name, ID or phone" autocomplete="off" /></div>
      ${PP.tab === "students" ? '<button type="button" class="btn-solid sm" data-sa="newst">＋ Student</button>' : '<button type="button" class="btn-solid sm" data-sa="newt">＋ Teacher</button>'}</div>
    <div class="sa-show" role="group" aria-label="Show">${[["active", "Active · " + (all.length - nOff)], ["off", "Inactive · " + nOff], ["all", "All"]].map(([k, l]) => `<button type="button" class="${PP.show === k ? "on" : ""}" data-sa="ppshow" data-v="${k}">${l}</button>`).join("")}</div>
    ${PP.newOpen && PP.tab === "students" ? newStudentForm() : ""}
    ${PP.show !== "active" && nOff ? '<p class="ta-p sa-p">Inactive: the latest first, by the day they stopped.</p>' : ""}
    <div class="sa-list" id="saPpL">${ppRows()}</div>`;
}
function ppRows(){
  const list = ppList();
  if(!list.length) return `<div class="empty-state">${PP.q.trim() ? "No one matches." : PP.show === "off" ? "No one is inactive." : PP.tab === "students" ? "No students yet. Make one with ＋ Student, or with New class." : "No teachers yet. Add one with ＋ Teacher."}</div>`;
  return list.slice(0, 300).map((r, i) => {
    const isT = PP.tab === "teachers", test = !isT && (r.test || r.testStudent || /^TEST-/i.test(r.id));
    const ps = isT ? (TA.plans || []).filter(p => p.teacherId === r.id && A.planRunning(p, todayIST())) : studentPlans(r.id);
    const sub = isT ? ps.length + " student" + (ps.length === 1 ? "" : "s") + ((r.languages || []).length ? " · " + r.languages.join(", ") : "")
      : ps.length + " class" + (ps.length === 1 ? "" : "es") + (teacherCount(r.id) > 1 ? " · " + teacherCount(r.id) + " teachers" : "") + (r.whatsapp ? " · +" + (r.whatsappCC || "91") + " " + r.whatsapp : "");
    return `<div class="sa-row${off(r) ? " off" : ""}"${i < 14 ? ` style="--i:${i}"` : ""}>
      <span class="nc-av sm">${esc(initials(r.name))}</span>
      <span class="sa-mid"><b>${esc(r.name || r.id)} <small>${esc(r.id)}</small></b><small>${esc(sub)}</small>
        <span class="sa-chips">${off(r) ? `<em class="sa-c off">Inactive${r.inactiveAt ? " since " + esc(fmt(r.inactiveAt)) : ""}</em>` : ""}${test ? '<em class="sa-c t">Test ID</em>' : ""}${r.activeAgainAt && !off(r) ? `<em class="sa-c ok">Active again ${esc(fmt(r.activeAgainAt))}</em>` : ""}</span></span>
      <span class="sa-acts"><button type="button" class="btn-outline sm" data-sa="hist" data-k="${isT ? "teacher" : "student"}" data-v="${esc(r.id)}">History</button>
        ${test ? "" : `<button type="button" class="btn-ghost sm" data-sastatus="${isT ? "teacher" : "student"}" data-id="${esc(r.id)}">${off(r) ? "Make active" : "Make inactive"}</button>`}</span></div>`;
  }).join("");
}
/* ---- a student on their own ---- */
const NS = { name: "", wa: "", cc: "91", dob: "", req: "", dups: null };
function newStudentForm(){
  return `<div class="sa-new" id="saNew"><b>New student</b><small>Gets the next MQ number. A class can be made later (New class → find them).</small>
    <input class="nc-in" id="saNsName" value="${esc(NS.name)}" placeholder="Student's name" autocomplete="off" />
    <div class="nc-wa"><select class="nc-in nc-cc" id="saNsCC" aria-label="Country code">${["91","971","966","974","965","968","973","44","1","60","65"].map(c => `<option value="${c}"${NS.cc === c ? " selected" : ""}>+${c}</option>`).join("")}</select>
      <input class="nc-in" id="saNsWa" inputmode="tel" value="${esc(NS.wa)}" placeholder="WhatsApp number" autocomplete="off" /></div>
    <label class="sa-lbl" for="saNsDob">Date of birth <small>optional</small></label><input type="date" class="nc-in" id="saNsDob" value="${esc(NS.dob)}" max="${todayIST()}" />
    ${NS.dups ? `<div class="nc-dup"><span>Already here: ${NS.dups.map(m => `<b>${esc(m.name)}</b> · ${esc(m.id)} (${esc(m.why)})`).join(", ")}</span><button type="button" class="nc-mini" data-sa="nsforce">Make anyway</button></div>` : ""}
    <div class="sa-nacts"><button type="button" class="btn-ghost sm" data-sa="nsclose">Cancel</button><button type="button" class="btn-solid sm" data-sa="nssave">Save student</button></div></div>`;
}
function readNs(){ const g = id => $(id) ? $(id).value : ""; NS.name = g("saNsName"); NS.wa = g("saNsWa"); NS.cc = g("saNsCC") || "91"; NS.dob = g("saNsDob"); }
async function saveNs(btn, force){
  readNs();
  if(String(NS.name).trim().length < 2){ toast("Type the student's name", true); return; }
  if(!NS.req) NS.req = (crypto.randomUUID ? crypto.randomUUID() : "r" + Date.now());
  btn.disabled = true;
  const r = await rpc("new_student", { reqId: NS.req, name: NS.name, whatsapp: NS.wa, whatsappCC: NS.cc, dob: NS.dob, confirmNew: !!force });
  btn.disabled = false;
  if(r && r.result === "duplicate"){ NS.dups = r.matches || []; paintPp(); return; }
  if(!r || r.result !== "success"){ toast((r && r.error) || "Not saved", true); return; }
  TA.students[r.studentId] = Object.assign({ id: r.studentId }, r.student || {});
  toast((r.student && r.student.name || "Student") + " · " + r.studentId + " saved");
  Object.assign(NS, { name: "", wa: "", cc: "91", dob: "", req: "", dups: null }); PP.newOpen = false; PP.show = "active"; PP.q = "";
  paintPp();
}

/* ---- inactive / active again, with the day ---- */
const SD = { kind: "", id: "" };
function ensureSd(){
  if($("saSd")) return;
  const d = document.createElement("div"); d.className = "modal-backdrop sa-back"; d.id = "saSd";
  d.innerHTML = `<div class="modal sa-m sa-sm" role="dialog" aria-modal="true" aria-labelledby="saSdT"><div class="modal-head"><h3 id="saSdT"></h3><p id="saSdS"></p></div>
    <div class="modal-body" id="saSdB"></div>
    <div class="modal-foot"><button class="btn-ghost" data-sa="x" data-v="saSd">Cancel</button><button class="btn-solid" data-sa="sdsave" id="saSdGo">Save</button></div></div>`;
  document.body.appendChild(d);
  d.addEventListener("click", ev => { if(ev.target === d) closeModal("saSd"); });
}
function openSd(kind, id){
  const r = kind === "teacher" ? teacherOf(id) : studentOf(id); if(!r) return;
  ensureSd(); SD.kind = kind; SD.id = id;
  const isOff = off(r);
  $("saSdT").innerHTML = (isOff ? "Make active: " : "Make inactive: ") + '<span class="accent">' + esc(r.name) + '</span>';
  const running = kind === "teacher" ? (TA.plans || []).filter(p => p.teacherId === id && A.planRunning(p, todayIST())).length : studentPlans(id).filter(p => A.planRunning(p, todayIST())).length;
  $("saSdS").textContent = r.id + (isOff && r.inactiveAt ? " · inactive since " + fmt(r.inactiveAt, true) : "");
  $("saSdB").innerHTML = isOff ? `<p class="ta-p">${esc(r.name)} becomes active again from today. The day they were inactive stays in the history.</p>`
    : `<div class="field"><label for="saSdD">Inactive from</label><input type="date" id="saSdD" value="${todayIST()}" /></div>
       <div class="field" style="margin-top:10px"><label for="saSdR">Why <small>optional</small></label><input id="saSdR" placeholder="${kind === "teacher" ? "Left, on a break…" : "Left, finished the course…"}" autocomplete="off" /></div>
       ${running ? `<p class="ta-p sa-p">${running} running class${running === 1 ? "" : "es"} ${kind === "teacher" ? "with this teacher stay as they are — give them a new teacher from the class list (No teacher / Change)." : "stay on — switch the class sheet off from the class list to stop it."}</p>` : ""}`;
  $("saSdGo").textContent = isOff ? "Make active" : "Make inactive";
  openModal("saSd");
}
async function saveSd(btn){
  const r = SD.kind === "teacher" ? teacherOf(SD.id) : studentOf(SD.id); if(!r) return;
  const isOff = off(r), day = $("saSdD") ? $("saSdD").value : todayIST();
  if(!isOff && !/^\d{4}-\d{2}-\d{2}$/.test(day)){ toast("Choose the day", true); return; }
  btn.disabled = true;
  const out = await rpc("set_status", { kind: SD.kind, id: SD.id, on: isOff, day: day, reason: $("saSdR") ? $("saSdR").value : "" });
  btn.disabled = false;
  if(!out || out.result !== "success"){ toast((out && out.error) || "Not saved", true); return; }
  Object.assign(r, out.record || {}); if(!isOff) r.status = "Inactive"; else { r.status = "Active"; delete r.inactiveAt; }
  closeModal("saSd");
  toast(r.name + (isOff ? " is active again" : " is inactive from " + fmt(day)));
  if($("saPp") && $("saPp").classList.contains("show")) paintPp();
  if(typeof currentWs === "function" && currentWs() === "teachers"){ const root = document.getElementById("wsTeachers"); if(root) root._html = ""; A.paintWorkspace(); }
  if($("saHi") && $("saHi").classList.contains("show")) openHi(HI.kind, HI.id);
}

/* =================================================================
   5 · HISTORY of a student or a teacher
   ================================================================= */
const HI = { kind: "", id: "" };
function ensureHi(){
  if($("saHi")) return;
  const d = document.createElement("div"); d.className = "modal-backdrop sa-back"; d.id = "saHi";
  d.innerHTML = `<div class="modal sa-m sa-wide" role="dialog" aria-modal="true" aria-labelledby="saHiT"><span class="nc-grab" aria-hidden="true"></span>
    <div class="modal-head"><h3 id="saHiT"></h3><p id="saHiS"></p></div><div class="modal-body" id="saHiB"></div>
    <div class="modal-foot"><button class="btn-solid" data-sa="x" data-v="saHi">Close</button></div></div>`;
  document.body.appendChild(d);
  d.addEventListener("click", ev => { if(ev.target === d) closeModal("saHi"); });
}
function tlHtml(p){
  const tl = timeline(p);
  if(!tl.length) return '<li class="sa-tli warn"><b>No teacher yet</b><small>' + (A.planRunning(p, todayIST()) ? `<button type="button" class="nc-link" data-sa="teacher" data-v="${esc(p.id)}">Add the teacher</button>` : "") + '</small></li>';
  return tl.map((x, i) => `<li class="sa-tli${x.now && i === tl.length - 1 ? " now" : ""}"><b>${esc(tName(x.id))}</b><small>${x.from ? esc(fmt(x.from, true)) : "—"} → ${x.to ? esc(fmt(x.to, true)) : (x.now ? "now" : "—")}</small></li>`).join("");
}
function statusHtml(r){
  const sl = Array.isArray(r.statusLog) ? r.statusLog : [];
  return sl.length ? '<ul class="sa-sl">' + sl.slice().reverse().map(x => `<li><em class="sa-c ${x.status === "Active" ? "ok" : "off"}">${esc(x.status === "Active" ? "Active again" : x.status)}</em> ${esc(fmt(x.on, true))}${x.reason ? " · " + esc(x.reason) : ""}<small>${esc(x.by || "")}</small></li>`).join("") + '</ul>' : '<p class="ta-p">Never made inactive.</p>';
}
async function openHi(kind, id){
  if(!TA.loaded) await A.taLoad();
  const r = kind === "teacher" ? teacherOf(id) : studentOf(id); if(!r) return;
  ensureHi(); HI.kind = kind; HI.id = id;
  $("saHiT").innerHTML = esc(r.name) + ' <span class="accent">history</span>';
  let ps, head;
  if(kind === "student"){
    ps = studentPlans(id);
    head = `<div class="sa-nums"><span><b>${ps.length}</b>class${ps.length === 1 ? "" : "es"}</span><span><b>${teacherCount(id)}</b>teacher${teacherCount(id) === 1 ? "" : "s"}</span><span><b>${changeCount(id)}</b>change${changeCount(id) === 1 ? "" : "s"}</span></div>`;
  } else {
    ps = (TA.plans || []).filter(p => p.teacherId === id || (Array.isArray(p.teacherLog) && p.teacherLog.some(x => x.teacherId === id)));
    const now = ps.filter(p => p.teacherId === id && A.planRunning(p, todayIST())).length;
    head = `<div class="sa-nums"><span><b>${now}</b>teaching now</span><span><b>${ps.length - now}</b>earlier</span></div>`;
  }
  $("saHiS").textContent = r.id + (off(r) ? " · inactive since " + fmt(r.inactiveAt, true) : " · active") + (r.addedAt ? " · added " + fmt(String(r.addedAt).slice(0, 10), true) : "");
  const cls = ps.map(p => { const st = studentOf(p.studentId) || {};
    return `<div class="sa-cls${A.planRunning(p, todayIST()) ? "" : " off"}"><div class="sa-ch"><b>${esc(kind === "teacher" ? (st.name || p.studentId) + " · " : "")}${esc(p.course || "Class")}</b><small>${esc(p.id)} · from ${esc(fmt(p.startDate, true))}${p.inactiveAt ? " · off since " + esc(fmt(p.inactiveAt, true)) : ""}${p.stopReason ? " · " + esc(p.stopReason) : ""}</small></div>
      <ol class="sa-tl2">${tlHtml(p)}</ol></div>`; }).join("") || '<p class="ta-p">No classes.</p>';
  $("saHiB").innerHTML = head + `<h4 class="sa-h">Classes and their teachers</h4>${cls}
    <h4 class="sa-h">Active / inactive</h4>${statusHtml(r)}
    ${(kind === "teacher" || !(r.test || /^TEST-/i.test(r.id))) ? `<button type="button" class="btn-outline sm" data-sastatus="${kind}" data-id="${esc(r.id)}">${off(r) ? "Make active" : "Make inactive"}</button>` : ""}
    <h4 class="sa-h">Every change</h4><div id="saHiLog"><div class="loading"><div class="loading-spin"></div></div></div>`;
  openModal("saHi");
  const lg = await rpc("log_list", { ref: id, limit: 100 });
  const box = $("saHiLog"); if(!box) return;
  box.innerHTML = lg && lg.result === "success" ? logRows(lg.rows || []) : `<p class="ta-p">${esc((lg && lg.error) || "Could not read the changes")}</p>`;
}

/* =================================================================
   6 · CHANGES — by day, newest first
   ================================================================= */
const LG = { f: "", rows: null, k: "" };
const LGF = [["", "All"], ["inactive", "Inactive"], ["active again", "Active again"], ["teacher", "Teacher changes"], ["added", "Added"], ["removed", "Removed"]];
function ensureLg(){
  if($("saLg")) return;
  const d = document.createElement("div"); d.className = "modal-backdrop sa-back"; d.id = "saLg";
  d.innerHTML = `<div class="modal sa-m sa-wide" role="dialog" aria-modal="true" aria-labelledby="saLgT"><span class="nc-grab" aria-hidden="true"></span>
    <div class="modal-head"><h3 id="saLgT"><span class="accent">Changes</span></h3><p>Students, teachers and classes — added, inactive, active again, teacher changes. The day is the day it counts from.</p>
      <div class="sa-show" id="saLgF"></div><div class="sa-show sm" id="saLgK"></div></div>
    <div class="modal-body" id="saLgB"></div>
    <div class="modal-foot"><button class="btn-solid" data-sa="x" data-v="saLg">Close</button></div></div>`;
  document.body.appendChild(d);
  d.addEventListener("click", ev => { if(ev.target === d) closeModal("saLg"); });
}
async function openLg(f){
  if(!TA.loaded) await A.taLoad();
  ensureLg(); LG.f = f || ""; LG.k = "";
  paintLgF(); $("saLgB").innerHTML = '<div class="loading"><div class="loading-spin"></div></div>'; openModal("saLg");
  const r = await rpc("log_list", { limit: 500 });
  LG.rows = r && r.result === "success" ? r.rows || [] : null;
  $("saLgB").innerHTML = LG.rows ? paintLgRows() : `<div class="empty-state">${esc((r && r.error) || "Could not read the changes")}${r && /not set up|Teacher profiles/.test(r.error || "") ? "<br><small>Run clsdemo-standalone-v1.sql in Supabase.</small>" : ""}</div>`;
}
function paintLgF(){
  $("saLgF").innerHTML = LGF.map(([k, l]) => `<button type="button" class="${LG.f === k ? "on" : ""}" data-sa="lgf" data-v="${k}">${l}</button>`).join("");
  $("saLgK").innerHTML = [["", "Everyone"], ["student", "Students"], ["teacher", "Teachers"], ["class", "Classes"]].map(([k, l]) => `<button type="button" class="${LG.k === k ? "on" : ""}" data-sa="lgk" data-v="${k}">${l}</button>`).join("");
}
function lgPick(rows){
  return rows.filter(x => (!LG.k || x.kind === LG.k) && (!LG.f || (LG.f === "teacher" ? /^teacher (added|changed)$/.test(x.what) : x.what === LG.f)));
}
function paintLgRows(){
  let rows = lgPick(LG.rows || []);
  /* "Inactive": by the day they stopped (the latest first), not by when it was typed */
  if(LG.f === "inactive" || LG.f === "active again") rows = rows.slice().sort((a, b) => String(b.on || b.day).localeCompare(String(a.on || a.day)) || String(b.at).localeCompare(String(a.at)));
  return rows.length ? logRows(rows, true) : '<div class="empty-state">Nothing here yet.</div>';
}
function refName(x){
  if(x.kind === "student"){ const s = studentOf(x.ref); return (s && s.name) || x.name || x.ref; }
  if(x.kind === "teacher"){ const t = teacherOf(x.ref); return (t && t.name) || x.name || x.ref; }
  const s = studentOf(x.studentId); return ((s && s.name) || x.studentId || "") + (x.course ? " · " + x.course : "");
}
function whatTxt(x){
  if(x.what === "teacher changed") return "Teacher: " + tName(x.from) + " → " + tName(x.to);
  if(x.what === "teacher added") return "Teacher added: " + tName(x.teacherId);
  if(x.what === "inactive") return "Inactive" + (x.reason ? " · " + x.reason : "");
  if(x.what === "active again") return "Active again";
  if(x.what === "added") return x.kind === "class" ? "Class added" + (x.teacherId ? " · " + tName(x.teacherId) : " · no teacher") : (x.kind === "student" ? "Student added" : "Teacher added");
  if(x.what === "removed") return "Removed";
  return x.what;
}
function logRows(rows, group){
  let last = "", h = "";
  rows.forEach((x, i) => {
    const day = x.on || x.day || String(x.at || "").slice(0, 10);
    if(group && day !== last){ h += `<div class="sa-day">${esc(fmt(day, true))}</div>`; last = day; }
    const ic = x.what === "inactive" ? "off" : x.what === "active again" ? "ok" : /^teacher/.test(x.what) ? "t" : x.what === "removed" ? "off" : "add";
    const who = x.kind === "class" ? x.studentId : x.ref;
    h += `<button type="button" class="sa-lr"${i < 18 ? ` style="--i:${i}"` : ""} data-sa="hist" data-k="${x.kind === "teacher" ? "teacher" : "student"}" data-v="${esc(who)}">
      <i class="sa-ic ${ic}" aria-hidden="true"></i><span class="sa-mid"><b>${esc(refName(x))} <small>${esc(x.kind === "class" ? x.ref : x.ref)}</small></b><small>${esc(whatTxt(x))}${group ? "" : " · " + esc(fmt(day, true))}</small></span>
      <span class="sa-by">${esc(String(x.by || "").replace(/@.*/, ""))}</span></button>`;
  });
  return h || '<p class="ta-p">No changes yet.</p>';
}

/* =================================================================
   7 · ONE CLICK HANDLER (capture: the class list's row toggle never sees these)
   ================================================================= */
document.addEventListener("click", function(ev){
  const st = ev.target.closest("[data-sastatus]");
  if(st){ ev.preventDefault(); ev.stopPropagation(); openSd(st.dataset.sastatus, st.dataset.id); return; }
  const b = ev.target.closest("[data-sa]"); if(!b) return;
  const a = b.dataset.sa, v = b.dataset.v;
  ev.preventDefault(); ev.stopPropagation();
  if(a === "x"){ closeModal(v); return; }
  if(a === "teacher"){ if($("saHi") && $("saHi").classList.contains("show")) closeModal("saHi"); openTp(v); return; }
  if(a === "meet"){ location.href = "calendars.html?id=" + encodeURIComponent(v); return; }
  if(a === "hist"){ if(v) openHi(b.dataset.k || "student", v); return; }
  if(a === "tppick"){ TP.tid = v; paintTpList(); return; }
  if(a === "tpsave"){ saveTp(b); return; }
  if(a === "people"){ if($("taSetModal")) closeModal("taSetModal"); openPp(v); return; }
  if(a === "log"){ if($("taSetModal")) closeModal("taSetModal"); openLg(v || ""); return; }
  if(a === "pptab"){ PP.tab = v; PP.newOpen = false; PP.q = ""; paintPp(); return; }
  if(a === "ppshow"){ PP.show = v; paintPp(); return; }
  if(a === "newst"){ PP.newOpen = !PP.newOpen; NS.dups = null; paintPp(); if(PP.newOpen) setTimeout(() => { const f = $("saNsName"); if(f) f.focus(); }, 60); return; }
  if(a === "nsclose"){ PP.newOpen = false; NS.dups = null; paintPp(); return; }
  if(a === "nssave"){ saveNs(b, false); return; }
  if(a === "nsforce"){ saveNs(b, true); return; }
  if(a === "newt"){ if(window.NT) NT.open({ onDone: () => refreshAll() }); return; }
  if(a === "sdsave"){ saveSd(b); return; }
  if(a === "lgf"){ LG.f = v; paintLgF(); if(LG.rows) $("saLgB").innerHTML = paintLgRows(); return; }
  if(a === "lgk"){ LG.k = v; paintLgF(); if(LG.rows) $("saLgB").innerHTML = paintLgRows(); return; }
}, true);
document.addEventListener("input", ev => { if(/^saNs/.test(ev.target.id || "")) readNs(); });

/* the menu: Students & teachers */
(function(){
  const set = $("settingsBtn"); if(!set || $("saMenuPeople")) return;
  const b = document.createElement("button"); b.className = "menu-item"; b.id = "saMenuPeople"; b.type = "button"; b.setAttribute("role", "menuitem");
  b.innerHTML = '<span class="mi-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg></span><span class="mi-txt"><b>Students &amp; teachers</b><small>Make a student · inactive with the day · history</small></span>';
  set.parentNode.insertBefore(b, set);
  b.addEventListener("click", () => { if(typeof closeMenu === "function") closeMenu(); openPp("students"); });
  const sub = set.querySelector(".mi-txt small"); if(sub) sub.textContent = "Changes, students & teachers";
})();

/* after every load: the marks need the plans; the Meet check runs quietly */
(function(){
  const after = A.clsAfterLoad;
  const tick = () => { if(TA.loaded) setTimeout(checkMeet, 1200); };
  window.addEventListener("nc:made", () => { MEET.at = 0; });
  const lc = $("listContent");
  if(lc) new MutationObserver(() => tick()).observe(lc, { childList: true });
  void after;
})();
window.SA = { openPeople: openPp, openHistory: openHi, openChanges: openLg, pickTeacher: openTp, timeline: timeline };
})();
