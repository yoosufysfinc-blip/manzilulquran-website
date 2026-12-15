/* parentreq.v1.js — THE STUDENT'S CLASS SHEET, demo only (/portal/demo/class/), 2026-12-15. Needs clsdemo-phase3-v1.sql.
   Loaded last on the page (it wraps the page's renderTeacherRow).
   · A PARENT ASKS FOR ANOTHER TEACHER: on Overview, by the class details, a card "Would you like a different
     teacher?" opens a short form — why (time, style, language, a male / female teacher, slow progress, other),
     the teacher they would like, the times that suit, a note and their name. It reaches the office's Check list.
   · One request at a time; the card then says it was sent and when, and later that the office has handled it.
     At most three in 30 days (the server holds this too). The office's own note is never shown here.
   · In the admin's preview the card shows, but sending is for the parent.
   PUBLISHED FILES ARE IMMUTABLE — create parentreq.v2.js to change this. */
(function(){
"use strict";
if(String(window.MQ_SUPABASE_PREFIX || "").trim() !== "clsdemo_") return;
if(typeof renderTeacherRow !== "function" || typeof mqRpc !== "function") return;
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const fmtAt = v => { const d = new Date(v); return isNaN(d) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }); };
const REASONS = ["Time does not suit", "Teaching style", "Language", "Want a male teacher", "Want a female teacher", "Progress is slow", "Other"];
const ERR = { already: "A request is already open — the academy will contact you.", too_many: "You have sent three requests this month. Please contact the academy.",
  need_msg: "Please tell us a little more in the note.", bad_reason: "Choose why you would like a change.", signed_out: "Please open your class sheet again and sign in.",
  no_class: "This sheet has no class to change yet." };
const S = { items: null, busy: false, reason: "", gender: "", token: "", loaded: "" };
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
      <small>${esc(o.reason)}${o.gender ? " · " + esc(o.gender) + " teacher" : ""}. The academy will contact you soon.</small></span>`;
    return;
  }
  card.className = "pr-card";
  card.innerHTML = `<span class="pr-glow" aria-hidden="true"></span><span class="pr-ic" aria-hidden="true">${icon("swap")}</span>
    <span class="pr-tx"><b>Would you like a different teacher?</b><small>${h ? "Your last request was handled on " + esc(fmtAt(h.handledAt)) + ". " : ""}Tell us why — the academy arranges it.</small></span>
    <button type="button" class="pr-go" data-pr="open">Request</button>`;
}
function icon(n){
  const P = { swap: '<path d="M7 7h11l-3-3M17 17H6l3 3"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>' };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${P[n]}</svg>`;
}

/* the form, as a sheet from the bottom */
function ensureSheet(){
  if($("prSheet")) return;
  const d = document.createElement("div"); d.id = "prSheet"; d.className = "pr-back"; d.hidden = true;
  d.innerHTML = `<div class="pr-sheet" role="dialog" aria-modal="true" aria-labelledby="prT"><span class="pr-grab" aria-hidden="true"></span>
    <button type="button" class="pr-x" data-pr="close" aria-label="Close">${icon("x")}</button>
    <h3 id="prT">A different <span>teacher</span></h3><p class="pr-sub" id="prSub"></p>
    <div class="pr-l">Why would you like a change?</div><div class="pr-chips" id="prR">${REASONS.map(r => `<button type="button" data-pr="reason" data-v="${esc(r)}">${esc(r)}</button>`).join("")}</div>
    <div class="pr-l">The teacher you would like</div><div class="pr-chips" id="prG">${[["", "Any"], ["Male", "Male"], ["Female", "Female"]].map(([v, l]) => `<button type="button" data-pr="gender" data-v="${v}">${l}</button>`).join("")}</div>
    <label class="pr-l" for="prTimes">Times that suit you <small>(optional)</small></label><input id="prTimes" maxlength="200" placeholder="e.g. after 7 pm, weekends" autocomplete="off" />
    <label class="pr-l" for="prMsg">Anything else <small id="prMsgH">(optional)</small></label><textarea id="prMsg" rows="3" maxlength="600" placeholder="Tell us a little more"></textarea>
    <label class="pr-l" for="prBy">Your name <small>(optional)</small></label><input id="prBy" maxlength="60" placeholder="Parent's name" autocomplete="name" />
    <p class="pr-err" id="prErr" role="alert" hidden></p>
    <button type="button" class="pr-send" data-pr="send" id="prSend">Send to the academy</button>
    <p class="pr-note" id="prNote">Only the academy sees this. Your teacher is not told.</p></div>`;
  document.body.appendChild(d);
  d.addEventListener("click", ev => { if(ev.target === d) closeSheet(); });
}
function openSheet(){
  ensureSheet();
  S.reason = ""; S.gender = "";
  ["prTimes", "prMsg", "prBy"].forEach(id => { $(id).value = ""; });
  let tn = ""; try{ tn = PLAN && PLAN.teacher ? PLAN.teacher : ""; }catch(x){}
  $("prSub").textContent = tn ? "Your teacher now: " + tn + ". Tell us what would suit you better." : "Tell us what would suit you better.";
  const adm = isAdmin();
  $("prSend").disabled = adm; $("prSend").textContent = adm ? "Admin preview — parents send this" : "Send to the academy";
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
  document.querySelectorAll('#prG [data-pr="gender"]').forEach(b => { const on = b.dataset.v === S.gender; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
  const h = $("prMsgH"); if(h) h.textContent = S.reason === "Other" ? "(please tell us)" : "(optional)";
}
async function send(btn){
  if(S.busy || isAdmin()) return;
  const err = m => { const e = $("prErr"); e.textContent = m; e.hidden = !m; };
  if(!S.reason){ err(ERR.bad_reason); return; }
  const msg = $("prMsg").value.trim();
  if(S.reason === "Other" && msg.length < 3){ err(ERR.need_msg); $("prMsg").focus(); return; }
  err(""); S.busy = true; btn.disabled = true; btn.textContent = "Sending…";
  const r = await call({ action: "send", reason: S.reason, gender: S.gender, times: $("prTimes").value.trim(), msg: msg, by: $("prBy").value.trim() });
  S.busy = false; btn.disabled = false; btn.textContent = "Send to the academy";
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
  else if(a === "gender"){ S.gender = b.dataset.v; mark(); }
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
@media (prefers-reduced-motion:reduce){.pr-card .pr-glow{animation:none}.pr-sheet,.pr-back{transition:none}}`;
document.head.appendChild(st);
})();
