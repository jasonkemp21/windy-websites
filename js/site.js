/* Windy Websites. Plain JavaScript, no build step.
   1 pages (three views in one file)   2 in-page links   3 work filter   4 case viewer
   5 the hero: wind, stars, clock, rotating showcase     6 before and after sliders   7 contact message */
(function () {
  "use strict";
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  var calm = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var MAIL = "hello@windywebsites.com";
  var WW = window.WW = window.WW || {};

  /* ---------- 1. pages ---------- */
  var views = $all(".view");
  var VIEW_NAMES = views.map(function (v) { return v.getAttribute("data-view"); });
  var current = "home";
  function nameFromHash() {
    var h = (window.location.hash || "").replace(/^#/, "");
    return { view: VIEW_NAMES.indexOf(h) > 0 ? h : "home", anchor: VIEW_NAMES.indexOf(h) > 0 ? "" : h };
  }
  function paintView(name) {
    views.forEach(function (v) { v.hidden = v.getAttribute("data-view") !== name; });
    $all("[data-nav]").forEach(function (a) {
      if (a.getAttribute("data-nav") === name) { a.setAttribute("aria-current", "page"); } else { a.removeAttribute("aria-current"); }
    });
    document.title = name === "before-after" ? "Before and after | Windy Websites" : name === "inbox" ? "The staff inbox | Windy Websites" : "Windy Websites";
    if (WW.inbox) { if (name === "inbox" && WW.inbox.start) { WW.inbox.start(); } else if (WW.inbox.stop) { WW.inbox.stop(); } }
    if (WW.kit) { if (name === "home" && WW.kit.start) { WW.kit.start(); } else if (WW.kit.stop) { WW.kit.stop(); } }
    if (name === "before-after") { introWipe($(".ba-panel:not([hidden]) .ba:not([hidden])")); }
  }
  function scrollToId(id, smooth) {
    var target = id ? document.getElementById(id) : null;
    if (!target) { window.scrollTo(0, 0); return; }
    target.scrollIntoView({ behavior: smooth && !calm ? "smooth" : "auto", block: "start" });
    if (!target.hasAttribute("tabindex")) { target.setAttribute("tabindex", "-1"); }
    target.focus({ preventScroll: true });
  }
  function go(name, anchor, smooth) {
    if (name === current) { scrollToId(anchor, smooth); return; }
    var swap = function () { current = name; paintView(name); scrollToId(anchor, false); };
    if (document.startViewTransition && !calm) { document.startViewTransition(swap); } else { swap(); }
  }
  function route(smooth) { var r = nameFromHash(); go(r.view, r.anchor, smooth); }
  window.addEventListener("hashchange", function () { route(false); });

  /* ---------- 2. in-page links ---------- */
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a) { return; }
    var id = a.getAttribute("href").slice(1);
    e.preventDefault();
    if (VIEW_NAMES.indexOf(id) > 0) {                    /* another page of the site */
      if (window.location.hash !== "#" + id) { try { window.location.hash = id; } catch (ex) { go(id, "", false); } }
      else { go(id, "", true); }
      return;
    }
    var target = id ? document.getElementById(id) : null;
    var inView = target ? target.closest(".view") : null;
    var want = inView ? inView.getAttribute("data-view") : current;   /* contact and footer sit outside the views */
    if (want !== current) {
      try { history.replaceState(null, "", "#" + id); } catch (ex) { /* some frames forbid it */ }
      go(want, id, false);
    } else { scrollToId(id || "top", true); }
  });

  /* ---------- 3. work filter ---------- */
  var chips = $all(".chips-work .chip");
  var jobs = $all(".job");
  var shown = $("#shown");
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      var kind = chip.getAttribute("data-kind");
      var n = 0;
      chips.forEach(function (c) { c.setAttribute("aria-pressed", c === chip ? "true" : "false"); });
      jobs.forEach(function (job) {
        var show = kind === "all" || job.getAttribute("data-kind") === kind;
        job.hidden = !show;
        if (show) { n += 1; }
      });
      if (shown) { shown.textContent = n + (n === 1 ? " site shown." : " sites shown."); }
    });
  });

  /* ---------- 4. case viewer ---------- */
  var dlg = $("#case");
  var opener = null;
  function openCase(job) {
    var d = job.dataset;
    var name = $("h3", job).textContent;
    $("#case-title").textContent = name;
    $("#case-meta").innerHTML = $(".job-meta", job).innerHTML;      /* our own markup, copied as is */
    $("#case-blurb").textContent = $(".blurb", job).textContent;
    var list = $("#case-does");
    list.textContent = "";
    $all(".more li", job).forEach(function (li) { list.appendChild(li.cloneNode(true)); });
    var desk = $("#case-desk"), phone = $("#case-phone");
    desk.src = d.full; desk.width = +d.fullW; desk.height = +d.fullH;
    desk.alt = name + " on a desktop screen. Scroll inside the frame to see more of the page.";
    phone.src = d.phone; phone.alt = name + " on a phone.";
    $(".desk", dlg).scrollTop = 0;
    $("#case-go").href = d.url;
    $("#case-go-text").textContent = d.live === "yes" ? "Visit the live site" : "Open the concept";
    $("#case-note").textContent = d.live === "yes"
      ? "Live. Built and launched by Windy Websites for this client."
      : "Concept. A working site built to show the owner. Not the business's own site, and not connected to the business.";
    if (typeof dlg.showModal === "function") { dlg.showModal(); } else { dlg.setAttribute("open", ""); }
    dlg.scrollTop = 0;
  }
  function closeCase() { if (dlg.open && typeof dlg.close === "function") { dlg.close(); } else { dlg.removeAttribute("open"); } }
  if (dlg) {
    $all(".job-open").forEach(function (btn) {
      btn.addEventListener("click", function () { opener = btn; openCase(btn.closest(".job")); });
    });
    $("[data-case-close]", dlg).addEventListener("click", closeCase);
    dlg.addEventListener("click", function (e) { if (e.target === dlg) { closeCase(); } });
    dlg.addEventListener("close", function () { if (opener) { opener.focus(); opener = null; } });
  }

  /* The line: choosing a stop fills the board with the sites built there */
  var stopBtns = $all(".stop-btn"), boardRows = $all("#board-rows li");
  stopBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var id = btn.getAttribute("data-stop"), n = 0;
      stopBtns.forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
      boardRows.forEach(function (li) {
        var on = li.getAttribute("data-stop") === id, row = li.firstElementChild;
        li.hidden = !on;
        row.classList.remove("flip");
        if (on) { row.style.animationDelay = (n * 55) + "ms"; void row.offsetWidth; row.classList.add("flip"); n += 1; }
      });
      $("#board-stop").textContent = $(".stop", btn).textContent;
      $("#board-count").textContent = n + (n === 1 ? " site" : " sites");
    });
  });
  $all(".b-row[data-job]").forEach(function (row) {
    row.addEventListener("click", function () {
      var job = document.getElementById("job-" + row.getAttribute("data-job"));
      if (job && dlg) { opener = row; openCase(job); }
    });
  });

  /* ---------- 5. the hero ---------- */
  /* Chicago time, live */
  var clock = $("#chi-clock");
  function tick() {
    if (!clock) { return; }
    try { clock.textContent = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", hour: "numeric", minute: "2-digit" }).format(new Date()); }
    catch (ex) { clock.textContent = ""; }
  }
  tick(); window.setInterval(tick, 20000);

  /* The stars turn a little as the page scrolls */
  var heroStars = $(".field .stars");
  if (heroStars && !calm) {
    var spinQueued = false;
    window.addEventListener("scroll", function () {
      if (spinQueued) { return; }
      spinQueued = true;
      window.requestAnimationFrame(function () { spinQueued = false; heroStars.style.setProperty("--spin", (window.scrollY * 0.18).toFixed(1) + "deg"); });
    }, { passive: true });
  }

  /* Rotating showcase: one site at a time under a station sign */
  var show = $("#show");
  if (show) {
    var slides = $all(".show-stack img", show), at = 0, showTimer = 0, showPaused = false, showSeen = true;
    var sName = $("#show-name"), sWhere = $("#show-where"), sTag = $("#show-tag"), sBar = $(".show-progress i", show);
    var paintShow = function (i) {
      at = (i + slides.length) % slides.length;
      slides.forEach(function (im, k) { im.classList.toggle("is-on", k === at); });
      var d = slides[at].dataset;
      sName.textContent = d.name; sWhere.textContent = d.where;
      sTag.textContent = d.live === "yes" ? "Live" : "Concept";
      sTag.className = "tag" + (d.live === "yes" ? " tag-live" : " tag-on-ink");
      if (sBar) { sBar.style.animation = "none"; void sBar.offsetWidth; sBar.style.animation = ""; }
    };
    var runShow = function () {
      window.clearInterval(showTimer);
      show.classList.toggle("is-paused", calm || showPaused || !showSeen || current !== "home");
      if (calm || showPaused || !showSeen) { return; }
      showTimer = window.setInterval(function () { if (!document.hidden && current === "home") { paintShow(at + 1); } }, 3600);
    };
    show.addEventListener("pointerenter", function () { showPaused = true; runShow(); });
    show.addEventListener("pointerleave", function () { showPaused = false; runShow(); });
    show.addEventListener("focusin", function () { showPaused = true; runShow(); });
    show.addEventListener("focusout", function () { showPaused = false; runShow(); });
    $(".show-frame", show).addEventListener("click", function (e) {
      var job = document.getElementById("job-" + slides[at].dataset.slug);
      if (job && dlg) { opener = e.currentTarget; openCase(job); }
    });
    $all("[data-show-step]", show).forEach(function (b) {
      b.addEventListener("click", function () { paintShow(at + (+b.getAttribute("data-show-step"))); });
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { showSeen = en[0].isIntersecting; runShow(); }, { threshold: 0.2 }).observe(show);
    }
    paintShow(0); runShow();
  }

  /* Wind: thin streaks drifting across the flag's white field. A gust follows the pointer. */
  var canvas = $(".wind");
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext("2d"), W = 0, H = 0, parts = [], raf = 0, t = 0, gust = 0, windSeen = true, px = -999, py = -999;
    var sizeWind = function () {
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = Math.max(1, Math.round(W * dpr)); canvas.height = Math.max(1, Math.round(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var want = Math.min(120, Math.round(W / 13));
      while (parts.length < want) { parts.push(seed({}, true)); }
      parts.length = want;
    };
    var seed = function (p, anywhere) {
      p.x = anywhere ? Math.random() * W : -60 - Math.random() * 160;
      p.y = Math.random() * H; p.len = 26 + Math.random() * 96; p.v = 0.7 + Math.random() * 1.5;
      p.a = 0.10 + Math.random() * 0.26; p.ph = Math.random() * 6.283; p.w = Math.random() < 0.2 ? 2 : 1.25;
      return p;
    };
    var drawWind = function (move) {
      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = "round";
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        var ang = Math.sin(p.y * 0.011 + t * 0.55 + p.ph) * 0.2 + Math.sin(p.x * 0.004 + t * 0.3) * 0.1;
        var dx = p.x - px, dy = p.y - py, near = dx * dx + dy * dy < 26000 ? 1 : 0;
        var speed = p.v * (1 + gust * 1.6 + near * 1.4);
        var cx = Math.cos(ang), sy = Math.sin(ang);
        ctx.strokeStyle = "rgba(111,189,228," + (p.a + near * 0.18).toFixed(3) + ")";
        ctx.lineWidth = p.w;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - cx * p.len * (1 + gust * 0.5), p.y - sy * p.len); ctx.stroke();
        if (move) { p.x += cx * speed * 2.1; p.y += sy * speed * 2.1; if (p.x - p.len > W + 20 || p.y < -40 || p.y > H + 40) { seed(p, false); } }
      }
    };
    var loopWind = function () {
      raf = 0;
      if (!windSeen || document.hidden || current !== "home") { return; }
      t += 0.016; gust *= 0.965;
      drawWind(true);
      raf = window.requestAnimationFrame(loopWind);
    };
    var startWind = function () { if (!raf && !calm) { raf = window.requestAnimationFrame(loopWind); } };
    sizeWind(); drawWind(false);
    window.addEventListener("resize", function () { sizeWind(); drawWind(false); startWind(); });
    document.addEventListener("visibilitychange", startWind);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { windSeen = en[0].isIntersecting; startWind(); }, { threshold: 0 }).observe(canvas);
    }
    var field = canvas.parentNode;
    field.addEventListener("pointermove", function (e) {
      var r = canvas.getBoundingClientRect();
      px = e.clientX - r.left; py = e.clientY - r.top; gust = Math.min(1, gust + 0.05);
    });
    field.addEventListener("pointerleave", function () { px = -999; py = -999; });
    WW.wind = { start: startWind };
    startWind();
  }

  /* ---------- 6. before and after ---------- */
  var wiped = typeof WeakSet === "function" ? new WeakSet() : null;
  function setPos(ba, pct) {
    pct = Math.max(0, Math.min(100, pct));
    ba.style.setProperty("--pos", pct + "%");
    var r = $(".ba-range", ba);
    if (r && document.activeElement !== r) { r.value = Math.round(pct); }
  }
  function introWipe(ba) {
    if (!ba || calm || !wiped || wiped.has(ba) || ba.getAttribute("data-touched")) { return; }
    wiped.add(ba);
    var t0 = 0, keys = [[0, 50], [0.34, 86], [0.72, 22], [1, 50]];
    var ease = function (x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };
    var frame = function (now) {
      if (ba.getAttribute("data-touched")) { return; }
      if (!t0) { t0 = now; }
      var x = Math.min(1, (now - t0) / 2300), k = 1;
      while (k < keys.length - 1 && x > keys[k][0]) { k += 1; }
      var a = keys[k - 1], b = keys[k], local = (x - a[0]) / (b[0] - a[0]);
      setPos(ba, a[1] + (b[1] - a[1]) * ease(Math.max(0, Math.min(1, local))));
      if (x < 1) { window.requestAnimationFrame(frame); }
    };
    window.requestAnimationFrame(frame);
  }
  $all(".ba").forEach(function (ba) {
    var range = $(".ba-range", ba), dragging = false;
    var fromEvent = function (e) { var r = ba.getBoundingClientRect(); setPos(ba, ((e.clientX - r.left) / r.width) * 100); };
    ba.addEventListener("pointerdown", function (e) {
      if (e.button) { return; }
      dragging = true; ba.setAttribute("data-touched", "1");
      try { ba.setPointerCapture(e.pointerId); } catch (ex) { /* fine */ }
      fromEvent(e);
    });
    ba.addEventListener("pointermove", function (e) { if (dragging) { fromEvent(e); } });
    ["pointerup", "pointercancel"].forEach(function (n) { ba.addEventListener(n, function () { dragging = false; }); });
    if (range) {
      range.addEventListener("input", function () { ba.setAttribute("data-touched", "1"); ba.style.setProperty("--pos", range.value + "%"); });
    }
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { introWipe(ba); io.disconnect(); } }, { threshold: 0.55 });
      io.observe(ba);
    }
  });
  /* choose a business */
  var pairTabs = $all(".pair-tab"), panels = $all(".ba-panel");
  pairTabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      var id = tab.getAttribute("data-pair");
      pairTabs.forEach(function (x) { x.setAttribute("aria-pressed", x === tab ? "true" : "false"); });
      panels.forEach(function (p) { p.hidden = p.getAttribute("data-pair") !== id; });
      introWipe($('.ba-panel[data-pair="' + id + '"] .ba:not([hidden])'));
    });
  });
  /* desktop or phone */
  $all(".dev-tab").forEach(function (tab) {
    tab.addEventListener("click", function () {
      var dev = tab.getAttribute("data-dev");
      $all(".dev-tab").forEach(function (x) { x.setAttribute("aria-pressed", x.getAttribute("data-dev") === dev ? "true" : "false"); });
      $all(".ba-panel .ba").forEach(function (ba) { ba.hidden = ba.getAttribute("data-dev") !== dev; });
      introWipe($(".ba-panel:not([hidden]) .ba:not([hidden])"));
    });
  });

  /* ---------- 7. contact: write the message, then the visitor sends it ---------- */
  var form = $("#ask");
  if (form) {
    var ready = $("#ready"), err = $("#ask-err"), out = $("#ask-out"), send = $("#ask-send"), copy = $("#ask-copy");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = $("#f-name").value.trim(), biz = $("#f-biz").value.trim(), reach = $("#f-reach").value.trim();
      var site = $("#f-site").value.trim(), notes = $("#f-notes").value.trim();
      var missing = [];
      if (!name) { missing.push("your name"); }
      if (!biz) { missing.push("the business"); }
      if (!reach) { missing.push("a phone number or email"); }
      if (missing.length) {
        err.textContent = "Please add " + missing.join(", ") + ".";
        err.hidden = false; ready.hidden = true;
        $(!name ? "#f-name" : !biz ? "#f-biz" : "#f-reach").focus();
        return;
      }
      err.hidden = true;
      var lines = ["Hi Windy Websites,", "", "I would like to see a concept for my business.", "", "Name: " + name, "Business: " + biz];
      if (site) { lines.push("Current website: " + site); }
      lines.push("Reach me at: " + reach);
      if (notes) { lines.push("", notes); }
      var text = lines.join("\n");
      out.textContent = text;
      send.href = "mailto:" + MAIL + "?subject=" + encodeURIComponent("Concept for " + biz) + "&body=" + encodeURIComponent(text);
      ready.hidden = false;
      copy.textContent = "Copy the message";
      ready.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "nearest" });
    });
    copy.addEventListener("click", function () {
      var done = function (ok) { copy.textContent = ok ? "Copied" : "Select the text above to copy it"; };
      try { navigator.clipboard.writeText(out.textContent).then(function () { done(true); }, function () { done(false); }); }
      catch (ex) { done(false); }
    });
  }

  /* first paint: show the page the address asks for */
  (function () { var r = nameFromHash(); current = r.view; paintView(r.view); if (r.anchor) { scrollToId(r.anchor, false); } })();
})();
