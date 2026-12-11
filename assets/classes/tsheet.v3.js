/* =================================================================
   tsheet.v3.js — the admin's teacher profile sheet (Demo admin class sheet). 2026-12-11
   Loaded by portal/demo/classes/ after teachers-ux.v4.js. Replaces tsheet.v2.js. Changes only how #taModal looks and moves:
   v3: THE ACADEMY'S ROUND LOGO at the foot of the sheet, in the middle, where the small star was. It stays in view
       above the tab bar. Changing tabs (Attendance, Covers, Access …) turns it once round in 3D, quick and smooth,
       while the new tab's page slides in from the side the tab is on. It comes in with the sheet and goes with it.
   v2: the tab bar sits a little higher, in a box of its own, clear of the phone's home bar at the very bottom
   · ONE HEIGHT for every tab (Students, Batches, Attendance, Notices, Covers, Availability, Access):
     the sheet no longer jumps up and down when the tab changes
   · THE TABS STAY AT THE BOTTOM of the sheet, always in the same place, in a bar of their own. Nothing scrolls
     under the bar: the tab's page scrolls inside its own frame above it, to its very last line
   · a short tab sits in a soft frame with a small star at its foot, so the free space looks meant
   · the tab bar keeps its scroll place, and the open tab is always in view
   No data or behaviour changes. PUBLISHED FILES ARE IMMUTABLE — create tsheet.v4.js to change this.
   ================================================================= */
(function () {
  "use strict";
  if (document.getElementById("tshCss3")) return;
  var LOGO = "/assets/logo-mark.png", EASE = "cubic-bezier(.2,.85,.25,1)";
  var st = document.createElement("style"); st.id = "tshCss3";
  st.textContent =
    /* one height, whatever the tab */
    "#taModal .ta-sheet{height:min(86vh,820px);height:min(86dvh,820px);max-height:none}" +
    "@media (max-width:640px){#taModal .ta-sheet{height:90vh;height:90dvh;max-height:none;padding-bottom:0}}" +
    /* the order: head · the tab's page · the tabs */
    "#taSheetIn > .ta-head{order:1;flex:0 0 auto}" +
    "#taSheetIn > .ta-body{order:2}" +
    "#taSheetIn > .ta-tabs{order:3}" +
    /* the tab's page: its own frame, scrolling inside, never under the bar */
    "#taSheetIn > .ta-body{flex:1 1 auto;min-height:0;margin:2px 10px 10px;padding:12px 12px 64px !important;border-radius:20px;" +
      "border:1px solid rgba(201,169,97,.13);" +
      "background:linear-gradient(180deg,rgba(3,27,19,.30),rgba(3,27,19,.12) 60%,rgba(228,201,135,.035));" +
      "scroll-padding-bottom:16px}" +
    "@media (min-width:641px){#taSheetIn > .ta-body{margin:4px 16px 10px;padding:14px 16px 64px !important}}" +
    /* the tabs: a box of their own, a little above the foot (clear of the phone's home bar) */
    "#taSheetIn > .ta-tabs{flex:0 0 auto;gap:6px;margin:0 12px calc(22px + env(safe-area-inset-bottom,0px));padding:6px;border:1px solid rgba(201,169,97,.24);" +
      "border-radius:20px;background:linear-gradient(180deg,rgba(14,70,52,.97),rgba(7,44,33,.98));" +
      "box-shadow:0 10px 26px -12px rgba(0,0,0,.75),inset 0 1px 0 rgba(255,255,255,.05);scroll-padding:0 18px;scroll-behavior:smooth}" +
    "#taSheetIn > .ta-tabs button{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;gap:4px;height:40px;padding:0 15px;" +
      "border-radius:14px;border:1px solid transparent;border-bottom:1px solid transparent;color:var(--cream-faint);transition:background .2s,color .2s,border-color .2s}" +
    "#taSheetIn > .ta-tabs button.on{color:var(--cream);background:rgba(228,201,135,.15);border-color:rgba(228,201,135,.45)}" +
    "#taSheetIn > .ta-tabs button:active{transform:scale(.97)}" +
    "@media (min-width:641px){#taSheetIn > .ta-tabs{justify-content:center;margin:0 18px 16px}}" +
    /* v3: the logo — a coin at the foot of the tab's page; it turns once when the tab changes */
    "#taModal .ta-sheet{position:relative}" +
    ".tsh-logo{position:absolute;left:50%;top:0;width:34px;height:34px;margin-left:-17px;z-index:3;pointer-events:none;perspective:320px;" +
      "opacity:0;transform:translateY(8px) scale(.6);transition:opacity .35s ease,transform .45s " + EASE + "}" +
    ".tsh-logo.on{opacity:1;transform:none}" +
    ".tsh-logo i{display:block;width:100%;height:100%;border-radius:50%;background:url(" + LOGO + ") center/cover no-repeat;" +
      "box-shadow:0 0 0 1.5px rgba(228,201,135,.55),0 6px 16px -6px rgba(0,0,0,.8),0 0 18px -4px rgba(228,201,135,.35);transform-style:preserve-3d;backface-visibility:visible}" +
    ".tsh-logo.spin i{animation:tshSpin .72s cubic-bezier(.65,0,.35,1)}" +
    "@keyframes tshSpin{0%{transform:rotateY(0) scale(1)}45%{transform:rotateY(170deg) scale(1.16)}100%{transform:rotateY(360deg) scale(1)}}" +
    /* the new tab's page slides in from its side */
    "#taSheetIn > .ta-body.tsh-r > *{animation:tshR .36s " + EASE + " both}" +
    "#taSheetIn > .ta-body.tsh-l > *{animation:tshL .36s " + EASE + " both}" +
    "#taSheetIn > .ta-body.tsh-r > *:nth-child(2),#taSheetIn > .ta-body.tsh-l > *:nth-child(2){animation-delay:.03s}" +
    "#taSheetIn > .ta-body.tsh-r > *:nth-child(n+3),#taSheetIn > .ta-body.tsh-l > *:nth-child(n+3){animation-delay:.06s}" +
    "@keyframes tshR{from{opacity:0;transform:translate3d(24px,0,0)}}@keyframes tshL{from{opacity:0;transform:translate3d(-24px,0,0)}}" +
    "#taSheetIn > .ta-tabs button{transition:background .25s,color .25s,border-color .25s,transform .15s}" +
    "@media (prefers-reduced-motion:reduce){#taSheetIn > .ta-tabs{scroll-behavior:auto}.tsh-logo,.tsh-logo i{transition:none;animation:none !important}" +
      "#taSheetIn > .ta-body > *{animation:none !important}}";
  document.head.appendChild(st);

  /* the tab bar keeps its place across a repaint; the open tab is always in view */
  var keep = 0;
  function settle() {
    var bar = document.querySelector("#taSheetIn > .ta-tabs"); if (!bar || bar.dataset.tsh) return;
    bar.dataset.tsh = "1";
    bar.style.scrollBehavior = "auto"; bar.scrollLeft = keep;
    var on = bar.querySelector("button.on");
    if (on) {
      var l = on.getBoundingClientRect().left - bar.getBoundingClientRect().left + bar.scrollLeft, r = l + on.offsetWidth;
      if (l < bar.scrollLeft + 12) bar.scrollLeft = Math.max(0, l - 24);
      else if (r > bar.scrollLeft + bar.clientWidth - 12) bar.scrollLeft = r - bar.clientWidth + 24;
    }
    keep = bar.scrollLeft; bar.style.scrollBehavior = "";
    bar.addEventListener("scroll", function () { keep = bar.scrollLeft; }, { passive: true });
  }
  /* v3: the logo sits at the foot of the tab's page, over its last 50px (the page keeps 64px free there) */
  var logo = null, lastTab = "", lastTid = "", raf = 0;
  function sheet() { return document.querySelector("#taModal .ta-sheet"); }
  function place() {
    raf = 0;
    var sh = sheet(), body = document.querySelector("#taSheetIn > .ta-body");
    if (!sh || !body) return;
    if (!logo || logo.parentNode !== sh) { logo = document.createElement("div"); logo.className = "tsh-logo"; logo.setAttribute("aria-hidden", "true"); logo.innerHTML = "<i></i>"; sh.appendChild(logo); }
    var s = sh.getBoundingClientRect(), b = body.getBoundingClientRect();
    logo.style.top = Math.round(b.bottom - s.top - 34 - 12) + "px";
    logo.style.left = Math.round(b.left - s.left + b.width / 2) + "px";
    logo.style.marginLeft = "-17px";
    var open = document.getElementById("taModal") && document.getElementById("taModal").classList.contains("show");
    logo.classList.toggle("on", !!open && !document.querySelector("#taModal.closing"));
  }
  function later() { if (!raf) raf = requestAnimationFrame(place); }
  function spin() {
    if (!logo) return;
    logo.classList.remove("spin"); void logo.offsetWidth; logo.classList.add("spin");
  }
  function onPaint() {
    settle();
    var bar = document.querySelector("#taSheetIn > .ta-tabs"), on = bar && bar.querySelector("button.on");
    var tab = on ? on.dataset.v : "", tid = (window.TA_API && window.TA_API.TA && window.TA_API.TA.open) || "";
    var body = document.querySelector("#taSheetIn > .ta-body");
    if (tab && lastTab && tab !== lastTab && tid === lastTid && body) {
      var order = Array.prototype.map.call(bar.querySelectorAll("button"), function (x) { return x.dataset.v; });
      body.classList.add(order.indexOf(tab) > order.indexOf(lastTab) ? "tsh-r" : "tsh-l");
      place(); spin();
    } else later();
    if (tab) lastTab = tab; lastTid = tid;
  }
  function watch() {
    var box = document.getElementById("taSheetIn");
    if (!box) { setTimeout(watch, 800); return; }
    new MutationObserver(onPaint).observe(box, { childList: true });
    var md = document.getElementById("taModal");
    if (md) new MutationObserver(function () {
      var open = md.classList.contains("show") && !md.classList.contains("closing");
      if (open) { later(); setTimeout(function () { place(); if (logo && logo.classList.contains("on")) spin(); }, 380); }
      else if (logo) logo.classList.remove("on");
      if (!md.classList.contains("show")) { lastTab = ""; }
    }).observe(md, { attributes: true, attributeFilter: ["class"] });
    window.addEventListener("resize", later);
    onPaint();
  }
  watch();
})();
