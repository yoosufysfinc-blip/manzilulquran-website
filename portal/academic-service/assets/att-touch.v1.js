"use strict";
/* Academic Service engine — att-touch.v1.js. THE DEMO CLASS SHEET'S ATTENDANCE ON A PHONE (and with a mouse), 2026-12-09.
   Loaded by portal/demo/attendance/ after att-focus.v1.js, before ownInit(). Needs nothing new on the server.
   · no Brush: tap a day, tap a mark — the mark is saved and the next class day of that student is picked
   · only a TAP picks a day: a swipe, a drag, a scroll, a pinch or two fingers never pick one
   · tap the picked day again for its Note
   · the phone bar shows every mark at once (two rows), no sideways swipe
   · the Note window is a compact sheet: the marks as chips, the fields two by two, the tags folded away
   · links from the Note into the class sheet: Calendar · Edit class · Student · Teacher · Arrange cover
   · the picked day stays in view when the marking moves on
   Only for the demo (prefix clsdemo_); nothing changes for any other page.
   PUBLISHED FILES ARE IMMUTABLE — create att-touch.v2.js to change this. */
(function(){
  if (typeof OWN === "undefined" || OWN.px !== "clsdemo_") return;
  const IN = typeof OWN_IN_SHEET !== "undefined" && OWN_IN_SHEET;
  const tell = (ev, d) => { if (typeof admTell === "function") admTell(ev, d); };
  const coarse = () => { try { return window.matchMedia("(pointer: coarse)").matches; } catch (e) { return false; } };
  const buzz = () => { try { if (coarse() && navigator.vibrate) navigator.vibrate(8); } catch (e) {} };

  /* ---- 1. no Brush ---- */
  State.iatt.mode = "select";
  const strip = h => String(h || "")
    .replace(/<div class="ax-seg modeseg"[\s\S]*?<\/button><\/div>/, "")
    .replace(/<div class="modes">[\s\S]*?<\/button><\/div>/, "");
  const tools0 = attTools;
  attTools = function(){ return strip(tools0.apply(this, arguments)); };
  const dock0 = attDock;
  attDock = function(tab){
    const h = strip(dock0.apply(this, arguments));
    return State.iatt.sel ? h : h.replace('class="ax-dock"', 'class="ax-dock nosel"');
  };
  Actions["ax-mode"] = function(){ State.iatt.mode = "select"; render(); };
  const mk0 = Actions["ax-mk"];
  Actions["ax-mk"] = function(k){
    const f = State.iatt; f.mode = "select";
    if (!f.sel || attTab() !== "sheet") { toast("Tap a day in the sheet first, then the mark", "warn", 2200); return; }
    buzz();
    return mk0.apply(this, arguments);
  };
  const set0 = Actions["att-set"];
  if (set0) Actions["att-set"] = function(){ buzz(); return set0.apply(this, arguments); };

  /* ---- 2. a tap picks a day; nothing else does ---- */
  const T = { key: "", x: 0, y: 0, multi: 0 };
  document.addEventListener("touchstart", function(e){ if (e.touches.length > 1) { T.multi = Date.now(); T.key = ""; } }, { capture: true, passive: true });
  document.addEventListener("touchmove", function(e){ if (e.touches.length > 1) { T.multi = Date.now(); T.key = ""; } }, { capture: true, passive: true });
  window.addEventListener("pointerdown", function(e){
    const td = e.target.closest && e.target.closest("#axGrid td.dc"); if (!td) return;
    e.stopPropagation();                         /* the sheet's own handler picked the day as soon as a finger touched it */
    if (!e.isPrimary || e.button !== 0) { T.key = ""; if (!e.isPrimary) T.multi = Date.now(); return; }
    T.key = td.dataset.pid + "|" + td.dataset.ds; T.x = e.clientX; T.y = e.clientY;
    if (State.iatt.menu || State.iatt.add) { State.iatt.menu = false; State.iatt.add = false; T.key = ""; render(); }
  }, true);
  window.addEventListener("pointermove", function(e){
    if (T.key && e.isPrimary && Math.hypot(e.clientX - T.x, e.clientY - T.y) > 10) T.key = "";
  }, true);
  window.addEventListener("pointercancel", function(){ T.key = ""; }, true);
  document.addEventListener("click", function(e){
    const td = e.target.closest && e.target.closest("#axGrid td.dc"); if (!td) return;
    const key = td.dataset.pid + "|" + td.dataset.ds, ok = T.key === key && Date.now() - T.multi > 450;
    T.key = "";
    if (!ok) return;
    const s = State.iatt.sel;
    if (s && s.planId === td.dataset.pid && s.ds === td.dataset.ds) { attNote(s.planId, s.ds); return; }
    State.iatt.mode = "select";
    State.iatt.sel = { planId: td.dataset.pid, ds: td.dataset.ds };
    render();
  }, true);
  const pick0 = attPick;
  attPick = function(){
    const h = pick0.apply(this, arguments);
    if (!h) return h;
    const s = State.iatt.sel, out = h.replace(" · tap a mark below", " · tap a mark below · tap the day again for a note");
    return IN && s ? out.replace('<button type="button" class="ax-pill" data-act="att-row"', '<button type="button" class="ax-pill" data-axe="class" data-id="' + esc(s.planId) + '">Edit class</button><button type="button" class="ax-pill" data-act="att-row"') : out;
  };

  /* ---- 3. the picked day stays in view ---- */
  let lastSel = "";
  function keepInView(){
    const sc = document.getElementById("axScroll"), td = sc && sc.querySelector("td.dc.sel"); if (!td) return;
    const C = attCols(), r = td.getBoundingClientRect(), b = sc.getBoundingClientRect();
    const th = sc.querySelector("thead"), tf = sc.querySelector("tfoot"), pk = document.querySelector(".ax-pick");
    const left = b.left + (C.width || 0), top = b.top + (th ? th.offsetHeight : 40);
    let bottom = b.bottom - (tf ? tf.offsetHeight : 0);
    if (pk) { const p = pk.getBoundingClientRect(); if (p.top < bottom && p.bottom > b.top) bottom = Math.min(bottom, p.top - 6); }
    let dx = 0, dy = 0;
    if (r.left < left) dx = r.left - left - 4; else if (r.right > b.right) dx = r.right - b.right + 4;
    if (r.top < top) dy = r.top - top - 4; else if (r.bottom > bottom) dy = r.bottom - bottom + 4;
    if (dx || dy) { try { sc.scrollBy({ left: dx, top: dy, behavior: attCalm() ? "auto" : "smooth" }); } catch (e) { sc.scrollLeft += dx; sc.scrollTop += dy; } }
  }
  const paint0 = attPaint;
  attPaint = function(){
    const out = paint0.apply(this, arguments);
    const s = State.iatt.sel, k = s && attTab() === "sheet" ? s.planId + "|" + s.ds : "";
    if (k && k !== lastSel) requestAnimationFrame(keepInView);
    lastSel = k;
    return out;
  };

  /* ---- 4. the Note window as a compact sheet, with links into the class sheet ---- */
  const note0 = attNote;
  attNote = function(planId, ds){
    const out = note0.apply(this, arguments);
    setTimeout(() => dress(planId, ds), 0);      /* after the substitute finder mounts (att-classdays) */
    return out;
  };
  function links(pl, ds){
    if (!IN) return "";
    const b = (a, label) => '<button type="button" class="axn-l" data-axl="' + a + '">' + label + '</button>';
    return '<div class="axn-links" role="group" aria-label="Open in the class sheet">' +
      b("cal", "Calendar") + b("class", "Edit class") + b("student", "Student") +
      (pl.teacherId ? b("teacher", "Teacher") : "") + (pl.teacherId && ds >= today() ? b("cover", "Arrange cover") : "") + '</div>';
  }
  function dress(planId, ds){
    const sc = document.getElementById("mScrim"), m = sc && sc.querySelector(".modal"), form = m && m.querySelector("#mForm");
    const sel = form && form.querySelector('select[name="k"][data-act="att-nk"]');
    if (!sel || m.classList.contains("axn")) return;
    const pl = DataService.getPlan(planId) || {}, st = DataService.getStudent(pl.studentId) || {};
    m.classList.add("axn"); sc.classList.add("axn-s"); m.dataset.pid = planId; m.dataset.ds = ds;
    const h3 = m.querySelector(".modal-hd h3");
    if (h3) h3.innerHTML = '<b>' + esc(st.name || pl.studentId || "") + '</b><small>' +
      esc([DOW[parseYMD(ds).getDay()] + " " + fmtDate(ds), pl.time ? time12(pl.time) : "", pl.course || "", attTeacherName(pl) !== "~" ? attTeacherName(pl) : ""].filter(Boolean).join(" · ")) + '</small>';
    const hd = m.querySelector(".modal-hd"); if (hd) hd.insertAdjacentHTML("afterend", links(pl, ds));
    /* the marks as chips; the select stays in the form */
    const kf = sel.closest(".field");
    if (kf) {
      kf.classList.add("axn-kf");
      sel.insertAdjacentHTML("afterend", '<div class="axn-mk" role="radiogroup" aria-label="Mark">' + ATT_MARKS.map(x =>
        '<button type="button" class="mkb m-' + x.k + (sel.value === x.k ? " on" : "") + '" data-axk="' + x.k + '" role="radio" aria-checked="' + (sel.value === x.k) +
        '" title="' + esc(x.name) + '"><b>' + esc(x.sym) + '</b><small>' + esc(ATT_LABEL[x.k] || x.name) + '</small></button>').join("") + '</div>');
    }
    /* the tags fold away (open when the day has some) */
    const tg = form.querySelector('.chips input[name^="tag_"]'), tf = tg && tg.closest(".field");
    if (tf) {
      const chips = tf.querySelector(".chips"), lab = tf.querySelector(":scope > label"), n = tf.querySelectorAll('input[name^="tag_"]:checked').length;
      const d = document.createElement("details"); d.className = "axn-tags"; if (n) d.open = true;
      d.innerHTML = '<summary>Tags<span class="axn-n">' + (n || "") + '</span></summary>';
      if (lab) lab.remove();
      tf.insertBefore(d, chips); d.appendChild(chips);
    }
    const ta = form.querySelector('textarea[name="notes"]'); if (ta) { ta.rows = 2; ta.placeholder = "Note for this day"; }
    const fb = m.querySelector('.modal-ft [type="submit"]'); if (fb) fb.textContent = "Save";
  }
  document.addEventListener("click", function(e){
    const m = e.target.closest && e.target.closest(".modal.axn"); if (!m) return;
    const kb = e.target.closest("[data-axk]");
    if (kb) {
      const sel = m.querySelector('select[name="k"]'); if (!sel) return;
      sel.value = kb.dataset.axk; sel.dispatchEvent(new Event("change", { bubbles: true }));
      m.querySelectorAll("[data-axk]").forEach(b => { const on = b === kb; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); });
      buzz(); return;
    }
    const lb = e.target.closest("[data-axl]"); if (!lb) return;
    const pl = DataService.getPlan(m.dataset.pid); if (!pl) return;
    const a = lb.dataset.axl, ds = m.dataset.ds;
    try { closeModal(true); } catch (x) {}
    if (a === "teacher") tell("open-teacher", { teacherId: pl.teacherId, tab: "students" });
    else if (a === "cover") tell("open-cover", { teacherId: pl.teacherId, date: ds });
    else tell("open-student", { planId: pl.id, studentId: pl.studentId, tab: a === "cal" ? "ov" : a });
  });
  /* the picked day's "Edit class": the class sheet's Class tab */
  document.addEventListener("click", function(e){
    const b = e.target.closest && e.target.closest("[data-axe]"); if (!b) return;
    const pl = DataService.getPlan(b.dataset.id); if (!pl) return;
    tell("open-student", { planId: pl.id, studentId: pl.studentId, tab: b.dataset.axe });
  });
  document.addEventListener("change", function(e){
    const m = e.target.closest && e.target.closest(".modal.axn"); if (!m || !/^tag_/.test(e.target.name || "")) return;
    const n = m.querySelectorAll('input[name^="tag_"]:checked').length, s = m.querySelector(".axn-n"); if (s) s.textContent = n || "";
  });
})();
