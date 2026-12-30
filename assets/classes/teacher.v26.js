/* =================================================================
   ░░  ManzilulQuran — TEACHER PAGE  v26  ░░
   v26 (2026-12-30, needs clsdemo-lock-v1.sql): = v25 +
     · THE LINK HAS ITS LOCK: a teacher's link only says who it is; the phone number and date of birth open it, once
       per phone. No link → no sign-in form. A link not used for 30 days stops working. The admin's own phone opens
       it as a preview, with a bar saying so and "Test as teacher".
     · WHO TOOK THE CLASS: a day another teacher took (Sub, an exam they held, a cover day marked absent / leave) keeps
       its mark in the student's month, with that teacher's name below, and does not count in this teacher's Held /
       Absent / Leave (an exam set to "both teachers" counts for both).
   v25 (2026-12-17): = v24 +
     · QUR'AN AYAH → SHARE TO: the students of today's cover / sub / exam classes are in the list too (marked Cover)
       and can be picked — for that day only, while the cover is on.
     · NOTICES: the newest is at the top, right under Request leave and the box to post an update — the page
       opens on the latest, with the buttons in sight.
   v24 (2026-12-17): = v23 + EXAMS AND CLASS TESTS BY ANOTHER TEACHER (clsdemo-exam-v1.sql): a day the office marks
     Exa / Test in the attendance with another teacher as "held by" comes like a cover, named Exam / Class test —
     in Today, Coming and its own page (Join with the day's own link when set, material, chat); "✓ Exam done" keeps
     the attendance's Exa / Test (held by you) instead of Sub. The own teacher sees "Exam · held by X" on that day.
   v23 (2026-12-17): = v22 + the live line waits while the teacher records a voice message, types in a chat or has
     the chat's menu open (MQChat3.busy, chat.v14.js) — the chat is not drawn again under their finger; it catches
     up a moment after they finish.
   v22 (2026-12-15): (phase 4, clsdemo-phase4-v1.sql)
   · LIVE: the page has its own live line (clsdemo_tme → rt, a secret topic for this teacher alone). When the office
     marks or changes attendance, the study material or a link, a class (time, pause, teacher), a cover, a notice or
     a leave answer, a class chat, a calendar or a batch, the page reads itself again at once — no reload. It waits
     while a form is being typed in or a sheet (leave, profile) is open, and catches up when the page comes back.
   v21 (2026-12-15): (phase 3, clsdemo-phase3-v1.sql)
   · WHATSAPP THE OFFICE, ALWAYS: a WhatsApp button in the header, on every screen. It opens the office's number —
     this teacher's own office number when the office set one (the profile's Access tab), else the one in Settings
     (clsdemo_tcfg). The WhatsApp group stays off for teachers (Invite / Share on WhatsApp only when the office
     switches them on).
   · An admin in the teachers list signs in the same way; their page says "Admin".
   v20 (2026-12-15): (phase 2, clsdemo-phase2-v1.sql)
   · A CLASS COVERED BY ANOTHER TEACHER: when the office closes the own teacher's Join for that day (the default),
     the Join is off that day ("Covered today · Join closed"); the chat stays. The cover teacher's Join opens the
     cover's own Meet link when the office set one.
   · A TEACHER CHANGE FROM A LATER DAY: the old teacher keeps the student until that day ("Moving on 20 Dec");
     the new teacher sees the student now, marked "Starts 20 Dec", with no Today and no Join before that day —
     a "new student" notice opens the student at once (no more "shows from the first class day").
   · NEW: a student who became this teacher's in the last 7 days has a small "NEW" tag in My students.
   v19 (2026-12-15): (phase 1, clsdemo-phase1-v1.sql)
   · a student who STOPPED or MOVED to another teacher stays under "Earlier in <month>" in My students for every month
     they had classes with this teacher (not only this month), with that month's marks: held · absent · leave, and
     the last class day
   · HOLD notices ("On hold · …" / "Class continues · …") open that student's sheet, like the other student notices
   · loads with chat.v12.js: the student's chat shows "Class on hold" while the class is paused or the calendar ended
   v18 (2026-12-11):
   · NOTICES THAT OPEN: a notice about a student (a new student, "your class is covered by …") opens that student's
     sheet; a cover notice opens the cover; a batch cover opens the batch day (server: clsdemo-sheet-v2.sql, notes.ref).
   · TOOLS: the teacher's own tools only — Qur'an ayah (share into the chats) and the Whiteboard. A student's Hifz report
     is in that student's sheet (Class and Material), set apart from the books; no Hifz app links on the teacher page.
   · SMOOTHER: the student / cover / batch sheets slide in and out; the student sheet's tabs slide with a moving
     underline; the main tabs slide the page in from the side they are on.
   v17 (2026-12-11): WHATSAPP ONLY WHEN THE OFFICE SWITCHES IT ON (Settings → Teacher page, clsdemo-tsettings-v1.sql).
   The academy's WhatsApp group is the admin, the help desk and the students — never the teacher. So by default:
   · Invite has no "On WhatsApp" / "Both" (individual: Copy + In chat; batch: the batch chat) — setting waInvite
   · a Qur'an passage has no "Share on WhatsApp instead" — setting waShare
   · leave requests and "Contact office" go to the office number set there (officeWa) — read with clsdemo_tcfg.
   v16 (2026-12-11): · A COVER CLASS opens as the student's page, kept small: Class (time, Join, the office's note,
       ✓ Class done) · Material (the books and the Hifz report) · Chat with the student — on the cover day only
       (the chat shows that day's messages). "✓ Class done" marks the attendance Sub, taken by this teacher; it can be
       taken back the same day. The cover day or the day after.
     · the Hifz report and the Hifz Learning app open inside this page (inview.v1.js), never as a new tab
     · make-ups are off: no make-up frames in a student's month; a class held on a free day counts in Held
   v15 (2026-12-10): · TOOLS → QUR'AN AYAH: choose the surah, the ayah (or a range) and the reciter, listen to it here,
       then "Share to" — the link is copied at once, and the ayah goes into the chats of the students (and batches)
       the teacher picks. In the chat it plays inside the chat (chat.v8.js), nobody leaves the chat.
     · a student's month: make-ups and extra classes are counted inside Held (no separate tiles); an absence that
       was made up is not counted as absent
     · the class chat is chat.v8.js: the class status has two marks, ✓ Class done and ✕ No class today
     · ANOTHER TIME ON SOME DAYS (times.v1.js): today's list, Live/Starts soon, the next class, the invite and
       the free-time check use that day's time (e.g. 7:00 PM, Fridays 7:30 PM); the week line says it
   v14 (2026-12-10): a student's month shows MAKE-UPS (gold frame) and EXTRA classes (dashed gold frame) the way the
   attendance reads them (extra.v1.js), and a missed day that was made up gets a gold dot; "Made up" and "Extra" join the
   counts. The marks now carry their make-up day (clsdemo-phase-e.sql). The class chat is chat.v7.js: the teacher's
   CLASS STATUS button (✓ Class done / ✕ didn't happen) sits beside the emoji.
   v13 (2026-12-09): MY FREE TIME is quick to set: tap two-hour boxes (6–8 am, 8–10 am … 8–10 pm) day by day,
   tap a day to change the whole day, a time at the top to change every day, or one tap on a ready pattern
   (All day / Mornings / Afternoons / Evenings). The exact-time editor stays under "Fine-tune". Saved the same way.
   The office's Access switches now also hold on the server (clsdemo-phase-d.sql): without Join and Invites the
   student's link is not sent, so "linked" (sheet.linked) — not the link — tells this page a class sheet exists.
   v12 (2026-12-09): a batch is handled here, not in the class sheet (that is for the students): Join (the batch's
   Meet link, on the class day), Invite (the class day's invite into the batch chat and/or WhatsApp, as the office set
   it for the batch), Batch chat, a month CALENDAR of the batch's classes, and the students' ATTENDANCE ANALYSIS when
   the office allows it. Server: clsdemo_batt_t 'list' (meet, share, inviteVia, chatOn, analysis) and 'month'
   (clsdemo-phase-b.sql).
   v11 (2026-12-09): BATCH CLASSES (server clsdemo_batt_t, clsdemo-batch-att.sql) — separate from the individual
   attendance. Today: the batch classes of the day (own batches and batches this teacher covers), a nudge for
   yesterday's unmarked class. Students: My batches. A batch opens a page with the class (Open class / Join), today
   and yesterday, and the students: P / A, All present, Save → tap again to confirm. Marking the students tells
   the office the class was held (or taken by the substitute). The office can still change it.
   v10 (2026-12-08): CHAT v2 — the WhatsApp-style chat (chat.v3.js / MQChat3, server clsdemo-chat-v2.sql). A student's
   Chat tab shows the class chat (student + teacher + the office) when the office switched chat on for that class, as
   before. A Chats button in the top bar lists every chat, batch groups included. New messages arrive by realtime;
   nothing polls. Text, voice, photos, videos and files, kept 30 days. The invite card works as before.
   v9 (2026-12-07): a student's LESSONS in the Class tab — the study material allotted on the class sheet, the
   Hifz report link and, for a Hifz course, the Hifz Learning app. A TOOLS tab: the whiteboard for every teacher,
   the Hifz Learning app only for a teacher with a Hifz student. Invite on WhatsApp opens WhatsApp with the join
   link to choose the class group (admin · teacher · student) — never a student's own number. The attendance note
   no longer names Academic Service.
   v8 (needs clsdemo-chat-switch-v1.sql): CHAT PER STUDENT. Chat is off for a student until the office switches it
   on in the class sheet (a student → Class → Access → Chat). While it is off: no Chat tab, no unread count, no "In chat" /
   "Both" invite for that student (WhatsApp and Copy stay). Read with clsdemo_chat_flags_t when the page loads,
   every 45 s with the unread check, and on opening a student when older than a minute. Before the SQL is run,
   or with no clear answer, chat stays hidden — off is the default. The teacher-level chat permission still applies.
   v7 (needs clsdemo-month-v1.sql): after a teacher change the old teacher keeps the classes they took — the server
   counts a mark for the teacher who had the class that day; a student who moved to another teacher or left this
   month shows under "Earlier this month" with the classes taken with you.
   -----------------------------------------------------------------
   The teacher's own page (/teacher/ — demo first at /portal/demo/teacher/).
   Needs engine.v1.js, api.v9.js and catalog.v2.js loaded before it.

   DOORS: the direct link (?tp=TOKEN) or a sign-in with phone number /
   teacher ID + date of birth. Either gives a session kept on this phone;
   the date of birth is checked on the server, never here.

   SHOWS, for the teacher's own students only (from Academic Service):
   today's classes, each student's limited class sheet (class & join,
   invite, study material, attendance as the office marked it),
   notices + updates + leave requests (leave also opens WhatsApp to the
   office), and the teacher's free time for new classes.
   NEVER: fees, salary, phone numbers, other teachers' students.
   v3: chat with each student (chat.v1.js) — text, voice, invite cards,
   kept 3 days; unread badges; Invite → in chat / WhatsApp / both.
   v4: the class days are on the student's Class tab (weekly days, time,
   the next class dates from the class sheet's calendar); the invite
   picks which class day it is for, and the WhatsApp text and the chat
   card both carry the weekly days (chat.v2.js).

   v5: the class sheet (calendar → today's link) is read through the
   teacher's own sign-in (clsdemo_tsheet, keyed by plan), so a student
   sheet with the student sign-in on still gives the teacher the link.
   COVER CLASSES: a class the office asked this teacher to cover shows in
   Today with first name, course, time, the office's note and — on that
   day only — the Join and the study material (clsdemo_tsubjoin). No chat,
   invite, phone or share link. Own classes covered by someone show
   "Covered by …". Today ends with the cover list (coming + last 45 days).
   v6: PAUSE + STOP from the attendance. A paused day is not a class day
   (not in Today, no Join, not "unmarked"); the student shows "Paused ·
   restarts …"; a stopped class shows its last day, then leaves the page
   (clsdemo_tme sends status, endDate and pauses — clsdemo-pause-stop-v1.sql).
   PUBLISHED FILES ARE IMMUTABLE. Create teacher.v23.js to change this.
   ================================================================= */
(function(){
"use strict";
let OFFICE_WA = "917025070415";
const CFG = { waInvite: false, waShare: false, loaded: false, kind: "teacher" };   /* v17: from the office's Settings · v21: + kind */
function loadCfg(){
  if(!T.session) return Promise.resolve();
  return mqTeacherRpc("tcfg", { p_session: T.session }).then(o => {
    if(!o || o.result !== "success") return;
    const was = CFG.waInvite + "|" + CFG.waShare;
    CFG.waInvite = !!o.waInvite; CFG.waShare = !!o.waShare; CFG.loaded = true;
    const wasWa = OFFICE_WA, wasKind = CFG.kind;
    if(/^\d{11,15}$/.test(String(o.officeWa || ""))) OFFICE_WA = String(o.officeWa);
    CFG.kind = o.kind === "admin" ? "admin" : "teacher";                                       /* v21 */
    if((wasWa !== OFFICE_WA || wasKind !== CFG.kind) && T.me){ document.querySelectorAll("a.t21-wa").forEach(a => { a.href = "https://wa.me/" + OFFICE_WA; });
      const k = document.querySelector(".top .who .t21-k"); if(k) k.hidden = CFG.kind !== "admin"; }
    if(was !== CFG.waInvite + "|" + CFG.waShare && T.me){ try{ if(T.plan) renderStudent(); else if(T.bv) renderBatchView(); }catch(x){} }
  }).catch(() => {});
}
const SKEY = "mq_teacher_" + (window.MQ_SUPABASE_PREFIX || "");
const DOWS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const WEEK = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const STATUS_MARK = { "Completed":"P", "Student Absent":"A", "Teacher Absent":"T", "Student Leave":"L", "Substitute":"S", "Note":"N", "Rescheduled":"R", "Cancelled":"C" };
const HELD = { P:1, S:1, E:1, X:1 };
const e = s => escapeHtml(s == null ? "" : String(s));
const pad = n => String(n).padStart(2, "0");
const app = () => document.getElementById("app");

const T = { session: "", me: null, month: "", tab: "today", plan: null, stab: "class", menu: false,
            leave: null, draft: null, sheets: {}, busy: false, profile: false, unread: {}, chat: null,
            subs: null, cover: null, ctab: "class", cchat: null, cbusy: false, coverJoin: {}, chatOn: {}, chatAt: 0, chatBusy: null, batt: null, bv: null };

/* ---------------- small helpers ---------------- */
function today(){ return istTodayISO(); }
function curMonth(){ return today().slice(0, 7); }
function dowOf(ds){ return DOWS[new Date(ds + "T00:00:00Z").getUTCDay()]; }
function monthDays(m){ const [y, mo] = m.split("-").map(Number); return new Date(Date.UTC(y, mo, 0)).getUTCDate(); }
function shiftMonth(m, n){ let [y, mo] = m.split("-").map(Number); mo += n; while(mo < 1){ mo += 12; y--; } while(mo > 12){ mo -= 12; y++; } return y + "-" + pad(mo); }
function addDaysISO(ds, n){ return new Date(Date.parse(ds + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10); }
function fmtD(ds){ try{ return new Date(ds + "T00:00:00").toLocaleDateString("en-IN", { weekday:"short", day:"numeric", month:"short" }); }catch(x){ return ds; } }
function fmtRange(l){ return l.from === l.to ? fmtD(l.from) : fmtD(l.from) + " – " + fmtD(l.to); }
function dayCount(l){ return Math.round((Date.parse(l.to) - Date.parse(l.from)) / 864e5) + 1; }
function ago(ts){ const s = (Date.now() - new Date(ts).getTime()) / 1000; if(s < 90) return "just now"; if(s < 3600) return Math.round(s/60) + " min ago"; if(s < 86400) return Math.round(s/3600) + " h ago"; return new Date(ts).toLocaleDateString("en-IN", { day:"numeric", month:"short" }); }
function initials(n){ return String(n || "?").split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join("").toUpperCase(); }
function toMin(t){ const m = /^(\d{1,2}):(\d{2})/.exec(t || ""); return m ? (+m[1]) * 60 + (+m[2]) : null; }
function minTo(m){ return pad(Math.floor(m / 60)) + ":" + pad(m % 60); }
function dayName(d){ if(typeof d === "number") return DOWS[d] || ""; const s = String(d || "").slice(0, 3); return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase(); }
function planDays(p){ return (p.days || []).map(dayName).filter(Boolean); }
/* v15: the time on a day (today when no day is given) — a class can have another time on some days */
function planTime(p, ds){ const t = window.MQTimes ? MQTimes.on(p, ds || today()) : p.time; return t || p.time || (p.sheet && p.sheet.classTime) || ""; }
function planTimeLabel(p){ return window.MQTimes && MQTimes.extra(p).length ? MQTimes.label(p) : (planTime(p) ? formatTime(planTime(p)) : ""); }
function perms(){ return (T.me && T.me.perms) || {}; }
/* v10: chat for this student — the teacher may chat AND the office switched it on for this class (chat.v3.js knows) */
function chatOk(id){ return perms().chat !== false && !!(id && window.MQChat3 && MQChat3.has("class", id)); }
function loadChatOn(){
  if(!T.session || !window.MQChat3 || perms().chat === false) return Promise.resolve();
  if(!T.chatInit){
    T.chatInit = true;
    MQChat3.init({ role: "t", title: "Chats",
      ns: "clsdemo_|t|" + ((T.me && T.me.teacher && T.me.teacher.id) || ""),
      myName: (T.me && T.me.teacher && T.me.teacher.name) || "",
      call: b => mqTeacherRpc("chat_t", { p_session: T.session, p: b }),
      onUnread: (total, map) => {
        const next = {};
        Object.keys(map).forEach(k => { if(k.indexOf("class:") === 0) next[k.slice(6)] = map[k]; });
        const sig = JSON.stringify(next) + "|" + MQChat3.items().filter(it => it.on).map(it => it.ref).join(",");
        T.chatTotal = total;
        if(sig === T.chatSig) return;
        T.chatSig = sig; T.unread = next;
        if(T.plan){ if(T.stab !== "chat") renderStudent(); }
        else if(T.me && !T.leave && !T.profile && T.tab !== "time") keepScroll(renderMain);
      } });
  }
  return MQChat3.ready();
}
function plans(){ return (T.me && T.me.plans) || []; }
function planOf(id){ return plans().find(p => p.planId === id); }
function markOf(status, activity){ if(status === "Completed") return activity === "Exam" ? "E" : activity === "Test" ? "X" : "P"; return STATUS_MARK[status] || ""; }
function toast(msg){ const d = document.createElement("div"); d.className = "toast"; d.textContent = msg; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); }
const IC = {
  tools:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4M7 13l3-3 2 2 4-4"/>',
  today:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 010 7M18 14.6c2 .7 3.2 2.6 3.5 5.4"/>',
  bell:'<path d="M6 16V11a6 6 0 0112 0v5l2 2H4z"/><path d="M10 21h4"/>',
  cal:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  back:'<path d="M15 18l-6-6 6-6"/>', video:'<rect x="2.5" y="6" width="13" height="12" rx="3"/><path d="M15.5 10.5 21 7.5v9l-5.5-3"/>',
  send:'<path d="M4 12l16-8-6 16-3-7z"/>', wa:'<path d="M20 11.6a8.3 8.3 0 01-12.3 7.2L3.5 20l1.3-4A8.3 8.3 0 1120 11.6z"/>',
  copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/>',
  chat:'<path d="M4 5h16v11H9l-5 4z"/>', x:'<path d="M6 6l12 12M18 6L6 18"/>', plus:'<path d="M12 5v14M5 12h14"/>',
  invite:'<path d="M4 4h16v16H4z"/><path d="M4 9h16"/><path d="M12 12v6M9 15h6"/>'
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;

/* ---------------- session ---------------- */
function readSession(){ try{ return localStorage.getItem(SKEY) || ""; }catch(x){ return ""; } }
function writeSession(s){ try{ if(s) localStorage.setItem(SKEY, s); else localStorage.removeItem(SKEY); }catch(x){} T.session = s || ""; }

/* ---------------- screens without data ---------------- */
function crest(){ return '<div class="crest"><img src="/logo.png" alt="ManzilulQuran" onerror="this.style.display=\'none\'"></div>'; }
function showLoading(text){ document.getElementById("nav").hidden = true; app().innerHTML = `<div class="center"><div class="state-box"><div class="spin"></div><p>${e(text || "Opening…")}</p></div></div>`; }
function showState(title, text, withLogin){
  document.getElementById("nav").hidden = true;
  app().innerHTML = `<div class="center pop"><div class="state-box">${crest()}<h2>${e(title)}</h2><p>${e(text)}</p>
    <a class="btn pri" href="https://wa.me/${OFFICE_WA}" target="_blank" rel="noopener">${ic("wa")} Contact office</a>
    ${withLogin ? '<div style="margin-top:12px"><button class="btn gh sm" data-t="tologin">Sign in another way</button></div>' : ""}</div></div>`;
}
/* v26: the link says who; phone + date of birth open it */
const LKEY = SKEY + "_link", AKEY = SKEY + "_astest";
function linkTok(){ const q = (new URLSearchParams(location.search).get("tp") || "").trim(); if(q) return q; try{ return localStorage.getItem(LKEY) || ""; }catch(x){ return ""; } }
function adminHere(){ try{ return typeof mqAdminSignedIn === "function" && !!mqAdminSignedIn(); }catch(x){ return false; } }
function asTest(){ try{ return sessionStorage.getItem(AKEY) === "1"; }catch(x){ return false; } }
function callAcademy(title, text){
  showState(title, text); previewBar();
  const c = document.querySelector(".center"); if(c) c.insertAdjacentHTML("beforeend", `<p style="text-align:center"><a class="btn pri" href="https://wa.me/${OFFICE_WA}" target="_blank" rel="noopener">WhatsApp the academy</a></p>`);
}
function linkProblem(why){
  if(why === "invalid_link"){ writeSession(""); return callAcademy("Link not valid", "This link has changed or is no longer active. Ask the academy for your new link."); }
  if(why === "expired"){ writeSession(""); return callAcademy("Link expired", "This link was not used for 30 days, so it has stopped working. Ask the academy for a new link."); }
  if(why === "paused") return callAcademy("Profile paused", "Your teacher profile is not active right now. Please contact the academy office.");
  if(why === "not_set_up") return showState("Not switched on yet", "Teacher profiles are not set up on the server yet. Please contact the office.");
  return showState("Can't connect", "Could not reach the academy. Check the internet and reload.");
}
async function openLink(msg){
  const tp = linkTok();
  if(!tp) return callAcademy("Open your own link", "Each teacher has their own link from the academy. Open that link to sign in.");
  showLoading("Opening your profile…");
  let r = null;
  try{
    const bearer = adminHere() && !asTest() ? await mqAdminToken(false).catch(() => null) : null;
    r = bearer ? await mqRpcBearer("tlink", { p_token: tp, p_device: deviceId() }, bearer) : await teacherLink(tp, deviceId());
  }catch(x){ r = null; }
  if(r && r.result === "success"){ writeSession(r.session); return load(); }
  if(r && r.result === "login") return showLogin(msg, r.name);
  linkProblem(r && r.error);
}
function previewBar(){
  let b = document.getElementById("t26bar");
  if(!adminHere() || !linkTok()){ if(b) b.remove(); return; }
  if(!b){ b = document.createElement("div"); b.id = "t26bar"; document.body.insertBefore(b, document.body.firstChild); }
  b.innerHTML = asTest() ? '<span><b>Testing as the teacher</b> — the sign-in as the teacher sees it.</span><button type="button" data-tb="admin">Admin preview</button>'
    : '<span><b>Admin preview</b> — the sign-in is skipped on your phone only.</span><button type="button" data-tb="test">Test as teacher</button>';
}
document.addEventListener("click", ev => { const b = ev.target.closest && ev.target.closest("[data-tb]"); if(!b) return;
  try{ if(b.dataset.tb === "test") sessionStorage.setItem(AKEY, "1"); else sessionStorage.removeItem(AKEY); }catch(x){}
  writeSession(""); location.reload(); });
(function(){ const st = document.createElement("style"); st.id = "t26css";
  st.textContent = "#t26bar{display:flex;align-items:center;gap:10px;padding:9px 14px;font-size:12.5px;line-height:1.35;color:#f3e6c4;background:#1b3a2d;border-bottom:1px solid rgba(228,201,135,.35)}#t26bar span{flex:1}#t26bar button{flex:none;min-height:34px;padding:0 12px;border-radius:999px;border:0;font:inherit;font-weight:800;color:#1a1206;background:#e4c987}" +
    ".t26-by{margin-top:12px}.t26-by .k{display:block;margin-bottom:6px}.t26-r{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid rgba(250,246,238,.08);font-size:13.5px}.t26-r b{font-weight:700}.t26-r > span{flex:1;min-width:0}.t26-r small{opacity:.7}" +
    ".cal .d.oth{outline:1.5px dashed rgba(196,165,255,.75);outline-offset:-2px}";
  document.head.appendChild(st); })();

/* v26: a day another teacher took — not this teacher's count */
function notMine(a){ return !!(a && a[5] && !a[7]); }

function showLogin(msg, name){
  previewBar();
  document.getElementById("nav").hidden = true;
  app().innerHTML = `<div class="center pop">
    ${crest()}<h1>${name ? "Assalamu Alaikum, " + e(name) : "Teacher Profile"}</h1><p class="sub">Sign in once on this phone</p>
    <form class="card" id="loginForm" autocomplete="off">
      <div class="field"><label for="lid">Phone number</label><input id="lid" type="tel" inputmode="tel" placeholder="e.g. 9847012345" autocomplete="tel"></div>
      <div class="field"><label for="ldob">Date of birth</label><input id="ldob" type="date" max="${today()}"><div class="hint">The date of birth the academy has on your teacher profile.</div></div>
      <div class="err" id="lerr">${e(msg || "")}</div>
      <button class="btn pri block" id="lbtn">Open my profile</button>
    </form>
    <p class="note" style="text-align:center">Use the phone number the academy has for you.</p></div>`;
  document.getElementById("loginForm").onsubmit = async function(ev){
    ev.preventDefault();
    const id = document.getElementById("lid").value.trim(), dob = document.getElementById("ldob").value;
    const err = document.getElementById("lerr"), btn = document.getElementById("lbtn");
    if(!id || !dob){ err.textContent = "Enter both."; return; }
    btn.disabled = true; btn.textContent = "Checking…"; err.textContent = "";
    const r = await mqTeacherRpc("tenter", { p_token: linkTok(), p_phone: id, p_dob: dob, p_device: deviceId() });
    btn.disabled = false; btn.textContent = "Open my profile";
    if(r && r.result === "success"){ writeSession(r.session); T.month = curMonth(); return load(); }
    const why = r && r.error;
    if(why === "paused" || why === "expired" || why === "invalid_link") return linkProblem(why);
    err.textContent = why === "locked" ? "Too many tries. Please wait 30 minutes and try again."
      : why === "wrong" ? "The phone number or date of birth does not match."
      : why === "no_phone" ? "The academy has no phone number for you yet. Ask them to add it."
      : why === "not_set_up" ? "Teacher profiles are not switched on yet."
      : "Could not reach the academy. Check the internet and try again.";
  };
}

/* ---------------- load ---------------- */
async function load(month){
  if(!T.me) showLoading("Opening your profile…");
  const out = await teacherMe(T.session, month || T.month || curMonth());
  if(!out || out.result !== "success"){
    const why = out && out.error;
    if(why === "signed_out"){ writeSession(""); T.me = null; return openLink("Please sign in again."); }
    if(why === "not_set_up") return showState("Not switched on yet", "Teacher profiles are not set up on the server yet. Please contact the office.");
    if(!T.me) return showState("Can't connect", "Could not reach the academy. Check the internet and reload.");
    toast("Could not refresh — showing the last copy"); return;
  }
  T.me = out; T.month = out.month;
  previewBar();
  liveStart();                                                                    /* v22 */
  if(!CFG.loaded) loadCfg();
  render();
  prefetchSheets();
  loadUnread();
  loadSubs();
  loadBatt();
}
/* v5: cover classes (both ways) */
async function loadSubs(){
  const out = await teacherSubs(T.session);
  if(out && out.result === "success"){
    const before = JSON.stringify(T.subs);
    T.subs = { cover: out.cover || [], covered: out.covered || [], today: out.today || today() };
    if(JSON.stringify(T.subs) !== before && T.me && !T.leave && !T.profile && (T.tab === "today" || T.tab === "students")) keepScroll(renderMain);
    if(T.plan) renderStudent();
  } else if(out && out.error === "signed_out"){ /* load() handles it */ }
  else T.subs = T.subs || { cover: [], covered: [], today: today(), off: true };
}
function coversToday(){ return ((T.subs && T.subs.cover) || []).filter(x => x.date === today()); }
function coveredOn(planId, ds){ return ((T.subs && T.subs.covered) || []).find(x => x.planId === planId && x.date === ds); }
/* v10: unread counts come from chat.v3.js (realtime), so there is nothing to poll */
function loadUnread(){ return loadChatOn(); }
function unreadOf(id){ return chatOk(id) ? (T.unread && T.unread[id]) || 0 : 0; }
/* today's link + calendars come from the student's class sheet — read through
   the teacher's own sign-in (v5), so the student sign-in never blocks it.
   Old servers without clsdemo_tsheet: the public read, as before. */
function sheetOf(p){ return p ? T.sheets[p.planId] : undefined; }
async function sheetData(p){
  const tok = p.sheet && p.sheet.token; if(!tok) return null;
  if(T.sheets[p.planId] !== undefined) return T.sheets[p.planId];
  let d = null;
  try{
    d = await teacherSheet(T.session, p.planId);
    if(d && d.error === "not_set_up") d = await fetchClass(tok);
  }catch(x){ d = null; }
  const ok = d && d.result === "success";
  T.sheets[p.planId] = ok ? Object.assign({}, d.data || d) : null;   // the sheet's own fields (calendars, studyMaterial …)
  return T.sheets[p.planId];
}
/* v22 · LIVE: a signal (ids only) → read again, once, a moment later */
const LIVE = { topic: "", client: null, ch: null, timer: 0, busy: false, again: false, missed: false, sheets: false, n: 0 };
const SBJS22 = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js";
function liveStart(){
  const topic = T.me && T.me.rt; if(!topic || LIVE.topic === topic) return;
  LIVE.topic = topic;
  const go = () => {
    try{
      if(!LIVE.client) LIVE.client = window.supabase.createClient(window.MQ_SUPABASE_URL, window.MQ_SUPABASE_KEY,
        { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "mqt-live" } });
      if(LIVE.ch){ try{ LIVE.client.removeChannel(LIVE.ch); }catch(x){} }
      LIVE.ch = LIVE.client.channel(topic, { config: { broadcast: { self: false }, private: false } });
      LIVE.ch.on("broadcast", { event: "*" }, msg => liveSignal(msg.event, msg.payload || {}));
      LIVE.ch.subscribe(st => { LIVE.ok = st === "SUBSCRIBED"; });
    }catch(x){}
  };
  if(window.supabase && window.supabase.createClient) return go();
  let n = 0;
  const w = setInterval(() => {
    if(window.supabase && window.supabase.createClient){ clearInterval(w); go(); }
    else if(++n > 24){ clearInterval(w); const sc = document.createElement("script"); sc.src = SBJS22; sc.async = true; sc.onload = go; document.head.appendChild(sc); }
  }, 250);
}
function liveSignal(ev, pay){
  LIVE.n++;
  if(ev === "sm" || ev === "cal" || ev === "chat" || ev === "plan"){ LIVE.sheets = true; }
  clearTimeout(LIVE.timer);
  LIVE.timer = setTimeout(liveRead, 900);
}
function liveBusy(){
  const a = document.activeElement;
  let chat = false; try{ chat = !!(window.MQChat3 && MQChat3.busy && MQChat3.busy()); }catch(x){}      /* v23 */
  return !!(chat || T.leave || T.profile || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !a.closest(".mq3-view")));
}
async function liveRead(){
  if(!T.me) return;
  if(document.hidden || liveBusy()){ LIVE.missed = true; return; }
  if(LIVE.busy){ LIVE.again = true; return; }
  LIVE.busy = true; LIVE.missed = false;
  try{
    if(LIVE.sheets){ T.sheets = {}; LIVE.sheets = false; }
    const y = window.scrollY;
    await load(T.month);
    window.scrollTo(0, y);
  }catch(x){}
  LIVE.busy = false;
  if(LIVE.again){ LIVE.again = false; setTimeout(liveRead, 300); }
}
document.addEventListener("visibilitychange", () => { if(!document.hidden && LIVE.missed) setTimeout(liveRead, 300); });
setInterval(() => { if(LIVE.missed && !document.hidden && !liveBusy()) liveRead(); }, 3000);
window.MQ_TLIVE = LIVE;
async function prefetchSheets(){
  const todays = plans().filter(classToday);
  await Promise.all(todays.map(sheetData));
  if(T.tab === "today" && !T.plan) renderMain();
}

/* ---------------- class-time logic ---------------- */
function classToday(p){ return isClassOn(p, today()); }
/* v6: a paused day or a day after the last class is no class day */
function pauseOn(p, ds){ return (Array.isArray(p.pauses) ? p.pauses : []).find(x => x && x.from && ds >= x.from && (!x.until || ds <= x.until)) || null; }
function pauseNext(p, ds){ return (Array.isArray(p.pauses) ? p.pauses : []).filter(x => x && x.from && (!x.until || x.until >= ds)).sort((a, b) => a.from < b.from ? -1 : 1)[0] || null; }
function noClass(p, ds){ if(p.endDate && ds > p.endDate) return "ended"; return pauseOn(p, ds) ? "paused" : ""; }
function isClassOn(p, ds){ return planDays(p).indexOf(dowOf(ds)) >= 0 && (!p.startDate || p.startDate <= ds) && !noClass(p, ds)
  && !(p.startsOn && ds < p.startsOn) && !(p.leavingOn && ds >= p.leavingOn); }                    /* v20: a teacher change from a later day */
/* v20: the office closed the own teacher's Join for a covered day */
function joinClosed(p, ds){ const cv = coveredOn(p.planId, ds); return cv && cv.blockOwn !== false ? cv : null; }
/* v20: became this teacher's in the last 7 days */
function isNewToMe(p){ const s = p.since || ""; if(!s || p.startsOn || s > today()) return false; return addDaysISO(s, 7) > today(); }
function restartDay(x){ return x && x.until ? addDaysISO(x.until, 1) : ""; }
function planNote(p){
  const t = today(), pz = pauseNext(p, t);
  if(p.endDate) return { k: "end", text: "Last class " + fmtD(p.endDate) };
  if(pz && pz.from <= t) return { k: "pz", text: "Paused" + (pz.until ? " · restarts " + fmtD(restartDay(pz)) : " · until the office restarts it") };
  if(pz) return { k: "pz", text: "Pause from " + fmtD(pz.from) + (pz.until ? " · back " + fmtD(restartDay(pz)) : "") };
  return null;
}
function liveState(p){
  const s = toMin(planTime(p)); if(s === null) return "none";
  const n = istNowMinutes(), en = s + (+p.duration || 50);
  return n >= s && n < en ? "live" : n < s && s - n <= 60 ? "soon" : n >= en ? "done" : "later";
}
function todayLink(p){ const d = sheetOf(p); if(!d) return ""; const f = todaysClassDay(d.calendars || []); return f && f.day && f.day.link || ""; }
function nextClassDate(p){
  const d = sheetOf(p);
  if(d && d.calendars){
    for(const c of d.calendars){ if(!joinAllowed(c)) continue; const n = buildDays(c).find(x => !x.isOff && isoDate(x.date) >= today() && !noClass(p, isoDate(x.date))); if(n) return isoDate(n.date); }
  }
  for(let i = 0; i < 60; i++){ const ds = addDaysISO(today(), i); if(isClassOn(p, ds)) return ds; }
  return today();
}
/* the next n class days: the class sheet's calendar when it is loaded, else the plan's weekdays */
function upcomingDates(p, n){
  const out = [], d = sheetOf(p), t = today();
  if(d && d.calendars){
    d.calendars.forEach(c => { if(!joinAllowed(c)) return; buildDays(c).forEach(x => { const ds = isoDate(x.date); if(!x.isOff && ds >= t && !noClass(p, ds) && out.indexOf(ds) < 0) out.push(ds); }); });
    out.sort();
  }
  if(!out.length){ for(let i = 0; i < 60 && out.length < n; i++){ const ds = addDaysISO(t, i); if(isClassOn(p, ds)) out.push(ds); } }
  return out.slice(0, n);
}
function invDate(p){ const up = upcomingDates(p, 6); return T.invDate && up.indexOf(T.invDate) >= 0 ? T.invDate : (classToday(p) ? today() : (up[0] || nextClassDate(p))); }
function weekLine(p){ const d = planDays(p), t = planTimeLabel(p); return d.length ? "Every " + d.join(" · ") + (t ? " · " + t : "") : ""; }
function classesLeftFor(p){
  const d = sheetOf(p); if(!d || !d.calendars) return null;
  const run = d.calendars.find(c => calStatus(c) === "Active"); return run ? classesLeft(run) : 0;
}

/* =================================================================
   MAIN
   ================================================================= */
/* v18: a sheet leaves with a slide; a new one may open at once (the old one is renamed first) */
function sheetOut(box){
  if(!box) return;
  if(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches){ box.remove(); return; }
  box.id = ""; box.classList.add("out");
  let done = false; const end = () => { if(done) return; done = true; box.remove(); };
  box.addEventListener("animationend", end, { once: true }); setTimeout(end, 420);
}
function render(){
  if(!T.me) return;
  renderMain();
  if(T.plan) renderStudent();
}
function renderMain(){
  const me = T.me, nav = document.getElementById("nav");
  nav.hidden = !!(T.leave || T.profile);    // a bottom sheet is open: it takes the whole bottom
  const un = me.unseen || 0;
  nav.innerHTML = `<div class="in">${[["today","Today","today"],["students","Students","users"],["notices","Notices","bell"],["tools","Tools","tools"],["time","My time","cal"]]
    .map(([k, l, i]) => { const n = k === "notices" ? un : k === "students" ? Object.keys(T.unread || {}).reduce((a, id) => a + unreadOf(id), 0) : 0;
      return `<button data-t="tab" data-v="${k}" class="${T.tab === k ? "on" : ""}">${ic(i)}${l}${n ? `<span class="dotb">${n}</span>` : ""}</button>`; }).join("")}</div>`;
  const d = new Date(Date.now() + 330 * 60000);
  const held = (me.attendance || []).filter(a => a[1] && a[1].slice(0, 7) === curMonth() && HELD[markOf(a[2], a[3])] && !notMine(a)).length;
  const todays = plans().filter(classToday);
  const head = `<header class="top"><button class="av" data-t="me" aria-label="My profile">${e(initials(me.teacher.name))}</button>
    <div class="who"><b>${e(me.teacher.name)}</b><small><span class="t21-k"${CFG.kind === "admin" ? "" : " hidden"}>Admin</span>${DOWS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0, 3)} · academy time</small></div>
    <a class="mq3-hbtn t21-wa" href="https://wa.me/${OFFICE_WA}" target="_blank" rel="noopener" aria-label="WhatsApp the office" title="WhatsApp the office">${ic("wa")}</a>
    ${perms().chat !== false && window.MQChat3 ? `<button class="mq3-hbtn" data-t="chats" aria-label="Chats"><svg class="mq3-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg><span data-mq3-badge${T.chatTotal ? "" : " hidden"}>${T.chatTotal || 0}</span></button>` : ""}
    <div class="clock"><b class="mono" id="clk">${e(formatTime(minTo(istNowMinutes())))}</b>IST</div></header>`;
  let body = "";
  if(T.tab === "today" || T.tab === "students"){
    const cov = ((T.subs && T.subs.cover) || []).filter(x => x.date.slice(0, 7) === curMonth() && x.date <= today()).length;
    body = `<div class="chips${cov ? " four" : ""}"><div><b>${plans().length}</b><small>Students</small></div><div><b>${todays.length + coversToday().length + battToday().filter(x => x.who !== "own-covered").length}</b><small>Today</small></div><div><b>${T.month === curMonth() ? held : "—"}</b><small>Held · ${MONTHS[d.getUTCMonth()].slice(0, 3)}</small></div>${cov ? `<div><b>${cov}</b><small>Covers</small></div>` : ""}</div>`;
    body += (me.notes || []).filter(n => n.kind === "leave" && n.leave && n.leave.status === "pending").map(n => `<div class="banner">🗓 Leave ${e(fmtRange(n.leave))} · waiting for the office</div>`).join("");
    if(T.tab === "today"){
      body += battNudgeHtml();
      const list = todays.slice().sort((a, b) => (toMin(planTime(a)) ?? 9999) - (toMin(planTime(b)) ?? 9999));
      const covs = coversToday().slice().sort((a, b) => (toMin(a.time) ?? 9999) - (toMin(b.time) ?? 9999));
      body += `<h2 class="h">Today's classes <small>${list.length}</small></h2>` + (list.length ? list.map(p => rowHtml(p, true)).join("") : '<div class="empty">No classes today.</div>');
      const offToday = plans().filter(p => planDays(p).indexOf(dowOf(today())) >= 0 && (!p.startDate || p.startDate <= today()) && noClass(p, today()) === "paused");
      if(offToday.length) body += `<div class="pzline">${offToday.map(p => `<button data-t="plan" data-id="${e(p.planId)}">${e(p.student.split(" ")[0])}</button>`).join("")}<span>paused today — no class</span></div>`;
      body += battTodayHtml();
      if(covs.length) body += `<h2 class="h">Cover classes today <small>${covs.length}</small></h2>` + covs.map(coverRow).join("");
      body += coverListHtml();
    } else {
      body += `<h2 class="h">My students <small>${plans().length}</small></h2>` + (plans().length ? plans().map(p => rowHtml(p, false)).join("") : '<div class="empty">No students yet. The office assigns your students.</div>');
      body += myBatchesHtml();
      const past = me.past || [];                                          /* v19: every month, not only this one */
      const pastMarks = id => { const c = { held: 0, A: 0, L: 0, last: "" }; (me.attendance || []).forEach(a => { if(a[0] !== id || notMine(a)) return; const k = markOf(a[2], a[3]);
        if(HELD[k]){ c.held++; if(a[1] > c.last) c.last = a[1]; } else if(k === "A") c.A++; else if(k === "L") c.L++; }); return c; };
      if(past.length) body += `<h2 class="h">${T.month === curMonth() ? "Earlier this month" : "Earlier in " + MONTHS[+T.month.slice(5, 7) - 1]} <small>${past.length}</small></h2>` + past.map(x => { const c = pastMarks(x.planId);
        return `<div class="row past"><span class="av sm">${e(initials(x.student))}</span>
        <span class="mid"><b>${e(x.student)}</b><small>${e(x.course || "")} · ${x.why === "moved" ? "moved to another teacher" + (x.since ? " from " + e(fmtD(x.since)) : "") : "class ended" + (x.since ? " · last class " + e(fmtD(x.since)) : "")}</small>
          <small class="pm">${c.held} held${c.A ? " · " + c.A + " absent" : ""}${c.L ? " · " + c.L + " leave" : ""}${c.last ? " · last with you " + e(fmtD(c.last)) : ""}</small></span>
        <span class="end"><b class="mono">${c.held}</b><span class="tag">WITH YOU</span></span></div>`; }).join("");
    }
  } else if(T.tab === "notices") body = noticesHtml();
  else if(T.tab === "tools") body = toolsHtml();
  else body = timeHtml();
  app().innerHTML = head + `<main class="pop${T.tabDir ? (T.tabDir > 0 ? " tsw-r" : " tsw-l") : ""}">${body}</main>` + (T.profile ? profileSheet() : "") + (T.leave ? leaveSheet() : "");
  T.tabDir = 0;
}
function rowHtml(p, withState){
  const st = liveState(p), t = planTime(p), cv = withState ? coveredOn(p.planId, today()) : null;
  const tag = !withState ? "" : cv ? `<span class="tag cov">${kindTag(cv)} · ${e(cv.sub.split(" ")[0])}${cv.blockOwn !== false ? " · JOIN CLOSED" : ""}</span>` : st === "live" ? '<span class="tag live">LIVE</span>' : st === "soon" ? '<span class="tag soon">SOON</span>' : st === "done" ? '<span class="tag">DONE</span>' : "";
  return `<button class="row" data-t="plan" data-id="${e(p.planId)}"><span class="av sm">${e(initials(p.student))}</span>
    <span class="mid"><b>${e(p.student)}${!withState && isNewToMe(p) ? ' <span class="tag new">NEW</span>' : ""}</b><small>${e(p.course || "")} · ${e(planDays(p).join(" "))}${!withState && planTimeLabel(p) ? " · " + e(planTimeLabel(p)) : ""}</small>${(() => { const n = withState ? null : planNote(p); return n ? `<span class="pn ${n.k}">${e(n.text)}</span>` : ""; })()}${!withState && p.startsOn ? `<span class="pn start">Starts ${e(fmtD(p.startsOn))} — your student from that day</span>` : ""}${!withState && p.leavingOn ? `<span class="pn move">Moving to another teacher on ${e(fmtD(p.leavingOn))}</span>` : ""}</span>
    ${unreadOf(p.planId) ? `<span class="ub" title="New messages">${unreadOf(p.planId)}</span>` : ""}
    ${withState ? `<span class="end"><b class="mono">${t ? e(formatTime(t)) : "—"}</b>${tag}</span>` : ""}</button>`;
}
(function(){ if(document.getElementById("t25css")) return; const st = document.createElement("style"); st.id = "t25css";
  st.textContent = ".compose.nt-top{position:static;margin:0}.thread.nt-new{padding-bottom:24px}.thread.nt-new .msg:first-child{box-shadow:0 0 0 1px rgba(228,201,135,.35)}";
  document.head.appendChild(st); })();
(function(){ if(document.getElementById("t20css")) return; const st = document.createElement("style"); st.id = "t20css";
  st.textContent = ".tag.new{margin:0 0 0 6px;vertical-align:2px;color:#1a1206;background:linear-gradient(135deg,#e4c987,#c9a961);border-color:transparent}" +
    ".row .mid .pn.start{color:#7dd3fc;background:rgba(125,211,252,.08);border:1px solid rgba(125,211,252,.35)}.row .mid .pn.move{color:#f6cf9a;background:rgba(246,207,154,.08);border:1px solid rgba(246,207,154,.35)}";
  document.head.appendChild(st); })();
/* v21: the header's WhatsApp-the-office button, and the Admin mark */
(function(){ if(document.getElementById("t21css")) return; const st = document.createElement("style"); st.id = "t21css";
  st.textContent = ".top .t21-wa{color:#25d366;text-decoration:none;display:inline-grid;place-items:center}.top .t21-wa .ic{width:21px;height:21px}" +
    ".top .t21-wa:active{transform:scale(.94)}.top .t21-wa{padding:0;width:40px;flex:none}.who .t21-k{margin-right:6px;padding:1px 7px;border-radius:999px;font-size:10px;font-weight:700;letter-spacing:.06em;" +
    "text-transform:uppercase;vertical-align:1px;color:#9adcfb;background:rgba(125,211,252,.12);border:1px solid rgba(125,211,252,.35)}";
  document.head.appendChild(st); })();
function profileSheet(){
  const me = T.me;
  return `<div class="scrim" data-t="profclose"></div><div class="sheet"><div class="in"><div class="grab"></div>
    <h3>${e(me.teacher.name)}</h3><p class="dim" style="margin:-6px 0 14px">${e(me.teacher.id)} · ${plans().length} students${myBatches().length ? " · " + myBatches().length + " batch" + (myBatches().length > 1 ? "es" : "") : ""}</p>
    <a class="btn gh block" href="https://wa.me/${OFFICE_WA}" target="_blank" rel="noopener">${ic("wa")} Contact office</a>
    <button class="btn gh block" style="margin-top:8px" data-t="signout">Sign out of this phone</button>
    <p class="note">Fees, salary and students' phone numbers are not shown here. To change your details, contact the office.</p></div></div>`;
}

/* ---------------- v5: cover classes ---------------- */
/* v24: a cover can be an exam or a class test held for another teacher */
function kindOf(x){ return x && (x.kind === "exam" || x.kind === "test") ? x.kind : "cover"; }
function kindW(x){ const k = kindOf(x); return k === "exam" ? "Exam" : k === "test" ? "Class test" : "Cover class"; }
function kindTag(x){ const k = kindOf(x); return k === "exam" ? "EXAM" : k === "test" ? "TEST" : "COVER"; }
function exArranged(x){ const me = T.me && T.me.teacher ? T.me.teacher.id : ""; return kindOf(x) !== "cover" && !!(x.marked && (x.marked.mark === "E" || x.marked.mark === "X") && (!x.marked.takenBy || x.marked.takenBy === me)); }
function coverState(x){
  const s = toMin(x.time); if(s === null || x.date !== today()) return "";
  const n = istNowMinutes(), en = s + (+x.duration || 50);
  return n >= s && n < en ? "live" : n < s && s - n <= 60 ? "soon" : n >= en ? "done" : "";
}
function coverRow(x){
  const st = coverState(x);
  const tag = coverDone(x) ? '<span class="tag ok">✓ DONE</span>' : st === "live" ? '<span class="tag live">LIVE</span>' : st === "soon" ? '<span class="tag soon">SOON</span>' : st === "done" ? '<span class="tag soon">TICK DONE</span>' : '<span class="tag cov">COVER</span>';
  return `<button class="row cover" data-t="cover" data-id="${e(x.id)}"><span class="av sm cov">${e(initials(x.student))}</span>
    <span class="mid"><b>${e(x.student)}</b><small>${kindOf(x) !== "cover" ? `<span class="tag cov">${kindTag(x)}</span> ` : ""}${e(x.course || "")} · for ${e(x.teacher)}</small></span>
    <span class="end"><b class="mono">${x.time ? e(formatTime(x.time)) : "—"}</b>${tag}</span></button>`;
}
function coverMark(x){
  if(kindOf(x) !== "cover" && exArranged(x)) return x.marked.heldAt ? '<span class="tag ok">Held</span>' : `<span class="tag cov">${kindTag(x)}</span>`;
  if(x.marked && x.marked.status === "Substitute") return '<span class="tag ok">Marked</span>';
  if(x.marked && x.marked.status) return `<span class="tag">${e(x.marked.status)}</span>`;
  return x.date < today() ? '<span class="tag soon">Not marked</span>' : "";
}
function coverListHtml(){
  if(!T.subs || T.subs.off) return "";
  const mine = T.subs.cover || [], by = T.subs.covered || [];
  const coming = mine.filter(x => x.date > today()).sort((a, b) => a.date < b.date ? -1 : 1);
  const past = mine.filter(x => x.date < today()).sort((a, b) => a.date < b.date ? 1 : -1);
  const others = by.filter(x => x.date >= today()).sort((a, b) => a.date < b.date ? -1 : 1);
  const bcom = battCovers().filter(x => x.day > today());
  if(!coming.length && !past.length && !others.length && !bcom.length) return "";
  const line = (x, who) => `<div class="cvl"><span class="d">${e(fmtD(x.date))}</span><span class="mid">${e(x.time ? formatTime(x.time) : "")} · ${e(x.student)} · ${e(x.course || "")}<small>${who}</small></span>${coverMark(x)}</div>`;
  return `<h2 class="h">Covers</h2><div class="panel cvp">
    ${coming.length || bcom.length ? `<span class="k">Coming — you cover</span>${coming.map(x => line(x, "for " + e(x.teacher))).join("")}${bcom.map(x => `<button class="cvl" data-t="batch" data-id="${e(x.batchId)}" data-d="${e(x.day)}"><span class="d">${e(fmtD(x.day))}</span><span class="mid">${e(x.time ? formatTime(x.time) : "")} · ${e(x.batchId)} · ${e(x.name || "")}<small>batch · for ${e(x.teacherName || "")}</small></span><span class="tag cov">BATCH</span></button>`).join("")}` : ""}
    ${others.length ? `<span class="k">Your classes covered by others</span>${others.map(x => line(x, "covered by " + e(x.sub))).join("")}` : ""}
    ${past.length ? `<span class="k">Covered by you · last 45 days</span>${past.map(x => line(x, "for " + e(x.teacher))).join("")}` : ""}
  </div>`;
}
/* v16: a cover class is the student's page, kept small — Class · Material · Chat, on the cover day */
function coverOf(id){ return ((T.subs && T.subs.cover) || []).find(c => String(c.id) === String(id)); }
function coverDone(x){ const me = T.me && T.me.teacher ? T.me.teacher.id : "";
  if(kindOf(x) !== "cover") return !!(exArranged(x) && x.marked.heldAt && (!x.marked.heldBy || x.marked.heldBy === me));        /* v24 */
  return !!(x && x.marked && x.marked.status === "Substitute" && (!x.marked.takenBy || x.marked.takenBy === me)); }
function yesterday(){ const d = new Date(today() + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); }
async function openCover(id){
  const x = coverOf(id); if(!x) return;
  T.cover = x.id; T.ctab = "class"; renderCover();
  if(x.date === today() && !T.coverJoin[x.id]){
    const out = await teacherSubJoin(T.session, x.id);
    T.coverJoin[x.id] = out && out.result === "success" ? { link: out.link || "", sm: out.studyMaterial || "", hifz: out.hifzLink || "", chat: !!out.chat } : { error: (out && out.error) || "offline" };
    if(window.MQChat3 && T.coverJoin[x.id].chat){ try{ await MQChat3.refresh(); }catch(e){} }
    if(T.cover === x.id) renderCover();
  }
}
function coverChatOk(x){ return !!(x && x.date === today() && window.MQChat3 && perms().chat !== false && MQChat3.has("class", x.planId)); }
function coverClassTab(x, j){
  const isToday = x.date === today(), st = coverState(x), done = coverDone(x);
  const join = !isToday ? `<button class="btn gh" disabled>Join opens on ${e(fmtD(x.date))}</button>`
    : !j ? '<button class="btn gh" disabled>Loading link…</button>'
    : j.link ? `<a class="btn pri" href="${e(j.link)}" target="_blank" rel="noopener">${ic("video")} Join</a>`
    : `<button class="btn gh" disabled>${e(j.error === "not_today" ? "Join works on the class day" : j.error === "paused" ? "This class is paused today" : j.error ? "Could not load the link" : "No link today — ask the office")}</button>`;
  const canTick = x.date === today() || x.date === yesterday();
  const ex = kindOf(x) !== "cover", exw = kindW(x);
  const other = x.marked && x.marked.status && !done && !(ex && exArranged(x));
  const doneBox = done
    ? `<div class="panel cvd ok"><span class="cvd-i">✓</span><span class="mid"><b>${ex ? e(exw) + " done" : "Class done"}</b><small>${ex ? "The attendance keeps " + (kindOf(x) === "exam" ? "Exam" : "Test") + " — held by you." : "Marked Sub in the attendance — taken by you."}</small></span>${x.date === today() ? '<button class="btn gh sm" data-t="covundo">Undo</button>' : ""}</div>`
    : other ? `<div class="panel cvd"><span class="mid"><b>The office marked it: ${e(x.marked.status)}</b><small>Nothing more to do here.</small></span></div>`
    : canTick ? `<button class="btn pri block cvd-b" data-t="covdone"${T.cbusy ? " disabled" : ""}>${T.cbusy ? "Saving…" : "✓ " + (ex ? e(exw) + " done" : "Class done")}</button><p class="note" style="margin-top:6px">${ex ? "Tap after you hold it — the attendance keeps " + (kindOf(x) === "exam" ? "Exa" : "Test") + ", held by you." : "Tap after you take the class — the attendance gets Sub, taken by you."}</p>`
    : x.date > today() ? `<p class="note">On ${e(fmtD(x.date))}, after ${ex ? "the " + e(exw.toLowerCase()) : "the class"}, tick <b>✓ ${ex ? e(exw) + " done" : "Class done"}</b> here.</p>` : "";
  return `<div class="panel"><span class="k">${isToday ? "Today" : e(fmtD(x.date))}</span>
      <div class="big">${x.time ? e(formatTime(x.time)) : "Time not set"}</div>
      <div class="dim" style="font-size:13px">${ex ? `<span class="tag cov">${kindTag(x)}</span> ` : ""}${e(x.duration || 50)} min · for ${e(x.teacher)}${st === "live" ? ' <span class="tag live">LIVE</span>' : st === "soon" ? ' <span class="tag soon">SOON</span>' : ""}</div>
      <div class="two">${join}</div></div>
    ${x.note ? `<div class="panel"><span class="k">Note from the office</span><div style="font-size:14px;line-height:1.55">${e(x.note).replace(/\n/g, "<br>")}</div></div>` : ""}
    ${doneBox}
    <p class="note">${ex ? "The office asked you to hold this " + e(exw.toLowerCase()) + " — only what you need for it, on its day." : "A cover class shows only what you need for this one class, on its day."}</p>`;
}
function coverMaterialTab(x, j){
  if(x.date !== today()) return `<div class="empty">The study material opens on ${e(fmtD(x.date))}.</div>`;
  if(!j) return '<div class="empty">Loading…</div>';
  if(j.error) return '<div class="empty">Could not load the material — try again.</div>';
  const list = j.sm && typeof smParse === "function" ? smParse(j.sm) : [];
  const books = list.map(m => { const c = SM_CATALOG[m.course]; if(!c) return ""; const nums = m.lessons.length ? m.lessons : [];
    return `<a class="book" href="${e(c.path)}${nums.length ? "#lesson" + nums[0] : ""}" data-inview="1" data-title="${e(c.title)}" data-sub="${e(x.student)}"><span class="bk">${e(c.title.charAt(0))}</span>
      <span class="mid"><b>${e(c.title)}</b><small>${nums.length ? "Lesson" + (nums.length > 1 ? "s " : " ") + nums.join(", ") : "Whole book"}</small></span>›</a>`; }).join("");
  const hz = hifzCard({ student: x.student, sheet: { hifzLink: j.hifz } }, "Today's lesson and revision");
  return books || hz ? `${hz}<span class="k" style="display:block;margin:${hz ? 14 : 6}px 2px 8px">Study material</span>${books}` : '<div class="empty">No study material on this class sheet.</div>';
}
function renderCover(){
  let box = document.getElementById("cs");
  const x = coverOf(T.cover);
  if(!x){ if(box) box.remove(); T.cover = null; return; }
  if(!box){ box = document.createElement("div"); box.id = "cs"; box.className = "ss"; document.body.appendChild(box); }
  const j = T.coverJoin[x.id];
  const tabs = [["class", "Class"]];
  if(x.date === today()) tabs.push(["material", "Material"]);
  if(coverChatOk(x)) tabs.push(["chat", "Chat"]);
  if(!tabs.some(t => t[0] === T.ctab)) T.ctab = "class";
  if(T.cchat){ try{ T.cchat.destroy(); }catch(e){} T.cchat = null; }
  const body = T.ctab === "material" ? coverMaterialTab(x, j) : T.ctab === "chat" ? '<div id="coverChat"></div>' : coverClassTab(x, j);
  box.innerHTML = `<div class="ss-in"><div class="ss-top"><button class="bk" data-t="coverclose" aria-label="Back">${ic("back")}</button>
      <span class="av sm cov">${e(initials(x.student))}</span><span class="mid"><b>${e(x.student)}</b><small>${e(kindW(x))} · ${e(x.course || "")} · for ${e(String(x.teacher || "").split(" ")[0])}</small></span>
      ${coverDone(x) ? '<span class="tag ok">✓ DONE</span>' : `<span class="tag cov">${kindTag(x)}</span>`}</div>
    ${tabs.length > 1 ? `<div class="stabs">${tabs.map(([k, l]) => `<button data-t="ctab" data-v="${k}" class="${T.ctab === k ? "on" : ""}">${l}</button>`).join("")}</div>` : ""}
    <div class="sbody${T.ctab === "chat" ? " chat" : ""}">${body}</div></div>`;
  if(T.ctab === "chat"){ const el = document.getElementById("coverChat"); if(el && window.MQChat3) T.cchat = MQChat3.mount(el, { kind: "class", ref: x.planId }); }
}
async function coverTick(undo){
  const x = coverOf(T.cover); if(!x || T.cbusy) return;
  T.cbusy = true; renderCover();
  let out = null; try{ out = await mqTeacherRpc("tsubdone", { p_session: T.session || "", p_id: Number(x.id) || 0, p_undo: !!undo }); }catch(err){ out = null; }
  T.cbusy = false;
  if(out && out.result === "success"){
    if(kindOf(x) !== "cover") x.marked = Object.assign({}, x.marked || {}, undo ? { heldAt: "", heldBy: "" } : ((out.sub && out.sub.marked) || { heldAt: "now", heldBy: T.me.teacher.id }));
    else x.marked = undo ? null : ((out.sub && out.sub.marked) || { status: "Substitute", takenBy: T.me.teacher.id });
    toast(undo ? "Taken back" : kindOf(x) !== "cover" ? kindW(x) + " done — thank you" : "Class done — marked Sub, thank you");
  } else {
    const er = out && out.error;
    toast(er === "already_marked" ? "The office has already marked this class" + (out.status ? " (" + out.status + ")" : "") : er === "not_yet" ? "This works on the class day"
      : er === "too_late" ? "Too late to change here — tell the office" : er === "signed_out" ? "Signed out — open your teacher link again" : "Could not save — try again");
  }
  renderCover(); if(T.tab === "today" && !T.cover) keepScroll(renderMain);
}

/* =================================================================
   v11: BATCH CLASSES — the teacher's own batches and the batches they cover.
   Server clsdemo_batt_t. Its own records, never mixed with the individual attendance.
   ================================================================= */
function battRpc(p){ return mqTeacherRpc("batt_t", { p_session: T.session, p: p }); }
async function loadBatt(){
  const out = await battRpc({ action: "list" });
  if(out && out.result === "success"){
    const before = JSON.stringify(T.batt);
    T.batt = { batches: out.batches || [], covers: out.covers || [], today: out.today || today() };
    if(JSON.stringify(T.batt) !== before && T.me && !T.leave && !T.profile && (T.tab === "today" || T.tab === "students")) keepScroll(renderMain);
  } else if(out && out.error === "signed_out"){ /* load() handles it */ }
  else T.batt = T.batt || { batches: [], covers: [], off: true };
}
function myBatches(){ return (T.batt && !T.batt.off && T.batt.batches) || []; }
function battCovers(){ return (T.batt && !T.batt.off && T.batt.covers) || []; }
function bDays(x){ return Array.isArray(x && x.days) ? x.days.map(dayName).filter(Boolean) : String((x && x.days) || "").split(/[\s,·]+/).map(dayName).filter(Boolean); }
function battMarked(x){ return (+x.present || 0) + (+x.absent || 0) > 0; }
function battNoClass(x){ return x.status === "absent" || x.status === "off"; }
/* today's batch classes: own batches with a class today + the batches this teacher covers today */
function battToday(){
  const td = today(), out = [];
  myBatches().forEach(b => { if(b.today) out.push(Object.assign({}, b.today, { own: true, tb: b.tb, students: b.students })); });
  battCovers().forEach(c => { if(c.day === td) out.push(Object.assign({}, c, { own: false })); });
  return out.sort((a, b) => (toMin(a.time) ?? 9999) - (toMin(b.time) ?? 9999));
}
function battLive(x){
  const s = toMin(x.time); if(s === null) return "";
  const n = istNowMinutes(), en = s + (+x.minutes || 60);
  return n >= s && n < en ? "live" : n < s && s - n <= 60 ? "soon" : n >= en ? "done" : "";
}
function battTag(x){
  if(x.who === "own-covered") return `<span class="tag cov">COVER · ${e(((x.plannedSub && x.plannedSub.name) || "").split(" ")[0])}</span>`;
  if(battNoClass(x)) return '<span class="tag">NO CLASS</span>';
  if(battMarked(x)) return `<span class="tag ok">${+x.present || 0}/${+x.total || 0} PRESENT</span>`;
  const st = x.day === today() ? battLive(x) : "done";
  return st === "live" ? '<span class="tag live">LIVE</span>' : st === "soon" ? '<span class="tag soon">SOON</span>' : st === "done" ? '<span class="tag soon">MARK</span>' : "";
}
function battRow(x){
  const cov = !x.own;
  return `<button class="row bat${cov ? " cover" : ""}" data-t="batch" data-id="${e(x.batchId)}" data-d="${e(x.day)}">
    <span class="av sm ${cov ? "cov" : "bat"}">${ic("users")}</span>
    <span class="mid"><b>${e(x.batchId)}</b><small>${e(x.name || "")}${cov ? " · for " + e(x.teacherName || "") : " · " + e(+x.total || +x.students || 0) + " students"}</small></span>
    <span class="end"><b class="mono">${x.time ? e(formatTime(x.time)) : "—"}</b>${battTag(x)}</span></button>`;
}
/* yesterday's class not marked yet: own (not covered) or covered by this teacher */
function battNudgeHtml(){
  const yd = addDaysISO(today(), -1), list = [];
  myBatches().forEach(b => { const y = b.yesterday; if(y && y.who === "own" && !battMarked(y) && !battNoClass(y)) list.push(y); });
  battCovers().forEach(c => { if(c.day === yd && !battMarked(c) && !battNoClass(c)) list.push(c); });
  return list.map(y => `<button class="banner bnudge" data-t="batch" data-id="${e(y.batchId)}" data-d="${e(y.day)}">🗓 Yesterday's ${e(y.batchId)} class — students not marked · <b>Mark now</b></button>`).join("");
}
function battTodayHtml(){
  const list = battToday();
  return list.length ? `<h2 class="h">Batch classes today <small>${list.length}</small></h2>` + list.map(battRow).join("") : "";
}
function myBatchesHtml(){
  const bs = myBatches(); if(!bs.length) return "";
  return `<h2 class="h">My batches <small>${bs.length}</small></h2>` + bs.map(b => `<button class="row bat" data-t="batch" data-id="${e(b.batchId)}">
    <span class="av sm bat">${ic("users")}</span>
    <span class="mid"><b>${e(b.batchId)}</b><small>${e(b.name || "")} · ${e(bDays(b).join(" "))}${b.time ? " · " + e(formatTime(b.time)) : ""}</small></span>
    <span class="end"><b class="mono">${e(b.students || 0)}</b><span class="tag">STUDENTS</span></span></button>`).join("");
}
/* the days the teacher can open: today and yesterday, when there is a class */
function bvDays(id){
  const td = today(), yd = addDaysISO(td, -1), b = myBatches().find(x => x.batchId === id), out = [];
  [[td, "Today"], [yd, "Yesterday"]].forEach(([d, l]) => {
    const has = (b && ((b.today && b.today.day === d) || (b.yesterday && b.yesterday.day === d))) || battCovers().some(c => c.batchId === id && c.day === d);
    if(has) out.push([d, l]);
  });
  return out;
}
function nextBatchDay(b){ const ds = bDays(b); for(let i = 1; i <= 7; i++){ const d = addDaysISO(today(), i); if(ds.indexOf(dowOf(d)) >= 0) return d; } return ""; }
async function openBatch(id, ds){
  const days = bvDays(id), d = ds || (days[0] && days[0][0]) || "";
  T.bv = { id: id, date: d || today(), cls: !!d, day: null, marks: {}, confirm: false, saving: false, err: "", inv: false, cal: null, calM: today().slice(0, 7) };
  renderBatchView();
  if(myBatches().some(x => x.batchId === id)) loadBcal();
  await loadBv();
}
async function loadBv(){
  const v = T.bv; if(!v) return;
  v.day = null; v.err = ""; v.confirm = false; renderBatchView();
  const out = await battRpc({ action: "get", batchId: v.id, date: v.date });
  if(T.bv !== v) return;
  if(out && out.result === "success"){ v.day = out.day; v.marks = {}; (out.day.roster || []).forEach(s => { if(s.m) v.marks[s.id] = s.m; }); }
  else v.err = out && out.error === "no_access" ? "This class is not yours that day." : out && out.error === "offline" ? "Could not connect. Check the internet." : (out && out.error) || "Could not load";
  renderBatchView();
}
function bvDirty(v){ return !!(v && v.day && (v.day.roster || []).some(s => (v.marks[s.id] || "") !== (s.m || ""))); }
/* today's class: marking opens half an hour before it starts, so it is not marked by mistake before the class */
function bvEarly(v){ if(!v || !v.day || !v.cls || v.date !== today()) return 0; const s = toMin(v.day.time); return s !== null && istNowMinutes() < s - 30 ? s - 30 : 0; }
function bvCan(v){ return !!(v && v.day && v.cls && v.day.canMark && !bvEarly(v)); }
function bvStatus(v){
  const x = v.day, me = T.me && T.me.teacher && T.me.teacher.id;
  if(!x) return "";
  if(!v.cls){ const nb = nextBatchDay(myBatches().find(b => b.batchId === v.id)); return "No class today or yesterday." + (nb ? " Next class: " + fmtD(nb) + "." : ""); }
  if(x.who === "own-covered") return (x.plannedSub && x.plannedSub.name ? x.plannedSub.name : "Another teacher") + " covers this class — they mark the students.";
  if(x.status === "absent") return "The office marked: teacher absent — no class.";
  if(x.status === "off") return "The office marked: no class this day.";
  if(x.status === "held") return "Class held" + (x.takenBy && x.takenBy !== me ? " · by " + (x.takenByName || x.takenBy) : "") + ".";
  if(x.status === "sub") return x.takenBy === me ? "You took this class as the substitute." : "Substitute · " + (x.takenByName || "") + ".";
  if(v.date > today()) return "You can mark the students on the class day.";
  if(x.canMark && bvEarly(v)) return "Marking opens at " + formatTime(minTo(bvEarly(v))) + ", half an hour before the class.";
  return x.canMark ? "Mark the students after the class. Saving tells the office the class was held." : "Only today's and yesterday's classes can be marked.";
}
function renderBatchView(){
  let box = document.getElementById("bs");
  const v = T.bv;
  if(!v){ if(box) sheetOut(box); return; }
  const b = myBatches().find(x => x.batchId === v.id), c = battCovers().find(x => x.batchId === v.id && x.day === v.date) || battCovers().find(x => x.batchId === v.id);
  const info = Object.assign({}, c || {}, b || {}, v.day || {}), isCov = !b, days = bvDays(v.id), x = v.day;
  if(!box){ box = document.createElement("div"); box.id = "bs"; box.className = "ss"; document.body.appendChild(box); }
  const isToday = v.date === today(), can = bvCan(v), ro = (x && x.roster) || [], on = ro.filter(s => !s.paused);
  const np = on.filter(s => v.marks[s.id] === "P").length, na = on.filter(s => v.marks[s.id] === "A").length, left = on.length - np - na;
  const st = isToday && x ? battLive(x) : "";
  let act = "";
  if(!isCov && b) act = bOwnActs(b, v, x);
  else if(isCov) act = c && c.meet && (isToday || v.date === addDaysISO(today(), -1)) ? `<a class="btn pri" href="${e(c.meet)}" target="_blank" rel="noopener">${ic("video")} Join</a>`
    : `<button class="btn gh" disabled>${c && c.day > today() ? "Join opens on " + e(fmtD(c.day)) : "No link — ask the office"}</button>`;
  const head = `<div class="ss-top"><button class="bk" data-t="bclose" aria-label="Back">${ic("back")}</button>
      <span class="av sm ${isCov ? "cov" : "bat"}">${ic("users")}</span><span class="mid"><b>${e(v.id)}</b><small>${e(info.name || "")}${isCov ? " · cover for " + e(info.teacherName || "") : bDays(info).length ? " · " + e(bDays(info).join(" ")) : ""}${info.time ? " · " + e(formatTime(info.time)) : ""}</small></span></div>`;
  let body = days.length > 1 ? `<div class="bdsw" role="tablist">${days.map(([d, l]) => `<button role="tab" data-t="bday" data-v="${e(d)}" class="${v.date === d ? "on" : ""}" aria-selected="${v.date === d}">${l}<small>${e(fmtD(d))}</small></button>`).join("")}</div>` : "";
  if(v.err) body += `<div class="empty">${e(v.err)}</div>`;
  else if(!x) body += '<div class="bload"><div class="spin"></div></div>';
  else {
    body += `<div class="panel"><span class="k">${v.cls ? e([isToday ? "Today" : v.date === addDaysISO(today(), -1) ? "Yesterday" : "", fmtD(v.date)].filter(Boolean).join(" · ")) : "Batch"}</span>
        <div class="big">${info.time ? e(formatTime(info.time)) : "Time not set"}</div>
        <div class="dim" style="font-size:13px">${e(+info.minutes || 60)} min · ${on.length} student${on.length === 1 ? "" : "s"}${st === "live" ? ' <span class="tag live">LIVE</span>' : st === "soon" ? ' <span class="tag soon">SOON</span>' : ""}</div>
        <div class="bsx">${e(bvStatus(v))}</div>
        ${act ? `<div class="two">${act}</div>` : ""}${!isCov && b && v.inv ? bInviteMenu(b, v) : ""}</div>`;
    const pn = x.who === "sub" && x.plannedSub && x.plannedSub.note && x.plannedSub.note !== "From attendance" ? x.plannedSub.note : "", nt = [x.note, pn].filter(Boolean).join("\n");
    if(nt) body += `<div class="panel"><span class="k">Note from the office</span><div style="font-size:14px;line-height:1.55">${e(nt).replace(/\n/g, "<br>")}</div></div>`;
    if(!battNoClass(x) && x.who !== "own-covered"){
      body += `<div class="panel bstu"><div class="bsh"><span class="k">Students</span><span class="bcnt">${np} P · ${na} A${left ? " · " + left + " left" : ""}</span>${can && on.length ? '<button class="btn sm gh" data-t="ball">All present</button>' : ""}</div>
        ${ro.length ? ro.map(s => `<div class="bst${s.paused ? " off" : ""}"><span class="av sm">${e(initials(s.name))}</span><span class="mid"><b>${e(s.name)}</b><small>${e(s.id)}${s.paused ? " · paused" : ""}</small></span>
          ${s.paused ? '<span class="tag">PAUSED</span>' : `<span class="bpa"><button data-t="bm" data-v="P" data-s="${e(s.id)}" class="p${v.marks[s.id] === "P" ? " on" : ""}" aria-pressed="${v.marks[s.id] === "P"}" aria-label="Present"${can ? "" : " disabled"}>P</button><button data-t="bm" data-v="A" data-s="${e(s.id)}" class="a${v.marks[s.id] === "A" ? " on" : ""}" aria-pressed="${v.marks[s.id] === "A"}" aria-label="Absent"${can ? "" : " disabled"}>A</button></span>`}</div>`).join("")
          : '<div class="empty">No students on the batch this day.</div>'}
        ${x.markedBy && !bvDirty(v) ? `<p class="note">Saved${x.markedAt ? " · " + e(x.markedAt) : ""}</p>` : ""}</div>`;
    }
    if(!isCov && b) body += bCalHtml(b, v) + bAnaHtml(v);
    body += '<p class="note">Batch attendance is separate from your students\' class attendance. The office can still change it.</p>';
  }
  const dirty = bvDirty(v);
  const foot = x && can && on.length ? `<div class="bfoot"><button class="btn ${v.confirm ? "gold" : "pri"} block" data-t="bsave"${(dirty || v.confirm) && !v.saving ? "" : " disabled"}>${v.saving ? "Saving…" : v.confirm ? `Tap again to save · ${np} P · ${na} A${left ? " · " + left + " not marked" : ""}` : dirty ? "Save attendance" : x.markedBy ? "Saved ✓" : "Mark the students"}</button></div>` : "";
  const sb = box.querySelector(".sbody"), y = sb && box.dataset.k === v.id + v.date ? sb.scrollTop : 0;
  box.dataset.k = v.id + v.date;
  box.innerHTML = `<div class="ss-in">${head}<div class="sbody${foot ? " hasf" : ""}">${body}</div>${foot}</div>`;
  if(y){ const nb = box.querySelector(".sbody"); if(nb) nb.scrollTop = y; }
}

/* ---- v12: the own batch's Join, Invite, chat, calendar and analysis ---- */
function bWays(b){
  const on = !!b.chatOn && !!(window.MQChat3 && MQChat3.has("batch", b.batchId)), via = b.inviteVia || "auto";
  if(!CFG.waInvite) return on ? ["chat"] : [];       /* v17: no WhatsApp unless the office switched it on */
  if(via === "chat") return on ? ["chat"] : [];
  if(via === "whatsapp") return ["wa"];
  if(via === "both") return on ? ["chat", "wa"] : ["wa"];
  return on ? ["chat"] : ["wa"];
}
function bNextDays(b, n){
  const ds = bDays(b), out = [];
  for(let i = 0; i < 21 && out.length < n; i++){ const d = addDaysISO(today(), i); if(ds.indexOf(dowOf(d)) >= 0) out.push(d); }
  return out;
}
function bOwnActs(b, v, x){
  const pr = perms(), isToday = v.date === today();
  const joinOk = b.meet && isToday && v.cls && !(x && battNoClass(x));
  let h = "";
  if(pr.join !== false) h += joinOk ? `<a class="btn pri" href="${e(b.meet)}" target="_blank" rel="noopener">${ic("video")} Join</a>`
    : `<button class="btn gh" disabled>${!b.meet ? "No Meet link — ask the office" : x && battNoClass(x) ? "No class" : isToday && v.cls ? "Join" : "Join on the class day"}</button>`;
  if(pr.invite !== false && b.share && bWays(b).length) h += `<button class="btn gh" data-t="binv" aria-expanded="${!!v.inv}">${ic("invite")} Invite</button>`;
  if(window.MQChat3 && MQChat3.has("batch", b.batchId) && perms().chat !== false) h += `<button class="btn gh" data-t="bchat">${ic("chat")} Batch chat${MQChat3.unread("batch", b.batchId) ? ` <span class="ub">${MQChat3.unread("batch", b.batchId)}</span>` : ""}</button>`;
  return h;
}
function bInviteMenu(b, v){
  const days = bNextDays(b, 5), sel = v.invDate && days.indexOf(v.invDate) >= 0 ? v.invDate : days[0], ways = bWays(b);
  v.invDate = sel;
  return `<div class="menu binv"><div class="invfor"><span>Invite for</span><div class="invd">${days.map(ds => `<button data-t="binvd" data-v="${ds}" class="${ds === sel ? "on" : ""}">${e(ds === today() ? "Today" : fmtD(ds))}</button>`).join("")}</div></div>
    ${ways.indexOf("chat") >= 0 ? `<button data-t="binvgo" data-v="chat">${ic("chat")}<span>In the batch chat<small>Invite card with a Join for every student</small></span></button>` : ""}
    ${ways.indexOf("wa") >= 0 ? `<button data-t="binvgo" data-v="wa">${ic("wa")}<span>On WhatsApp<small>Opens WhatsApp with the students' link — choose the batch group</small></span></button>` : ""}
    ${ways.length > 1 ? `<button data-t="binvgo" data-v="both">${ic("invite")}<span>Both<small>Chat + WhatsApp together</small></span></button>` : ""}</div>`;
}
function bInviteText(b, ds){
  const url = location.origin + mqUrl("/class/") + "?b=" + encodeURIComponent(b.share) + "&d=" + encodeURIComponent(ds);
  const pretty = new Date(ds + "T00:00:00").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  return "Assalamu alaikum,\nBatch class " + b.batchId + " · " + (b.name || "") + "\n" + pretty + (b.time ? " · " + formatTime(b.time) + " (IST)" : "") + "\n\nJoin here:\n" + url + "\n\n— " + ((T.me && T.me.teacher && T.me.teacher.name) || "ManzilulQuran");
}
async function bSendInvite(how){
  const v = T.bv, b = v && myBatches().find(x => x.batchId === v.id); if(!b || !v.invDate) return;
  const ds = v.invDate;
  if((how === "wa" || how === "both") && CFG.waInvite) window.open("https://wa.me/?text=" + encodeURIComponent(bInviteText(b, ds)), "_blank", "noopener");
  let ok = null;
  if(how === "chat" || how === "both") ok = window.MQChat3 ? await MQChat3.sendInvite("batch", b.batchId, { date: ds, time: b.time || "", days: bDays(b) }) : false;
  v.inv = false; renderBatchView();
  toast(ok === false ? "Could not send in the chat" : ok ? "Invite sent in the batch chat" : "WhatsApp opened with the invite");
}
async function loadBcal(){
  const v = T.bv; if(!v) return;
  const m = v.calM, out = await battRpc({ action: "month", batchId: v.id, month: m });
  if(T.bv !== v || v.calM !== m) return;
  v.cal = out && out.result === "success" ? out : { err: (out && out.error) || "Could not load", days: [] };
  renderBatchView();
}
function bCalHtml(b, v){
  const c = v.cal, [y, mo] = v.calM.split("-").map(Number), first = new Date(y, mo - 1, 1), n = new Date(y, mo, 0).getDate();
  const label = first.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  let h = `<div class="panel bcal"><div class="bcalh"><button class="bk sm" data-t="bmon" data-v="-1" aria-label="Month before">‹</button><b>${e(label)}</b><button class="bk sm" data-t="bmon" data-v="1" aria-label="Next month">›</button></div>`;
  if(!c) return h + '<div class="bload"><div class="spin"></div></div></div>';
  const byDay = {}; (c.days || []).forEach(d => { byDay[d.day] = d; });
  h += '<div class="bcalg">' + ["Mo","Tu","We","Th","Fr","Sa","Su"].map(d => `<i>${d}</i>`).join("");
  for(let i = 0; i < (first.getDay() + 6) % 7; i++) h += "<span></span>";
  const td = today();
  for(let dd = 1; dd <= n; dd++){
    const ds = v.calM + "-" + String(dd).padStart(2, "0"), d = byDay[ds];
    const st = !d ? "" : d.status === "held" ? "held" : d.status === "sub" ? "sub" : d.status === "absent" ? "abs" : d.status === "off" ? "off" : ds > td ? "fut" : "none";
    h += d ? `<button data-t="bcal" data-v="${ds}" class="c-${st}${ds === td ? " now" : ""}${ds === v.date && v.cls ? " on" : ""}">${dd}</button>` : `<span class="${ds === td ? "now" : ""}">${dd}</span>`;
  }
  h += '</div><div class="bcall"><span class="c-held">Held</span><span class="c-sub">Substitute</span><span class="c-abs">Absent</span><span class="c-off">No class</span><span class="c-none">Not marked</span></div></div>';
  return h;
}
function bCalTap(ds){
  const v = T.bv; if(!v || !v.cal) return;
  const d = (v.cal.days || []).find(x => x.day === ds); if(!d) return;
  if(bvDays(v.id).some(x => x[0] === ds)){
    if(ds === v.date) return;
    if(bvDirty(v) && !window.confirm("Leave without saving the attendance?")) return;
    v.date = ds; v.cls = true; loadBv(); return;
  }
  const what = d.status === "held" ? "Held" + (d.takenByName ? " · " + d.takenByName : "") : d.status === "sub" ? "Substitute · " + (d.takenByName || "") :
    d.status === "absent" ? "Teacher absent" : d.status === "off" ? "No class" : ds > today() ? "Coming" + (d.plannedSub ? " · cover: " + d.plannedSub.name : "") : "Not marked";
  toast(fmtD(ds) + " · " + what + (d.present || d.absent ? " · " + d.present + " P, " + d.absent + " A" : ""));
}
function bAnaHtml(v){
  const c = v.cal; if(!c || !c.analysis || !Array.isArray(c.students)) return "";
  const rows = c.students.map(s => { const t = (+s.present || 0) + (+s.absent || 0); return Object.assign({ pct: t ? Math.round(s.present * 100 / t) : null }, s); })
    .sort((a, b) => (a.pct === null) - (b.pct === null) || (a.pct || 0) - (b.pct || 0));
  return `<div class="panel bana"><span class="k">Students' attendance · this month</span>${rows.length ? rows.map(s => `<div class="banr${s.pct !== null && s.pct < 75 ? " low" : ""}">
      <span class="mid"><b>${e(s.name)}</b><small>${+s.present || 0} P · ${+s.absent || 0} A${s.paused ? " · paused" : ""}</small></span><span class="banb"><i style="width:${s.pct || 0}%"></i></span><b class="banp">${s.pct === null ? "—" : s.pct + "%"}</b></div>`).join("")
    : '<div class="empty">No students yet.</div>'}</div>`;
}
let bvTimer = 0;
async function bvSave(){
  const v = T.bv; if(!v || !v.day || v.saving) return;
  if(!v.confirm){ v.confirm = true; renderBatchView(); clearTimeout(bvTimer); bvTimer = setTimeout(() => { if(T.bv === v && v.confirm && !v.saving){ v.confirm = false; renderBatchView(); } }, 4000); return; }
  clearTimeout(bvTimer);
  const marks = {}; (v.day.roster || []).forEach(s => { const m = v.marks[s.id] || ""; if(m !== (s.m || "")) marks[s.id] = m; });
  v.saving = true; v.confirm = false; renderBatchView();
  const out = await battRpc({ action: "mark", batchId: v.id, date: v.date, marks: marks });
  if(T.bv !== v) return;
  v.saving = false;
  if(out && out.result === "success"){
    v.day = out.day; v.marks = {}; (out.day.roster || []).forEach(s => { if(s.m) v.marks[s.id] = s.m; });
    toast("Attendance saved"); loadBatt();
  } else toast(out && out.error === "offline" ? "Could not save — check the internet" : (out && out.error) || "Could not save");
  renderBatchView();
}

/* ---------------- student (limited class sheet) ---------------- */
async function openPlan(id){
  T.plan = id; T.stab = "class"; T.menu = false; T.invDate = ""; T.sMonth = T.month;
  renderStudent();
  loadChatOn(false);
  const p = planOf(id); if(p){ await sheetData(p); if(T.plan === id) renderStudent(); }
}
function renderStudent(){
  let box = document.getElementById("ss");
  const p = planOf(T.plan);
  if(!p){ if(box) box.remove(); T.plan = null; return; }
  const pr = perms();
  const tabs = [["class","Class"]];
  if(pr.material !== false) tabs.push(["material","Material"]);
  if(pr.att !== false) tabs.push(["att","Attendance"]);
  if(chatOk(p.planId)) tabs.push(["chat","Chat" + (unreadOf(p.planId) ? ` <span class="ub">${unreadOf(p.planId)}</span>` : "")]);
  if(!tabs.some(t => t[0] === T.stab)) T.stab = "class";
  if(!box){ box = document.createElement("div"); box.id = "ss"; box.className = "ss fresh"; document.body.appendChild(box); setTimeout(() => box.classList.remove("fresh"), 700); }
  if(T.chat){ T.chat.destroy(); T.chat = null; }
  const body = T.stab === "class" ? classTab(p) : T.stab === "material" ? materialTab(p) : T.stab === "att" ? attTab(p) : '<div id="chatBox"></div>';
  box.innerHTML = `<div class="ss-in"><div class="ss-top"><button class="bk" data-t="close" aria-label="Back">${ic("back")}</button>
      <span class="av sm">${e(initials(p.student))}</span><span class="mid"><b>${e(p.student)}</b><small>${e(p.course || "")} · ${e(planDays(p).join(" "))}${planTimeLabel(p) ? " · " + e(planTimeLabel(p)) : ""}</small></span></div>
    <div class="stabs">${tabs.map(([k, l]) => `<button data-t="stab" data-v="${k}" class="${T.stab === k ? "on" : ""}">${l}</button>`).join("")}</div>
    <div class="sbody${T.stab === "chat" ? " chat" : ""}${T.stabDir ? (T.stabDir > 0 ? " sw-r" : " sw-l") : ""}">${body}</div></div>`;
  T.stabDir = 0;
  placeInk(box);
  if(T.stab === "chat") mountChat(p);
}
/* v18: the student sheet's underline slides to the open tab */
function inkRect(){ const i = document.querySelector("#ss .stabs .ink"); return i ? { l: i.offsetLeft, w: i.offsetWidth } : null; }
function placeInk(box){
  const bar = box.querySelector(".stabs"), on = bar && bar.querySelector("button.on"); if(!on) return;
  const ink = document.createElement("i"); ink.className = "ink"; bar.appendChild(ink);
  const to = { l: on.offsetLeft, w: on.offsetWidth }, from = T.inkFrom; T.inkFrom = null;
  if(from){ ink.style.transition = "none"; ink.style.transform = `translateX(${from.l}px)`; ink.style.width = from.w + "px"; void ink.offsetWidth; ink.style.transition = ""; }
  ink.style.transform = `translateX(${to.l}px)`; ink.style.width = to.w + "px";
}
function mountChat(p){
  const el = document.getElementById("chatBox"); if(!el || !window.MQChat3) return;
  T.chat = MQChat3.mount(el, { kind: "class", ref: p.planId });
}
function inviteMeta(p, ds){ ds = ds || invDate(p); return { date: ds, time: planTime(p, ds) || "", days: planDays(p) }; }
async function chatInvite(p, ds){
  const ok = window.MQChat3 ? await MQChat3.sendInvite("class", p.planId, inviteMeta(p, ds)) : false;
  toast(ok ? "Invite sent in chat" : "Could not send the invite"); return ok;
}
function classTab(p){
  const pr = perms(), isToday = classToday(p), st = liveState(p), jc = joinClosed(p, today()), later = p.startsOn && p.startsOn > today();
  const link = noClass(p, today()) || jc || later ? "" : todayLink(p), tok = p.sheet && p.sheet.token;
  const loading = tok && sheetOf(p) === undefined;
  const status = !isToday ? "Next class" : st === "live" ? "Class is on now" : st === "soon" ? "Starts soon" : st === "done" ? "Today's class time has passed" : "Class today";
  const nd = nextClassDate(p), left = classesLeftFor(p);
  return `<div class="panel"><span class="k">${isToday ? "Today" : "Next class"}</span>
      <div class="big">${isToday ? (planTime(p) ? e(formatTime(planTime(p))) : "Time not set") : e(fmtD(nd)) + (planTime(p, nd) ? " · " + e(formatTime(planTime(p, nd))) : "")}</div>
      <div class="dim" style="font-size:13px">${e(status)} · ${e(p.duration || 50)} min${st === "live" && isToday ? ' <span class="tag live">LIVE</span>' : ""}</div>
      <div class="two">
        ${pr.join !== false ? (link ? `<a class="btn pri" href="${e(link)}" target="_blank" rel="noopener">${ic("video")} Join</a>` : `<button class="btn gh" disabled>${jc ? "Covered today · Join closed" : later ? "Join from " + e(fmtD(p.startsOn)) : loading ? "Loading link…" : isToday ? "No link today" : "Join on class day"}</button>`) : ""}
        ${pr.invite !== false && tok ? `<div class="inv"><button class="btn gh" style="width:100%" data-t="invmenu">${ic("invite")} Invite</button>${T.menu ? inviteMenu() : ""}</div>` : ""}
      </div></div>
    ${(() => { const n = planNote(p); return n ? `<div class="banner ${n.k === "end" ? "end" : "pz"}">${n.k === "end" ? "🏁 " : "⏸ "}${e(n.text)}${n.k === "end" ? " — after it the student leaves your page." : ". No class and no join link on paused days."}</div>` : ""; })()}
    ${(() => { const cv = coveredOn(p.planId, isToday ? today() : nd); return cv ? `<div class="banner cov">${e(cv.date === today() ? "Today's" : fmtD(cv.date) + "'s")} ${kindOf(cv) === "cover" ? "class is covered by" : (kindOf(cv) === "exam" ? "exam is held by" : "class test is held by")} <b>${e(cv.sub)}</b> — arranged by the office.${cv.blockOwn !== false ? " Your Join is closed that day; the chat stays open." : ""}</div>` : ""; })()}
    ${later ? `<div class="banner">🆕 ${e(p.student.split(" ")[0])} is your student from <b>${e(fmtD(p.startsOn))}</b>. Until then another teacher takes the class — Join and Today start that day.</div>` : ""}
    ${p.leavingOn ? `<div class="banner end">🔁 From <b>${e(fmtD(p.leavingOn))}</b> another teacher takes ${e(p.student.split(" ")[0])}'s class. Until then the class is yours as usual.</div>` : ""}
    ${p.sheet ? "" : '<div class="banner">No class sheet is linked to this student yet, so there is no join link or study material. Ask the office.</div>'}
    <div class="panel"><span class="k">Class days</span>
      <div class="wk">${WEEK.map(d => `<span class="${planDays(p).indexOf(d) >= 0 ? "on" : ""}">${d.slice(0, 2)}</span>`).join("")}</div>
      <div class="dim" style="font-size:13px;margin-top:6px">${planTimeLabel(p) ? e(planTimeLabel(p)) + " (IST) · " : ""}${e(p.duration || 50)} min${left === null ? "" : " · " + left + " class" + (left === 1 ? "" : "es") + " left in the plan"}</div>
      ${(() => { const up = upcomingDates(p, 4); return up.length ? `<div class="next"><span class="k" style="margin:0">Next classes</span>${up.map(ds => `<span>${e(ds === today() ? "Today" : fmtD(ds))}</span>`).join("")}</div>` : ""; })()}</div>
    ${pr.material !== false ? lessonsHtml(p) : ""}
    <p class="note" style="text-align:center">Fees, phone numbers and share-link settings are not shown to teachers.</p>`;
}
/* v9: what this student learns from — the books allotted on the class sheet, the Hifz report and the Hifz app */
const isHifz = p => /hifz|hifdh/i.test(String((p && p.course) || ""));
function hifzAppUrl(name, key){ return "/portal/study-report/hifz-app/student.html?" + new URLSearchParams({ n: name || "Student", k: key || name || "" }).toString(); }
function lessonsHtml(p){
  const list = typeof smParse === "function" ? smParse(p.sheet && p.sheet.studyMaterial) : [];
  const books = list.map(x => { const c = typeof SM_CATALOG !== "undefined" && SM_CATALOG[x.course]; if(!c) return "";
    const n = x.lessons.filter(k => k <= c.lessons.length);
    return `<a class="book" href="${e(c.path)}${n.length ? "#lesson" + n[0] : ""}" data-inview="1" data-title="${e(c.title)}" data-sub="${e(p.student)}"><span class="bk">${e(c.title.charAt(0))}</span>
      <span class="mid"><b>${e(c.title)}</b><small>${n.length ? "Lesson" + (n.length > 1 ? "s " : " ") + n.join(", ") : "Whole book · " + c.lessons.length + " lessons"}</small></span>›</a>`; }).join("");
  const hifzRep = hifzCard(p);
  const none = !books && !hifzRep;
  return `<span class="k" style="display:block;margin:14px 2px 8px">Study material</span>` +
    (none ? `<div class="empty">${p.sheet ? "Nothing allotted yet — the office adds the books" + (isHifz(p) ? " and the Hifz report link" : "") + " on the class sheet." : "No class sheet is linked to this student yet."}</div>`
          : hifzRep + books + (isHifz(p) && !hifzRep && p.sheet ? '<p class="note">No Hifz report link on the class sheet yet — ask the office.</p>' : ""));
}
/* v18: the student's Hifz report — set apart from the books */
function hifzCard(p, sub){
  const u = p && p.sheet && p.sheet.hifzLink;
  if(!/^https?:\/\//i.test(u || "")) return "";
  return `<a class="book hzr" href="${e(u)}" data-inview="1" data-title="Hifz report" data-sub="${e(p.student)}"><span class="bk">ح</span>
    <span class="mid"><b>Hifz report</b><small>${e(sub || "This student's daily Hifz — lesson, revision, progress")}</small></span><span class="hzr-tag">HIFZ</span>›</a>`;
}
/* v18: TOOLS — the teacher's own: Qur'an ayah and Whiteboard.
   A student's Hifz report lives in that student's sheet. */
function toolsHtml(){
  const hz = plans().filter(isHifz);
  let h = `<h2 class="h">Tools</h2>
    <button type="button" class="book tq-tool" data-t="quran"><span class="bk tq-bk">ق</span><span class="mid"><b>Qur'an ayah</b><small>Pick a surah and ayah, listen, and share it into your students' chats</small></span>›</button>
    <a class="book" href="${e(mqUrl("/teacher/board/"))}" target="_blank" rel="noopener"><span class="bk">✎</span><span class="mid"><b>Whiteboard</b><small>Full-screen board to write and explain while sharing your screen</small></span>›</a>`;
  return h + (hz.length ? `<p class="note">A student's Hifz report is in that student's sheet — Students → the student → Material.</p>` : "");
}
function inviteMenu(){
  const p = planOf(T.plan), up = p ? upcomingDates(p, 5) : [], sel = p ? invDate(p) : "";
  return `<div class="menu">
    ${up.length ? `<div class="invfor"><span>Invite for</span><div class="invd">${up.map(ds => `<button data-t="invdate" data-v="${ds}" class="${ds === sel ? "on" : ""}">${e(ds === today() ? "Today" : fmtD(ds))}</button>`).join("")}</div>
      ${p && weekLine(p) ? `<small>${e(weekLine(p))}</small>` : ""}</div>` : ""}
    ${CFG.waInvite ? `<button data-t="invite" data-v="wa">${ic("wa")}<span>On WhatsApp<small>Opens WhatsApp with the join link — choose the class group</small></span></button>` : ""}
    <button data-t="invite" data-v="copy">${ic("copy")}<span>Copy invite<small>To paste anywhere</small></span></button>
    ${chatOk(T.plan) ? `<button data-t="invite" data-v="chat">${ic("chat")}<span>In chat<small>Invite card with a Join button</small></span></button>
    ${CFG.waInvite ? `<button data-t="invite" data-v="both">${ic("invite")}<span>Both<small>Chat + WhatsApp together</small></span></button>` : ""}` : ""}</div>`;
}
function inviteText(p, ds){
  ds = ds || invDate(p);
  const pretty = new Date(ds + "T00:00:00").toLocaleDateString("en-GB", { weekday:"long", day:"numeric", month:"long", year:"numeric" });
  const url = location.origin + mqUrl("/join/") + "?t=" + encodeURIComponent(p.sheet.token) + "&dt=" + encodeURIComponent(ds);
  const wk = weekLine(p);
  return `Assalamu Alaikum 🌙\n\n*${p.student}* — ${p.course || "Quran"} class\n📅 ${pretty}${planTime(p, ds) ? " · " + formatTime(planTime(p, ds)) + " (IST)" : ""}` +
    (wk ? `\n🗓 ${wk} (IST)` : "") + `\n\nJoin here:\n${url}\n\n_ManzilulQuran E-learning Academy_`;
}
function materialTab(p){
  const list = typeof smParse === "function" ? smParse(p.sheet && p.sheet.studyMaterial) : [], hz = hifzCard(p);
  if(!list.length) return hz ? hz + '<p class="note">No books are allotted on this student\'s class sheet.</p>'
    : `<div class="empty">${p.sheet ? "No study material is allotted on this student's class sheet." : "No class sheet is linked to this student yet."}</div>`;
  return hz + (hz ? '<span class="k" style="display:block;margin:14px 2px 8px">Books</span>' : "") + list.map(x => { const c = SM_CATALOG[x.course]; const nums = x.lessons.length ? x.lessons : [];
    return `<a class="book" href="${e(c.path)}${nums.length ? "#lesson" + nums[0] : ""}" target="_blank" rel="noopener"><span class="bk">${e(c.title.charAt(0))}</span>
      <span class="mid"><b>${e(c.title)}</b><small>${nums.length ? nums.length + " lesson" + (nums.length > 1 ? "s" : "") + " allotted" : "Whole book · " + c.lessons.length + " lessons"}</small></span>›</a>
      ${nums.length ? `<div class="lessons">${nums.filter(n => n <= c.lessons.length).map(n => `<a href="${e(c.path)}#lesson${n}" target="_blank" rel="noopener" title="${e(c.lessons[n - 1])}">Lesson ${n}</a>`).join("")}</div>` : ""}`; }).join("")
    + '<p class="note">The same books the office allotted on the class sheet. Only the office changes them.</p>';
}
function attTab(p){
  const m = T.month, n = monthDays(m), t = today();
  const marks = {}, recs = [], by = {};
  (T.me.attendance || []).forEach(a => { if(a[0] === p.planId){ const k = markOf(a[2], a[3]); marks[a[1]] = k; recs.push({ date: a[1], k: k, makeup: a[4] || "" }); if(a[5]) by[a[1]] = { name: a[6] || a[5], both: !!a[7] }; } });
  /* v16 · no make-ups: a class held on a day with no class is an extra class */
  const res = { kind: {} }; recs.forEach(r => { if(HELD[r.k] && !isClassOn(p, r.date)) res.kind[r.date] = "ex"; });
  const c = { held:0, A:0, L:0, T:0, U:0, RC:0, EX:0 };
  let cells = DOWS.map(d => `<div class="wd">${d[0]}</div>`).join("") + "<div></div>".repeat(new Date(m + "-01T00:00:00Z").getUTCDay());
  for(let i = 1; i <= n; i++){
    const ds = m + "-" + pad(i), k = marks[ds], kd = res.kind[ds] || "";
    const sch = isClassOn(p, ds), nc = noClass(p, ds);
    let cls = nc ? "pz" : "";
    if(k){
      cls = "s " + k + (kd ? " x-" + kd : "");
      if(by[ds]) cls += " oth";
      if(by[ds] && !by[ds].both){}                                                       /* v26: counted for the teacher who took it */
      else if(HELD[k]){ c.held++; if(kd === "ex" || kd === "rc") c.EX++; }                      /* v16: no make-ups; a class on a free day is extra */
      else if(c[k] !== undefined) c[k]++;
    }
    else if(sch && ds <= t){ cls = "s U"; c.U++; }
    else if(sch) cls = "s";
    const tip = by[ds] ? ` title="${e((MARK_W[k] || k) + " · by " + by[ds].name)}"` : kd === "ex" ? ' title="Extra class — counts in Held"' : "";
    cells += `<div class="d ${cls}${ds === t ? " td" : ""}"${tip}>${i}${k ? `<i>${e(k)}</i>` : ""}</div>`;
  }
  return `<div class="mon"><button data-t="smon" data-v="-1" aria-label="Previous month">‹</button><b>${MONTHS[+m.slice(5) - 1]} ${m.slice(0, 4)}</b>
      <button data-t="smon" data-v="1" ${m >= curMonth() ? "disabled" : ""} aria-label="Next month">›</button></div>
    <div class="cal">${cells}</div>
    <div class="legend"><span><i style="background:var(--ok)"></i>Present</span><span><i style="background:var(--sub)"></i>Substitute</span><span><i style="background:var(--abs)"></i>Absent</span><span><i style="background:var(--lv)"></i>Leave</span><span><i style="background:var(--tabs)"></i>My leave</span><span><i style="border:1px dashed var(--unm)"></i>Not marked yet</span><span><i class="lg-ex"></i>Extra class</span></div>
    <div class="cnt"><div${c.EX ? ` title="${e(c.EX + " extra class" + (c.EX > 1 ? "es" : "") + " included")}"` : ""}><b style="color:var(--ok)">${c.held}</b><small>Held</small></div><div><b style="color:var(--abs)">${c.A}</b><small>Absent</small></div><div><b style="color:var(--lv)">${c.L}</b><small>Leave</small></div><div><b>${c.U}</b><small>Unmarked</small></div></div>
    ${Object.keys(by).length ? `<div class="panel t26-by"><span class="k">Taken by another teacher · ${Object.keys(by).length}</span>${Object.keys(by).sort().map(ds => `<div class="t26-r"><b>${e(fmtD(ds))}</b><span>${e(MARK_W[marks[ds]] || marks[ds])} · by <b>${e(by[ds].name)}</b>${by[ds].both ? " <small>(counts for both)</small>" : ""}</span></div>`).join("")}<p class="note" style="margin:8px 0 0">These days count for the teacher who took them. Only a day that counts for both is in your numbers above.</p></div>` : ""}
    <p class="note">Attendance is marked by the office. If something looks wrong, tell the office.</p>`;
}
const MARK_W = { P: "Present", S: "Sub", E: "Exam", X: "Class test", A: "Student absent", L: "Student leave", T: "Teacher absent" };
/* ================= v15: TOOLS → QUR'AN AYAH — pick, listen, share into the students' chats ================= */
const TQ = { el: null, step: "pick", s: 1, f: 1, t: 1, r: 0, q: "", sel: {}, note: "", busy: false, copied: false };
function tqApi(){ return window.MQChat3 && MQChat3.quran ? MQChat3.quran : null; }
function tqSurahs(){ const A = tqApi(); return A ? A.surahs() : []; }
function tqMax(){ const x = tqSurahs()[TQ.s - 1]; return x ? x.ayahs : 7; }
function tqUrl(){ const A = tqApi(); return A ? A.url(TQ.s, TQ.f, TQ.t, TQ.r) : location.origin + "/share.html?s=" + TQ.s + "&f=" + TQ.f + "&t=" + TQ.t + "&r=" + TQ.r; }
function tqLabel(){ const x = tqSurahs()[TQ.s - 1]; return (x ? x.name : "Surah " + TQ.s) + " · " + (TQ.f === TQ.t ? "Ayah " + TQ.f : "Ayah " + TQ.f + "–" + TQ.t); }
function tqChats(){
  if(!window.MQChat3 || perms().chat === false) return [];
  return MQChat3.items().filter(it => it.on && (it.k === "class" || it.k === "batch"))
    .map(it => it.cov ? Object.assign({}, it, { cs: true }) : it)                       /* v25: today's cover chats can be sent to */
    .sort((a, b) => (a.k === b.k ? 0 : a.k === "class" ? -1 : 1) || (!!a.cov - !!b.cov) || String(a.ti || "").localeCompare(String(b.ti || "")));
}
function tqOpen(){
  if(!tqApi()){ toast("The Qur'an tool needs the chat — reload the page"); return; }
  TQ.step = "pick"; TQ.sel = {}; TQ.note = ""; TQ.busy = false; TQ.copied = false;
  tqClose(true);
  const el = document.createElement("div"); el.id = "tqBox"; TQ.el = el;
  document.body.appendChild(el);
  tqPaint();
  document.documentElement.classList.add("tq-on");
  if(window.MQChat3 && MQChat3.ready) MQChat3.ready().then(() => { if(TQ.el && TQ.step === "to") tqPaint(); });
}
function tqClose(now){
  const A = tqApi(); if(A && A.stop) A.stop();
  const el = TQ.el; TQ.el = null; document.documentElement.classList.remove("tq-on");
  if(!el) return;
  if(now || matchMedia("(prefers-reduced-motion: reduce)").matches){ el.remove(); return; }
  el.classList.add("out"); setTimeout(() => el.remove(), 220);
}
function tqPick(){
  const A = tqApi(), list = tqSurahs(), max = tqMax(), rec = A ? A.reciters() : [];
  return `<h3>Qur'an ayah</h3>
    <div class="field"><label for="tqS">Surah</label>
      <select id="tqS" data-tq="s">${list.map(x => `<option value="${x.n}"${x.n === TQ.s ? " selected" : ""}>${x.n}. ${e(x.name)} — ${e(x.ar)} (${x.ayahs})</option>`).join("")}</select></div>
    <div class="f2"><div class="field"><label for="tqF">Ayah</label><input id="tqF" data-tq="f" type="number" inputmode="numeric" min="1" max="${max}" value="${TQ.f}"></div>
      <div class="field"><label for="tqT">To ayah <span class="tq-o">(optional)</span></label><input id="tqT" data-tq="t" type="number" inputmode="numeric" min="${TQ.f}" max="${max}" value="${TQ.t > TQ.f ? TQ.t : ""}" placeholder="${TQ.f}"></div></div>
    <p class="tq-hint">${e(list[TQ.s - 1] ? list[TQ.s - 1].name : "")} has ${max} ayahs.</p>
    <div class="field"><label for="tqR">Reciter</label><select id="tqR" data-tq="r">${rec.map(x => `<option value="${x.i}"${x.i === TQ.r ? " selected" : ""}>${e(x.name)}</option>`).join("")}</select></div>
    <div class="tq-prev" id="tqPrev">${A ? A.html({ s: TQ.s, f: TQ.f, t: TQ.t, r: TQ.r, rest: "" }) : ""}</div>
    <button class="btn pri block" data-tq="to">${ic("invite")} Share to…</button>`;
}
function tqTo(){
  const chats = tqChats(), nSel = Object.keys(TQ.sel).filter(k => TQ.sel[k]).length;
  const row = it => { const key = it.k + ":" + it.ref, on = !!TQ.sel[key], can = !!it.cs;
    return `<label class="tq-row${on ? " on" : ""}${can ? "" : " off"}"><input type="checkbox" data-tqc="${e(key)}"${on ? " checked" : ""}${can ? "" : " disabled"}>
      <span class="tq-av">${e(initials(it.ti || "?"))}</span><span class="tq-nm"><b>${e(it.ti || it.ref)}</b><small>${it.cov ? '<span class="tag cov" style="margin:0 4px 0 0">COVER</span>' : ""}${e(it.k === "batch" ? "Batch" + (it.su ? " · " + it.su : "") : (it.su || "Student"))}${can ? "" : " · chat closed"}</small></span>
      <i class="tq-ck" aria-hidden="true"></i></label>`; };
  const studs = chats.filter(it => it.k === "class"), bats = chats.filter(it => it.k === "batch");
  return `<div class="tq-hd"><button class="tq-back" data-tq="back" aria-label="Back">‹</button><h3>Share to</h3></div>
    <div class="tq-what"><span class="tq-bk2">ق</span><span><b>${e(tqLabel())}</b><small>${TQ.copied ? "✓ Link copied — paste it anywhere too" : "The link is copied when you open this"}</small></span></div>
    ${chats.length ? `<div class="tq-all"><span>${studs.length ? studs.length + " student" + (studs.length > 1 ? "s" : "") : ""}${studs.length && bats.length ? " · " : ""}${bats.length ? bats.length + " batch" + (bats.length > 1 ? "es" : "") : ""}</span>
        <button data-tq="all">${chats.filter(it => it.cs).every(it => TQ.sel[it.k + ":" + it.ref]) ? "None" : "Select all"}</button></div>
      <div class="tq-list">${studs.map(row).join("")}${bats.length ? `<div class="tq-sub">Batches</div>` + bats.map(row).join("") : ""}</div>
      <div class="field"><input data-tq="note" maxlength="200" value="${e(TQ.note)}" placeholder="Add a line (optional) — e.g. Revise this today"></div>
      <button class="btn pri block" data-tq="send"${nSel && !TQ.busy ? "" : " disabled"}>${TQ.busy ? "Sending…" : nSel ? `${ic("chat")} Send to ${nSel} chat${nSel > 1 ? "s" : ""}` : "Pick who gets it"}</button>`
    : `<div class="empty">No student chats are open for you yet. The link is copied — paste it anywhere.</div>`}
    ${CFG.waShare ? `<a class="btn gh block tq-wa" href="https://wa.me/?text=${encodeURIComponent("📖 " + tqLabel() + "\n" + tqUrl())}" target="_blank" rel="noopener">${ic("wa")} Share on WhatsApp instead</a>` : ""}`;
}
function tqPaint(){
  if(!TQ.el) return;
  const fresh = !TQ.el.firstChild, ol = TQ.el.querySelector(".tq-list"), oy = ol ? ol.scrollTop : 0, os = TQ.el.querySelector(".sheet"), sy = os ? os.scrollTop : 0;
  TQ.el.innerHTML = `<div class="scrim" data-tq="close"></div><div class="sheet tq-sheet${fresh ? "" : " still"}" role="dialog" aria-modal="true" aria-label="Qur'an ayah"><div class="in"><div class="grab"></div>
    <button class="tq-x" data-tq="close" aria-label="Close">×</button>${TQ.step === "to" ? tqTo() : tqPick()}</div></div>`;
  const nl = TQ.el.querySelector(".tq-list"), ns = TQ.el.querySelector(".sheet");
  if(nl && oy) nl.scrollTop = oy; if(ns && sy && !fresh) ns.scrollTop = sy;
}
function tqPrev(){
  const A = tqApi(), box = document.getElementById("tqPrev"); if(!A || !box) return;
  const cur = box.querySelector(".mq3-qa"), want = TQ.s + ":" + TQ.f + ":" + TQ.t + ":" + TQ.r;
  if(cur && cur.dataset.qa === want) return;                 /* the same ayahs: the card (and its sound) stays */
  A.stop(); box.innerHTML = A.html({ s: TQ.s, f: TQ.f, t: TQ.t, r: TQ.r, rest: "" });
}
let tqT = 0;
function tqFix(){ const max = tqMax(); TQ.f = Math.max(1, Math.min(max, TQ.f | 0 || 1)); TQ.t = Math.max(TQ.f, Math.min(max, TQ.t | 0 || TQ.f)); }
async function tqCopy(){
  const url = tqUrl();
  try{ await navigator.clipboard.writeText(url); TQ.copied = true; }
  catch(x){ try{ const ta = document.createElement("textarea"); ta.value = url; ta.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(ta); ta.select(); TQ.copied = document.execCommand("copy"); ta.remove(); }catch(y){ TQ.copied = false; } }
}
async function tqSend(){
  const keys = Object.keys(TQ.sel).filter(k => TQ.sel[k]); if(!keys.length || TQ.busy) return;
  TQ.busy = true; tqPaint();
  const text = (TQ.note.trim() ? TQ.note.trim() + "\n" : "") + tqUrl();
  let ok = 0;
  for(const k of keys){
    const i = k.indexOf(":"), kind = k.slice(0, i), ref = k.slice(i + 1);
    try{ if(await MQChat3.sendText(kind, ref, text)) ok++; }catch(x){}
  }
  TQ.busy = false;
  if(ok){ toast(`Sent to ${ok} chat${ok > 1 ? "s" : ""}${TQ.copied ? " · link copied" : ""}`); tqClose(); }
  else { toast("Could not send — check the internet"); tqPaint(); }
}
document.addEventListener("click", function(ev){
  if(!TQ.el || !TQ.el.contains(ev.target)) return;
  const A = tqApi(), qa = ev.target.closest("[data-act]");
  if(qa && A && qa.closest(".mq3-qa")){
    ev.preventDefault();
    const card = qa.closest(".mq3-qa"), act = qa.dataset.act;
    if(act === "qa-play") A.play(card); else if(act === "qa-prev") A.step(card, -1); else if(act === "qa-next") A.step(card, 1); else if(act === "qa-seek") A.seek(qa, ev);
    return;
  }
  const b = ev.target.closest("[data-tq]"); if(!b) return;
  const a = b.dataset.tq;
  if(a === "close"){ tqClose(); return; }
  if(a === "to"){ tqFix(); A && A.stop(); TQ.step = "to"; tqPaint(); tqCopy().then(() => { if(TQ.el && TQ.step === "to") tqPaint(); }); return; }
  if(a === "back"){ TQ.step = "pick"; tqPaint(); return; }
  if(a === "all"){ const can = tqChats().filter(it => it.cs), every = can.every(it => TQ.sel[it.k + ":" + it.ref]); can.forEach(it => { TQ.sel[it.k + ":" + it.ref] = !every; }); tqPaint(); return; }
  if(a === "send"){ tqSend(); return; }
});
document.addEventListener("change", function(ev){
  if(!TQ.el || !TQ.el.contains(ev.target)) return;
  const t = ev.target, k = t.dataset.tq;
  if(t.dataset.tqc){ TQ.sel[t.dataset.tqc] = t.checked; tqPaint(); return; }
  if(k === "s"){ TQ.s = +t.value || 1; TQ.f = 1; TQ.t = 1; tqPaint(); return; }
  if(k === "r"){ TQ.r = +t.value || 0; tqPrev(); return; }
  if(k === "f" || k === "t"){
    if(k === "f") TQ.f = +t.value || 1; else TQ.t = +t.value || TQ.f;
    tqFix();
    const fi = document.getElementById("tqF"), ti = document.getElementById("tqT");
    if(fi) fi.value = TQ.f; if(ti){ ti.min = TQ.f; ti.value = TQ.t > TQ.f ? TQ.t : ""; ti.placeholder = TQ.f; }
    tqPrev();
  }
});
document.addEventListener("input", function(ev){
  if(!TQ.el || !ev.target.dataset) return;
  const k = ev.target.dataset.tq;
  if(k === "note") TQ.note = ev.target.value;
  if(k === "f" || k === "t"){                                  /* the preview follows the typing, so the first tap on ▶ plays it */
    clearTimeout(tqT);
    tqT = setTimeout(() => {
      const max = tqMax(), fv = +((document.getElementById("tqF") || {}).value) || 0, tv = +((document.getElementById("tqT") || {}).value) || 0;
      if(fv >= 1 && fv <= max){ TQ.f = fv; TQ.t = tv >= fv && tv <= max ? tv : fv; tqPrev(); }
    }, 350);
  }
});
document.addEventListener("keydown", function(ev){ if(ev.key === "Escape" && TQ.el) tqClose(); });
(function(){
  if(document.getElementById("tv15css")) return;
  const st = document.createElement("style"); st.id = "tv15css";
  st.textContent = "button.book.tq-tool{width:100%;font:inherit;color:inherit;text-align:left;cursor:pointer}" +
    ".bk.tq-bk,.tq-bk2{font-family:'Amiri Quran','Amiri',serif;font-size:20px;color:#e4c987}" +
    "#tqBox .sheet{z-index:61}#tqBox .scrim{z-index:60}#tqBox .sheet.still{animation:none}" +
    "#tqBox.out .sheet{transform:translateY(100%);transition:transform .2s ease-in}#tqBox.out .scrim{opacity:0;transition:opacity .2s}" +
    ".tq-x{position:absolute;top:10px;right:12px;width:36px;height:36px;border:0;border-radius:50%;background:rgba(250,246,238,.08);color:var(--cream,#faf6ee);font-size:22px;line-height:1;cursor:pointer}" +
    "#tqBox .sheet .in{position:relative}#tqBox select,#tqBox input[type=number],#tqBox input[data-tq=note]{width:100%}" +
    ".tq-o{text-transform:none;letter-spacing:0;font-weight:500;opacity:.7}.tq-hint{margin:-4px 2px 10px;font-size:12px;opacity:.65}" +
    ".tq-prev{display:flex;justify-content:center;margin:4px 0 14px}.tq-prev .mq3-qa{width:min(340px,100%)}" +
    ".tq-hd{display:flex;align-items:center;gap:8px;margin-bottom:10px}.tq-hd h3{margin:0}" +
    ".tq-back{width:36px;height:36px;border:0;border-radius:50%;background:rgba(250,246,238,.08);color:#e4c987;font-size:24px;line-height:1;cursor:pointer}" +
    ".tq-what{display:flex;align-items:center;gap:12px;padding:10px 12px;margin-bottom:12px;border-radius:14px;background:rgba(228,201,135,.08);border:1px solid rgba(228,201,135,.25)}" +
    ".tq-what b{display:block;font-size:14.5px}.tq-what small{display:block;font-size:12px;opacity:.75;margin-top:1px}" +
    ".tq-all{display:flex;align-items:center;justify-content:space-between;margin:0 2px 6px;font-size:12px;opacity:.85}" +
    ".tq-all button{border:0;background:none;color:#e4c987;font:inherit;font-weight:800;cursor:pointer;padding:6px 4px}" +
    ".tq-list{display:flex;flex-direction:column;gap:6px;max-height:42vh;overflow:auto;margin-bottom:12px;padding:2px}" +
    ".tq-sub{margin:8px 4px 2px;font-size:10.5px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#e4c987}" +
    ".tq-row{display:flex;align-items:center;gap:12px;padding:9px 12px;border-radius:14px;cursor:pointer;background:rgba(255,255,255,.035);border:1px solid rgba(250,246,238,.1);transition:background .15s,border-color .15s}" +
    ".tq-row input{position:absolute;opacity:0;pointer-events:none}.tq-row.on{background:rgba(45,212,164,.1);border-color:rgba(126,230,184,.45)}" +
    ".tq-row.off{opacity:.5;cursor:default}" +
    ".tq-av{flex:none;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;font-size:12.5px;font-weight:800;color:#e4c987;background:rgba(228,201,135,.12)}" +
    ".tq-nm{flex:1;min-width:0}.tq-nm b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tq-nm small{display:block;font-size:11.5px;opacity:.65}" +
    ".tq-ck{flex:none;width:22px;height:22px;border-radius:50%;border:2px solid rgba(250,246,238,.3);display:grid;place-items:center}" +
    ".tq-row.on .tq-ck{border-color:#2dd4a4;background:#2dd4a4}.tq-row.on .tq-ck::after{content:'';width:9px;height:5px;border:2.4px solid #031b13;border-top:0;border-right:0;transform:translate(0,-1px) rotate(-45deg)}" +
    ".tq-wa{margin-top:8px;display:flex;align-items:center;justify-content:center;gap:8px;text-decoration:none}" +
    "html.tq-on body{overflow:hidden}";
  document.head.appendChild(st);
})();
/* v14 styles: make-ups, extra classes, made-up days */
(function(){
  if(document.getElementById("tv14css")) return;
  const st = document.createElement("style"); st.id = "tv14css";
  st.textContent = ".cal .d.x-rc{border:2px solid #e4c987 !important}.cal .d.x-ex{border:2px dashed #e4c987 !important}" +
    ".cal .d.x-mu::after{content:'';position:absolute;top:3px;right:3px;width:6px;height:6px;border-radius:50%;background:#e4c987}" +
    ".legend i.lg-rc{background:none !important;border:2px solid #e4c987}.legend i.lg-ex{background:none !important;border:2px dashed #e4c987}" +
    ".legend i.lg-mu{width:7px !important;height:7px !important;border-radius:50% !important;background:#e4c987 !important;margin:0 2px}" +
    ".cnt.x6{grid-template-columns:repeat(3,1fr)}.cnt b.gd{color:#e4c987}";
  document.head.appendChild(st);
})();
function chatTab(){
  return `<div class="panel soon-box"><div class="ico">💬</div><b>Chat is coming</b>
    <p>Text and voice messages with this student, kept for 3 days, with the join link shared right in the chat. It switches on once the office finishes setting it up.</p></div>`;
}

/* ---------------- notices ---------------- */
function noticesHtml(){
  const me = T.me, list = (me.notes || []).slice().sort((a, b) => new Date(b.at) - new Date(a.at));     /* v25: newest first */
  if(me.unseen){ me.unseen = 0; teacherPost(T.session, { action: "seen" }); }
  const thread = list.map(n => {
    const mine = n.from === "t"; let body;
    if(n.kind === "leave"){ const l = n.leave || {}, st = l.status || "pending";
      body = `<div class="nk">🗓 Leave request <span class="st ${e(st)}">${st === "pending" ? "WAITING" : e(st.toUpperCase())}</span></div><b class="nt">${e(fmtRange(l))}</b>
        <div class="ns">${dayCount(l)} day${dayCount(l) > 1 ? "s" : ""} · ${l.mode === "some" ? "some classes" : "whole day"} · ${e(l.reason || "")}${l.note ? " — " + e(l.note) : ""}</div>`; }
    else if(n.kind === "avail") body = '<div class="nk">🕒 Free time updated</div>';
    else body = `<div class="nk">${n.kind === "notice" ? (refIcon(n.ref) || "📢 Notice") : "💬 Update"}</div><div>${e(n.body).replace(/\n/g, "<br>")}</div>`;
    const r = n.ref && n.ref.k ? n.ref : null, rid = r ? (r.k === "student" ? r.planId : r.k === "cover" ? r.id : r.batchId) : "";
    return r && rid ? `<div class="msg ntc tap" role="button" tabindex="0" data-t="nref" data-k="${e(r.k)}" data-id="${e(rid)}" data-d="${e(r.date || "")}">${body}<span class="nopen">${r.k === "student" ? "Open student" : r.k === "cover" ? "Open the cover" : "Open the batch"} ›</span><time>Office · ${e(ago(n.at))}</time></div>`
      : `<div class="msg${mine ? " mine" : ""}${n.kind === "notice" ? " ntc" : ""}">${body}<time>${mine ? "You" : "Office"} · ${e(ago(n.at))}</time></div>`;
  }).join("");
  return `<h2 class="h">Notices & updates</h2>
    <button class="btn gold block" data-t="leaveopen" style="margin-bottom:12px">🗓 Request leave</button>
    <div class="compose nt-top"><textarea id="upd" rows="1" placeholder="Post an update for the office…"></textarea><button class="cb" data-t="update" aria-label="Send">${ic("send")}</button></div>
    <p class="note" style="margin:6px 0 12px">The office sees your updates on your teacher profile. Newest first.</p>
    <div class="thread nt-new">${thread || '<div class="empty">Nothing yet. Notices from the office appear here.</div>'}</div>`;
}
/* v18: what a notice is about, and opening it */
function refIcon(r){ if(!r || !r.k) return ""; return r.k === "student" ? "👤 Student" : r.k === "cover" ? "🔁 Cover class" : r.k === "bcover" ? "🔁 Batch cover" : ""; }
async function openRef(k, id, d){
  if(k === "student"){
    if(planOf(id)) return openPlan(id);
    await load(); if(planOf(id)) return openPlan(id);
    return toast("This student shows in your Students from the first class day");
  }
  if(k === "cover"){
    if(!coverOf(id)) await loadSubs();
    if(coverOf(id)) return openCover(id);
    return toast("This cover is no longer planned");
  }
  if(k === "bcover") return openBatch(id, d || "");
}
function leaveClasses(l){
  const out = []; if(!l.from || !l.to || l.to < l.from) return out;
  for(let ds = l.from, g = 0; ds <= l.to && g < 70; ds = addDaysISO(ds, 1), g++){
    plans().forEach(p => { if(planDays(p).indexOf(dowOf(ds)) >= 0 && (!p.startDate || ds >= p.startDate) && (l.mode === "full" || (l.plans || []).indexOf(p.planId) >= 0)) out.push({ ds, p }); });
  }
  return out;
}
function leaveSheet(){
  const l = T.leave, cls = leaveClasses(l), bad = l.to < l.from;
  return `<div class="scrim" data-t="leaveclose"></div><div class="sheet"><div class="in"><div class="grab"></div>
    <h3>Request leave</h3>
    <div class="seg"><button data-t="lvmode" data-v="full" class="${l.mode === "full" ? "on" : ""}">Whole day</button><button data-t="lvmode" data-v="some" class="${l.mode === "some" ? "on" : ""}">Some classes</button></div>
    <div class="f2"><div class="field"><label>From</label><input type="date" data-lv="from" value="${e(l.from)}" min="${today()}"></div>
      <div class="field"><label>To</label><input type="date" data-lv="to" value="${e(l.to)}" min="${e(l.from)}"></div></div>
    ${l.mode === "some" ? `<div class="field"><label>Which classes</label><div class="pills">${plans().map(p => `<label><input type="checkbox" data-lvp="${e(p.planId)}" ${(l.plans || []).indexOf(p.planId) >= 0 ? "checked" : ""}>${e(p.student.split(" ")[0])}${planTime(p) ? " · " + e(formatTime(planTime(p))) : ""}</label>`).join("")}</div></div>` : ""}
    <div class="field"><label>Reason</label><div class="pills">${["Sick","Family","Travel","Personal","Other"].map(r => `<label><input type="radio" name="lvr" data-lvr="${r}" ${l.reason === r ? "checked" : ""}>${r}</label>`).join("")}</div></div>
    <div class="field"><label>Note <span style="text-transform:none;letter-spacing:0;font-weight:500">(optional)</span></label><input data-lv="note" value="${e(l.note)}" maxlength="300" placeholder="e.g. I can take a make-up class on Sunday"></div>
    <div class="sum">${bad ? "The end date is before the start date." : `${dayCount(l)} day${dayCount(l) > 1 ? "s" : ""} · <b>${cls.length}</b> class${cls.length === 1 ? "" : "es"} affected${cls.length ? ": " + e([...new Set(cls.map(c => c.p.student.split(" ")[0]))].join(", ")) : ""}`}</div>
    <div class="err" id="lvErr"></div>
    <button class="btn pri block" data-t="leavesend">${ic("wa")} Send to office</button>
    <p class="note" style="text-align:center">Saved in Notices, and WhatsApp opens to the office with the details.</p></div></div>`;
}
async function sendLeave(){
  const l = T.leave, me = T.me, err = document.getElementById("lvErr");
  if(!l.from || !l.to || l.to < l.from){ err.textContent = "Check the dates."; return; }
  if(!l.reason){ err.textContent = "Choose a reason."; return; }
  if(l.mode === "some" && !(l.plans || []).length){ err.textContent = "Choose at least one class."; return; }
  const cls = leaveClasses(l);
  const w = window.open("about:blank", "_blank");     // opened inside the tap so the phone allows it
  const out = await teacherPost(T.session, { action: "leave", leave: Object.assign({}, l, { classes: cls.length }) });
  if(!out || out.result !== "success"){ if(w) w.close(); err.textContent = (out && out.error === "signed_out") ? "Signed out — please sign in again." : (out && out.error) || "Could not send. Try again."; return; }
  me.notes = out.notes || me.notes;
  const names = [...new Set(cls.map(c => c.p.student))];
  const text = [`*Leave request* — ${me.teacher.name} (${me.teacher.id})`, `Date: ${fmtRange(l)} (${dayCount(l)} day${dayCount(l) > 1 ? "s" : ""})`,
    `Type: ${l.mode === "full" ? "Whole day" : "Some classes"}`, `Classes affected: ${cls.length}${names.length ? " — " + names.join(", ") : ""}`,
    `Reason: ${l.reason}${l.note ? " — " + l.note : ""}`, "", "_Sent from the teacher profile_"].join("\n");
  const url = "https://wa.me/" + OFFICE_WA + "?text=" + encodeURIComponent(text);
  if(w){ try{ w.opener = null; w.location.href = url; }catch(x){ location.href = url; } } else location.href = url;
  T.leave = null; T.tab = "notices"; renderMain(); toast("Leave request sent");
}

/* ---------------- my time (availability) — v2 ----------------
   Set once: the usual hours (every day). Then only the exceptions:
   whole days off, and times on a day when the teacher is not free.
   Stored as { v:2, hours:[from,to], off:{ Fri:"all", Wed:[[from,to]] },
   newStudents, maxNew, note }. The office sees free time in green,
   classes in gold, and nothing where the teacher is not free. */
const DAYNAME = { Mon:"Monday", Tue:"Tuesday", Wed:"Wednesday", Thu:"Thursday", Fri:"Friday", Sat:"Saturday", Sun:"Sunday" };
function draftInit(){
  if(T.draft) return T.draft;
  const a = T.me.avail || {};
  let hours = a.hours, off = JSON.parse(JSON.stringify(a.off || {}));
  if(!hours && a.days){                       // v1 data → usual hours = earliest start … latest end; empty days = off
    let lo = null, hi = null;
    WEEK.forEach(d => (a.days[d] || []).forEach(r => { const x = toMin(r[0]), y = toMin(r[1]); if(x !== null && (lo === null || x < lo)) lo = x; if(y !== null && (hi === null || y > hi)) hi = y; }));
    if(lo !== null) hours = [minTo(lo), minTo(hi)];
    WEEK.forEach(d => { if(!(a.days[d] || []).length) off[d] = "all"; });
  }
  T.draft = { v: 2, hours: hours || ["06:00", "22:00"], off: off, newStudents: a.newStudents !== false, maxNew: a.maxNew || "", note: a.note || "", fresh: !a.hours && !a.days };
  return T.draft;
}
function freeOf(dr, day){
  const off = (dr.off || {})[day]; if(off === "all") return [];
  let segs = [[toMin(dr.hours[0]), toMin(dr.hours[1])]].filter(x => x[0] !== null && x[1] > x[0]);
  (Array.isArray(off) ? off : []).forEach(b => { const bs = toMin(b[0]), be = toMin(b[1]); if(bs === null || be === null || be <= bs) return;
    segs = segs.flatMap(([a, z]) => (be <= a || bs >= z) ? [[a, z]] : [[a, Math.min(bs, z)], [Math.max(be, a), z]].filter(x => x[1] > x[0])); });
  return segs;
}
function busyList(dr){ const out = []; WEEK.forEach(d => { const o = (dr.off || {})[d]; if(Array.isArray(o)) o.forEach((r, i) => out.push({ d, i, r })); }); return out; }
function classesOn(day){ const at = p => window.MQTimes ? MQTimes.at(p, day) || planTime(p) : planTime(p);
  return plans().filter(p => planDays(p).indexOf(day) >= 0 && toMin(at(p)) !== null).map(p => ({ s: toMin(at(p)), e: toMin(at(p)) + (+p.duration || 50), name: p.student })); }
function timeOpts(sel){ let h = ""; for(let m = 4 * 60; m <= 24 * 60; m += 30){ const v = m === 24 * 60 ? "23:59" : minTo(m); h += `<option value="${v}" ${v === sel ? "selected" : ""}>${e(m === 24 * 60 ? "12:00 midnight" : formatTime(v))}</option>`; } return h; }
function cleanDraft(dr){
  const off = {};
  WEEK.forEach(d => { const o = (dr.off || {})[d]; if(o === "all") off[d] = "all"; else if(Array.isArray(o)){ const rs = o.filter(r => toMin(r[1]) > toMin(r[0])).sort((x, y) => toMin(x[0]) - toMin(y[0])); if(rs.length) off[d] = rs; } });
  return { v: 2, hours: dr.hours, off: off, newStudents: !!dr.newStudents, maxNew: dr.maxNew || "", note: (dr.note || "").trim() };
}
/* v13 · quick free time: two-hour boxes */
const QB = [[360, 480, "6–8", "am"], [480, 600, "8–10", "am"], [600, 720, "10–12", ""], [720, 840, "12–2", "pm"],
            [840, 960, "2–4", "pm"], [960, 1080, "4–6", "pm"], [1080, 1200, "6–8", "pm"], [1200, 1320, "8–10", "pm"]];
const QPRE = [["All day", 360, 1320, "6 am – 10 pm"], ["Mornings", 360, 720, "6 am – noon"], ["Afternoons", 720, 1080, "noon – 6 pm"], ["Evenings", 960, 1320, "4 – 10 pm"]];
function segsAdd(segs, a, z){
  const all = segs.concat([[a, z]]).sort((x, y) => x[0] - y[0]), out = [];
  all.forEach(r => { const l = out[out.length - 1]; if(l && r[0] <= l[1]) l[1] = Math.max(l[1], r[1]); else out.push([r[0], r[1]]); });
  return out;
}
function segsCut(segs, a, z){ return segs.flatMap(([x, y]) => (z <= x || a >= y) ? [[x, y]] : [[x, Math.min(a, y)], [Math.max(z, x), y]].filter(q => q[1] > q[0])); }
function qState(dr, day, b){
  const fr = freeOf(dr, day), a = b[0], z = b[1];
  const cov = fr.reduce((n, [x, y]) => n + Math.max(0, Math.min(y, z) - Math.max(x, a)), 0);
  return cov >= z - a ? "fr" : cov > 0 ? "pt" : "no";
}
function qClass(day, b){ return classesOn(day).some(c => c.s < b[1] && c.e > b[0]); }
/* the whole week back into the saved shape: usual hours = earliest … latest free time; the rest are days off and gaps */
function qWrite(dr, by){
  const all = WEEK.flatMap(d => by[d] || []);
  dr.off = {}; dr.fresh = false;
  if(!all.length){ WEEK.forEach(d => { dr.off[d] = "all"; }); return; }
  const lo = Math.min.apply(null, all.map(r => r[0])), hi = Math.max.apply(null, all.map(r => r[1]));
  dr.hours = [minTo(lo), hi >= 1440 ? "23:59" : minTo(hi)];
  WEEK.forEach(d => {
    const fr = (by[d] || []).slice().sort((x, y) => x[0] - y[0]);
    if(!fr.length){ dr.off[d] = "all"; return; }
    const gaps = []; let at = lo;
    fr.forEach(([x, y]) => { if(x > at) gaps.push([minTo(at), minTo(x)]); at = Math.max(at, y); });
    if(at < hi) gaps.push([minTo(at), hi >= 1440 ? "23:59" : minTo(hi)]);
    if(gaps.length) dr.off[d] = gaps;
  });
}
function qEdit(fn){
  const dr = draftInit(), by = {};
  WEEK.forEach(d => { by[d] = freeOf(dr, d).map(r => r.slice()); });
  fn(by, dr);
  qWrite(dr, by);
  keepScroll(renderMain);
}
function qTap(kind, v){
  if(kind === "cell"){
    const [d, i] = v.split("|"), b = QB[+i], on = qState(draftInit(), d, b) !== "fr";
    qEdit(by => { by[d] = on ? segsAdd(by[d], b[0], b[1]) : segsCut(by[d], b[0], b[1]); });
  }else if(kind === "day"){
    const dr = draftInit(), any = QB.some(b => qState(dr, v, b) !== "no");
    qEdit(by => { by[v] = any ? [] : QB.reduce((s, b) => segsAdd(s, b[0], b[1]), by[v]); });
  }else if(kind === "col"){
    const dr = draftInit(), b = QB[+v], days = WEEK.filter(d => (dr.off || {})[d] !== "all"), use = days.length ? days : WEEK;
    const allOn = use.every(d => qState(dr, d, b) === "fr");
    qEdit(by => { use.forEach(d => { by[d] = allOn ? segsCut(by[d], b[0], b[1]) : segsAdd(by[d], b[0], b[1]); }); });
  }else if(kind === "pre"){
    const pr = QPRE[+v], dr = draftInit(), days = WEEK.filter(d => (dr.off || {})[d] !== "all" && freeOf(dr, d).length), use = days.length ? days : WEEK;
    qEdit(by => { WEEK.forEach(d => { by[d] = use.indexOf(d) >= 0 ? [[pr[1], pr[2]]] : []; }); });
  }
}
function quickHtml(dr){
  const head = '<span class="qx"></span>' + QB.map((b, i) => `<button class="qh" data-t="qcol" data-v="${i}" aria-label="${e(b[2] + " " + (b[3] || (i === 2 ? "noon" : "")))} on every day"><b>${e(b[2])}</b><small>${e(b[3] || "noon")}</small></button>`).join("");
  const rows = WEEK.map(d => `<button class="qd${(dr.off || {})[d] === "all" ? " off" : ""}" data-t="qday" data-v="${d}" aria-label="${DAYNAME[d]}: change the whole day">${d.slice(0, 2)}</button>` +
    QB.map((b, i) => { const st = qState(dr, d, b);
      return `<button class="qc ${st}" data-t="qcell" data-v="${d}|${i}" aria-pressed="${st === "fr"}" aria-label="${DAYNAME[d]} ${e(b[2])} ${e(b[3])}: ${st === "fr" ? "free" : st === "pt" ? "partly free" : "not free"}">${qClass(d, b) ? '<i aria-hidden="true"></i>' : ""}</button>`; }).join("")).join("");
  return `<div class="panel qp"><span class="k">Quick · tap when you are free</span>
      <div class="qpre">${QPRE.map((p, i) => `<button data-t="qpre" data-v="${i}">${e(p[0])}<small>${e(p[3])}</small></button>`).join("")}</div>
      <div class="qg" role="group" aria-label="Free time, two-hour boxes">${head}${rows}</div>
      <div class="legend"><span><i style="background:rgba(52,211,153,.62)"></i>Free</span><span><i class="qlp"></i>Partly</span><span><i style="background:var(--v-gold-hi);border-radius:50%;width:7px;height:7px"></i>Your class</span></div>
      <div class="hint">Tap a box to switch it, a day to switch the whole day, a time at the top for every day.</div></div>`;
}
(function(){
  if(document.getElementById("qCss")) return;
  const st = document.createElement("style"); st.id = "qCss";
  st.textContent = `
.qp .qpre{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:6px 0 12px}
.qp .qpre button{display:flex;flex-direction:column;align-items:center;gap:1px;padding:8px 2px;border-radius:12px;border:1px solid var(--v-line-2);
  color:var(--v-text);font-size:12.5px;font-weight:800;line-height:1.15;background:rgba(4,7,6,.35)}
.qp .qpre button small{font-size:9.5px;font-weight:600;color:var(--v-faint)}
.qg{display:grid;grid-template-columns:30px repeat(8,minmax(0,1fr));gap:4px;align-items:stretch}
.qg .qx{display:block}
.qg .qh{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding:0 0 3px;line-height:1.05;color:var(--v-dim);border-radius:8px}
.qg .qh b{font-size:10px;font-weight:800;white-space:nowrap}
.qg .qh small{font-size:8.5px;font-weight:700;color:var(--v-faint)}
.qg .qd{font-size:11.5px;font-weight:800;color:var(--v-text);border-radius:8px;text-align:left;padding-left:2px}
.qg .qd.off{color:var(--v-faint);text-decoration:line-through}
.qg .qc{position:relative;height:34px;border-radius:9px;border:1px dashed rgba(238,245,241,.14);background:rgba(238,245,241,.03);
  transition:background .2s,border-color .2s,transform .15s}
.qg .qc.fr{background:rgba(52,211,153,.62);border:1px solid rgba(52,211,153,.75)}
.qg .qc.pt{background:linear-gradient(135deg,rgba(52,211,153,.55) 0 50%,rgba(238,245,241,.04) 50% 100%);border:1px solid rgba(52,211,153,.45)}
.qg .qc i{position:absolute;left:50%;top:50%;width:7px;height:7px;margin:-3.5px 0 0 -3.5px;border-radius:50%;background:var(--v-gold-hi);box-shadow:0 0 0 2px rgba(4,7,6,.5)}
.qp .legend .qlp{background:linear-gradient(135deg,rgba(52,211,153,.6) 0 50%,rgba(238,245,241,.1) 50% 100%)}
details.fine{padding:0;overflow:hidden}
details.fine > summary{list-style:none;cursor:pointer;padding:14px 15px;display:flex;align-items:center;justify-content:space-between;font-size:13.5px;font-weight:800}
details.fine > summary::-webkit-details-marker{display:none}
details.fine > summary small{display:block;font-weight:600;font-size:12px;color:var(--v-faint)}
details.fine > summary::after{content:"▾";color:var(--v-faint);transition:transform .25s}
details.fine[open] > summary::after{transform:rotate(180deg)}
details.fine .fine-in{padding:0 12px 4px}
details.fine .fine-in .panel{background:rgba(4,7,6,.25)}`;
  document.head.appendChild(st);
})();
function timeHtml(){
  const dr = draftInit(), saved = T.me.avail;
  const T0 = 4 * 60, T1 = 24 * 60, pc = m => ((Math.max(T0, Math.min(T1, m)) - T0) / (T1 - T0) * 100).toFixed(2);
  let free = 0, daysOn = 0;
  const week = WEEK.map(d => {
    const fr = freeOf(dr, d), cl = classesOn(d), off = (dr.off || {})[d] === "all";
    fr.forEach(x => free += x[1] - x[0]); if(fr.length) daysOn++;
    return `<div class="wk"><b>${d}</b><div class="bar">${fr.map(x => `<i class="fr" style="left:${pc(x[0])}%;width:${(pc(x[1]) - pc(x[0])).toFixed(2)}%"></i>`).join("")}${cl.map(c => `<i class="cl" style="left:${pc(c.s)}%;width:${Math.max(.8, pc(c.e) - pc(c.s)).toFixed(2)}%"></i>`).join("")}</div>
      <small>${off ? '<span class="offt">Day off</span>' : fr.length ? fr.map(x => formatTime(minTo(x[0])) + "–" + formatTime(minTo(x[1]))).join(", ") : "Not free"}</small></div>`;
  }).join("");
  const changed = dr.fresh || JSON.stringify(cleanDraft(dr)) !== JSON.stringify(saved ? cleanDraft(Object.assign({ off: {} }, saved, { hours: saved.hours || dr.hours })) : null);
  const busy = busyList(dr), dayOpts = sel => WEEK.filter(d => (dr.off || {})[d] !== "all").map(d => `<option value="${d}" ${d === sel ? "selected" : ""}>${DAYNAME[d]}</option>`).join("");
  return `<h2 class="h">My free time <small>${saved ? "saved " + e(ago(saved.updatedAt)) : "not set yet"}</small></h2>
    <p class="dim" style="font-size:13px;margin:-4px 0 12px">When you can take <b>new</b> classes, in academy time (IST). Tap the boxes below — exact times are under Fine-tune.</p>
    <div class="av-sum"><div><b>${Math.round(free / 6) / 10}</b><small>free hrs / week</small></div><div><b>${daysOn}</b><small>days free</small></div><div><b>${plans().length}</b><small>current students</small></div></div>

    ${quickHtml(dr)}

    <details class="panel fine"${T.fineOpen ? " open" : ""}><summary><span>Fine-tune<small>Exact times — usual hours, days off, times you are not free</small></span></summary><div class="fine-in">
    <div class="panel"><span class="k">1 · My usual hours</span>
      <div class="range"><select data-hr="0" aria-label="From">${timeOpts(dr.hours[0])}</select><span class="dim">to</span><select data-hr="1" aria-label="To">${timeOpts(dr.hours[1])}</select></div>
      ${toMin(dr.hours[1]) <= toMin(dr.hours[0]) ? '<div class="range-warn">The end time is before the start.</div>' : '<div class="hint">The same on every day. Your classes inside these hours are already taken.</div>'}</div>

    <div class="panel"><span class="k">2 · Days off</span>
      <div class="dchips">${WEEK.map(d => `<button class="${(dr.off || {})[d] === "all" ? "on" : ""}" data-t="doff" data-v="${d}">${d}</button>`).join("")}</div>
      <div class="hint">Tap a day you never take new classes.</div></div>

    <div class="panel"><span class="k">3 · Not free at some times</span>
      ${busy.map(b => `<div class="range bz"><select data-bz="${b.d}|${b.i}|d" aria-label="Day">${dayOpts(b.d)}</select>
          <select data-bz="${b.d}|${b.i}|0" aria-label="From">${timeOpts(b.r[0])}</select><select data-bz="${b.d}|${b.i}|1" aria-label="To">${timeOpts(b.r[1])}</select>
          <button class="x" data-t="bzdel" data-v="${b.d}|${b.i}" aria-label="Remove">${ic("x")}</button></div>`).join("") || '<div class="hint" style="margin:0 0 4px">None — free for all of the usual hours.</div>'}
      <button class="lnk" data-t="bzadd" style="margin-top:8px">+ Add a time I'm not free</button></div>
    </div></details>

    <div class="panel"><span class="k">This is what the office sees</span>
      <div class="week">${week}</div>
      <div class="legend"><span><i style="background:rgba(52,211,153,.6)"></i>Free</span><span><i style="background:var(--v-gold-hi)"></i>Your classes</span><span><i style="border:1px dashed var(--v-faint)"></i>Not free</span></div></div>

    <div class="panel"><label class="day-h" style="cursor:pointer"><b>Taking new students</b><input type="checkbox" class="tog" data-opt="newStudents" ${dr.newStudents ? "checked" : ""}></label>
      <div class="field" style="margin:12px 0 0"><label>Most new classes per day</label><select data-opt="maxNew"><option value="">No limit</option>${[1,2,3,4,5,6].map(n => `<option ${String(dr.maxNew) === String(n) ? "selected" : ""}>${n}</option>`).join("")}</select></div>
      <div class="field" style="margin:12px 0 0"><label>Note for the office <span style="text-transform:none;letter-spacing:0;font-weight:500">(optional)</span></label><textarea data-opt="note" maxlength="300" placeholder="e.g. Only girls' classes in the evening">${e(dr.note)}</textarea></div></div>
    <div class="savebar"><button class="btn pri block" data-t="availsave" ${changed ? "" : "disabled"}>${changed ? "Save & tell the office" : "Saved"}</button></div>`;
}

/* =================================================================
   EVENTS
   ================================================================= */
function keepScroll(fn){ const y = window.scrollY; fn(); window.scrollTo(0, y); }
/* v13: "Fine-tune" stays open or closed as the teacher left it */
document.addEventListener("toggle", ev => { const d = ev.target; if(d && d.classList && d.classList.contains("fine")) T.fineOpen = d.open; }, true);
document.addEventListener("click", async function(ev){
  const el = ev.target.closest("[data-t]"); if(!el) return;
  const a = el.dataset.t, v = el.dataset.v;
  if(a === "tologin") return openLink();
  if(a === "chats"){ if(window.MQChat3){ loadChatOn(); MQChat3.openInbox(); } return; }
  if(a === "quran"){ tqOpen(); return; }
  if(a === "tab"){ const order = ["today", "students", "notices", "tools", "time"]; if(v !== T.tab) T.tabDir = order.indexOf(v) > order.indexOf(T.tab) ? 1 : -1;
    T.tab = v; T.draft = null; renderMain(); window.scrollTo(0, 0); if(v !== "time" && v !== "tools") load(); }
  else if(a === "plan") openPlan(el.dataset.id);
  else if(a === "cover") openCover(el.dataset.id);
  else if(a === "batch") openBatch(el.dataset.id, el.dataset.d || "");
  else if(a === "nref") openRef(el.dataset.k, el.dataset.id, el.dataset.d);
  else if(a === "bclose"){ if(T.bv && bvDirty(T.bv) && !window.confirm("Leave without saving the attendance?")) return; T.bv = null; renderBatchView(); }
  else if(a === "bday"){ if(T.bv && v !== T.bv.date){ if(bvDirty(T.bv) && !window.confirm("Leave without saving the attendance?")) return; T.bv.date = v; T.bv.cls = true; loadBv(); } }
  else if(a === "bm"){ const B = T.bv; if(!B || !B.day) return; const sid = el.dataset.s; B.marks[sid] = B.marks[sid] === v ? "" : v; B.confirm = false; renderBatchView(); }
  else if(a === "ball"){ const B = T.bv; if(!B || !B.day) return; (B.day.roster || []).forEach(x => { if(!x.paused) B.marks[x.id] = "P"; }); B.confirm = false; renderBatchView(); }
  else if(a === "bsave") bvSave();
  else if(a === "binv"){ if(T.bv){ T.bv.inv = !T.bv.inv; T.bv.invDate = T.bv.invDate || ""; renderBatchView(); } }
  else if(a === "binvd"){ if(T.bv){ T.bv.invDate = v; renderBatchView(); } }
  else if(a === "binvgo") bSendInvite(v);
  else if(a === "bchat"){ if(window.MQChat3 && T.bv) MQChat3.open("batch", T.bv.id); }
  else if(a === "bmon"){ if(T.bv){ const [y, mo] = T.bv.calM.split("-").map(Number), dt = new Date(y, mo - 1 + (+v), 1); T.bv.calM = dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0"); T.bv.cal = null; renderBatchView(); loadBcal(); } }
  else if(a === "bcal"){ bCalTap(v); }
  else if(a === "coverclose"){ T.cover = null; if(T.cchat){ try{ T.cchat.destroy(); }catch(e){} T.cchat = null; } const b = document.getElementById("cs"); if(b) sheetOut(b); keepScroll(renderMain); }
  else if(a === "ctab"){ T.ctab = el.dataset.v; renderCover(); }
  else if(a === "covdone") coverTick(false);
  else if(a === "covundo") coverTick(true);
  else if(a === "close"){ if(T.chat){ T.chat.destroy(); T.chat = null; } T.plan = null; T.menu = false; const b = document.getElementById("ss"); if(b) sheetOut(b); loadUnread(); if(T.month !== curMonth()){ T.month = curMonth(); load(); } }
  else if(a === "stab"){ const order = Array.from(document.querySelectorAll("#ss .stabs button")).map(b => b.dataset.v);
    T.stabDir = order.indexOf(v) >= order.indexOf(T.stab) ? 1 : -1; T.inkFrom = inkRect(); T.stab = v; T.menu = false; renderStudent(); }
  else if(a === "smon"){ const m = shiftMonth(T.month, +v); if(m > curMonth()) return; T.month = m; await load(m); renderStudent(); }
  else if(a === "invmenu"){ T.menu = !T.menu; renderStudent(); }
  else if(a === "invdate"){ T.invDate = v; renderStudent(); }
  else if(a === "invite"){
    const p = planOf(T.plan); T.menu = false; renderStudent(); if(!p || !p.sheet) return;
    const ds = invDate(p), text = inviteText(p, ds);
    if((v === "wa" || v === "both") && CFG.waInvite) window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank", "noopener");
    if(v === "chat" || v === "both"){ const ok = await chatInvite(p, ds); if(ok && v === "chat"){ T.stab = "chat"; renderStudent(); } }
    if(v === "copy") navigator.clipboard.writeText(text).then(() => toast("Invite copied"), () => toast("Could not copy"));
  }
  else if(a === "me"){ T.profile = true; renderMain(); }
  else if(a === "profclose"){ T.profile = false; renderMain(); }
  else if(a === "signout"){ teacherLogout(T.session); writeSession(""); T.me = null; T.profile = false; try{ if(adminHere()) sessionStorage.setItem(AKEY, "1"); }catch(x){} openLink(); }
  else if(a === "update"){
    const ta = document.getElementById("upd"), body = (ta.value || "").trim(); if(!body) return;
    el.disabled = true; const out = await teacherPost(T.session, { action: "update", body }); el.disabled = false;
    if(out && out.result === "success"){ T.me.notes = out.notes; renderMain(); window.scrollTo(0, document.body.scrollHeight); toast("Sent to the office"); } else toast("Could not send");
  }
  else if(a === "leaveopen"){ const t1 = addDaysISO(today(), 1); T.leave = { mode: "full", from: t1, to: t1, reason: "", note: "", plans: [] }; renderMain(); }
  else if(a === "leaveclose"){ T.leave = null; renderMain(); }
  else if(a === "lvmode"){ T.leave.mode = v; renderMain(); }
  else if(a === "leavesend") sendLeave();
  else if(a === "qcell") qTap("cell", v);
  else if(a === "qday") qTap("day", v);
  else if(a === "qcol") qTap("col", v);
  else if(a === "qpre") qTap("pre", v);
  else if(a === "doff"){ const dr = draftInit(); dr.fresh = false; if(dr.off[v] === "all") delete dr.off[v]; else dr.off[v] = "all"; keepScroll(renderMain); }
  else if(a === "bzadd"){ const dr = draftInit(); const d = WEEK.find(x => dr.off[x] !== "all") || "Mon"; const s0 = Math.max(toMin(dr.hours[0]) || 360, 12 * 60);
    if(!Array.isArray(dr.off[d])) dr.off[d] = []; dr.off[d].push([minTo(s0), minTo(Math.min(s0 + 120, 23 * 60 + 30))]); keepScroll(renderMain); }
  else if(a === "bzdel"){ const [d, i] = v.split("|"); const dr = draftInit(); (dr.off[d] || []).splice(+i, 1); if(Array.isArray(dr.off[d]) && !dr.off[d].length) delete dr.off[d]; keepScroll(renderMain); }
  else if(a === "availsave"){
    el.disabled = true;
    const out = await teacherPost(T.session, { action: "avail", avail: cleanDraft(draftInit()) });
    if(out && out.result === "success"){ T.me.avail = out.avail; T.me.notes = out.notes || T.me.notes; T.draft = null; keepScroll(renderMain); toast("Saved — the office can see it"); }
    else { el.disabled = false; toast("Could not save"); }
  }
});
document.addEventListener("change", function(ev){
  const el = ev.target;
  if(el.dataset.hr !== undefined){ const dr = draftInit(); dr.fresh = false; dr.hours[+el.dataset.hr] = el.value; keepScroll(renderMain); }
  if(el.dataset.bz){ const [d, i, k] = el.dataset.bz.split("|"); const dr = draftInit(), r = dr.off[d][+i];
    if(k === "d"){ dr.off[d].splice(+i, 1); if(!dr.off[d].length) delete dr.off[d]; if(!Array.isArray(dr.off[el.value])) dr.off[el.value] = []; dr.off[el.value].push(r); }
    else r[+k] = el.value;
    keepScroll(renderMain); }
  if(el.dataset.opt){ const dr = draftInit(); dr[el.dataset.opt] = el.type === "checkbox" ? el.checked : el.value; if(el.dataset.opt !== "note") keepScroll(renderMain); else { const b = document.querySelector('[data-t="availsave"]'); if(b){ b.disabled = false; b.textContent = "Save & tell the office"; } } }
  if(T.leave && el.dataset.lv){ T.leave[el.dataset.lv] = el.value; if(el.dataset.lv === "from" && T.leave.to < el.value) T.leave.to = el.value; if(el.dataset.lv !== "note") renderMain(); }
  if(T.leave && el.dataset.lvr) T.leave.reason = el.dataset.lvr;
  if(T.leave && el.dataset.lvp){ const ps = T.leave.plans; if(el.checked) ps.push(el.dataset.lvp); else ps.splice(ps.indexOf(el.dataset.lvp), 1); renderMain(); }
});
document.addEventListener("input", function(ev){
  if(ev.target.dataset && ev.target.dataset.opt === "note"){ draftInit().note = ev.target.value; const b = document.querySelector('[data-t="availsave"]'); if(b){ b.disabled = false; b.textContent = "Save & tell the office"; } }
  if(ev.target.id === "upd"){ ev.target.style.height = "auto"; ev.target.style.height = Math.min(130, ev.target.scrollHeight) + "px"; }
});
setInterval(function(){ const c = document.getElementById("clk"); if(c) c.textContent = formatTime(minTo(istNowMinutes())); if(T.me && T.tab === "today" && !T.plan && !T.cover && !T.bv && !T.leave && !T.profile && document.activeElement === document.body) renderMain(); }, 30000);
window.addEventListener("pageshow", function(ev){ if(ev.persisted && T.session) load(); });

/* =================================================================
   BOOT — direct link first, then a saved sign-in, else the sign-in form
   ================================================================= */
(async function boot(){
  if(typeof mqConfigured === "function" && !mqConfigured()) return showState("Not configured", "This page is not connected to the academy yet.");
  T.month = curMonth();
  /* v26: the link stays in the address (it opens nothing by itself); another teacher's link starts afresh */
  const tp = (new URLSearchParams(location.search).get("tp") || "").trim();
  writeSession(readSession());
  if(tp){ let old = ""; try{ old = localStorage.getItem(LKEY) || ""; localStorage.setItem(LKEY, tp); }catch(x){} if(old !== tp) writeSession(""); }
  if(T.session) load(); else openLink();
})();
})();
/* v16 styles: the cover class's "Class done" */
(function(){
  if(document.getElementById("tv16css")) return;
  const st = document.createElement("style"); st.id = "tv16css";
  st.textContent = ".cvd{display:flex;align-items:center;gap:12px}.cvd .mid{flex:1;min-width:0}.cvd .mid b{display:block;font-size:14.5px}.cvd .mid small{display:block;font-size:12px;opacity:.7;margin-top:2px}" +
    ".cvd.ok{border-color:rgba(45,212,164,.45);background:rgba(45,212,164,.08)}" +
    ".cvd-i{flex:none;width:38px;height:38px;border-radius:50%;display:grid;place-items:center;font-size:18px;font-weight:800;color:#031b13;background:linear-gradient(135deg,#8ff0dd,#2dd4a4)}" +
    ".cvd-b{margin-top:4px}.btn.sm{min-height:34px;padding:0 12px;font-size:12.5px}" +
    "#cs .ss-top .tag{margin-left:auto;flex:none}";
  document.head.appendChild(st);
})();
/* v18 styles: sheets slide in and out, tab underline, tab pages slide, notices that open, the Hifz report set apart */
(function(){
  if(document.getElementById("tv18css")) return;
  const E = "cubic-bezier(.2,.85,.25,1)";
  const st = document.createElement("style"); st.id = "tv18css";
  st.textContent =
    ".ss{animation:tvSsIn .42s " + E + " both}" +
    "@keyframes tvSsIn{from{transform:translate3d(100%,0,0);opacity:.85}to{transform:none;opacity:1}}" +
    ".ss.out{animation:tvSsOut .3s cubic-bezier(.4,0,.9,.6) both;pointer-events:none}" +
    "@keyframes tvSsOut{to{transform:translate3d(55%,0,0);opacity:0}}" +
    ".ss.fresh .ss-top .mid,.ss.fresh .ss-top .av{animation:tvUp .5s .08s " + E + " both}" +
    "@keyframes tvUp{from{opacity:0;transform:translateY(-6px)}}" +
    ".stabs{position:relative}.stabs button{border-bottom-color:transparent !important;transition:color .25s}" +
    ".stabs .ink{position:absolute;left:0;bottom:-1px;height:2px;border-radius:2px;background:var(--v-em);pointer-events:none;" +
      "transition:transform .36s cubic-bezier(.3,.9,.3,1),width .36s cubic-bezier(.3,.9,.3,1)}" +
    ".sbody.sw-r>*{animation:tvSwR .34s " + E + " both}.sbody.sw-l>*{animation:tvSwL .34s " + E + " both}" +
    ".sbody.sw-r>*:nth-child(2),.sbody.sw-l>*:nth-child(2){animation-delay:.03s}" +
    ".sbody.sw-r>*:nth-child(3),.sbody.sw-l>*:nth-child(3){animation-delay:.06s}" +
    ".sbody.sw-r>*:nth-child(n+4),.sbody.sw-l>*:nth-child(n+4){animation-delay:.09s}" +
    "main.tsw-r{animation:tvSwR .34s " + E + " both}main.tsw-l{animation:tvSwL .34s " + E + " both}" +
    "@keyframes tvSwR{from{opacity:0;transform:translate3d(22px,0,0)}}@keyframes tvSwL{from{opacity:0;transform:translate3d(-22px,0,0)}}" +
    ".msg.tap{cursor:pointer;transition:transform .15s,border-color .2s,background .2s;-webkit-tap-highlight-color:transparent}" +
    ".msg.tap:active{transform:scale(.98);background:rgba(201,169,97,.08)}" +
    ".msg .nopen{display:inline-flex;margin-top:7px;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:800;color:var(--v-gold-hi);" +
      "background:rgba(201,169,97,.1);border:1px solid var(--v-gold-line)}" +
    ".book.hzr{border-color:var(--v-gold-line);background:linear-gradient(135deg,rgba(201,169,97,.16),rgba(201,169,97,.04))}" +
    ".book.hzr .bk{background:linear-gradient(135deg,#e4c987,#b8954f);color:#1c1405;border-color:transparent}" +
    ".hzr-tag{flex:none;font-size:9.5px;font-weight:800;letter-spacing:.08em;padding:3px 7px;border-radius:999px;border:1px solid var(--v-gold-line);color:var(--v-gold-hi);margin-right:6px}" +
    "@media (prefers-reduced-motion:reduce){.ss,.ss.out,.sbody>*,main.tsw-r,main.tsw-l,.ss.fresh .ss-top .mid,.ss.fresh .ss-top .av{animation:none !important}.stabs .ink{transition:none}}";
  document.head.appendChild(st);
})();
