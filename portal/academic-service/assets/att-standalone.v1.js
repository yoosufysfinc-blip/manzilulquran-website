"use strict";
/* Academic Service engine — att-standalone.v1.js. THE DEMO CLASS SHEET'S ATTENDANCE STANDS ON ITS OWN.
   Needs clsdemo-standalone-v1.sql. Loaded by portal/demo/attendance/ after att-month.v1.js, before ownInit().
   · students, teachers, holidays and settings are the class sheet's own tables (clsdemo_students,
     clsdemo_teachers, clsdemo_holidays, clsdemo_appsettings) — Academic Service (mq_*) is never read or written
   · a fresh copy on the device (the old one held Academic Service's records — it is not sent anywhere)
   · a new teacher is added in the class sheet's Teachers tab only (no "+ Teacher" here)
   Only for the demo (prefix clsdemo_); nothing changes for any other page.
   PUBLISHED FILES ARE IMMUTABLE — create att-standalone.v2.js to change this. */
(function(){
  if (typeof OWN === "undefined" || OWN.px !== "clsdemo_") return;
  SUPA_TABLE.students = OWN.px + "students";
  SUPA_TABLE.teachers = OWN.px + "teachers";
  SUPA_TABLE.holidays = OWN.px + "holidays";
  SUPA_TABLE.settings = OWN.px + "appsettings";
  /* the device copy starts fresh: the old key held Academic Service's students and teachers */
  const KEY = "mq_att_own_" + OWN.px + "v2";
  try { localStorage.removeItem("mq_att_own_" + OWN.px + "v1"); } catch (e) {}
  Storage.load = function(){ try { const r = localStorage.getItem(KEY); return r ? JSON.parse(r) : null; } catch (e) { return null; } };
  Storage.save = function(db){ try { localStorage.setItem(KEY, JSON.stringify(db)); return true; } catch (e) { return false; } };
  /* teachers are added in the Teachers tab */
  ATT_HOOKS.addItems = () => [["adm-student", "New student…"], ["adm-plan", "New class…"]];
  ATT_HOOKS.toolbar = () =>
    '<button type="button" class="btn btn-sm btn-primary" data-act="adm-student">+ Student</button>' +
    '<button type="button" class="btn btn-sm" data-act="adm-plan">+ Class</button>';
  Actions["adm-teacher"] = () => toast("A new teacher is added in the class sheet → Teachers tab", "warn", 4200);
  /* the cover picker keeps choosing; its "New teacher" goes too */
  const st = document.createElement("style"); st.textContent = ".subx-new{display:none !important}"; document.head.appendChild(st);
})();
