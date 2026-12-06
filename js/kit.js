/* Windy Websites. The six live demos under "In every site". Plain JavaScript, no build step.
   Every demo paints a finished state as soon as this file runs. Its timers and motion only run while
   its card is on screen, the tab is visible, and WW.kit.stop() has not been called.
   Public: WW.kit.start() and WW.kit.stop(). */
(function () {
  "use strict";
  var WW = window.WW = window.WW || {};
  var root = null, demos = [], enabled = true, ready = false;
  var mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

  function calm() { return !!(mq && mq.matches); }
  function $(sel, ctx) { return (ctx || root).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || root).querySelectorAll(sel)); }
  function setText(node, text) { if (node && node.textContent !== text) { node.textContent = text; } }
  function two(n) { return (n < 10 ? "0" : "") + n; }
  function make(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) { node.className = cls; }
    if (text) { node.textContent = text; }
    return node;
  }
  /* The display font has no fixed-width digits. While a number is counting, each digit gets an equal
     cell so it does not wobble. At rest (cells false) it is plain text again. */
  function setDigits(node, text, cells) {
    var key = (cells ? "c" : "t") + text;
    if (!node || node.getAttribute("data-kd-shown") === key) { return; }
    node.setAttribute("data-kd-shown", key);
    node.textContent = cells ? "" : text;
    if (!cells) { return; }
    text.split("").forEach(function (ch) { node.appendChild(ch >= "0" && ch <= "9" ? make("span", "kd-d", ch) : document.createTextNode(ch)); });
  }
  /* Run a one-shot CSS animation again. */
  function replay(node, cls) { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); }
  function noop() {}

  /* ---------- shop hours and the status line ---------- */
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  /* One entry per day, Sunday first: [opens, closes] in minutes after midnight, or null when closed.
     The hours table in the page replaces this when it is there. */
  var hours = [null, null, [480, 930], [480, 930], [480, 930], [480, 930], [480, 870]];

  function readHours() {
    var rows = $all("#kd-hours-table tr[data-day]"), found = [null, null, null, null, null, null, null];
    if (!rows.length) { return; }
    rows.forEach(function (tr) {
      var d = +tr.getAttribute("data-day"), a = tr.getAttribute("data-open"), b = tr.getAttribute("data-close");
      if (d >= 0 && d < 7 && a !== null && b !== null && +b > +a) { found[d] = [+a, +b]; }
    });
    hours = found;
  }
  /* 510 becomes "8:30 AM" */
  function clock(min) {
    var h = Math.floor(min / 60) % 24;
    return (h % 12 || 12) + ":" + two(min % 60) + (h < 12 ? " AM" : " PM");
  }
  /* The line a visitor reads: "Open now until 3:30 PM" or "Closed. Opens Tuesday at 8:00 AM".
     Open means opens <= now < closes. Otherwise it names the next day with hours, which is the
     same day before opening time and can be the same weekday a week later. */
  function shopStatus(day, min) {
    var t = hours[day], i, d;
    if (t && min >= t[0] && min < t[1]) { return { open: true, text: "Open now until " + clock(t[1]) }; }
    for (i = (t && min < t[0]) ? 0 : 1; i <= 7; i += 1) {
      d = (day + i) % 7;
      if (hours[d]) { return { open: false, text: "Closed. Opens " + DAYS[d] + " at " + clock(hours[d][0]) }; }
    }
    return { open: false, text: "Closed." };
  }
  /* The real time in Chicago, whatever the visitor's own clock says. */
  var chiFmt = null;
  try {
    chiFmt = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", weekday: "short", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
    chiFmt.formatToParts(new Date());
  } catch (e) { chiFmt = null; }
  function chicagoNow() {
    var now = new Date(), part = {}, di, h, out = { day: now.getDay(), h: now.getHours(), m: now.getMinutes(), s: now.getSeconds() };
    if (chiFmt) {
      chiFmt.formatToParts(now).forEach(function (p) { part[p.type] = p.value; });
      di = SHORT.indexOf(part.weekday);
      h = (+part.hour) % 24;                                                   /* some browsers say 24 at midnight */
      if (part.dayPeriod) { h = (h % 12) + (/p/i.test(part.dayPeriod) ? 12 : 0); }   /* and a few answer on a 12 hour clock */
      if (di >= 0 && h >= 0) { out = { day: di, h: h, m: +part.minute, s: +part.second }; }
    }
    out.min = out.h * 60 + out.m;
    return out;
  }

  /* ---------- 1. phone first ---------- */
  function phoneDemo(card) {
    var page = $("#kd-phone-page", card), say = $("#kd-phone-say", card);
    var stat = $("#kd-phone-status", card), statText = $("#kd-phone-status-text", card), btns = $all(".kd-dock-btn", card);
    var SPEED = 22, REST = 1800, IDLE = 4500;   /* pixels a second, the pause at each end, the pause after a touch */
    var raf = 0, last = 0, pos = 0, dir = 1, restUntil = 0, idleUntil = 0, sayTimer = 0, statTimer = 0;

    function frame(now) {
      var dt = Math.min(now - last, 60), max = page.scrollHeight - page.clientHeight;
      raf = requestAnimationFrame(frame);
      last = now;
      if (now < idleUntil) { pos = page.scrollTop; return; }
      if (now < restUntil || max <= 0) { return; }
      pos += dir * SPEED * dt / 1000;
      if (pos >= max) { pos = max; dir = -1; restUntil = now + REST; }
      if (pos <= 0) { pos = 0; dir = 1; restUntil = now + REST; }
      page.scrollTop = pos;
    }
    /* The visitor has the page. Leave it alone for a while. */
    function touch() { idleUntil = performance.now() + IDLE; }
    function hide() {
      sayTimer = 0;
      say.classList.remove("kd-show");
      btns.forEach(function (b) { b.classList.remove("kd-hit"); });
    }
    function press(btn) {
      clearTimeout(sayTimer);
      hide();
      say.textContent = btn.getAttribute("data-say");
      say.classList.add("kd-show");
      btn.classList.add("kd-hit");
      touch();
      sayTimer = setTimeout(hide, 3200);
    }
    /* The sample page carries the real status line too. */
    function paintStatus() {
      var n = chicagoNow(), st = shopStatus(n.day, n.min);
      setText(statText, st.text);
      stat.setAttribute("data-open", st.open ? "true" : "false");
    }
    ["wheel", "touchstart", "pointerdown", "keydown", "focus"].forEach(function (ev) { page.addEventListener(ev, touch, { passive: true }); });
    btns.forEach(function (b) { b.addEventListener("click", function () { press(b); }); });
    paintStatus();

    return {
      start: function () {
        paintStatus();
        statTimer = setInterval(paintStatus, 20000);
        if (calm()) { return; }
        last = performance.now(); pos = page.scrollTop; restUntil = last + 1200;
        raf = requestAnimationFrame(frame);
      },
      stop: function () {
        clearInterval(statTimer); statTimer = 0;
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        if (sayTimer) { clearTimeout(sayTimer); hide(); }
      }
    };
  }

  /* ---------- 2. open or closed, right now ---------- */
  function hoursDemo(card) {
    var stage = $(".kd-stage", card), zone = $("#kd-hours-zone", card), mode = $("#kd-hours-mode-text", card);
    var dayEl = $("#kd-hours-day", card), hmEl = $("#kd-hours-hm", card), secEl = $("#kd-hours-sec", card), apEl = $("#kd-hours-ap", card), spoken = $("#kd-hours-spoken", card);
    var statusEl = $("#kd-hours-status", card), statusText = $("#kd-hours-status-text", card), rows = $all("#kd-hours-table tr[data-day]", card);
    var dayBtns = $all(".kd-day", card), range = $("#kd-hours-range", card), at = $("#kd-hours-at", card), band = $("#kd-hours-band", card), nowBtn = $("#kd-hours-now", card);
    var span = +range.max || 1425;
    var pick = null;      /* null follows the real Chicago clock. Otherwise { day, min } chosen by the visitor. */
    var timer = 0, on = false;

    function render() {
      var c = pick || chicagoNow(), st = shopStatus(c.day, c.min), h = Math.floor(c.min / 60), t = hours[c.day], step = +range.step || 15;
      setText(dayEl, DAYS[c.day]);
      setText(hmEl, (h % 12 || 12) + ":" + two(c.min % 60));
      setText(secEl, pick ? "" : ":" + two(c.s));
      setText(apEl, h < 12 ? "AM" : "PM");
      setText(spoken, DAYS[c.day] + ", " + clock(c.min));
      setText(statusText, st.text);
      statusEl.setAttribute("data-open", st.open ? "true" : "false");
      rows.forEach(function (tr) {
        var today = +tr.getAttribute("data-day") === c.day;
        tr.classList.toggle("kd-today", today);
        if (today) { tr.setAttribute("aria-current", "true"); } else { tr.removeAttribute("aria-current"); }
      });
      dayBtns.forEach(function (b) { b.setAttribute("aria-pressed", +b.getAttribute("data-day") === c.day ? "true" : "false"); });
      range.value = String(pick ? pick.min : Math.floor(c.min / step) * step);
      range.setAttribute("aria-valuetext", clock(c.min) + " on " + DAYS[c.day]);
      setText(at, clock(c.min));
      band.hidden = !t;
      if (t) {
        band.style.setProperty("--kd-a", (t[0] / span).toFixed(4));
        band.style.setProperty("--kd-w", ((t[1] - t[0]) / span).toFixed(4));
      }
      stage.classList.toggle("kd-is-live", !pick);
      setText(mode, pick ? "Your pick" : "Live");
      nowBtn.setAttribute("aria-pressed", pick ? "false" : "true");
    }
    /* Tick on the second, and only while the clock is live. */
    function arm() {
      if (timer) { clearTimeout(timer); timer = 0; }
      if (on && !pick) { timer = setTimeout(function () { timer = 0; render(); arm(); }, 1000 - (Date.now() % 1000) + 8); }
    }
    function choose(day, min) { pick = { day: day, min: min, s: 0 }; render(); arm(); }

    dayBtns.forEach(function (b) {
      b.addEventListener("click", function () { choose(+b.getAttribute("data-day"), (pick || chicagoNow()).min); });
    });
    range.addEventListener("input", function () { choose((pick || chicagoNow()).day, +range.value); });
    nowBtn.addEventListener("click", function () { pick = null; render(); arm(); });

    /* The table text comes from the same numbers the status line uses. */
    rows.forEach(function (tr) {
      var t = hours[+tr.getAttribute("data-day")], td = $("td", tr);
      if (td) { setText(td, t ? clock(t[0]) + " to " + clock(t[1]) : "Closed"); }
    });
    if (!chiFmt) { setText(zone, "Your time"); }
    /* Quiet for the first paint, so a screen reader is not interrupted while the page loads. */
    statusEl.setAttribute("aria-live", "off");
    render();
    setTimeout(function () { statusEl.setAttribute("aria-live", "polite"); }, 0);

    return {
      start: function () { on = true; render(); arm(); },
      stop: function () { on = false; arm(); }
    };
  }

  /* ---------- 3. real text, no PDFs ---------- */
  function menuDemo(card) {
    var input = $("#kd-menu-q", card), clearBtn = $("#kd-menu-clear", card), count = $("#kd-menu-count", card), list = $("#kd-menu-list", card);
    var none = $("#kd-menu-none", card), noneQ = $("#kd-menu-none-q", card), reset = $("#kd-menu-reset", card), sugs = $all(".kd-sug", card);
    var secs = [], items = [];

    /* The menu is read from the page itself: the words, plus data-price and data-veg on each dish. */
    $all(".kd-menu-sec", list).forEach(function (el) {
      var h = $(".kd-menu-h", el), sec = { el: el, h: h, name: h ? h.textContent : "", n: 0 };
      secs.push(sec);
      $all(".kd-item", el).forEach(function (li) {
        var it = { li: li, sec: sec, nameEl: $(".kd-item-name", li), descEl: $(".kd-item-desc", li), priceEl: $(".kd-item-price", li), vegEl: $(".kd-veg", li) };
        it.name = it.nameEl.textContent;
        it.desc = it.descEl ? it.descEl.textContent : "";
        it.priceText = it.priceEl.textContent;
        it.price = parseFloat(li.getAttribute("data-price"));
        it.veg = li.hasAttribute("data-veg");
        it.hay = (it.name + " " + it.desc + " " + it.priceText + " " + sec.name).toLowerCase();
        items.push(it);
      });
    });

    /* "vegetarian eggs under $10" becomes { veg: true, max: 10, words: ["eggs"] } */
    function parse(raw) {
      var f = { words: [], veg: false, max: null };
      var q = raw.toLowerCase().replace(/(?:\b(?:under|below|less than)\b|<)\s*\$?\s*(\d+(?:\.\d+)?)?/g, function (m, n) {
        if (n) { f.max = f.max === null ? +n : Math.min(f.max, +n); }
        return " ";
      });
      q.split(/\s+/).forEach(function (w) {
        if (!w) { return; }
        if (w.length >= 3 && ("vegetarian".indexOf(w) === 0 || "veggie".indexOf(w) === 0)) { f.veg = true; return; }
        f.words.push(w);
      });
      return f;
    }
    /* Write text into a node with the matched letters marked. */
    function paint(node, text, words) {
      var low = text.toLowerCase(), marks = [], pos = 0;
      words.forEach(function (w) {
        var i = low.indexOf(w);
        while (i >= 0) { marks.push([i, i + w.length]); i = low.indexOf(w, i + w.length); }
      });
      if (!marks.length) {
        if (node.firstElementChild || node.textContent !== text) { node.textContent = text; }
        return;
      }
      marks.sort(function (a, b) { return a[0] - b[0]; });
      node.textContent = "";
      marks.forEach(function (m) {
        var from = Math.max(m[0], pos), hit;
        if (m[1] <= pos) { return; }
        if (from > pos) { node.appendChild(document.createTextNode(text.slice(pos, from))); }
        hit = make("mark", "kd-hit", text.slice(from, m[1]));
        node.appendChild(hit);
        pos = m[1];
      });
      if (pos < text.length) { node.appendChild(document.createTextNode(text.slice(pos))); }
    }
    function apply() {
      var raw = input.value, f = parse(raw), n = 0, typed = raw.trim().toLowerCase();
      secs.forEach(function (s) { s.n = 0; });
      items.forEach(function (it) {
        var ok = (!f.veg || it.veg) && (f.max === null || it.price < f.max) && f.words.every(function (w) { return it.hay.indexOf(w) >= 0; });
        it.li.hidden = !ok;
        if (!ok) { return; }
        n += 1; it.sec.n += 1;
        paint(it.nameEl, it.name, f.words);
        if (it.descEl) { paint(it.descEl, it.desc, f.words); }
        paint(it.priceEl, it.priceText, f.words);
        it.priceEl.classList.toggle("kd-hit", f.max !== null);
        if (it.vegEl) { it.vegEl.classList.toggle("kd-hit", f.veg); }
      });
      secs.forEach(function (s) {
        s.el.hidden = !s.n;
        if (s.n && s.h) { paint(s.h, s.name, f.words); }
      });
      setText(count, n + " of " + items.length);
      none.hidden = n > 0;
      if (!n) { setText(noneQ, "“" + raw.trim() + "”"); }
      clearBtn.hidden = !raw;
      sugs.forEach(function (b) { b.setAttribute("aria-pressed", typed === b.getAttribute("data-q") ? "true" : "false"); });
      list.scrollTop = 0;
    }
    function search(q, focus) { input.value = q; apply(); if (focus) { input.focus(); } }

    input.addEventListener("input", apply);
    input.addEventListener("keydown", function (e) { if (e.key === "Escape" && input.value) { search("", false); } });
    clearBtn.addEventListener("click", function () { search("", true); });
    reset.addEventListener("click", function () { search("", true); });
    sugs.forEach(function (b) {
      b.addEventListener("click", function () {
        var q = b.getAttribute("data-q");
        search(input.value.trim().toLowerCase() === q ? "" : q, false);
      });
    });
    apply();
    return { start: noop, stop: noop };   /* nothing here runs on a timer */
  }

  /* ---------- 4. your tools stay ---------- */
  function bookDemo(card) {
    var stage = $(".kd-stage", card), size = $("#kd-book-size", card), day = $("#kd-book-day", card), time = $("#kd-book-time", card);
    var tools = $all(".kd-tool", card), go = $("#kd-book-go", card), tab = $("#kd-book-tab", card), say = $("#kd-book-say", card), inner = $("#kd-book-in", card);
    var fSize = $("#kd-book-f-size", card), fDay = $("#kd-book-f-day", card), fTime = $("#kd-book-f-time", card);
    var tool = "Tock", flights = {};   /* flights: the one moving copy per field, by field id */

    tools.forEach(function (b) { if (b.getAttribute("aria-pressed") === "true") { tool = b.getAttribute("data-tool"); } });

    function guests() { var n = +size.value || 1; return n + (n === 1 ? " guest" : " guests"); }
    function render() {
      var parts = ["Opens " + tool + " with ", guests(), ", " + day.value + ", ", time.value, " filled in."];
      setText(tab, tool);
      /* Same sentence, built in pieces so "4 guests" and "7:00 PM" never break across two lines. */
      if (say.textContent !== parts.join("") || !say.firstElementChild) {
        say.textContent = "";
        parts.forEach(function (text, i) { say.appendChild(i % 2 ? make("span", "kd-nb", text) : document.createTextNode(text)); });
      }
      setText(fSize, guests()); setText(fDay, day.value); setText(fTime, time.value);
    }
    function drop(ghost) { if (ghost.parentNode) { ghost.parentNode.removeChild(ghost); } }
    /* One choice slides from its picker into its field in the next window. */
    function fly(from, to, delay) {
      var box = to.parentNode, s, a, b, ghost, x0, y0, x1, y1, move;
      if (flights[to.id]) { drop(flights[to.id]); }   /* a newer choice replaces one still in the air */
      if (calm() || !to.animate) { return; }
      s = stage.getBoundingClientRect(); a = from.getBoundingClientRect(); b = box.getBoundingClientRect();
      if (!a.width || !b.width) { return; }
      ghost = make("span", "kd-ghost", to.textContent);
      ghost.setAttribute("aria-hidden", "true");
      flights[to.id] = ghost;
      stage.appendChild(ghost);
      x0 = a.left - s.left - stage.clientLeft + 2; y0 = a.top - s.top - stage.clientTop + (a.height - ghost.offsetHeight) / 2;
      x1 = b.left - s.left - stage.clientLeft; y1 = b.top - s.top - stage.clientTop + (b.height - ghost.offsetHeight) / 2;
      move = ghost.animate(
        [{ transform: "translate(" + x0 + "px," + y0 + "px)" }, { transform: "translate(" + x1 + "px," + y1 + "px)" }],
        { duration: 460, delay: delay, easing: "cubic-bezier(.4, 0, .2, 1)", fill: "both" }
      );
      /* The field stays empty until its value lands. If anything stops the animation the value simply shows. */
      if (to.getAnimations) { to.getAnimations().forEach(function (old) { old.cancel(); }); }
      to.animate([{ opacity: 0 }, { opacity: 0 }], { duration: delay + 460 });
      move.onfinish = function () {
        var fade = ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" });
        fade.onfinish = fade.oncancel = function () { drop(ghost); };
      };
      move.oncancel = function () { drop(ghost); };
    }
    /* The next window slides in and all three choices follow. The flights are measured first, while the window is still. */
    function handOff() {
      fly(size, fSize, 60); fly(day, fDay, 150); fly(time, fTime, 240);
      if (!calm() && inner.animate) {
        inner.animate([{ transform: "translateX(14px)", opacity: 0.35 }, { transform: "none", opacity: 1 }], { duration: 260, easing: "ease-out" });
      }
    }

    size.addEventListener("change", function () { render(); fly(size, fSize, 0); });
    day.addEventListener("change", function () { render(); fly(day, fDay, 0); });
    time.addEventListener("change", function () { render(); fly(time, fTime, 0); });
    tools.forEach(function (b) {
      b.addEventListener("click", function () {
        tool = b.getAttribute("data-tool");
        tools.forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
        render(); handOff();
      });
    });
    go.addEventListener("click", function () { render(); handOff(); });
    render();

    return {
      start: noop,
      stop: function () { $all(".kd-ghost", stage).forEach(drop); }
    };
  }

  /* ---------- 5. one inbox for requests ---------- */
  function inboxDemo(card) {
    var list = $("#kd-inbox-list", card), countEl = $("#kd-inbox-count", card);
    var POOL = [
      ["Brunch for 30, Saturday", "Catering", "Priya S."],
      ["Anniversary, 14 guests", "Private party", "Andre B."],
      ["Table for 9, Friday", "Large table", "Mei C."],
      ["Quote for a team lunch", "Quote", "Jo L."],
      ["Pancake bar for 60", "Catering", "Tom H."],
      ["Graduation lunch, 22", "Private party", "Nora V."],
      ["Table for 10, Thursday", "Large table", "Luis M."],
      ["Coffee for a meeting", "Catering", "Ines P."]
    ];
    var ORDER = ["new", "progress", "done"], LABEL = { "new": "New", progress: "In progress", done: "Done" };
    var CAP = 5, MAX_NEW = 3, FIRST = 2600, GAP = 5200;   /* rows kept, unread rows before arrivals wait, delays in ms */
    var next = 0, serial = $all(".kd-req", list).length, timer = 0, on = false, lastMove = -1e9;

    function rows() { return $all(".kd-req", list).filter(function (li) { return !li.classList.contains("kd-out"); }); }
    function unread() { return rows().filter(function (li) { return li.getAttribute("data-status") === "new"; }).length; }
    function paintCount() {
      var n = String(unread());
      if (countEl.textContent === n) { return; }
      countEl.textContent = n;
      countEl.setAttribute("data-n", n);
      if (!calm()) { replay(countEl, "kd-tick"); }
    }
    function setStatus(li, status) {
      var tag = $(".kd-tag", li);
      li.setAttribute("data-status", status);
      tag.textContent = LABEL[status];
      tag.className = "tag kd-tag kd-tag-" + status;
      if (!calm()) { replay(tag, "kd-tick"); }
    }
    function build(r) {
      var li = make("li", "kd-req"), btn = make("button", "kd-req-btn"), text = make("span", "kd-req-text"), who = make("span", "kd-req-who");
      serial += 1;
      btn.type = "button"; btn.id = "kd-req-" + serial;
      li.setAttribute("data-status", "new");
      who.appendChild(make("span", "", r[1])); who.appendChild(make("span", "", r[2]));
      text.appendChild(make("span", "kd-req-what", r[0])); text.appendChild(who);
      btn.appendChild(text); btn.appendChild(make("span", "kd-sr", "Status: ")); btn.appendChild(make("span", "tag kd-tag kd-tag-new", "New"));
      li.appendChild(btn);
      return li;
    }
    /* Arrivals wait while a pointer is moving over the list, and stop once enough rows sit unread. */
    function plan(ms) {
      if (!on || timer || calm() || unread() >= MAX_NEW) { return; }
      timer = setTimeout(arrive, ms);
    }
    function arrive() {
      var li, kept, extra, h, moving, first;
      timer = 0;
      if (!on) { return; }
      if (performance.now() - lastMove < 1500) { timer = setTimeout(arrive, 600); return; }   /* never move a row someone is about to press */
      if (unread() >= MAX_NEW) { return; }
      li = build(POOL[next % POOL.length]);
      next += 1;
      list.insertBefore(li, list.firstChild);
      kept = rows(); extra = kept.splice(CAP);
      extra.forEach(function (x) {
        var b = $("button", x);
        if (b && document.activeElement === b && kept.length) { $("button", kept[kept.length - 1]).focus(); }
        if (b) { b.tabIndex = -1; }
        x.classList.add("kd-out");
        x.setAttribute("aria-hidden", "true");
      });
      function tidy() { extra.forEach(function (x) { if (x.parentNode) { x.parentNode.removeChild(x); } }); extra = []; }
      h = li.offsetHeight;
      if (h && li.animate) {
        /* Everything starts one row up and slides down. The row past the cap slides out of the frame. */
        moving = $all(".kd-req", list);
        moving.forEach(function (row, i) {
          var anim = row.animate([{ transform: "translateY(-" + h + "px)" }, { transform: "none" }], { duration: 460, easing: "cubic-bezier(.2, .7, .2, 1)" });
          if (i === 0) { first = anim; }
        });
        first.onfinish = first.oncancel = tidy;
      } else { tidy(); }
      paintCount();
      plan(GAP);
    }

    list.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest(".kd-req-btn") : null, li = btn ? btn.parentNode : null;
      if (!li || li.classList.contains("kd-out")) { return; }
      setStatus(li, ORDER[(ORDER.indexOf(li.getAttribute("data-status")) + 1) % ORDER.length]);
      paintCount();
      plan(GAP / 2);
    });
    ["pointermove", "pointerdown"].forEach(function (ev) { list.addEventListener(ev, function () { lastMove = performance.now(); }, { passive: true }); });
    paintCount();

    return {
      need: 0.5,
      start: function () { on = true; plan(FIRST); },
      stop: function () { on = false; if (timer) { clearTimeout(timer); timer = 0; } }
    };
  }

  /* ---------- 6. nothing to patch: the first load race ---------- */
  function raceDemo(card) {
    var SLOW = 4000;   /* the heavier page takes this long. The lighter one takes its share of it. */
    var sum = $("#kd-race-sum", card), cap = $("#kd-race-cap", card), again = $("#kd-race-replay", card);
    var before = number("data-before-kb", 4200), after = number("data-after-kb", 450), top = Math.max(before, after);
    var lanes = [lane("before", before), lane("after", after)];
    var t = SLOW, raf = 0, last = 0, played = false, ratio = before / after;

    function number(name, fallback) { var v = parseFloat(card.getAttribute(name)); return v > 0 ? v : fallback; }
    function weight(kb) { var r = Math.round(kb); return r >= 1000 ? (kb / 1000).toFixed(1) + " MB" : r + " KB"; }
    function lane(key, kb) {
      var L = { kb: kb, share: kb / top, dur: SLOW * kb / top, el: $("#kd-race-" + key, card), fill: $("#kd-race-" + key + "-fill", card), num: $("#kd-race-" + key + "-num", card) };
      var flag = $("#kd-race-" + key + "-flag", card), req = $("#kd-race-" + key + "-req", card), n = Math.round(parseFloat(card.getAttribute("data-" + key + "-requests")));
      var pct = (L.share * 100).toFixed(2) + "%";
      L.fill.style.width = pct;
      setText($("#kd-race-" + key + "-spoken", card), weight(kb));
      /* "Ready" sits inside a long bar and beside a short one. */
      if (L.share > 0.62) { flag.style.left = "auto"; flag.style.right = "9px"; flag.classList.toggle("kd-flag-in", key === "after"); }
      else { flag.style.right = "auto"; flag.style.left = "calc(" + pct + " + 9px)"; flag.classList.remove("kd-flag-in"); }
      if (n > 0) { req.textContent = n + (n === 1 ? " request" : " requests"); req.hidden = false; }
      return L;
    }
    /* The ruler: at most six round marks from zero to the heavier page. */
    function ruler() {
      var box = $("#kd-race-axis", card), steps = [50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000, 25000, 50000], step = 100000, i, v, pct, mark;
      if (!box) { return; }
      for (i = 0; i < steps.length; i += 1) { if (top / steps[i] <= 5) { step = steps[i]; break; } }
      box.textContent = "";
      for (v = 0; v <= top; v += step) {
        pct = v / top * 100;
        mark = make("span", pct > 92 ? "kd-axis-end" : "", v === 0 ? "0" : v >= 1000 ? (v / 1000) + " MB" : v + " KB");
        mark.style.left = pct.toFixed(2) + "%";
        box.appendChild(mark);
      }
    }
    function paint(ms) {
      lanes.forEach(function (L) {
        var p = Math.min(1, ms / L.dur);
        L.fill.style.transform = "scaleX(" + p.toFixed(4) + ")";
        setDigits(L.num, weight(L.kb * p), p < 1);
        L.el.classList.toggle("kd-done", p >= 1);
      });
    }
    function frame(now) {
      t += Math.min(now - last, 64);
      last = now;
      paint(t);
      raf = t < SLOW ? requestAnimationFrame(frame) : 0;
    }
    /* Run the race from the top. With reduced motion, show the result instead. */
    function play() {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      played = true;
      if (calm()) { t = SLOW; paint(t); return; }
      t = 0; paint(0);
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }

    setText(cap, card.getAttribute("data-caption") || "Placeholder numbers.");
    if (ratio >= 1.15) { setText(sum, (ratio >= 10 ? Math.round(ratio) : Math.round(ratio * 10) / 10) + " times less to download."); }
    sum.hidden = ratio < 1.15;
    ruler();
    paint(SLOW);
    again.addEventListener("click", play);

    return {
      need: 0.6,   /* wait until most of the card shows, or the short bar is over before anyone sees it */
      start: function () { if (!played) { play(); } },
      /* Cut short: show the result now, and run the whole race again the next time it is on screen. */
      stop: function () {
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        if (t < SLOW) { t = SLOW; paint(t); played = false; }
      }
    };
  }

  /* ---------- on and off ---------- */
  function sync() {
    demos.forEach(function (d) {
      var want = enabled && !document.hidden && d.seen;
      if (want === d.on) { return; }
      d.on = want;
      d.card.classList.toggle("kd-on", want);
      if (want) { d.start(); } else { d.stop(); }
    });
  }
  function add(id, build) {
    var card = document.getElementById(id), d = null;
    if (!card) { return; }
    try { d = build(card); } catch (e) { if (window.console) { console.error("kit: " + id, e); } }
    if (!d) { return; }
    d.card = card; d.stage = $(".kd-stage", card) || card; d.on = false; d.seen = false; d.need = d.need || 0.25;
    demos.push(d);
  }
  function init() {
    var io, i, steps = [], again;
    root = document.getElementById("kit");
    if (ready || !root) { return; }
    ready = true;
    readHours();
    add("kd-card-phone", phoneDemo);
    add("kd-card-hours", hoursDemo);
    add("kd-card-menu", menuDemo);
    add("kd-card-book", bookDemo);
    add("kd-card-inbox", inboxDemo);
    add("kd-card-speed", raceDemo);
    /* A demo counts as on screen once enough of it shows (a quarter, unless it asks for more).
       A stage taller than the window only has to fill over half of the window. A hidden section never counts. */
    if ("IntersectionObserver" in window) {
      for (i = 0; i <= 20; i += 1) { steps.push(i / 20); }
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var box = en.boundingClientRect, view = en.rootBounds ? en.rootBounds.height : window.innerHeight;
          var most = box.height > 0 ? 0.6 * view / box.height : 1;
          demos.forEach(function (d) { if (d.stage === en.target) { d.seen = en.isIntersecting && en.intersectionRatio >= Math.min(d.need, most); } });
        });
        sync();
      }, { threshold: steps });
      demos.forEach(function (d) { io.observe(d.stage); });
    } else {
      demos.forEach(function (d) { d.seen = true; });
    }
    document.addEventListener("visibilitychange", sync);
    /* If the visitor turns reduced motion on or off, restart whatever is running under the new rule. */
    if (mq) {
      again = function () { demos.forEach(function (d) { if (d.on) { d.stop(); d.start(); } }); };
      if (mq.addEventListener) { mq.addEventListener("change", again); } else if (mq.addListener) { mq.addListener(again); }
    }
    sync();
  }

  WW.kit = {
    start: function () { enabled = true; init(); sync(); },
    stop: function () { enabled = false; sync(); }
  };
  init();
})();
