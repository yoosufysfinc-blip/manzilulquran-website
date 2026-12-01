"use strict";
/* Academic Service — minimal.v1.js. THE MINIMAL ACADEMIC SERVICE (first in /portal/demo/academic-service/).
   Loaded last, after dash.v2.js. Nothing is deleted from the data — pages are only taken out of the menu.

   · ONE MENU (no Batch / Individual / Academy books switch): Dashboard · Due date · Money · Students · Teachers ·
     Classes · Batches · Review · Reports · Settings.
   · MONEY: Fees received · Other income · Expenses · Teacher salary · Accounts · Ledger. Teacher salary is the
     expense of paying teachers, entered by hand (kept in its own list so "which teacher, which month" stays —
     the later salary work builds on it); the Expenses page shows the month's salary with the other costs.
   · CLASSES (individual): a look-up of what the class sheet holds — student, teacher, course, days, time, start /
     last day, Live or Demo. Only the fee (and due day) is set here. A class removed in the class sheet stays here
     marked "Removed in class sheet" (clsdemo-asbackup-v1.sql).
   · BATCHES: courses & classes, sub-classes, enrolment and batch attendance stay as they are.
   · TAKEN OUT: individual attendance and the class log, the attendance admin link and import, making or changing
     individual classes here, teacher pay rates. Teacher pay is not worked out — salary is entered by hand.
   · REVIEW and the teacher's page show the details from the class sheet (age, place, qualification, experience).
   PUBLISHED FILES ARE IMMUTABLE — create minimal.v2.js to change this. */
(function(){
/* =================================================================
   ONE MENU
   ================================================================= */
WS.main = { label: "Academic Service", sub: "", home: "overview", nav: [
  ["", [["overview", "◱", "Dashboard", "Dashboard"], ["dues", "₹", "Due date", "Due date"], ["payments", "◈", "Money", "Money"],
        ["students", "☺", "Students", "Students"], ["teachers", "✎", "Teachers", "Teachers"], ["plans", "▦", "Classes", "Classes"],
        ["batches", "▤", "Batches", "Batches"], ["iRev", "✓", "Review", "Review"], ["reports", "▥", "Reports", "Reports"],
        ["settings", "⚙", "Settings", "Settings"]]]
]};
NAV_GROUPS.payments = { label: "Money", tabs: [["payments", "Fees received"], ["income", "Other income"], ["expenses", "Expenses"],
  ["tsalary", "Teacher salary"], ["accounts", "Accounts"], ["ledger", "Ledger"]] };
NAV_GROUPS.plans = { label: "Classes", tabs: [["plans", "Classes"]] };
NAV_GROUPS.batches = { label: "Batches", tabs: [["batches", "Batches"], ["subclasses", "Sub-classes"], ["enrol", "Enrolment"], ["attendance", "Attendance"]] };
Object.keys(NAV_OF).forEach(k => { delete NAV_OF[k]; });
Object.keys(NAV_GROUPS).forEach(k => NAV_GROUPS[k].tabs.forEach(t => { NAV_OF[t[0]] = k; }));
Object.keys(PAGE_WS).forEach(k => { PAGE_WS[k] = "main"; });
["overview", "dues", "payments", "income", "expenses", "tsalary", "accounts", "ledger", "students", "teachers", "staff", "plans",
 "batches", "subclasses", "enrol", "attendance", "iRev", "reports", "settings", "profile", "tprofile"].forEach(p => { PAGE_WS[p] = "main"; });
/* old pages open the page that replaced them */
Object.assign(PAGE_ALIAS, { bDash: "overview", iDash: "overview", bFees: "dues", iFees: "dues", iAtt: "plans", classes: "plans", tpay: "tsalary" });
PAGE_SUB.overview = "This month: what came in, what went out, who is pending.";
PAGE_SUB.plans = "From the class sheet — a look-up. Only the fee is set here.";
PAGE_SUB.batches = "Batch classes, sub-classes, enrolment and batch attendance.";
PAGE_SUB.tsalary = "Teacher salary paid, entered by hand — part of the expenses.";
PAGE_SUB.tprofile = "One teacher — details, students and salary paid.";
const _switch = switchWS;
switchWS = function(){ return _switch("main"); };
document.body.classList.add("mq-min");

/* =================================================================
   CLASSES — a look-up; only the fee is set here
   ================================================================= */
const wing = p => p.sheet === "demo" ? "Demo" : "Live";
const _plans = Pages.plans;
Pages.plans = function(){
  let h = _plans();
  h = h.replace(/<button class="btn btn-primary" data-act="plan-new">\+ New class<\/button>/g, "")
       .replace(/data-act="plan-edit"([^>]*)>Edit</g, 'data-act="plan-fee"$1>Set fee<')
       .replace(/<button class="btn btn-sm" data-act="goto" data-page="iAtt">Attendance<\/button>/g, "");
  return '<div class="note no-print mq-min-note"><b>From the class sheet.</b> Students, teachers, days and times are made and changed in the admin class sheet. ' +
    'Here you set the fee. A class removed there stays here, marked.</div>' + h;
};
/* the row tags: Live / Demo, removed in the class sheet */
const _badge = badge;
(function(){
  const _rl = renderList;
  renderList = function(key, rows, o){
    if (key === "plans" && o && rows) {
      const sub = o.sub, bd = o.badge;
      o = Object.assign({}, o, {
        sub: p => sub(p) + " · " + wing(p),
        badge: p => p.removedInSheet ? _badge("Removed in class sheet") : bd(p)
      });
    }
    return _rl(key, rows, o);
  };
})();
function feeForm(p){
  const st = DataService.getStudent(p.studentId) || {}, t = DataService.getTeacher(p.teacherId) || {};
  return '<div class="form-grid sf">' +
    field("Class", '<input class="input" value="' + esc((st.name || p.studentId) + " · " + (p.course || "") + " · " + (t.name || "no teacher") + " · " + p.id) + '" readonly>', "sf-wide") +
    field("Monthly fee *", '<input class="input amt" type="number" name="rate" min="0" step="1" inputmode="numeric" value="' + esc(+p.rate ? p.rate : "") + '" placeholder="₹">') +
    field("Due day", '<input class="input" type="number" name="dueDay" min="1" max="28" value="' + esc(p.dueDay || dayOf(p.startDate)) + '">') +
    '<div class="field span2"><span class="hint">Days, time, teacher, start and last day come from the class sheet (' + esc(wing(p)) + ').' +
    (p.removedInSheet ? " This class was removed in the class sheet — its fees and payments stay." : "") + '</span></div>' +
  '</div>';
}
function openFee(id){
  const p = DataService.getPlan(id); if (!p) { toast("That class was not found", "bad"); return; }
  openModal({ title: "Fee · " + id, body: feeForm(p), submitText: "Save fee",
    onSubmit: function(d){
      const rate = round2(+d.rate || 0);
      if (!(rate > 0)) { toast("Type the monthly fee", "bad"); return false; }
      const rec = { id: id, rate: rate, feeType: "monthly", dueDay: Math.min(28, Math.max(1, +d.dueDay || 5)), setupNeeded: false };
      DataService.savePlan(rec);
      const n = followFee({ planId: id }, rate, p.teacherId);
      toast("Fee saved" + (n ? " · " + n + " unpaid month" + (n > 1 ? "s" : "") + " updated" : ""), "ok", 3600);
      render();
    } });
}
const MADE_THERE = () => toast("Classes are made and changed in the admin class sheet", "warn", 4000);
Object.assign(Actions, {
  "plan-fee": openFee,
  "plan-edit": openFee,          /* Review's "Set fee" and every old Edit open the fee only */
  "plan-new": MADE_THERE,
  "plan-del": MADE_THERE,
  "plan-stop": MADE_THERE,
  "link-new": () => toast("The attendance is kept in the class sheet now", "warn"),
  "att-import": () => toast("The attendance is kept in the class sheet now", "warn"),
  "dz-unmarked": () => go("plans")
});

/* =================================================================
   DASHBOARD — income, expense, dues, students, teachers
   ================================================================= */
const _ov = Pages.overview;
Pages.overview = function(){
  let h = _ov();
  const m = State.month, pl = Logic.pnl(monthStart(m), monthEnd(m));
  const teachers = DataService.getTeachers().filter(t => t.kind !== "staff" && (t.status || "Active") === "Active").length;
  const extra = dzStat("Expenses", dzCount(pl.expense, "money"), "salary included · " + monthShort(m), "", "expenses") +
                dzStat("Teachers", dzCount(teachers, "num"), "active now", "", "teachers");
  const i = h.indexOf('<div class="dz-acts');
  if (i > 0) { const j = h.lastIndexOf("</div>", i); if (j > 0) h = h.slice(0, j) + extra + h.slice(j); }
  return h.replace(/<button type="button" class="dz-mi" data-act="link-new">[^<]*<\/button>/, "")
          .replace(/<button type="button" class="dz-mi" data-act="att-import">[^<]*<\/button>/, "");
};

/* =================================================================
   EXPENSES — teacher salary is shown with the other costs
   ================================================================= */
const _exp = Pages.expenses;
Pages.expenses = function(){
  const m = State.expenses.month || State.month;
  const sal = DataService.getTeacherPayments({ month: m });
  const tot = round2(sal.reduce((a, x) => a + (+x.amount || 0), 0));
  return '<div class="note no-print mq-min-note"><b>Teacher salary · ' + esc(monthLabel(m)) + ': ' + money(tot) + '</b> (' + sal.length + ' payment' + (sal.length === 1 ? "" : "s") + ') — ' +
    'counted in the expenses and the profit. <button type="button" class="btn btn-sm" data-act="goto" data-page="tsalary">Teacher salary</button> ' +
    '<button type="button" class="btn btn-sm btn-primary" data-act="tsal-new">+ Add salary</button></div>' + _exp();
};

/* =================================================================
   THE DETAILS FROM THE CLASS SHEET — teacher page and Review
   ================================================================= */
function ageOf(dob){ if (!/^\d{4}-\d{2}-\d{2}$/.test(dob || "")) return ""; const t = today(); let a = +t.slice(0, 4) - +dob.slice(0, 4); if (t.slice(5) < dob.slice(5)) a--; return a >= 0 && a < 120 ? a : ""; }
function teacherDetails(t){
  const rows = [["Age", ageOf(t.dob) !== "" ? ageOf(t.dob) + " (" + fmtDate(t.dob) + ")" : ""], ["Place", t.place], ["Qualification", t.qualification],
    ["Experience", t.experience ? t.experience + " years" : ""], ["Gender", t.gender], ["Languages", (t.languages || []).join(", ")],
    ["Email", t.email], ["Address", t.address]].filter(r => r[1]);
  const miss = ["dob", "place", "gender", "qualification"].filter(k => !String(t[k] || "").trim()).length;
  return rows.length || miss ? '<div class="card mq-min-det"><div class="card-bd"><div class="mq-min-dh"><b>Details</b>' +
    (miss ? ' <span class="chip warn">' + miss + ' pending — filled in the class sheet</span>' : "") + '</div>' +
    (rows.length ? dl(rows.map(r => [r[0], esc(String(r[1]))])) : "") + '</div></div>' : "";
}
const _tp = Pages.tprofile;
Pages.tprofile = function(){
  const h = _tp(), t = DataService.getTeacher(State.tprofile.teacherId);
  if (!t || t.kind === "staff") return h;
  const i = h.indexOf('<div class="card');
  return i >= 0 ? h.slice(0, i) + teacherDetails(t) + h.slice(i) : teacherDetails(t) + h;
};
if (typeof revCard === "function") {
  const _rc = revCard;
  revCard = function(it){
    let h = _rc(it);
    /* no teacher pay here yet: the fee only */
    h = h.replace(/<span class="chip warn">⚠ Pay not set<\/span>/g, "")
         .replace(/Fee and teacher pay not set/g, "Fee not set")
         .replace(/ — check the pay rule on this plan/g, "")
         .replace(/<button type="button" class="btn btn-sm(?: btn-primary)?" data-act="teacher-edit" data-id="[^"]*">Set pay<\/button>/g, "")
         .replace(/>Set fee &amp; pay</g, ">Set fee<");
    const r = it.rec;
    let det = "";
    if (it.kind === "teacher") det = [ageOf(r.dob) !== "" ? "Age " + ageOf(r.dob) : "", r.place, r.qualification, r.experience ? r.experience + " yrs" : "",
      r.gender, (r.languages || []).join(", "), r.whatsapp || r.phone, r.email].filter(Boolean).join(" · ");
    if (it.kind === "student") det = [ageOf(r.dob) !== "" ? "Age " + ageOf(r.dob) : "", r.gender, r.guardian ? "Guardian " + r.guardian : "", r.whatsapp || r.phone, r.email, r.address].filter(Boolean).join(" · ");
    if (it.kind === "class") { const t = DataService.getTeacher(r.teacherId) || {};
      det = [t.name, (r.days || []).join(" "), r.time ? time12(r.time) : "", r.startDate ? "from " + fmtDate(r.startDate) : "", wing(r)].filter(Boolean).join(" · "); }
    if (det) h = h.replace('<div class="rev-sub">', '<div class="rev-det">' + esc(det) + '</div><div class="rev-sub">');
    return h;
  };
}

/* =================================================================
   START: the one menu
   ================================================================= */
setTimeout(() => { if (State.ws !== "main") switchWS("main"); }, 0);
})();
