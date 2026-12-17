/* histvis.v1.js — THE DEMO ADMIN CLASS SHEET, demo only (/portal/demo/classes/), 2026-12-17.
   HISTORY YOU CAN SEE AT A GLANCE: every history line (☰ → Settings → History, a student's or a teacher's history,
   a batch's History tab) gets an icon of its kind in a coloured tile — teacher change, time & days, cover, leave,
   holiday, pause, inactive / removed, active again, calendar, parents' request, chat, added / joined, renewal — and
   a change "A → B" shows the old value faded, an arrow, and the new value bold. The words stay the same; nothing is
   read or saved here. Loaded after phase3 and batches; it only dresses the lines those files draw.
   PUBLISHED FILES ARE IMMUTABLE — create histvis.v2.js to change this. */
(function(){
"use strict";
if(String(window.MQ_SUPABASE_PREFIX || "").trim() !== "clsdemo_") return;
if(window.MQ_HISTVIS) return; window.MQ_HISTVIS = 1;

const P = {
  teacher: '<path d="M7 7h11l-3-3M17 17H6l3 3"/>',
  time: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  cover: '<circle cx="8.5" cy="8.5" r="3"/><circle cx="16.5" cy="9.5" r="2.4"/><path d="M3 19c.6-3 2.9-4.6 5.5-4.6s4.9 1.6 5.5 4.6M14.6 15c2.6-.4 4.9.9 5.6 3.4"/>',
  leave: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 9.6h17M8 3v4M16 3v4M9.5 13.5l5 5M14.5 13.5l-5 5"/>',
  holiday: '<circle cx="12" cy="12" r="3.6"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>',
  pause: '<circle cx="12" cy="12" r="8.5"/><path d="M10 9v6M14 9v6"/>',
  off: '<path d="M12 3.5v8"/><path d="M7 6.3a7.5 7.5 0 1 0 10 0"/>',
  on: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 9.6h17M8 3v4M16 3v4M8 13.5h3M8 16.5h6"/>',
  req: '<path d="M4.5 5.5h15v10h-8l-4.5 3.5v-3.5h-2.5z"/><path d="M8.5 9.5h7M8.5 12.2h4.5"/>',
  chat: '<path d="M20 11.5a8 8 0 0 1-11.7 7.1L4 20l1.4-4.1A8 8 0 1 1 20 11.5z"/>',
  add: '<path d="M12 5v14M5 12h14"/>',
  renew: '<path d="M4.5 12a7.5 7.5 0 0 1 12.9-5.2L19.5 9M19.5 4.5V9H15M19.5 12a7.5 7.5 0 0 1-12.9 5.2L4.5 15M4.5 19.5V15H9"/>',
  edit: '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3z"/>',
  dot: '<circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none"/>'
};
const ARR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13.5 6.5L19 12l-5.5 5.5"/></svg>';
function svg(k){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[k] || P.dot) + "</svg>"; }

/* the kind of a line, from its own words */
function kindOf(t){
  t = String(t || "").trim();
  if(/^(batch )?teacher( |:)|^sector:/i.test(t)) return /removed/i.test(t) ? "off" : "teacher";
  if(/^cover\b/i.test(t)) return /cancelled/i.test(t) ? "off" : "cover";
  if(/^leave\b/i.test(t)) return /declined|cancelled/i.test(t) ? "off" : "leave";
  if(/^holiday/i.test(t)) return /removed/i.test(t) ? "off" : "holiday";
  if(/^pause removed|^active again|^batch active|^request done/i.test(t)) return "on";
  if(/^paused|^pause |^batch paused/i.test(t)) return "pause";
  if(/^inactive|^removed|^batch removed|^batch inactive|^left\b|^renewal undone|closed$/i.test(t)) return "off";
  if(/^calendar|^access date|^cal till/i.test(t)) return "cal";
  if(/^parent|^parents'/i.test(t)) return "req";
  if(/^chat /i.test(t)) return "chat";
  if(/^(time|days|class days|minutes|course|language|start date|due day)\b|time or days/i.test(t)) return "time";
  if(/^renewed|^access given/i.test(t)) return "renew";
  if(/added|^joined|^batch made|^own office|^office whatsapp/i.test(t)) return "add";
  if(/^changed|^batch changed/i.test(t)) return "edit";
  return "dot";
}

/* "Teacher: Ali → Bilal · from 18 Dec" → Teacher: [Ali] → [Bilal] · from 18 Dec */
const LAB = /^(.*?:\s|(?:Time|Days|Class days|Minutes|Course|Language|Start date|Due day|Calendar till|Places|Name|Meet link|Grace days)\s)?([\s\S]*)$/;
function arrows(el){
  if(!el || el.dataset.hva) return;
  const txt = el.textContent || ""; el.dataset.hva = "1";
  if(txt.indexOf(" → ") < 0 || el.children.length) return;
  const frag = document.createDocumentFragment();
  txt.split(" · ").forEach((seg, i) => {
    if(i) frag.appendChild(document.createTextNode(" · "));
    const ix = seg.indexOf(" → ");
    if(ix < 0){ frag.appendChild(document.createTextNode(seg)); return; }
    const m = seg.slice(0, ix).match(LAB) || ["", "", seg.slice(0, ix)];
    if(m[1]) frag.appendChild(document.createTextNode(m[1]));
    const a = document.createElement("span"); a.className = "hv-from"; a.textContent = m[2]; frag.appendChild(a);
    const r = document.createElement("span"); r.className = "hv-arr"; r.innerHTML = ARR + '<span class="hv-sr">→</span>'; frag.appendChild(r);
    const b = document.createElement("b"); b.className = "hv-to"; b.textContent = seg.slice(ix + 3); frag.appendChild(b);
  });
  el.textContent = ""; el.appendChild(frag);
}
function dress(row){
  if(row.dataset.hv) return; row.dataset.hv = "1";
  let t = "", ic = null, ar = [];
  if(row.classList.contains("p3-lr")){ const x = row.querySelector(".p3-t"); t = x ? x.textContent : ""; ic = row.querySelector(".sa-ic"); ar = [x]; }
  else if(row.classList.contains("bx-h")){ const b = row.querySelector("span > b"), sm = row.querySelector("span > small"); t = b ? b.textContent : ""; ic = row.querySelector(".bx-hi"); ar = [sm]; }
  if(!ic) return;
  const k = kindOf(t);
  ic.classList.add("hv-ic", "hv-" + k); ic.innerHTML = svg(k);
  /* a change (old → new) fades the old; a span of days (18 Dec → 22 Dec) only gets the arrow */
  ar.forEach(el => { if(!el) return; if(["teacher", "time", "edit", "on", "off", "dot"].indexOf(k) < 0 || /^\s*(paused|pause|leave|holiday|calendar|cover)/i.test(el.textContent)) el.classList.add("hv-rg"); arrows(el); });
}
let raf = 0;
function sweep(){
  raf = 0;
  document.querySelectorAll(".p3-lr:not([data-hv]), .bx-h:not([data-hv])").forEach(dress);
}
new MutationObserver(() => { if(!raf) raf = requestAnimationFrame(sweep); }).observe(document.documentElement, { childList: true, subtree: true });
sweep();

const st = document.createElement("style"); st.id = "hvCss";
st.textContent = `
.sa-ic.hv-ic,.bx-hi.hv-ic{flex:none;width:30px;height:30px;margin:0;border-radius:10px;display:grid;place-items:center;font-style:normal;
  color:var(--hv);background:color-mix(in srgb,var(--hv) 15%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--hv) 38%,transparent);animation:hvPop .35s cubic-bezier(.2,1.4,.4,1) both}
.hv-ic svg{width:16px;height:16px}
.p3-lr{align-items:flex-start}.p3-lr .hv-ic{margin-top:1px}
.bx-h{align-items:flex-start;gap:11px}
.hv-teacher{--hv:#7cc4fb}.hv-time{--hv:#8fb4ff}.hv-cover{--hv:#e4c987}.hv-leave{--hv:#c4a5ff}.hv-holiday{--hv:#f6b44f}.hv-pause{--hv:#f6cf9a}
.hv-off{--hv:#ff8f8f}.hv-on{--hv:#2dd4a4}.hv-cal{--hv:#5fd3d0}.hv-req{--hv:#ff9fd0}.hv-chat{--hv:#7ee2a8}.hv-add{--hv:#2dd4a4}.hv-renew{--hv:#e4c987}.hv-edit{--hv:#b9c4d8}.hv-dot{--hv:#b9c4d8}
.hv-from{opacity:.62;text-decoration:line-through;text-decoration-color:rgba(255,143,143,.55);text-decoration-thickness:1.5px}
.hv-arr{display:inline-flex;vertical-align:-3px;margin:0 4px;color:var(--gold-light,#e4c987)}.hv-arr svg{width:15px;height:15px}
.hv-sr{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.hv-arr{position:relative}
.hv-to{font-weight:700;color:var(--cream,#faf6ee)}
.hv-rg .hv-from{opacity:1;text-decoration:none}.hv-rg .hv-to{font-weight:inherit;color:inherit}
.sa-day,.bx-hday{display:flex;align-items:center;gap:7px}
.sa-day::before,.bx-hday::before{content:"";flex:none;width:13px;height:13px;background:currentColor;opacity:.8;
  -webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.2' stroke-linecap='round'%3E%3Crect x='3.5' y='5' width='17' height='15' rx='3'/%3E%3Cpath d='M3.5 9.6h17M8 3v4M16 3v4'/%3E%3C/svg%3E") center/contain no-repeat;
  mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.2' stroke-linecap='round'%3E%3Crect x='3.5' y='5' width='17' height='15' rx='3'/%3E%3Cpath d='M3.5 9.6h17M8 3v4M16 3v4'/%3E%3C/svg%3E") center/contain no-repeat}
@keyframes hvPop{from{transform:scale(.5);opacity:0}to{transform:none;opacity:1}}
@media (prefers-reduced-motion:reduce){.hv-ic{animation:none}}`;
document.head.appendChild(st);
})();
