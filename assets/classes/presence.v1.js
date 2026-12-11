/* =================================================================
   presence.v1.js — "I'm here", for the admin's Online list (Demo admin class sheet only). 2026-12-11
   Loaded by portal/demo/teacher/ and portal/demo/class/. While the page is open and on screen it tells
   the server about once a minute, whether the chat is on or not:
     · the teacher page          → clsdemo_ping_t(session)
     · a student's class page    → clsdemo_ping_s(class link token, sign-in session)
     · a batch student's page    → clsdemo_ping_b(batch link token, batch session)   (not the batch teacher view)
   Nothing is shown on these pages. Only the admin reads it (clsdemo_online_a). Server: clsdemo-online-v1.sql.
   PUBLISHED FILES ARE IMMUTABLE — create presence.v2.js to change this.
   ================================================================= */
(function () {
  "use strict";
  if (String(window.MQ_SUPABASE_PREFIX || "").trim() !== "clsdemo_" || typeof mqTeacherRpc !== "function") return;
  var q = new URLSearchParams(location.search), path = location.pathname;
  var EVERY = 60000, last = 0, busy = false, stop = false;

  function args() {
    if (/\/teacher\/?/.test(path) && !/\/class\//.test(path)) {
      var s = ""; try { s = localStorage.getItem("mq_teacher_" + (window.MQ_SUPABASE_PREFIX || "")) || ""; } catch (e) {}
      return s ? ["ping_t", { p_session: s }] : null;
    }
    var t = (q.get("t") || "").trim(), b = (q.get("b") || "").trim();
    if (t) return ["ping_s", { p_token: t, p_session: typeof studentSession === "function" ? studentSession(t) : "" }];
    if (b) {
      try { if (typeof batchMode !== "undefined" && batchMode && typeof batchView !== "undefined" && batchView && batchView.teacher) return null; } catch (e) {}
      var bs = typeof batchSession === "function" ? batchSession() : "";
      return bs ? ["ping_b", { p_token: b, p_session: bs }] : null;
    }
    return null;
  }
  function ping(force) {
    if (stop || busy || document.hidden) return;
    if (!force && Date.now() - last < EVERY - 2000) return;
    var a = args(); if (!a) return;
    busy = true; last = Date.now();
    Promise.resolve(mqTeacherRpc(a[0], a[1])).then(function (r) {
      busy = false;
      if (r && r.error === "not_set_up") stop = true;        /* the server part is not there: stay quiet */
    }, function () { busy = false; });
  }
  setTimeout(function () { ping(true); }, 2500);
  setInterval(function () { ping(false); }, 15000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden && Date.now() - last > 20000) ping(true); });
  window.addEventListener("mq:signedin", function () { setTimeout(function () { ping(true); }, 800); });
})();
