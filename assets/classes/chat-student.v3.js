/* =================================================================
   ░░  ManzilulQuran — CHAT TAB ON THE STUDENT'S CLASS SHEET  v3  ░░
   -----------------------------------------------------------------
   Individual class sheets only (?t=TOKEN). Shows the Chat tab when the
   student's teacher has chat switched on, with a dot for unread
   messages. One thread per class/teacher; if a student has more than
   one teacher, a small switcher picks the teacher.
   The share token is the door — the same as the class sheet itself —
   plus the student's sign-in when the sheet has one (v2).
   v2: waits for the sign-in (event "mq:signedin"); invite cards show the
       weekly class days.
   v3 (needs clsdemo-chat-switch-v1.sql): CHAT PER STUDENT — only the
       threads the office switched on (a student → Class → Access → Chat) are shown,
       read with clsdemo_chat_flags_s. Before that SQL is run, or with no
       clear answer, the Chat tab stays hidden — off is the default.
   Needs api.v8.js and chat.v2.js; the page needs #tabChat, #tabChatDot
   and #panel-chat.
   PUBLISHED FILES ARE IMMUTABLE. Create chat-student.v4.js to change this.
   ================================================================= */
(function(){
"use strict";
const q = new URLSearchParams(location.search);
const TOK = (q.get("t") || "").trim();
if(!TOK || q.get("b") || q.get("tb") || typeof studentChat !== "function") return;
const tab = document.getElementById("tabChat"), dot = document.getElementById("tabChatDot"), panel = document.getElementById("panel-chat");
if(!tab || !panel) return;
const e = s => escapeHtml(s == null ? "" : String(s));
let threads = [], cur = "", ctrl = null, onKnown = {};

/* v3: which threads the office switched on. No internet: keep what was known; any other answer: none */
async function switchedOn(){
  let out;
  try{ out = await mqTeacherRpc("chat_flags_s", { p_token: TOK, p_session: typeof studentSession === "function" ? studentSession(TOK) : "" }); }
  catch(x){ return onKnown; }
  if(out && out.result === "success") onKnown = out.on || {};
  else if(!(out && out.error === "offline")) onKnown = {};
  return onKnown;
}

function isOpen(){ return panel.classList.contains("show"); }
async function loadThreads(){
  let out;
  try{ out = await studentChat(TOK, { action: "threads" }); }catch(x){ return; }
  if(!out || out.result !== "success"){ if(out && (out.error === "no_chat" || out.error === "login")){ tab.hidden = true; } return; }
  const on = await switchedOn();
  threads = (out.threads || []).filter(t => on[t.planId]);
  tab.hidden = !threads.length;
  if(!threads.length && isOpen() && ctrl){ ctrl.destroy(); ctrl = null; panel.innerHTML = ""; }
  const unread = threads.reduce((a, t) => a + (t.unread || 0), 0);
  if(dot) dot.hidden = !unread || isOpen();
  if(isOpen() && !ctrl) open();
  if(isOpen() && threads.length > 1) paintSwitch();
}
function paintSwitch(){
  const sw = panel.querySelector(".mqs-switch"); if(!sw) return;
  sw.innerHTML = threads.map(t => `<button class="${t.planId === cur ? "on" : ""}" data-plan="${e(t.planId)}">${e(t.teacher.split(" ")[0])} · ${e(t.course)}${t.unread && t.planId !== cur ? ` <i>${t.unread}</i>` : ""}</button>`).join("");
}
function open(){
  if(!threads.length) return;
  if(!cur || !threads.some(t => t.planId === cur)) cur = (threads.find(t => t.unread) || threads[0]).planId;
  const t = threads.find(x => x.planId === cur);
  if(ctrl){ ctrl.destroy(); ctrl = null; }
  panel.innerHTML = `<div class="mqs-head"><div><small>Chat with your teacher</small><b>${e(t.teacher)}</b></div><span>${e(t.course)}</span></div>
    ${threads.length > 1 ? '<div class="mqs-switch"></div>' : ""}<div class="mqs-box"></div>
    <p class="mqs-note">Only you and your teacher (and the academy office) can see this chat.</p>`;
  if(threads.length > 1) paintSwitch();
  t.unread = 0; if(dot) dot.hidden = true;
  ctrl = MQChat.mount(panel.querySelector(".mqs-box"), {
    side: "s", names: { t: t.teacher.split(" ")[0], s: "You" },
    api: { list: after => studentChat(TOK, { action: "list", planId: t.planId, after }),
           send: msg => studentChat(TOK, Object.assign({ action: "send", planId: t.planId }, msg)),
           voice: id => studentChat(TOK, { action: "voice", planId: t.planId, msgId: id }) },
    onJoin: meta => { location.href = (typeof mqUrl === "function" ? mqUrl("/join/") : "/join/") + "?t=" + encodeURIComponent(TOK) + "&dt=" + encodeURIComponent(meta.date || ""); }
  });
}
tab.addEventListener("click", () => { setTimeout(open, 0); });
panel.addEventListener("click", ev => { const b = ev.target.closest("[data-plan]"); if(b){ cur = b.dataset.plan; open(); } });
/* leaving the tab stops the 5-second check; coming back starts it again */
document.querySelectorAll(".tab").forEach(t => { if(t !== tab) t.addEventListener("click", () => { if(ctrl){ ctrl.destroy(); ctrl = null; } }); });
loadThreads();
window.addEventListener("mq:signedin", loadThreads);
setInterval(() => { if(!document.hidden && !isOpen()) loadThreads(); }, 45000);
})();
