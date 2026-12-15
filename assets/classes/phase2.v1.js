/* phase2.v1.js — DEMO ADMIN CLASS SHEET (/portal/demo/classes/), 2026-12-15. Needs clsdemo-phase2-v1.sql.
   Loaded after phase1.v1.js.
   · EXTRA MEETING (A6): a student's sheet → ⋯ → "Extra meeting link". Paste a Meet link (made for that day),
     the day and the time, and it goes into that class's chat as a class invite — the student's Join opens that
     link. "Hide from <teacher>" (on by default) keeps it out of the class teacher's chat, so on a day another
     person takes the class, the class's own teacher does not get the room. It is for one use; nothing else changes.
     The class chat must be on.
   PUBLISHED FILES ARE IMMUTABLE — create phase2.v2.js to change this. */
(function(){
"use strict";
if(String(window.MQ_SUPABASE_PREFIX || "").trim() !== "clsdemo_") return;
const A = window.TA_API; if(!A) return;
const TA = A.TA;
const $ = id => document.getElementById(id);
const esc = s => escapeHtml(s == null ? "" : String(s));
const todayIST = () => (typeof istTodayISO === "function" ? istTodayISO() : new Date(Date.now() + 330 * 6e4).toISOString().slice(0, 10));
const XM = { planId: "", busy: false };

/* the class of the open student sheet: its header says "MQ4157 · Course" */
function curPlan(){
  const sm = document.querySelector("#fsHead .fs-ht small"); if(!sm) return null;
  const parts = String(sm.textContent || "").split("·").map(x => x.trim()), sid = (parts[0] || "").toUpperCase(), course = parts[1] || "";
  if(!sid) return null;
  const ps = (TA.plans || []).filter(p => String(p.studentId || "").toUpperCase() === sid && A.planRunning(p, A.today()));
  return ps.find(p => A.sameCourse(p.course, course)) || ps[0] || null;
}
/* ⋯ menu of the student sheet: one more row */
new MutationObserver(() => {
  const m = $("fsMenu"); if(!m || m.hidden || m.querySelector("[data-p2xm]")) return;
  const sep = m.querySelector(".fs-sep"); if(!sep) return;
  const b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "menuitem"); b.dataset.p2xm = "1"; b.dataset.fs = "p2xm"; b.textContent = "Extra meeting link";
  m.insertBefore(b, sep);
}).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-p2xm]"); if(!b) return;
  setTimeout(openXm, 0);          /* focus.v5 closes its menu itself (data-fs="p2xm" is an action it ignores) */
}, true);

function ensureXm(){
  if($("p2Xm")) return;
  const d = document.createElement("div"); d.className = "modal-backdrop sa-back"; d.id = "p2Xm";
  d.innerHTML = `<div class="modal sa-m p2-xm" role="dialog" aria-modal="true" aria-labelledby="p2XmT"><span class="nc-grab" aria-hidden="true"></span>
    <div class="modal-head"><h3 id="p2XmT">Extra <span class="accent">meeting</span></h3><p id="p2XmS"></p></div>
    <div class="modal-body" id="p2XmB"></div>
    <div class="modal-foot"><button class="btn-ghost" data-p2="close">Cancel</button><button class="btn-solid" data-p2="send" id="p2XmGo">Send invite</button></div></div>`;
  document.body.appendChild(d);
  d.addEventListener("click", ev => {
    if(ev.target === d){ closeModal("p2Xm"); return; }
    const b = ev.target.closest("[data-p2]"); if(!b) return;
    if(b.dataset.p2 === "close") closeModal("p2Xm");
    else if(b.dataset.p2 === "send") sendXm();
  });
  const st = document.createElement("style");
  st.textContent = `.p2-xm .p2-two{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}.p2-xm .p2-two .field{min-width:0}.p2-xm .p2-two input{width:100%;min-width:0;box-sizing:border-box}
.p2-xm .p2-chk{display:flex;align-items:flex-start;gap:10px;margin-top:14px;padding:11px 12px;border-radius:13px;background:rgba(255,255,255,.035);border:1px solid rgba(250,246,238,.1);font-size:13.5px;cursor:pointer}
.p2-xm .p2-chk input{width:19px;height:19px;accent-color:#c9a961;flex:none;margin-top:1px}.p2-xm .p2-chk small{display:block;margin-top:2px;font-size:12px;color:var(--cream-faint)}
.p2-xm .p2-note{margin:12px 2px 0;font-size:12px;line-height:1.45;color:var(--cream-faint)}`;
  document.head.appendChild(st);
}
function planTimeOn(p, ds){
  try{ if(window.MQTimes && MQTimes.on) return MQTimes.on(p, ds) || p.time || ""; }catch(x){}
  return p.time || "";
}
function openXm(){
  const p = curPlan();
  if(!p){ toast("This sheet has no running class", true); return; }
  const it = window.MQChat3 && MQChat3.items ? MQChat3.items().find(x => x.k === "class" && x.ref === p.id && x.on) : null;
  if(!it){ toast("Turn this class's chat on first (Class → Chat), then send the extra meeting.", true); return; }
  XM.planId = p.id;
  ensureXm();
  const t = (TA.teachers || []).find(x => x.id === p.teacherId), st = TA.students[p.studentId] || {};
  $("p2XmS").textContent = "Goes into " + (st.name || p.studentId) + "'s class chat as an invite. The student's Join opens this link.";
  const ds = todayIST();
  $("p2XmB").innerHTML = `<div class="field"><label for="p2XmL">Meeting link</label><input id="p2XmL" placeholder="https://meet.google.com/…" inputmode="url" autocomplete="off" /></div>
    <div class="p2-two"><div class="field"><label for="p2XmD">Day</label><input type="date" id="p2XmD" value="${esc(ds)}" /></div>
      <div class="field"><label for="p2XmTm">Time</label><input type="time" id="p2XmTm" value="${esc(String(planTimeOn(p, ds) || "").slice(0, 5))}" /></div></div>
    <div class="field" style="margin-top:10px"><label for="p2XmN">Note <small class="dim">(optional)</small></label><input id="p2XmN" maxlength="200" placeholder="Today's class is with Ustad …" autocomplete="off" /></div>
    ${t ? `<label class="p2-chk"><input type="checkbox" id="p2XmNt" checked /><span>Hide from ${esc(t.name.split(" ")[0])}<small>${esc(t.name)} does not see this invite or its link in the chat.</small></span></label>` : ""}
    <p class="p2-note">For one meeting. The usual class link stays as it is.</p>`;
  $("p2XmGo").disabled = false; $("p2XmGo").textContent = "Send invite";
  openModal("p2Xm");
  setTimeout(() => { const l = $("p2XmL"); if(l) l.focus(); }, 250);
}
async function sendXm(){
  if(XM.busy) return;
  const link = String($("p2XmL").value || "").trim(), ds = $("p2XmD").value, tm = $("p2XmTm").value, note = String($("p2XmN").value || "").trim();
  const nt = $("p2XmNt") ? !!$("p2XmNt").checked : false;
  if(!/^https:\/\/\S+$/i.test(link)){ toast("Paste the meeting link (it starts with https://)", true); return; }
  if(!/^\d{4}-\d{2}-\d{2}$/.test(ds)){ toast("Choose the day", true); return; }
  XM.busy = true; $("p2XmGo").disabled = true; $("p2XmGo").textContent = "Sending…";
  let ok = false;
  try{ ok = await MQChat3.sendInvite("class", XM.planId, Object.assign({ date: ds, link: link, nt: nt }, tm ? { time: tm } : {}, note ? { note: note } : {})); }catch(x){ ok = false; }
  XM.busy = false;
  if(ok === false){ $("p2XmGo").disabled = false; $("p2XmGo").textContent = "Send invite"; toast("Not sent — try again", true); return; }
  closeModal("p2Xm");
  toast(nt ? "Invite sent — the teacher does not see it" : "Invite sent");
}
window.MQ_EXTRA_MEETING = openXm;
})();
