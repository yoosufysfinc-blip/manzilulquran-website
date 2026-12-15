/* =================================================================
   ░░  ManzilulQuran — CHAT TAB ON THE STUDENT'S PAGE  v7  ░░
   -----------------------------------------------------------------
   v7 (2026-12-15): an invite with its own meeting link (the office's "Extra meeting", clsdemo-phase2-v1.sql) —
       its Join opens that link straight away (not the class's usual link).
   v6 (2026-12-15): the ADMIN PREVIEW (a phone signed in as the admin, not "Test as student") shows this class's
       chat too — opened as the admin (clsdemo_chat_a), so the admin reads and writes the same chat the student
       and the teacher see. Before, the preview had no Chat at all (it needs the student's sign-in).
       "Test as student" still opens it the student's way.
   v5: in a batch chat, an invite card's Join opens that day in the batch calendar (?b=…&d=…).
   v4: the WhatsApp-style chat (chat.v3.js / MQChat3), for both doors:
     ?t=TOKEN  each student's class sheet — one chat per class the office
               switched chat on for (student + teacher + the office)
     ?b=TOKEN  a batch student — the batch group, once the admin turns it on
   The Chat tab lists the chats; one tap opens it full screen. With a single
   chat, the tab opens it straight away. A dot shows unread messages.
   The class link (or the batch sign-in) is the door, as for the page itself.
   Server: clsdemo_chat_s / clsdemo_chat_b (clsdemo-chat-v2.sql).
   Needs api.v8.js and chat.v3.js; the page needs #tabChat, #tabChatDot, #panel-chat.
   PUBLISHED FILES ARE IMMUTABLE. Create chat-student.v8.js to change this.
   ================================================================= */
(function () {
  "use strict";
  if (!window.MQChat3) return;
  var q = new URLSearchParams(location.search);
  var TOK = (q.get("t") || "").trim(), BTOK = (q.get("b") || "").trim();
  if (q.get("tb") || (!TOK && !BTOK)) return;
  if (TOK && BTOK) BTOK = "";
  var tab = document.getElementById("tabChat"), dot = document.getElementById("tabChatDot"), panel = document.getElementById("panel-chat");
  if (!tab || !panel) return;
  var started = false;
  /* v6: the admin's own phone, previewing (not testing as the student): the chat as the admin, this class only */
  var ADM = false;
  try { ADM = !!TOK && typeof mqAdminSignedIn === "function" && mqAdminSignedIn() && sessionStorage.getItem("mq_as_student_" + TOK) !== "1" && typeof mqAdminFn === "function"; } catch (e) { ADM = false; }
  function planId() { try { return (typeof PLAN !== "undefined" && PLAN && PLAN.planId) || ""; } catch (e) { return ""; } }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function isOpen() { return panel.classList.contains("show"); }
  function onItems() {
    if (ADM) { var pid = planId(); return pid ? MQChat3.items().filter(function (it) { return it.on && it.k === "class" && it.ref === pid; }) : []; }
    return MQChat3.items().filter(function (it) { return it.on; });
  }
  function hue(s) { var h = 0; s = String(s || ""); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return h; }
  function ini(n) { var p = String(n || "?").trim().split(/\s+/); return ((p[0] || "?")[0] + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase(); }
  function when(t) {
    if (!t) return "";
    var d = new Date(t), now = new Date();
    if (d.toDateString() === now.toDateString()) { var h = d.getHours(); return (h % 12 || 12) + ":" + String(d.getMinutes()).padStart(2, "0") + " " + (h >= 12 ? "PM" : "AM"); }
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  }
  function line(lm) {
    if (!lm) return "";
    if (lm.x) return "🚫 This message was deleted";
    var k = { image: "📷 Photo", video: "🎥 Video", voice: "🎤 Voice message", audio: "🎵 Audio", pdf: "📄 Document", doc: "📄 Document", invite: "📅 Class invite" }[lm.k];
    var who = lm.s === "a" ? "Admin: " : BTOK && lm.n ? lm.n.split(" ")[0] + ": " : "";
    return who + (k ? k + (lm.b && lm.k !== "voice" ? " " + lm.b : "") : lm.b || "");
  }
  function paint(total) {
    var items = onItems();
    if (ADM) total = items.reduce(function (n, it) { return n + (it.u || 0); }, 0);
    tab.hidden = !items.length;
    if (dot) dot.hidden = !total || isOpen();
    if (!items.length) { panel.innerHTML = ""; return; }
    panel.innerHTML = '<div class="mqs3"><div class="mqs3-head"><small>' + (BTOK ? "Your batch group" : "Chat with your teacher") + "</small><b>" + (BTOK ? "Group chat" : "Chats") + "</b></div>" +
      items.map(function (it) {
        return '<button type="button" class="mq3-item' + (it.u ? " unread" : "") + '" data-c="' + esc(it.c) + '">' +
          '<span class="mq3-av" style="--h:' + hue(it.ti) + '">' + esc(ini(it.ti)) + "</span>" +
          '<span class="mq3-mid"><b>' + esc(it.ti) + "</b><small>" + esc(line(it.lm) || it.su || "") + "</small></span>" +
          '<span class="mq3-end"><time>' + esc(when(it.lm && it.lm.t)) + "</time>" + (it.u ? '<span class="mq3-badge">' + it.u + "</span>" : "") + "</span></button>";
      }).join("") +
      (ADM ? '<p class="mqs3-note">Admin preview — you are in this chat as the admin. The student, the teacher and the office see it.</p></div>'
           : '<p class="mqs3-note">Only you, ' + (BTOK ? "your batch, the teacher" : "your teacher") + " and the academy office can see this chat. Messages and files are kept for 30 days.</p></div>");
  }
  function start() {
    if (started) return;
    started = true;
    if (ADM) {                       /* v6 */
      MQChat3.init({
        role: "a", title: "Chat", ns: "clsdemo_|a",
        call: function (b) { return mqAdminFn("chat_a", b); },
        join: function (meta) {
          if (meta && /^https:\/\//i.test(meta.link || "")) { window.open(meta.link, "_blank", "noopener"); return; }      /* v7: the extra meeting's own link */
          location.href = (typeof mqUrl === "function" ? mqUrl("/join/") : "/join/") + "?t=" + encodeURIComponent(TOK) + "&dt=" + encodeURIComponent(meta.date || "");
        },
        onUnread: paint
      });
      /* the class (PLAN) arrives with the sheet — paint again when it is there */
      var tries = 0, wait = setInterval(function () { if (planId() || ++tries > 40) { clearInterval(wait); paint(0); } }, 300);
      return;
    }
    MQChat3.init({
      role: "s", title: BTOK ? "Batch chat" : "Chats",
      ns: "clsdemo_|" + (TOK ? "s|" + TOK : "b|" + BTOK),
      myName: (typeof studentNameCache === "string" && studentNameCache !== "Student") ? studentNameCache : "",
      call: function (b) {
        return TOK
          ? mqTeacherRpc("chat_s", { p_token: TOK, p_session: typeof studentSession === "function" ? studentSession(TOK) : "", p: b })
          : mqTeacherRpc("chat_b", { p_token: BTOK, p_session: typeof batchSession === "function" ? batchSession() : "", p: b });
      },
      join: TOK ? function (meta) {
        if (meta && /^https:\/\//i.test(meta.link || "")) { window.open(meta.link, "_blank", "noopener"); return; }        /* v7: the extra meeting's own link */
        location.href = (typeof mqUrl === "function" ? mqUrl("/join/") : "/join/") + "?t=" + encodeURIComponent(TOK) + "&dt=" + encodeURIComponent(meta.date || "");
      } : function (meta) {      /* v5: a batch invite opens that day in this batch's calendar */
        location.href = (typeof mqUrl === "function" ? mqUrl("/class/") : "/portal/demo/class/") + "?b=" + encodeURIComponent(BTOK) + "&d=" + encodeURIComponent(meta.date || "");
      },
      onUnread: paint
    });
  }
  tab.addEventListener("click", function () {
    setTimeout(function () {
      if (dot) dot.hidden = true;
      var items = onItems();
      if (items.length === 1) MQChat3.openId(items[0].c);
    }, 0);
  });
  panel.addEventListener("click", function (e) { var b = e.target.closest("[data-c]"); if (b) MQChat3.openId(b.dataset.c); });
  if (BTOK) {
    var orig = window.renderBatch;
    if (typeof orig === "function") {
      window.renderBatch = function (d) { var r = orig.apply(this, arguments); if (d && !d.teacher) start(); return r; };
    }
    try { if (typeof batchMode !== "undefined" && batchMode) start(); } catch (e) {}
  } else start();
  window.addEventListener("mq:signedin", function () { if (started) MQChat3.refresh(); else if (TOK) start(); });
})();
