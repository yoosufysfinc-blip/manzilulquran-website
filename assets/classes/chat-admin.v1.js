/* =================================================================
   chat-admin.v1.js — the Chats button on the Demo admin class sheet.
   Opens chat.v3.js (MQChat3): Batches | Students, unread counts, a card
   when a new message comes in. Admin can read and reply in every chat;
   Admin's online status and reads are never shown to others.
   Server: clsdemo_chat_a (clsdemo-chat-v2.sql). Starts once the admin is
   signed in (#adminView.show).
   PUBLISHED FILES ARE IMMUTABLE. Create chat-admin.v2.js to change this.
   ================================================================= */
(function () {
  "use strict";
  if (String(window.MQ_SUPABASE_PREFIX || "").trim() !== "clsdemo_" || !window.MQChat3) return;
  var btn = document.getElementById("chatBtn"), av = document.getElementById("adminView");
  if (!btn || !av) return;
  function start() {
    if (start.done) return;
    start.done = true;
    MQChat3.init({ role: "a", ns: "clsdemo_|a", title: "Chats", call: function (b) { return mqAdminFn("chat_a", b); } });
  }
  function check() { if (av.classList.contains("show")) start(); }
  new MutationObserver(check).observe(av, { attributes: true, attributeFilter: ["class"] });
  check();
  btn.addEventListener("click", function () { start(); MQChat3.openInbox(); });
})();
