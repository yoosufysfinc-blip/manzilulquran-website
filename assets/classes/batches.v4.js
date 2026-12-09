"use strict";
/* batches.v4.js — the Batch tab of the DEMO admin class sheet (portal/demo/classes/), 2026-12-09.
   v4: CLASS INVITES from the batch itself (Chat tab): how they go — Auto (the batch chat when it is on, else
       WhatsApp) · Chat · WhatsApp · Both — and "Send invite" for a class day: an invite card in the batch chat with a
       Join, and/or WhatsApp with the students' link for that day. The Classes tab's students' attendance becomes an
       analysis (present %, the lowest first) with "Teacher can see this". Server: clsdemo_bopts_a (clsdemo-phase-b.sql).
   v3: BATCH ATTENDANCE, its own system (server clsdemo_batt_a, clsdemo-batch-att.sql), never mixed with the
       individual attendance. The admin marks the class — Held · Sub · Absent · Off — which counts for the teacher;
       the teacher (or that day's substitute) marks the students, which counts for the students; the admin can
       change both. "Attendance" on the batch list: every batch with a class that day. A batch's "Classes" tab:
       its month, day by day, and covers planned in advance. Choosing Sub here and planning a cover give one record.
   v2 notes:
   v2: the Batch ID is each batch's main label (cards, sheet, lists); the name comes second, since names repeat.
       A Chat tab in the batch sheet holds that batch's group chat and its settings (chat on/off, students can
       send) — the only place they are changed (server: clsdemo_chat_a bget/bset). window.MQBatchOpen(id, tab)
       opens a batch from elsewhere (the Chats list, Live).
   v1 notes:
   Needs clsdemo-batch-v2.sql on the server (batch_* actions through clsdemo_admin).
   · one card per batch: course, language, teacher, class days and time, who needs renewing
   · a batch sheet: Students · Details · History
       Students — renew access 1 month (or 2 / 3 months, or till a date); select several and renew only
                  those; undo; pause / left; the student's sign-in (WhatsApp number + date of birth)
       Details  — teacher, class days (3 or 5 a week …), time, minutes, start date, due day, Meet link,
                  calendar till (+1/2/3 months), WhatsApp group, study material, grace days, places
       History  — batch changes, teacher changes, joins / pauses / leaves, renewals and undos
   · students come from the class sheet's students, or are added new (the same MQ number series)
   · the class sheet keeps access dates only; nothing about money is shown or kept here
   Loaded after focus.v1.js. Only for the demo (prefix clsdemo_).
   PUBLISHED FILES ARE IMMUTABLE — create batches.v2.js to change this. */
(function(){
  if (String(window.MQ_SUPABASE_PREFIX || "").trim() !== "clsdemo_") return;

  const $ = id => document.getElementById(id);
  const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const RM = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  const still = () => !!(RM && RM.matches);
  const WD = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const LANGS = ["Malayalam", "English", "Tamil", "Urdu", "Kannada", "Hindi", "Arabic"];
  const CCS = [["91", "India +91"], ["971", "UAE +971"], ["966", "Saudi +966"], ["974", "Qatar +974"], ["968", "Oman +968"], ["973", "Bahrain +973"],
    ["965", "Kuwait +965"], ["44", "UK +44"], ["1", "USA / Canada +1"], ["61", "Australia +61"], ["60", "Malaysia +60"], ["65", "Singapore +65"]];
  const SV = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const IC = {
    close: SV('<path d="M18 6L6 18M6 6l12 12"/>'),
    search: SV('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>'),
    plus: SV('<path d="M12 5v14M5 12h14"/>'),
    tick: SV('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    att: SV('<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17M8.5 15l2.3 2.2L15.5 13"/>')
  };
  const ST_RANK = { grace: 0, locked: 1, due: 2, none: 3, ok: 4, paused: 5, left: 6 };

  const B = {
    batches: null, teachers: [], courses: null, today: "", at: 0, busy: false, err: "", q: "",
    cur: null, tab: "students", filter: "all", sq: "", sel: new Set(), selecting: false,
    hist: null, histFor: "", hf: "all", form0: "", smFor: null,
    add: null, stu: null, ren: null
  };

  /* =================================================================
     SERVER
     ================================================================= */
  async function call(action, body){
    let out;
    try { out = await mqAdminFn("admin", Object.assign({ action: action }, body || {})); }
    catch (e) { out = { result: "error", error: "Could not reach the server — check the internet" }; }
    if (!out || typeof out !== "object") out = { result: "error", error: "No answer from the server" };
    if (out.result === "error" && /Unknown action: batch_/.test(out.error || "")) out.error = "The batch SQL is not on the server yet (clsdemo-batch-v2.sql)";
    if (out.today) B.today = out.today;
    return out;
  }
  const ok = o => !!(o && o.result === "success");
  const errOf = (o, d) => (o && o.error) || d || "Something went wrong";

  /* =================================================================
     DATES (calendar days, read as UTC so the phone's clock zone never shifts them)
     ================================================================= */
  function pd(s){ const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || "")); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null; }
  const iso = d => d.toISOString().slice(0, 10);
  const addD = (d, n) => new Date(d.getTime() + n * 864e5);
  function addM(d, n){
    const y = d.getUTCFullYear(), m = d.getUTCMonth() + n, last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return new Date(Date.UTC(y, m, Math.min(d.getUTCDate(), last)));
  }
  function today(){ return pd(B.today) || pd(new Date(Date.now() + 5.5 * 36e5).toISOString()); }
  const dd = s => { const d = pd(s); return d ? Math.round((d - today()) / 864e5) : null; };
  /* the first day of the fee cycle a day falls in (the batch due day) */
  function cyc(due, d){ const y = d.getUTCFullYear(), m = d.getUTCMonth(); return d.getUTCDate() >= due ? new Date(Date.UTC(y, m, due)) : new Date(Date.UTC(y, m - 1, due)); }
  /* Renew n months. It goes on from the day access ends; if that has passed, from this cycle.
     It ends the day before a due date — the one nearest to n whole months — so everyone stays
     on the batch's due date. */
  function plan(T, n, due){
    const td = today(), cs = cyc(due, td), t = pd(T);
    const from = (t && addD(t, 1) >= cs) ? addD(t, 1) : cs;
    const u = addM(from, n), a = cyc(due, u), b = addM(a, 1);
    const d = (u - a <= b - u) ? a : b;
    let till = addD(d, -1);
    if (till < from) till = addD(addM(d, 1), -1);
    return { from: iso(from), till: iso(till), months: n };
  }
  function fmt(s, yr){
    const d = pd(s); if (!d) return "";
    const far = Math.abs(d - today()) > 150 * 864e5;
    return d.getUTCDate() + " " + MON[d.getUTCMonth()] + ((yr || far) ? " " + d.getUTCFullYear() : "");
  }
  function t12(v){
    const m = /^(\d{1,2}):(\d{2})/.exec(v || ""); if (!m) return "";
    let h = +m[1]; const ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12;
    return h + ":" + m[2] + " " + ap;
  }
  function daysTxt(a){
    const ix = (a || []).map(x => WD.indexOf(x)).filter(i => i >= 0).sort((x, y) => x - y);
    if (!ix.length) return "No class days";
    if (ix.length === 7) return "Every day";
    if (ix.length >= 3 && ix[ix.length - 1] - ix[0] === ix.length - 1) return WD[ix[0]] + "–" + WD[ix[ix.length - 1]];
    return ix.map(i => WD[i]).join(" · ");
  }
  const ord = n => n + ([, "st", "nd", "rd"][((n + 90) % 100 - 10) % 10] || "th");
  const ini = s => String(s || "?").trim().split(/\s+/).slice(0, 2).map(w => w[0] || "").join("").toUpperCase() || "?";
  const digits = s => String(s || "").replace(/\D/g, "");
  function phoneTxt(cc, wa){ const d = digits(wa); if (!d) return ""; return "+" + (cc || "91") + " " + (d.length === 10 ? d.slice(0, 5) + " " + d.slice(5) : d); }
  function whenTxt(at){
    const d = new Date(at); if (isNaN(d)) return "";
    const ist = new Date(d.getTime() + 5.5 * 36e5);
    return fmt(iso(ist)) + ", " + t12(ist.toISOString().slice(11, 16));
  }

  /* where a student stands, in words */
  function stTxt(s){
    const left = s.daysLeft;
    switch (s.state) {
      case "ok": return { c: "t-good", t: "till " + fmt(s.till), p: "Active" };
      case "due": return { c: "t-warn", t: left === 0 ? "last day today" : "till " + fmt(s.till) + " · " + left + (left === 1 ? " day left" : " days left"), p: "Renew soon" };
      case "grace": {
        const g = Math.max(0, ((B.cur && B.cur.batch.graceDays) || 0) + (left || 0));
        return { c: "t-bad", t: "ended " + fmt(s.till) + " · grace " + g + (g === 1 ? " day" : " days"), p: "Grace" };
      }
      case "locked": return { c: "t-bad", t: "locked since " + fmt(iso(addD(pd(s.till), 1))), p: "Locked" };
      case "none": return { c: "t-mute", t: "no access yet", p: "No access" };
      case "paused": return { c: "t-mute", t: "paused", p: "Paused" };
      case "left": return { c: "t-mute", t: "left" + (s.leftOn ? " " + fmt(s.leftOn) : ""), p: "Left" };
    }
    return { c: "t-mute", t: "", p: "" };
  }

  /* =================================================================
     SMALL PIECES
     ================================================================= */
  let toastT = null;
  function toast(msg, isErr, undo){
    let t = $("bxToast");
    if (!t) {
      t = document.createElement("div"); t.id = "bxToast"; t.className = "bx-toast"; t.setAttribute("role", "status");
      t.innerHTML = '<span></span><button type="button" hidden>Undo</button>';
      document.body.appendChild(t);
      t.querySelector("button").addEventListener("click", () => { const f = t._undo; t._undo = null; t.classList.remove("show"); if (f) f(); });
    }
    t.querySelector("span").textContent = msg;
    t.classList.toggle("err", !!isErr);
    t.querySelector("button").hidden = !undo;
    t._undo = undo || null;
    t.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(() => { t.classList.remove("show"); t._undo = null; }, undo ? 7000 : 3400);
  }
  async function copy(text, done){
    let good = false;
    try { await navigator.clipboard.writeText(text); good = true; }
    catch (e) {
      const ta = document.createElement("textarea"); ta.value = text; ta.style.cssText = "position:fixed;opacity:0;top:0";
      document.body.appendChild(ta); ta.select();
      try { good = document.execCommand("copy"); } catch (e2) {}
      ta.remove();
    }
    toast(good ? (done || "Copied") : "Could not copy — long-press to copy instead", !good);
  }
  function show(id){
    const el = $(id); if (!el) return;
    el.classList.remove("closing");
    const t = $("bxToast"); if (t && id !== "bxSheet") { t.classList.remove("show"); t._undo = null; }
    if (typeof openModal === "function") openModal(id); else el.classList.add("show");
  }
  function hide(id, after){
    const el = $(id);
    if (!el || !el.classList.contains("show")) { if (after) after(); return; }
    const done = () => {
      el.classList.remove("closing");
      if (typeof closeModal === "function") closeModal(id); else el.classList.remove("show");
      if (after) after();
    };
    if (still()) { done(); return; }
    el.classList.add("closing");
    setTimeout(done, 210);
  }
  function overlay(id, cls){
    let d = $(id);
    if (d) return d;
    d = document.createElement("div"); d.className = "modal-backdrop bx-back"; d.id = id;
    d.innerHTML = `<div class="bx-pan ${cls || ""}" role="dialog" aria-modal="true"><span class="bx-grab" aria-hidden="true"></span>
      <div class="bx-hd"></div><div class="bx-body"></div><div class="bx-foot"></div></div>`;
    document.body.appendChild(d);
    d.addEventListener("click", e => { if (e.target === d) hide(id); });
    return d;
  }
  const part = (id, sel) => $(id).querySelector(sel);
  const busy = (btn, on, label) => {
    if (!btn) return;
    if (on) { btn.dataset.lbl = btn.innerHTML; btn.disabled = true; btn.innerHTML = label || "Saving…"; }
    else { btn.disabled = false; if (btn.dataset.lbl) btn.innerHTML = btn.dataset.lbl; }
  };
  const studentLink = b => window.location.origin + (typeof mqUrl === "function" ? mqUrl("/class/") : "/portal/demo/class/") + "?b=" + encodeURIComponent(b.shareToken || "");
  const teacherLink = b => window.location.origin + (typeof mqUrl === "function" ? mqUrl("/class/") : "/portal/demo/class/") + "?tb=" + encodeURIComponent(b.teacherToken || "");
  function signinText(b, s){
    return "Assalamu alaikum" + (s ? " " + s.name : "") + ",\n\nYour batch class: " + b.name + "\n" + studentLink(b) +
      "\n\nOpen the link and sign in with your WhatsApp number and date of birth (as given to the academy)." +
      "\n\nManzilulQuran Academy";
  }
  function tName(id){
    if (!id) return "No teacher";
    const t = (B.teachers || []).find(x => x.id === id);
    if (t) return t.name;
    if (B.cur && B.cur.batch.teacherId === id && B.cur.batch.teacherName) return B.cur.batch.teacherName;
    return id;
  }

  /* =================================================================
     THE LIST
     ================================================================= */
  function mount(){
    const ws = $("wsBatch"); if (!ws || $("bx")) return;
    ws.classList.add("bx-on");
    const box = document.createElement("div"); box.id = "bx"; box.className = "bx";
    box.innerHTML = '<div class="bx-load"><i class="bx-spin"></i></div>';
    ws.appendChild(box);
    box.addEventListener("click", e => {
      const c = e.target.closest("[data-b]"); if (c) { openBatch(c.dataset.b); return; }
      const x = e.target.closest("[data-x]"); if (!x) return;
      if (x.dataset.x === "new") openNew();
      if (x.dataset.x === "retry") load(true);
      if (x.dataset.x === "att") openAtt();
    });
    box.addEventListener("input", e => { if (e.target.id === "bxFind") { B.q = e.target.value; paintCards(false); } });
    /* the "+" beside the switch, on the Batch workspace: the new batch form */
    document.addEventListener("click", e => {
      if (!e.target.closest || !e.target.closest("#newBatchBtn")) return;
      e.preventDefault(); e.stopPropagation(); openNew();
    }, true);
    /* the class form's own study material button: the picker is not ours then */
    document.addEventListener("click", e => { if (e.target.closest && e.target.closest("#smOpenBtn,#bSmOpenBtn")) B.smFor = null; }, true);
    new MutationObserver(() => { if (!ws.hidden) load(false); }).observe(ws, { attributes: true, attributeFilter: ["hidden"] });
    if (!ws.hidden) load(true); else setTimeout(() => load(false), 2500);
    hookSm();
  }

  async function load(force){
    if (B.busy) return;
    if (!force && B.batches && Date.now() - B.at < 20000) return;
    B.busy = true;
    if (!B.batches) paintList(false);
    const out = await call("batch_list");
    B.busy = false;
    if (!ok(out)) {
      B.err = errOf(out, "Could not load the batches");
      if (!B.batches) paintList(false); else toast(B.err, true);
      return;
    }
    B.err = ""; B.batches = out.batches || []; B.teachers = out.teachers || []; B.at = Date.now();
    paintList(true);
  }

  function paintList(anim){
    const box = $("bx"); if (!box) return;
    if (!B.batches) {
      box.innerHTML = B.err
        ? `<div class="bx-empty"><b>Could not load the batches</b>${esc(B.err)}<button class="btn-outline" type="button" data-x="retry">Try again</button></div>`
        : '<div class="bx-load"><i class="bx-spin"></i></div>';
      return;
    }
    const all = B.batches;
    const cnt = $("wsCountBatch"); if (cnt) cnt.textContent = all.filter(b => b.status !== "Ended").length;
    if (!all.length) {
      box.innerHTML = `<div class="bx-empty"><b>No batch classes yet</b>Make the first one — course, teacher, class days and time.
        <button class="btn-solid" type="button" data-x="new">New batch</button></div>`;
      return;
    }
    const live = all.filter(b => b.status !== "Ended");
    const sum = k => live.reduce((n, b) => n + ((b.counts || {})[k] || 0), 0);
    const renew = sum("due"), lock = sum("locked") + sum("grace");
    box.innerHTML = `<button type="button" class="bx-attbtn" data-x="att"><span class="ba-ic">${IC.att}</span><span><b>Attendance</b><small>Mark today's batch classes</small></span><i>›</i></button>
      <div class="bx-sum"><span><b>${live.length}</b> batch${live.length === 1 ? "" : "es"}</span><span><b>${sum("total")}</b> students</span>
        ${renew ? `<span class="w"><b>${renew}</b> renew soon</span>` : ""}${lock ? `<span class="b"><b>${lock}</b> grace or locked</span>` : ""}</div>
      ${all.length > 4 ? `<label class="bx-find">${IC.search}<input id="bxFind" type="search" placeholder="Find a batch" autocomplete="off" value="${esc(B.q)}"></label>` : ""}
      <div class="bx-list" id="bxList"></div>`;
    paintCards(anim);
  }
  function paintCards(anim){
    const el = $("bxList"); if (!el) return;
    const q = B.q.trim().toLowerCase();
    const list = (B.batches || []).filter(b => !q || [b.name, b.course, b.language, b.teacherName, b.batchId].join(" ").toLowerCase().includes(q));
    el.innerHTML = list.length ? list.map((b, i) => card(b, i, anim)).join("") : '<div class="bx-empty">No batch matches.</div>';
  }
  function calAlert(b){
    if (!b.calTill || b.status === "Ended") return null;
    const left = dd(b.calTill);
    if (left === null) return null;
    if (left < 0) return { r: true, t: "Calendar ended " + fmt(b.calTill) + " — extend it in Details" };
    if (left <= 7) return { r: false, t: "Calendar ends " + fmt(b.calTill) + " — extend it in Details" };
    return null;
  }
  function stCls(st){ return st === "Active" ? "" : st === "Paused" ? " t-pz" : " t-end"; }
  function card(b, i, anim){
    const c = b.counts || {}, cal = calAlert(b);
    const n = [`<em><b>${c.total || 0}</b>student${c.total === 1 ? "" : "s"}</em>`];
    if (c.due) n.push(`<em class="w"><b>${c.due}</b>renew soon</em>`);
    if (c.grace) n.push(`<em class="r"><b>${c.grace}</b>in grace</em>`);
    if (c.locked) n.push(`<em class="r"><b>${c.locked}</b>locked</em>`);
    if (c.none) n.push(`<em><b>${c.none}</b>no access yet</em>`);
    if (c.paused) n.push(`<em><b>${c.paused}</b>paused</em>`);
    return `<button type="button" class="bxc${b.status === "Active" ? "" : " off"}${anim && i < 12 ? " in" : ""}" style="--i:${i}" data-b="${esc(b.batchId)}">
      <span class="bxc-top"><b class="bxc-id">${esc(b.batchId)}</b><i class="bx-st${stCls(b.status)}">${esc(b.status)}</i></span>
      <span class="bxc-nm">${esc(b.name)}</span>
      <span class="bxc-s">${[b.course, b.language, b.teacherName || "No teacher yet"].filter(Boolean).map(esc).join("<i>·</i>")}</span>
      <span class="bxc-when">${esc(daysTxt(b.days))}<span>${esc(t12(b.time))}</span>${esc(b.minutes)} min</span>
      <span class="bxc-n">${n.join("")}</span>
      ${cal ? `<span class="bxc-alert${cal.r ? " r" : ""}">${esc(cal.t)}</span>` : ""}
    </button>`;
  }

  /* =================================================================
     THE BATCH SHEET
     ================================================================= */
  function sheet(){
    let d = $("bxSheet");
    if (d) return d;
    d = document.createElement("div"); d.className = "modal-backdrop bx-back"; d.id = "bxSheet";
    d.innerHTML = `<div class="bx-pan tall" role="dialog" aria-modal="true" aria-labelledby="bxT"><span class="bx-grab" aria-hidden="true"></span>
      <div class="bx-hd" id="bxHd"></div>
      <div class="bx-tabs" role="tablist" id="bxTabs"><button type="button" role="tab" data-tab="students">Students</button><button type="button" role="tab" data-tab="details">Details</button><button type="button" role="tab" data-tab="classes">Classes</button><button type="button" role="tab" data-tab="chat">Chat</button><button type="button" role="tab" data-tab="history">History</button><span class="bx-thumb" aria-hidden="true"></span></div>
      <div class="bx-body" id="bxBody"></div><div class="bx-foot" id="bxFoot"></div></div>`;
    document.body.appendChild(d);
    d.addEventListener("click", onSheetClick);
    d.addEventListener("input", onSheetInput);
    d.addEventListener("change", onSheetChange);
    return d;
  }

  async function openBatch(bid, tab){
    const pre = (B.batches || []).find(x => x.batchId === bid);
    B.cur = { batch: pre || { batchId: bid, name: "Batch", days: [] }, students: null };
    unmountChat(); B.chat = null; B.opts = null; loadOpts(bid);
    B.tab = tab || "students"; B.filter = "all"; B.sq = ""; B.sel.clear(); B.selecting = false; B.hist = null; B.histFor = "";
    sheet(); paintSheet(true); show("bxSheet");
    await refresh(bid);
  }
  async function refresh(bid, pop){
    const id = bid || (B.cur && B.cur.batch.batchId); if (!id) return false;
    const out = await call("batch_get", { batchId: id });
    if (!B.cur || B.cur.batch.batchId !== id) return false;
    if (!ok(out)) {
      toast(errOf(out, "Could not open the batch"), true);
      if (!B.cur.students) { B.cur.students = []; B.cur.err = errOf(out); paintSheet(); }
      return false;
    }
    B.cur = { batch: out.batch, students: out.students || [] };
    if (B.batches) {
      const i = B.batches.findIndex(x => x.batchId === id);
      if (i >= 0) B.batches[i] = out.batch; else B.batches.push(out.batch);
      paintList(false);
    }
    if ($("bxSheet") && $("bxSheet").classList.contains("show")) {
      if (B.tab === "details" && isDirty()) paintHead(); else paintSheet();
      if (pop && pop.length) requestAnimationFrame(() => pop.forEach(sid => {
        const r = document.querySelector('#bxSl .bxs[data-s="' + CSS.escape(sid) + '"]');
        if (r) { r.classList.remove("pop"); void r.offsetWidth; r.classList.add("pop"); }
      }));
    }
    return true;
  }

  function paintSheet(first){
    paintHead();
    const tabs = $("bxTabs"), i = ["students", "details", "classes", "chat", "history"].indexOf(B.tab);
    tabs.querySelectorAll("button").forEach(b => { const on = b.dataset.tab === B.tab; b.classList.toggle("on", on); b.setAttribute("aria-selected", on ? "true" : "false"); });
    tabs.querySelector(".bx-thumb").style.setProperty("--x", i);
    const n = B.cur.students ? B.cur.students.filter(s => s.status !== "Left").length : "";
    tabs.querySelector('[data-tab="students"]').innerHTML = "Students" + (n !== "" ? "<b>" + n + "</b>" : "");
    paintBody(first);
  }
  function paintHead(){
    const b = B.cur.batch;
    $("bxHd").innerHTML = `<button type="button" class="bx-ib" data-x="close" aria-label="Close">${IC.close}</button>
      <div class="bx-ht"><b id="bxT">${esc(b.batchId || "New batch")}${b.batchId && b.name ? `<span class="bx-hn">${esc(b.name)}</span>` : ""}</b><small>${esc([daysTxt(b.days), t12(b.time), b.teacherName].filter(Boolean).join(" · "))}</small></div>
      <i class="bx-st${stCls(b.status || "Active")}">${esc(b.status || "Active")}</i>`;
  }
  function paintBody(anim){
    const body = $("bxBody"), top = body.scrollTop;
    let h = "";
    if (B.tab !== "chat") unmountChat();
    if (B.tab === "students") h = stuPane(anim);
    else if (B.tab === "details") h = detailsPane();
    else if (B.tab === "chat") h = chatPane();
    else if (B.tab === "classes") h = classesPane();
    else h = histPane();
    body.innerHTML = `<div class="bx-pane${anim === false ? "" : " in"}">${h}</div>`;
    body.scrollTop = anim ? 0 : top;
    paintFoot();
    if (B.tab === "details") afterForm(body.querySelector(".bx-form"));
    if (B.tab === "history") loadHist(false);
    if (B.tab === "chat") { if (B.chat && B.chat.loaded) mountChat(); else loadChat(); }
    if (B.tab === "classes") loadMonth(false);
  }

  /* ---------- Chat (v2): this batch's group chat and its settings, only here ---------- */
  function chatPane(){
    const c = B.chat || {}, ok = !!(B.cur && B.cur.batch && B.cur.batch.batchId);
    if (!ok) return '<div class="bx-cempty">Save the batch first.</div>';
    return `<div class="bx-chat">
      <div class="bx-csw">
        <button type="button" class="bx-tg${c.on ? " on" : ""}" data-x="chaton"${!c.loaded || c.busy ? " disabled" : ""} aria-pressed="${!!c.on}"><span><b>Chat</b><small>${c.on ? "On · the group is open" : "Off"}</small></span><i></i></button>
        <button type="button" class="bx-tg${c.as ? " on" : ""}" data-x="chatall"${!c.loaded || !c.on || c.busy ? " disabled" : ""} aria-pressed="${!!c.as}"><span><b>Students can send</b><small>${c.as ? "Everyone" : "Only admin &amp; teacher"}</small></span><i></i></button>
      </div>
      ${invRow()}
      <div class="bx-cbox" id="bxChat">${!c.loaded ? '<div class="bx-cempty"><span class="bx-spin"></span></div>' : c.on ? "" : '<div class="bx-cempty">Chat is off. Turn it on to open the batch group.<br><small>Messages and files are kept for 30 days.</small></div>'}</div>
    </div>`;
  }
  function chatStart(){ if (window.MQChatAdminStart) window.MQChatAdminStart(); return !!window.MQChat3; }
  async function loadChat(){
    const bid = B.cur && B.cur.batch && B.cur.batch.batchId; if (!bid) return;
    const out = await mqAdminFn("chat_a", { action: "bget", ref: bid }).catch(() => null);
    if (!B.cur || B.cur.batch.batchId !== bid) return;
    B.chat = out && out.result === "success" ? { on: !!out.on, as: !!out.as, loaded: true } : { loaded: true, on: false, as: true, err: true };
    if (B.tab === "chat") paintBody(false);
  }
  function unmountChat(){ if (B.chatView) { try { B.chatView.destroy(); } catch (e) {} B.chatView = null; } }
  async function mountChat(){
    const el = $("bxChat"), bid = B.cur && B.cur.batch.batchId;
    if (!el || !B.chat || !B.chat.on || !chatStart()) return;
    unmountChat();
    await MQChat3.refresh();
    if (!$("bxChat") || B.tab !== "chat" || B.cur.batch.batchId !== bid) return;
    B.chatView = MQChat3.mount($("bxChat"), { kind: "batch", ref: bid });
  }
  async function chatSet(what){
    const bid = B.cur.batch.batchId, c = B.chat; if (!c || c.busy) return;
    const body = { action: "bset", ref: bid }; body[what] = what === "on" ? !c.on : !c.as;
    c.busy = true; c[what === "on" ? "on" : "as"] = body[what]; paintBody(false);
    const out = await mqAdminFn("chat_a", body).catch(() => null);
    c.busy = false;
    if (out && out.result === "success") {
      c.on = !!out.on; c.as = !!out.as;
      toast(what === "on" ? (c.on ? "Chat turned on" : "Chat turned off") : (c.as ? "Everyone can send" : "Only admin and teacher can send"));
      B.hist = null; B.histFor = "";
      if (window.MQChat3) MQChat3.refresh();
    } else { c[what === "on" ? "on" : "as"] = !body[what]; toast("Could not change the chat", true); }
    if (B.tab === "chat") paintBody(false);
  }
  function paintFoot(){
    const f = $("bxFoot");
    if (B.tab === "students" && B.selecting) {
      const n = B.sel.size;
      f.innerHTML = `<div class="bx-selbar"><span><b>${n}</b>selected</span>
        <button type="button" class="bx-mini" data-x="selclear"${n ? "" : " disabled"}>Clear</button>
        <button type="button" class="btn-solid" data-x="selrenew"${n ? "" : " disabled"}>Renew${n ? " " + n : ""}</button></div>`;
    } else if (B.tab === "details" && B.cur.students) {
      f.innerHTML = `<button type="button" class="btn-solid" data-x="save" id="bxSave"${isDirty() ? "" : " disabled"}>Save changes</button>`;
    } else f.innerHTML = "";
  }

  /* ---------- Students ---------- */
  function counts(S){
    const c = { all: 0, ok: 0, due: 0, grace: 0, locked: 0, none: 0, paused: 0, left: 0 };
    S.forEach(s => { c[s.state] = (c[s.state] || 0) + 1; if (s.state !== "left") c.all++; });
    return c;
  }
  function visible(){
    const q = B.sq.trim().toLowerCase(), dq = digits(q);
    return (B.cur.students || []).filter(s => {
      if (B.filter === "all" ? s.state === "left" : s.state !== B.filter) return false;
      if (!q) return true;
      return String(s.name).toLowerCase().includes(q) || String(s.studentId).toLowerCase().includes(q) || (dq.length >= 3 && digits(s.whatsapp).includes(dq));
    }).sort((a, b) => (ST_RANK[a.state] - ST_RANK[b.state]) || String(a.name).localeCompare(String(b.name)));
  }
  function stuPane(anim){
    const S = B.cur.students;
    if (!S) return '<div class="bx-load"><i class="bx-spin"></i></div>';
    if (B.cur.err && !S.length) return `<div class="bx-empty"><b>Could not open the batch</b>${esc(B.cur.err)}</div>`;
    const c = counts(S);
    const chips = [["all", "All", c.all, ""], ["due", "Renew soon", c.due, "w"], ["grace", "Grace", c.grace, "r"], ["locked", "Locked", c.locked, "r"],
      ["none", "No access", c.none, ""], ["paused", "Paused", c.paused, ""], ["left", "Left", c.left, ""]]
      .filter(x => x[0] === "all" || x[2] > 0 || B.filter === x[0]);
    return `${S.length ? `<div class="bx-chips" role="tablist">${chips.map(x => `<button type="button" class="bx-chip ${x[3]}${B.filter === x[0] ? " on" : ""}" data-f="${x[0]}">${x[1]} <b>${x[2]}</b></button>`).join("")}</div>
      <div class="bx-tools"><label class="bx-find">${IC.search}<input id="bxSq" type="search" placeholder="Name, number, phone" autocomplete="off" value="${esc(B.sq)}"></label>
        <button type="button" class="bx-mini${B.selecting ? " on" : ""}" data-x="select" aria-pressed="${B.selecting}">${B.selecting ? "Done" : "Select"}</button>
        <button type="button" class="bx-mini gold" data-x="add">${IC.plus}Add</button></div>` : ""}
      <div class="bx-sl${B.selecting ? " sel" : ""}" id="bxSl">${rows(anim)}</div>`;
  }
  function rows(anim){
    if (!B.cur.students.length) return `<div class="bx-empty"><b>No students yet</b>Add the students of this batch. Each one signs in with their WhatsApp number and date of birth.
      <button class="btn-solid" type="button" data-x="add">Add student</button></div>`;
    const list = visible();
    if (!list.length) return '<div class="bx-empty">Nobody here.</div>';
    return list.map((s, i) => {
      const t = stTxt(s);
      return `<div class="bxs ${t.c}${B.sel.has(s.studentId) ? " on" : ""}${anim && i < 16 ? " in" : ""}" style="--i:${i}" data-s="${esc(s.studentId)}">
        <button type="button" class="bxs-main" data-x="stu"><span class="bxs-ck" aria-hidden="true">${IC.tick}</span><span class="bxs-av" aria-hidden="true">${esc(ini(s.name))}</span>
          <span class="bxs-mid"><b>${esc(s.name)}${s.canSignIn || s.state === "left" ? "" : '<i class="bxs-nosi">No sign-in</i>'}</b><small>${esc(s.studentId)} · <em>${esc(t.t)}</em></small></span></button>
        ${s.state === "left" ? "" : '<button type="button" class="bxs-rn" data-x="renew">Renew</button>'}</div>`;
    }).join("");
  }
  function repaintRows(){ const el = $("bxSl"); if (el) { el.innerHTML = rows(false); el.classList.toggle("sel", B.selecting); } paintFoot(); }

  /* ---------- Details ---------- */
  function detailsPane(){
    if (!B.cur.students) return '<div class="bx-load"><i class="bx-spin"></i></div>';
    const b = B.cur.batch;
    return formHtml(b, false) + `
      <div class="bx-card" style="margin-top:14px"><h4>Links</h4>
        <span class="bx-lbl">Students' link · they sign in</span>
        <div class="bx-link"><code>${esc(studentLink(b))}</code><button type="button" class="bx-mini" data-x="copy-s">Copy</button><button type="button" class="bx-mini" data-x="wa-group">WhatsApp</button></div>
        <span class="bx-lbl">Teacher's link · no sign-in</span>
        <div class="bx-link"><code>${esc(teacherLink(b))}</code><button type="button" class="bx-mini" data-x="copy-t">Copy</button></div>
        <p class="bx-help">Share the students' link in the batch's WhatsApp group. A student opens it only with their own WhatsApp number and date of birth, and only while their access lasts.</p>
      </div>`;
  }

  /* the batch form (new and edit) */
  function formHtml(b, isNew){
    const P = isNew ? "bn" : "bd", td = B.today || iso(today());
    const v = b || { name: "", course: "", language: "Malayalam", teacherId: "", days: ["Mon", "Tue", "Wed", "Thu", "Fri"], time: "", minutes: 60,
      startDate: td, dueDay: Math.min(28, pd(td).getUTCDate()), calTill: iso(addD(pd(td), 89)), meetLink: "", whatsapp: "", studyMaterial: "",
      graceDays: 3, capacity: 0, status: "Active", notes: "", subjects: [] };
    const cs = (B.courses || []).filter(c => c.active !== false);
    let copt = '<option value="">Choose the course</option>' + cs.map(c => `<option${c.name === v.course ? " selected" : ""}>${esc(c.name)}</option>`).join("");
    if (v.course && !cs.some(c => c.name === v.course)) copt += `<option selected>${esc(v.course)}</option>`;
    const lopt = (v.language && LANGS.indexOf(v.language) < 0 ? [v.language] : []).concat(LANGS).map(l => `<option${l === v.language ? " selected" : ""}>${esc(l)}</option>`).join("");
    let topt = '<option value="">No teacher yet</option>' + (B.teachers || []).map(t => `<option value="${esc(t.id)}"${t.id === v.teacherId ? " selected" : ""}>${esc(t.name)} · ${esc(t.id)}</option>`).join("");
    if (v.teacherId && !(B.teachers || []).some(t => t.id === v.teacherId)) topt += `<option value="${esc(v.teacherId)}" selected>${esc(v.teacherName || v.teacherId)} · ${esc(v.teacherId)}</option>`;
    const mins = [30, 45, 60, 75, 90, 120]; if (mins.indexOf(+v.minutes) < 0) mins.push(+v.minutes);
    const due = Array.from({ length: 28 }, (_, i) => i + 1).map(n => `<option value="${n}"${n === +v.dueDay ? " selected" : ""}>${ord(n)} of the month</option>`).join("");
    const grace = Array.from({ length: 11 }, (_, i) => i).map(n => `<option value="${n}"${n === +v.graceDays ? " selected" : ""}>${n === 0 ? "No grace" : n + (n === 1 ? " day" : " days")}</option>`).join("");
    const days = v.days || [];
    return `<div class="bx-form" data-p="${P}">
      <div class="bx-f full"><label for="${P}Name">Batch name</label><input class="bx-in" id="${P}Name" data-k="name" maxlength="60" autocomplete="off" placeholder="e.g. Evening Madrasa · Class 3" value="${esc(v.name)}"></div>
      <div class="bx-f"><label for="${P}Course">Course</label><select class="bx-in" id="${P}Course" data-k="course">${copt}</select></div>
      <div class="bx-f"><label for="${P}Lang">Language</label><select class="bx-in" id="${P}Lang" data-k="language">${lopt}</select></div>
      <div class="bx-f full" data-subjf hidden><span class="bx-lbl">Subjects</span><div class="bx-subj" data-subj-box></div></div>
      <div class="bx-f full"><label for="${P}Teacher">Teacher</label><select class="bx-in" id="${P}Teacher" data-k="teacherId">${topt}</select></div>
      <div class="bx-f full"><span class="bx-lbl">Class days <i data-daysn>· ${days.length} a week</i></span>
        <div class="bx-days" role="group" aria-label="Class days">${WD.map(d => `<button type="button" class="bx-day${days.indexOf(d) >= 0 ? " on" : ""}" data-day="${d}" aria-pressed="${days.indexOf(d) >= 0}">${d}</button>`).join("")}</div>
        <div class="bx-pre"><button type="button" data-pre="Mon,Tue,Wed,Thu,Fri">5 days · Mon–Fri</button><button type="button" data-pre="Mon,Wed,Fri">3 days · Mon Wed Fri</button><button type="button" data-pre="Tue,Thu,Sat">3 days · Tue Thu Sat</button><button type="button" data-pre="Sat,Sun">Sat · Sun</button></div></div>
      <div class="bx-f"><label for="${P}Time">Class time <i>· India time</i></label>
        <div class="bx-two"><input type="time" id="${P}Time" data-k="time" value="${esc(v.time)}"><select class="bx-in" data-k="minutes" aria-label="Minutes">${mins.map(m => `<option value="${m}"${m === +v.minutes ? " selected" : ""}>${m} min</option>`).join("")}</select></div></div>
      <div class="bx-f"><label for="${P}Start">Start date</label><input type="date" id="${P}Start" data-k="startDate" value="${esc(v.startDate)}"></div>
      <div class="bx-f"><label for="${P}Due">Due day</label><select class="bx-in" id="${P}Due" data-k="dueDay"${isNew ? ' data-auto="1"' : ""}>${due}</select>
        <span class="bx-help">Access runs from this day to the day before it next month — for everyone on the batch.</span></div>
      <div class="bx-f"><label for="${P}Cal">Calendar till</label><input type="date" id="${P}Cal" data-k="calTill" value="${esc(v.calTill)}"${isNew ? ' data-auto="1"' : ""}>
        <div class="bx-ext"><button type="button" class="bx-mini" data-ext="1">+1 month</button><button type="button" class="bx-mini" data-ext="2">+2</button><button type="button" class="bx-mini" data-ext="3">+3</button></div>
        <span class="bx-help">Class days show on the students' page until this day.</span></div>
      <div class="bx-f full"><label for="${P}Meet">Google Meet link</label><input class="bx-in" type="url" inputmode="url" id="${P}Meet" data-k="meetLink" autocomplete="off" placeholder="https://meet.google.com/…" value="${esc(v.meetLink)}"></div>
      <div class="bx-f full"><label for="${P}Wa">WhatsApp group link</label><input class="bx-in" type="url" inputmode="url" id="${P}Wa" data-k="whatsapp" autocomplete="off" placeholder="https://chat.whatsapp.com/…" value="${esc(v.whatsapp)}"></div>
      <div class="bx-f full"><span class="bx-lbl">Study material</span>
        <div class="bx-tools" style="margin:0"><span class="bx-help bx-smtxt" style="flex:1">${esc(smLabel(v.studyMaterial))}</span><button type="button" class="bx-mini" data-x="sm">Choose books</button></div>
        <input type="hidden" data-k="studyMaterial" value="${esc(v.studyMaterial)}"></div>
      <div class="bx-f"><label for="${P}Grace">Grace days <i>· after access ends</i></label><select class="bx-in" id="${P}Grace" data-k="graceDays">${grace}</select></div>
      <div class="bx-f"><label for="${P}Cap">Places <i>· 0 = no limit</i></label><input class="bx-in" type="number" inputmode="numeric" min="0" max="500" id="${P}Cap" data-k="capacity" value="${esc(v.capacity || 0)}"></div>
      ${isNew ? "" : `<div class="bx-f full"><span class="bx-lbl">Batch status</span><div class="bx-seg" data-stseg>${["Active", "Paused", "Ended"].map(s => `<button type="button" data-st="${s}" class="${s === v.status ? "on" : ""}">${s}</button>`).join("")}</div>
        <input type="hidden" data-k="status" value="${esc(v.status)}"><span class="bx-help">Paused or Ended: the students' link stops opening. Access dates stay as they are.</span></div>`}
      <div class="bx-f full"><label for="${P}Notes">Notes <i>· for the office</i></label><textarea class="bx-in" id="${P}Notes" data-k="notes" rows="2" maxlength="500">${esc(v.notes)}</textarea></div>
      <input type="hidden" data-k="subjects" value="${esc(JSON.stringify(v.subjects || []))}">
    </div>`;
  }
  function afterForm(form){
    if (!form) return;
    paintSubjects(form, false);
    if (form.dataset.p === "bd") B.form0 = JSON.stringify(readForm(form));
  }
  function paintSubjects(form, reset){
    const crs = form.querySelector('[data-k="course"]').value, c = (B.courses || []).find(x => x.name === crs);
    const list = (c && c.subjects) || [], hid = form.querySelector('[data-k="subjects"]');
    let on = []; try { on = JSON.parse(hid.value || "[]"); } catch (e) {}
    if (reset) { on = []; hid.value = "[]"; }
    const f = form.querySelector("[data-subjf]");
    f.hidden = !list.length;
    f.querySelector("[data-subj-box]").innerHTML = list.map(s => `<button type="button" data-subj="${esc(s)}" class="${on.indexOf(s) >= 0 ? "on" : ""}" aria-pressed="${on.indexOf(s) >= 0}">${esc(s)}</button>`).join("");
  }
  function readForm(form){
    const o = {};
    form.querySelectorAll("[data-k]").forEach(el => { o[el.dataset.k] = el.value; });
    o.days = [...form.querySelectorAll(".bx-day.on")].map(b => b.dataset.day);
    try { o.subjects = JSON.parse(o.subjects || "[]"); } catch (e) { o.subjects = []; }
    o.minutes = +o.minutes || 60; o.dueDay = +o.dueDay || 1; o.graceDays = +o.graceDays || 0; o.capacity = Math.max(0, parseInt(o.capacity, 10) || 0);
    o.name = String(o.name || "").trim(); o.meetLink = String(o.meetLink || "").trim(); o.whatsapp = String(o.whatsapp || "").trim();
    return o;
  }
  function checkForm(form){
    const o = readForm(form);
    const bad = (k, msg) => { const el = form.querySelector('[data-k="' + k + '"]'); if (el) { el.closest(".bx-f").classList.add("bad"); el.focus(); } toast(msg, true); return null; };
    form.querySelectorAll(".bx-f.bad").forEach(f => f.classList.remove("bad"));
    if (o.name.length < 2) return bad("name", "Give the batch a name");
    if (!o.course) return bad("course", "Choose the course");
    if (!o.days.length) { toast("Choose the class days", true); return null; }
    if (!o.time) return bad("time", "Set the class time");
    if (o.meetLink && !/^https?:\/\/\S+$/i.test(o.meetLink)) return bad("meetLink", "The Meet link should start with https://");
    if (o.whatsapp && !/^https?:\/\/\S+$/i.test(o.whatsapp)) return bad("whatsapp", "The WhatsApp group link should start with https://");
    if (!o.startDate) return bad("startDate", "Set the start date");
    if (o.calTill && o.calTill < o.startDate) return bad("calTill", "The calendar must end after the start date");
    return o;
  }
  function isDirty(){
    const form = document.querySelector('#bxSheet .bx-form[data-p="bd"]');
    return !!(form && B.form0 && JSON.stringify(readForm(form)) !== B.form0);
  }
  function markDirty(){ const s = $("bxSave"); if (s) s.disabled = !isDirty(); }
  function formClick(form, t){
    const day = t.closest("[data-day]");
    if (day) { const on = !day.classList.contains("on"); day.classList.toggle("on", on); day.setAttribute("aria-pressed", on); daysN(form); return true; }
    const pre = t.closest("[data-pre]");
    if (pre) { const set = pre.dataset.pre.split(","); form.querySelectorAll(".bx-day").forEach(b => { const on = set.indexOf(b.dataset.day) >= 0; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }); daysN(form); return true; }
    const ext = t.closest("[data-ext]");
    if (ext) {
      const inp = form.querySelector('[data-k="calTill"]'), base = pd(inp.value), td = today();
      inp.value = iso(addM(base && base > td ? base : td, +ext.dataset.ext)); delete inp.dataset.auto;
      toast("Calendar till " + fmt(inp.value, true)); markDirty(); return true;
    }
    const st = t.closest("[data-st]");
    if (st) { form.querySelectorAll("[data-st]").forEach(b => b.classList.toggle("on", b === st)); form.querySelector('[data-k="status"]').value = st.dataset.st; markDirty(); return true; }
    const sj = t.closest("[data-subj]");
    if (sj) {
      const hid = form.querySelector('[data-k="subjects"]'); let on = []; try { on = JSON.parse(hid.value || "[]"); } catch (e) {}
      const s = sj.dataset.subj, i = on.indexOf(s); if (i >= 0) on.splice(i, 1); else on.push(s);
      hid.value = JSON.stringify(on); sj.classList.toggle("on", i < 0); sj.setAttribute("aria-pressed", i < 0); markDirty(); return true;
    }
    if (t.closest('[data-x="sm"]')) { openSm(form); return true; }
    return false;
  }
  function daysN(form){ const n = form.querySelectorAll(".bx-day.on").length, el = form.querySelector("[data-daysn]"); if (el) el.textContent = "· " + n + " a week"; markDirty(); }
  function formChange(form, t){
    const k = t.dataset && t.dataset.k;
    if (k === "course") paintSubjects(form, true);
    if (k === "startDate") {
      const sd = pd(t.value); if (!sd) return;
      const due = form.querySelector('[data-k="dueDay"]'), cal = form.querySelector('[data-k="calTill"]');
      if (due.dataset.auto) due.value = String(Math.min(28, sd.getUTCDate()));
      if (cal.dataset.auto) cal.value = iso(addD(sd, 89));
    }
    if (k === "dueDay") delete t.dataset.auto;
    if (k === "calTill") delete t.dataset.auto;
    markDirty();
  }
  async function saveDetails(btn){
    const form = document.querySelector('#bxSheet .bx-form[data-p="bd"]'); if (!form) return;
    const o = checkForm(form); if (!o) return;
    busy(btn, true);
    const out = await call("batch_save", Object.assign({ batchId: B.cur.batch.batchId }, o));
    busy(btn, false);
    if (!ok(out)) { toast(errOf(out, "Could not save"), true); return; }
    B.form0 = "";
    toast("Saved");
    await refresh();
  }

  /* study material: the page's own picker (sm-picker.v2.js), shared with the class form */
  function smLabel(val){
    let a = [];
    try { a = typeof smParse === "function" ? (smParse(val || "") || []) : JSON.parse(val || "[]"); } catch (e) { a = []; }
    if (!a.length) return "No study material";
    let cat = null; try { cat = typeof SM_CATALOG !== "undefined" ? SM_CATALOG : null; } catch (e) {}
    const name = x => (cat && cat[x.course] && cat[x.course].title) || x.course;
    if (a.length === 1) return name(a[0]) + (a[0].lessons && a[0].lessons.length ? " · " + a[0].lessons.length + " lessons" : " · whole book");
    return a.length + " books: " + a.slice(0, 2).map(name).join(", ") + (a.length > 2 ? " +" + (a.length - 2) : "");
  }
  function openSm(form){
    if (typeof smBuild !== "function" || !$("smModal")) { toast("The study material list is not on this page", true); return; }
    let cur = []; try { cur = typeof smParse === "function" ? smParse(form.querySelector('[data-k="studyMaterial"]').value || "") : []; } catch (e) {}
    B.smFor = form;
    smBuild(cur || []);
    show("smModal");
  }
  function hookSm(){
    if (window.__bxSm || typeof window.updateSmSummary !== "function") return;
    const orig = window.updateSmSummary;
    window.updateSmSummary = function(){
      try { orig.apply(this, arguments); } catch (e) {}
      const form = B.smFor;
      if (!form || !form.isConnected || typeof smCollect !== "function") return;
      const val = typeof smStringify === "function" ? smStringify(smCollect()) : JSON.stringify(smCollect());
      const inp = form.querySelector('[data-k="studyMaterial"]');
      if (inp.value === val) return;
      inp.value = val;
      form.querySelector(".bx-smtxt").textContent = smLabel(val);
      markDirty();
    };
    window.__bxSm = true;
  }
  async function needCourses(){
    if (B.courses && B.courses.length) return B.courses;
    let list = [];
    try { if (typeof courses !== "undefined" && Array.isArray(courses) && courses.length) list = courses; } catch (e) {}
    if (!list.length && typeof fetchCourses === "function") {
      try { const o = await fetchCourses(); if (o && o.result === "success") list = o.courses || []; } catch (e) {}
    }
    B.courses = list;
    return list;
  }

  /* ---------- History ---------- */
  async function loadHist(force){
    const bid = B.cur.batch.batchId;
    if (!force && B.histFor === bid && B.hist) return;
    if (B.histFor === bid && B.hist === null && !force && B.histBusy) return;
    B.histFor = bid; B.hist = null; B.histBusy = true;
    let out = null;
    try { out = await mqAdminFn("log_list", { kind: "batch", ref: bid, limit: 300 }); } catch (e) {}
    B.histBusy = false;
    if (!B.cur || B.cur.batch.batchId !== bid) return;
    B.hist = ok(out) ? (out.rows || []) : { err: errOf(out, "Could not read the history") };
    if (B.tab === "history") { const body = $("bxBody"); body.innerHTML = `<div class="bx-pane in">${histPane()}</div>`; }
  }
  const HKIND = { renew: ["renewed", "access given", "access date set", "renewal undone"], people: ["joined", "joined again", "left", "paused", "active again", "removed from batch"] };
  function histPane(){
    if (!B.hist) return '<div class="bx-load"><i class="bx-spin"></i></div>';
    if (B.hist.err) return `<div class="bx-empty"><b>Could not read the history</b>${esc(B.hist.err)}</div>`;
    const pick = x => B.hf === "all" || (B.hf === "renew" ? HKIND.renew.indexOf(x.what) >= 0 : B.hf === "people" ? HKIND.people.indexOf(x.what) >= 0
      : HKIND.renew.indexOf(x.what) < 0 && HKIND.people.indexOf(x.what) < 0);
    const rows = B.hist.filter(pick);
    let h = `<div class="bx-chips">${[["all", "All"], ["renew", "Renewals"], ["people", "Joins & leaves"], ["batch", "Batch changes"]].map(([k, l]) =>
      `<button type="button" class="bx-chip${B.hf === k ? " on" : ""}" data-hf="${k}">${l}</button>`).join("")}</div>`;
    if (!rows.length) return h + '<div class="bx-empty">Nothing here yet.</div>';
    let last = "";
    rows.forEach(x => {
      const day = x.day || String(x.at || "").slice(0, 10);
      if (day !== last) { h += `<div class="bx-hday">${esc(fmt(day, true))}</div>`; last = day; }
      const t = histTxt(x);
      h += `<div class="bx-h"><i class="bx-hi ${t.i}" aria-hidden="true"></i><span><b>${esc(t.b)}</b><small>${esc(t.s)}</small>
        <em>${esc(String(x.by || "").replace(/@.*/, ""))}${x.at ? " · " + esc(whenTxt(x.at)) : ""}</em></span></div>`;
    });
    return h;
  }
  const FIELD = { "Name": "Name", "Course": "Course", "Language": "Language", "Days": "Class days", "Class Time": "Time", "Minutes": "Minutes",
    "Start Date": "Start date", "Due Day": "Due day", "Cal Till": "Calendar till", "Capacity": "Places", "Grace Days": "Grace days",
    "Meet Link": "Meet link", "WhatsApp Group Link": "WhatsApp group", "Study Material": "Study material", "Subjects": "Subjects" };
  function fval(k, v){
    if (v == null || v === "") return "—";
    if (k === "Days") return daysTxt(Array.isArray(v) ? v : []);
    if (k === "Class Time") return t12(v) || v;
    if (k === "Start Date" || k === "Cal Till") return fmt(v, true);
    if (k === "Due Day") return ord(+v);
    if (k === "Minutes") return v + " min";
    if (k === "Capacity") return +v ? v : "no limit";
    if (k === "Subjects") { let a = v; try { a = typeof v === "string" ? JSON.parse(v) : v; } catch (e) {} return Array.isArray(a) && a.length ? a.join(", ") : "none"; }
    return String(v);
  }
  function histTxt(x){
    const who = x.name || x.studentId || "";
    switch (x.what) {
      case "added": return { i: "", b: "Batch made", s: [x.course, x.teacherId ? "Teacher: " + tName(x.teacherId) : ""].filter(Boolean).join(" · ") };
      case "removed": return { i: "o", b: "Batch removed", s: "" };
      case "status": return { i: x.to === "Active" ? "" : "o", b: "Batch " + String(x.to || "").toLowerCase(), s: (x.from || "") + " → " + (x.to || "") };
      case "teacher added": case "teacher changed": case "teacher removed":
        return { i: "t", b: "Teacher " + x.what.replace("teacher ", ""), s: (x.from ? tName(x.from) + " → " : "") + (x.to ? tName(x.to) : "no teacher") };
      case "changed": {
        const ch = x.changes || {};
        return { i: "t", b: "Batch changed", s: Object.keys(ch).map(k => (FIELD[k] || k) + (ch[k] && ch[k].changed ? " changed" : ": " + fval(k, ch[k].from) + " → " + fval(k, ch[k].to))).join("; ") };
      }
      case "joined": return { i: "", b: who, s: "Joined the batch" };
      case "joined again": return { i: "", b: who, s: "Joined the batch again" };
      case "left": return { i: "o", b: who, s: "Left the batch" };
      case "paused": return { i: "m", b: who, s: "Paused" };
      case "active again": return { i: "", b: who, s: "Active again" };
      case "removed from batch": return { i: "o", b: who, s: "Removed from the batch" };
      case "access given": return { i: "r", b: who, s: "Access till " + fmt(x.till, true) };
      case "renewed": return { i: "r", b: who, s: "Renewed till " + fmt(x.till, true) + (+x.months ? " · " + x.months + (+x.months === 1 ? " month" : " months") : "") };
      case "access date set": return { i: "r", b: who, s: "Access set till " + fmt(x.till, true) };
      case "renewal undone": return { i: "o", b: who, s: "Renewal till " + fmt(x.was, true) + " undone · " + (x.till ? "now till " + fmt(x.till, true) : "no access now") };
    }
    return { i: "m", b: who || "Batch", s: x.what || "" };
  }

  /* ---------- the sheet's clicks ---------- */
  function onSheetClick(e){
    const d = $("bxSheet");
    if (e.target === d) { tryClose(); return; }
    const t = e.target;
    const tab = t.closest("[data-tab]");
    if (tab) { switchTab(tab.dataset.tab); return; }
    const form = t.closest(".bx-form");
    if (form && formClick(form, t)) return;
    const chip = t.closest("[data-f]");
    if (chip) { B.filter = chip.dataset.f; paintBody(false); return; }
    const hf = t.closest("[data-hf]");
    if (hf) { B.hf = hf.dataset.hf; $("bxBody").innerHTML = `<div class="bx-pane">${histPane()}</div>`; return; }
    const x = t.closest("[data-x]"); if (!x) return;
    const row = x.closest(".bxs"), sid = row && row.dataset.s;
    switch (x.dataset.x) {
      case "close": tryClose(); break;
      case "select": B.selecting = !B.selecting; if (!B.selecting) B.sel.clear(); paintBody(false); break;
      case "selclear": B.sel.clear(); repaintRows(); break;
      case "selrenew": if (B.sel.size) openRenew([...B.sel]); break;
      case "add": openAdd(); break;
      case "stu":
        if (B.selecting) {
          const s = B.cur.students.find(z => z.studentId === sid);
          if (!s || s.state === "left") return;
          if (B.sel.has(sid)) B.sel.delete(sid); else B.sel.add(sid);
          row.classList.toggle("on", B.sel.has(sid)); paintFoot();
        } else openStu(sid);
        break;
      case "renew": openRenew([sid]); break;
      case "save": saveDetails(x); break;
      case "chaton": chatSet("on"); break;
      case "mprev": case "mnext": shiftMonth(x.dataset.x === "mprev" ? -1 : 1); break;
      case "day": openDay(B.cur.batch.batchId, x.dataset.d); break;
      case "cover": planCover(); break;
      case "cvx": cancelCover(x.dataset.id); break;
      case "chatall": chatSet("all"); break;
      case "invvia": setOpt({ inviteVia: x.dataset.v }); break;
      case "invsend": inviteSheet(); break;
      case "tana": setOpt({ teacherAnalysis: !(B.opts && B.opts.teacherAnalysis) }); break;
      case "copy-s": copy(studentLink(B.cur.batch), "Students' link copied"); break;
      case "copy-t": copy(teacherLink(B.cur.batch), "Teacher's link copied"); break;
      case "wa-group": window.open("https://wa.me/?text=" + encodeURIComponent(signinText(B.cur.batch, null)), "_blank", "noopener"); break;
    }
  }
  function onSheetInput(e){
    if (e.target.id === "bxSq") { B.sq = e.target.value; repaintRows(); return; }
    if (e.target.closest(".bx-form")) markDirty();
  }
  function onSheetChange(e){ const form = e.target.closest(".bx-form"); if (form) formChange(form, e.target); }
  async function switchTab(tab){
    if (tab === B.tab) return;
    if (B.tab === "details" && isDirty() && !confirmDrop()) return;
    if (tab === "details") await needCourses();
    B.tab = tab; B.form0 = "";
    paintSheet(true);
  }
  function confirmDrop(){ return window.confirm("Leave without saving the changes?"); }
  function tryClose(){
    if (B.tab === "details" && isDirty() && !confirmDrop()) return;
    unmountChat();
    B.form0 = "";
    hide("bxSheet");
  }

  /* =================================================================
     RENEW
     ================================================================= */
  function openRenew(ids){
    const S = (B.cur.students || []).filter(s => ids.indexOf(s.studentId) >= 0 && s.state !== "left");
    if (!S.length) return;
    B.ren = { ids: S.map(s => s.studentId) };
    const d = overlay("bxRenew", "sm"), due = B.cur.batch.dueDay || 1;
    const one = S.length === 1 ? S[0] : null;
    const tills = n => {
      const g = {}; S.forEach(s => { const t = plan(s.till, n, due).till; g[t] = (g[t] || 0) + 1; });
      const k = Object.keys(g).sort();
      return k.length === 1 ? "till " + fmt(k[0]) : k.map(t => g[t] + " till " + fmt(t)).join(", ");
    };
    part("bxRenew", ".bx-hd").innerHTML = `<div class="bx-ht"><b>Renew access</b><small>${esc(one ? one.name + " · " + stTxt(one).t : S.length + " students")}</small></div>
      <button type="button" class="bx-ib" data-x="close" aria-label="Close">${IC.close}</button>`;
    part("bxRenew", ".bx-body").innerHTML = `<div class="bx-opts">
        <button type="button" class="bx-opt main" data-n="1"><b>1 month</b><span>${esc(tills(1))}</span></button>
        <div class="bx-opt-row"><button type="button" class="bx-opt" data-n="2"><b>2 months</b><span>${esc(tills(2))}</span></button>
          <button type="button" class="bx-opt" data-n="3"><b>3 months</b><span>${esc(tills(3))}</span></button></div></div>
      <div class="bx-f" style="margin-top:6px"><label class="bx-lbl" for="bxRd">Or till a date</label>
        <div class="bx-date"><input type="date" id="bxRd" value="${esc(plan(one ? one.till : "", 1, due).till)}"><button type="button" class="bx-mini gold" data-x="rdate">Set</button></div></div>
      <p class="bx-note">Renewal goes on from the day access ends — or from this month's due day (the <b>${ord(due)}</b>) if it has already ended. Everyone stays on the batch's due day.</p>`;
    part("bxRenew", ".bx-foot").innerHTML = "";
    if (!d._wired) {
      d._wired = true;
      d.addEventListener("click", e => {
        const n = e.target.closest("[data-n]"); if (n) { doRenew(+n.dataset.n, null, n); return; }
        const x = e.target.closest("[data-x]"); if (!x) return;
        if (x.dataset.x === "close") hide("bxRenew");
        if (x.dataset.x === "rdate") { const v = $("bxRd").value; if (!pd(v)) { toast("Choose a date", true); return; } doRenew(0, v, x); }
      });
    }
    show("bxRenew");
    setTimeout(() => { const m = d.querySelector(".bx-opt.main"); if (m && !("ontouchstart" in window)) m.focus(); }, 60);
  }
  async function doRenew(n, date, btn){
    const due = B.cur.batch.dueDay || 1, bid = B.cur.batch.batchId;
    const S = (B.cur.students || []).filter(s => B.ren.ids.indexOf(s.studentId) >= 0);
    const items = S.map(s => {
      if (date) return { studentId: s.studentId, expect: s.till || "", from: "", till: date, months: 0 };
      const p = plan(s.till, n, due);
      return { studentId: s.studentId, expect: s.till || "", from: p.from, till: p.till, months: n };
    });
    d_all(true);
    busy(btn, true, "Renewing…");
    const out = await call("batch_renew", { batchId: bid, items: items });
    busy(btn, false); d_all(false);
    if (!ok(out)) { toast(errOf(out, "Could not renew"), true); return; }
    const done = out.done || [], skipped = out.skipped || [];
    hide("bxRenew");
    B.sel.clear(); B.selecting = false;
    const nm = sid => ((B.cur.students || []).find(s => s.studentId === sid) || {}).name || sid;
    const msg = done.length === 1 ? "Renewed " + nm(done[0].studentId) + " till " + fmt(done[0].till) : "Renewed " + done.length + " students";
    const rowIds = done.map(x => x.rowId);
    await refresh(bid, done.map(x => x.studentId));
    if (skipped.length) toast((done.length ? msg + " · " : "") + skipped.length + " not renewed — " + (skipped[0].why === "changed" ? "changed by someone else, check and try again" : skipped[0].why), true);
    else if (done.length) toast(msg, false, () => undo(bid, rowIds));
    function d_all(on){ document.querySelectorAll("#bxRenew .bx-opt, #bxRenew [data-x=rdate]").forEach(b => { if (b !== btn) b.disabled = on; }); }
  }
  async function undo(bid, rowIds){
    const out = await call("batch_undo", { batchId: bid, rowIds: rowIds });
    if (!ok(out)) { toast(errOf(out, "Could not undo"), true); return; }
    const n = (out.done || []).length, sk = (out.skipped || []).length;
    toast(n ? "Undone" + (sk ? " · " + sk + " had a newer change and stayed" : "") : "Nothing to undo — there is a newer change", !n);
    if (B.cur && B.cur.batch.batchId === bid) await refresh(bid, (out.done || []).map(x => x.studentId));
    else load(true);
    if (B.stu && $("bxStu") && $("bxStu").classList.contains("show")) paintStu();
  }

  /* =================================================================
     ONE STUDENT
     ================================================================= */
  function openStu(sid){
    B.stu = { sid: sid, edit: false, ask: "" };
    overlay("bxStu", "sm tall");
    wireStu();
    paintStu();
    show("bxStu");
  }
  function stuNow(){ return (B.cur.students || []).find(s => s.studentId === B.stu.sid); }
  function paintStu(){
    const s = stuNow(); if (!s) { hide("bxStu"); return; }
    const t = stTxt(s), b = B.cur.batch;
    part("bxStu", ".bx-hd").innerHTML = `<span class="bx-av" aria-hidden="true">${esc(ini(s.name))}</span>
      <div class="bx-ht"><b>${esc(s.name)}</b><small>${esc(s.studentId)}${s.joined ? " · joined " + esc(fmt(s.joined)) : ""}</small></div>
      <button type="button" class="bx-ib" data-x="close" aria-label="Close">${IC.close}</button>`;
    const acc = s.access || [];
    const big = s.state === "none" ? "No access yet" : s.state === "left" ? "Left the batch" : s.till ? "Till " + fmt(s.till, true) : "—";
    const sub = s.state === "due" || s.state === "ok" ? (s.daysLeft === 0 ? "Last day today" : s.daysLeft + (s.daysLeft === 1 ? " day left" : " days left"))
      : s.state === "grace" ? "Ended — can still join for a few days" : s.state === "locked" ? "Cannot join the class now" : s.state === "paused" ? "Paused — cannot join" : "";
    const ask = B.stu.ask;
    let h = `<div class="bx-card"><div class="bx-big"><div><b>${esc(big)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</div><i class="bx-pill ${t.c}">${esc(t.p)}</i></div>
      ${s.state === "left" ? "" : `<div class="bx-acts"><button type="button" class="btn-solid" data-x="renew">Renew access</button></div>`}</div>
    <div class="bx-card"><h4>On this batch</h4><div class="bx-seg st">${[["Active", ""], ["Paused", "p"], ["Left", "l"]].map(([v, c]) =>
      `<button type="button" class="${c}${s.status === v ? " on" : ""}" data-status="${v}">${v}</button>`).join("")}</div>
      ${ask ? `<div class="bx-confirm">${ask === "Left" ? `<b>${esc(s.name)}</b> leaves the batch. Their sign-in stops on every phone. The access history stays.`
        : `<b>${esc(s.name)}</b> keeps the place but cannot open the class until made active again.`}
        <div class="bx-acts"><button type="button" class="btn-solid${ask === "Left" ? " danger" : ""}" data-x="status-yes">Yes, ${ask === "Left" ? "mark as left" : "pause"}</button><button type="button" class="bx-mini" data-x="status-no">Cancel</button></div></div>`
        : `<p class="bx-help" style="margin-top:8px">${s.status === "Left" ? "Not on the batch. Make active to bring them back (it takes a place)." : s.status === "Paused" ? "Keeps the place; cannot open the class." : "Opens the class while access lasts."}</p>`}</div>`;
    h += B.stu.edit ? stuEditHtml(s) : `<div class="bx-card"><h4>Sign-in</h4><div class="bx-kv">
        <span>WhatsApp</span><b>${esc(phoneTxt(s.cc, s.whatsapp) || "—")}</b>
        <span>Birth date</span><b>${esc(s.dob ? fmt(s.dob, true) : "—")}</b>
        ${s.guardian ? `<span>Guardian</span><b>${esc(s.guardian)}</b>` : ""}
        <span>Signed in</span><b>${s.devices ? s.devices + (s.devices === 1 ? " phone" : " phones") : "not yet"}</b></div>
      ${s.canSignIn ? "" : '<p class="bx-help warn" style="margin-top:10px">Add the WhatsApp number and the date of birth — without them the student cannot sign in.</p>'}
      <div class="bx-acts">${s.canSignIn && s.whatsapp ? `<button type="button" class="bx-mini gold" data-x="wa">WhatsApp the link</button>` : ""}
        <button type="button" class="bx-mini" data-x="copymsg">Copy message</button>
        <button type="button" class="bx-mini" data-x="edit">Edit details</button>
        ${s.devices ? `<button type="button" class="bx-mini danger" data-x="signout">Sign out</button>` : ""}</div></div>`;
    h += `<div class="bx-card"><h4>Access history</h4>${acc.length ? acc.map((a, i) => `<div class="bx-acc${i ? " old" : ""}"><span>
        <b>${a.kind === "first" ? "Access" : a.kind === "set" ? "Set" : "Renewed"} till ${esc(fmt(a.till, true))}${+a.months ? " · " + a.months + (+a.months === 1 ? " month" : " months") : ""}</b>
        <small>${a.from ? "from " + esc(fmt(a.from)) + " · " : ""}${esc(String(a.by || "").replace(/@.*/, ""))}${a.at ? " · " + esc(whenTxt(a.at)) : ""}</small></span>
        ${i === 0 ? `<button type="button" class="bx-mini" data-x="undo" data-row="${esc(a.rowId)}">Undo</button>` : ""}</div>`).join("")
      : '<p class="bx-help">No access given yet.</p>'}</div>`;
    part("bxStu", ".bx-body").innerHTML = `<div class="bx-pane">${h}</div>`;
    part("bxStu", ".bx-foot").innerHTML = B.stu.edit ? `<button type="button" class="bx-mini" data-x="edit-no">Cancel</button><button type="button" class="btn-solid" data-x="edit-save">Save details</button>` : "";
  }
  function stuEditHtml(s){
    const cc = s.cc || "91";
    const ccs = (CCS.some(c => c[0] === cc) ? CCS : [[cc, "+" + cc]].concat(CCS)).map(([v, l]) => `<option value="${v}"${v === cc ? " selected" : ""}>${esc(l)}</option>`).join("");
    return `<div class="bx-card"><h4>Edit details</h4><div class="bx-form" data-se style="grid-template-columns:1fr">
      <div class="bx-f"><label for="seName">Name</label><input class="bx-in" id="seName" data-e="name" value="${esc(s.name)}" autocomplete="off"></div>
      <div class="bx-f"><label for="seWa">WhatsApp number</label><div class="bx-ph"><select class="bx-in" data-e="whatsappCC" aria-label="Country code">${ccs}</select>
        <input class="bx-in" id="seWa" type="tel" inputmode="tel" data-e="whatsapp" value="${esc(s.whatsapp)}" autocomplete="off"></div></div>
      <div class="bx-f"><label for="seDob">Date of birth</label><input type="date" id="seDob" data-e="dob" value="${esc(s.dob)}"></div>
      <div class="bx-f"><label for="seGd">Guardian</label><input class="bx-in" id="seGd" data-e="guardian" value="${esc(s.guardian)}" autocomplete="off"></div>
      <p class="bx-help">The student's details are the same everywhere in the class sheet.</p></div></div>`;
  }
  function wireStu(){
    const d = $("bxStu"); if (d._wired) return; d._wired = true;
    d.addEventListener("click", async e => {
      const st = e.target.closest("[data-status]");
      if (st) {
        const s = stuNow(), v = st.dataset.status;
        if (!s || s.status === v) return;
        if (v === "Active") { setStatus(v, st); return; }
        B.stu.ask = v; paintStu(); return;
      }
      const x = e.target.closest("[data-x]"); if (!x) return;
      const s = stuNow(); if (!s) return;
      switch (x.dataset.x) {
        case "close": hide("bxStu"); break;
        case "renew": openRenew([s.studentId]); break;
        case "status-yes": setStatus(B.stu.ask, x); break;
        case "status-no": B.stu.ask = ""; paintStu(); break;
        case "wa": window.open("https://wa.me/" + digits(s.cc || "91") + digits(s.whatsapp) + "?text=" + encodeURIComponent(signinText(B.cur.batch, s)), "_blank", "noopener"); break;
        case "copymsg": copy(signinText(B.cur.batch, s), "Message copied — paste it in WhatsApp"); break;
        case "edit": B.stu.edit = true; paintStu(); break;
        case "edit-no": B.stu.edit = false; paintStu(); break;
        case "edit-save": saveStu(x); break;
        case "signout": {
          if (!window.confirm("Sign " + s.name + " out on every phone? They sign in again with the WhatsApp number and date of birth.")) return;
          busy(x, true, "…");
          const out = await call("resetdevices", { batchId: B.cur.batch.batchId, studentId: s.studentId });
          busy(x, false);
          if (!ok(out)) { toast(errOf(out, "Could not sign out"), true); return; }
          toast("Signed out on every phone"); await refresh(); paintStu(); break;
        }
        case "undo": {
          busy(x, true, "…");
          await undo(B.cur.batch.batchId, [x.dataset.row]);
          paintStu(); break;
        }
      }
    });
  }
  async function setStatus(v, btn){
    const s = stuNow(); if (!s) return;
    busy(btn, true, "…");
    const out = await call("batch_status", { batchId: B.cur.batch.batchId, studentId: s.studentId, status: v });
    busy(btn, false);
    if (!ok(out)) { toast(errOf(out, "Could not change it"), true); return; }
    B.stu.ask = "";
    toast(s.name + (v === "Left" ? " left the batch" : v === "Paused" ? " is paused" : " is active"));
    await refresh(null, [s.studentId]); paintStu();
  }
  async function saveStu(btn){
    const s = stuNow(), box = $("bxStu").querySelector("[data-se]"); if (!s || !box) return;
    const now = {}; box.querySelectorAll("[data-e]").forEach(el => { now[el.dataset.e] = String(el.value || "").trim(); });
    now.whatsapp = digits(now.whatsapp);
    const was = { name: s.name, whatsappCC: s.cc || "91", whatsapp: digits(s.whatsapp), dob: s.dob || "", guardian: s.guardian || "" };
    const f = {}; Object.keys(now).forEach(k => { if (now[k] !== String(was[k] || "")) f[k] = now[k]; });
    if (!Object.keys(f).length) { B.stu.edit = false; paintStu(); return; }
    if (f.name !== undefined && f.name.length < 2) { toast("Type the student's name", true); return; }
    if (f.whatsapp !== undefined && f.whatsapp && f.whatsapp.length < 7) { toast("The WhatsApp number looks short", true); return; }
    busy(btn, true);
    let out = null;
    try { out = await mqAdminFn("student_edit", { studentId: s.studentId, fields: f }); } catch (e) {}
    busy(btn, false);
    if (!ok(out)) { toast(errOf(out, "Could not save the details"), true); return; }
    B.stu.edit = false;
    toast("Details saved");
    await refresh(); paintStu();
  }

  /* =================================================================
     ADD STUDENTS
     ================================================================= */
  function openAdd(){
    B.add = { mode: "old", pick: null, acc: "1", date: "", q: "", res: [], dup: null, confirmNew: false,
      req: "bx-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7), t: null };
    overlay("bxAdd", "sm tall");
    wireAdd();
    paintAdd();
    show("bxAdd");
  }
  function addTill(){
    const A = B.add, due = B.cur.batch.dueDay || 1;
    const prev = A.pick ? (B.cur.students || []).find(s => s.studentId === A.pick.id) : null;
    return n => plan(prev ? prev.till : "", n, due);
  }
  function paintAdd(){
    const A = B.add, b = B.cur.batch, pl = addTill();
    part("bxAdd", ".bx-hd").innerHTML = `<div class="bx-ht"><b>Add a student</b><small>${esc(b.name)}</small></div>
      <button type="button" class="bx-ib" data-x="close" aria-label="Close">${IC.close}</button>`;
    const ccs = CCS.map(([v, l]) => `<option value="${v}"${v === "91" ? " selected" : ""}>${esc(l)}</option>`).join("");
    const who = A.mode === "old" ? `<label class="bx-find" style="margin-top:12px">${IC.search}<input id="bxAq" type="search" placeholder="Name, MQ number or phone" autocomplete="off" value="${esc(A.q)}"></label>
        <div class="bx-res" id="bxAres">${resHtml()}</div>`
      : `<div class="bx-form" data-an style="grid-template-columns:1fr;margin-top:12px">
        <div class="bx-f"><label for="anName">Name</label><input class="bx-in" id="anName" data-n="name" autocomplete="off" placeholder="Student's full name"></div>
        <div class="bx-f"><label for="anWa">WhatsApp number <i>· for sign-in</i></label><div class="bx-ph"><select class="bx-in" data-n="whatsappCC" aria-label="Country code">${ccs}</select>
          <input class="bx-in" id="anWa" type="tel" inputmode="tel" data-n="whatsapp" autocomplete="off" placeholder="98765 43210"></div></div>
        <div class="bx-f"><label for="anDob">Date of birth <i>· for sign-in</i></label><input type="date" id="anDob" data-n="dob" max="${esc(B.today)}"></div>
        <div class="bx-two"><div class="bx-f"><label for="anGd">Guardian</label><input class="bx-in" id="anGd" data-n="guardian" autocomplete="off"></div>
          <div class="bx-f"><label for="anGen">Gender</label><select class="bx-in" id="anGen" data-n="gender"><option value="">—</option><option>Male</option><option>Female</option></select></div></div>
        <div class="bx-f"><label for="anEm">Email <i>· optional</i></label><input class="bx-in" id="anEm" type="email" data-n="email" autocomplete="off"></div>
        <div class="bx-f"><label for="anAd">Address <i>· optional</i></label><input class="bx-in" id="anAd" data-n="address" autocomplete="off"></div>
        <p class="bx-help">A new admission number comes from the same series as individual classes.</p></div>`;
    const accs = [["1", "1 month", "till " + fmt(pl(1).till)], ["2", "2 months", "till " + fmt(pl(2).till)], ["3", "3 months", "till " + fmt(pl(3).till)], ["date", "Pick a date", ""], ["none", "Not yet", ""]];
    part("bxAdd", ".bx-body").innerHTML = `<div class="bx-pane"><div class="bx-seg">${[["old", "From the class sheet"], ["new", "New student"]].map(([k, l]) =>
        `<button type="button" data-mode="${k}" class="${A.mode === k ? "on" : ""}">${l}</button>`).join("")}</div>${who}
      <div class="bx-card" style="margin-top:14px"><h4>Access</h4><div class="bx-pre" style="gap:8px">${accs.map(([k, l, s]) =>
        `<button type="button" data-acc="${k}" class="bx-mini${A.acc === k ? " on" : ""}" style="min-height:44px">${l}${s ? ` <span style="opacity:.75;font-weight:600">· ${esc(s)}</span>` : ""}</button>`).join("")}</div>
        ${A.acc === "date" ? `<div class="bx-date" style="margin-top:10px"><input type="date" id="bxAd" value="${esc(A.date || pl(1).till)}"></div>` : ""}
        <p class="bx-help" style="margin-top:8px">${A.acc === "none" ? "On the batch, but cannot open the class until renewed." : "The batch's due day is the " + ord(b.dueDay || 1) + "; access ends the day before a due day."}</p></div>
      <div id="bxAdup">${dupHtml()}</div></div>`;
    part("bxAdd", ".bx-foot").innerHTML = `<button type="button" class="btn-solid" data-x="add-go">Add to batch</button>`;
  }
  function resHtml(){
    const A = B.add;
    if (A.q.trim().length < 2) return '<p class="bx-help" style="padding:6px 2px">Type at least two letters of the name, the MQ number or the phone.</p>';
    if (A.busy) return '<div class="bx-load" style="padding:16px 0"><i class="bx-spin"></i></div>';
    if (!A.res.length) return '<p class="bx-help" style="padding:6px 2px">No student found. Use “New student”.</p>';
    return A.res.map(r => {
      const info = [r.id, r.whatsapp ? "••" + digits(r.whatsapp).slice(-4) : "no WhatsApp", r.dob ? "" : "no birth date",
        r.batches && r.batches.length ? "in " + r.batches.join(", ") : "", r.classes ? r.classes + " class" + (r.classes === 1 ? "" : "es") : ""].filter(Boolean).join(" · ");
      return `<button type="button" class="bx-r${A.pick && A.pick.id === r.id ? " on" : ""}" data-pick="${esc(r.id)}"${r.onBatch ? " disabled" : ""}>
        <span class="bxs-av" aria-hidden="true">${esc(ini(r.name))}</span><span><b>${esc(r.name)}${r.onBatch ? " · on this batch" : ""}</b><small>${esc(info)}</small></span></button>`;
    }).join("");
  }
  function dupHtml(){
    const D = B.add.dup; if (!D) return "";
    return `<div class="bx-dup"><p>Already in the class sheet — the same ${esc(D[0].why === "Same number" ? "number" : "name")}:</p>
      ${D.map(m => `<button type="button" class="bx-r" data-usedup="${esc(m.id)}" data-name="${esc(m.name)}"><span class="bxs-av" aria-hidden="true">${esc(ini(m.name))}</span>
        <span><b>${esc(m.name)} · use this student</b><small>${esc([m.id, m.phone ? "••" + digits(m.phone).slice(-4) : "", m.why].filter(Boolean).join(" · "))}</small></span></button>`).join("")}
      <div class="bx-acts"><button type="button" class="bx-mini" data-x="add-new-anyway">It's a different student — add new</button></div></div>`;
  }
  function wireAdd(){
    const d = $("bxAdd"); if (d._wired) return; d._wired = true;
    d.addEventListener("click", e => {
      const A = B.add; if (!A) return;
      const m = e.target.closest("[data-mode]"); if (m) { A.mode = m.dataset.mode; A.dup = null; paintAdd(); if (A.mode === "old") setTimeout(() => $("bxAq") && $("bxAq").focus(), 30); return; }
      const p = e.target.closest("[data-pick]"); if (p && !p.disabled) { const r = A.res.find(z => z.id === p.dataset.pick); A.pick = r ? { id: r.id, name: r.name } : null; keepNew(() => paintAdd()); return; }
      const a = e.target.closest("[data-acc]"); if (a) { if (A.acc === "date") { const di = $("bxAd"); if (di) A.date = di.value; } A.acc = a.dataset.acc; keepNew(() => paintAdd()); return; }
      const u = e.target.closest("[data-usedup]"); if (u) { A.mode = "old"; A.pick = { id: u.dataset.usedup, name: u.dataset.name }; A.q = u.dataset.name; A.dup = null; A.res = [{ id: A.pick.id, name: A.pick.name }]; paintAdd(); search(); return; }
      const x = e.target.closest("[data-x]"); if (!x) return;
      if (x.dataset.x === "close") hide("bxAdd");
      if (x.dataset.x === "add-go") addGo(x);
      if (x.dataset.x === "add-new-anyway") { A.confirmNew = true; A.dup = null; addGo(d.querySelector('[data-x="add-go"]')); }
    });
    d.addEventListener("input", e => {
      if (e.target.id !== "bxAq") return;
      const A = B.add; A.q = e.target.value; A.pick = null;
      clearTimeout(A.t); A.t = setTimeout(search, 260);
    });
  }
  /* repainting the add sheet keeps what was typed in "New student" */
  function keepNew(fn){
    const box = $("bxAdd").querySelector("[data-an]"), vals = {};
    if (box) box.querySelectorAll("[data-n]").forEach(el => { vals[el.dataset.n] = el.value; });
    fn();
    const nb = $("bxAdd").querySelector("[data-an]");
    if (nb) nb.querySelectorAll("[data-n]").forEach(el => { if (vals[el.dataset.n] !== undefined) el.value = vals[el.dataset.n]; });
  }
  async function search(){
    const A = B.add; if (!A) return;
    const q = A.q.trim();
    if (q.length < 2) { A.res = []; const el = $("bxAres"); if (el) el.innerHTML = resHtml(); return; }
    A.busy = true; const el0 = $("bxAres"); if (el0) el0.innerHTML = resHtml();
    const out = await call("batch_find", { batchId: B.cur.batch.batchId, q: q });
    if (!B.add || B.add.q.trim() !== q) return;
    A.busy = false;
    A.res = ok(out) ? (out.rows || []) : [];
    const el = $("bxAres"); if (el) el.innerHTML = ok(out) ? resHtml() : `<p class="bx-help warn">${esc(errOf(out))}</p>`;
  }
  async function addGo(btn){
    const A = B.add, b = B.cur.batch, pl = addTill();
    const body = { batchId: b.batchId };
    if (A.mode === "old") {
      if (!A.pick) { toast("Choose the student", true); return; }
      body.studentId = A.pick.id;
    } else {
      const st = {}; $("bxAdd").querySelectorAll("[data-an] [data-n]").forEach(el => { st[el.dataset.n] = String(el.value || "").trim(); });
      st.whatsapp = digits(st.whatsapp);
      if (st.name.length < 2) { toast("Type the student's name", true); $("anName").focus(); return; }
      if (st.whatsapp && st.whatsapp.length < 7) { toast("The WhatsApp number looks short", true); return; }
      if (st.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(st.email)) { toast("The email does not look right", true); return; }
      if ((!st.whatsapp || !st.dob) && !A.warned) { A.warned = true; toast("Without the WhatsApp number and date of birth they cannot sign in — tap again to add anyway", true); return; }
      st.reqId = A.req;
      if (A.confirmNew) st.confirmNew = "true";
      body.student = st;
    }
    if (A.acc === "date") {
      const v = ($("bxAd") || {}).value || "";
      if (!pd(v)) { toast("Choose the access date", true); return; }
      Object.assign(body, { till: v, months: 0, from: "" });
    } else if (A.acc !== "none") {
      const p = pl(+A.acc); Object.assign(body, { till: p.till, from: p.from, months: +A.acc });
    }
    busy(btn, true, "Adding…");
    const out = await call("batch_enrol", body);
    busy(btn, false);
    if (out && out.result === "duplicate") { A.dup = out.matches || []; $("bxAdup").innerHTML = dupHtml(); $("bxAdup").scrollIntoView({ block: "nearest", behavior: still() ? "auto" : "smooth" }); return; }
    if (!ok(out)) { toast(errOf(out, "Could not add the student"), true); return; }
    hide("bxAdd");
    B.filter = "all"; B.sq = "";
    toast((out.name || "Student") + " added" + (out.newStudent ? " · " + out.studentId : ""));
    await refresh(b.batchId, [out.studentId]);
  }

  /* =================================================================
     A NEW BATCH
     ================================================================= */
  async function openNew(){
    const d = overlay("bxNew", "tall");
    part("bxNew", ".bx-hd").innerHTML = `<div class="bx-ht"><b>New batch</b><small>Course, teacher, class days and time</small></div>
      <button type="button" class="bx-ib" data-x="close" aria-label="Close">${IC.close}</button>`;
    part("bxNew", ".bx-body").innerHTML = '<div class="bx-load"><i class="bx-spin"></i></div>';
    part("bxNew", ".bx-foot").innerHTML = `<button type="button" class="btn-solid" data-x="create">Create batch</button>`;
    if (!d._wired) {
      d._wired = true;
      d.addEventListener("click", e => {
        const form = e.target.closest(".bx-form");
        if (form && formClick(form, e.target)) return;
        const x = e.target.closest("[data-x]"); if (!x) return;
        if (x.dataset.x === "close") hide("bxNew", () => { part("bxNew", ".bx-body").innerHTML = ""; });
        if (x.dataset.x === "create") createBatch(x);
      });
      d.addEventListener("change", e => { const form = e.target.closest(".bx-form"); if (form) formChange(form, e.target); });
    }
    show("bxNew");
    await needCourses();
    if (!B.batches) await load(true);
    part("bxNew", ".bx-body").innerHTML = `<div class="bx-pane in">${formHtml(null, true)}</div>`;
    afterForm(part("bxNew", ".bx-form"));
    setTimeout(() => { const n = $("bnName"); if (n && !("ontouchstart" in window)) n.focus(); }, 80);
  }
  async function createBatch(btn){
    const form = part("bxNew", ".bx-form"); if (!form) return;
    const o = checkForm(form); if (!o) return;
    delete o.status;
    busy(btn, true, "Creating…");
    const out = await call("batch_save", o);
    busy(btn, false);
    if (!ok(out)) { toast(errOf(out, "Could not create the batch"), true); return; }
    hide("bxNew", () => { part("bxNew", ".bx-body").innerHTML = ""; });
    if (B.batches) B.batches.push(Object.assign({ counts: { total: 0 } }, out.batch));
    paintList(false);
    toast("Batch made — now add its students");
    openBatch(out.batchId, "students");
  }

  /* go */
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();

  /* =================================================================
     ATTENDANCE (v3). The admin part: was the class held (counts for the teacher).
     The student marks (count for the students). Server: clsdemo_batt_a.
     ================================================================= */
  const ST = { held: "Held", sub: "Sub", absent: "Absent", off: "Off" };
  const STL = { held: "Held", sub: "Substitute", absent: "Teacher absent", off: "No class" };
  const AT = { date: "", today: "", items: null, busy: false, teachers: null, day: null, marks: {}, month: "", mdata: null, mFor: "", pick: null };
  async function batt(action, body){
    let out; try { out = await mqAdminFn("batt_a", Object.assign({ action }, body || {})); } catch (e) { out = null; }
    return out || { result: "error", error: "No connection" };
  }
  const todayIso = () => AT.today || B.today || iso(today());
  function dlab(s){ const d = pd(s); if (!d) return s || ""; return WD[(d.getUTCDay() + 6) % 7] + ", " + d.getUTCDate() + " " + MON[d.getUTCMonth()]; }
  function attSheet(id, cls){
    let d = $(id); if (d) return d;
    d = document.createElement("div"); d.className = "modal-backdrop bx-back"; d.id = id;
    d.innerHTML = `<div class="bx-pan ${cls || ""}" role="dialog" aria-modal="true"><span class="bx-grab" aria-hidden="true"></span><div class="ba-in"></div></div>`;
    document.body.appendChild(d);
    return d;
  }
  function segHtml(it, future){
    return `<div class="ba-seg" role="group" aria-label="Was the class held?">${Object.keys(ST).map(k =>
      `<button type="button" data-st="${k}" class="s-${k}${it.status === k ? " on" : ""}"${(future && k !== "off") || it._busy ? " disabled" : ""} aria-pressed="${it.status === k}">${ST[k]}</button>`).join("")}</div>`;
  }
  function rowState(it){
    if (it.status === "sub") return "Substitute · " + (it.takenByName || "");
    if (it.status === "held") return "Held by " + (it.takenByName || it.teacherName || "the teacher");
    if (it.status === "absent") return "Teacher absent · no class";
    if (it.status === "off") return "No class";
    return it.scheduled === false ? "Extra day" : "Not marked yet";
  }
  function stuChip(it){
    if (it.status === "absent" || it.status === "off") return "";
    if (!it.present && !it.absent) return `<span class="ba-chip">Students not marked</span>`;
    return `<span class="ba-chip ok">${it.present}/${it.total} present${it.absent ? " · " + it.absent + " absent" : ""}</span>`;
  }

  /* --- the day list: every batch with a class that day --- */
  async function openAtt(date){
    const d = attSheet("bxAtt", "tall");
    if (!d._wired) { d._wired = true; d.addEventListener("click", onAttClick); }
    AT.date = date || AT.date || todayIso();
    paintAtt(); show("bxAtt"); await loadAtt();
  }
  async function loadAtt(){
    AT.busy = true; paintAtt();
    const want = AT.date, out = await batt("day", { date: want });
    if (want !== AT.date) return;
    AT.busy = false;
    if (out.result === "success") { AT.items = out.items || []; AT.today = out.today || AT.today; }
    else { AT.items = AT.items || []; toast(out.error || "Could not load", true); }
    paintAtt();
  }
  function paintAtt(){
    const d = $("bxAtt"); if (!d) return;
    const td = todayIso(), isToday = AT.date === td, future = AT.date > td, list = AT.items;
    d.querySelector(".ba-in").innerHTML = `<div class="bx-hd"><button type="button" class="bx-ib" data-a="close" aria-label="Close">${IC.close}</button>
        <div class="bx-ht"><b>Batch attendance</b><small>You mark the class · the teacher marks the students</small></div></div>
      <div class="ba-date"><button type="button" class="bx-ib" data-a="prev" aria-label="Day before">‹</button>
        <label class="ba-dl"><b>${esc(dlab(AT.date))}</b><small>${isToday ? "Today" : future ? "Coming up" : esc(fmt(AT.date, true))}</small><input type="date" id="baDate" value="${esc(AT.date)}" aria-label="Pick a day"></label>
        <button type="button" class="bx-ib" data-a="next" aria-label="Next day">›</button>
        ${isToday ? "" : `<button type="button" class="bx-mini" data-a="today">Today</button>`}</div>
      <div class="bx-body ba-list${AT.busy && list ? " busy" : ""}">${list == null ? '<div class="bx-load"><i class="bx-spin"></i></div>' :
        !list.length ? '<div class="bx-empty"><b>No batch class this day</b>Batches show here on their class days.</div>' :
        list.map((it, i) => `<div class="ba-row st-${it.status || "none"}" data-b="${esc(it.batchId)}" style="--i:${i}">
          <div class="ba-top"><b>${esc(it.batchId)}</b><span>${esc(t12(it.time))}${it.minutes ? " · " + esc(it.minutes) + " min" : ""}</span></div>
          <div class="ba-nm">${esc(it.name)} · ${esc(it.teacherName || "No teacher")}</div>
          ${segHtml(it, future)}
          <div class="ba-ft"><span class="ba-sx">${esc(rowState(it))}</span>${it.plannedSub && it.status !== "sub" ? `<span class="ba-chip w">Cover: ${esc(it.plannedSub.name)}</span>` : ""}${stuChip(it)}
            <button type="button" class="bx-mini" data-a="stu">Students</button></div>
        </div>`).join("")}</div>`;
    const inp = d.querySelector("#baDate");
    if (inp) {
      inp.onclick = () => { try { inp.showPicker(); } catch (e) {} };
      inp.onchange = () => { if (inp.value) { AT.date = inp.value; AT.items = null; loadAtt(); } };
    }
  }
  function shiftDay(n){ AT.date = iso(addD(pd(AT.date), n)); AT.items = null; loadAtt(); }
  function onAttClick(e){
    const d = $("bxAtt"); if (e.target === d) { hide("bxAtt"); return; }
    const a = e.target.closest("[data-a]"), sb = e.target.closest("[data-st]"), row = e.target.closest(".ba-row");
    if (sb && row) { setStatus(row.dataset.b, AT.date, sb.dataset.st); return; }
    if (!a) return;
    switch (a.dataset.a) {
      case "close": hide("bxAtt"); break;
      case "prev": shiftDay(-1); break;
      case "next": shiftDay(1); break;
      case "today": AT.date = todayIso(); AT.items = null; loadAtt(); break;
      case "stu": if (row) openDay(row.dataset.b, AT.date); break;
    }
  }
  function findDay(bid, date){
    if (AT.day && AT.day.batchId === bid && AT.day.day === date) return AT.day;
    const a = (AT.items || []).find(x => x.batchId === bid && x.day === date); if (a) return a;
    const m = AT.mdata && AT.mdata.batchId === bid ? AT.mdata.days.find(x => x.day === date) : null;
    return m || { batchId: bid, day: date, status: "" };
  }
  function repaintAll(){ paintAtt(); paintDay(); if (B.tab === "classes" && $("bxSheet") && $("bxSheet").classList.contains("show")) paintBody(false); }
  function applyDay(day){
    if (!day) return;
    if (AT.items) { const i = AT.items.findIndex(x => x.batchId === day.batchId && x.day === day.day); if (i >= 0) AT.items[i] = Object.assign({}, day); }
    if (AT.day && AT.day.batchId === day.batchId && AT.day.day === day.day) AT.day = Object.assign({}, AT.day, day, { _busy: false });
    if (AT.mdata && AT.mdata.batchId === day.batchId) { const j = AT.mdata.days.findIndex(x => x.day === day.day); if (j >= 0) AT.mdata.days[j] = Object.assign({}, day); }
    repaintAll();
  }
  /* tap a status; the chosen one again clears it; Sub asks who took the class */
  async function setStatus(bid, date, st, takenBy){
    const it = findDay(bid, date);
    if (st === "sub" && !takenBy) { pickTeacher(bid, date, it, t => setStatus(bid, date, "sub", t)); return; }
    const next = it.status === st && st !== "sub" ? "" : st;
    const prev = { status: it.status || "", takenBy: it.takenBy || "", takenByName: it.takenByName || "" };
    [AT.day, ...(AT.items || []), ...((AT.mdata && AT.mdata.days) || [])].forEach(x => { if (x && x.batchId === bid && x.day === date) { x.status = next; x._busy = true; } });
    repaintAll();
    const out = await batt("set", { batchId: bid, date, status: next, takenBy: takenBy || "" });
    if (out.result === "success") {
      applyDay(out.day);
      toast(next ? STL[next] + (next === "sub" && out.day.takenByName ? " · " + out.day.takenByName : "") + " · " + out.day.batchId : "Mark cleared", false,
        () => setStatus(bid, date, prev.status, prev.takenBy || undefined));
    } else {
      [AT.day, ...(AT.items || []), ...((AT.mdata && AT.mdata.days) || [])].forEach(x => { if (x && x.batchId === bid && x.day === date) Object.assign(x, prev, { _busy: false }); });
      repaintAll(); toast(out.error || "Could not save", true);
    }
  }

  /* --- who took the class (Sub) / who covers (planned) --- */
  async function pickTeacher(bid, date, it, done, title){
    if (!AT.teachers) { const out = await batt("get", { batchId: bid, date }); if (out.result === "success") AT.teachers = out.teachers || []; }
    const d = attSheet("bxPick", "");
    AT.pick = { done, q: "", own: it.teacherId || (B.cur && B.cur.batch.batchId === bid ? B.cur.batch.teacherId : ""), pre: (it.plannedSub && it.plannedSub.subId) || it.takenBy || "", title: title || "Who took the class?" };
    if (!d._wired) {
      d._wired = true;
      d.addEventListener("click", e => {
        if (e.target === d || e.target.closest('[data-a="close"]')) { hide("bxPick"); return; }
        const t = e.target.closest("[data-t]"); if (t) { const f = AT.pick.done; hide("bxPick", () => f(t.dataset.t)); }
      });
      d.addEventListener("input", e => { if (e.target.id === "baPq") { AT.pick.q = e.target.value; paintPick(true); } });
    }
    paintPick(false); show("bxPick");
  }
  function paintPick(listOnly){
    const d = $("bxPick"), P = AT.pick, q = (P.q || "").trim().toLowerCase();
    const list = (AT.teachers || []).filter(t => t.id !== P.own && (!q || (t.name + " " + t.id).toLowerCase().includes(q)));
    list.sort((a, b) => (b.id === P.pre) - (a.id === P.pre));
    const rows = list.map(t => `<button type="button" class="bx-r${t.id === P.pre ? " on" : ""}" data-t="${esc(t.id)}"><span class="bxs-av">${esc(ini(t.name))}</span><span><b>${esc(t.name)}</b><small>${esc(t.id)}${t.id === P.pre ? " · planned cover" : ""}</small></span></button>`).join("") || '<div class="bx-empty">No teacher found.</div>';
    if (listOnly) { d.querySelector(".ba-plist").innerHTML = rows; return; }
    d.querySelector(".ba-in").innerHTML = `<div class="bx-hd"><button type="button" class="bx-ib" data-a="close" aria-label="Close">${IC.close}</button><div class="bx-ht"><b>${esc(P.title)}</b><small>Pick the substitute teacher</small></div></div>
      <div class="bx-body"><label class="bx-find">${IC.search}<input id="baPq" type="search" placeholder="Teacher name or MQT number" autocomplete="off"></label><div class="ba-plist">${rows}</div></div>`;
  }

  /* --- one class day: the status and the students --- */
  async function openDay(bid, date){
    const d = attSheet("bxDay", "tall");
    if (!d._wired) { d._wired = true; d.addEventListener("click", onDayClick); }
    AT.day = { batchId: bid, day: date, loading: true }; AT.marks = {};
    show("bxDay"); paintDay();
    const out = await batt("get", { batchId: bid, date });
    if (!AT.day || AT.day.batchId !== bid || AT.day.day !== date) return;
    if (out.result === "success") {
      AT.day = out.day; AT.teachers = AT.teachers || out.teachers || null; AT.marks = {};
      (out.day.roster || []).forEach(s => { if (s.m) AT.marks[s.id] = s.m; });
    } else AT.day = { batchId: bid, day: date, err: out.error || "Could not load" };
    paintDay();
  }
  function dirtyMarks(){ const r = (AT.day && AT.day.roster) || []; return r.some(s => (AT.marks[s.id] || "") !== (s.m || "")); }
  function paintDay(){
    const d = $("bxDay"); if (!d || !AT.day) return;
    const x = AT.day, future = (x.day || "") > todayIso(), ro = x.roster || [], noClass = x.status === "absent" || x.status === "off";
    const np = ro.filter(s => AT.marks[s.id] === "P").length, na = ro.filter(s => AT.marks[s.id] === "A").length, on = ro.filter(s => !s.paused).length;
    d.querySelector(".ba-in").innerHTML = `<div class="bx-hd"><button type="button" class="bx-ib" data-a="close" aria-label="Close">${IC.close}</button>
        <div class="bx-ht"><b>${esc(x.batchId || "")}<span class="bx-hn">${esc(dlab(x.day || ""))}${x.time ? " · " + esc(t12(x.time)) : ""}</span></b><small>${esc(x.name || "")}${x.teacherName ? " · " + esc(x.teacherName) : ""}</small></div></div>
      <div class="bx-body">${x.loading ? '<div class="bx-load"><i class="bx-spin"></i></div>' : x.err ? `<div class="bx-empty">${esc(x.err)}</div>` : `
        <div class="ba-sec"><small class="ba-lb">The class · counts for the teacher</small>${segHtml(x, future)}
          <div class="ba-sx">${esc(rowState(x))}${x.plannedSub && x.status !== "sub" ? " · cover planned: " + esc(x.plannedSub.name) : ""}</div></div>
        <div class="ba-sec"><div class="ba-sh"><small class="ba-lb">Students · counts for them</small>${noClass || !on ? "" : `<button type="button" class="bx-mini" data-a="allp">All present</button>`}</div>
          ${noClass ? `<div class="bx-empty">No class this day, so no student marks.</div>` : !ro.length ? `<div class="bx-empty">No students on the batch this day.</div>` : `
          <div class="ba-cnt"><span class="p">${np} present</span><span class="a">${na} absent</span><span>${on - np - na} not marked</span></div>
          ${ro.map(s => `<div class="ba-st${s.paused ? " off" : ""}" data-s="${esc(s.id)}"><span class="bxs-av">${esc(ini(s.name))}</span><span class="ba-sn"><b>${esc(s.name)}</b><small>${esc(s.id)}${s.paused ? " · paused" : ""}</small></span>
            ${s.paused ? "" : `<span class="ba-pa"><button type="button" data-m="P" class="p${AT.marks[s.id] === "P" ? " on" : ""}" aria-pressed="${AT.marks[s.id] === "P"}" aria-label="Present">P</button><button type="button" data-m="A" class="a${AT.marks[s.id] === "A" ? " on" : ""}" aria-pressed="${AT.marks[s.id] === "A"}" aria-label="Absent">A</button></span>`}</div>`).join("")}
          ${x.markedBy ? `<div class="bx-help">Marked by ${esc(x.markedBy)}${x.markedAt ? " · " + esc(x.markedAt) : ""}</div>` : ""}`}</div>`}</div>
      <div class="bx-foot">${ro.length && !noClass && !x.loading ? `<button type="button" class="btn-solid" data-a="savem"${dirtyMarks() ? "" : " disabled"}>Save student marks</button>` : ""}</div>`;
  }
  function onDayClick(e){
    const d = $("bxDay"); if (e.target === d) { tryCloseDay(); return; }
    const sb = e.target.closest("[data-st]"); if (sb && AT.day && AT.day.batchId) { setStatus(AT.day.batchId, AT.day.day, sb.dataset.st); return; }
    const mb = e.target.closest("[data-m]");
    if (mb) { const sid = mb.closest("[data-s]").dataset.s; AT.marks[sid] = AT.marks[sid] === mb.dataset.m ? "" : mb.dataset.m; paintDay(); return; }
    const a = e.target.closest("[data-a]"); if (!a) return;
    if (a.dataset.a === "close") tryCloseDay();
    else if (a.dataset.a === "allp") { (AT.day.roster || []).forEach(s => { if (!s.paused) AT.marks[s.id] = "P"; }); paintDay(); }
    else if (a.dataset.a === "savem") saveMarks(a);
  }
  function tryCloseDay(){ if (dirtyMarks() && !window.confirm("Leave without saving the student marks?")) return; hide("bxDay", () => { AT.day = null; }); }
  async function saveMarks(btn){
    const x = AT.day, marks = {};
    (x.roster || []).forEach(s => { const v = AT.marks[s.id] || ""; if (v !== (s.m || "")) marks[s.id] = v; });
    btn.disabled = true; btn.textContent = "Saving…";
    const out = await batt("marks", { batchId: x.batchId, date: x.day, marks });
    if (out.result === "success") {
      AT.day = out.day; AT.marks = {}; (out.day.roster || []).forEach(s => { if (s.m) AT.marks[s.id] = s.m; });
      applyDay(out.day); toast("Student marks saved");
    } else { toast(out.error || "Could not save", true); paintDay(); }
  }

  /* --- a batch's Classes tab: its month, and covers planned in advance --- */
  function curMonth(){ return AT.month || todayIso().slice(0, 7); }
  async function loadMonth(force){
    if (!B.cur || !B.cur.batch.batchId) return;
    const bid = B.cur.batch.batchId, m = curMonth(), key = bid + "|" + m;
    if (!force && AT.mdata && AT.mFor === key) return;
    AT.mFor = key;
    const [out, cv] = await Promise.all([batt("month", { batchId: bid, month: m }), batt("covers", { batchId: bid })]);
    if (AT.mFor !== key) return;
    if (out.result === "success") { AT.today = out.today || AT.today; AT.mdata = { batchId: bid, month: m, days: out.days || [], students: out.students || [], covers: cv.result === "success" ? cv.covers || [] : [] }; }
    else AT.mdata = { batchId: bid, month: m, days: [], students: [], covers: [], err: out.error || "Could not load" };
    if (B.tab === "classes") paintBody(false);
  }
  function shiftMonth(n){
    const [y, mo] = curMonth().split("-").map(Number), d = new Date(Date.UTC(y, mo - 1 + n, 1));
    AT.month = d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0");
    AT.mdata = null; paintBody(false); loadMonth(true);
  }
  function classesPane(){
    const bid = B.cur && B.cur.batch.batchId; if (!bid) return '<div class="bx-empty">Save the batch first.</div>';
    const m = curMonth(), [y, mo] = m.split("-").map(Number), md = AT.mdata && AT.mdata.batchId === bid && AT.mdata.month === m ? AT.mdata : null, td = todayIso();
    const tom = iso(addD(pd(td), 1));
    let h = `<div class="ba-mon"><button type="button" class="bx-ib" data-x="mprev" aria-label="Month before">‹</button><b>${MON[mo - 1]} ${y}</b><button type="button" class="bx-ib" data-x="mnext" aria-label="Next month">›</button></div>`;
    if (!md) return h + '<div class="bx-load"><i class="bx-spin"></i></div>';
    if (md.err) return h + `<div class="bx-empty">${esc(md.err)}</div>`;
    const past = md.days.filter(x => x.day <= td), c = k => past.filter(x => (x.status || "") === k).length;
    h += `<div class="ba-sum"><span class="g"><b>${c("held")}</b> held</span><span class="b"><b>${c("sub")}</b> sub</span><span class="r"><b>${c("absent")}</b> absent</span><span><b>${c("off")}</b> off</span>${c("") ? `<span class="w"><b>${c("")}</b> not marked</span>` : ""}</div>`;
    h += `<div class="ba-cvf"><span><b>Covers</b><small>A substitute arranged in advance</small></span><input type="date" id="baCvD" min="${esc(td)}" value="${esc(tom)}" aria-label="Cover day"><button type="button" class="bx-mini" data-x="cover">Plan</button></div>`;
    /* upcoming covers only: a past day, or today once it is marked Sub, is already in the day list below */
    const cvs = md.covers.filter(x => x.date > td || (x.date === td && !md.days.some(y => y.day === td && y.status === "sub")));
    if (cvs.length) h += `<div class="ba-cvl">${cvs.map(x => `<div class="ba-cv"><b>${esc(dlab(x.date))}</b><span>${esc(x.sub)}${x.note ? " · " + esc(x.note) : ""}</span><button type="button" class="bx-ib" data-x="cvx" data-id="${esc(x.id)}" aria-label="Cancel cover">${IC.close}</button></div>`).join("")}</div>`;
    h += md.days.length ? `<div class="ba-days">${md.days.map((x, i) => {
      const fut = x.day > td, dd = pd(x.day);
      return `<button type="button" class="ba-d st-${x.status || "none"}${fut ? " fut" : ""}${x.day === td ? " now" : ""}" data-x="day" data-d="${esc(x.day)}" style="--i:${Math.min(i, 20)}">
        <span class="ba-dd"><b>${dd.getUTCDate()}</b><small>${WD[(dd.getUTCDay() + 6) % 7]}</small></span>
        <span class="ba-dm"><b>${esc(fut && !x.status ? (x.plannedSub ? "Cover: " + x.plannedSub.name : "Coming") : rowState(x))}</b><small>${x.status === "absent" || x.status === "off" || fut ? "" : (x.present || x.absent ? `${x.present}/${x.total} present${x.absent ? " · " + x.absent + " absent" : ""}` : "Students not marked")}</small></span><i class="ba-dot"></i></button>`;
    }).join("")}</div>` : '<div class="bx-empty">No class days this month.</div>';
    h += anaHtml(md.students);
    return h;
  }
  async function planCover(){
    const inp = $("baCvD"), date = inp && inp.value; if (!date) { toast("Pick the day", true); return; }
    const bid = B.cur.batch.batchId, it = Object.assign({}, findDay(bid, date), { teacherId: B.cur.batch.teacherId });
    pickTeacher(bid, date, it, async t => {
      const out = await batt("cover_save", { batchId: bid, date, subId: t });
      if (out.result === "success") { toast("Cover planned · " + dlab(date)); AT.mdata = null; loadMonth(true); }
      else toast(out.error || "Could not plan", true);
    }, "Who covers " + dlab(date) + "?");
  }
  async function cancelCover(id){
    if (!window.confirm("Cancel this cover?")) return;
    const out = await batt("cover_cancel", { id });
    if (out.result === "success") { toast("Cover cancelled"); AT.mdata = null; loadMonth(true); } else toast(out.error || "Could not cancel", true);
  }

  /* =================================================================
     v4: CLASS INVITES and the TEACHER'S ANALYSIS switch (batch options, clsdemo_bopts_a)
     ================================================================= */
  const VIA = [["auto", "Auto"], ["chat", "Chat"], ["whatsapp", "WhatsApp"], ["both", "Both"]];
  async function loadOpts(bid){
    let out = null; try { out = await mqAdminFn("bopts_a", { batchId: bid }); } catch (e) {}
    if (!B.cur || B.cur.batch.batchId !== bid) return;
    B.opts = out && out.result === "success" ? out : { inviteVia: "auto", teacherAnalysis: false, err: true };
    if (B.tab === "chat" || B.tab === "classes") paintBody(false);
  }
  async function setOpt(o){
    const bid = B.cur && B.cur.batch.batchId; if (!bid || !B.opts || B.opts.busy) return;
    const before = Object.assign({}, B.opts);
    Object.assign(B.opts, o, { busy: true }); paintBody(false);
    let out = null; try { out = await mqAdminFn("bopts_a", Object.assign({ batchId: bid }, o)); } catch (e) {}
    if (!B.cur || B.cur.batch.batchId !== bid) return;
    if (out && out.result === "success") { B.opts = out; B.hist = null; B.histFor = "";
      toast(o.inviteVia ? "Invites: " + (VIA.find(v => v[0] === out.inviteVia) || [0, out.inviteVia])[1] : out.teacherAnalysis ? "The teacher sees the attendance analysis" : "Hidden from the teacher"); }
    else { B.opts = before; toast((out && out.error) || "Could not save", true); }
    paintBody(false);
  }
  /* where an invite goes, from the setting and the chat switch */
  function inviteWays(){
    const v = (B.opts && B.opts.inviteVia) || "auto", on = !!(B.chat && B.chat.on);
    if (v === "chat") return on ? ["chat"] : [];
    if (v === "whatsapp") return ["wa"];
    if (v === "both") return on ? ["chat", "wa"] : ["wa"];
    return on ? ["chat"] : ["wa"];
  }
  function invRow(){
    const o = B.opts, ways = inviteWays();
    return `<div class="bx-inv"><span class="bx-invl">Invites</span><div class="bx-seg4" role="group" aria-label="How invites go">${VIA.map(([k, l]) =>
      `<button type="button" data-x="invvia" data-v="${k}" class="${o && o.inviteVia === k ? "on" : ""}"${!o || o.busy ? " disabled" : ""}>${l}</button>`).join("")}</div>
      <button type="button" class="bx-mini bx-invb" data-x="invsend"${ways.length ? "" : " disabled"} title="${ways.length ? "" : "Chat is off — turn it on, or choose WhatsApp"}">Send invite</button></div>`;
  }
  /* the next class days of the batch (today first, when it is one) */
  function nextDays(b, n){
    const out = [], set = new Set((b.days || []).map(d => String(d).slice(0, 3)));
    let d = pd(todayIso()); for (let i = 0; i < 21 && out.length < n; i++) { if (set.has(WD[(d.getUTCDay() + 6) % 7])) out.push(iso(d)); d = addD(d, 1); }
    return out;
  }
  function inviteText(b, ds){
    const link = (typeof studentLink === "function" ? studentLink(b) : "") + "&d=" + ds, dt = pd(ds);
    return "Assalamu alaikum,\nBatch class " + b.batchId + " · " + (b.name || "") + "\n" + WD[(dt.getUTCDay() + 6) % 7] + ", " + dt.getUTCDate() + " " + MON[dt.getUTCMonth()] +
      (b.time ? " · " + t12(b.time) + " (IST)" : "") + "\n\nJoin here:\n" + link + "\n\n— ManzilulQuran";
  }
  function inviteSheet(){
    const b = B.cur.batch, days = nextDays(b, 5), ways = inviteWays();
    let d = $("bxInv");
    if (!d) {
      d = document.createElement("div"); d.className = "modal-backdrop bx-back"; d.id = "bxInv";
      d.innerHTML = '<div class="bx-pan" role="dialog" aria-modal="true"><span class="bx-grab" aria-hidden="true"></span><div class="ba-in"></div></div>';
      document.body.appendChild(d);
      d.addEventListener("click", e => {
        if (e.target === d || e.target.closest('[data-a="close"]')) { hide("bxInv"); return; }
        const day = e.target.closest("[data-day]"); if (day) { d.querySelectorAll("[data-day]").forEach(x => x.classList.toggle("on", x === day)); d._day = day.dataset.day; return; }
        const go = e.target.closest('[data-a="send"]'); if (go) sendInvite(d._day, go);
      });
    }
    d._day = days[0];
    d.querySelector(".ba-in").innerHTML = `<div class="bx-hd"><button type="button" class="bx-ib" data-a="close" aria-label="Close">${IC.close}</button>
        <div class="bx-ht"><b>Class invite<span class="bx-hn">${esc(b.batchId)}</span></b><small>${ways.map(w => w === "chat" ? "Into the batch chat" : "On WhatsApp").join(" + ") || "Nowhere to send"}</small></div></div>
      <div class="bx-body"><small class="ba-lb">Which class</small><div class="bx-invd">${days.map((x, i) => { const dt = pd(x);
        return `<button type="button" data-day="${x}" class="${i ? "" : "on"}"><b>${x === todayIso() ? "Today" : WD[(dt.getUTCDay() + 6) % 7]}</b><small>${dt.getUTCDate()} ${MON[dt.getUTCMonth()]}</small></button>`; }).join("")}</div>
        <p class="bx-help">${ways.indexOf("chat") >= 0 ? "The chat gets an invite card; each student's Join opens that day in their batch page." : ""} ${ways.indexOf("wa") >= 0 ? "WhatsApp opens with the students' link — choose the batch group." : ""}</p></div>
      <div class="bx-foot"><button type="button" class="btn-solid" data-a="send"${ways.length ? "" : " disabled"}>Send invite</button></div>`;
    show("bxInv");
  }
  async function sendInvite(ds, btn){
    const b = B.cur.batch, ways = inviteWays(); if (!ds || !ways.length) return;
    btn.disabled = true; btn.textContent = "Sending…";
    let okChat = null;
    if (ways.indexOf("chat") >= 0) {
      chatStart();
      okChat = window.MQChat3 ? await MQChat3.sendInvite("batch", b.batchId, { date: ds, time: b.time || "", days: (b.days || []).map(x => String(x).slice(0, 3)) }) : false;
    }
    if (ways.indexOf("wa") >= 0) window.open("https://wa.me/?text=" + encodeURIComponent(inviteText(b, ds)), "_blank", "noopener");
    hide("bxInv");
    toast(okChat === false ? "Could not send in the chat" + (ways.indexOf("wa") >= 0 ? " — WhatsApp opened" : "") : okChat ? "Invite sent in the batch chat" : "WhatsApp opened with the invite", okChat === false);
  }
  /* the students' attendance this month, the lowest first */
  function anaHtml(list){
    const o = B.opts, rows = (list || []).map(s => { const t = s.present + s.absent; return Object.assign({ pct: t ? Math.round(s.present * 100 / t) : null }, s); })
      .sort((a, b) => (a.pct === null) - (b.pct === null) || (a.pct || 0) - (b.pct || 0));
    return `<div class="ba-ana"><div class="ba-anh"><b>Students' attendance</b><button type="button" class="bx-tg sm${o && o.teacherAnalysis ? " on" : ""}" data-x="tana"${!o || o.busy ? " disabled" : ""} aria-pressed="${!!(o && o.teacherAnalysis)}"><span><b>Teacher can see</b></span><i></i></button></div>
      ${rows.length ? rows.map(s => `<div class="ba-anr${s.pct !== null && s.pct < 75 ? " low" : ""}"><span class="ba-ann">${esc(s.name)}</span><span class="ba-anb"><i style="width:${s.pct || 0}%"></i></span><b>${s.pct === null ? "—" : s.pct + "%"}</b><small>${s.present} P · ${s.absent} A</small></div>`).join("")
        : '<div class="bx-help">No student marks this month yet.</div>'}
      <p class="bx-help">Below 75% shows in red. Counts only days the students were marked.</p></div>`;
  }
  window.MQBatchOpen = function (bid, tab) { if (bid) openBatch(bid, tab || "students"); };
})();
