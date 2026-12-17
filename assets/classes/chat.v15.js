/* =====================================================================
   chat.v15.js — WhatsApp-style chat for the class sheets (MQChat3)
   v15 (2026-12-17): = v14 + the class strip has no Join button; its Meet link is plain text in the details (tap the
     strip). The admin has a Copy button on the strip's side that copies the whole class note — course, days a week,
     days, time (and other days' times), minutes and the link — ready to paste anywhere.
   v14 (2026-12-17): = v13 +
     · THE MIC TURNS OFF: a voice message stopped before the phone gave the mic is never left recording; the mic and its
       timers stop even when the browser does not say "stopped"; a chat taken off the page (the page drew it again)
       stops its recording at once, and so does a page left in the background. A chat drawn again in the same place
       replaces the old one. MQChat3.busy() tells a page not to redraw while someone records or types in a chat.
     · THE TIMER: counts whole seconds from the moment the mic really starts (0:00, 0:01 …), and only the digits change.
     · THE CLASS, ALWAYS IN SIGHT: the class card sits under the chat's name — course, days, time, minutes and a Join
       button on one strip; tap it for the other days' times and the link. It no longer scrolls away with the messages.
   v13 (2026-12-15): = v12 + (phase 4, clsdemo-phase4-v1.sql)
     · THE CLASS, AT THE TOP OF ITS CHAT: a class or batch chat opens with a short description card — how many days a
       week and which, the time (and other times on some days), minutes, the course and one Meet link to tap. The
       server works it out each time the chat opens (convo.desc), so a change in the class shows by itself.
       Tap the card to fold it; it stays folded on this device until the class changes.
   v12 (2026-12-15): = v11 +
     · the TEACHER of a class chat sees the hold line too (server: clsdemo-phase1-v1.sql sends convo.hold to the
       teacher): "Class on hold · calendar ended 12 Dec — what the student sends reaches the office only, until the
       class continues". It goes when the class continues (the next read).
   v11 (2026-12-11): = v10 +
     · ADMIN · ONLINE: a third tab beside Batches | Students — who has their page open right now, chat or no chat:
       Individual students · Batch students · Teachers (init options online() → clsdemo_online_a, openPerson(p)).
       A tap opens the chat when there is one, otherwise the class sheet / batch / teacher. Admin only.
   v10 (2026-12-11): · QUR'AN AYAH FULL SCREEN looks like the Ayah share page (share.html): the academy logo and name,
       the surah badge, the ayah in its own box with its number, the reciter, the gold play button with ⏮ ⏭, the
       bar with the times, manzilulquran.in at the foot. Still the one player: the card in the chat moves with it.
   v9 (2026-12-11): · QUR'AN AYAH: ⤢ on the card opens it full screen (big ayah text, the same player); ✕ or
       Escape or the phone's back closes it
     · a COVER CLASS: the teacher who covers sees the student's chat on the cover day ("Cover today", today's
       messages only — the server's clsdemo-cover-v2.sql)
   v8 (2026-12-10): · CLASS STATUS has two marks only: "✓ Class done" and "✕ No class today"
     · QUR'AN AYAH: a manzilulquran.in/share.html link in a message (the Ayah share link) shows as a player card —
       the surah, the ayah text and the recitation play right inside the chat, one ayah after the other; nobody
       leaves the chat. The chat list shows "📖 Qur'an · surah ayah".
     · MQChat3.sendText(kind, ref, text) — the teacher's Quran tool sends to the chosen students' chats
     · MQChat3.quran — the surah list and the share link, for the teacher's Quran tool
   v7 (2026-12-10): · CLASS STATUS — the teacher's button beside the emoji: "✓ Class done", "✕ Student didn't join",
       "✕ No class today" (today's date). It goes into the chat as a clear card that the student, the parent and the
       admin see; the chat list shows it too. Teachers only (server, clsdemo-phase-e.sql: kind 'status').
     · the emoji panel closes the easy way: the emoji button again (it turns into a keyboard), a tap on the message
       box, a tap anywhere outside, a swipe down on the panel, or Esc; ⌫ on the panel deletes the last character
     · swipe a message to the right to reply: it follows the finger, the reply arrow fills in, a little buzz
     · the admin, on a chat whose student is on hold (calendar ended, or the class paused): a line over the message
       box says the teacher does not see what the student sends — only the admin does (server: convo.hold)
     · loaded by the admin, teacher and student pages alike
   v6 (2026-12-09): a message from a student ON HOLD (paused, or the calendar / access ended) reaches the admin
   only (server, clsdemo-phase-c.sql: meta.ao). The admin's bubble says so; nothing changes for the student.
   v5 (2026-12-09): every chat shows who wrote each message by the name the academy registered (admin = "Admin");
   the admin is never listed among the members (server, clsdemo-phase-b.sql); a CLASS INVITE card can go into a
   batch chat too (teacher/admin) — on the student's batch page its Join opens that day in the batch calendar.
   v4 (2026-12-09): a batch's chat settings (on/off, students can send) live only in that batch
   (Batch sheet → Chat). Here the admin sees them and gets "Open batch" (init option openBatch(ref));
   the Chats list is the place to watch every chat together and reply.
   Server: clsdemo-chat-v2.sql (clsdemo_chat_a / _t / _s / _b). Styles: chat.v3.css.

   One module for the admin, teacher and student pages:
     MQChat3.init({ role: 'a'|'t'|'s', call: body => Promise<reply>, ns, join, onUnread, me })
     MQChat3.openInbox()                 full-screen list (admin: Batches | Students)
     MQChat3.open(kind, ref)             one chat, by class (plan) id or Batch ID
     MQChat3.mount(el, { kind, ref })    a chat inside a page area (teacher's student sheet)
     MQChat3.sendInvite(kind, ref, meta) class invite card (teacher/admin)
     MQChat3.has(kind, ref) / unread(kind, ref) / total() / refresh() / close()

   Speed:
     - realtime (Supabase broadcast) tells the page when to look; nothing polls
       while it is connected. Without it: inbox every 30 s, open chat every 8 s.
     - the inbox is one call; an open chat asks only for messages after the last one;
       what was seen before shows at once from the device (IndexedDB).
     - a message shows the moment Send is pressed (clock → ✓ → ✓✓ → blue).
     - files go straight to R2 with a link signed by the server for that one file;
       download links come with the messages.
     - typing and online are realtime signals only (no database writes).
   Published files are immutable; make chat.v14.js to change this one.
   ===================================================================== */
(function () {
  "use strict";
  if (window.MQChat3) return;

  var SBJS = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js";
  var MB = { image: 10, video: 25, voice: 10, audio: 20, pdf: 20, doc: 20 };
  var VIDEO_SEC = 60, VOICE_SEC = 300, PAGE = 40;
  var DOCS = {
    "application/pdf": "pdf", "application/msword": "doc", "text/plain": "doc", "application/rtf": "doc",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "doc",
    "application/vnd.ms-excel": "doc", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "doc",
    "application/vnd.ms-powerpoint": "doc", "application/vnd.openxmlformats-officedocument.presentationml.presentation": "doc",
    "application/vnd.oasis.opendocument.text": "doc"
  };
  var AUDIO = ["audio/mpeg", "audio/mp4", "audio/x-m4a", "audio/aac", "audio/ogg", "audio/wav", "audio/x-wav", "audio/webm", "audio/flac"];
  var VIDEO = ["video/mp4", "video/webm", "video/quicktime", "video/3gpp"];
  var IMAGE = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  var EMOJI = "😀 😁 😂 🤣 😊 😍 🥰 😘 🙂 😉 😇 🤗 🤔 😐 😴 😢 😭 😮 😅 🙏 👍 👎 👏 🙌 💪 🤝 ✌️ 👌 ❤️ 💚 💙 🌙 ⭐ ✨ 🔥 🎉 📚 📖 ✍️ 🕌 🕋 📿 ⏰ 📅 ✅ ❌ ❓ ❗ 💯 👋 🌹 🌸 🍃 ☀️ 🤲 ☝️ 😌 🥲 😎 🤩".split(" ");

  var ERR = {
    cannot_send: "You can't send messages here right now", files_off: "Files are not switched on yet",
    file_type: "This file type can't be sent", file_size: "This file is too big", video_long: "Videos can be up to 60 seconds",
    slow_down: "Too many files at once. Try again in a few minutes", no_chat: "This chat is not available",
    login: "Please sign in again", signed_out: "Please sign in again", cannot_delete: "This message can't be deleted now",
    no_file: "The file was not uploaded", bad_invite: "The invite is missing its date", offline: "No connection"
  };

  /* ---------------- small helpers ---------------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function linkify(s) {
    return esc(s).replace(/\bhttps?:\/\/[^\s<]+[^\s<.,;:!?)\]'"]/g, function (u) { return '<a href="' + u + '" target="_blank" rel="noopener noreferrer">' + u + "</a>"; }).replace(/\n/g, "<br>");
  }
  function pad(n) { return String(n).padStart(2, "0"); }
  function hm(t) { var d = new Date(t), h = d.getHours(), ap = h >= 12 ? "PM" : "AM"; return (h % 12 || 12) + ":" + pad(d.getMinutes()) + " " + ap; }
  function dkey(t) { var d = new Date(t); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function dayLabel(t) {
    var now = new Date(), k = dkey(t), y = new Date(now); y.setDate(y.getDate() - 1);
    if (k === dkey(now)) return "Today";
    if (k === dkey(y)) return "Yesterday";
    var d = new Date(t);
    if ((now - d) / 864e5 < 6) return d.toLocaleDateString("en-IN", { weekday: "long" });
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: d.getFullYear() === now.getFullYear() ? undefined : "numeric" });
  }
  function listTime(t) {
    if (!t) return "";
    var now = new Date(), k = dkey(t), y = new Date(now); y.setDate(y.getDate() - 1);
    if (k === dkey(now)) return hm(t);
    if (k === dkey(y)) return "Yesterday";
    var d = new Date(t);
    if ((now - d) / 864e5 < 6) return d.toLocaleDateString("en-IN", { weekday: "short" });
    return pad(d.getDate()) + "/" + pad(d.getMonth() + 1) + "/" + String(d.getFullYear()).slice(2);
  }
  function seenText(t) {
    if (!t) return "";
    var k = dkey(t), now = new Date(), y = new Date(now); y.setDate(y.getDate() - 1);
    if (Date.now() - t < 120000) return "online recently";
    if (k === dkey(now)) return "last seen today at " + hm(t);
    if (k === dkey(y)) return "last seen yesterday at " + hm(t);
    return "last seen " + new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  }
  function fsize(b) { return b < 1024 ? b + " B" : b < 1048576 ? Math.round(b / 1024) + " KB" : (b / 1048576).toFixed(1) + " MB"; }
  function mmss(ms) { var s = Math.max(0, Math.round((ms || 0) / 1000)); return Math.floor(s / 60) + ":" + pad(s % 60); }
  function fallbackCopy(t) { try { var a = document.createElement("textarea"); a.value = t; a.setAttribute("readonly", ""); a.style.cssText = "position:fixed;left:-9999px;top:0"; document.body.appendChild(a); a.select(); var r = document.execCommand("copy"); a.remove(); return r; } catch (e) { return false; } }
  var CPY = '<svg class="mq3-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2.5"/><path d="M15.5 8.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5"/></svg>';
  function mmssF(ms) { var s = Math.max(0, Math.floor((ms || 0) / 1000)); return Math.floor(s / 60) + ":" + pad(s % 60); }   /* v14: a running timer */
  function hue(s) { var h = 0; s = String(s || ""); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return h; }
  function initials(n) { var p = String(n || "?").trim().split(/\s+/); return ((p[0] || "?")[0] + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase(); }
  function rid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function debounce(fn, ms) { var t = 0; return function () { clearTimeout(t); t = setTimeout(fn, ms); }; }
  function bigEmoji(s) { s = String(s || "").trim(); return s.length <= 12 && /^(\p{Extended_Pictographic}|️|‍|\s)+$/u.test(s); }
  function $(sel, el) { return (el || document).querySelector(sel); }

  var ICON = {
    book: '<path d="M4 5.5A2.5 2.5 0 016.5 3H20v15H6.5A2.5 2.5 0 004 20.5z"/><path d="M4 20.5A2.5 2.5 0 016.5 18H20v3H6.5A2.5 2.5 0 014 20.5z"/><path d="M9 7.5h7"/>',
    back: '<path d="M15 5l-7 7 7 7"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/>',
    more: '<circle cx="12" cy="5.5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="18.5" r="1.4"/>',
    send: '<path d="M4 12l16-8-6 16-2.5-6.5z"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/>',
    clip: '<path d="M20 11.5l-8 8a5 5 0 01-7-7l8.5-8.5a3.3 3.3 0 014.7 4.7L9.7 17.2a1.6 1.6 0 01-2.3-2.3L15 7.3"/>',
    emoji: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14.5a4.2 4.2 0 007 0"/><circle cx="9.3" cy="10" r=".9"/><circle cx="14.7" cy="10" r=".9"/>',
    cam: '<path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', img: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M5 18l5-5 3.5 3.5L16 14l3.5 3.5"/>',
    doc: '<path d="M6.5 3.5h7l4.5 4.5v12.5h-11.5z"/><path d="M13.5 3.5V8H18"/>', music: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>', pause: '<path d="M8 5.5h3v13H8zM13.5 5.5h3v13h-3z" fill="currentColor"/>',
    reply: '<path d="M10 7L5 12l5 5"/><path d="M5.5 12H14a5 5 0 015 5v1"/>', copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V5.5a1 1 0 00-1-1h-9a1 1 0 00-1 1v9a1 1 0 001 1h3"/>',
    trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 12.5h8L17 7"/>', info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.4"/>',
    down: '<path d="M6 9.5l6 6 6-6"/>', users: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19a5.5 5.5 0 0111 0"/><circle cx="16.8" cy="9.5" r="2.5"/><path d="M15.5 14.4A4.6 4.6 0 0121 19"/>',
    lock: '<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M8.5 11V8a3.5 3.5 0 017 0v3"/>', stop: '<rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor"/>',
    video: '<rect x="3.5" y="6.5" width="12" height="11" rx="2"/><path d="M15.5 10.5l5-3v9l-5-3z"/>', alert: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5.5M12 16.2v.3"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>', status: '<circle cx="12" cy="12" r="8.5"/><path d="M8.2 12.3l2.6 2.6 5-5.4"/>',
    kbd: '<rect x="3" y="6.5" width="18" height="11" rx="2"/><path d="M7 10h.01M10 10h.01M13 10h.01M16 10h.01M7.5 14h9"/>', bksp: '<path d="M21 6H9l-6 6 6 6h12z"/><path d="M12.5 9.5l5 5M17.5 9.5l-5 5"/>', shield: '<path d="M12 3.5l7 3v5c0 4.5-3 7.6-7 9-4-1.4-7-4.5-7-9v-5z"/>', retry: '<path d="M19 12a7 7 0 11-2.1-5M19 4.5V9h-4.5"/>'
  };
  function ic(n, cls) { return '<svg class="mq3-i' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" aria-hidden="true">' + ICON[n] + "</svg>"; }
  var TICK = {
    wait: '<svg class="mq3-tk wait" viewBox="0 0 16 16" aria-label="Sending"><circle cx="8" cy="8" r="5.6"/><path d="M8 5v3.3l2 1.3"/></svg>',
    fail: '<svg class="mq3-tk fail" viewBox="0 0 16 16" aria-label="Not sent"><circle cx="8" cy="8" r="6.3"/><path d="M8 4.6v4.2M8 11v.3"/></svg>',
    sent: '<svg class="mq3-tk" viewBox="0 0 18 12" aria-label="Sent"><path d="M2.5 6.5l3.2 3L13 2.5"/></svg>',
    dlv: '<svg class="mq3-tk" viewBox="0 0 18 12" aria-label="Delivered"><path d="M1.5 6.5l3.2 3L11.8 2.5M7.6 9.2l.3.3L15.2 2.5"/></svg>',
    read: '<svg class="mq3-tk read" viewBox="0 0 18 12" aria-label="Read"><path d="M1.5 6.5l3.2 3L11.8 2.5M7.6 9.2l.3.3L15.2 2.5"/></svg>'
  };

  /* ---------------- state ---------------- */
  var S = {
    o: null, role: "", me: "", files: false, ready: false,
    items: [], byId: new Map(), byRef: new Map(),
    conv: new Map(), views: new Set(), overlay: null,
    rt: { client: null, chans: new Map(), started: false, admin: "" },
    inboxBusy: null, inboxAgain: false, lastInbox: 0, tmp: 0, audio: null, playing: null, speed: 1,
    sound: null, toastT: 0, prevLast: new Map(), firstInbox: true, title: document.title
  };

  /* ---------------- device cache (IndexedDB) ---------------- */
  var DB = {
    p: null,
    db: function () {
      if (this.p) return this.p;
      this.p = new Promise(function (ok) {
        try {
          var r = indexedDB.open("mqchat3", 1);
          r.onupgradeneeded = function () { r.result.createObjectStore("kv"); };
          r.onsuccess = function () { ok(r.result); };
          r.onerror = function () { ok(null); };
        } catch (e) { ok(null); }
      });
      return this.p;
    },
    get: function (k) {
      return this.db().then(function (db) {
        if (!db) return null;
        return new Promise(function (ok) { try { var q = db.transaction("kv").objectStore("kv").get(S.o.ns + "|" + k); q.onsuccess = function () { ok(q.result || null); }; q.onerror = function () { ok(null); }; } catch (e) { ok(null); } });
      });
    },
    set: function (k, v) {
      this.db().then(function (db) { if (!db) return; try { db.transaction("kv", "readwrite").objectStore("kv").put(v, S.o.ns + "|" + k); } catch (e) {} });
    }
  };
  var saveSoon = new Map();
  function saveConv(c) {
    clearTimeout(saveSoon.get(c.id));
    saveSoon.set(c.id, setTimeout(function () {
      var keep = c.msgs.filter(function (m) { return m.id > 0; }).slice(-60);
      DB.set("c:" + c.id, { msgs: keep, rc: c.rc, seen: c.seen, more: c.more || keep.length >= 60 });
    }, 900));
  }

  /* ---------------- talking to the server ---------------- */
  function call(body) {
    return Promise.resolve().then(function () { return S.o.call(body); })
      .then(function (r) { return r || { result: "error", error: "offline" }; }, function () { return { result: "error", error: "offline" }; });
  }
  function conv(id) {
    var c = S.conv.get(id);
    if (!c) { c = { id: id, msgs: [], rc: {}, seen: {}, more: false, loaded: false, busy: false, again: false, typing: new Map(), online: new Set(), lastFetch: 0, readSent: 0 }; S.conv.set(id, c); }
    return c;
  }
  function itemOf(id) { return S.byId.get(id) || null; }
  function canSend(it) { return !!(it && it.cs); }

  function loadInbox() {
    if (S.inboxBusy) { S.inboxAgain = true; return S.inboxBusy; }
    S.inboxBusy = call({ action: "inbox" }).then(function (r) {
      S.lastInbox = Date.now();
      if (r.result === "success") { applyInbox(r); DB.set("inbox", { items: r.items, me: r.me, files: r.files, art: r.art || "" }); }
      else if (r.error === "login" || r.error === "signed_out") paintAll();
    }).then(function () {
      S.inboxBusy = null;
      if (S.inboxAgain) { S.inboxAgain = false; loadInbox(); }
    });
    return S.inboxBusy;
  }
  var inboxSoon = debounce(loadInbox, 300);

  function applyInbox(r, fromCache) {
    S.me = r.me || S.me; S.files = !!r.files; if (r.art) S.rt.admin = r.art;
    var old = S.prevLast, fresh = new Map();
    S.items = (r.items || []).slice();
    S.byId = new Map(); S.byRef = new Map();
    S.items.forEach(function (it) {
      S.byId.set(it.c, it); S.byRef.set(it.k + ":" + it.ref, it);
      var c = S.conv.get(it.c);
      if (c && isOnScreen(it.c)) it.u = 0;
      fresh.set(it.c, it.lm ? it.lm.id : 0);
      if (!fromCache && !S.firstInbox && it.lm && it.lm.s !== S.me && it.lm.id > (old.get(it.c) || 0) && !isOnScreen(it.c) && !it.lm.x) newMsgAlert(it);
    });
    if (!fromCache) { S.prevLast = fresh; S.firstInbox = false; }
    S.ready = true;
    syncTopics();
    paintAll();
    notifyUnread();
  }

  function notifyUnread() {
    var total = 0, map = {};
    S.items.forEach(function (it) { if (it.on || S.role === "a") { total += it.u || 0; map[it.k + ":" + it.ref] = it.u || 0; } });
    if (typeof S.o.onUnread === "function") { try { S.o.onUnread(total, map); } catch (e) {} }
    document.querySelectorAll("[data-mq3-badge]").forEach(function (b) { b.textContent = total > 99 ? "99+" : String(total); b.hidden = !total; });
    var base = document.title.replace(/^\(\d+\+?\)\s*/, "");
    document.title = total && document.hidden ? "(" + total + ") " + base : base;
  }

  function isOnScreen(id) {
    if (document.hidden) return false;
    var on = false;
    S.views.forEach(function (v) { if (v.id === id && v.visible()) on = true; });
    return on;
  }

  /* ---------------- one chat: fetch, merge ---------------- */
  function maxId(c) { var m = 0; c.msgs.forEach(function (x) { if (x.id > m) m = x.id; }); return m; }
  function minId(c) { for (var i = 0; i < c.msgs.length; i++) if (c.msgs[i].id > 0) return c.msgs[i].id; return 0; }
  function sortMsgs(c) {
    c.msgs.sort(function (a, b) { var ai = a.id > 0 ? a.id : 1e15 + a.t, bi = b.id > 0 ? b.id : 1e15 + b.t; return ai - bi; });
  }
  function merge(c, list) {
    var at = new Map(); c.msgs.forEach(function (m, i) { if (m.id > 0) at.set(m.id, i); });
    var added = 0;
    (list || []).forEach(function (m) {
      if (at.has(m.id)) { var old = c.msgs[at.get(m.id)]; if (old.f && m.f && !m.f.u) m.f.u = old.f.u; c.msgs[at.get(m.id)] = m; }
      else {
        var li = m.s === S.me ? c.msgs.findIndex(function (x) { return x.id < 0 && x.cid && x.cid === m.cid; }) : -1;
        if (li >= 0) c.msgs[li] = m; else { c.msgs.push(m); added++; }
      }
    });
    sortMsgs(c);
    return added;
  }
  function applyFetch(c, r) {
    if (r.rc) c.rc = r.rc;
    if (r.seen) c.seen = r.seen;
    if (r.convo) {
      var it = itemOf(c.id);
      if (it) { it.cs = r.convo.cs; it.on = r.convo.on; it.as = r.convo.as; var h0 = JSON.stringify(it.hold || null); it.hold = r.convo.hold || null; if (JSON.stringify(it.hold) !== h0) paintHoldAll(c.id); }
      if (r.convo.desc !== undefined) {                                                      /* v13 */
        S.desc = S.desc || {}; var d0 = JSON.stringify(S.desc[c.id] || null); S.desc[c.id] = r.convo.desc || null;
        if (JSON.stringify(S.desc[c.id]) !== d0) S.views.forEach(function (v) { if (v.id === c.id && v.paintDesc) v.paintDesc(); });
      }
    }
    if (typeof r.files === "boolean") S.files = r.files;
  }
  function fetchFirst(id) {
    var c = conv(id);
    if (c.busy) { c.again = true; return Promise.resolve(); }
    c.busy = true;
    return call({ action: "fetch", c: id, limit: PAGE, read: isOnScreen(id) }).then(function (r) {
      c.busy = false; c.lastFetch = Date.now();
      if (r.result !== "success") { paintConv(id, "error", r.error); return; }
      var pend = c.msgs.filter(function (m) { return m.id < 0; });
      c.msgs = []; merge(c, r.msgs); c.msgs = c.msgs.concat(pend);
      c.more = !!r.more; c.loaded = true; applyFetch(c, r);
      if (isOnScreen(id)) { c.readSent = maxId(c); clearUnread(id); }
      paintConv(id, "all"); saveConv(c);
      if (c.again) { c.again = false; fetchNew(id); }
    });
  }
  function fetchNew(id) {
    var c = conv(id);
    if (!c.loaded) return fetchFirst(id);
    if (c.busy) { c.again = true; return Promise.resolve(); }
    c.busy = true;
    return call({ action: "fetch", c: id, after: maxId(c) || 0, read: isOnScreen(id) }).then(function (r) {
      c.busy = false; c.lastFetch = Date.now();
      if (r.result !== "success") return;
      var n = merge(c, r.msgs); applyFetch(c, r);
      if (isOnScreen(id)) { c.readSent = Math.max(c.readSent, maxId(c)); clearUnread(id); }
      paintConv(id, n ? "new" : "ticks"); if (n) saveConv(c);
      if (c.again) { c.again = false; fetchNew(id); }
    });
  }
  function fetchOlder(id) {
    var c = conv(id);
    if (!c.more || c.olderBusy || !c.loaded) return Promise.resolve(false);
    c.olderBusy = true;
    return call({ action: "fetch", c: id, before: minId(c), limit: PAGE }).then(function (r) {
      c.olderBusy = false;
      if (r.result !== "success") return false;
      merge(c, r.msgs); c.more = !!r.more;
      paintConv(id, "older");
      return true;
    });
  }
  function clearUnread(id) {
    var it = itemOf(id); if (!it || !it.u) return;
    it.u = 0; paintLists(); notifyUnread();
  }
  // mark read when new messages arrive on screen (fetch with read:true already does it; this covers live appends)
  var readSoon = debounce(function () {
    S.views.forEach(function (v) {
      if (!v.id || !v.visible() || document.hidden) return;
      var c = conv(v.id), top = maxId(c);
      if (top > c.readSent) { c.readSent = top; call({ action: "read", c: v.id, id: top }); clearUnread(v.id); }
    });
  }, 700);

  /* ---------------- sending ---------------- */
  function localMsg(id, fields) {
    var m = Object.assign({ id: -(++S.tmp), cid: rid(), s: S.me, n: "", t: Date.now(), st: "wait" }, fields);
    var c = conv(id); c.msgs.push(m); paintConv(id, "mine");
    return m;
  }
  function deliver(id, m) {
    m.st = "wait"; paintMsg(id, m);
    var body = { action: "send", c: id, cid: m.cid };
    if (m.k === "text") body.b = m.b;
    if (m.k === "invite") { body.k = "invite"; body.meta = m.meta; }
    if (m.k === "status") { body.k = "status"; body.meta = m.meta; }
    if (m.fid) { body.f = m.fid; body.b = m.b || ""; }
    if (m.r) body.r = m.r;
    return call(body).then(function (r) {
      var c = conv(id);
      if (r.result === "success" && r.m) {
        var i = c.msgs.indexOf(m);
        if (m.local && r.m.f) r.m.f.local = m.local;
        if (i >= 0) c.msgs[i] = r.m; else merge(c, [r.m]);
        sortMsgs(c); paintConv(id, "all-keep"); saveConv(c); bumpItem(id, r.m);
        return true;
      }
      m.st = "fail"; m.err = r.error; paintMsg(id, m);
      if (r.error && r.error !== "offline") toast(ERR[r.error] || "Could not send");
      return false;
    });
  }
  function bumpItem(id, m) {
    var it = itemOf(id); if (!it) return;
    it.lm = { id: m.id, s: m.s, n: m.n, k: m.k, b: String(m.b || "").slice(0, 90), t: m.t, x: false };
    S.items.sort(function (a, b) { return ((b.lm && b.lm.id) || 0) - ((a.lm && a.lm.id) || 0); });
    S.prevLast.set(id, m.id);
    paintLists();
  }
  function sendText(id, text, reply) {
    text = String(text || "").replace(/\s+$/, "");
    if (!text.trim()) return;
    var m = localMsg(id, { k: "text", b: text, r: reply ? reply.id : null, q: reply ? quoteOf(reply) : null });
    deliver(id, m);
  }
  function quoteOf(m) { return { id: m.id, s: m.s, n: m.n, k: m.k, b: String(m.b || "").slice(0, 140) }; }
  window.addEventListener("online", function () {
    S.conv.forEach(function (c) { c.msgs.forEach(function (m) { if (m.id < 0 && m.st === "fail" && m.err === "offline" && !m.fileFail) deliver(c.id, m); }); });
    loadInbox();
  });

  /* ---------------- files ---------------- */
  function kindOf(file) {
    var t = String(file.type || "").toLowerCase();
    if (IMAGE.indexOf(t) >= 0) return "image";
    if (VIDEO.indexOf(t) >= 0) return "video";
    if (AUDIO.indexOf(t) >= 0) return "audio";
    if (DOCS[t]) return DOCS[t];
    var ext = String(file.name || "").split(".").pop().toLowerCase();
    var byExt = { pdf: "application/pdf", doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", txt: "text/plain",
      xls: "application/vnd.ms-excel", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", ppt: "application/vnd.ms-powerpoint",
      pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation", m4a: "audio/mp4", mp3: "audio/mpeg", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", mp4: "video/mp4", mov: "video/quicktime" };
    if (byExt[ext]) { file._mime = byExt[ext]; return kindOf({ type: byExt[ext] }); }
    return "";
  }
  function canvasBlob(cv, type, q) { return new Promise(function (ok) { cv.toBlob(function (b) { ok(b); }, type, q); }); }
  function loadImg(file) {
    return new Promise(function (ok, bad) { var u = URL.createObjectURL(file), im = new Image(); im.onload = function () { ok(im); }; im.onerror = bad; im.src = u; });
  }
  function shrinkImage(file) {
    var src;
    var get = (window.createImageBitmap ? createImageBitmap(file, { imageOrientation: "from-image" }) : Promise.reject()).catch(function () { return loadImg(file); });
    return get.then(function (b) {
      src = b;
      var W = b.width || b.naturalWidth, H = b.height || b.naturalHeight, sc = Math.min(1, 1600 / Math.max(W, H));
      var w = Math.round(W * sc), h = Math.round(H * sc), cv = document.createElement("canvas");
      cv.width = w; cv.height = h; cv.getContext("2d").drawImage(b, 0, 0, w, h);
      var t = document.createElement("canvas"), ts = 28 / Math.max(w, h); t.width = Math.max(1, Math.round(w * ts)); t.height = Math.max(1, Math.round(h * ts));
      t.getContext("2d").drawImage(cv, 0, 0, t.width, t.height);
      var th = t.toDataURL("image/jpeg", 0.5);
      if (file.type === "image/gif") return { blob: file, mime: "image/gif", w: w, h: h, th: th };
      return canvasBlob(cv, "image/jpeg", 0.82).then(function (bl) {
        var keep = bl && (bl.size < file.size || IMAGE.indexOf(file.type) < 0) ? bl : file;
        return { blob: keep, mime: keep === file ? file.type : "image/jpeg", w: w, h: h, th: th };
      });
    }).finally(function () { try { if (src && src.close) src.close(); } catch (e) {} });
  }
  function videoInfo(file) {
    return new Promise(function (ok, bad) {
      var v = document.createElement("video"), u = URL.createObjectURL(file), done = false;
      v.preload = "metadata"; v.muted = true; v.playsInline = true; v.src = u;
      var fail = setTimeout(function () { if (!done) { done = true; ok({ dur: 0, w: 0, h: 0, th: "" }); } }, 6000);
      v.onloadedmetadata = function () { v.currentTime = Math.min(0.4, (v.duration || 1) / 2); };
      v.onseeked = function () {
        if (done) return; done = true; clearTimeout(fail);
        var w = v.videoWidth, h = v.videoHeight, cv = document.createElement("canvas"), s = 220 / Math.max(w || 1, h || 1);
        cv.width = Math.max(1, Math.round(w * s)); cv.height = Math.max(1, Math.round(h * s));
        try { cv.getContext("2d").drawImage(v, 0, 0, cv.width, cv.height); } catch (e) {}
        var th = ""; try { th = cv.toDataURL("image/jpeg", 0.6); } catch (e) {}
        if (th.length > 11500) th = "";
        ok({ dur: Math.round((v.duration || 0) * 1000), w: w, h: h, th: th });
      };
      v.onerror = function () { if (!done) { done = true; clearTimeout(fail); bad(new Error("video")); } };
    });
  }
  function put(m, url, blob, mime) {
    return new Promise(function (ok, bad) {
      var x = new XMLHttpRequest(); m.xhr = x;
      x.open("PUT", url); x.setRequestHeader("Content-Type", mime);
      x.upload.onprogress = function (e) { if (e.lengthComputable) { m.p = e.loaded / e.total; progress(m); } };
      x.onload = function () { m.xhr = null; x.status >= 200 && x.status < 300 ? ok() : bad(new Error("HTTP " + x.status)); };
      x.onerror = function () { m.xhr = null; bad(new Error("offline")); };
      x.onabort = function () { m.xhr = null; bad(new Error("abort")); };
      x.send(blob);
    });
  }
  function progress(m) {
    document.querySelectorAll('.mq3-row[data-id="' + m.id + '"] .mq3-ring').forEach(function (r) { r.style.setProperty("--p", Math.round((m.p || 0) * 100)); });
  }
  // prepare → local bubble at once → upload link → straight to R2 → send
  function sendFile(id, file, caption, reply, preset) {
    var kind = preset && preset.kind || kindOf(file);
    var mime = preset && preset.mime || file._mime || String(file.type || "").split(";")[0].toLowerCase();
    if (!kind) { toast(ERR.file_type); return; }
    if (file.size > MB[kind] * 1048576 && kind !== "image") { toast("This file is too big (max " + MB[kind] + " MB)"); return; }
    var local = URL.createObjectURL(file);
    var m = localMsg(id, { k: kind, b: caption || "", st: "up", p: 0, r: reply ? reply.id : null, q: reply ? quoteOf(reply) : null,
      f: { k: kind, m: mime, z: file.size, nm: file.name || "", meta: preset && preset.meta || {}, local: local } });
    var prep = kind === "image" ? shrinkImage(file) : kind === "video" ? videoInfo(file).then(function (v) { return { blob: file, mime: mime, w: v.w, h: v.h, dur: v.dur, th: v.th }; })
      : Promise.resolve({ blob: file, mime: mime });
    prep.then(function (pp) {
      if (m.cancel) throw new Error("abort");
      if (kind === "video" && pp.dur > VIDEO_SEC * 1000 + 900) { throw new Error("video_long"); }
      if (pp.blob.size > MB[kind] * 1048576) throw new Error("file_size");
      var meta = Object.assign({}, m.f.meta, pp.w ? { w: pp.w, h: pp.h } : {}, pp.dur ? { dur: pp.dur } : {}, pp.th ? { th: pp.th } : {});
      m.f.meta = meta; m.f.m = pp.mime; m.f.z = pp.blob.size; paintMsg(id, m);
      return call({ action: "upload", c: id, kind: kind, mime: pp.mime, size: pp.blob.size, name: file.name || "", meta: meta }).then(function (r) {
        if (r.result !== "success") throw new Error(r.error || "offline");
        m.fid = r.f;
        return put(m, r.url, pp.blob, (r.h && r.h["Content-Type"]) || pp.mime);
      });
    }).then(function () {
      m.st = "wait"; m.local = local; paintMsg(id, m);
      return deliver(id, m);
    }).catch(function (e) {
      var why = e && e.message;
      if (why === "abort") { removeLocal(id, m); return; }
      m.st = "fail"; m.fileFail = true; m.retry = function () { removeLocal(id, m); sendFile(id, file, caption, reply, preset); };
      paintMsg(id, m);
      toast(ERR[why] || (why === "file_size" ? "This file is too big (max " + MB[kind] + " MB)" : "Upload failed. Tap to retry"));
    });
  }
  function removeLocal(id, m) {
    var c = conv(id), i = c.msgs.indexOf(m);
    if (i >= 0) c.msgs.splice(i, 1);
    paintConv(id, "all-keep");
  }

  /* ---------------- voice notes ---------------- */
  function pickMime() {
    var opts = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4", "audio/webm"];
    for (var i = 0; i < opts.length; i++) if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(opts[i])) return opts[i];
    return "";
  }
  function Recorder(onTick) {
    var R = { on: false, t0: 0, chunks: [], wave: [], dead: false };
    var kill = function (st) { try { (st || R.stream).getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} };
    R.start = function () {
      if (!navigator.mediaDevices || !window.MediaRecorder) return Promise.reject(new Error("unsupported"));
      return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1, sampleRate: 48000 } }).then(function (st) {
        if (R.dead) { kill(st); throw new Error("stopped"); }            /* v14: stopped while the phone was asking for the mic */
        R.stream = st;
        try { st.getTracks().forEach(function (t) { t.onended = function () { if (R.on && R.onLost) R.onLost(); }; }); } catch (e) {}
        var mt = pickMime(), isAac = /mp4/.test(mt);
        R.rec = new MediaRecorder(st, mt ? { mimeType: mt, audioBitsPerSecond: isAac ? 64000 : 48000 } : { audioBitsPerSecond: 48000 });
        R.rec.ondataavailable = function (e) { if (e.data && e.data.size) R.chunks.push(e.data); };
        try {
          var AC = window.AudioContext || window.webkitAudioContext; R.ac = new AC();
          var an = R.ac.createAnalyser(); an.fftSize = 1024; R.ac.createMediaStreamSource(st).connect(an);
          var buf = new Uint8Array(an.fftSize);
          R.iv = setInterval(function () {
            an.getByteTimeDomainData(buf); var s = 0;
            for (var i = 0; i < buf.length; i++) { var v = (buf[i] - 128) / 128; s += v * v; }
            R.wave.push(Math.min(1, Math.sqrt(s / buf.length) * 3.2));
          }, 80);
        } catch (e) {}
        R.rec.start(250); R.on = true; R.t0 = Date.now(); onTick(0, R.wave);
        R.tk = setInterval(function () { if (R.dead) return; var ms = Date.now() - R.t0; onTick(ms, R.wave); if (ms >= VOICE_SEC * 1000) R.onLimit && R.onLimit(); }, 100);
      });
    };
    R.stop = function () {
      return new Promise(function (ok) {
        R.dead = true; clearInterval(R.tk); clearInterval(R.iv);
        var ms = R.t0 ? Date.now() - R.t0 : 0, done = false;
        var end = function () {
          if (done) return; done = true; clearTimeout(R.fb);
          kill();
          try { R.ac && R.ac.state !== "closed" && R.ac.close(); } catch (e) {}
          R.on = false;
          var type = (R.rec && R.rec.mimeType) || "audio/webm";
          ok({ blob: new Blob(R.chunks, { type: type }), mime: type.split(";")[0], ms: ms, wave: bars48(R.wave) });
        };
        if (R.rec && R.rec.state !== "inactive") { R.rec.onstop = end; R.fb = setTimeout(end, 1500); try { R.rec.stop(); } catch (e) { end(); } } else end();
      });
    };
    return R;
  }
  function bars48(w) {
    var out = [], n = 48;
    if (!w.length) { for (var j = 0; j < n; j++) out.push(4); return out; }
    for (var i = 0; i < n; i++) {
      var a = Math.floor(i * w.length / n), b = Math.max(a + 1, Math.floor((i + 1) * w.length / n)), mx = 0;
      for (var k = a; k < b && k < w.length; k++) if (w[k] > mx) mx = w[k];
      out.push(Math.max(2, Math.round(mx * 31)));
    }
    return out;
  }

  /* ---------------- audio player (one for all) ---------------- */
  function player() {
    if (S.audio) return S.audio;
    var a = new Audio(); a.preload = "none";
    a.addEventListener("timeupdate", function () { paintPlay(); });
    a.addEventListener("ended", function () { S.playing = null; paintPlay(true); });
    a.addEventListener("pause", function () { paintPlay(true); });
    a.addEventListener("play", function () { paintPlay(true); });
    S.audio = a; return a;
  }
  function togglePlay(id, mid) {
    var m = findMsg(id, mid); if (!m || !m.f) return;
    var a = player(), src = m.f.local || m.f.u;
    if (!src) return;
    if (S.playing === mid) { a.paused ? a.play() : a.pause(); return; }
    S.playing = mid; a.src = src; a.playbackRate = S.speed; a.play().catch(function () { toast("Can't play this audio"); });
    paintPlay(true);
  }
  function paintPlay(all) {
    var a = S.audio;
    document.querySelectorAll(".mq3-voice").forEach(function (el) {
      var on = String(S.playing) === el.dataset.m, playing = on && a && !a.paused;
      if (all || on) {
        var b = el.querySelector(".mq3-pl"); if (b) b.innerHTML = ic(playing ? "pause" : "play");
        el.classList.toggle("on", on);
      }
      if (on && a && a.duration) {
        el.style.setProperty("--p", (a.currentTime / a.duration * 100).toFixed(1) + "%");
        var d = el.querySelector(".mq3-vd"); if (d) d.textContent = mmss(a.currentTime * 1000);
      } else if (all && !on) el.style.setProperty("--p", "0%");
    });
  }
  function findMsg(id, mid) { var c = S.conv.get(id); if (!c) return null; mid = +mid; for (var i = 0; i < c.msgs.length; i++) if (c.msgs[i].id === mid) return c.msgs[i]; return null; }

  /* ---------------- realtime ---------------- */
  function rtStart() {
    if (S.rt.started) return; S.rt.started = true;
    var url = (S.o.sbUrl || window.MQ_SUPABASE_URL || "").trim(), key = (S.o.sbKey || window.MQ_SUPABASE_KEY || "").trim();
    if (!url || !key) return;
    var go = function () {
      try {
        S.rt.client = window.supabase.createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "mq3-rt" } });
        syncTopics();
      } catch (e) {}
    };
    if (window.supabase && window.supabase.createClient) return go();
    var s = document.createElement("script"); s.src = SBJS; s.async = true; s.onload = go; document.head.appendChild(s);
  }
  function rtOk() {
    var any = false, all = true;
    S.rt.chans.forEach(function (ch) { any = true; if (!ch._ok) all = false; });
    return any && all;
  }
  function wantTopics() {
    var w = new Set();
    if (S.role === "a") {
      if (S.rt.admin) w.add(S.rt.admin);
      S.views.forEach(function (v) { var it = v.id && itemOf(v.id); if (it && it.rt) w.add(it.rt); });
    } else S.items.forEach(function (it) { if (it.on && it.rt) w.add(it.rt); });
    return w;
  }
  function syncTopics() {
    if (!S.rt.client || !S.me) return;
    var want = wantTopics();
    want.forEach(function (t) { if (!S.rt.chans.has(t)) join(t); });
    S.rt.chans.forEach(function (ch, t) { if (!want.has(t)) { try { S.rt.client.removeChannel(ch); } catch (e) {} S.rt.chans.delete(t); } });
  }
  function join(topic) {
    var ch = S.rt.client.channel(topic, { config: { broadcast: { self: false }, presence: { key: S.me }, private: false } });
    ch.on("broadcast", { event: "*" }, function (msg) { onSignal(topic, msg.event, msg.payload || {}); });
    if (topic.indexOf("mqc-") === 0) ch.on("presence", { event: "sync" }, function () { onPresence(topic, ch); });
    ch.subscribe(function (status) {
      var was = ch._ok; ch._ok = status === "SUBSCRIBED";
      if (ch._ok && S.role !== "a" && topic.indexOf("mqc-") === 0) { try { ch.track({ w: S.me }); } catch (e) {} }
      if (ch._ok && was === false) { inboxSoon(); S.views.forEach(function (v) { if (v.id) fetchNew(v.id); }); }
      if (!ch._ok && status !== "CLOSED") ch._ok = false;
    });
    ch._ok = undefined;
    S.rt.chans.set(topic, ch);
  }
  function convByTopic(topic) { for (var i = 0; i < S.items.length; i++) if (S.items[i].rt === topic) return S.items[i]; return null; }
  function onSignal(topic, ev, p) {
    var id = p.c;
    if (ev === "m") {
      if (p.s === S.me && conv(id).msgs.some(function (m) { return m.id === p.id; })) return;
      inboxSoon();
      if (anyView(id)) fetchNew(id);
    } else if (ev === "x") {
      var m = findMsg(id, p.id);
      if (m) { m.x = true; m.b = ""; delete m.f; paintConv(id, "all-keep"); saveConv(conv(id)); }
      inboxSoon();
    } else if (ev === "r") {
      if (p.w && p.w !== S.me) { var c = conv(id); if (c.rc[p.w] || c.loaded) { c.rc[p.w] = [p.r || 0, p.d || 0]; paintConv(id, "ticks"); } }
      if (S.role === "a" || p.w === S.me) return;
    } else if (ev === "s") {
      var it = itemOf(id);
      if (it) { it.on = !!p.on; it.as = !!p.as; it.cs = S.role === "a" || S.role === "t" ? it.on : it.on && (it.k === "class" || it.as); }
      paintAll(); inboxSoon();
    } else if (ev === "t") {
      if (!p.w || p.w === S.me) return;
      var it2 = convByTopic(topic) || itemOf(id); if (!it2) return;
      var c2 = conv(it2.c); c2.typing.set(p.w, { n: p.n || "", until: Date.now() + 4500 });
      paintTyping(it2.c);
      setTimeout(function () { paintTyping(it2.c); }, 4700);
    }
  }
  function onPresence(topic, ch) {
    var it = convByTopic(topic); if (!it) return;
    var c = conv(it.c), st = ch.presenceState(), on = new Set();
    Object.keys(st).forEach(function (k) { (st[k] || []).forEach(function (p) { if (p && p.w) on.add(p.w); }); });
    c.online = on; paintHead(it.c);
  }
  function anyView(id) { var f = false; S.views.forEach(function (v) { if (v.id === id) f = true; }); return f; }
  var lastTyping = 0;
  function sendTyping(id) {
    if (S.role === "a" || Date.now() - lastTyping < 2500) return;
    var it = itemOf(id), ch = it && S.rt.chans.get(it.rt);
    if (!ch || !ch._ok) return;
    lastTyping = Date.now();
    try { ch.send({ type: "broadcast", event: "t", payload: { c: id, w: S.me, n: S.o.myName || "" } }); } catch (e) {}
  }
  // without realtime: a gentle look every few seconds
  setInterval(function () {
    if (!S.o || !S.ready || document.hidden) return;
    if (rtOk()) { if (Date.now() - S.lastInbox > 300000) loadInbox(); return; }
    if (Date.now() - S.lastInbox > (S.items.length ? 30000 : 120000)) loadInbox();
    S.views.forEach(function (v) { if (v.id && v.visible() && Date.now() - conv(v.id).lastFetch > 8000) fetchNew(v.id); });
  }, 4000);
  document.addEventListener("visibilitychange", function () {
    if (!S.o || document.hidden) { notifyUnread(); return; }
    notifyUnread();
    if (Date.now() - S.lastInbox > 15000) loadInbox();
    S.views.forEach(function (v) { if (v.id && v.visible()) fetchNew(v.id); });
    readSoon();
  });

  /* ---------------- toast + new message alert ---------------- */
  function toast(t) {
    var d = document.createElement("div"); d.className = "mq3-toast"; d.textContent = t; d.setAttribute("role", "status");
    document.body.appendChild(d); requestAnimationFrame(function () { d.classList.add("in"); });
    setTimeout(function () { d.classList.remove("in"); setTimeout(function () { d.remove(); }, 300); }, 2600);
  }
  function ping() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      if (!S.sound) S.sound = new AC();
      var ac = S.sound; if (ac.state === "suspended") ac.resume();
      [[880, 0], [1320, 0.09]].forEach(function (n) {
        var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + n[1];
        o.frequency.value = n[0]; o.type = "sine"; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.18);
      });
    } catch (e) {}
  }
  function newMsgAlert(it) {
    if (S.o.alerts === false) return;
    ping();
    if (S.overlay && !S.overlay.root.hidden) return;
    var old = $(".mq3-pop"); if (old) old.remove();
    var who = it.k === "batch" || S.role === "a" ? (it.lm.s === "a" ? "Admin" : it.lm.n) : it.lm.s === "a" ? "Admin" : it.ti;
    var d = document.createElement("button"); d.type = "button"; d.className = "mq3-pop";
    d.innerHTML = av(it.ti, it.k) + '<span><b>' + esc(it.ti) + "</b><small>" + esc((it.k === "batch" || S.role === "a" ? who + ": " : "") + preview(it.lm)) + "</small></span>";
    d.addEventListener("click", function () { d.remove(); api.openId(it.c); });
    document.body.appendChild(d); requestAnimationFrame(function () { d.classList.add("in"); });
    clearTimeout(S.toastT); S.toastT = setTimeout(function () { d.classList.remove("in"); setTimeout(function () { d.remove(); }, 300); }, 5000);
  }

  /* ---------------- painting: shared bits ---------------- */
  function av(name, kind, big) {
    return '<span class="mq3-av' + (big ? " big" : "") + '" style="--h:' + hue(name) + '">' + (kind === "batch" ? ic("users") : esc(initials(name))) + "</span>";
  }
  function preview(lm) {
    if (!lm) return "";
    if (lm.x) return "🚫 This message was deleted";
    switch (lm.k) {
      case "image": return "📷 " + (lm.b || "Photo");
      case "video": return "🎥 " + (lm.b || "Video");
      case "voice": return "🎤 Voice message";
      case "audio": return "🎵 " + (lm.b || "Audio");
      case "pdf": case "doc": return "📄 " + (lm.b || "Document");
      case "invite": return "📅 Class invite";
      case "status": return lm.b || "Class status";
    }
    var qp = qaParse(lm.b); if (qp) return "📖 Qur'an · " + qaTitle(qp);
    return lm.b || "";
  }
  function senderLabel(m, it) {
    if (m.s === "a") return "Admin";
    return m.n || "";
  }
  function showNames(it) { return !!it; }   /* v5: names on every chat */
  function tickOf(c, m) {
    if (m.id < 0) return m.st === "fail" ? "fail" : "wait";
    var ks = Object.keys(c.rc || {});
    if (!ks.length) return "sent";
    var rd = true, dl = true;
    ks.forEach(function (k) { var v = c.rc[k] || [0, 0]; if ((v[0] || 0) < m.id) rd = false; if ((v[1] || 0) < m.id) dl = false; });
    return rd ? "read" : dl ? "dlv" : "sent";
  }

  function paintAll() { paintLists(); S.views.forEach(function (v) { v.paintHead(); v.paintComposer(); }); }
  function paintLists() { if (S.overlay) S.overlay.paintList(); }
  function paintConv(id, how) { S.views.forEach(function (v) { if (v.id === id) v.paint(how); }); if (how !== "ticks") paintLists(); }
  function paintMsg(id, m) { S.views.forEach(function (v) { if (v.id === id) v.paintOne(m); }); }
  function paintHead(id) { S.views.forEach(function (v) { if (v.id === id) v.paintHead(); }); }
  function paintTyping(id) { paintHead(id); paintLists(); }
  function paintHoldAll(id) { S.views.forEach(function (v) { if (v.id === id && v.paintHold) v.paintHold(); }); }
  function typingText(id) {
    var c = S.conv.get(id); if (!c) return "";
    var now = Date.now(), names = [];
    c.typing.forEach(function (v, k) { if (v.until > now) names.push(v.n || "Someone"); else c.typing.delete(k); });
    if (!names.length) return "";
    var it = itemOf(id);
    if (it && it.k === "class" && S.role !== "a") return "typing…";
    return names.length === 1 ? names[0] + " is typing…" : names.length + " people are typing…";
  }

  /* ---------------- one message as HTML ---------------- */
  function contentHtml(m, it, id) {
    var f = m.f || {}, meta = f.meta || {}, cap = m.b ? '<div class="mq3-cap">' + linkify(m.b) + "</div>" : "";
    var src = f.local || f.u || "";
    var up = m.st === "up" ? '<span class="mq3-ring" style="--p:' + Math.round((m.p || 0) * 100) + '"><button type="button" data-act="cancel" aria-label="Cancel upload">' + ic("close") + "</button></span>" : "";
    var retry = m.st === "fail" && m.fileFail ? '<button type="button" class="mq3-retry" data-act="retry" aria-label="Retry">' + ic("retry") + "</button>" : "";
    var ratio = meta.w && meta.h ? Math.max(0.42, Math.min(1.8, meta.h / meta.w)) : 0.75;
    switch (m.k) {
      case "image":
        return '<button type="button" class="mq3-media" data-act="view" style="--r:' + ratio + '">' +
          (meta.th ? '<img class="th" src="' + esc(meta.th) + '" alt="">' : "") +
          (src ? '<img class="full" src="' + esc(src) + '" alt="Photo" loading="lazy" decoding="async" onload="this.classList.add(\'ok\')">' : "") + up + retry + "</button>" + cap;
      case "video":
        return '<button type="button" class="mq3-media vid" data-act="view" style="--r:' + ratio + '">' +
          (meta.th ? '<img class="th ok" src="' + esc(meta.th) + '" alt="">' : "") +
          (m.st !== "up" ? '<span class="mq3-vplay">' + ic("play") + "</span>" : "") +
          (meta.dur ? '<span class="mq3-vdur">' + ic("video") + mmss(meta.dur) + "</span>" : "") + up + retry + "</button>" + cap;
      case "voice": case "audio":
        var w = Array.isArray(meta.wave) && meta.wave.length ? meta.wave : null, bars = "";
        for (var i = 0; i < 40; i++) { var v = w ? w[Math.floor(i * w.length / 40)] : 6 + ((i * 7) % 11); bars += '<i style="--v:' + Math.max(2, Math.min(31, v)) + '"></i>'; }
        return '<div class="mq3-voice' + (m.k === "audio" ? " aud" : "") + '" data-m="' + m.id + '">' +
          (m.st === "up" || m.st === "wait" && !f.u && !f.local ? '<span class="mq3-ring sm" style="--p:' + Math.round((m.p || 0) * 100) + '"></span>' : '<button type="button" class="mq3-pl" data-act="play" aria-label="Play">' + ic("play") + "</button>") +
          '<div class="mq3-wave">' + bars + '</div><span class="mq3-vd">' + mmss(meta.dur) + "</span>" +
          '<button type="button" class="mq3-sp" data-act="speed" aria-label="Playback speed">' + S.speed + "×</button>" + retry + "</div>" + cap;
      case "pdf": case "doc":
        var ext = String(f.nm || "").split(".").pop().toUpperCase().slice(0, 4) || (m.k === "pdf" ? "PDF" : "DOC");
        var inner = '<span class="mq3-dext ' + (m.k === "pdf" ? "pdf" : "") + '">' + esc(ext) + '</span><span class="mq3-dn"><b>' + esc(f.nm || "Document") + "</b><small>" + fsize(f.z || 0) + " · " + esc(ext) + "</small></span>" + up + retry;
        return (f.u ? '<a class="mq3-doc" href="' + esc(f.u) + '" target="_blank" rel="noopener">' + inner + "</a>" : '<div class="mq3-doc">' + inner + "</div>") + cap;
      case "invite":
        var x = m.meta || {}, wk = Array.isArray(x.days) && x.days.length ? x.days.join(" · ") : "";
        var dt = x.date ? new Date(x.date + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }) : "";
        var tm = x.time ? (function (t) { var p = t.split(":"), h = +p[0]; return (h % 12 || 12) + ":" + p[1] + " " + (h >= 12 ? "PM" : "AM"); })(x.time) : "";
        return '<div class="mq3-inv"><small>CLASS INVITE</small><b>' + esc(dt) + (tm ? " · " + esc(tm) : "") + "</b>" + (wk ? '<span>Every ' + esc(wk) + "</span>" : "") +
          (S.role === "s" && typeof S.o.join === "function" ? '<button type="button" class="mq3-join" data-act="join">' + ic("video") + " Join class</button>" : '<span class="mq3-sub">' + (S.role === "s" ? "Invite from the " + (m.s === "a" ? "academy" : "teacher") : it && it.k === "batch" ? "Sent to the batch" : "Sent to the student") + "</span>") + "</div>";
      case "status":
        var y = m.meta || {}, ok = y.st === "done";
        var sd = y.date ? new Date(y.date + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }) : "";
        var lab = ST[y.st] || ST.done;
        return '<div class="mq3-stc ' + (ok ? "ok" : "no") + '"><span class="mq3-stk" aria-hidden="true">' + (ok ? "✓" : "✕") + '</span><span class="mq3-stt"><b>' + esc(lab.t) +
          "</b><small>" + esc((sd ? sd + " · " : "") + lab.s) + "</small></span></div>";
    }
    var qa = m.k === "text" || !m.k ? qaParse(m.b) : null;
    if (qa) return qaHtml(qa, m);
    return '<div class="mq3-txt' + (bigEmoji(m.b) ? " big" : "") + '">' + linkify(m.b) + "</div>";
  }
  /* ---------------- v8: QUR'AN AYAH — the share link plays inside the chat ---------------- */
  var QS = [["الفاتحة","Al-Fatihah",7],["البقرة","Al-Baqarah",286],["آل عمران","Ali 'Imran",200],["النساء","An-Nisa",176],["المائدة","Al-Ma'idah",120],["الأنعام","Al-An'am",165],["الأعراف","Al-A'raf",206],["الأنفال","Al-Anfal",75],["التوبة","At-Tawbah",129],["يونس","Yunus",109],["هود","Hud",123],["يوسف","Yusuf",111],["الرعد","Ar-Ra'd",43],["ابراهيم","Ibrahim",52],["الحجر","Al-Hijr",99],["النحل","An-Nahl",128],["الإسراء","Al-Isra",111],["الكهف","Al-Kahf",110],["مريم","Maryam",98],["طه","Ta-Ha",135],["الأنبياء","Al-Anbiya",112],["الحج","Al-Hajj",78],["المؤمنون","Al-Mu'minun",118],["النور","An-Nur",64],["الفرقان","Al-Furqan",77],["الشعراء","Ash-Shu'ara",227],["النمل","An-Naml",93],["القصص","Al-Qasas",88],["العنكبوت","Al-'Ankabut",69],["الروم","Ar-Rum",60],["لقمان","Luqman",34],["السجدة","As-Sajdah",30],["الأحزاب","Al-Ahzab",73],["سبإ","Saba",54],["فاطر","Fatir",45],["يس","Ya-Sin",83],["الصافات","As-Saffat",182],["ص","Sad",88],["الزمر","Az-Zumar",75],["غافر","Ghafir",85],["فصلت","Fussilat",54],["الشورى","Ash-Shura",53],["الزخرف","Az-Zukhruf",89],["الدخان","Ad-Dukhan",59],["الجاثية","Al-Jathiyah",37],["الأحقاف","Al-Ahqaf",35],["محمد","Muhammad",38],["الفتح","Al-Fath",29],["الحجرات","Al-Hujurat",18],["ق","Qaf",45],["الذاريات","Adh-Dhariyat",60],["الطور","At-Tur",49],["النجم","An-Najm",62],["القمر","Al-Qamar",55],["الرحمن","Ar-Rahman",78],["الواقعة","Al-Waqi'ah",96],["الحديد","Al-Hadid",29],["المجادلة","Al-Mujadila",22],["الحشر","Al-Hashr",24],["الممتحنة","Al-Mumtahanah",13],["الصف","As-Saf",14],["الجمعة","Al-Jumu'ah",11],["المنافقون","Al-Munafiqun",11],["التغابن","At-Taghabun",18],["الطلاق","At-Talaq",12],["التحريم","At-Tahrim",12],["الملك","Al-Mulk",30],["القلم","Al-Qalam",52],["الحاقة","Al-Haqqah",52],["المعارج","Al-Ma'arij",44],["نوح","Nuh",28],["الجن","Al-Jinn",28],["المزمل","Al-Muzzammil",20],["المدثر","Al-Muddaththir",56],["القيامة","Al-Qiyamah",40],["الانسان","Al-Insan",31],["المرسلات","Al-Mursalat",50],["النبإ","An-Naba",40],["النازعات","An-Nazi'at",46],["عبس","'Abasa",42],["التكوير","At-Takwir",29],["الإنفطار","Al-Infitar",19],["المطففين","Al-Mutaffifin",36],["الإنشقاق","Al-Inshiqaq",25],["البروج","Al-Buruj",22],["الطارق","At-Tariq",17],["الأعلى","Al-A'la",19],["الغاشية","Al-Ghashiyah",26],["الفجر","Al-Fajr",30],["البلد","Al-Balad",20],["الشمس","Ash-Shams",15],["الليل","Al-Layl",21],["الضحى","Ad-Duha",11],["الشرح","Ash-Sharh",8],["التين","At-Tin",8],["العلق","Al-'Alaq",19],["القدر","Al-Qadr",5],["البينة","Al-Bayyinah",8],["الزلزلة","Az-Zalzalah",8],["العاديات","Al-'Adiyat",11],["القارعة","Al-Qari'ah",11],["التكاثر","At-Takathur",8],["العصر","Al-'Asr",3],["الهمزة","Al-Humazah",9],["الفيل","Al-Fil",5],["قريش","Quraysh",4],["الماعون","Al-Ma'un",7],["الكوثر","Al-Kawthar",3],["الكافرون","Al-Kafirun",6],["النصر","An-Nasr",3],["المسد","Al-Masad",5],["الإخلاص","Al-Ikhlas",4],["الفلق","Al-Falaq",5],["الناس","An-Nas",6]];      /* [Arabic name, name, ayahs] × 114 (Tanzil counts, 6236 in all) */
  var QR = [["Mishary Rashid Alafasy", "ar.alafasy"], ["Maher Al Muaiqly", "ar.mahermuaiqly"], ["Abdul Basit (Mujawwad)", "ar.abdulbasitmurattal"], ["Saad Al-Ghamdi", "ar.saadalghamdi"],
    ["Saud Al-Shuraim", "ar.saoodshuraym"], ["Abdurrahman As-Sudais", "ar.abdurrahmaansudais"], ["Hani Ar-Rifai", "ar.hanirifai"], ["Mahmoud Khalil Al-Husary", "ar.husary"],
    ["Muhammad Ayyub", "ar.muhammadayyoub"], ["Muhammad Jibreel", "ar.muhammadjibreel"]];     /* the same list and order as share.html */
  var QSTART = (function () { var a = [0], n = 0; for (var i = 0; i < QS.length; i++) { n += QS[i][2]; a.push(n); } return a; })();
  var QA_RX = /https?:\/\/(?:www\.)?([a-z0-9.-]+(?::\d+)?)\/share(?:\.html)?\?[^\s<]+/i;
  function qaHostOk(h) { h = String(h || "").toLowerCase(); return h === "manzilulquran.in" || h === String(location.host).toLowerCase(); }
  function qaParse(text) {
    var mm = QA_RX.exec(String(text || "")); if (!mm || !qaHostOk(mm[1])) return null;
    var q; try { q = new URL(mm[0]).searchParams; } catch (e) { return null; }
    var s = +q.get("s"), f = +(q.get("f") || 1), t = +(q.get("t") || q.get("f") || 1), r = +(q.get("r") || 0);
    if (!(s >= 1 && s <= 114)) return null;
    var n = QS[s - 1][2];
    if (!(f >= 1 && f <= n)) return null;
    if (!(t >= f)) t = f; if (t > n) t = n;
    if (!(r >= 0 && r < QR.length)) r = 0;
    return { s: s, f: f, t: t, r: r, url: mm[0], rest: String(text).replace(mm[0], "").replace(/^\s+|\s+$/g, "") };
  }
  function qaRange(q) { return q.f === q.t ? "Ayah " + q.f : "Ayah " + q.f + "–" + q.t; }
  function qaTitle(q) { return QS[q.s - 1][1] + " · " + qaRange(q); }
  function qaUrl(s, f, t, r) { return "https://manzilulquran.in/share.html?s=" + s + "&f=" + f + "&t=" + (t || f) + "&r=" + (r || 0); }
  function qaKey(q, m) { return (m && (m.id > 0 ? m.id : m.cid)) + "|" + q.s + ":" + q.f + ":" + q.t + ":" + q.r; }
  function qaHtml(q, m) {
    qaFont();
    var cap = q.rest ? '<div class="mq3-cap mq3-qa-cap">' + linkify(q.rest) + "</div>" : "", n = q.t - q.f + 1;
    return '<div class="mq3-qa" data-qa="' + esc(q.s + ":" + q.f + ":" + q.t + ":" + q.r) + '" data-qk="' + esc(qaKey(q, m)) + '">' +
      '<div class="mq3-qa-top"><span class="mq3-qa-bd">' + ic("book") + "Qur'an</span><span class=\"mq3-qa-ar1\" lang=\"ar\" dir=\"rtl\">" + esc(QS[q.s - 1][0]) + "</span>" +
        '<button type="button" class="mq3-qa-fb" data-act="qa-full" aria-label="Full screen">' + QA_ICON.full + "</button></div>" +
      '<div class="mq3-qa-scr"><div class="mq3-qa-tx" lang="ar" dir="rtl">' + esc(QS[q.s - 1][0]) + "</div></div>" +
      '<div class="mq3-qa-meta"><b>' + esc(QS[q.s - 1][1]) + "</b><small>" + esc(qaRange(q) + " · " + QR[q.r][0]) + "</small></div>" +
      '<div class="mq3-qa-ctl"><button type="button" class="mq3-qa-pl" data-act="qa-play" aria-label="Play the recitation">' + QA_ICON.play + "</button>" +
        (n > 1 ? '<button type="button" class="mq3-qa-st" data-act="qa-prev" aria-label="Previous ayah">' + QA_ICON.prev + "</button>" : "") +
        '<span class="mq3-qa-bar" data-act="qa-seek" role="slider" aria-label="Position" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></span>' +
        (n > 1 ? '<button type="button" class="mq3-qa-st" data-act="qa-next" aria-label="Next ayah">' + QA_ICON.next + "</button>" : "") +
        '<span class="mq3-qa-n">' + (n > 1 ? n + " ayahs" : "1 ayah") + "</span></div></div>" + cap;
  }
  var QA_ICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/></svg>',
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    full: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    shut: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    load: '<svg viewBox="0 0 24 24" aria-hidden="true" class="mq3-qa-spin"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-dasharray="30 60" stroke-linecap="round"/></svg>'
  };
  var QA = { key: "", q: null, i: 0, on: false, busy: false, audio: null, text: {}, wait: {} };
  function qaFont() {
    if (document.getElementById("mq3qaFont")) return;
    var l = document.createElement("link"); l.id = "mq3qaFont"; l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Amiri+Quran&display=swap"; document.head.appendChild(l);
  }
  /* the ayah text (Uthmani) of a range, once per range; the audio needs none of it */
  function qaText(q) {
    var k = q.s + ":" + q.f + ":" + q.t;
    if (QA.text[k]) return Promise.resolve(QA.text[k]);
    if (QA.wait[k]) return QA.wait[k];
    var keep = function (list) { var o = {}; (list || []).forEach(function (a) { if (a.numberInSurah >= q.f && a.numberInSurah <= q.t) o[a.numberInSurah] = a.text; }); return o; };
    var get = function (u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); }).then(function (j) { return keep(j && j.data && j.data.ayahs); }); };
    var base = "https://api.alquran.cloud/v1/surah/" + q.s + "/quran-uthmani";
    QA.wait[k] = get(base + "?offset=" + (q.f - 1) + "&limit=" + (q.t - q.f + 1)).then(function (o) {
      return o[q.f] && o[q.t] ? o : get(base);
    }).then(function (o) { QA.text[k] = o; delete QA.wait[k]; return o; }, function () { delete QA.wait[k]; return null; });
    return QA.wait[k];
  }
  function qaAudioUrl(q, n) { return "https://cdn.islamic.network/quran/audio/128/" + QR[q.r][1] + "/" + (QSTART[q.s - 1] + n) + ".mp3"; }
  function qaCards(key) { return Array.prototype.filter.call(document.querySelectorAll(".mq3-qa"), function (c) { return !key || c.dataset.qk === key; }); }
  function qaOf(card) { var p = String(card.dataset.qa || "").split(":").map(Number); return { s: p[0], f: p[1], t: p[2], r: p[3] || 0 }; }
  /* paint one card: the ayah on screen, the button, the bar */
  function qaPaint(card) {
    var q = qaOf(card), mine = card.dataset.qk === QA.key, n = q.t - q.f + 1, i = mine ? QA.i : 0, ay = q.f + i;
    card.classList.toggle("on", mine && QA.on); card.classList.toggle("live", mine);
    var pl = card.querySelector(".mq3-qa-pl");
    if (pl) { pl.innerHTML = mine && QA.busy ? QA_ICON.load : mine && QA.on ? QA_ICON.pause : QA_ICON.play; pl.setAttribute("aria-label", mine && QA.on ? "Pause" : "Play the recitation"); }
    var nn = card.querySelector(".mq3-qa-n"); if (nn) nn.textContent = mine ? "Ayah " + ay + (n > 1 ? " · " + (i + 1) + "/" + n : "") : (n > 1 ? n + " ayahs" : "1 ayah");
    var tx = card.querySelector(".mq3-qa-tx"), o = QA.text[q.s + ":" + q.f + ":" + q.t];
    if (tx && o && o[ay] && tx.dataset.ay !== String(ay)) { tx.textContent = o[ay] + " ﴿" + qaNum(ay) + "﴾"; tx.dataset.ay = String(ay); tx.classList.add("txt"); }
    if (!mine) { var b = card.querySelector(".mq3-qa-bar i"); if (b) b.style.width = "0%"; }
  }
  function qaNum(n) { return String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[+d]; }); }
  function qaBar() {
    if (!QA.q || !QA.audio) return;
    var a = QA.audio, n = QA.q.t - QA.q.f + 1, part = a.duration ? Math.min(1, a.currentTime / a.duration) : 0, pct = Math.round((QA.i + part) / n * 1000) / 10;
    qaCards(QA.key).forEach(function (c) { var b = c.querySelector(".mq3-qa-bar"); if (b) { b.firstChild.style.width = pct + "%"; b.setAttribute("aria-valuenow", Math.round(pct)); } });
  }
  function qaPlayAt(i) {
    var q = QA.q; if (!q) return;
    QA.i = Math.max(0, Math.min(q.t - q.f, i));
    if (!QA.audio) {
      QA.audio = new Audio(); QA.audio.preload = "auto";
      QA.audio.addEventListener("timeupdate", qaBar);
      QA.audio.addEventListener("playing", function () { QA.busy = false; QA.on = true; qaCards(QA.key).forEach(qaPaint); });
      QA.audio.addEventListener("waiting", function () { QA.busy = true; qaCards(QA.key).forEach(qaPaint); });
      QA.audio.addEventListener("ended", function () {
        if (QA.q && QA.i < QA.q.t - QA.q.f) { qaPlayAt(QA.i + 1); return; }
        QA.on = false; QA.busy = false; QA.i = 0; var k = QA.key; QA.key = ""; qaCards(k).forEach(qaPaint);
      });
      QA.audio.addEventListener("error", function () { if (!QA.key) return; QA.on = false; QA.busy = false; qaCards(QA.key).forEach(qaPaint); toast("Couldn't play the recitation — check the internet"); });
    }
    QA.busy = true; QA.on = true;
    QA.audio.src = qaAudioUrl(q, q.f + QA.i);
    var pr = QA.audio.play(); if (pr && pr.catch) pr.catch(function () { QA.on = false; QA.busy = false; qaCards(QA.key).forEach(qaPaint); });
    qaCards(QA.key).forEach(qaPaint); qaBar();
    if (S.audio && !S.audio.paused) { try { S.audio.pause(); } catch (e) {} }        /* a voice message stops for the ayah */
  }
  function qaToggle(card) {
    if (!card) return;
    var k = card.dataset.qk;
    if (QA.key === k && QA.audio) {
      if (QA.on) { QA.audio.pause(); QA.on = false; QA.busy = false; }
      else { var pr = QA.audio.play(); QA.on = true; if (pr && pr.catch) pr.catch(function () { QA.on = false; qaCards(k).forEach(qaPaint); }); }
      qaCards(k).forEach(qaPaint); return;
    }
    if (QA.audio) QA.audio.pause();
    var old = QA.key; QA.key = k; QA.q = qaOf(card); QA.on = false;
    if (old) qaCards(old).forEach(qaPaint);
    qaText(QA.q).then(function () { qaCards(k).forEach(qaPaint); });
    qaPlayAt(0);
  }
  function qaStep(card, d) {
    if (!card) return;
    if (QA.key !== card.dataset.qk) { qaToggle(card); return; }
    qaPlayAt(QA.i + d);
  }
  function qaSeek(bar, e) {
    var card = bar.closest(".mq3-qa"); if (!card) return;
    var r = bar.getBoundingClientRect(), x = Math.max(0, Math.min(1, ((e && e.clientX) - r.left) / (r.width || 1)));
    if (QA.key !== card.dataset.qk) { qaToggle(card); return; }
    var n = QA.q.t - QA.q.f + 1, pos = x * n, i = Math.min(n - 1, Math.floor(pos));
    if (i !== QA.i) qaPlayAt(i);
    var a = QA.audio, go = function () { if (a.duration) a.currentTime = Math.max(0, Math.min(a.duration - .2, (pos - i) * a.duration)); };
    if (a.duration) go(); else a.addEventListener("loadedmetadata", go, { once: true });
  }
  /* a card that comes on screen gets its text; a card painted again keeps playing */
  var qaScan = debounce(function () {
    document.querySelectorAll(".mq3-qa:not([data-qon])").forEach(function (c) {
      c.dataset.qon = "1"; qaPaint(c);
      var q = qaOf(c); qaText(q).then(function (o) { if (o) qaPaint(c); });
    });
  }, 60);
  if (window.MutationObserver) new MutationObserver(function (ms) {
    for (var i = 0; i < ms.length; i++) if (ms[i].addedNodes.length) { qaScan(); return; }
  }).observe(document.documentElement, { childList: true, subtree: true });
  /* v9: the ayah full screen — a copy of the card, the same key, so the one player drives both */
  var QAF = { el: null, pushed: false };
  /* v10: the share page's look (share.html) — same class names inside, so qaPaint and qaBar drive it */
  var QAF_ICON = {
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h2v16H6zm12 0L8 12l10 8V4z" fill="currentColor"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 4h2v16h-2zM6 4l10 8-10 8V4z" fill="currentColor"/></svg>'
  };
  function qaClock(t) { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0"); }
  function qaFullTick() {
    var el = QAF.el; if (!el) return;
    var c = el.querySelector(".mq3-qa"), q = qaOf(c), mine = c.dataset.qk === QA.key, a = QA.audio;
    var ay = q.f + (mine ? QA.i : 0), pill = el.querySelector(".mq3-sh-no"); if (pill) pill.textContent = "Ayah " + ay;
    var cur = el.querySelector(".mq3-sh-cur"), tot = el.querySelector(".mq3-sh-tot");
    if (cur) cur.textContent = qaClock(mine && a ? a.currentTime : 0);
    if (tot) tot.textContent = qaClock(mine && a && isFinite(a.duration) ? a.duration : 0);
  }
  function qaFull(card) {
    if (!card) return;
    qaFullClose(true);
    var q = qaOf(card), n = q.t - q.f + 1;
    var el = document.createElement("div"); el.id = "mq3QaFs"; el.className = "mq3-qafs mq3-shfs"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-label", "Qur'an · " + QS[q.s - 1][1]);
    el.innerHTML = '<div class="mq3-qa mq3-sh" data-qa="' + esc(card.dataset.qa) + '" data-qk="' + esc(card.dataset.qk) + '">' +
      '<button type="button" class="mq3-sh-x" data-act="qa-shut" aria-label="Close">' + QA_ICON.shut + "</button>" +
      '<div class="mq3-sh-hd"><span class="mq3-sh-lg"><img src="/logo.png" alt="" onerror="this.remove()"></span>' +
        '<span class="mq3-sh-ht"><b>ManzilulQuran E-Learning Academy</b><em>' + esc(QR[q.r][0]) + "</em></span></div>" +
      '<div class="mq3-sh-bdg"><span>' + esc(QS[q.s - 1][1] + " · " + qaRange(q)) + '</span><i lang="ar" dir="rtl">' + esc(QS[q.s - 1][0]) + "</i></div>" +
      '<div class="mq3-sh-box"><span class="mq3-sh-no">Ayah ' + q.f + '</span><div class="mq3-qa-tx" lang="ar" dir="rtl">' + esc(QS[q.s - 1][0]) + "</div></div>" +
      '<div class="mq3-sh-rc">Reciter: <b>' + esc(QR[q.r][0]) + "</b></div>" +
      '<div class="mq3-sh-ctl">' +
        '<button type="button" class="mq3-sh-nv" data-act="qa-prev" aria-label="Previous ayah"' + (n > 1 ? "" : " disabled") + ">" + QAF_ICON.prev + "</button>" +
        '<button type="button" class="mq3-qa-pl" data-act="qa-play" aria-label="Play the recitation">' + QA_ICON.play + "</button>" +
        '<button type="button" class="mq3-sh-nv" data-act="qa-next" aria-label="Next ayah"' + (n > 1 ? "" : " disabled") + ">" + QAF_ICON.next + "</button></div>" +
      '<span class="mq3-qa-bar" data-act="qa-seek" role="slider" aria-label="Position" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></span>' +
      '<div class="mq3-sh-tm"><span class="mq3-sh-cur">0:00</span><span class="mq3-qa-n">' + (n > 1 ? n + " ayahs" : "1 ayah") + '</span><span class="mq3-sh-tot">0:00</span></div>' +
      '<div class="mq3-sh-ft"><span>manzilulquran.in</span></div></div>';
    document.body.appendChild(el); QAF.el = el;
    document.documentElement.classList.add("mq3-qafs-on");
    try { history.pushState({ mq3qa: 1 }, ""); QAF.pushed = true; } catch (e) { QAF.pushed = false; }
    var c = el.querySelector(".mq3-qa"); c.dataset.qon = "1"; qaPaint(c); qaText(q).then(function () { if (QAF.el === el) { qaPaint(c); qaFullTick(); } });
    var b = c.querySelector(".mq3-qa-bar i"), src = card.querySelector(".mq3-qa-bar i"); if (b && src) b.style.width = src.style.width;
    QAF.tick = setInterval(qaFullTick, 250); qaFullTick();
  }
  function qaFullClose(quiet) {
    var el = QAF.el; if (!el) return;
    QAF.el = null; document.documentElement.classList.remove("mq3-qafs-on");
    if (QAF.tick) { clearInterval(QAF.tick); QAF.tick = null; }
    if (QAF.pushed && !quiet) { QAF.pushed = false; try { if (history.state && history.state.mq3qa) history.back(); } catch (e) {} }
    QAF.pushed = false;
    el.classList.add("out"); setTimeout(function () { el.remove(); }, 200);
  }
  window.addEventListener("popstate", function () { if (QAF.el) { QAF.pushed = false; qaFullClose(true); } });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && QAF.el) { e.stopPropagation(); qaFullClose(); } }, true);
  document.addEventListener("click", function (e) {
    if (!QAF.el || !QAF.el.contains(e.target)) return;
    var a = e.target.closest("[data-act]"), card = QAF.el.querySelector(".mq3-qa");
    if (!a) { if (e.target === QAF.el) qaFullClose(); return; }
    e.preventDefault(); e.stopPropagation();
    var act = a.dataset.act;
    if (act === "qa-shut") qaFullClose();
    else if (act === "qa-play") qaToggle(card); else if (act === "qa-prev") qaStep(card, -1); else if (act === "qa-next") qaStep(card, 1); else if (act === "qa-seek") qaSeek(a, e);
  }, true);
  var QA_API = { surahs: function () { return QS.map(function (x, i) { return { n: i + 1, ar: x[0], name: x[1], ayahs: x[2] }; }); },
    reciters: function () { return QR.map(function (x, i) { return { i: i, name: x[0] }; }); },
    url: qaUrl, parse: qaParse, title: qaTitle, html: function (q) { return qaHtml(q, { id: 0, cid: "preview" }); },
    play: function (card) { qaToggle(card); }, step: function (card, d) { qaStep(card, d); }, seek: function (bar, e) { qaSeek(bar, e); }, stop: function () { if (QA.audio) QA.audio.pause(); QA.on = false; var k = QA.key; QA.key = ""; qaCards(k).forEach(qaPaint); } };
  (function () {
    if (document.getElementById("mq3v9css")) return;
    var st = document.createElement("style"); st.id = "mq3v9css";
    st.textContent = ".mq3-b:has(.mq3-qa){padding:5px 5px 6px;width:min(312px,78vw);max-width:100%;box-sizing:border-box}" +
      ".mq3-qa{position:relative;width:100%;box-sizing:border-box;border-radius:14px;overflow:hidden;color:#faf6ee;" +
        "background:radial-gradient(120% 90% at 50% 0%,#11563f 0%,#0a3a2b 55%,#06261c 100%);box-shadow:inset 0 0 0 1px rgba(228,201,135,.32)}" +
      ".mq3-qa::before{content:'';position:absolute;inset:6px;border-radius:10px;border:1px solid rgba(228,201,135,.18);pointer-events:none}" +
      ".mq3-qa-top{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px 0}" +
      ".mq3-qa-bd{display:inline-flex;align-items:center;gap:5px;font-size:10.5px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#e4c987}" +
      ".mq3-qa-bd .mq3-i{width:14px;height:14px}" +
      ".mq3-qa-ar1{font-family:'Amiri Quran','Amiri','Scheherazade New','Noto Naskh Arabic',serif;font-size:17px;color:#e4c987;line-height:1}" +
      ".mq3-qa-scr{display:grid;place-items:center;min-height:118px;padding:10px 16px 6px}" +
      ".mq3-qa-tx{font-family:'Amiri Quran','Amiri','Scheherazade New','Noto Naskh Arabic',serif;font-size:30px;line-height:1.9;text-align:center;color:#fff8e6;" +
        "text-shadow:0 2px 14px rgba(228,201,135,.25);max-height:9.6em;overflow:auto;scrollbar-width:none;transition:opacity .25s}" +
      ".mq3-qa-tx.txt{font-size:21px;line-height:2.05}" +
      ".mq3-qa-meta{padding:0 14px;text-align:center}.mq3-qa-meta b{display:block;font-size:14px;font-weight:800}" +
      ".mq3-qa-meta small{display:block;margin-top:1px;font-size:11.5px;color:rgba(250,246,238,.62)}" +
      ".mq3-qa-ctl{display:flex;align-items:center;gap:6px;padding:10px 10px 11px}" +
      ".mq3-qa-pl{flex:none;width:42px;height:42px;border:0;border-radius:50%;display:grid;place-items:center;cursor:pointer;color:#1a1206;" +
        "background:linear-gradient(140deg,#f1dca3,#c9a961);box-shadow:0 6px 16px -6px rgba(0,0,0,.6),0 0 0 4px rgba(228,201,135,.14);transition:transform .12s}" +
      ".mq3-qa-pl:active{transform:scale(.92)}.mq3-qa-pl svg{width:20px;height:20px}" +
      ".mq3-qa.on .mq3-qa-pl{box-shadow:0 6px 16px -6px rgba(0,0,0,.6),0 0 0 4px rgba(228,201,135,.22),0 0 22px rgba(228,201,135,.35)}" +
      ".mq3-qa-st{flex:none;width:28px;height:28px;border:0;border-radius:50%;display:grid;place-items:center;background:rgba(250,246,238,.08);color:#e4c987;cursor:pointer}" +
      ".mq3-qa-st svg{width:15px;height:15px}" +
      ".mq3-qa-bar{flex:1;min-width:30px;height:22px;display:flex;align-items:center;cursor:pointer;position:relative}" +
      ".mq3-qa-bar::before{content:'';position:absolute;left:0;right:0;height:4px;border-radius:2px;background:rgba(250,246,238,.16)}" +
      ".mq3-qa-bar i{position:relative;display:block;height:4px;width:0;border-radius:2px;background:linear-gradient(90deg,#e4c987,#f6e7b8);transition:width .25s linear}" +
      ".mq3-qa-n{flex:none;font-size:11px;font-weight:700;color:rgba(250,246,238,.7);white-space:nowrap}" +
      ".mq3-qa-cap{margin:6px 6px 0}" +
      ".mq3-qa-fb{margin-left:6px;width:30px;height:30px;display:grid;place-items:center;border:0;border-radius:9px;background:rgba(250,246,238,.08);color:#e4c987;cursor:pointer;flex:none}" +
      ".mq3-qa-fb svg{width:16px;height:16px}.mq3-qa-top{gap:6px}.mq3-qa-ar1{margin-left:auto}" +
      ".mq3-qafs{position:fixed;inset:0;z-index:2147482000;display:flex;align-items:stretch;justify-content:center;background:rgba(2,16,11,.92);" +
        "padding:calc(env(safe-area-inset-top,0px) + 10px) 10px calc(env(safe-area-inset-bottom,0px) + 10px);animation:mq3QaFs .22s cubic-bezier(.2,.8,.2,1) both}" +
      ".mq3-qafs.out{animation:mq3QaFsOut .18s ease-in both}" +
      "@keyframes mq3QaFs{from{opacity:0;transform:scale(.97)}to{opacity:1;transform:none}}@keyframes mq3QaFsOut{to{opacity:0}}" +
      ".mq3-qa.big{width:min(720px,100%);height:100%;display:flex;flex-direction:column;border-radius:22px}" +
      ".mq3-qa.big .mq3-qa-top{padding:16px 16px 0}.mq3-qa.big .mq3-qa-fb{width:40px;height:40px;border-radius:12px}.mq3-qa.big .mq3-qa-fb svg{width:20px;height:20px}" +
      ".mq3-qa.big .mq3-qa-ar1{font-size:24px}" +
      ".mq3-qa.big .mq3-qa-scr{flex:1;min-height:0;padding:18px 22px}" +
      ".mq3-qa.big .mq3-qa-tx{font-size:44px;max-height:none;line-height:2}.mq3-qa.big .mq3-qa-tx.txt{font-size:clamp(28px,6.4vw,44px);line-height:2.1}" +
      ".mq3-qa.big .mq3-qa-meta b{font-size:18px}.mq3-qa.big .mq3-qa-meta small{font-size:13px}" +
      ".mq3-qa.big .mq3-qa-ctl{padding:16px 18px 20px;gap:10px}.mq3-qa.big .mq3-qa-pl{width:60px;height:60px}.mq3-qa.big .mq3-qa-pl svg{width:26px;height:26px}" +
      ".mq3-qa.big .mq3-qa-st{width:40px;height:40px}.mq3-qa.big .mq3-qa-n{font-size:13px}" +
      "html.mq3-qafs-on,html.mq3-qafs-on body{overflow:hidden}" +
      ".mq3-qa-spin{animation:mq3QaSpin .9s linear infinite}@keyframes mq3QaSpin{to{transform:rotate(360deg)}}" +
      "@media (prefers-reduced-motion:reduce){.mq3-qafs,.mq3-qafs.out{animation:none}.mq3-qa-spin{animation:none}.mq3-qa-bar i{transition:none}}";
    document.head.appendChild(st);
  })();
  (function () {
    if (document.getElementById("mq3v10css")) return;
    var st = document.createElement("style"); st.id = "mq3v10css";
    st.textContent = ".mq3-shfs{position:fixed;inset:0;z-index:2147482000;display:flex;align-items:center;justify-content:center;overflow:auto;" +
        "padding:max(20px,env(safe-area-inset-top)) 16px max(20px,env(safe-area-inset-bottom));box-sizing:border-box;" +
        "background:radial-gradient(ellipse at top,#062f22 0%,#031b13 60%,#000 100%);animation:mq3shIn .26s cubic-bezier(.2,.8,.2,1) both;font-family:'Inter','Manrope',system-ui,sans-serif}" +
      ".mq3-shfs.out{animation:mq3shOut .2s ease both}" +
      "@keyframes mq3shIn{from{opacity:0;transform:scale(.97)}to{opacity:1;transform:none}}@keyframes mq3shOut{to{opacity:0;transform:scale(.98)}}" +
      ".mq3-qa.mq3-sh{max-width:560px;width:100%;margin:auto;padding:30px 24px 22px;border-radius:24px;color:#fff;overflow:hidden;" +
        "background:linear-gradient(160deg,rgba(11,77,59,.92),rgba(3,27,19,.96));box-shadow:0 20px 60px rgba(0,0,0,.5),inset 0 0 0 1px rgba(201,169,110,.3)}" +
      ".mq3-qa.mq3-sh::before{inset:auto;top:-50%;left:-20%;width:140%;height:100%;border:0;border-radius:0;background:radial-gradient(ellipse,rgba(201,169,110,.15),transparent 60%)}" +
      ".mq3-sh > *{position:relative}" +
      ".mq3-sh-x{position:absolute;top:14px;right:14px;z-index:2;width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.08);color:#fff;display:grid;place-items:center;cursor:pointer}" +
      ".mq3-sh-x svg{width:18px;height:18px}" +
      ".mq3-sh-hd{display:flex;align-items:center;gap:12px;margin:0 46px 22px 0}" +
      ".mq3-sh-lg{flex:none;width:48px;height:48px;border-radius:50%;overflow:hidden;background:rgba(255,255,255,.1);border:1px solid rgba(201,169,110,.4)}" +
      ".mq3-sh-lg img{width:100%;height:100%;object-fit:cover;display:block}" +
      ".mq3-sh-ht b{display:block;font-size:15px;font-weight:700;line-height:1.2}.mq3-sh-ht em{display:block;margin-top:2px;font-style:normal;font-size:11.5px;color:#e8d29a}" +
      ".mq3-sh-bdg{display:inline-flex;align-items:center;gap:10px;max-width:100%;padding:6px 14px;margin-bottom:16px;border-radius:100px;background:rgba(201,169,110,.15);border:1px solid rgba(201,169,110,.4);color:#e8d29a}" +
      ".mq3-sh-bdg span{font-size:11px;font-weight:600;letter-spacing:1px;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      ".mq3-sh-bdg i{font-style:normal;font-family:'Amiri Quran','Amiri',serif;font-size:16px;line-height:1}" +
      ".mq3-sh-box{display:flex;align-items:center;justify-content:center;min-height:200px;padding:40px 22px 30px;margin-bottom:20px;text-align:center;border-radius:18px;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.08)}" +
      ".mq3-sh-no{position:absolute;top:12px;right:16px;padding:3px 10px;border-radius:100px;background:rgba(201,169,110,.9);color:#0a1310;font-size:11px;font-weight:700}" +
      ".mq3-sh .mq3-qa-tx,.mq3-sh .mq3-qa-tx.txt{font-family:'Amiri Quran','Amiri',serif;font-size:28px;line-height:2;font-weight:600;color:#fff;max-height:none;overflow:visible;text-shadow:0 2px 8px rgba(0,0,0,.5)}" +
      ".mq3-sh-rc{text-align:center;font-size:12.5px;color:rgba(255,255,255,.7);margin-bottom:14px}.mq3-sh-rc b{color:#e8d29a;font-weight:600}" +
      ".mq3-sh-ctl{display:flex;align-items:center;justify-content:center;gap:14px;margin-bottom:14px}" +
      ".mq3-sh .mq3-qa-pl{width:60px;height:60px;background:linear-gradient(140deg,#c9a961,#a8874a);color:#0a1310;box-shadow:0 8px 20px rgba(201,169,110,.4)}" +
      ".mq3-sh .mq3-qa-pl svg{width:24px;height:24px}.mq3-sh.on .mq3-qa-pl{box-shadow:0 10px 30px rgba(201,169,110,.6)}" +
      ".mq3-sh-nv{width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.1);color:#fff;display:grid;place-items:center;cursor:pointer}" +
      ".mq3-sh-nv:disabled{opacity:.35;cursor:not-allowed}.mq3-sh-nv svg{width:18px;height:18px}" +
      ".mq3-sh .mq3-qa-bar{display:block;height:18px;cursor:pointer}" +
      ".mq3-sh .mq3-qa-bar::before{content:'';position:absolute;left:0;right:0;top:7px;height:4px;border-radius:100px;background:rgba(255,255,255,.1)}" +
      ".mq3-sh .mq3-qa-bar i{position:absolute;left:0;top:7px;height:4px;border-radius:100px;background:linear-gradient(90deg,#e8d29a,#c9a961);transition:width .15s}" +
      ".mq3-sh .mq3-qa-bar i::after{display:none}" +
      ".mq3-sh-tm{display:flex;justify-content:space-between;align-items:center;margin:2px 0 18px;font-size:11px;color:rgba(255,255,255,.6)}" +
      ".mq3-sh .mq3-qa-n{font-size:11px;color:#e8d29a;font-weight:600}" +
      ".mq3-sh-ft{text-align:center;padding-top:18px;border-top:1px solid rgba(255,255,255,.08);font-size:11.5px;letter-spacing:.5px;color:#e8d29a;font-weight:500}" +
      ".mq3-tabs .mq3-ontab{gap:6px}.mq3-ondot{display:inline-block;width:8px;height:8px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 3px rgba(34,197,94,.18);flex:none}" +
      ".mq3-badge.on{background:#22c55e;color:#03140c}" +
      ".mq3-onsum{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin:2px 12px 8px;padding:10px 14px;border-radius:14px;background:rgba(34,197,94,.08);border:1px solid rgba(34,197,94,.22)}" +
      ".mq3-onsum span{display:inline-flex;align-items:center;gap:8px;font-size:14px}.mq3-onsum b{font-size:16px}.mq3-onsum small{color:var(--q-dim,#9fb3aa);font-size:12px;text-align:right}" +
      ".mq3-onh{display:flex;align-items:center;justify-content:space-between;margin:14px 16px 4px;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--q-dim,#9fb3aa)}" +
      ".mq3-onh b{font-size:11px;padding:1px 8px;border-radius:99px;background:rgba(255,255,255,.07);letter-spacing:0}" +
      ".mq3-onav{position:relative;flex:none;display:inline-flex}.mq3-onav > i{position:absolute;right:-1px;bottom:-1px;width:12px;height:12px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 2.5px var(--q-bg,#07140f)}" +
      ".mq3-ongo{display:block;margin-top:4px;font-style:normal;font-size:11px;font-weight:700;color:var(--q-em,#34d399)}" +
      ".mq3-onnote{margin:14px 16px 18px;text-align:center;font-size:11.5px;color:var(--q-dim,#9fb3aa)}" +
      "@media (max-width:520px){.mq3-sh .mq3-qa-tx,.mq3-sh .mq3-qa-tx.txt{font-size:24px;line-height:1.9}.mq3-sh-box{padding:36px 18px 24px;min-height:170px}.mq3-qa.mq3-sh{padding:24px 18px 20px}}";
    document.head.appendChild(st);
  })();

  /* v7: the class status a teacher posts */
  var ST = {
    done: { t: "Class done", s: "the class was held", c: "ok" },
    absent: { t: "Student didn't join", s: "no class with the student today", c: "no" },
    off: { t: "No class today", s: "the class did not happen today", c: "no" }
  };
  function todayIST() { var d = new Date(Date.now() + 330 * 60000); return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()); }
  function sendStatus(id, st) {
    if (!ST[st]) return;
    var day = todayIST(), dd = new Date(day + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
    var m = localMsg(id, { k: "status", b: (st === "done" ? "✓ " : "✕ ") + ST[st].t + " · " + dd, meta: { st: st, date: day } });
    deliver(id, m);
  }
  /* v6: an admin-only message (a student on hold) — marked for the admin alone */
  function aoOf(m) { return S.role === "a" && !!(m && m.meta && m.meta.ao) && !m.x; }
  (function () {
    if (document.getElementById("mq3v6css")) return;
    var st = document.createElement("style"); st.id = "mq3v6css";
    st.textContent = ".mq3-b.ao{box-shadow:inset 0 0 0 1.5px rgba(232,169,92,.55)}" +
      ".mq3-ao{display:flex;align-items:center;gap:5px;margin:4px 0 0;font-size:11px;font-weight:700;color:#e8a95c;line-height:1.3}" +
      ".mq3-ao svg{width:12px;height:12px;flex:none}";
    (document.head || document.documentElement).appendChild(st);
  })();
  /* v7 styles: the class status, its menu, the hold line, the emoji panel, the swipe to reply */
  (function () {
    if (document.getElementById("mq3v7css")) return;
    var st = document.createElement("style"); st.id = "mq3v7css";
    st.textContent =
      ".mq3-b.k-status{padding:8px 12px 6px 10px;border:1px solid rgba(16,185,129,.38)}" +
      ".mq3-b.k-status:has(.mq3-stc.no){border-color:rgba(239,107,123,.42)}" +
      ".mq3-stc{display:flex;align-items:center;gap:11px;min-width:min(230px,62vw);padding:2px 0 1px}" +
      ".mq3-stk{flex:none;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;font-size:19px;font-weight:900;line-height:1;color:#fff}" +
      ".mq3-stc.ok .mq3-stk{background:linear-gradient(140deg,#34d399,#059669);box-shadow:0 0 0 4px rgba(16,185,129,.18)}" +
      ".mq3-stc.no .mq3-stk{background:linear-gradient(140deg,#fb7185,#e11d48);box-shadow:0 0 0 4px rgba(239,107,123,.16)}" +
      ".mq3-row:last-child .mq3-stk{animation:mq3StPop .5s cubic-bezier(.2,.9,.3,1.35) both}" +
      "@keyframes mq3StPop{from{transform:scale(.4) rotate(-30deg);opacity:0}to{transform:none;opacity:1}}" +
      ".mq3-stt{min-width:0}.mq3-stt b{display:block;font-size:15px;font-weight:800;line-height:1.25}" +
      ".mq3-stt small{display:block;margin-top:2px;font-size:12px;color:var(--q-dim)}" +
      ".mq3-stb{color:var(--q-dim)}.mq3-stb.on,.mq3-emb.on{color:var(--q-em,#10b981);background:rgba(16,185,129,.12)}" +
      ".mq3-stm{position:absolute;left:8px;bottom:calc(100% - 2px);z-index:6;display:flex;flex-direction:column;gap:4px;min-width:min(300px,calc(100% - 16px));padding:10px;" +
        "background:var(--q-panel);border:1px solid var(--q-line2);border-radius:18px;box-shadow:0 -10px 30px rgba(0,0,0,.35)}" +
      ".mq3-stm.in{animation:mq3Up .2s cubic-bezier(.2,.9,.3,1.15) both}" +
      ".mq3-stm > small{padding:2px 6px 4px;font-size:10.5px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--q-gold)}" +
      ".mq3-stm button{display:flex;align-items:center;gap:12px;width:100%;padding:9px 10px;border:0;border-radius:13px;background:none;color:var(--q-text);font:inherit;text-align:left;cursor:pointer;transition:background .15s,transform .12s}" +
      ".mq3-stm button:hover{background:rgba(255,255,255,.06)}.mq3-stm button:active{transform:scale(.97)}" +
      ".mq3-stm button i{flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:17px;font-weight:900;color:#fff}" +
      ".mq3-stm button.ok i{background:linear-gradient(140deg,#34d399,#059669)}.mq3-stm button.no i{background:linear-gradient(140deg,#fb7185,#e11d48)}" +
      ".mq3-stm button b{display:block;font-size:14.5px;font-weight:700}.mq3-stm button small{display:block;font-size:12px;color:var(--q-dim);margin-top:1px}" +
      "@keyframes mq3Up{from{opacity:0;transform:translate3d(0,10px,0) scale(.97)}to{opacity:1;transform:none}}" +
      ".mq3-desc{position:relative;flex:none;z-index:2;display:grid;grid-template-columns:1fr auto;align-items:center;padding:0 8px 0 0;background:linear-gradient(180deg,rgba(201,169,97,.13),rgba(201,169,97,.06));border-bottom:1px solid rgba(201,169,97,.3);animation:mq3Down .28s ease both}" +
      ".mq3-dh{display:flex;align-items:center;gap:10px;min-width:0;padding:7px 4px 7px 10px;text-align:left;color:inherit;font:inherit;background:none;border:0;cursor:pointer}" +
      ".mq3-dic{flex:none;width:30px;height:30px;border-radius:10px;display:grid;place-items:center;background:rgba(228,201,135,.16);color:var(--q-gold)}.mq3-dic .mq3-i{width:17px;height:17px}" +
      ".mq3-dtx{min-width:0;flex:1}.mq3-dtx b{display:block;font-size:13px;line-height:1.25;color:#f0d48a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      ".mq3-dchips{display:flex;flex-wrap:wrap;gap:3px 5px;margin-top:2px}.mq3-dchips i{font-style:normal;font-size:11.5px;line-height:1.3;color:var(--q-text);opacity:.86;white-space:nowrap}" +
      ".mq3-dchips i+i::before{content:'·';margin-right:5px;opacity:.6}" +
      ".mq3-dmore{flex:none;width:8px;height:8px;margin:0 2px 0 4px;border-right:2px solid var(--q-dim);border-bottom:2px solid var(--q-dim);transform:rotate(45deg) translate(-2px,-2px);transition:transform .25s}" +
      ".mq3-desc.open .mq3-dmore{transform:rotate(-135deg) translate(-2px,-2px)}" +
      ".mq3-dcopy{display:inline-flex;align-items:center;gap:5px;height:32px;padding:0 11px;border-radius:999px;border:1px solid rgba(228,201,135,.45);background:rgba(228,201,135,.12);color:#f0d48a;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;transition:transform .15s,background .2s}" +
      ".mq3-dcopy .mq3-i{width:15px;height:15px}.mq3-dcopy:active{transform:scale(.94)}.mq3-dcopy.done{background:rgba(45,212,164,.2);border-color:rgba(45,212,164,.6);color:#7ee2a8}" +
      ".mq3-dlt span{word-break:break-all;-webkit-user-select:text;user-select:text;color:#7ee2a8}" +
      ".mq3-djoin{display:inline-flex;align-items:center;gap:5px;height:32px;padding:0 12px;border-radius:999px;background:linear-gradient(135deg,#2fd27a,#11a65a);color:#04210f;font-size:12.5px;font-weight:800;text-decoration:none;box-shadow:0 6px 16px -8px rgba(37,211,102,.8)}" +
      ".mq3-djoin .mq3-i{width:15px;height:15px}.mq3-djoin:active{transform:scale(.95)}" +
      ".mq3-db{grid-column:1/-1;display:none;padding:0 12px 10px 50px;font-size:12.5px;line-height:1.55}.mq3-db p{margin:0}.mq3-db p b{display:inline-block;min-width:48px;color:var(--q-dim);font-weight:600}" +
      ".mq3-desc.open .mq3-db{display:block}.mq3-desc.open.anim .mq3-db{animation:mq3Down .22s ease}" +
      ".mq3-dl{display:inline-flex;align-items:center;gap:7px;margin-top:6px;padding:7px 11px;border-radius:11px;background:rgba(37,211,102,.12);color:#7ee2a8;text-decoration:none;font-weight:600;max-width:100%}" +
      ".mq3-dl .mq3-i{width:16px;height:16px;flex:none}.mq3-dl span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
      "@media (prefers-reduced-motion:reduce){.mq3-desc,.mq3-desc.open.anim .mq3-db{animation:none}}" +
      ".mq3-hold{display:flex;align-items:center;gap:8px;margin:0 2px 6px;padding:8px 11px;border-radius:12px;font-size:12px;line-height:1.35;color:#f3c58a;" +
        "background:rgba(232,169,92,.1);border:1px solid rgba(232,169,92,.32)}" +
      ".mq3-hold .mq3-i{width:15px;height:15px;flex:none}.mq3-hold b{color:#ffd9a3}" +
      ".mq3-emoji{overscroll-behavior:contain;padding-top:14px !important}" +
      ".mq3-emoji.in{animation:mq3Up .2s cubic-bezier(.2,.9,.3,1.15) both}" +
      ".mq3-egrab{position:absolute;top:5px;left:50%;width:34px;height:4px;margin-left:-17px;border-radius:2px;background:rgba(255,255,255,.18)}" +
      ".mq3-emoji .mq3-edel{position:sticky;bottom:0;grid-column:-2/-1;display:grid;place-items:center;color:var(--q-dim);background:var(--q-panel);box-shadow:-6px 0 10px var(--q-panel)}" +
      ".mq3-emoji .mq3-edel .mq3-i{width:22px;height:22px}" +
      ".mq3-row{position:relative}.mq3-row.swp{will-change:transform}.mq3-row.swp,.mq3-row.swp *{-webkit-user-select:none;user-select:none}" +
      ".mq3-swr{position:absolute;left:-26px;top:50%;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;opacity:0;pointer-events:none;" +
        "background:rgba(255,255,255,.08);color:var(--q-dim);transform:translate(-50%,-50%) scale(.6);transition:background .15s,color .15s}" +
      ".mq3-swr.on{background:var(--q-em,#10b981);color:#fff}.mq3-swr .mq3-i{width:17px;height:17px}" +
      "@media (prefers-reduced-motion:reduce){.mq3-row:last-child .mq3-stk,.mq3-stm.in,.mq3-emoji.in{animation:none}}";
    (document.head || document.documentElement).appendChild(st);
  })();
  function rowHtml(c, m, it, prev) {
    var mine = m.s === S.me, grp = !prev || prev.s !== m.s || m.t - prev.t > 300000 || dkey(prev.t) !== dkey(m.t);
    var name = !mine && (showNames(it) || m.s === "a") && grp ? '<span class="mq3-who" style="--h:' + hue(m.s) + '">' + (m.s === "a" ? ic("shield") : "") + esc(senderLabel(m, it)) + "</span>" : "";
    var meta = '<span class="mq3-meta"><time>' + hm(m.t) + "</time>" + (mine ? TICK[tickOf(c, m)] : "") + "</span>";
    if (m.x) {
      return '<div class="mq3-row ' + (mine ? "me" : "them") + (grp ? " g" : "") + '" data-id="' + m.id + '"><div class="mq3-b del">' + name +
        '<div class="mq3-txt"><em>🚫 ' + (mine ? "You deleted this message" : "This message was deleted") + "</em></div>" + meta + "</div></div>";
    }
    var q = "";
    if (m.q) {
      q = m.q.x ? '<div class="mq3-q"><em>Message not available</em></div>'
        : '<button type="button" class="mq3-q" data-act="goto" data-to="' + m.q.id + '" style="--h:' + hue(m.q.s) + '"><b>' + esc(m.q.s === S.me ? "You" : m.q.s === "a" ? "Admin" : m.q.n || "") + "</b><span>" + esc(preview(m.q)) + "</span></button>";
    }
    var media = /^(image|video)$/.test(m.k) && !m.b ? " media" : "";
    return '<div class="mq3-row ' + (mine ? "me" : "them") + (grp ? " g" : "") + (m.id < 0 ? " pend" : "") + '" data-id="' + m.id + '">' +
      '<div class="mq3-b k-' + m.k + media + (m.s === "a" ? " adm" : "") + (aoOf(m) ? " ao" : "") + '">' + name + q + contentHtml(m, it, c.id) +
      (aoOf(m) ? '<span class="mq3-ao">' + ic("shield") + "Only the admin sees this · the teacher does not</span>" : "") + meta + "</div>" +
      (m.st === "fail" && !m.fileFail ? '<button type="button" class="mq3-resend" data-act="resend" aria-label="Send again">' + ic("alert") + "</button>" : "") + "</div>";
  }

  /* ---------------- a chat view (overlay pane or inside a page) ---------------- */
  function makeView(host, opt) {
    opt = opt || {};
    var V = { id: null, host: host, reply: null, unreadAt: 0, rec: null, search: "" };
    host.classList.add("mq3-view");
    host.innerHTML =
      '<header class="mq3-head">' +
      (opt.embedded ? "" : '<button type="button" class="mq3-ib" data-act="back" aria-label="Back">' + ic("back") + "</button>") +
      '<button type="button" class="mq3-who-btn" data-act="info"><span class="mq3-hav"></span><span class="mq3-ht"><b></b><small></small></span></button>' +
      '<button type="button" class="mq3-ib" data-act="find" aria-label="Search in chat">' + ic("search") + "</button>" +
      '<button type="button" class="mq3-ib" data-act="info" aria-label="Chat info">' + ic("more") + "</button></header>" +
      '<div class="mq3-find" hidden><input type="search" placeholder="Search messages" aria-label="Search messages"><button type="button" class="mq3-ib" data-act="findx" aria-label="Close search">' + ic("close") + "</button></div>" +
      '<div class="mq3-desc" hidden></div>' +
      '<div class="mq3-msgs" tabindex="-1"><div class="mq3-top"></div><div class="mq3-list" role="log" aria-live="polite"></div></div>' +
      '<button type="button" class="mq3-fab" data-act="bottom" hidden aria-label="Go to the latest">' + ic("down") + '<span class="mq3-badge" hidden></span></button>' +
      '<footer class="mq3-comp"></footer><div class="mq3-sheet" hidden></div>';
    var els = {
      head: host.querySelector(".mq3-head"), msgs: host.querySelector(".mq3-msgs"), list: host.querySelector(".mq3-list"), top: host.querySelector(".mq3-top"),
      fab: host.querySelector(".mq3-fab"), comp: host.querySelector(".mq3-comp"), sheet: host.querySelector(".mq3-sheet"), find: host.querySelector(".mq3-find"),
      desc: host.querySelector(".mq3-desc")
    };
    /* v13: the class at the top of its chat */
    V.paintDesc = function () {
      var box = els.desc; if (!box) return;
      var d = V.id && S.desc ? S.desc[V.id] : null;
      if (!d || !d.days) { box.hidden = true; box.innerHTML = ""; host.classList.remove("mq3-hasdesc"); return; }
      var W = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], days = W.filter(function (x) { return d.days.indexOf(x) >= 0; });
      var tm = function (t) { return t ? (typeof formatTime === "function" ? formatTime(t) : t) : ""; };
      var other = d.times ? days.filter(function (x) { return d.times[x] && d.times[x] !== d.time; }).map(function (x) { return x + " " + tm(d.times[x]); }) : [];
      var sig = JSON.stringify(d);
      if (box.dataset.vid !== String(V.id)) { box.classList.remove("open", "anim"); box.dataset.vid = String(V.id); box.dataset.sig = ""; }
      if (box.dataset.sig === sig && !box.hidden) return;                 /* v14: same class — nothing redrawn */
      var run = function (ds) {                                            /* Mon–Sat for a run of days */
        if (ds.length === 7) return "Every day";
        var ix = ds.map(function (x) { return W.indexOf(x); }), seq = ds.length > 2 && ix[ix.length - 1] - ix[0] === ix.length - 1;
        return seq ? ds[0] + "–" + ds[ds.length - 1] : ds.join(", ");
      };
      var open = box.classList.contains("open");
      box.hidden = false; host.classList.add("mq3-hasdesc");
      box.innerHTML = '<button type="button" class="mq3-dh" data-act="descfold" aria-expanded="' + open + '">' +
        '<span class="mq3-dic">' + ic("book") + "</span>" +
        '<span class="mq3-dtx"><b>' + esc(d.course || (d.k === "batch" ? "Batch class" : "Class")) + "</b>" +
        '<span class="mq3-dchips"><i>' + esc(days.length + (days.length === 1 ? " day" : " days") + " · " + run(days)) + "</i>" +
        (d.time ? "<i>" + esc(tm(d.time)) + "</i>" : "") + (d.minutes ? "<i>" + esc(d.minutes + " min") + "</i>" : "") + "</span></span>" +
        '<span class="mq3-dmore" aria-hidden="true"></span></button>' +
        (S.me === "a" ? '<button type="button" class="mq3-dcopy" data-act="desccopy" aria-label="Copy the class details">' + CPY + "<span>Copy</span></button>" : "") +
        '<div class="mq3-db">' +
        "<p><b>Days</b> " + esc(days.join(", ") || "—") + "</p>" +
        "<p><b>Time</b> " + esc([d.time ? tm(d.time) + " (India)" : "—", other.join(" · ")].filter(Boolean).join(" · ")) + "</p>" +
        (d.minutes ? "<p><b>Class</b> " + esc(d.minutes + " minutes") + "</p>" : "") +
        (d.link ? '<p class="mq3-dlt"><b>Link</b> <span>' + esc(d.link) + "</span></p>" : "") + "</div>";
      box.dataset.sig = sig;
      V.descText = function () {                                           /* v15: the whole note, to paste */
        return [(d.course || (d.k === "batch" ? "Batch class" : "Class")),
          days.length + (days.length === 1 ? " day" : " days") + " a week · " + days.join(", "),
          "Time: " + (d.time ? tm(d.time) + " (India)" : "—") + (other.length ? " · " + other.join(" · ") : ""),
          d.minutes ? "Class: " + d.minutes + " minutes" : "", d.link ? "Link: " + d.link : ""].filter(Boolean).join("\n");
      };
    };
    V.visible = function () { return !!V.id && host.isConnected && host.offsetParent !== null && (!opt.isShown || opt.isShown()); };
    V.set = function (id) {
      if (V.rec) cancelRec();
      V.id = id; V.reply = null; V.search = ""; V.fabCount = 0; els.find.hidden = true; els.sheet.hidden = true; els.comp.innerHTML = "";
      if (!id) { els.list.innerHTML = ""; return; }
      var it = itemOf(id), c = conv(id);
      V.unreadAt = it && it.u ? it.u : 0;
      V.paintHead(); V.paintComposer(); V.paint("all"); V.paintDesc();
      if (!c.loaded) {
        DB.get("c:" + id).then(function (x) {
          if (x && !c.loaded && V.id === id) { c.msgs = (x.msgs || []).concat(c.msgs.filter(function (m) { return m.id < 0; })); c.rc = x.rc || {}; c.seen = x.seen || {}; c.more = !!x.more; V.paint("all"); }
          fetchFirst(id);
        });
      } else fetchNew(id);
      syncTopics();
    };
    V.paintHead = function () {
      if (!V.id) return;
      var it = itemOf(V.id) || {}, c = conv(V.id), sub = typingText(V.id);
      els.head.querySelector(".mq3-hav").innerHTML = av(it.ti || "", it.k);
      els.head.querySelector(".mq3-ht b").textContent = it.ti || "Chat";
      var small = els.head.querySelector(".mq3-ht small");
      small.classList.toggle("typing", !!sub);
      if (!sub) {
        if (it.k === "class") {
          var on = false, seen = 0;
          Object.keys(c.rc || {}).forEach(function (w) { if (c.online.has(w)) on = true; if (c.seen && c.seen[w] > seen) seen = c.seen[w]; });
          sub = on ? "online" : seen ? seenText(seen) : it.su || "";
          if (S.role === "a") sub = it.su || "";
        } else sub = it.k === "batch" ? (it.su ? it.su + " · " : "") + "tap for group info" : it.su || "";
      }
      small.textContent = sub;
    };
    V.paintComposer = function () {
      if (!V.id) { els.comp.innerHTML = ""; return; }
      var it = itemOf(V.id);
      if (!it) { els.comp.innerHTML = '<div class="mq3-note">This chat is not available.</div>'; return; }
      if (it.k === "batch" && !it.on) {
        els.comp.innerHTML = '<div class="mq3-note">Chat is off for this batch.' + (S.role === "a" && typeof S.o.openBatch === "function" ? ' <button type="button" class="mq3-btn" data-act="obatch">Open batch</button>' : "") + "</div>";
        return;
      }
      if (!canSend(it)) { els.comp.innerHTML = '<div class="mq3-note">' + ic("lock") + " Only admin and teacher can send messages</div>"; return; }
      if (els.comp.querySelector("textarea")) { els.comp.querySelector(".mq3-attach").hidden = !S.files; paintHold(); return; }
      els.comp.innerHTML =
        '<div class="mq3-hold" hidden></div>' +
        '<div class="mq3-rbar" hidden></div>' +
        '<div class="mq3-bar"><div class="mq3-field">' +
        '<button type="button" class="mq3-ib mq3-emb" data-act="emoji" aria-label="Emoji" aria-expanded="false">' + ic("emoji") + "</button>" +
        (S.role === "t" ? '<button type="button" class="mq3-ib mq3-stb" data-act="status" aria-label="Class status" title="Class status: ✓ done / ✕ no class" aria-expanded="false">' + ic("status") + "</button>" : "") +
        '<textarea rows="1" placeholder="Message" aria-label="Message" enterkeyhint="send"></textarea>' +
        '<button type="button" class="mq3-ib mq3-attach" data-act="attach" aria-label="Attach"' + (S.files ? "" : " hidden") + ">" + ic("clip") + "</button></div>" +
        '<button type="button" class="mq3-go" data-act="go" aria-label="Record voice">' + ic("mic") + "</button></div>" +
        '<div class="mq3-recbar" hidden><span class="mq3-dot"></span><span class="mq3-rt">0:00</span><span class="mq3-rw"></span><span class="mq3-hint">‹ Slide to cancel</span>' +
        '<button type="button" class="mq3-ib" data-act="reccancel" aria-label="Cancel recording">' + ic("trash") + '</button><button type="button" class="mq3-go" data-act="recsend" aria-label="Send voice">' + ic("send") + "</button></div>" +
        '<div class="mq3-emoji" hidden><span class="mq3-egrab" aria-hidden="true"></span>' + EMOJI.map(function (x) { return '<button type="button" data-emo="' + x + '">' + x + "</button>"; }).join("") +
        '<button type="button" class="mq3-edel" data-emo-del aria-label="Delete">' + ic("bksp") + "</button></div>" +
        (S.role === "t" ? '<div class="mq3-stm" hidden role="menu" aria-label="Class status"></div>' : "") +
        '<div class="mq3-menu" hidden>' +
        '<button type="button" data-pick="media">' + ic("img") + "<span>Photos &amp; videos</span></button>" +
        '<button type="button" data-pick="camera">' + ic("cam") + "<span>Camera</span></button>" +
        '<button type="button" data-pick="doc">' + ic("doc") + "<span>Document</span></button>" +
        '<button type="button" data-pick="audio">' + ic("music") + "<span>Audio</span></button></div>";
      var ta = els.comp.querySelector("textarea");
      var draft = sessionStorage.getItem("mq3d:" + V.id); if (draft) ta.value = draft;
      fit(ta); goIcon(); paintHold();
    };
    /* v7 · the admin: a student on hold — the teacher does not see what the student sends */
    function paintHold() {
      var hb = els.comp.querySelector(".mq3-hold"); if (!hb) return;
      var it = itemOf(V.id), h = (S.role === "a" || (S.role === "t" && it && it.k === "class")) && it ? it.hold : null;   /* v12: the teacher too */
      if (!h) { hb.hidden = true; hb.innerHTML = ""; return; }
      var dd = function (d) { return d ? new Date(d + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : ""; };
      var why = h.why === "paused" ? "Class paused" : h.why === "ended" ? "Calendar ended" + (h.until ? " on " + dd(h.until) : "")
        : (h.names && h.names.length ? h.names.slice(0, 3).join(", ") + (h.names.length > 3 ? " +" + (h.names.length - 3) : "") + " on hold" : "On hold");
      hb.innerHTML = S.role === "t"
        ? ic("shield") + "<span><b>Class on hold · " + esc(why.charAt(0).toLowerCase() + why.slice(1)) + "</b> — what the student sends reaches the office only, until the class continues</span>"
        : ic("shield") + "<span><b>" + esc(why) + "</b> · the teacher doesn\u2019t see what " + (it.k === "batch" ? "they send" : "the student sends") + " — only you do</span>";
      hb.hidden = false;
    }
    V.paintHold = paintHold;
    /* v7 · the emoji panel: opens over the keyboard's place, closes the easy way */
    var coarse = function () { try { return matchMedia("(pointer:coarse)").matches; } catch (x) { return false; } };
    function emoOpen(on) {
      var box = els.comp.querySelector(".mq3-emoji"), b = els.comp.querySelector(".mq3-emb"), ta = els.comp.querySelector("textarea"); if (!box) return;
      if (on === !box.hidden) return;
      box.hidden = !on; box.style.transform = "";
      if (on) { box.classList.remove("in"); void box.offsetWidth; box.classList.add("in"); stOpen(false); var mn = els.comp.querySelector(".mq3-menu"); if (mn) mn.hidden = true; }
      if (b) { b.innerHTML = ic(on && coarse() ? "kbd" : "emoji"); b.classList.toggle("on", on); b.setAttribute("aria-expanded", on); b.setAttribute("aria-label", on && coarse() ? "Keyboard" : "Emoji"); }
      if (on && coarse() && ta && document.activeElement === ta) ta.blur();
    }
    function stOpen(on) {
      var mb = els.comp.querySelector(".mq3-stm"), b = els.comp.querySelector(".mq3-stb"); if (!mb) return;
      if (on) {
        var it = itemOf(V.id), dd = new Date(todayIST() + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
        var o = function (k) { return '<button type="button" role="menuitem" data-st="' + k + '" class="' + ST[k].c + '"><i aria-hidden="true">' + (k === "done" ? "✓" : "✕") + "</i><span><b>" + esc(ST[k].t) + "</b><small>" + esc(ST[k].s) + "</small></span></button>"; };
        mb.innerHTML = "<small>Today · " + esc(dd) + "</small>" + o("done") + o("off");      /* v8: ✓ and ✕ only */
        emoOpen(false); var mn = els.comp.querySelector(".mq3-menu"); if (mn) mn.hidden = true;
      }
      mb.hidden = !on; if (b) { b.classList.toggle("on", on); b.setAttribute("aria-expanded", on); }
      if (on) { mb.classList.remove("in"); void mb.offsetWidth; mb.classList.add("in"); }
    }
    function delLast(ta) {
      var v = ta.value, s0 = ta.selectionStart == null ? v.length : ta.selectionStart, e0 = ta.selectionEnd == null ? s0 : ta.selectionEnd;
      if (e0 > s0) { ta.value = v.slice(0, s0) + v.slice(e0); ta.selectionStart = ta.selectionEnd = s0; return; }
      if (!s0) return;
      var head = v.slice(0, s0), cut = 1;
      try { if (window.Intl && Intl.Segmenter) { var segs = Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(head)); cut = segs.length ? segs[segs.length - 1].segment.length : 1; } } catch (x) {}
      ta.value = head.slice(0, head.length - cut) + v.slice(s0); ta.selectionStart = ta.selectionEnd = s0 - cut;
    }
    els.comp.addEventListener("focusin", function (e) { if (e.target.tagName === "TEXTAREA") { emoOpen(false); stOpen(false); } });
    host.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      var box = els.comp.querySelector(".mq3-emoji"), mb = els.comp.querySelector(".mq3-stm");
      if (box && !box.hidden) { emoOpen(false); e.stopPropagation(); } else if (mb && !mb.hidden) { stOpen(false); e.stopPropagation(); }
    });
    /* a swipe down on the panel puts it away */
    (function () {
      var y0 = 0, on = false, dy = 0;
      els.comp.addEventListener("touchstart", function (e) {
        var box = e.target.closest && e.target.closest(".mq3-emoji"); on = !!box && box.scrollTop <= 0 && e.touches.length === 1; dy = 0;
        if (on) y0 = e.touches[0].clientY;
      }, { passive: true });
      els.comp.addEventListener("touchmove", function (e) {
        if (!on) return; var box = els.comp.querySelector(".mq3-emoji"); if (!box) return;
        dy = e.touches[0].clientY - y0;
        if (dy < 0 || box.scrollTop > 0) { box.style.transform = ""; if (dy < -6) on = false; return; }
        box.style.transition = "none"; box.style.transform = "translateY(" + Math.round(dy * .85) + "px)";
      }, { passive: true });
      els.comp.addEventListener("touchend", function () {
        if (!on) return; on = false; var box = els.comp.querySelector(".mq3-emoji"); if (!box) return;
        box.style.transition = "";
        if (dy > 56) { V.lpAt = Date.now(); emoOpen(false); } else box.style.transform = "";
      }, { passive: true });
    })();
    function fit(ta) { ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight, 132) + "px"; }
    function goIcon() {
      var ta = els.comp.querySelector("textarea"), go = els.comp.querySelector(".mq3-bar .mq3-go"); if (!ta || !go) return;
      var has = !!ta.value.trim(), mic = !has && S.files;
      go.innerHTML = ic(mic ? "mic" : "send"); go.classList.toggle("mic", mic); go.setAttribute("aria-label", mic ? "Hold to record a voice message" : "Send");
      go.disabled = !has && !mic;
    }

    /* paint messages */
    V.paint = function (how) {
      if (!V.id) return;
      var c = conv(V.id), it = itemOf(V.id), box = els.msgs;
      var nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 140;
      if (how === "ticks") { paintTicks(c); return; }
      var oldH = box.scrollHeight, oldTop = box.scrollTop;
      if (!c.loaded && !c.msgs.length) { els.list.innerHTML = skeleton(); return; }
      var h = "", last = "", q = V.search.toLowerCase(), firstUnread = 0;
      if (V.unreadAt) { var others = c.msgs.filter(function (m) { return m.id > 0 && m.s !== S.me; }); var fu = others[others.length - V.unreadAt]; firstUnread = fu ? fu.id : 0; }
      if (c.more) h += '<div class="mq3-older"><span class="mq3-spin"></span></div>';
      else if (c.loaded) h += '<div class="mq3-keep">' + ic("lock") + " Messages and files are kept for 30 days</div>";
      if (c.loaded && !c.msgs.length) h += '<div class="mq3-empty">No messages yet. Say salaam 👋</div>';
      var prev = null;
      c.msgs.forEach(function (m) {
        if (q && !(String(m.b || "").toLowerCase().indexOf(q) >= 0 || String((m.f || {}).nm || "").toLowerCase().indexOf(q) >= 0)) return;
        var ub = firstUnread && m.id === firstUnread ? '<div class="mq3-unread" id="mq3u"><span>' + V.unreadAt + (V.unreadAt === 1 ? " unread message" : " unread messages") + "</span></div>" : "";
        var k = dkey(m.t); if (k !== last) { last = k; prev = null; h += ub + '<div class="mq3-day"><span>' + dayLabel(m.t) + "</span></div>"; ub = ""; }
        h += ub;
        h += rowHtml(c, m, it, prev); prev = m;
      });
      els.list.innerHTML = h;
      if (how === "older") { box.scrollTop = oldTop + (box.scrollHeight - oldH); }
      else if (how === "all") {
        var u = els.list.querySelector("#mq3u");
        var uTop = u ? u.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop : 0;
        if (u && uTop < box.scrollHeight - box.clientHeight) box.scrollTop = Math.max(0, uTop - 56); else box.scrollTop = box.scrollHeight;
      }
      else if (how === "mine" || nearBottom) box.scrollTop = box.scrollHeight;
      else if (how === "new") { V.fabCount = (V.fabCount || 0) + 1; }
      if (how === "all-keep" && nearBottom) box.scrollTop = box.scrollHeight;
      fab(); paintPlay(true);
      if (how === "new" || how === "all") readSoon();
      watchTop();
    };
    V.paintOne = function (m) {
      var row = els.list.querySelector('.mq3-row[data-id="' + m.id + '"]'); if (!row) { V.paint("all-keep"); return; }
      var c = conv(V.id), i = c.msgs.indexOf(m), prev = i > 0 ? c.msgs[i - 1] : null;
      var t = document.createElement("div"); t.innerHTML = rowHtml(c, m, itemOf(V.id), prev && dkey(prev.t) === dkey(m.t) ? prev : null);
      row.replaceWith(t.firstChild);
    };
    function paintTicks(c) {
      els.list.querySelectorAll(".mq3-row.me").forEach(function (row) {
        var m = findMsg(V.id, row.dataset.id); if (!m || m.x) return;
        var tk = row.querySelector(".mq3-tk"), want = tickOf(c, m);
        if (tk && !tk.classList.contains(want)) { var t = document.createElement("span"); t.innerHTML = TICK[want]; tk.replaceWith(t.firstChild); }
      });
      V.paintHead();
    }
    function skeleton() { var h = ""; for (var i = 0; i < 6; i++) h += '<div class="mq3-row ' + (i % 3 ? "them" : "me") + '"><div class="mq3-b sk" style="width:' + (38 + (i * 13) % 40) + '%"></div></div>'; return h; }
    function fab() {
      var box = els.msgs, far = box.scrollHeight - box.scrollTop - box.clientHeight > 300;
      els.fab.hidden = !far;
      var b = els.fab.querySelector(".mq3-badge"); if (!far) V.fabCount = 0; b.hidden = !V.fabCount; b.textContent = V.fabCount || "";
    }
    var topObs = null;
    function watchTop() {
      if (topObs) return;
      if (!("IntersectionObserver" in window)) return;
      topObs = new IntersectionObserver(function (en) { if (en[0].isIntersecting && V.id) fetchOlder(V.id); }, { root: els.msgs, rootMargin: "300px 0px 0px 0px" });
      topObs.observe(els.top);
    }
    els.msgs.addEventListener("scroll", function () { fab(); var box = els.msgs; if (box.scrollHeight - box.scrollTop - box.clientHeight < 60) readSoon(); }, { passive: true });

    /* composer actions */
    function send() {
      var ta = els.comp.querySelector("textarea"); if (!ta) return;
      var v = ta.value; if (!v.trim()) return;
      ta.value = ""; fit(ta); goIcon(); sessionStorage.removeItem("mq3d:" + V.id);
      sendText(V.id, v, V.reply); setReply(null);
      if (!matchMedia("(pointer:coarse)").matches) ta.focus();
    }
    function setReply(m) {
      V.reply = m;
      var bar = els.comp.querySelector(".mq3-rbar"); if (!bar) return;
      if (!m) { bar.hidden = true; bar.innerHTML = ""; return; }
      bar.innerHTML = '<div class="mq3-q" style="--h:' + hue(m.s) + '"><b>' + esc(m.s === S.me ? "You" : m.s === "a" ? "Admin" : m.n) + "</b><span>" + esc(preview(m)) + '</span></div><button type="button" class="mq3-ib" data-act="noreply" aria-label="Cancel reply">' + ic("close") + "</button>";
      bar.hidden = false;
      var ta = els.comp.querySelector("textarea"); if (ta) ta.focus();
    }
    var picker = document.createElement("input"); picker.type = "file"; picker.hidden = true; host.appendChild(picker);
    picker.addEventListener("change", function () {
      var files = Array.prototype.slice.call(picker.files || []).slice(0, 10), rep = V.reply;
      files.forEach(function (f, i) { sendFile(V.id, f, "", i === 0 ? rep : null); });
      setReply(null); picker.value = "";
    });
    function pick(what) {
      picker.removeAttribute("capture"); picker.multiple = what === "media";
      picker.accept = what === "media" ? "image/*,video/*" : what === "camera" ? "image/*" : what === "audio" ? "audio/*" : ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.rtf,.odt";
      if (what === "camera") picker.setAttribute("capture", "environment");
      picker.click();
    }

    /* voice: hold to record, slide left to cancel, slide up to lock; a tap starts hands-free */
    var press = null;
    function recUI(on) {
      var bar = els.comp.querySelector(".mq3-bar"), rb = els.comp.querySelector(".mq3-recbar"); if (!bar || !rb) return;
      bar.hidden = on; rb.hidden = !on; rb.classList.toggle("locked", !!(V.rec && V.rec.locked));
    }
    function startRec(locked) {
      if (V.rec) return;
      var shown = "", wn = -1;
      var R = Recorder(function (ms, wave) {
        var rb = els.comp.querySelector(".mq3-recbar"); if (!rb) return;
        var t = mmssF(ms); if (t !== shown) { shown = t; rb.querySelector(".mq3-rt").textContent = t; }   /* v14: only the digits that changed */
        if (wave.length === wn) return; wn = wave.length;
        var w = rb.querySelector(".mq3-rw"), last = wave.slice(-28), h = "";
        for (var i = 0; i < last.length; i++) h += '<i style="--v:' + Math.max(2, Math.round(last[i] * 26)) + '"></i>';
        w.innerHTML = h;
      });
      V.rec = R; R.locked = !!locked; R.onLimit = function () { finishRec(true); };
      R.onLost = function () { if (V.rec === R) { cancelRec(); toast("The microphone stopped — voice message not sent"); } };
      var rt = els.comp.querySelector(".mq3-recbar .mq3-rt"); if (rt) rt.textContent = "0:00";
      recUI(true);
      /* v14: a chat taken off the page, or a page in the background, never keeps the mic */
      R.wd = setInterval(function () {
        if (V.rec !== R) { clearInterval(R.wd); return; }
        if (!host.isConnected) { clearInterval(R.wd); V.rec = null; R.stop(); S.views.delete(V); return; }
        if (document.hidden) { cancelRec(); toast("Voice message stopped"); }
      }, 400);
      R.start().catch(function (er) {
        clearInterval(R.wd);
        if (V.rec !== R) return;                                         /* stopped already — no message */
        V.rec = null; recUI(false); toast("Allow the microphone to send voice messages");
      });
    }
    function finishRec(sendIt) {
      var R = V.rec; if (!R) return; V.rec = null; clearInterval(R.wd);
      if (!R.on) { R.stop(); recUI(false); return; }                    /* v14: the mic had not started — nothing to send */
      recUI(false);
      R.stop().then(function (out) {
        if (!sendIt) return;
        if (out.ms < 800 || !out.blob.size) { toast("Hold to record, release to send"); return; }
        var mime = out.mime === "audio/x-m4a" ? "audio/mp4" : out.mime;
        var file = new File([out.blob], "voice." + (/mp4/.test(mime) ? "m4a" : /ogg/.test(mime) ? "ogg" : "webm"), { type: mime });
        sendFile(V.id, file, "", V.reply, { kind: "voice", mime: mime, meta: { dur: out.ms, wave: out.wave } }); setReply(null);
      });
    }
    function cancelRec() { finishRec(false); }
    els.comp.addEventListener("pointerdown", function (e) {
      var go = e.target.closest(".mq3-bar .mq3-go.mic"); if (!go) return;
      e.preventDefault();
      press = { x: e.clientX, y: e.clientY, t: Date.now(), id: e.pointerId };
      window.addEventListener("pointermove", onMove); window.addEventListener("pointerup", endPress); window.addEventListener("pointercancel", onCancel);
      startRec(false);
    });
    function unhook() { window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", endPress); window.removeEventListener("pointercancel", onCancel); }
    function onCancel() { unhook(); if (press) { press = null; if (V.rec && !V.rec.locked) cancelRec(); } }
    function onMove(e) {
      if (!press || !V.rec || V.rec.locked) return;
      var dx = e.clientX - press.x, dy = e.clientY - press.y, rb = els.comp.querySelector(".mq3-recbar");
      if (rb) rb.style.setProperty("--dx", Math.min(0, dx) + "px");
      if (dx < -90) { press = null; unhook(); cancelRec(); toast("Voice message cancelled"); }
      else if (dy < -70) { V.rec.locked = true; recUI(true); press = null; unhook(); }
    }
    function endPress(e) {
      unhook();
      if (!press) return;
      var quick = Date.now() - press.t < 280; press = null;
      if (!V.rec) return;
      if (quick) { V.rec.locked = true; recUI(true); return; }
      if (!V.rec.locked) finishRec(true);
    }

    els.comp.addEventListener("input", function (e) {
      if (e.target.tagName !== "TEXTAREA") return;
      fit(e.target); goIcon(); sendTyping(V.id);
      try { sessionStorage.setItem("mq3d:" + V.id, e.target.value); } catch (x) {}
    });
    els.comp.addEventListener("keydown", function (e) {
      if (e.target.tagName === "TEXTAREA" && e.key === "Enter" && !e.shiftKey && !matchMedia("(pointer:coarse)").matches) { e.preventDefault(); send(); }
    });
    els.find.querySelector("input").addEventListener("input", debounce(function () { V.search = els.find.querySelector("input").value.trim(); V.paint("all-keep"); }, 200));

    /* long-press / right-click: the message menu */
    var lp = null;
    els.list.addEventListener("pointerdown", function (e) {
      var row = e.target.closest(".mq3-row"); if (!row || (e.target.closest("button,a") && !e.target.closest(".mq3-media"))) return;
      lp = { row: row, x: e.clientX, y: e.clientY, t: setTimeout(function () { lp = null; V.lpAt = Date.now(); msgMenu(row); }, 480) };
    });
    /* v7 · swipe right to reply: the message follows the finger, the arrow fills in */
    function swOk(row) { var m = findMsg(V.id, row.dataset.id); return !!(m && m.id > 0 && !m.x && canSend(itemOf(V.id))); }
    function swMove(L, dx) {
      var d = Math.max(0, Math.min(92, dx * .72)), row = L.row;
      if (!L.ind) { L.ind = document.createElement("span"); L.ind.className = "mq3-swr"; L.ind.innerHTML = ic("reply"); row.appendChild(L.ind); row.classList.add("swp"); }
      row.style.transition = "none"; row.style.transform = "translate3d(" + d + "px,0,0)";
      var p = Math.min(1, d / 58); L.ind.style.opacity = p; L.ind.style.transform = "translate(-50%,-50%) scale(" + (.6 + .4 * p) + ")";
      var armed = d >= 58;
      if (armed !== !!L.armed) { L.armed = armed; L.ind.classList.toggle("on", armed); if (armed) { try { if (navigator.vibrate) navigator.vibrate(8); } catch (x) {} } }
    }
    function swEnd(L) {
      var row = L.row, ind = L.ind;
      row.style.transition = "transform .26s cubic-bezier(.2,.9,.3,1.25)"; row.style.transform = "";
      setTimeout(function () { row.style.transition = ""; row.classList.remove("swp"); if (ind && ind.parentNode) ind.parentNode.removeChild(ind); }, 280);
      V.lpAt = Date.now();
      if (L.armed) { var m = findMsg(V.id, row.dataset.id); if (m) setReply(m); }
    }
    els.list.addEventListener("pointermove", function (e) {
      if (!lp) return;
      var dx = e.clientX - lp.x, dy = e.clientY - lp.y;
      if (lp.sw) { if (e.cancelable) e.preventDefault(); swMove(lp, dx); return; }
      if (Math.abs(dy) > 10 || Math.abs(dx) > 10) {
        clearTimeout(lp.t);
        if (dx > 10 && Math.abs(dx) > Math.abs(dy) * 1.4 && swOk(lp.row)) { lp.sw = true; try { var sel = window.getSelection(); if (sel) sel.removeAllRanges(); } catch (x) {} swMove(lp, dx); }
        else if (Math.abs(dy) > 10) lp = null;
      }
    });
    ["pointerup", "pointercancel"].forEach(function (t) { els.list.addEventListener(t, function () { if (lp) { clearTimeout(lp.t); if (lp.sw) swEnd(lp); lp = null; } }); });
    els.list.addEventListener("contextmenu", function (e) { var row = e.target.closest(".mq3-row"); if (row && !e.target.closest("a")) { e.preventDefault(); msgMenu(row); } });

    function msgMenu(row) {
      var m = findMsg(V.id, row.dataset.id); if (!m || m.id < 0 || m.x) return;
      var it = itemOf(V.id), mine = m.s === S.me;
      var canDel = S.role === "a" || (mine && Date.now() - m.t < 864e5);
      var h = '<div class="mq3-sbox mq3-act"><div class="mq3-grab"></div>' +
        (canSend(it) ? '<button type="button" data-do="reply">' + ic("reply") + "Reply</button>" : "") +
        (m.b ? '<button type="button" data-do="copy">' + ic("copy") + "Copy</button>" : "") +
        (mine && S.role !== "s" ? '<button type="button" data-do="minfo">' + ic("info") + "Info</button>" : "") +
        (canDel ? '<button type="button" class="red" data-do="del">' + ic("trash") + "Delete for everyone</button>" : "") + "</div>";
      openSheet(h, m);
      row.classList.add("sel");
    }
    function openSheet(h, m) {
      els.sheet.innerHTML = h; els.sheet.hidden = false; els.sheet._m = m || null;
      requestAnimationFrame(function () { els.sheet.classList.add("in"); });
    }
    function closeSheet() {
      els.sheet.classList.remove("in");
      els.list.querySelectorAll(".mq3-row.sel").forEach(function (r) { r.classList.remove("sel"); });
      setTimeout(function () { if (!els.sheet.classList.contains("in")) { els.sheet.hidden = true; els.sheet.innerHTML = ""; } }, 220);
    }
    els.sheet.addEventListener("click", function (e) {
      if (e.target === els.sheet) { closeSheet(); return; }
      var b = e.target.closest("[data-do]"); if (!b) return;
      var m = els.sheet._m, d = b.dataset.do;
      if (d === "reply") { closeSheet(); setReply(m); }
      else if (d === "copy") { closeSheet(); try { navigator.clipboard.writeText(m.b); toast("Copied"); } catch (x) { toast("Could not copy"); } }
      else if (d === "del") {
        openSheet('<div class="mq3-sbox"><b class="mq3-st">Delete for everyone?</b><p class="mq3-sp2">This message will be removed for everyone in this chat.</p><div class="mq3-two"><button type="button" data-do="x">Cancel</button><button type="button" class="red" data-do="delok">Delete</button></div></div>', m);
      }
      else if (d === "delok") {
        closeSheet(); var was = { b: m.b, f: m.f }; m.x = true; m.b = ""; delete m.f; V.paint("all-keep");
        call({ action: "del", c: V.id, id: m.id }).then(function (r) { if (r.result !== "success") { m.x = false; m.b = was.b; m.f = was.f; V.paint("all-keep"); toast(ERR[r.error] || "Could not delete"); } else saveConv(conv(V.id)); });
      }
      else if (d === "minfo") {
        els.sheet.innerHTML = '<div class="mq3-sbox"><b class="mq3-st">Message info</b><div class="mq3-spin c"></div></div>';
        call({ action: "info", c: V.id, id: m.id }).then(function (r) {
          if (r.result !== "success") { closeSheet(); toast("Could not load"); return; }
          var rows = r.rows || [], rd = rows.filter(function (x) { return x.rd; }), dl = rows.filter(function (x) { return !x.rd && x.dl; }), no = rows.filter(function (x) { return !x.dl; });
          var grp = function (t, a, cls) { return a.length ? '<div class="mq3-ig"><small>' + t + " · " + a.length + "</small>" + a.map(function (x) { return '<div class="mq3-mem">' + av(x.n) + "<span>" + esc(x.n) + "</span>" + (x.at ? "<time>" + hm(x.at) + "</time>" : "") + "</div>"; }).join("") + "</div>" : ""; };
          els.sheet.innerHTML = '<div class="mq3-sbox"><div class="mq3-grab"></div><b class="mq3-st">Message info</b>' + grp("Read by", rd) + grp("Delivered to", dl) + grp("Not delivered yet", no) + (!rows.length ? '<p class="mq3-sp2">No one else is in this chat yet.</p>' : "") + "</div>";
        });
      }
      else if (d === "x") closeSheet();
      else if (d === "obatch") { var ib = itemOf(V.id); closeSheet(); if (ib && S.o.openBatch) S.o.openBatch(ib.ref); }
    });
    function groupInfo() {
      var it = itemOf(V.id); if (!it) return;
      openSheet('<div class="mq3-sbox"><div class="mq3-grab"></div><div class="mq3-gi">' + av(it.ti, it.k, true) + "<b>" + esc(it.ti) + "</b><small>" + esc(it.su || "") + '</small></div><div class="mq3-spin c"></div></div>');
      call({ action: "members", c: V.id }).then(function (r) {
        if (r.result !== "success" || els.sheet.hidden) return;
        var mem = r.members || [];
        var sw = S.role === "a" && it.k === "batch"
          ? '<p class="mq3-sp2">' + ic("lock") + " Chat " + (r.on ? "on" : "off") + " · " + (r.as ? "everyone can send" : "only admin and teacher can send") + ". Change it in the batch: " + esc(it.ref) + " → Chat.</p>" +
            (typeof S.o.openBatch === "function" ? '<div class="mq3-two"><button type="button" data-do="obatch">Open batch ' + esc(it.ref) + "</button></div>" : "") : "";
        var note = it.k === "class" ? '<p class="mq3-sp2">' + ic("shield") + (S.role === "a" ? " You are in every class chat. Your online status and reads are hidden." : " The academy office can also read and reply in this chat.") + "</p>" : "";
        els.sheet.querySelector(".mq3-sbox").innerHTML = '<div class="mq3-grab"></div><div class="mq3-gi">' + av(it.ti, it.k, true) + "<b>" + esc(it.ti) + "</b><small>" + esc(it.su || "") + "</small></div>" + sw + note +
          '<div class="mq3-ig"><small>' + mem.length + (mem.length === 1 ? " member" : " members") + "</small>" +
          mem.map(function (x) { return '<div class="mq3-mem">' + av(x.n) + "<span>" + esc(x.n) + "<small>" + esc(x.r) + "</small></span>" + (conv(V.id).online.has(x.w) ? '<i class="mq3-on">online</i>' : "") + "</div>"; }).join("") + "</div>";
      });
    }

    host.addEventListener("click", function (e) {
      if (V.lpAt && Date.now() - V.lpAt < 700) { V.lpAt = 0; return; }
      var t = e.target, a = t.closest("[data-act]"), emo = t.closest("[data-emo]"), pk = t.closest("[data-pick]");
      var emoBox = els.comp.querySelector(".mq3-emoji"), menu = els.comp.querySelector(".mq3-menu"), stp = t.closest("[data-st]");
      if (emo) { var ta = els.comp.querySelector("textarea"); if (ta) { var s = ta.selectionStart == null ? ta.value.length : ta.selectionStart; ta.value = ta.value.slice(0, s) + emo.dataset.emo + ta.value.slice(ta.selectionEnd == null ? s : ta.selectionEnd); ta.selectionStart = ta.selectionEnd = s + emo.dataset.emo.length; fit(ta); goIcon(); try { sessionStorage.setItem("mq3d:" + V.id, ta.value); } catch (x) {} } return; }
      if (t.closest("[data-emo-del]")) { var tb = els.comp.querySelector("textarea"); if (tb) { delLast(tb); fit(tb); goIcon(); } return; }
      if (stp) { stOpen(false); sendStatus(V.id, stp.dataset.st); try { if (navigator.vibrate) navigator.vibrate(10); } catch (x) {} return; }
      if (pk) { menu.hidden = true; pick(pk.dataset.pick); return; }
      if (!t.closest(".mq3-comp")) { if (emoBox && !emoBox.hidden) emoOpen(false); stOpen(false); }
      if (!a) { if (menu && !t.closest(".mq3-menu")) menu.hidden = true; if (!t.closest(".mq3-stm")) stOpen(false); return; }
      if (a.dataset.act !== "status") stOpen(false);
      var row = t.closest(".mq3-row"), m = row ? findMsg(V.id, row.dataset.id) : null, act = a.dataset.act;
      if (act !== "attach" && menu) menu.hidden = true;
      switch (act) {
        case "back": opt.onBack && opt.onBack(); break;
        case "info": groupInfo(); break;
        case "desccopy": (function () {
          var t = V.descText ? V.descText() : ""; if (!t) return;
          var ok = function () { toast("Class details copied"); var b = els.desc.querySelector(".mq3-dcopy"); if (b) { b.classList.add("done"); setTimeout(function () { b.classList.remove("done"); }, 1400); } };
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, function () { fallbackCopy(t) ? ok() : toast("Could not copy"); });
          else fallbackCopy(t) ? ok() : toast("Could not copy");
        })(); break;
        case "descfold": (function () { var b = els.desc, o = !b.classList.contains("open"); b.classList.add("anim"); b.classList.toggle("open", o); var h = b.querySelector(".mq3-dh"); if (h) h.setAttribute("aria-expanded", String(o)); })(); break;
        case "find": els.find.hidden = !els.find.hidden; if (!els.find.hidden) els.find.querySelector("input").focus(); else { V.search = ""; V.paint("all-keep"); } break;
        case "findx": els.find.hidden = true; V.search = ""; els.find.querySelector("input").value = ""; V.paint("all-keep"); break;
        case "bottom": els.msgs.scrollTo({ top: els.msgs.scrollHeight, behavior: "smooth" }); break;
        case "go": if (!a.classList.contains("mic")) send(); break;
        case "recsend": finishRec(true); break;
        case "reccancel": cancelRec(); break;
        case "emoji":
          if (emoBox && !emoBox.hidden) { emoOpen(false); var tk = els.comp.querySelector("textarea"); if (tk && coarse()) tk.focus(); }
          else emoOpen(true);
          break;
        case "status": var sm = els.comp.querySelector(".mq3-stm"); stOpen(!!(sm && sm.hidden)); break;
        case "attach": menu.hidden = !menu.hidden; break;
        case "noreply": setReply(null); break;
        case "obatch": var ob = itemOf(V.id); if (ob && S.o.openBatch) S.o.openBatch(ob.ref); break;
        case "play": if (m) togglePlay(V.id, m.id); break;
        case "qa-play": qaToggle(a.closest(".mq3-qa")); break;
        case "qa-prev": qaStep(a.closest(".mq3-qa"), -1); break;
        case "qa-next": qaStep(a.closest(".mq3-qa"), 1); break;
        case "qa-seek": qaSeek(a, e); break;
        case "qa-full": qaFull(a.closest(".mq3-qa")); break;
        case "speed": S.speed = S.speed === 1 ? 1.5 : S.speed === 1.5 ? 2 : 1; if (S.audio) S.audio.playbackRate = S.speed; document.querySelectorAll(".mq3-sp").forEach(function (b) { b.textContent = S.speed + "×"; }); break;
        case "view": if (m) viewer(m); break;
        case "cancel": if (m) { m.cancel = true; if (m.xhr) m.xhr.abort(); else removeLocal(V.id, m); } break;
        case "retry": if (m && m.retry) m.retry(); break;
        case "resend": if (m) deliver(V.id, m); break;
        case "join": if (m && S.o.join) S.o.join(m.meta || {}); break;
        case "goto":
          var to = els.list.querySelector('.mq3-row[data-id="' + a.dataset.to + '"]');
          if (to) { to.scrollIntoView({ block: "center", behavior: "smooth" }); to.classList.add("flash"); setTimeout(function () { to.classList.remove("flash"); }, 1400); }
          break;
      }
    });
    V.stopRec = function () { if (V.rec) cancelRec(); };
    V.emb = !!opt.embedded;
    V.busy = function () {
      if (V.rec) return true;
      var a = document.activeElement;
      return !!(a && host.contains(a) && /^(TEXTAREA|INPUT)$/.test(a.tagName)) || !els.sheet.hidden;
    };
    V.destroy = function () { if (V.rec) cancelRec(); if (topObs) topObs.disconnect(); S.views.delete(V); host.innerHTML = ""; host.classList.remove("mq3-view"); syncTopics(); };
    S.views.add(V);
    return V;
  }

  /* ---------------- photo / video viewer ---------------- */
  function viewer(m) {
    var f = m.f || {}, src = f.u || f.local; if (!src) return;
    var d = document.createElement("div"); d.className = "mq3-lb";
    d.innerHTML = '<div class="mq3-lbh"><b>' + esc(m.s === S.me ? "You" : m.s === "a" ? "Admin" : m.n || "") + "</b><small>" + esc(dayLabel(m.t) + " · " + hm(m.t)) + "</small>" +
      '<a class="mq3-ib" href="' + esc(src) + '" target="_blank" rel="noopener" aria-label="Open original">' + ic("down") + '</a><button type="button" class="mq3-ib" data-x aria-label="Close">' + ic("close") + "</button></div>" +
      (m.k === "video" ? '<video src="' + esc(src) + '" controls autoplay playsinline></video>' : '<img src="' + esc(src) + '" alt="Photo">') +
      (m.b ? '<p class="mq3-lbc">' + linkify(m.b) + "</p>" : "");
    var close = function () { d.classList.remove("in"); setTimeout(function () { d.remove(); }, 200); document.removeEventListener("keydown", key); };
    var key = function (e) { if (e.key === "Escape") close(); };
    d.addEventListener("click", function (e) { if (e.target === d || e.target.closest("[data-x]")) close(); });
    document.addEventListener("keydown", key);
    document.body.appendChild(d); requestAnimationFrame(function () { d.classList.add("in"); });
  }

  /* ---------------- the overlay: list + chat ---------------- */
  function makeOverlay() {
    var root = document.createElement("div"); root.className = "mq3"; root.hidden = true;
    root.innerHTML = '<div class="mq3-shell" role="dialog" aria-label="Chats"><section class="mq3-side">' +
      '<header class="mq3-lh"><b>' + esc(S.o.title || "Chats") + '</b><button type="button" class="mq3-ib" data-l="close" aria-label="Close chats">' + ic("close") + "</button></header>" +
      '<div class="mq3-ls"><span>' + ic("search") + '</span><input type="search" placeholder="Search" aria-label="Search chats"></div>' +
      '<div class="mq3-tabs" role="tablist" hidden></div><div class="mq3-items" role="list"></div></section>' +
      '<section class="mq3-main"><div class="mq3-pane"></div><div class="mq3-blank">' + ic("chat") + "<b>ManzilulQuran chats</b><small>Pick a chat to start</small></div></section></div>";
    document.body.appendChild(root);
    var O = { root: root, tab: S.role === "t" ? "class" : "batch", q: "" };
    var pane = root.querySelector(".mq3-pane"), itemsEl = root.querySelector(".mq3-items"), tabsEl = root.querySelector(".mq3-tabs");
    O.view = makeView(pane, { onBack: function () { O.closeChat(); }, isShown: function () { return !root.hidden && root.classList.contains("chat-open"); } });
    O.paintList = function () {
      if (root.hidden && !O.dirty) { O.dirty = true; return; }
      O.dirty = false;
      var kinds = { batch: 0, class: 0 }, unread = { batch: 0, class: 0 };
      S.items.forEach(function (it) { kinds[it.k]++; unread[it.k] += it.u || 0; });
      var showTabs = S.role === "a" || (kinds.batch && kinds.class), hasOn = S.role === "a" && typeof S.o.online === "function";
      tabsEl.hidden = !showTabs;
      if (showTabs) {
        if (!kinds[O.tab] && S.role !== "a") O.tab = kinds.class ? "class" : "batch";
        var order = S.role === "t" ? ["class", "batch"] : hasOn ? ["batch", "class", "online"] : ["batch", "class"];
        var onN = O.on && O.on.ok ? O.on.n : 0;
        tabsEl.innerHTML = order.map(function (k) {
          return '<button type="button" role="tab" data-tab="' + k + '" aria-selected="' + (O.tab === k) + '"' + (k === "online" ? ' class="mq3-ontab"' : "") + ">" +
            (k === "online" ? '<i class="mq3-ondot" aria-hidden="true"></i>Online' : k === "batch" ? "Batches" : "Students") +
            (k === "online" ? (onN ? '<span class="mq3-badge on">' + onN + "</span>" : "") : unread[k] ? '<span class="mq3-badge">' + unread[k] + "</span>" : "") + "</button>";
        }).join("");
      }
      if (hasOn && O.tab === "online") { O.paintOnline(); return; }
      var q = O.q.toLowerCase();
      var list = S.items.filter(function (it) { return (!showTabs || it.k === O.tab) && (!q || (it.ti + " " + it.su).toLowerCase().indexOf(q) >= 0); });
      if (S.role === "a") list.sort(function (a, b) { return (b.on ? 1 : 0) - (a.on ? 1 : 0); });
      if (!S.ready) { itemsEl.innerHTML = '<div class="mq3-item sk"></div><div class="mq3-item sk"></div><div class="mq3-item sk"></div>'; return; }
      if (!list.length) {
        itemsEl.innerHTML = '<div class="mq3-none">' + ic("chat") + "<b>" + (q ? "No chats found" : "No chats yet") + "</b><small>" +
          (q ? "" : S.role === "a" ? (O.tab === "class" ? "Turn on chat in a student's class sheet (Access → Chat)." : "Active batches show here.") : "Chats appear here when the office turns them on.") + "</small></div>";
        return;
      }
      itemsEl.innerHTML = list.map(function (it) {
        var tt = typingText(it.c), lm = it.lm, mine = lm && lm.s === S.me;
        var pv = !it.on ? '<em class="mq3-off">Chat off</em>' : tt ? '<em class="mq3-typ">' + esc(tt) + "</em>" :
          lm ? (mine && !lm.x ? TICK[tickOf(conv(it.c), lm)] : "") + esc((!mine && (it.k === "batch" || S.role === "a") && !lm.x ? (lm.s === "a" ? "Admin" : lm.n) + ": " : "") + preview(lm)) : '<span class="mq3-dim">' + esc(it.su || "") + "</span>";
        return '<button type="button" class="mq3-item' + (it.u ? " unread" : "") + (O.view.id === it.c && root.classList.contains("chat-open") ? " cur" : "") + '" data-c="' + it.c + '" role="listitem">' +
          av(it.ti, it.k) + '<span class="mq3-mid"><b>' + esc(it.ti) + "</b><small>" + pv + '</small></span><span class="mq3-end"><time>' + (lm ? listTime(lm.t) : "") + "</time>" +
          (it.u ? '<span class="mq3-badge">' + it.u + "</span>" : "") + "</span></button>";
      }).join("");
    };
    /* v10 · admin: who is online now */
    O.on = null;
    O.loadOnline = function (quiet) {
      if (S.role !== "a" || typeof S.o.online !== "function" || O.onBusy) return;
      O.onBusy = true;
      Promise.resolve().then(function () { return S.o.online(); }).then(function (r) {
        O.onBusy = false;
        if (r && r.result === "success") {
          var g = { individual: r.individual || [], batch: r.batch || [], teachers: r.teachers || [] };
          O.on = { ok: true, g: g, n: g.individual.length + g.batch.length + g.teachers.length, at: Date.now() };
        } else if (!O.on || !O.on.ok) O.on = { ok: false, err: (r && r.error) || "offline" };
        O.paintList();
      }, function () { O.onBusy = false; if (!O.on) O.on = { ok: false, err: "offline" }; O.paintList(); });
    };
    O.onTimer = setInterval(function () { if (!root.hidden && !document.hidden) O.loadOnline(true); }, 30000);
    function onAgo(t) {
      var s = Math.max(0, Math.round((Date.now() - new Date(t).getTime()) / 1000));
      return s < 75 ? "now" : Math.round(s / 60) + " min";
    }
    O.paintOnline = function () {
      var D = O.on;
      if (!D) { itemsEl.innerHTML = '<div class="mq3-item sk"></div><div class="mq3-item sk"></div>'; O.loadOnline(); return; }
      if (!D.ok) { itemsEl.innerHTML = '<div class="mq3-none">' + ic("chat") + "<b>Couldn't load who is online</b><small>Check the internet — it tries again by itself.</small></div>"; return; }
      var q = O.q.toLowerCase(), hit = function (x) { return !q || ((x.name || "") + " " + (x.course || "") + " " + (x.batch || "") + " " + (x.sid || x.id || "")).toLowerCase().indexOf(q) >= 0; };
      var G = [["individual", "Individual students"], ["batch", "Batch students"], ["teachers", "Teachers"]];
      var total = 0, body = G.map(function (gk) {
        var list = (D.g[gk[0]] || []).filter(hit); total += list.length;
        if (!list.length) return "";
        return '<div class="mq3-onh"><span>' + gk[1] + "</span><b>" + list.length + "</b></div>" + list.map(function (x) {
          var kind = gk[0] === "teachers" ? "teacher" : gk[0] === "batch" ? "batch" : "class";
          var cref = kind === "class" ? x.chat : kind === "batch" ? x.chat : "", chatIt = cref ? S.byRef.get(kind + ":" + cref) : null;
          var id = kind === "teacher" ? x.id : kind === "batch" ? x.batchId : x.classId;
          var sub = kind === "teacher" ? "Teacher · " + (x.id || "") : kind === "batch" ? (x.batch || x.batchId || "") : [x.course, x.sid].filter(Boolean).join(" · ");
          return '<button type="button" class="mq3-item mq3-onr" data-on="' + esc(kind) + '" data-id="' + esc(id || "") + '" data-sid="' + esc(x.sid || "") + '"' + (chatIt ? ' data-oc="' + esc(chatIt.c) + '"' : "") + ' role="listitem">' +
            '<span class="mq3-onav">' + av(x.name || "?", kind === "batch" ? "class" : kind) + '<i aria-hidden="true"></i></span>' +
            '<span class="mq3-mid"><b>' + esc(x.name || "—") + "</b><small>" + esc(sub) + "</small></span>" +
            '<span class="mq3-end"><time>' + esc(onAgo(x.at)) + '</time><em class="mq3-ongo">' + (chatIt ? "Chat" : kind === "teacher" ? "Profile" : kind === "batch" ? "Batch" : "Sheet") + "</em></span></button>";
        }).join("");
      }).join("");
      var head = '<div class="mq3-onsum"><span><i class="mq3-ondot" aria-hidden="true"></i><b>' + D.n + "</b> online now</span><small>" +
        [D.g.individual.length ? D.g.individual.length + " individual" : "", D.g.batch.length ? D.g.batch.length + " batch" : "", D.g.teachers.length ? D.g.teachers.length + " teacher" + (D.g.teachers.length > 1 ? "s" : "") : ""].filter(Boolean).join(" · ") +
        "</small></div>";
      itemsEl.innerHTML = head + (total ? body : '<div class="mq3-none">' + ic("chat") + "<b>" + (q ? "No one found" : "No one is online right now") + "</b><small>" +
        (q ? "" : "Students and teachers show here while their class page or teacher page is open.") + "</small></div>") +
        '<p class="mq3-onnote">Only you see this. It updates every 30 seconds.</p>';
    };
    O.open = function () {
      if (!root.hidden) return;
      root.hidden = false; O.paintList();
      requestAnimationFrame(function () { root.classList.add("in"); });
      document.documentElement.classList.add("mq3-lock");
      try { history.pushState({ mq3: 1 }, ""); O.hist = true; } catch (e) {}
      if (Date.now() - S.lastInbox > 10000) loadInbox();
      if (O.tab === "online" || !O.on || Date.now() - (O.on.at || 0) > 30000) O.loadOnline(true);
    };
    O.close = function (fromPop) {
      if (root.hidden) return;
      root.classList.remove("in", "chat-open");
      setTimeout(function () { root.hidden = true; }, 220);
      document.documentElement.classList.remove("mq3-lock");
      O.view.stopRec();
      if (O.hist && !fromPop) { O.hist = false; try { history.back(); } catch (e) {} }
      O.hist = false;
    };
    O.openChat = function (id) {
      O.open();
      var it = itemOf(id); if (it && tabsEl && !tabsEl.hidden) O.tab = it.k;
      root.classList.add("chat-open");
      O.view.set(id);
      O.paintList();
    };
    O.closeChat = function () { root.classList.remove("chat-open"); O.view.id = null; syncTopics(); O.paintList(); if (matchMedia("(min-width: 900px)").matches) return; };
    root.addEventListener("click", function (e) {
      var t = e.target;
      if (t === root) { O.close(); return; }
      var it = t.closest(".mq3-item[data-c]"); if (it) { O.openChat(it.dataset.c); return; }
      var onr = t.closest(".mq3-onr");
      if (onr) {
        if (onr.dataset.oc) { O.openChat(onr.dataset.oc); return; }
        if (typeof S.o.openPerson === "function") S.o.openPerson({ kind: onr.dataset.on, id: onr.dataset.id, sid: onr.dataset.sid });
        return;
      }
      var tb = t.closest("[data-tab]"); if (tb) { O.tab = tb.dataset.tab; if (O.tab === "online") O.loadOnline(true); O.paintList(); return; }
      if (t.closest('[data-l="close"]')) O.close();
    });
    root.querySelector(".mq3-ls input").addEventListener("input", debounce(function (e) { O.q = root.querySelector(".mq3-ls input").value.trim(); O.paintList(); }, 150));
    window.addEventListener("popstate", function () {
      if (root.hidden) return;
      if (root.classList.contains("chat-open") && !matchMedia("(min-width: 900px)").matches) { O.closeChat(); try { history.pushState({ mq3: 1 }, ""); O.hist = true; } catch (e) {} }
      else { O.hist = false; O.close(true); }
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !root.hidden && !document.querySelector(".mq3-lb")) { if (root.classList.contains("chat-open") && !matchMedia("(min-width: 900px)").matches) O.closeChat(); else O.close(); } });
    return O;
  }

  /* ---------------- public API ---------------- */
  var api = {
    init: function (o) {
      if (S.o) return api;
      S.o = Object.assign({ ns: "x", title: "Chats" }, o || {}); S.role = S.o.role || "s"; if (S.o.me) S.me = S.o.me;
      S.overlay = makeOverlay();
      DB.get("inbox").then(function (x) { if (x && !S.ready && x.items) applyInbox(x, true); });
      loadInbox().then(function () { setTimeout(rtStart, 50); });
      document.addEventListener("pointerdown", function unlock() { try { var AC = window.AudioContext || window.webkitAudioContext; if (AC && !S.sound) S.sound = new AC(); } catch (e) {} document.removeEventListener("pointerdown", unlock); }, { once: true });
      return api;
    },
    ready: function () { return S.inboxBusy || Promise.resolve(); },
    openInbox: function () { if (S.overlay) S.overlay.open(); },
    openId: function (id) { if (S.overlay) S.overlay.openChat(id); },
    open: function (kind, ref) {
      var go = function () { var it = S.byRef.get(kind + ":" + ref); if (it) api.openId(it.c); else toast(ERR.no_chat); };
      S.ready ? go() : loadInbox().then(go);
    },
    close: function () { if (S.overlay) S.overlay.close(); },
    mount: function (el, opt) {
      /* v14: a chat drawn again in the same place replaces the old one; chats taken off the page are let go */
      S.views.forEach(function (o) { if (o.emb && (o.host === el || !o.host.isConnected)) { try { o.destroy(); } catch (e) { S.views.delete(o); } } });
      var v = makeView(el, { embedded: true });
      var go = function () { var it = S.byRef.get(opt.kind + ":" + opt.ref); if (it) v.set(it.c); else el.innerHTML = '<div class="mq3-note pad">This chat is not available.</div>'; };
      S.ready ? go() : loadInbox().then(go);
      return { destroy: function () { v.destroy(); }, refresh: function () { if (v.id) fetchNew(v.id); } };
    },
    sendInvite: function (kind, ref, meta) {
      var go = function () {
        var it = S.byRef.get(kind + ":" + ref); if (!it) return Promise.resolve(false);
        var m = localMsg(it.c, { k: "invite", b: "", meta: meta || {} });
        return deliver(it.c, m);
      };
      return S.ready ? go() : loadInbox().then(go);
    },
    /* v8: a text message into a chat by class (plan) id or Batch ID — the teacher's Quran tool */
    sendText: function (kind, ref, text) {
      var go = function () {
        var it = S.byRef.get(kind + ":" + ref); if (!it || !canSend(it)) return Promise.resolve(false);
        var m = localMsg(it.c, { k: "text", b: String(text || "") });
        return deliver(it.c, m);
      };
      return S.ready ? go() : loadInbox().then(go);
    },
    quran: null,
    has: function (kind, ref) { var it = S.byRef.get(kind + ":" + ref); return !!(it && it.on); },
    unread: function (kind, ref) { var it = S.byRef.get(kind + ":" + ref); return it ? it.u || 0 : 0; },
    total: function () { var n = 0; S.items.forEach(function (it) { n += it.u || 0; }); return n; },
    items: function () { return S.items.slice(); },
    refresh: function () { return loadInbox(); },
    /* v14: someone is recording, or typing in a chat — a page should not draw its chat again now */
    recording: function () { var r = false; S.views.forEach(function (v) { if (v.rec) r = true; }); return r; },
    busy: function () { var b = false; S.views.forEach(function (v) { if (v.host.isConnected && v.busy && v.busy()) b = true; }); return b; }
  };
  /* v14: leaving the page never leaves a mic on */
  window.addEventListener("pagehide", function () { S.views.forEach(function (v) { if (v.rec) v.stopRec(); }); });
  api.quran = QA_API;
  window.MQChat3 = api;
})();
