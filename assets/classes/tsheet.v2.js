/* =================================================================
   tsheet.v2.js — the admin's teacher profile sheet, steady (Demo admin class sheet). 2026-12-11
   Loaded by portal/demo/classes/ after teachers-ux.v4.js. Replaces tsheet.v1.js. Changes only how #taModal sits:
   v2: the tab bar sits a little higher, in a box of its own, clear of the phone's home bar at the very bottom
   · ONE HEIGHT for every tab (Students, Batches, Attendance, Notices, Covers, Availability, Access):
     the sheet no longer jumps up and down when the tab changes
   · THE TABS STAY AT THE BOTTOM of the sheet, always in the same place, in a bar of their own. Nothing scrolls
     under the bar: the tab's page scrolls inside its own frame above it, to its very last line
   · a short tab sits in a soft frame with a small star at its foot, so the free space looks meant
   · the tab bar keeps its scroll place, and the open tab is always in view
   No data or behaviour changes. PUBLISHED FILES ARE IMMUTABLE — create tsheet.v3.js to change this.
   ================================================================= */
(function () {
  "use strict";
  if (document.getElementById("tshCss2")) return;
  var STAR = "data:image/svg+xml," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g fill="none" stroke="#e4c987" stroke-width="1.4" opacity=".55">' +
    '<rect x="16" y="16" width="32" height="32" rx="2"/><rect x="16" y="16" width="32" height="32" rx="2" transform="rotate(45 32 32)"/>' +
    '<circle cx="32" cy="32" r="6"/></g></svg>');
  var st = document.createElement("style"); st.id = "tshCss2";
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
      "background:url(\"" + STAR + "\") no-repeat center calc(100% - 16px) / 34px 34px,linear-gradient(180deg,rgba(3,27,19,.30),rgba(3,27,19,.12) 60%,rgba(228,201,135,.035));" +
      "background-attachment:local,local;scroll-padding-bottom:16px}" +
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
    "@media (prefers-reduced-motion:reduce){#taSheetIn > .ta-tabs{scroll-behavior:auto}}";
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
  function watch() {
    var box = document.getElementById("taSheetIn");
    if (!box) { setTimeout(watch, 800); return; }
    new MutationObserver(settle).observe(box, { childList: true });
    settle();
  }
  watch();
})();
