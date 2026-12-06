/* =================================================================
   ░░  ManzilulQuran — DEMO DATA FOR THE DEMO ADMIN CLASS SHEET  v1  ░░
   -----------------------------------------------------------------
   Demo admin only (portal/demo/classes/, prefix clsdemo_) and only when
   the page is opened with ?seed=1 — otherwise this file does nothing.
   Adds 10 teachers and 10 students, each student with a class, a class
   sheet, calendars and attendance marks, so every case can be tried:
   was due, due soon, ended (not renewed), renewed, just joined, no Meet
   link, details missing, no Hifz link, different courses, languages,
   class days, times and minutes.
   · uses the page's own calls: new_teacher, new_class, student_edit,
     createClass, createCalendar; marks go to clsdemo_att the way the
     attendance page saves them (a mark already there is kept)
   · dates count back from the day it runs; due day = joining day
   · safe to run again: a teacher or student with the same name is used,
     not made twice
   · phone numbers are 00000… and links are https://example.com/… —
     nothing reaches a real person
   · the students and teachers already in the demo are not touched
   PUBLISHED FILES ARE IMMUTABLE. Create demoseed.v2.js to change this.
   ================================================================= */
(function(){
"use strict";
if(window.MQ_SUPABASE_PREFIX !== "clsdemo_" || !/[?&]seed=1(&|$)/.test(location.search)) return;

const WK = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"], DOW = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const FULL = { Mon:"Monday", Tue:"Tuesday", Wed:"Wednesday", Thu:"Thursday", Fri:"Friday", Sat:"Saturday", Sun:"Sunday" };
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const pad = n => String(n).padStart(2, "0");
const today = () => (typeof istTodayISO === "function" ? istTodayISO() : new Date(Date.now() + 330 * 6e4).toISOString().slice(0, 10));
const addD = (ds, n) => { const d = new Date(ds + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const dim = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const nextMonth = (ds, day) => { let y = +ds.slice(0, 4), m = +ds.slice(5, 7) + 1; if(m > 12){ m = 1; y++; } return y + "-" + pad(m) + "-" + pad(Math.min(day, dim(y, m))); };
const span = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5) + 1;
const dowOf = ds => DOW[new Date(ds + "T00:00:00Z").getUTCDay()];
const offOf = days => WK.filter(d => days.indexOf(d) < 0).map(d => FULL[d]);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const norm = s => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");
const iso = v => String(v || "").slice(0, 10);
const ok = o => o && o.result === "success";
const errOf = o => (o && (o.error || o.message)) || "no answer";

/* ---------------- what is added ---------------- */
const TEACHERS = [
  { key: "t01", name: "Abdul Rahman Faizy",   gender: "Male",   langs: ["Malayalam", "Arabic"],            dob: "1985-03-12", place: "Malappuram", qual: "Hafiz · Faizy",              exp: "12" },
  { key: "t02", name: "Hafiza Sumayya",       gender: "Female", langs: ["Malayalam", "English"],           dob: "1994-07-21", place: "Kozhikode",  qual: "Hafiza · BA Arabic",         exp: "6" },
  { key: "t03", name: "Muhammed Rafi Saqafi", gender: "Male",   langs: ["Malayalam", "Arabic"],            dob: "1989-11-02", place: "Kasaragod",  qual: "Saqafi",                     exp: "9" },
  { key: "t04", name: "Fathima Shirin",       gender: "Female", langs: ["English", "Malayalam"],           dob: "1997-01-15", place: "Kannur",     qual: "Tajweed certificate · BSc", exp: "4" },
  { key: "t05", name: "Abdul Basith Hudawi",  gender: "Male",   langs: ["Malayalam", "Tamil"],             dob: "1991-05-30", place: "Palakkad",   qual: "Hudawi",                     exp: "8" },
  { key: "t06", name: "Aysha Nourin",         gender: "Female", langs: ["Malayalam"],                      dob: "1998-09-09", place: "Thrissur",   qual: "Afdal ul Ulama",             exp: "3" },
  { key: "t07", name: "Shamil Ahsani",        gender: "Male",   langs: ["English", "Urdu", "Malayalam"],   dob: "1993-12-19", place: "Bengaluru",  qual: "Ahsani · MA English",        exp: "5" },
  { key: "t08", name: "Haseena Beevi",        gender: "Female", langs: ["Malayalam", "Kannada"],           dob: "1987-04-04", place: "Mangaluru",  qual: "Tajweed teacher training",   exp: "10" },
  { key: "t09", name: "Anas Wafy",            gender: "Male",   langs: ["Malayalam", "English", "Arabic"], dob: "1995-08-25", place: "Ernakulam",  qual: "Wafy · Hafiz",               exp: "6" },
  { key: "t10", name: "Rukhiya Thasni",       gender: "Female", langs: ["Tamil", "Malayalam"],             dob: "1996-02-11", place: "Coimbatore", qual: "Alimah",                     exp: "4" }
];
TEACHERS.forEach((t, i) => { t.wa = "00000100" + pad(i + 1); });
/* join: days before today · cals: one entry per paid month, the last one [_, its length in days] · link: a Meet link or none */
const STUDENTS = [
  { key: "s01", name: "Adil Muhammed",   kind: "hifz",    lang: "Malayalam", days: ["Mon","Tue","Wed","Thu","Fri","Sat"], time: "05:30", dur: 50, join: 34, t: "t01", cals: [[0, 36]], link: true, case: "was due",
    dob: "2013-04-18", fields: { guardian: "Muhammed Ali", gender: "Male", email: "adil.demo@example.com", address: "Demo address, Malappuram" } },
  { key: "s02", name: "Hana Fathima",    kind: "base",    lang: "English",   days: ["Mon","Wed","Fri"], time: "17:45", dur: 40, join: 26, t: "t04", cals: [[0, 36]], link: true, case: "due soon · 2 details missing",
    dob: "2015-09-02", fields: { guardian: "Faisal K", gender: "Female" } },
  { key: "s03", name: "Rayyan Ahmed",    kind: "madrasa", lang: "Malayalam", days: ["Tue","Thu","Sat"], time: "19:00", dur: 45, join: 16, t: "t03", cals: [[0, 36]], link: true, case: "running",
    dob: "2012-01-27", fields: { guardian: "Ahmed Kutty", gender: "Male", email: "rayyan.demo@example.com", address: "Demo address, Kasaragod" } },
  { key: "s04", name: "Ayesha Nihal",    kind: "tarteel", lang: "Malayalam", days: ["Mon","Tue","Wed","Thu","Fri"], time: "06:15", dur: 30, join: 39, t: "t06", cals: [[0, 36]], link: true, case: "ended, not renewed",
    dob: "2011-06-30", fields: { guardian: "Nihal P", gender: "Female", email: "ayesha.demo@example.com", address: "Demo address, Thrissur" } },
  { key: "s05", name: "Zayan Ali",       kind: "adv",     lang: "Tamil",     days: ["Mon","Tue","Wed","Thu"], time: "20:15", dur: 45, join: 5, t: "t05", cals: [[0, 36]], link: true, case: "new this month",
    dob: "2010-12-05", fields: { guardian: "Ali Hassan", gender: "Male", email: "zayan.demo@example.com", address: "Demo address, Palakkad" } },
  { key: "s06", name: "Maryam Safa",     kind: "hifz",    lang: "Malayalam", days: ["Mon","Tue","Wed","Thu","Fri","Sat"], time: "16:30", dur: 60, join: 52, t: "t02", cals: [[0, 31], [31, 36]], link: true, hifz: true, case: "renewed once",
    dob: "2014-03-14", fields: { guardian: "Safa Rahman", gender: "Female", email: "maryam.demo@example.com", address: "Demo address, Kozhikode" } },
  { key: "s07", name: "Irfan Rashid",    kind: "base",    lang: "Urdu",      days: ["Sat","Sun"], time: "10:00", dur: 45, join: 1, t: "t07", cals: [[0, 36]], link: true, case: "joined yesterday",
    dob: "2016-08-08", fields: { guardian: "Rashid Khan", gender: "Male", email: "irfan.demo@example.com", address: "Demo address, Bengaluru" } },
  { key: "s08", name: "Nusaiba Thahira", kind: "madrasa", lang: "Kannada",   days: ["Mon","Wed","Fri"], time: "21:00", dur: 40, join: 11, t: "t08", cals: [[0, 36]], link: true, case: "details missing",
    dob: "", fields: {} },
  { key: "s09", name: "Faiz Hameed",     kind: "hifz",    lang: "English",   days: ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"], time: "07:00", dur: 45, join: 3, t: "t09", cals: [[0, 36]], link: true, case: "every day",
    dob: "2012-10-21", fields: { guardian: "Abdul Hameed", gender: "Male", email: "faiz.demo@example.com", address: "Demo address, Ernakulam" } },
  { key: "s10", name: "Sana Parvin",     kind: "tarteel", lang: "Tamil",     days: ["Tue","Thu"], time: "14:00", dur: 30, join: 24, t: "t10", cals: [], link: false, case: "no Meet link, no calendar",
    dob: "2013-05-25", fields: { guardian: "Parvin S", gender: "Female", email: "sana.demo@example.com", address: "Demo address, Coimbatore" } }
];
STUDENTS.forEach((s, i) => { s.wa = "00000200" + pad(i + 1); });
const FALLBACK = { hifz: "Hifzul Qur'an", base: "Tarteel Base", adv: "Tarteel Advanced", madrasa: "Madrasa Individual", tarteel: "Tartheel" };

/* ---------------- the course name the class sheet already uses ---------------- */
function courseFor(kind){
  const list = (typeof courses !== "undefined" ? courses : []).filter(c => c && c.name && c.active !== false).map(c => String(c.name));
  const has = rx => list.filter(n => rx.test(n));
  const pick = {
    hifz:    () => has(/hifz|hifdh/i)[0],
    base:    () => has(/base/i).find(n => /tart?h?eel/i.test(n)),
    adv:     () => has(/advanced/i).find(n => /tart?h?eel/i.test(n)),
    madrasa: () => has(/madras+a/i).find(n => /indiv/i.test(n)) || has(/madras+a/i).find(n => !/batch/i.test(n)),
    tarteel: () => has(/tart?h?eel/i).find(n => !/base|advanced/i.test(n))
  }[kind];
  return (pick && pick()) || FALLBACK[kind];
}
async function ensureCourse(name){
  const all = typeof courses !== "undefined" ? courses : [];
  if(all.some(c => c.name === name && c.active !== false)) return;
  const off = all.find(c => c.name === name);
  const out = await saveCourseApi({ courseId: off ? off.courseId : "", name: name, subjects: off ? (off.subjects || []) : [], active: true }).catch(() => null);
  if(ok(out) && typeof loadCourses === "function") await loadCourses();
}

/* ---------------- attendance marks, the way the attendance page saves them ---------------- */
function markRec(planId, studentId, teacherId, ds, k, dur){
  const st = { P: "Completed", A: "Student Absent", L: "Student Leave", T: "Teacher Absent" }[k];
  return { id: planId + "-" + ds.replace(/-/g, ""), date: ds, planId: planId, studentId: studentId, teacherId: teacherId || "",
    status: st, activity: "", mark: k, takenBy: "", mins: "", informed: "", informedBefore: "", makeup: "", leaveUntil: "",
    portion: "", result: "", tags: [], notes: "", duration: k === "T" ? 0 : dur,
    markedBy: "Demo data", markedAt: new Date().toISOString(), via: "class-sheet" };
}
function marksFor(s, ids, ranges){
  const out = [], end = addD(today(), -1);
  let n = 0;
  ranges.forEach(([a, b]) => {
    for(let d = a; d <= b && d <= end; d = addD(d, 1)){
      if(s.days.indexOf(dowOf(d)) < 0) continue;
      n++;
      const k = n % 11 === 6 ? "A" : n % 17 === 9 ? "L" : n % 23 === 14 ? "T" : "P";
      out.push(markRec(ids.planId, ids.studentId, ids.teacherId, d, k, s.dur));
    }
  });
  return out;
}
async function saveMarks(rows){
  if(!rows.length) return 0;
  const token = await mqAdminToken(false); if(!token) throw new Error("Signed out — sign in again");
  for(let i = 0; i < rows.length; i += 100){
    const r = await fetch(mqSbUrl() + "/rest/v1/clsdemo_att?on_conflict=id", { method: "POST",
      headers: { apikey: mqSbKey(), Authorization: "Bearer " + token, "Content-Type": "application/json", Prefer: "resolution=ignore-duplicates,return=minimal" },
      body: JSON.stringify(rows.slice(i, i + 100).map(rec => ({ id: rec.id, data: rec, deleted: false }))) });
    if(!r.ok){ let m = ""; try{ const j = await r.json(); m = j.message || ""; }catch(x){} throw new Error("Attendance not saved (" + r.status + (m ? ": " + m : "") + ")"); }
  }
  return rows.length;
}

/* ---------------- the run ---------------- */
const UI = { box: null, busy: false };
function line(txt, cls){ const l = document.createElement("li"); if(cls) l.className = cls; l.textContent = txt; UI.list.appendChild(l); l.scrollIntoView({ block: "nearest" }); return l; }
async function run(){
  if(UI.busy) return;
  const A = window.TA_API; if(!A || !A.TA || !A.TA.loaded){ line("The class sheet is still loading — wait a moment and press again.", "bad"); return; }
  UI.busy = true; UI.go.disabled = true; UI.go.textContent = "Adding…"; UI.list.innerHTML = "";
  const TA = A.TA, t0 = today();
  let fails = 0;
  try{
    line("Reading what is there…");
    await A.reloadAs(); if(typeof loadClasses === "function") await loadClasses();

    /* 1 · teachers */
    for(const t of TEACHERS){
      const had = (TA.teachers || []).find(x => norm(x.name) === norm(t.name));
      if(had){ t.id = had.id; line("Teacher " + t.name + " · already there (" + had.id + ")", "ok"); continue; }
      const out = await mqAdminFn("new_teacher", { reqId: "demoseed1-" + t.key, name: t.name, whatsapp: t.wa, whatsappCC: "91", email: "", gender: t.gender,
        languages: t.langs, notes: "Demo data", confirmNew: true, dob: t.dob, place: t.place, qualification: t.qual, experience: t.exp, address: "Demo address, " + t.place }).catch(e => ({ result: "error", error: String(e && e.message || e) }));
      if(ok(out)){ t.id = out.teacherId; line("Teacher " + t.name + " · " + t.id, "ok"); }
      else { fails++; line("Teacher " + t.name + " — " + errOf(out), "bad"); }
    }
    await A.reloadAs();

    /* 2 · students, each with a class, a class sheet, calendars and marks */
    for(const s of STUDENTS){
      const tch = TEACHERS.find(x => x.key === s.t), teacherId = (tch && tch.id) || "";
      const course = courseFor(s.kind), join = addD(t0, -s.join), dueDay = +join.slice(8, 10);
      const head = s.name + " · " + course + " · " + s.case;
      try{
        /* the student and the class */
        let st = Object.values(TA.students || {}).find(x => !x.deleted && norm(x.name) === norm(s.name));
        let pl = st && (TA.plans || []).find(p => p.studentId === st.id && norm(p.course) === norm(course));
        if(!pl){
          await ensureCourse(course);
          const out = await mqAdminFn("new_class", { reqId: "demoseed1-" + s.key,
            student: st ? { id: st.id } : { name: s.name, whatsapp: s.wa, whatsappCC: "91", dob: s.dob },
            plan: { teacherId: teacherId, course: course, language: s.lang, days: s.days, time: s.time, duration: s.dur, startDate: join, noMeet: !s.link } });
          if(!ok(out)) throw new Error("class: " + errOf(out));
          pl = { id: out.planId, studentId: out.studentId, teacherId: teacherId };
          st = st || { id: out.studentId };
        }
        const ids = { planId: pl.id, studentId: st.id, teacherId: pl.teacherId || teacherId };
        if(Object.keys(s.fields).length){
          const out = await mqAdminFn("student_edit", { studentId: st.id, fields: s.fields }).catch(e => ({ result: "error", error: String(e && e.message || e) }));
          if(!ok(out)) throw new Error("details: " + errOf(out));
        }
        /* the class sheet */
        let c = A.sheetsOf(String(st.id).toUpperCase()).find(x => norm(x["Course"]) === norm(course) && (x["Status"] || "Active") === "Active");
        if(!c){
          const out = await saveClass({ studentName: s.name, studentId: st.id, course: course, mqId: st.id, classTime: s.time, subjects: [], joinDate: join,
            whatsapp: "", phone: A.studentPhone({ whatsapp: s.wa, whatsappCC: "91" }), status: "Active", studyMaterial: "", hifzLink: s.hifz ? "https://example.com/hifz/" + s.key : "" }).catch(e => ({ result: "error", error: String(e && e.message || e) }));
          if(!ok(out)) throw new Error("class sheet: " + errOf(out));
          await loadClasses();
          c = classes.find(x => x["Share Token"] === out.token) || (out.classId && classes.find(x => x["Class ID"] === out.classId));
          if(!c) throw new Error("class sheet made but not read back — reload and run again");
        }
        /* calendars: from the joining day, the next one on the due day */
        const ranges = [];
        if(s.link && s.cals.length){
          const have = await fetchClassAdmin(c["Class ID"]).catch(() => null);
          const cals = (have && have.calendars) || [];
          /* each paid month runs to the day before the next due day; the last one is the class's own length */
          let start = join;
          for(let i = 0; i < s.cals.length; i++){
            if(i > 0) start = nextMonth(start, dueDay);
            const len = i < s.cals.length - 1 ? span(start, addD(nextMonth(start, dueDay), -1)) : s.cals[i][1];
            ranges.push([start, addD(start, len - 1)]);
            if(cals.some(k => iso(k.startDate) === start)) continue;
            const out = await saveCalendarApi({ action: "createCalendar", classId: c["Class ID"], name: MONTHS[+start.slice(5, 7) - 1] + " Session", startDate: start, days: len,
              weeklyOff: offOf(s.days), links: ["https://example.com/meet/" + s.key], active: true, position: "end", relativeTo: "" }).catch(e => ({ result: "error", error: String(e && e.message || e) }));
            if(!ok(out)) throw new Error("calendar: " + errOf(out));
          }
        }
        /* attendance up to yesterday, inside the calendars */
        const n = await saveMarks(marksFor(s, ids, ranges));
        line(head + " · " + st.id + (n ? " · " + n + " mark" + (n === 1 ? "" : "s") : ""), "ok");
      }catch(x){ fails++; line(head + " — " + (x && x.message || x), "bad"); }
    }
    line("Bringing the lists up to date…");
    await A.reloadAs(); await loadClasses();
    if(A.attQuiet) A.attQuiet("refresh");
    line(fails ? fails + " did not go through — press again to retry them (the rest stays as it is)." : "Done. Close this and try the students and teachers.", fails ? "bad" : "ok");
  }catch(x){ line(String(x && x.message || x), "bad"); }
  UI.busy = false; UI.go.disabled = false; UI.go.textContent = fails ? "Try again" : "Run again";
}

/* ---------------- the window ---------------- */
function open(){
  const css = document.createElement("style");
  css.textContent = `.dsd-dim{position:fixed;inset:0;z-index:4000;background:rgba(0,0,0,.72);display:flex;align-items:flex-end;justify-content:center}
.dsd{width:min(560px,100%);max-height:88vh;display:flex;flex-direction:column;gap:12px;padding:18px 16px calc(16px + env(safe-area-inset-bottom));border-radius:22px 22px 0 0;
  background:linear-gradient(165deg,#0f4a37,#04231a);color:#faf6ee;border:1px solid rgba(201,169,110,.3);font:14px/1.45 Manrope,system-ui,sans-serif;animation:dsdUp .32s cubic-bezier(.2,.8,.2,1)}
@media (min-width:700px){.dsd-dim{align-items:center}.dsd{border-radius:22px}}
@keyframes dsdUp{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}
.dsd h2{margin:0;font:600 22px/1.2 'Cormorant Garamond',serif}.dsd p{margin:0;color:rgba(250,246,238,.72)}
.dsd ul{margin:0;padding:0;list-style:none;overflow:auto;flex:1;min-height:0;display:flex;flex-direction:column;gap:6px}
.dsd li{padding:8px 10px;border-radius:10px;background:rgba(3,27,19,.55);border:1px solid rgba(201,169,110,.14);font-size:13px}
.dsd li.ok::before{content:"✓ ";color:#2dd4a4}.dsd li.bad{border-color:rgba(255,120,120,.45);color:#ffc9c9}
.dsd .row{display:flex;gap:10px;justify-content:flex-end}
.dsd button{min-height:44px;padding:0 18px;border-radius:999px;border:1px solid rgba(201,169,110,.4);background:transparent;color:#faf6ee;font:600 14px Manrope,system-ui,sans-serif}
.dsd button.go{background:linear-gradient(135deg,#e4c987,#c9a961);color:#031b13;border:0}.dsd button:disabled{opacity:.6}
@media (prefers-reduced-motion:reduce){.dsd{animation:none}}`;
  document.head.appendChild(css);
  const dim = document.createElement("div");
  dim.className = "dsd-dim";
  dim.innerHTML = `<div class="dsd" role="dialog" aria-modal="true" aria-labelledby="dsdT"><h2 id="dsdT">Demo data</h2>
    <p>Adds 10 teachers and 10 students — each with a class, a class sheet, calendars and attendance — to try every case: was due, due soon, ended, renewed, just joined, no Meet link, details missing. Phone numbers are 00000… and links are example.com, so nothing reaches a real person. The students and teachers already here stay as they are. Safe to run again.</p>
    <ul aria-live="polite"></ul><div class="row"><button type="button" class="x">Close</button><button type="button" class="go">Add demo data</button></div></div>`;
  document.body.appendChild(dim);
  UI.box = dim; UI.list = dim.querySelector("ul"); UI.go = dim.querySelector(".go");
  UI.go.addEventListener("click", run);
  dim.querySelector(".x").addEventListener("click", () => {
    if(UI.busy) return;
    dim.remove();
    try{ history.replaceState(null, "", location.pathname); }catch(x){}
  });
}
let tries = 0;
(function wait(){
  if(window.TA_API && window.TA_API.TA && window.TA_API.TA.loaded) return open();
  if(++tries > 120) return open();
  setTimeout(wait, 500);
})();
})();
