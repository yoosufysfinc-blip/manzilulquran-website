/* phase1.v1.js — DEMO ADMIN CLASS SHEET (/portal/demo/classes/), 2026-12-15. Needs clsdemo-phase1-v1.sql.
   Loaded after standalone.v1.js and teachers-admin.v22.js.
   · INACTIVE TEACHER (B1): when a teacher is made inactive (Settings → Students & teachers, or a teacher's profile),
     a window lists their running classes and batches right away. Each one gets a new teacher from the inactive day,
     or "Leave for now" — then the student's sheet says "Teacher being arranged" (the old name is never shown) and
     the class list shows it as "No teacher". The attendance stops marks for that teacher after the inactive day.
     "Give new teachers" again: the same window from the teacher's card, any time (window.MQ_TEACHER_HANDOVER(tid)).
   · HOLIDAYS (B7): Settings → Holidays. A holiday stops every class that day — individual classes AND batches — unless
     it is picked under "Still has class" (some students or batches keep their class that day). The student's sheet,
     the batch page, the batch attendance and the attendance sheet follow it. Server: clsdemo_holiday_a.
   · Server messages read plainly: "Server error 400: <message>" from the server's own checks (for example "This day
     is already marked in the batch attendance") shows as just the message.
   PUBLISHED FILES ARE IMMUTABLE — create phase1.v2.js to change this. */
(function(){
"use strict";
if(String(window.MQ_SUPABASE_PREFIX || "").trim() !== "clsdemo_") return;
const A = window.TA_API;
if(!A){ console.error("phase1.v1.js needs teachers-admin.v22.js"); return; }
const TA = A.TA;
const $ = id => document.getElementById(id);
const esc = s => escapeHtml(s == null ? "" : String(s));
const MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const todayIST = () => (typeof istTodayISO === "function" ? istTodayISO() : new Date(Date.now() + 330 * 6e4).toISOString().slice(0, 10));
const fmt = ds => { if(!/^\d{4}-\d{2}-\d{2}/.test(ds || "")) return ds || ""; const d = new Date(ds.slice(0, 10) + "T00:00:00Z"); return d.getUTCDate() + " " + MON[d.getUTCMonth()]; };
const initials = n => String(n || "?").split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join("").toUpperCase();

/* ---------------- 1 · plain server messages ---------------- */
if(typeof mqAdminFn === "function" && !mqAdminFn._p1){
  const base = mqAdminFn;
  mqAdminFn = async function(fn, body){
    const out = await base(fn, body);
    if(out && out.result === "error" && typeof out.error === "string"){
      const m = /^Server error 4\d\d: (.+)$/.exec(out.error);
      if(m) out.error = m[1];
    }
    /* B1: a teacher made inactive → the handover window */
    if(fn === "set_status" && out && out.result === "success" && body && body.kind === "teacher" && body.on === false){
      setTimeout(() => openHandover(String(body.id || "").toUpperCase(), body.day || todayIST()), 350);
    }
    return out;
  };
  mqAdminFn._p1 = true;
}

/* ---------------- 2 · the handover window ---------------- */
const HO = { tid: "", day: "", rows: [], pick: {}, busy: false, batchesErr: "" };
function teachersOn(except){
  return (TA.teachers || []).filter(t => (t.status || "Active") === "Active" && t.id !== except && (t.kind || "teacher") !== "staff")
    .sort((a, b) => String(a.name).localeCompare(String(b.name)));
}
function sName(id){ return (TA.students[id] && TA.students[id].name) || id || "—"; }
function ensureHo(){
  if($("p1Ho")) return;
  const d = document.createElement("div"); d.className = "modal-backdrop sa-back"; d.id = "p1Ho";
  d.innerHTML = `<div class="modal sa-m sa-wide p1-ho" role="dialog" aria-modal="true" aria-labelledby="p1HoT"><span class="nc-grab" aria-hidden="true"></span>
    <div class="modal-head"><h3 id="p1HoT"></h3><p id="p1HoS"></p></div>
    <div class="modal-body" id="p1HoB"></div>
    <div class="modal-foot"><button class="btn-ghost" data-p1="close">Later</button><button class="btn-solid" data-p1="save" id="p1HoGo">Save</button></div></div>`;
  document.body.appendChild(d);
  d.addEventListener("click", ev => {
    if(ev.target === d){ closeModal("p1Ho"); return; }
    const b = ev.target.closest("[data-p1]"); if(!b) return;
    const a = b.dataset.p1;
    if(a === "close") closeModal("p1Ho");
    else if(a === "save") saveHo(b);
    else if(a === "all"){ const v = b.dataset.v || ""; HO.rows.forEach(r => { if(!r.done) HO.pick[r.key] = v; }); paintHo(); }
  });
  d.addEventListener("change", ev => {
    const el = ev.target;
    if(el.dataset && el.dataset.p1k){ HO.pick[el.dataset.p1k] = el.value; paintHo(); }
    if(el.id === "p1HoDay" && /^\d{4}-\d{2}-\d{2}$/.test(el.value)) HO.day = el.value;
  });
  const st = document.createElement("style"); st.id = "p1Css";
  st.textContent = `.p1-ho .p1-row{display:flex;align-items:center;gap:12px;padding:11px 12px;margin-bottom:7px;border-radius:14px;background:rgba(255,255,255,.035);border:1px solid rgba(250,246,238,.1)}
.p1-ho .p1-row.done{border-color:rgba(45,212,164,.45);background:rgba(45,212,164,.06)}
.p1-ho .p1-av{flex:none;width:36px;height:36px;border-radius:12px;display:grid;place-items:center;font-size:12.5px;font-weight:800;color:#1a1206;background:linear-gradient(135deg,#e4c987,#c9a961)}
.p1-ho .p1-av.b{background:linear-gradient(135deg,#9fd8ff,#6fb2e6)}
.p1-ho .p1-mid{flex:1;min-width:0}.p1-ho .p1-mid b{display:block;font-size:14px}.p1-ho .p1-mid small{display:block;font-size:12px;color:var(--cream-faint);margin-top:2px}
.p1-ho select{flex:none;max-width:46%;min-height:40px;border-radius:11px;padding:0 10px;background:rgba(0,0,0,.25);color:var(--cream);border:1px solid rgba(250,246,238,.18);font:inherit;font-size:13px}
.p1-ho .p1-h{margin:14px 2px 7px;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--gold-light,#e4c987)}
.p1-ho .p1-top{display:flex;flex-wrap:wrap;align-items:flex-end;gap:10px;margin-bottom:6px}
.p1-ho .p1-top .field{flex:1;min-width:150px}.p1-ho .p1-quick{display:flex;flex-wrap:wrap;gap:6px}
.p1-ho .p1-note{margin:10px 2px 0;font-size:12px;line-height:1.45;color:var(--cream-faint)}
.p1-ho .p1-ok{flex:none;font-size:12px;font-weight:800;color:#2dd4a4}
@media (max-width:560px){ .p1-ho .p1-row{flex-wrap:wrap} .p1-ho select{max-width:none;width:100%} }`;
  document.head.appendChild(st);
}
async function openHandover(tid, day){
  const t = (TA.teachers || []).find(x => x.id === tid); if(!t) return;
  if(!TA.loaded){ try{ await A.taLoad(); }catch(x){} }
  HO.tid = tid; HO.day = day || todayIST(); HO.pick = {}; HO.batchesErr = "";
  const plans = (TA.plans || []).filter(p => p.teacherId === tid && A.planRunning(p, HO.day));
  let batches = [];
  try{
    const g = await mqAdminFn("batt_a", { action: "grid" });
    if(g && g.result === "success") batches = (g.batches || []).filter(b => b.teacherId === tid);
    else HO.batchesErr = (g && g.error) || "";
  }catch(x){ HO.batchesErr = "Could not read the batches"; }
  HO.rows = plans.map(p => ({ key: "c:" + p.id, kind: "c", id: p.id, name: sName(p.studentId), sub: [p.course, (p.days || []).join(" "), p.time ? formatTime(p.time) : ""].filter(Boolean).join(" · ") }))
    .concat(batches.map(b => ({ key: "b:" + b.batchId, kind: "b", id: b.batchId, name: b.batchId + (b.name ? " · " + b.name : ""), sub: [(b.days || []).join(" "), b.time ? formatTime(b.time) : "", "Batch"].filter(Boolean).join(" · ") })));
  if(!HO.rows.length) return;                 /* nothing to hand over */
  ensureHo();
  $("p1HoT").innerHTML = 'Give <span class="accent">' + esc(t.name.split(" ")[0]) + '’s</span> classes a new teacher';
  $("p1HoS").textContent = t.name + " is inactive" + (t.inactiveAt ? " from " + fmt(t.inactiveAt) : "") + ". " + HO.rows.length + " running class" + (HO.rows.length === 1 ? "" : "es") + " still have this teacher.";
  paintHo();
  openModal("p1Ho");
}
function paintHo(){
  const box = $("p1HoB"); if(!box) return;
  const ts = teachersOn(HO.tid);
  const opts = (k, cur) => '<option value="">Leave for now</option>' + ts.map(t => `<option value="${esc(t.id)}"${cur === t.id ? " selected" : ""}>${esc(t.name)} · ${esc(t.id)}</option>`).join("");
  const row = r => `<div class="p1-row${r.done ? " done" : ""}"><span class="p1-av${r.kind === "b" ? " b" : ""}">${r.kind === "b" ? "B" : esc(initials(r.name))}</span>
      <span class="p1-mid"><b>${esc(r.name)}</b><small>${esc(r.sub)}</small></span>
      ${r.done ? `<span class="p1-ok">✓ ${esc(r.done)}</span>` : `<select data-p1k="${esc(r.key)}" aria-label="New teacher for ${esc(r.name)}">${opts(r.key, HO.pick[r.key] || "")}</select>`}</div>`;
  const cls = HO.rows.filter(r => r.kind === "c"), bat = HO.rows.filter(r => r.kind === "b");
  const n = HO.rows.filter(r => !r.done && HO.pick[r.key]).length;
  box.innerHTML = `<div class="p1-top"><div class="field"><label for="p1HoDay">New teacher from</label><input type="date" id="p1HoDay" value="${esc(HO.day)}" /></div>
      <div class="p1-quick"><button type="button" class="btn-outline sm" data-p1="all" data-v="">All: leave for now</button></div></div>
    ${cls.length ? `<div class="p1-h">Students · ${cls.length}</div>${cls.map(row).join("")}` : ""}
    ${bat.length ? `<div class="p1-h">Batches · ${bat.length}</div>${bat.map(row).join("")}` : ""}
    ${HO.batchesErr ? `<p class="p1-note">Batches could not be read (${esc(HO.batchesErr)}) — change a batch's teacher in the batch itself.</p>` : ""}
    <p class="p1-note">A class left for now shows “Teacher being arranged” on the student's sheet; the attendance stops marks under ${esc(((TA.teachers || []).find(x => x.id === HO.tid) || {}).name || "this teacher")} after the inactive day. You can give a teacher later from the class list (No teacher) or from here again.</p>`;
  const go = $("p1HoGo"); if(go){ go.textContent = HO.busy ? "Saving…" : n ? "Save " + n + " new teacher" + (n === 1 ? "" : "s") : "Done"; go.disabled = HO.busy; }
}
async function saveHo(btn){
  const todo = HO.rows.filter(r => !r.done && HO.pick[r.key]);
  if(!todo.length){ closeModal("p1Ho"); return; }
  if(!/^\d{4}-\d{2}-\d{2}$/.test(HO.day)){ toast("Choose the day", true); return; }
  HO.busy = true; paintHo();
  let ok = 0; const bad = [];
  for(const r of todo){
    const tid = HO.pick[r.key];
    let out = null;
    try{
      out = r.kind === "c" ? await mqAdminFn("class_teacher", { planId: r.id, teacherId: tid, from: HO.day })
                           : await mqAdminFn("admin", { action: "batch_save", batchId: r.id, teacherId: tid });
    }catch(x){ out = null; }
    if(out && out.result === "success"){ ok++; r.done = (((TA.teachers || []).find(t => t.id === tid) || {}).name || tid).split(" ")[0] + " from " + fmt(HO.day); }
    else bad.push(r.name + ": " + ((out && out.error) || "not saved"));
  }
  HO.busy = false;
  try{ await A.reloadAs(); }catch(x){}
  try{ A.clsAfterLoad(); }catch(x){}
  if(typeof currentWs === "function" && currentWs() === "teachers"){ const root = $("wsTeachers"); if(root) root._html = ""; try{ A.paintWorkspace(); }catch(x){} }
  paintHo();
  if(bad.length) toast(ok + " saved · " + bad.length + " not saved — " + bad[0], true);
  else { toast(ok + " class" + (ok === 1 ? "" : "es") + " moved to the new teacher" + (ok === 1 ? "" : "s")); if(HO.rows.every(r => r.done || !HO.pick[r.key])) setTimeout(() => closeModal("p1Ho"), 700); }
}
window.MQ_TEACHER_HANDOVER = (tid, day) => openHandover(String(tid || "").toUpperCase(), day);

/* ---------------- 4 · HOLIDAYS ---------------- */
const HD = { list: [], today: "", edit: null, q: "", batches: null, busy: false };
function ensureHd(){
  if($("p1Hd")) return;
  const d = document.createElement("div"); d.className = "modal-backdrop sa-back"; d.id = "p1Hd";
  d.innerHTML = `<div class="modal sa-m sa-wide p1-ho p1-hd" role="dialog" aria-modal="true" aria-labelledby="p1HdT"><span class="nc-grab" aria-hidden="true"></span>
    <div class="modal-head"><h3 id="p1HdT">Holi<span class="accent">days</span></h3><p>A holiday stops every class that day — students and batches — except the ones you keep.</p></div>
    <div class="modal-body" id="p1HdB"></div>
    <div class="modal-foot" id="p1HdF"></div></div>`;
  document.body.appendChild(d);
  d.addEventListener("click", ev => {
    if(ev.target === d){ closeModal("p1Hd"); return; }
    const b = ev.target.closest("[data-p1h]"); if(!b) return;
    const a = b.dataset.p1h, id = b.dataset.id || "";
    if(a === "close") closeModal("p1Hd");
    else if(a === "new"){ HD.edit = { id: "", name: "", from: HD.today, to: HD.today, except: [] }; paintHd(); }
    else if(a === "edit"){ const h = HD.list.find(x => x.id === id); if(h){ HD.edit = Object.assign({}, h, { except: (h.except || []).slice() }); paintHd(); } }
    else if(a === "back"){ HD.edit = null; paintHd(); }
    else if(a === "save") saveHd();
    else if(a === "del") delHd(id);
    else if(a === "allrun"){ const on = b.dataset.v === "1"; keepables().forEach(k => { const i = HD.edit.except.indexOf(k.id); if(on && i < 0) HD.edit.except.push(k.id); if(!on && i >= 0) HD.edit.except.splice(i, 1); }); paintHd(); }
  });
  d.addEventListener("change", ev => {
    const el = ev.target; if(!HD.edit) return;
    if(el.dataset && el.dataset.keep){ const i = HD.edit.except.indexOf(el.dataset.keep); if(el.checked && i < 0) HD.edit.except.push(el.dataset.keep); if(!el.checked && i >= 0) HD.edit.except.splice(i, 1); paintKeepCount(); }
    if(el.id === "p1HdFrom"){ HD.edit.from = el.value; if(!HD.edit.to || HD.edit.to < el.value) { HD.edit.to = el.value; const t = $("p1HdTo"); if(t) t.value = el.value; } }
    if(el.id === "p1HdTo") HD.edit.to = el.value;
  });
  d.addEventListener("input", ev => {
    const el = ev.target; if(!HD.edit) return;
    if(el.id === "p1HdName") HD.edit.name = el.value;
    if(el.id === "p1HdQ"){ HD.q = el.value; const l = $("p1HdKeep"); if(l) l.innerHTML = keepHtml(); }
  });
  const st = document.createElement("style");
  st.textContent = `.p1-hd .p1-hrow{display:flex;align-items:center;gap:12px;padding:12px;margin-bottom:7px;border-radius:14px;background:rgba(255,255,255,.035);border:1px solid rgba(250,246,238,.1)}
.p1-hd .p1-hrow.past{opacity:.6}.p1-hd .p1-cal{flex:none;width:46px;height:50px;border-radius:12px;display:grid;place-items:center;align-content:center;gap:1px;background:rgba(228,201,135,.12);border:1px solid rgba(228,201,135,.3)}
.p1-hd .p1-cal b{font-size:17px;line-height:1;color:var(--gold-light,#e4c987)}.p1-hd .p1-cal small{font-size:10px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--cream-faint)}
.p1-hd .p1-keep{max-height:44vh;overflow:auto;border-radius:14px;border:1px solid rgba(250,246,238,.1);padding:4px 10px;background:rgba(0,0,0,.15)}
.p1-hd .p1-keep label{display:flex;align-items:center;gap:10px;padding:9px 2px;border-bottom:1px solid rgba(250,246,238,.06);font-size:13.5px;cursor:pointer}
.p1-hd .p1-keep label:last-child{border-bottom:0}.p1-hd .p1-keep input{width:19px;height:19px;accent-color:#c9a961;flex:none}
.p1-hd .p1-keep small{display:block;font-size:11.5px;color:var(--cream-faint)}.p1-hd .p1-two{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.p1-hd .p1-kh{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:14px 2px 8px}.p1-hd .p1-kh b{font-size:13px}
.p1-hd .p1-two .field{min-width:0}.p1-hd .p1-two input{width:100%;min-width:0;box-sizing:border-box}
.p1-hd #p1HdQ{width:100%;box-sizing:border-box;min-height:42px;padding:0 13px;border-radius:12px;background:rgba(0,0,0,.25);color:var(--cream);border:1px solid rgba(250,246,238,.18);font:inherit;font-size:14px;outline:none}
.p1-hd #p1HdQ:focus{border-color:rgba(228,201,135,.6)}.p1-hd #p1HdQ::placeholder{color:var(--cream-faint)}`;
  document.head.appendChild(st);
}
async function openHd(){
  ensureHd(); HD.edit = null; HD.q = "";
  $("p1HdB").innerHTML = '<div class="loading"><div class="loading-spin"></div></div>'; $("p1HdF").innerHTML = "";
  openModal("p1Hd");
  await loadHd();
  paintHd();
  if(HD.batches === null){
    try{ const g = await mqAdminFn("batt_a", { action: "grid" }); HD.batches = g && g.result === "success" ? (g.batches || []) : []; }catch(x){ HD.batches = []; }
    if(HD.edit) paintHd();
  }
}
async function loadHd(){
  const out = await mqAdminFn("holiday_a", { action: "list" }).catch(() => null);
  if(out && out.result === "success"){ HD.list = out.holidays || []; HD.today = out.today || todayIST(); }
  else { HD.list = []; HD.today = todayIST(); if(out && out.error) toast(out.error, true); }
}
function keepables(){
  const run = (TA.plans || []).filter(p => (p.status || "Active") === "Active" || (p.endDate && p.endDate >= (HD.edit ? HD.edit.from : todayIST())));
  return run.map(p => ({ id: p.id, name: sName(p.studentId), sub: [p.course, ((TA.teachers || []).find(t => t.id === p.teacherId) || {}).name].filter(Boolean).join(" · ") }))
    .sort((a, b) => a.name.localeCompare(b.name))
    .concat((HD.batches || []).map(b => ({ id: b.batchId, name: b.batchId + (b.name ? " · " + b.name : ""), sub: "Batch" + (b.teacherName ? " · " + b.teacherName : ""), batch: true })));
}
function keepHtml(){
  const q = HD.q.trim().toLowerCase();
  const list = keepables().filter(k => !q || (k.name + " " + k.sub + " " + k.id).toLowerCase().indexOf(q) >= 0);
  if(!list.length) return '<p class="p1-note">' + (q ? "Nothing matches." : "No running classes.") + "</p>";
  return list.map(k => `<label><input type="checkbox" data-keep="${esc(k.id)}"${HD.edit.except.indexOf(k.id) >= 0 ? " checked" : ""} /><span><b>${esc(k.name)}</b><small>${esc(k.sub)}</small></span></label>`).join("")
    + (HD.batches === null ? '<p class="p1-note">Loading the batches…</p>' : "");
}
function paintKeepCount(){ const c = $("p1HdKc"); if(c) c.textContent = HD.edit.except.length ? HD.edit.except.length + " still have class" : "Every class is off"; }
function paintHd(){
  const box = $("p1HdB"), ft = $("p1HdF"); if(!box) return;
  if(HD.edit){
    const h = HD.edit;
    box.innerHTML = `<div class="field"><label for="p1HdName">Name</label><input id="p1HdName" value="${esc(h.name)}" placeholder="Eid holiday, mid-term break…" maxlength="60" autocomplete="off" /></div>
      <div class="p1-two" style="margin-top:10px"><div class="field"><label for="p1HdFrom">First day</label><input type="date" id="p1HdFrom" value="${esc(h.from)}" /></div>
        <div class="field"><label for="p1HdTo">Last day</label><input type="date" id="p1HdTo" value="${esc(h.to)}" /></div></div>
      <div class="p1-kh"><b>Still has class <small class="dim" id="p1HdKc"></small></b><span><button type="button" class="btn-ghost sm" data-p1h="allrun" data-v="0">None</button></span></div>
      <input type="search" id="p1HdQ" placeholder="Find a student or batch" value="${esc(HD.q)}" autocomplete="off" style="width:100%;margin-bottom:8px" />
      <div class="p1-keep" id="p1HdKeep">${keepHtml()}</div>
      <p class="p1-note">Ticked ones keep their class on these days; every other class — students and batches — is off.</p>`;
    paintKeepCount();
    ft.innerHTML = `<button class="btn-ghost" data-p1h="back">Back</button>${h.id ? `<button class="btn-ghost" data-p1h="del" data-id="${esc(h.id)}" style="color:#ffaaa5">Remove</button>` : ""}<button class="btn-solid" data-p1h="save"${HD.busy ? " disabled" : ""}>${HD.busy ? "Saving…" : "Save holiday"}</button>`;
    return;
  }
  const t = HD.today, list = HD.list.slice().sort((a, b) => (a.to < t) - (b.to < t) || (a.to < t ? b.from.localeCompare(a.from) : a.from.localeCompare(b.from)));
  box.innerHTML = list.length ? list.map(h => { const d = new Date(h.from + "T00:00:00Z");
      return `<button type="button" class="p1-hrow${h.to < t ? " past" : ""}" data-p1h="edit" data-id="${esc(h.id)}" style="width:100%;text-align:left;color:inherit;font:inherit;cursor:pointer">
        <span class="p1-cal"><b>${d.getUTCDate()}</b><small>${MON[d.getUTCMonth()]}</small></span>
        <span class="p1-mid"><b>${esc(h.name)}</b><small>${esc(fmt(h.from) + (h.to !== h.from ? " – " + fmt(h.to) : ""))}${(h.except || []).length ? " · " + h.except.length + " still have class" : " · every class off"}</small></span><span aria-hidden="true">›</span></button>`; }).join("")
    : '<div class="ta-empty">No holidays yet.</div>';
  ft.innerHTML = '<button class="btn-ghost" data-p1h="close">Close</button><button class="btn-solid" data-p1h="new">＋ Add holiday</button>';
}
async function saveHd(){
  const h = HD.edit; if(!h || HD.busy) return;
  HD.busy = true; paintHd();
  const out = await mqAdminFn("holiday_a", { action: "save", id: h.id, name: h.name, from: h.from, to: h.to, except: h.except }).catch(() => null);
  HD.busy = false;
  if(!(out && out.result === "success")){ paintHd(); toast((out && out.error) || "Not saved", true); return; }
  toast((h.name || "Holiday") + " saved");
  HD.edit = null; await loadHd(); paintHd(); afterHd();
}
async function delHd(id){
  if(!confirm("Remove this holiday? The classes go back to normal on those days.")) return;
  const out = await mqAdminFn("holiday_a", { action: "remove", id: id }).catch(() => null);
  if(!(out && out.result === "success")){ toast((out && out.error) || "Not removed", true); return; }
  toast("Holiday removed"); HD.edit = null; await loadHd(); paintHd(); afterHd();
}
/* the admin page's own copy (cover tool, who is free) and an open attendance follow */
function afterHd(){
  TA.holidays = HD.list.map(h => ({ id: h.id, name: h.name, from: h.from, to: h.to, except: h.except }));
  try{ A.attQuiet("refresh"); }catch(x){}
}
/* Settings → a Holidays row (the Settings sheet is csettings.v2.js; this adds one row, nothing else changes) */
(function addRow(){
  const tryAdd = () => {
    const body = $("csBody"); if(!body || $("p1HolRow")) return;
    const last = body.querySelector("section.cs-sec:last-of-type"); if(!last) return;
    const sec = document.createElement("section"); sec.className = "cs-sec"; sec.id = "p1HolRow";
    sec.innerHTML = '<h4>Holidays</h4><button type="button" class="cs-link" data-p1hol="1"><span>Holidays<small>Days off for every class — keep some classes running if needed</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>';
    body.insertBefore(sec, last);
  };
  new MutationObserver(tryAdd).observe(document.body, { childList: true, subtree: true });
  document.addEventListener("click", ev => { if(ev.target.closest && ev.target.closest("[data-p1hol]")) openHd(); });
})();
window.MQ_HOLIDAYS = openHd;

/* ---------------- 3 · classes still under an inactive teacher (made inactive before this) ---------------- */
function orphanCheck(){
  const off = (TA.teachers || []).filter(t => (t.status || "Active") !== "Active");
  const left = off.map(t => ({ t: t, n: (TA.plans || []).filter(p => p.teacherId === t.id && A.planRunning(p, todayIST())).length })).filter(x => x.n);
  if(!left.length) return;
  const n = left.reduce((a, x) => a + x.n, 0), first = left[0];
  try{ if(sessionStorage.getItem("p1_orphan_" + todayIST()) === String(n)) return; sessionStorage.setItem("p1_orphan_" + todayIST(), String(n)); }catch(x){}
  A.snack(n + " running class" + (n === 1 ? "" : "es") + " still " + (n === 1 ? "has" : "have") + " an inactive teacher (" + left.map(x => x.t.name.split(" ")[0]).join(", ") + ").",
    [["Give new teachers", () => openHandover(first.t.id, first.t.inactiveAt || todayIST())]]);
}
(function wait(i){ if(TA.loaded && (TA.teachers || []).length) setTimeout(orphanCheck, 1200); else if(i < 120) setTimeout(() => wait(i + 1), 500); })(0);
})();
