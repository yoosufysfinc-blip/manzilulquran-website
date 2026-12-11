/* =================================================================
   inview.v1.js — OPEN A PAGE INSIDE THIS PAGE (Demo class sheet, 2026-12-11)
   The Hifz report and the Hifz Learning app open over the page that is already open — the student's class
   sheet, the teacher page, the admin class sheet — never as a new tab, and the address is not shown.
     MQView.open(url, title, sub)   MQView.close()
   A plain tap on a link to /portal/study-report/ (a share link: ?s=…&t=…) or to the Hifz Learning app opens
   here by itself; a link marked data-inview does too. Back (the ‹ button, Escape or the phone's back) closes it.
   Same site only. PUBLISHED FILES ARE IMMUTABLE — create inview.v2.js to change this.
   ================================================================= */
(function(){
"use strict";
if(window.MQView) return;
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const V = { el: null, pushed: false };
function kindOf(u){
  let x; try{ x = new URL(u, location.href); }catch(e){ return null; }
  if(x.origin !== location.origin && !/(^|\.)manzilulquran\.in$/i.test(x.hostname)) return null;
  if(/\/portal\/study-report\/hifz-app\//.test(x.pathname)) return { t: "Hifz Learning app", s: "Six steps to memorise" };
  if(/\/portal\/study-report\/?/.test(x.pathname) && x.searchParams.get("s") && x.searchParams.get("t")) return { t: "Hifz report", s: "Daily lessons, revision and juz progress" };
  return null;
}
/* the same page on this site, so it works inside (manzilulquran.in links open on the demo's own host too) */
function local(u){ try{ const x = new URL(u, location.href); return x.origin === location.origin ? x.href : location.origin + x.pathname + x.search + x.hash; }catch(e){ return u; } }
function open(url, title, sub){
  if(!url) return;
  close(true);
  const el = document.createElement("div"); el.className = "mqv"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
  el.setAttribute("aria-label", title || "Page");
  el.innerHTML = `<div class="mqv-bar"><button type="button" class="mqv-x" data-mqv="close" aria-label="Back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
      <span class="mqv-t"><b>${esc(title || "")}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</span><i class="mqv-ld" aria-hidden="true"></i></div>
    <div class="mqv-in"><iframe title="${esc(title || "Page")}" referrerpolicy="same-origin" allow="autoplay; fullscreen; clipboard-write"></iframe></div>`;
  document.body.appendChild(el); V.el = el;
  document.documentElement.classList.add("mqv-on");
  const fr = el.querySelector("iframe");
  fr.addEventListener("load", () => el.classList.add("ready"), { once: true });
  fr.src = local(url);
  try{ history.pushState({ mqv: 1 }, ""); V.pushed = true; }catch(e){ V.pushed = false; }
  el.querySelector(".mqv-x").focus({ preventScroll: true });
}
function close(quiet){
  const el = V.el; if(!el) return;
  V.el = null; document.documentElement.classList.remove("mqv-on");
  if(V.pushed && !quiet){ V.pushed = false; try{ if(history.state && history.state.mqv) history.back(); }catch(e){} }
  V.pushed = false;
  if(matchMedia("(prefers-reduced-motion: reduce)").matches){ el.remove(); return; }
  el.classList.add("out"); setTimeout(() => el.remove(), 230);
}
window.addEventListener("popstate", () => { if(V.el){ V.pushed = false; close(true); } });
document.addEventListener("click", ev => {
  if(ev.target.closest && ev.target.closest('[data-mqv="close"]')){ ev.preventDefault(); close(); return; }
  if(ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
  const a = ev.target.closest && ev.target.closest("a[href]"); if(!a) return;
  const k = a.hasAttribute("data-inview") ? { t: a.dataset.inview || a.textContent.trim(), s: "" } : kindOf(a.getAttribute("href"));
  if(!k) return;
  ev.preventDefault(); ev.stopPropagation();
  open(a.href, a.dataset.title || k.t, a.dataset.sub || k.s);
}, true);
document.addEventListener("keydown", ev => { if(ev.key === "Escape" && V.el){ ev.stopPropagation(); close(); } }, true);
(function(){
  if(document.getElementById("mqvCss")) return;
  const st = document.createElement("style"); st.id = "mqvCss";
  st.textContent = ".mqv{position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;background:#04241a;color:#faf6ee;" +
      "padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) 0 env(safe-area-inset-left,0px);animation:mqvIn .24s cubic-bezier(.2,.8,.2,1) both;font-family:'Manrope',system-ui,sans-serif}" +
    ".mqv.out{animation:mqvOut .2s ease-in both}" +
    "@keyframes mqvIn{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}@keyframes mqvOut{to{opacity:0;transform:translateY(14px)}}" +
    ".mqv-bar{flex:none;display:flex;align-items:center;gap:10px;min-height:54px;padding:6px 12px;background:linear-gradient(180deg,#0b3a2b,#082d21);border-bottom:1px solid rgba(228,201,135,.2)}" +
    ".mqv-x{flex:none;width:40px;height:40px;display:grid;place-items:center;border:0;border-radius:12px;background:rgba(250,246,238,.08);color:#e4c987;cursor:pointer}" +
    ".mqv-x svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}" +
    ".mqv-t{flex:1;min-width:0}.mqv-t b{display:block;font-size:15px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".mqv-t small{display:block;font-size:11.5px;color:rgba(250,246,238,.6);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".mqv-ld{flex:none;width:18px;height:18px;border-radius:50%;border:2.4px solid rgba(228,201,135,.25);border-top-color:#e4c987;animation:mqvSpin .8s linear infinite}" +
    ".mqv.ready .mqv-ld{display:none}@keyframes mqvSpin{to{transform:rotate(360deg)}}" +
    ".mqv-in{flex:1;min-height:0;position:relative;background:#04241a}.mqv-in iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#04241a}" +
    "html.mqv-on,html.mqv-on body{overflow:hidden}" +
    "@media (prefers-reduced-motion:reduce){.mqv,.mqv.out{animation:none}.mqv-ld{animation:none}}";
  document.head.appendChild(st);
})();
window.MQView = { open, close, kindOf };
})();
