/* parentreq.v2.js — THE STUDENT'S CLASS SHEET, demo only (/portal/demo/class/), 2026-12-17. Needs clsdemo-phase3-v1.sql.
   v2 = v1 + a CLEARER FORM: it opens with "Your class now" (teacher, course, time) filled in; three numbered steps —
     1 Why (each reason with its icon), 2 Times that suit (tap Early morning · Morning · Afternoon · Evening · Night ·
     Weekends, and/or type), 3 A note and the parent's name; a bar fills as the steps are done, and the button says
     what is still needed. The male / female teacher choice is gone (no such reason or chip; nothing is sent for it).
   ---- v1 ----
   Loaded last on the page (it wraps the page's renderTeacherRow).
   · A PARENT ASKS FOR ANOTHER TEACHER: on Overview, by the class details, a card "Would you like a different
     teacher?" opens a short form — why (time, style, language, a male / female teacher, slow progress, other),
     the teacher they would like, the times that suit, a note and their name. It reaches the office's Check list.
   · One request at a time; the card then says it was sent and when, and later that the office has handled it.
     At most three in 30 days (the server holds this too). The office's own note is never shown here.
   · In the admin's preview the card shows, but sending is for the parent.
   PUBLISHED FILES ARE IMMUTABLE — create parentreq.v3.js to change this. */
(function(){
"use strict";
if(String(window.MQ_SUPABASE_PREFIX || "").trim() !== "clsdemo_") return;
if(typeof renderTeacherRow !== "function" || typeof mqRpc !== "function") return;
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const fmtAt = v => { const d = new Date(v); return isNaN(d) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }); };
const REASONS = [["Time does not suit", "clock"], ["Teaching style", "book"], ["Language", "lang"], ["Progress is slow", "slow"], ["Other", "dots"]];   /* v2: no male / female */
const SLOTS = ["Early morning", "Morning", "Afternoon", "Evening", "Night", "Weekends"];
const ERR = { already: "A request is already open — the academy will contact you.", too_many: "You have sent three requests this month. Please contact the academy.",
  need_msg: "Please tell us a little more in the note.", bad_reason: "Choose why you would like a change.", signed_out: "Please open your class sheet again and sign in.",
  no_class: "This sheet has no class to change yet." };
const S = { items: null, busy: false, reason: "", slots: [], token: "", loaded: "" };
const tokenNow = () => (new URLSearchParams(location.search).get("t") || "").trim();
const session = t => (typeof studentSession === "function" ? studentSession(t) : "");
const isAdmin = () => { try{ return typeof mqAdminSignedIn === "function" && mqAdminSignedIn(); }catch(x){ return false; } };
const planOk = () => { try{ return !!(PLAN && PLAN.planId && !PLAN.teacherOff && (PLAN.status || "Active") !== "Stopped"); }catch(x){ return false; } };

async function call(p){
  const t = tokenNow();
  try{ return await mqRpc("preq_s", { p_token: t, p_session: session(t), p: p }); }
  catch(e){ return { result: "error", error: "offline" }; }
}
async function load(){
  const t = tokenNow(); if(!t || S.loaded === t) return; S.loaded = t;
  const r = await call({ action: "get" });
  S.items = r && r.result === "success" ? (r.items || []) : [];
  paint();
}
function open1(){ return (S.items || []).find(x => x.status === "open") || null; }
function recent(){ const x = (S.items || [])[0]; return x && x.status !== "open" && x.handledAt && (Date.now() - new Date(x.handledAt)) < 14 * 864e5 ? x : null; }

function paint(){
  let card = $("prCard");
  if(!planOk()){ if(card) card.hidden = true; return; }
  if(!card){
    const help = document.querySelector("#panel-overview .help-link"); if(!help) return;
    card = document.createElement("section"); card.id = "prCard"; card.className = "pr-card rise"; card.style.setProperty("--i", "5");
    help.parentNode.insertBefore(card, help);
  }
  card.hidden = false;
  const o = open1(), h = recent();
  if(o){
    card.className = "pr-card sent";
    card.innerHTML = `<span class="pr-ic" aria-hidden="true">${icon("check")}</span><span class="pr-tx"><b>Request sent · ${esc(fmtAt(o.at))}</b>
      <small>${esc(o.reason)}. The academy will contact you soon.</small></span>`;
    return;
  }
  card.className = "pr-card";
  card.innerHTML = `<span class="pr-glow" aria-hidden="true"></span><span class="pr-ic" aria-hidden="true">${icon("swap")}</span>
    <span class="pr-tx"><b>Would you like a different teacher?</b><small>${h ? "Your last request was handled on " + esc(fmtAt(h.handledAt)) + ". " : ""}Tell us why — the academy arranges it.</small></span>
    <button type="button" class="pr-go" data-pr="open">Request</button>`;
}
function icon(n){
  const P = { swap: '<path d="M7 7h11l-3-3M17 17H6l3 3"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 21H20"/>',
    lang: '<path d="M4 6h9M8.5 4v2M6 6c.6 3 2.7 5.4 5.5 6.5M11 6c-.8 3.6-3.4 6.4-6.5 7.5M13 20l4-9 4 9M14.4 17h5.2"/>',
    slow: '<path d="M3 17h4l3-8 4 10 3-6h4"/>', dots: '<circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/>',
    user: '<circle cx="12" cy="8.5" r="3.6"/><path d="M5 20c.8-3.8 3.6-5.6 7-5.6s6.2 1.8 7 5.6"/>', send: '<path d="M4 12l16-8-6 16-2.5-6.5z"/>' };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${P[n] || P.check}</svg>`;
}

/* the form, as a sheet from the bottom */
function ensureSheet(){
  if($("prSheet")) return;
  const d = document.createElement("div"); d.id = "prSheet"; d.className = "pr-back"; d.hidden = true;
  d.innerHTML = `<div class="pr-sheet" role="dialog" aria-modal="true" aria-labelledby="prT"><span class="pr-grab" aria-hidden="true"></span>
    <button type="button" class="pr-x" data-pr="close" aria-label="Close">${icon("x")}</button>
    <h3 id="prT">A different <span>teacher</span></h3><p class="pr-sub">Tell the academy what would suit you better.</p>
    <div class="pr-now" id="prNow"></div>
    <div class="pr-prog" aria-hidden="true"><i id="prBar"></i></div>
    <section class="pr-step" id="prS1"><div class="pr-sh"><span class="pr-num">1</span><b>Why would you like a change?</b><em>Needed</em></div>
      <div class="pr-chips pr-rs" id="prR">${REASONS.map(([r, ic]) => `<button type="button" data-pr="reason" data-v="${esc(r)}"><span class="pr-ci">${icon(ic)}</span>${esc(r)}</button>`).join("")}</div></section>
    <section class="pr-step" id="prS2"><div class="pr-sh"><span class="pr-num">2</span><b>Times that suit you</b><em>Optional</em></div>
      <div class="pr-chips" id="prSl">${SLOTS.map(t => `<button type="button" data-pr="slot" data-v="${esc(t)}">${esc(t)}</button>`).join("")}</div>
      <input id="prTimes" maxlength="120" placeholder="Or type it — e.g. after 7 pm" autocomplete="off" aria-label="Times that suit you" /></section>
    <section class="pr-step" id="prS3"><div class="pr-sh"><span class="pr-num">3</span><b>A note for the academy</b><em id="prMsgH">Optional</em></div>
      <textarea id="prMsg" rows="3" maxlength="600" placeholder="Anything that helps us choose the right teacher" aria-label="A note for the academy"></textarea>
      <label class="pr-by"><span class="pr-ci">${icon("user")}</span><input id="prBy" maxlength="60" placeholder="Parent's name" autocomplete="name" aria-label="Parent's name" /></label></section>
    <p class="pr-err" id="prErr" role="alert" hidden></p>
    <button type="button" class="pr-send" data-pr="send" id="prSend">Send to the academy</button>
    <p class="pr-note" id="prNote">Only the academy sees this. Your teacher is not told.</p></div>`;
  document.body.appendChild(d);
  d.addEventListener("click", ev => { if(ev.target === d) closeSheet(); });
  d.addEventListener("input", ev => { if(ev.target.id === "prMsg" || ev.target.id === "prTimes" || ev.target.id === "prBy") mark(); });
}
function nowHtml(){
  const tx = id => { const el = $(id), row = el && el.closest(".drow"); return el && !(row && row.hidden) ? String(el.textContent || "").trim() : ""; };
  let tn = tx("ovTeacher"); try{ if(!tn && PLAN && PLAN.teacher) tn = PLAN.teacher; }catch(x){}
  const course = tx("ovCourse"), when = tx("ovTime");
  return `<span class="pr-av">${icon("user")}</span><span class="pr-nt"><small>Your class now</small><b>${esc(tn || "Your teacher")}</b>
    <span>${[course && course !== "—" ? esc(course) : "", when ? esc(when) : ""].filter(Boolean).join(" · ")}</span></span>`;
}
function openSheet(){
  ensureSheet();
  S.reason = ""; S.slots = [];
  ["prTimes", "prMsg", "prBy"].forEach(id => { $(id).value = ""; });
  $("prNow").innerHTML = nowHtml();
  const adm = isAdmin();
  $("prSend").dataset.adm = adm ? "1" : "";
  $("prErr").hidden = true; mark();
  const d = $("prSheet"); d.hidden = false; requestAnimationFrame(() => d.classList.add("show"));
  document.documentElement.classList.add("pr-lock");
}
function closeSheet(){
  const d = $("prSheet"); if(!d) return;
  d.classList.remove("show"); document.documentElement.classList.remove("pr-lock");
  setTimeout(() => { if(!d.classList.contains("show")) d.hidden = true; }, 260);
}
function mark(){
  document.querySelectorAll('#prR [data-pr="reason"]').forEach(b => { const on = b.dataset.v === S.reason; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
  document.querySelectorAll('#prSl [data-pr="slot"]').forEach(b => { const on = S.slots.indexOf(b.dataset.v) >= 0; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
  const msg = ($("prMsg") || {}).value || "", times = ($("prTimes") || {}).value || "", by = ($("prBy") || {}).value || "";
  const needMsg = S.reason === "Other" && msg.trim().length < 3;
  const h = $("prMsgH"); if(h){ h.textContent = S.reason === "Other" ? "Please tell us" : "Optional"; h.classList.toggle("need", S.reason === "Other"); }
  const done1 = !!S.reason, done2 = !!(S.slots.length || times.trim()), done3 = !!(msg.trim() || by.trim()) && !needMsg;
  [["prS1", done1], ["prS2", done2], ["prS3", done3]].forEach(([id, on]) => { const el = $(id); if(el) el.classList.toggle("done", on); });
  const bar = $("prBar"); if(bar) bar.style.width = Math.round(((done1 ? 2 : 0) + (done2 ? 1 : 0) + (done3 ? 1 : 0)) / 4 * 100) + "%";
  const btn = $("prSend"); if(!btn || S.busy) return;
  const adm = btn.dataset.adm === "1";
  btn.disabled = adm || !S.reason || needMsg;
  btn.innerHTML = adm ? "Admin preview — parents send this" : !S.reason ? "Choose why — step 1" : needMsg ? "Add a short note — step 3" : icon("send") + "<span>Send to the academy</span>";
}
async function send(btn){
  if(S.busy || isAdmin()) return;
  const err = m => { const e = $("prErr"); e.textContent = m; e.hidden = !m; };
  if(!S.reason){ err(ERR.bad_reason); return; }
  const msg = $("prMsg").value.trim();
  if(S.reason === "Other" && msg.length < 3){ err(ERR.need_msg); $("prMsg").focus(); return; }
  err(""); S.busy = true; btn.disabled = true; btn.textContent = "Sending…";
  const times = S.slots.concat($("prTimes").value.trim() ? [$("prTimes").value.trim()] : []).join(", ").slice(0, 200);
  const r = await call({ action: "send", reason: S.reason, gender: "", times: times, msg: msg, by: $("prBy").value.trim() });
  S.busy = false; mark();
  if(!(r && r.result === "success")){ err(ERR[r && r.error] || "Could not send. Please check your internet and try again."); return; }
  S.items = [r.item].concat(S.items || []);
  closeSheet(); paint();
  if(typeof toast === "function") toast("Sent — the academy will contact you");
}
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-pr]"); if(!b) return;
  const a = b.dataset.pr;
  if(a === "open") openSheet();
  else if(a === "close") closeSheet();
  else if(a === "reason"){ S.reason = b.dataset.v; mark(); $("prErr").hidden = true; }
  else if(a === "slot"){ const v = b.dataset.v, i = S.slots.indexOf(v); if(i >= 0) S.slots.splice(i, 1); else S.slots.push(v); mark(); }
  else if(a === "send") send(b);
});
document.addEventListener("keydown", ev => { if(ev.key === "Escape" && $("prSheet") && !$("prSheet").hidden) closeSheet(); });

/* after the page shows the teacher row: the card, and the request (read once per sheet) */
const base = renderTeacherRow;
renderTeacherRow = function(){
  const out = base.apply(this, arguments);
  try{ paint(); if(planOk()) load(); }catch(x){}
  return out;
};

const st = document.createElement("style");
st.textContent = `
.pr-card{position:relative;overflow:hidden;display:flex;align-items:center;gap:13px;margin-top:14px;padding:15px 16px;border-radius:var(--radius,18px);
  background:linear-gradient(135deg,var(--gold-soft),rgba(217,184,108,.05) 60%,var(--surface));border:1px solid color-mix(in srgb,var(--gold) 45%,transparent);box-shadow:var(--shadow)}
.pr-card .pr-glow{position:absolute;inset:-40% -20% auto auto;width:180px;height:180px;border-radius:50%;background:radial-gradient(circle,rgba(217,184,108,.28),transparent 65%);pointer-events:none;animation:prGlow 4.5s ease-in-out infinite}
@keyframes prGlow{0%,100%{transform:translate(0,0) scale(1);opacity:.75}50%{transform:translate(-18px,14px) scale(1.12);opacity:1}}
.pr-card .pr-ic{flex:none;width:40px;height:40px;border-radius:13px;display:grid;place-items:center;color:var(--gold);background:var(--gold-soft);border:1px solid color-mix(in srgb,var(--gold) 40%,transparent)}
.pr-card .pr-ic svg{width:21px;height:21px}.pr-card .pr-tx{flex:1;min-width:0}.pr-card b{display:block;font-size:14.5px;font-weight:800;color:var(--text)}
.pr-card small{display:block;margin-top:2px;font-size:12.5px;line-height:1.4;color:var(--muted)}
.pr-card .pr-go{flex:none;position:relative;height:38px;padding:0 15px;border-radius:12px;font-size:13px;font-weight:800;color:#1a1206;background:linear-gradient(135deg,#f0d48a,#c9a961);box-shadow:0 8px 20px -10px rgba(201,169,97,.9)}
.pr-card .pr-go:active{transform:scale(.96)}
.pr-card.sent{background:var(--good-soft);border-color:color-mix(in srgb,var(--good) 40%,transparent)}.pr-card.sent .pr-ic{color:var(--good);background:var(--good-soft);border-color:color-mix(in srgb,var(--good) 40%,transparent)}
html.pr-lock,html.pr-lock body{overflow:hidden}
.pr-back{position:fixed;inset:0;z-index:9000;background:rgba(3,6,16,.55);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);opacity:0;transition:opacity .25s;display:flex;align-items:flex-end;justify-content:center}
.pr-back.show{opacity:1}
.pr-sheet{position:relative;width:100%;max-width:560px;max-height:92vh;overflow:auto;padding:14px 18px calc(18px + env(safe-area-inset-bottom));border-radius:24px 24px 0 0;
  background:var(--surface-solid);border:1px solid var(--line-2);border-bottom:0;box-shadow:0 -20px 50px -20px rgba(0,0,0,.6);transform:translateY(40px);transition:transform .3s cubic-bezier(.2,.9,.25,1)}
.pr-back.show .pr-sheet{transform:none}
.pr-grab{display:block;width:42px;height:5px;margin:0 auto 10px;border-radius:3px;background:var(--line-2)}
.pr-x{position:absolute;top:12px;right:12px;width:36px;height:36px;border-radius:12px;display:grid;place-items:center;color:var(--muted);background:var(--surface-2)}.pr-x svg{width:18px;height:18px}
.pr-sheet h3{font-size:21px;font-weight:800;color:var(--text)}.pr-sheet h3 span{color:var(--gold)}.pr-sub{margin:4px 0 6px;font-size:13px;color:var(--muted)}
.pr-l{display:block;margin:14px 0 7px;font-size:12px;font-weight:800;letter-spacing:.04em;color:var(--muted)}.pr-l small{font-weight:600;color:var(--faint)}
.pr-chips{display:flex;flex-wrap:wrap;gap:7px}.pr-chips button{padding:8px 12px;border-radius:999px;font-size:13px;font-weight:700;color:var(--text);background:var(--surface-2);border:1px solid var(--line-2)}
.pr-chips button.on{color:#1a1206;background:linear-gradient(135deg,#f0d48a,#c9a961);border-color:transparent}
.pr-sheet input,.pr-sheet textarea{width:100%;padding:11px 13px;border-radius:13px;border:1px solid var(--line-2);background:var(--surface-2);color:var(--text);font:inherit;font-size:14.5px;resize:vertical}
.pr-err{margin-top:10px;padding:9px 12px;border-radius:11px;font-size:13px;font-weight:700;color:var(--bad);background:var(--bad-soft)}
.pr-send{width:100%;height:50px;margin-top:16px;border-radius:15px;font-size:15px;font-weight:800;color:#1a1206;background:linear-gradient(135deg,#f0d48a,#c9a961);box-shadow:0 12px 26px -14px rgba(201,169,97,.95)}
.pr-send:disabled{opacity:.55}.pr-note{margin-top:9px;text-align:center;font-size:12px;color:var(--faint)}
/* v2: the clearer form */
.pr-now{display:flex;align-items:center;gap:12px;margin:12px 0 4px;padding:12px 13px;border-radius:16px;background:var(--gold-soft);border:1px solid color-mix(in srgb,var(--gold) 35%,transparent)}
.pr-av{flex:none;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;color:var(--gold);background:var(--surface-solid);border:1px solid color-mix(in srgb,var(--gold) 45%,transparent)}.pr-av svg{width:20px;height:20px}
.pr-nt{min-width:0}.pr-nt small{display:block;font-size:10.5px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--gold)}
.pr-nt b{display:block;font-size:15px;color:var(--text)}.pr-nt span{display:block;font-size:12.5px;color:var(--muted);margin-top:1px}
.pr-prog{height:5px;margin:14px 2px 4px;border-radius:9px;background:var(--line-2);overflow:hidden}
.pr-prog i{display:block;height:100%;width:0;border-radius:9px;background:linear-gradient(90deg,#f0d48a,#c9a961);transition:width .45s cubic-bezier(.2,.9,.25,1)}
.pr-step{margin-top:12px;padding:13px 13px 14px;border-radius:17px;background:var(--surface-2);border:1px solid var(--line-2);transition:border-color .3s,background .3s}
.pr-step.done{border-color:color-mix(in srgb,var(--good) 45%,transparent)}
.pr-sh{display:flex;align-items:center;gap:9px;margin-bottom:10px}.pr-sh b{flex:1;font-size:14.5px;font-weight:800;color:var(--text)}
.pr-sh em{font-style:normal;font-size:11px;font-weight:700;color:var(--faint)}.pr-sh em.need{color:var(--gold)}
.pr-num{flex:none;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:900;color:var(--gold);background:var(--gold-soft);border:1px solid color-mix(in srgb,var(--gold) 45%,transparent);transition:background .3s,color .3s}
.pr-step.done .pr-num{color:#fff;background:var(--good);border-color:transparent;font-size:0}
.pr-step.done .pr-num::before{content:"";width:9px;height:5px;margin-top:-2px;border-left:2.4px solid #fff;border-bottom:2.4px solid #fff;transform:rotate(-45deg)}
.pr-chips button{background:var(--surface-solid);transition:transform .15s,background .2s,color .2s}.pr-chips button:active{transform:scale(.95)}
.pr-rs{display:grid;grid-template-columns:1fr 1fr;gap:8px}.pr-rs button{display:flex;align-items:center;gap:8px;padding:10px 11px;border-radius:14px;text-align:left;line-height:1.25}
.pr-rs button:last-child:nth-child(odd){grid-column:1/-1}
.pr-ci{flex:none;width:26px;height:26px;border-radius:9px;display:grid;place-items:center;color:var(--gold);background:var(--gold-soft)}.pr-ci svg{width:15px;height:15px}
.pr-rs button.on .pr-ci{color:#1a1206;background:rgba(255,255,255,.45)}
#prSl{margin-bottom:9px}
.pr-step input,.pr-step textarea{background:var(--surface-solid);border-color:var(--line-2)}
.pr-step input:focus,.pr-step textarea:focus{outline:none;border-color:var(--gold);box-shadow:0 0 0 3px var(--gold-soft)}
.pr-by{display:flex;align-items:center;gap:9px;margin-top:9px}.pr-by input{flex:1}
.pr-send{display:flex;align-items:center;justify-content:center;gap:8px}.pr-send svg{width:18px;height:18px}
.pr-send:disabled{opacity:1;color:var(--muted);background:var(--surface-2);box-shadow:inset 0 0 0 1px var(--line-2)}
@media (max-width:360px){.pr-rs{grid-template-columns:1fr}}
@media (prefers-reduced-motion:reduce){.pr-card .pr-glow{animation:none}.pr-sheet,.pr-back,.pr-prog i{transition:none}}`;
document.head.appendChild(st);
})();
