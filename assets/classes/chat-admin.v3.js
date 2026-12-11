/* =================================================================
   chat-admin.v3.js — the Chats button on the Demo admin class sheet.
   v3 (2026-12-11): the Chats list gets an "Online" tab (chat.v11.js) — who has their class page or teacher page
   open now (clsdemo_online_a, clsdemo-online-v1.sql). A tap on someone without a chat opens their class sheet
   (FOCUS.open), their batch (MQBatchOpen) or the teacher's profile (TA_OPEN).
   v2 (2026-12-09): the Chats list is the place to watch every chat together (and reply);
   a batch's chat settings are changed only inside that batch, so "Open batch" here opens
   the batch sheet's Chat tab (batches.v2.js, window.MQBatchOpen). window.MQChatAdminStart()
   lets the batch sheet start the chat module before mounting a chat.
   Opens chat.v4.js (MQChat3): Batches | Students, unread counts, a card when a message comes in.
   Server: clsdemo_chat_a (clsdemo-chat-v2.sql). Starts once the admin is signed in (#adminView.show).
   PUBLISHED FILES ARE IMMUTABLE. Create chat-admin.v4.js to change this.
   ================================================================= */
(function () {
  "use strict";
  if (String(window.MQ_SUPABASE_PREFIX || "").trim() !== "clsdemo_" || !window.MQChat3) return;
  var btn = document.getElementById("chatBtn"), av = document.getElementById("adminView");
  if (!btn || !av) return;
  function start() {
    if (start.done) return;
    start.done = true;
    MQChat3.init({
      role: "a", ns: "clsdemo_|a", title: "Chats",
      call: function (b) { return mqAdminFn("chat_a", b); },
      openBatch: function (ref) { MQChat3.close(); if (window.MQBatchOpen) setTimeout(function () { window.MQBatchOpen(ref, "chat"); }, 240); },
      online: function () { return mqAdminFn("online_a", {}); },
      openPerson: function (x) {
        MQChat3.close();
        setTimeout(function () {
          if (x.kind === "teacher" && typeof window.TA_OPEN === "function") {
            var A = window.TA_API && window.TA_API.TA, go = function () { window.TA_OPEN(x.id, "students"); };
            if (A && !A.loaded && typeof window.TA_API.taLoad === "function") window.TA_API.taLoad().then(go, go); else go();
          }
          else if (x.kind === "batch" && window.MQBatchOpen) window.MQBatchOpen(x.id, "students");
          else if (x.kind === "class" && window.FOCUS && x.id) window.FOCUS.open(x.id);
        }, 240);
      }
    });
  }
  window.MQChatAdminStart = start;
  function check() { if (av.classList.contains("show")) start(); }
  new MutationObserver(check).observe(av, { attributes: true, attributeFilter: ["class"] });
  check();
  btn.addEventListener("click", function () { start(); MQChat3.openInbox(); });
})();
