/* =================================================================
   csettings.v3.js (v3, 2026-12-30: no student sign-in switch — it is always on) — SETTINGS on the Demo admin class sheet (2026-12-11). Demo only (clsdemo_).
   v2: TEACHER PAGE — WhatsApp on the teacher page is off unless switched on here:
     · Invite on WhatsApp (the "On WhatsApp" / "Both" invite, individual and batch)
     · Share a Qur'an passage on WhatsApp
     · the office's WhatsApp number — where leave requests and "Contact office" go
     The academy's WhatsApp group is the admin, the help desk and the students — never the teacher.
     Server: clsdemo-tsettings-v1.sql (clsdemo_csettings + clsdemo_tcfg for the teacher page).
   v1 (2026-12-09):
   The ☰ menu → Settings opens this sheet (the older Attendance-link / teacher-page settings are one
   row inside it):
   · NEW CLASS SHEETS — chat on/off and student sign-in on/off from the first day, the calendar days
     and the class minutes the + New class form starts with (newclass.v8.js reads window.MQ_CSET).
   · STUDENTS ON HOLD — a paused student, or one whose calendar / access ended: their messages reach the
     admin only (the teacher does not see them; the student sees them as sent).
   Server: clsdemo_csettings(p) — clsdemo-phase-c.sql. Load after teachers-admin and focus (uses its styles).
   PUBLISHED FILES ARE IMMUTABLE — create csettings.v4.js to change this.
   ================================================================= */
(function(){
"use strict";
if(String(window.MQ_SUPABASE_PREFIX || "").trim() !== "clsdemo_") return;
const $ = id => document.getElementById(id);
const esc = s => (typeof escapeHtml === "function" ? escapeHtml(s == null ? "" : String(s)) : String(s == null ? "" : s));
const DEF = { chat: false, signin: false, calDays: 36, minutes: 45, heldChat: true, waInvite: false, waShare: false, officeWa: "917025070415" };
const MINS = [30, 40, 45, 50, 60];
const CS = window.MQ_CSET = { v: Object.assign({}, DEF), loaded: false, missing: false, ready: null };
let E = null, busy = false, touched = false;
const KEYS = Object.keys(DEF);

function load(){
  if(CS.ready) return CS.ready;
  CS.ready = mqAdminFn("csettings", { action: "get" }).then(o => {
    if(o && o.result === "success" && o.v){ CS.v = Object.assign({}, DEF, o.v); CS.loaded = true; }
    else if(o && o.missing) CS.missing = true;
    return CS.v;
  }).catch(() => { CS.ready = null; return CS.v; });
  return CS.ready;
}
CS.load = load;

function ensure(){
  if($("csModal")) return;
  const d = document.createElement("div");
  d.className = "modal-backdrop sheet-backdrop fs-back"; d.id = "csModal";
  d.innerHTML = `<div class="modal fs-sheet cs-sheet" role="dialog" aria-modal="true" aria-labelledby="csT">
    <div class="sheet-grab" aria-hidden="true"></div>
    <div class="fs-head"><span class="fs-ht"><b id="csT">Settings</b><small>Demo admin class sheet</small></span>
      <button type="button" class="fs-ib" data-cs="close" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="fs-body" id="csBody"></div>
    <div class="fs-foot" id="csFoot"><button type="button" class="btn-ghost" data-cs="close">Cancel</button><button type="button" class="btn-solid" data-cs="save" id="csSave" disabled>Save</button></div>
  </div>`;
  document.body.appendChild(d);
  d.addEventListener("click", onClick);
  d.addEventListener("input", onInput);
  if(typeof sheetDrag === "function") sheetDrag([d.querySelector(".sheet-grab"), d.querySelector(".fs-head")], d.querySelector(".fs-sheet"), () => close());
  const st = document.createElement("style"); st.id = "csCss";
  st.textContent = `
.cs-sec{margin:4px 0 14px}
.cs-sec > h4{margin:6px 2px 8px;font:800 11.5px/1 'Manrope',sans-serif;letter-spacing:.6px;text-transform:uppercase;color:var(--cream-faint)}
.cs-sec .fs-card{padding:4px 14px}
.cs-sec .fs-sw{padding:12px 0;border-bottom:1px solid rgba(250,246,238,.07)}
.cs-sec .fs-sw:last-child{border-bottom:0}
.cs-row{padding:12px 0;border-bottom:1px solid rgba(250,246,238,.07)}
.cs-row:last-child{border-bottom:0}
.cs-row > b{display:block;font-size:14px;margin-bottom:8px}
.cs-chips{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.cs-chips button{min-height:36px;padding:0 12px;border-radius:10px;border:1px solid rgba(250,246,238,.14);background:none;color:var(--cream-dim);font:700 12.5px/1 'Manrope',sans-serif;cursor:pointer;transition:transform .12s}
.cs-chips button.on{background:var(--cream);color:#06281c;border-color:var(--cream)}
.cs-chips button:active{transform:scale(.95)}
.cs-chips input{width:78px;min-height:36px;border-radius:10px;padding:0 10px;outline:none;border:1px solid rgba(250,246,238,.14);background:#03190f;color:var(--cream);font:700 16px/1 'Manrope',sans-serif}
.cs-tel{width:100%;min-height:44px;border-radius:12px;padding:0 12px;outline:none;border:1px solid rgba(250,246,238,.14);background:#03190f;color:var(--cream);font:700 16px/1 'Manrope',sans-serif;letter-spacing:.4px}
.cs-tel:focus{border-color:var(--gold);box-shadow:0 0 0 3px rgba(201,169,110,.14)}
.cs-tel.bad{border-color:#e07a6a}
.cs-chips input:focus{border-color:var(--gold);box-shadow:0 0 0 3px rgba(201,169,110,.14)}
.cs-note{margin:8px 2px 0;font-size:12.5px;line-height:1.5;color:var(--cream-faint)}
.cs-link{display:flex;align-items:center;justify-content:space-between;width:100%;padding:14px;border-radius:14px;cursor:pointer;text-align:left;
  border:1px solid rgba(250,246,238,.1);background:rgba(250,246,238,.03);color:var(--cream);font:700 14px/1.3 'Manrope',sans-serif;transition:transform .12s}
.cs-link small{display:block;font-weight:600;font-size:12px;color:var(--cream-faint);margin-top:3px}
.cs-link:active{transform:scale(.98)}
.cs-link svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;flex:none}`;
  document.head.appendChild(st);
}
function sw(k, title, sub){
  return `<div class="fs-sw"><span><b>${esc(title)}</b><small>${esc(sub)}</small></span>
    <button type="button" role="switch" class="fs-switch${E[k] ? " on" : ""}" data-cs="sw" data-v="${k}" aria-checked="${!!E[k]}" aria-label="${esc(title)}"><i></i></button></div>`;
}
function paint(){
  const days = [30, 36, 40];
  $("csBody").innerHTML = `
    ${CS.missing ? `<div class="fs-note">Run <b>clsdemo-phase-c.sql</b> in Supabase first — until then these settings are not saved.</div>` : ""}
    <section class="cs-sec"><h4>New class sheets</h4><div class="fs-card">
      ${sw("chat", "Chat on", "Teacher and student can message from the first day")}
      <div class="cs-row"><b>🔒 Student sign-in</b><small style="opacity:.7">Always on — phone + date of birth, once per phone</small></div>
      <div class="cs-row"><b>Calendar days</b><div class="cs-chips" role="group" aria-label="Calendar days">${days.map(n => `<button type="button" data-cs="cal" data-v="${n}"${+E.calDays === n ? ' class="on"' : ""}>${n} days</button>`).join("")}
        <input type="number" min="1" max="40" inputmode="numeric" id="csCal" value="${esc(E.calDays)}" aria-label="Calendar days (1 to 40)" /></div></div>
      <div class="cs-row"><b>Class minutes</b><div class="cs-chips" role="group" aria-label="Class minutes">${MINS.map(n => `<button type="button" data-cs="min" data-v="${n}"${+E.minutes === n ? ' class="on"' : ""}>${n} min</button>`).join("")}</div></div>
    </div><p class="cs-note">Used by <b>+ New class</b>. A class sheet that is already there keeps its own switches (Class tab → Access).</p></section>
    <section class="cs-sec"><h4>Students on hold</h4><div class="fs-card">
      ${sw("heldChat", "Messages to the admin only", "Paused, or the calendar ended: the student sees the message as sent, the teacher does not see it")}
    </div><p class="cs-note">A paused student, or one whose calendar ended, can still open the class sheet — study material, messages — with no join link. An <b>inactive</b> class sheet does not open for the student.</p></section>
    <section class="cs-sec"><h4>Teacher page</h4><div class="fs-card">
      ${sw("waInvite", "Invite on WhatsApp", "\u201COn WhatsApp\u201D and \u201CBoth\u201D in the teacher\u2019s Invite \u2014 one-to-one classes and batches")}
      ${sw("waShare", "Share Qur\u2019an on WhatsApp", "The \u201CShare on WhatsApp\u201D button under a Qur\u2019an passage")}
      <div class="cs-row"><b>Office WhatsApp number</b><input type="tel" inputmode="tel" class="cs-tel" id="csWa" value="${esc(E.officeWa)}" placeholder="917025070415" aria-label="Office WhatsApp number" />
        <p class="cs-note" style="margin:8px 0 0">Leave requests and \u201CContact office\u201D on the teacher page open WhatsApp to this number. 10 digits are taken as an Indian number.</p></div>
    </div><p class="cs-note">Both switches are off by default: the academy\u2019s WhatsApp group is the admin, the help desk and the students \u2014 not the teacher. Teachers invite in the chat.</p></section>
    <section class="cs-sec"><button type="button" class="cs-link" data-cs="old"><span>Attendance link and teacher page<small>The older settings</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></section>`;
  refresh();
}
function changed(){ return KEYS.some(k => String(E[k]) !== String(CS.v[k])); }
function waDigits(v){ let d = String(v || "").replace(/\D/g, ""); if(d.length === 10) d = "91" + d; return d; }
function waOk(){ const n = waDigits(E.officeWa).length; return n >= 11 && n <= 15; }
function refresh(){
  const w = $("csWa"); if(w) w.classList.toggle("bad", !waOk());
  const b = $("csSave"); if(b){ b.disabled = busy || !changed() || CS.missing || !waOk(); b.textContent = busy ? "Saving…" : "Save"; }
}
async function open(){
  ensure();
  E = Object.assign({}, CS.v); touched = false;
  paint();
  openModal("csModal");
  await load();
  if(!touched){ E = Object.assign({}, CS.v); paint(); }   /* the server's values, unless the admin already changed something */
}
function close(){ closeModal("csModal"); }
function onClick(ev){
  const d = $("csModal");
  if(ev.target === d){ close(); return; }
  const b = ev.target.closest("[data-cs]"); if(!b || b.disabled) return;
  const a = b.dataset.cs, v = b.dataset.v;
  if(a === "close"){ close(); return; }
  if(a === "save"){ save(); return; }
  if(a === "old"){ close(); setTimeout(openOld, 200); return; }
  if(a === "sw"){ E[v] = !E[v]; touched = true; b.classList.toggle("on", E[v]); b.setAttribute("aria-checked", E[v]); refresh(); return; }
  if(a === "cal"){ E.calDays = +v; touched = true; $("csCal").value = v; b.parentNode.querySelectorAll('[data-cs="cal"]').forEach(x => x.classList.toggle("on", x === b)); refresh(); return; }
  if(a === "min"){ E.minutes = +v; touched = true; b.parentNode.querySelectorAll('[data-cs="min"]').forEach(x => x.classList.toggle("on", x === b)); refresh(); return; }
}
function onInput(ev){
  if(ev.target && ev.target.id === "csWa"){ E.officeWa = ev.target.value.trim(); touched = true; refresh(); return; }
  if(ev.target && ev.target.id === "csCal"){
    const n = Math.round(+ev.target.value) || 0;
    if(n >= 1 && n <= 40){ E.calDays = n; touched = true; }
    document.querySelectorAll('#csBody [data-cs="cal"]').forEach(x => x.classList.toggle("on", +x.dataset.v === n));
    refresh();
  }
}
async function save(){
  if(busy) return;
  const v = { chat: !!E.chat, signin: true, heldChat: !!E.heldChat, calDays: String(E.calDays), minutes: String(E.minutes),
              waInvite: !!E.waInvite, waShare: !!E.waShare, officeWa: waDigits(E.officeWa) };
  busy = true; refresh();
  try{
    const o = await mqAdminFn("csettings", { action: "set", v: v });
    if(!o || o.result !== "success") throw new Error(o && o.missing ? "Run clsdemo-phase-c.sql in Supabase first" : (o && o.error) || "Not saved");
    CS.v = Object.assign({}, DEF, o.v); CS.loaded = true;
    close();
    if(typeof toast === "function") toast("Settings saved");
  }catch(err){ if(typeof toast === "function") toast(String(err && err.message || err), true); }
  finally{ busy = false; refresh(); }
}
/* the older settings (attendance link, teacher page) — teachers-admin's own handler */
function openOld(){ const b = $("settingsBtn"); if(!b) return; b._csPass = true; b.click(); b._csPass = false; }

const btn = $("settingsBtn");
if(btn){
  btn.addEventListener("click", ev => {
    if(btn._csPass) return;
    ev.stopImmediatePropagation(); ev.preventDefault();
    if(typeof closeMenu === "function") try{ closeMenu(); }catch(x){}
    open();
  }, true);
  const sm = btn.querySelector(".mi-txt small"); if(sm) sm.textContent = "New class sheets, chat, sign-in, teacher page";
}
/* the defaults are wanted by + New class: read them once the admin is in */
const av = $("adminView");
function check(){ if(av && av.classList.contains("show")) load(); }
if(av){ new MutationObserver(check).observe(av, { attributes: true, attributeFilter: ["class"] }); check(); }
})();
