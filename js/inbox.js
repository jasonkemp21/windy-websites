/* Windy Websites: the staff inbox demo. Plain JavaScript, no build step.
   How it works: one clock (requestAnimationFrame) plays one step at a time, and a step is a list of
   timed events. Pausing stops the clock, so nothing drifts and two loops can never run at once.
   The screen is always drawn from a small state object, so any step can be shown at once. */
(function () {
  "use strict";
  var WW = window.WW = window.WW || {};
  var PTS = "0,-50 9.15,-15.85 43.3,-25 18.3,0 43.3,25 9.15,15.85 0,50 -9.15,15.85 -43.3,25 -18.3,0 -43.3,-25 -9.15,-15.85";
  var STAR = '<svg viewBox="-50 -50 100 100" aria-hidden="true"><polygon points="' + PTS + '"/></svg>';

  /* ---------- the three businesses. Every name and request is made up. ----------
     form: [label, kind (type, pick or file), label in the inbox]
     asks: three requests to cycle through. v holds the form values in order.
     rows: requests already in the inbox [name, kind, status, summary, age, phone, note, art, file]
     more: counts further down the list, out of view [new, in progress, done, this week]
     pick: the choice offered in "Send one yourself" */
  var SKINS = [{
    biz: "Frost & Chisel Ice", url: "frostandchisel.example", ask: "Request a quote", kind: "Quote",
    form: [["Your name", "type"], ["Phone", "type"], ["Email", "type"], ["Event date", "pick"], ["What should we carve?", "type", "Piece"], ["Photo of your idea", "file", "Photo"]],
    asks: [
      { v: ["Dana Whitfield", "(312) 555-0142", "dana@example.com", "Sat, Jun 14", "A swan for a wedding. About 3 feet tall.", "swan-idea.jpg"], sum: "Swan for a wedding on Jun 14. Photo attached.", note: "Called. Sending a sketch Friday.", art: 0 },
      { v: ["Marcus Bell", "(773) 555-0118", "marcus@example.com", "Thu, Sep 18", "Our logo in a block for a company party.", "our-logo.png"], sum: "Logo block for a company party on Sep 18.", note: "Emailed a price. Waiting on the logo file.", art: 1 },
      { v: ["Priya Nair", "(872) 555-0167", "priya@example.com", "Fri, Dec 12", "An ice luge for a 40th birthday.", "luge-idea.jpg"], sum: "Ice luge for a 40th birthday on Dec 12.", note: "Texted. She will pick it up at 4:00.", art: 2 }
    ],
    rows: [
      ["Sam Okafor", "Quote", "progress", "Two centerpieces for a gala table.", "2 hr", "(312) 555-0104", "Sketch sent. Waiting to hear back.", 3, "centerpiece.jpg"],
      ["Elena Marsh", "Party room", "new", "Room for 30 on Oct 4, evening.", "5 hr", "(773) 555-0186"],
      ["Tom Becker", "Dry ice", "done", "20 lb of pellets. Pickup Sat at 10:00 am.", "Yesterday", "(872) 555-0139", "Picked up."],
      ["Gina Russo", "Quote", "done", "A number 50 for an anniversary.", "2 days", "(312) 555-0171", "Delivered Sunday."]
    ],
    more: [1, 2, 14, 5],
    pick: ["What do you need?", ["An ice sculpture", "An ice luge", "A logo in ice", "Dry ice"]]
  }, {
    biz: "Tallgrass Kitchen", url: "tallgrasskitchen.example", ask: "Plan a party", kind: "Party",
    form: [["Your name", "type"], ["Phone", "type"], ["Email", "type"], ["Date and time", "pick"], ["Party size", "pick"], ["Anything we should know?", "type", "Notes"]],
    asks: [
      { v: ["Renee Castillo", "(773) 555-0131", "renee@example.com", "Fri, May 9 at 7:00 pm", "12 guests", "Birthday dinner. Two guests are vegetarian."], sum: "Party of 12, Fri May 9 at 7:00 pm. Birthday.", note: "Called. Holding the back room until Thursday." },
      { v: ["Owen Bradley", "(312) 555-0176", "owen@example.com", "Sat, Jun 21 at 6:30 pm", "20 guests", "Rehearsal dinner. A set menu would be great."], sum: "Party of 20, Sat Jun 21 at 6:30 pm. Rehearsal dinner.", note: "Emailed the set menu. Waiting on his picks." },
      { v: ["Mei Tanaka", "(872) 555-0109", "mei@example.com", "Sun, Jul 6 at 11:00 am", "9 guests", "Retirement brunch. One high chair, please."], sum: "Party of 9, Sun Jul 6 at 11:00 am. Brunch.", note: "Confirmed by phone. Two tables by the window." }
    ],
    rows: [
      ["Carla Jensen", "Catering", "progress", "Lunch for 25, delivered Tue at 11:30 am.", "1 hr", "(312) 555-0153", "Menu sent. She picks by Monday."],
      ["Devon Hale", "Party", "new", "Party of 8, Sat May 3 at 8:00 pm.", "3 hr", "(773) 555-0112"],
      ["Ruth Alvarez", "Pickup", "done", "Two pies. Pickup Fri at 4:00 pm.", "Yesterday", "(872) 555-0147", "Picked up."],
      ["Ben Kowalski", "Party", "done", "Party of 15 for a graduation lunch.", "2 days", "(312) 555-0198", "Went well. Sent a thank you."]
    ],
    more: [2, 1, 22, 7],
    pick: ["Party size", ["8 guests", "12 guests", "20 guests", "30 or more"]]
  }, {
    biz: "Scrub & Wag Grooming", url: "scrubandwag.example", ask: "Request an appointment", kind: "Appointment",
    form: [["Your name", "type"], ["Phone", "type"], ["Email", "type"], ["Your dog", "type", "Dog"], ["Service", "pick"], ["Best day", "pick"]],
    asks: [
      { v: ["Jordan Ellis", "(773) 555-0155", "jordan@example.com", "Biscuit, goldendoodle, 45 lb", "Full groom", "Tue or Wed morning"], sum: "Full groom for Biscuit. Tue or Wed morning.", note: "Texted. Booked Tuesday at 9:00." },
      { v: ["Nora Feldman", "(312) 555-0190", "nora@example.com", "Olive, mini schnauzer, 16 lb", "Bath and nail trim", "Any day after 3:00 pm"], sum: "Bath and nail trim for Olive. After 3:00 pm.", note: "Called. Thursday at 3:30 works." },
      { v: ["Luis Romero", "(872) 555-0123", "luis@example.com", "Tank, bulldog, 52 lb", "Bath and brush", "Saturday morning"], sum: "Bath and brush for Tank. Saturday morning.", note: "Left a voicemail. Holding Saturday at 10:00." }
    ],
    rows: [
      ["Hannah Brooks", "Appointment", "progress", "Full groom for Pepper. Friday morning.", "40 min", "(773) 555-0164", "Offered Friday at 10:30. Waiting on a reply."],
      ["Greg Novak", "Question", "new", "Can I walk in for a nail trim?", "2 hr", "(312) 555-0127"],
      ["Tasha Reed", "Appointment", "done", "Bath and brush for Moose. Monday.", "Yesterday", "(872) 555-0181", "Done. Rebooked for next month."],
      ["Paul Ito", "Pickup", "done", "Two bags of treats. Pickup Sat.", "2 days", "(773) 555-0115", "Picked up."]
    ],
    more: [1, 1, 17, 6],
    pick: ["Service", ["Full groom", "Bath and brush", "Nail trim", "Puppy first visit"]]
  }];
  var CAP = ["", "A customer asks from their phone.", "The request leaves the phone. That star is the request.", "It lands at the top of the staff inbox, marked New.", "Staff open it. Every detail is there.", "They mark it In progress and leave a note for the team.", "The job is finished. One tap marks it Done."];
  var MINE = ["", "", "Your request is on its way to the staff inbox.", "It landed at the top, marked New.", "That is your request, open in the staff inbox. Nothing was saved."];
  var TRY = "Your turn. Type a name, pick one, then press Send.";
  var TAGS = { "new": ["New", "ib-tag-new"], progress: ["In progress", "ib-tag-prog"], done: ["Done", "ib-tag-done"], archived: ["Archived", "ib-tag-arch"] };
  /* abstract drawings that stand in for an attached photo */
  var ART = [
    '<path class="ib-a1" d="M15 38C15 28 25 24 35 27L50 22 46 38Z"/><path class="ib-a2" d="M25 31 44 26 40 36Z"/><path class="ib-a3" d="M22 31C13 23 15 9 24 9 29 9 30 15 26 16"/>',
    '<path class="ib-a1" d="M14 14 44 9 51 14 51 33 21 38 14 33Z"/><path class="ib-a2" d="M14 14 44 9 44 28 14 33Z"/><circle class="ib-a3" cx="29" cy="21" r="6"/>',
    '<path class="ib-a1" d="M11 38 41 8 53 12 27 38Z"/><path class="ib-a3" d="M22 34 45 12"/>',
    '<path class="ib-a1" d="M32 5 49 20 32 38 15 20Z"/><path class="ib-a2" d="M32 5 38 20 32 38 26 20Z"/><path class="ib-a3" d="M15 20H49"/>'
  ];

  var root = null, el = {}, P = null, F = null, raf = 0, last = 0, uid = 0, calm = false;
  /* S: where the demo is. ph: what the phone shows. C: the drawn pointer. */
  var S = { skin: 0, r: 0, k: 1, t: 0, mode: "auto", want: true, on: true, seen: false, atEnd: false, landed: [], base: [], cur: null, open: null, dur: [] };
  var ph = { mode: "form", full: false, at: "top", star: false };
  var C = { x: 0, y: 0, x0: 0, y0: 0, on: false, busy: false, get: null };

  /* ---------- small helpers ---------- */
  function h(tag, cls, text) { var n = document.createElement(tag); if (cls) { n.className = cls; } if (text != null) { n.textContent = text; } return n; }
  function add(p) { for (var i = 1; i < arguments.length; i++) { p.appendChild(arguments[i]); } return p; }
  function ref(name) { return root.querySelector('[data-ib="' + name + '"]'); }
  function all(sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); }
  function kick(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }   /* replay a CSS animation */
  function ease(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
  function skin() { return SKINS[S.skin]; }
  function spot(n, fx, fy, box) { var a = n.getBoundingClientRect(), b = box.getBoundingClientRect(); return { x: a.left - b.left + a.width * fx, y: a.top - b.top + a.height * fy }; }
  function art(i) { return '<svg class="ib-art" viewBox="0 0 64 48" aria-hidden="true"><rect class="ib-a0" x="9" y="38" width="46" height="5"/>' + ART[i] + "</svg>"; }

  /* ---------- requests ---------- */
  function baseRows(sk) {
    return sk.rows.map(function (r, i) {
      var f = [["Phone", r[5]], ["Email", r[0].split(" ")[0].toLowerCase() + "@example.com"], ["Request", r[3]]];
      if (r[8]) { f.push(["Photo", r[8], "file"]); }
      return { id: "b" + i, name: r[0], kind: r[1], st: r[2], sum: r[3], ago: r[4], note: r[6] || "", typed: r[6] || "", art: r[7], fields: f };
    });
  }
  function sample(sk, i) {
    var a = sk.asks[i];
    return { id: "q" + (++uid), name: a.v[0], kind: sk.kind, st: "new", sum: a.sum, min: 0, note: a.note, typed: "", art: a.art, v: a.v,
      fields: sk.form.slice(1).map(function (f, j) { return [f[2] || f[0], a.v[j + 1], f[1]]; }) };
  }
  function setCur(rec, mine) {            /* the request in play, and how long each of its steps runs */
    S.cur = { rec: rec, mine: !!mine, here: false };
    S.dur = [0, 1, 2, 3, 4, 5, 6].map(function (k) { return k && !(mine && (k < 2 || k > 4)) ? plan(k).d : 0; });
  }
  function rows() { var c = S.cur; return (c && c.here ? [c.rec] : []).concat(S.landed, S.base); }
  function ago(r) { return r.ago || (r.min ? r.min + " min" : "Just now"); }
  function fold() {                       /* put the current request away before the next one starts */
    var c = S.cur;
    S.cur = null;
    if (c && c.here) {
      S.landed.forEach(function (r) { r.min += 3; });
      c.rec.min = 2; c.rec.focus = false;
      if (!c.rec.saved) { c.rec.typed = ""; }
      S.landed.unshift(c.rec);
      if (!c.mine) { S.r += 1; }
    }
    if (S.r >= skin().asks.length) {      /* all three shown: clear the desk and go around again */
      S.r = 0; S.landed = []; S.base = baseRows(skin()); S.open = null;
      kick(el.body, "ib-is-swap");
    }
  }

  /* ---------- drawing: the phone ---------- */
  function buildForm() {
    el.form.textContent = "";
    add(el.form, h("p", "ib-form-h", skin().ask));
    el.f = skin().form.map(function (f) {
      var t = h("span", "ib-f-t");
      var w = add(h("div", "ib-f ib-f-" + f[1]), h("span", "ib-f-l", f[0]), add(h("span", "ib-f-v"), t, h("i", "ib-caret")));
      el.form.appendChild(w);
      return { w: w, t: t, s: null };
    });
    el.send = add(el.form, h("div", "ib-send", "Send request")).lastChild;
  }
  function fieldText(i, s) {
    var f = el.f[i], kind = skin().form[i][1];
    if (f.s === s) { return; }
    f.s = s;
    if (kind === "file" && s) { f.t.innerHTML = art(S.cur.rec.art); f.t.appendChild(h("span", "", s)); }
    else { f.t.textContent = s || (kind === "file" ? "Add a photo" : kind === "pick" ? "Choose" : ""); }
    f.w.classList.toggle("ib-is-full", !!s);
  }
  function focusField(i) {
    el.f.forEach(function (f, j) { f.w.classList.toggle("ib-is-on", j === i); });
    ph.at = i < 0 ? "end" : i;
    scrollPhone();
  }
  function scrollPhone(now) {             /* slide the form just far enough to keep the field in use in view */
    var room = el.view.clientHeight, max = Math.max(0, el.form.offsetHeight - room), top = 0, f;
    if (ph.at === "end") { top = max; }
    else if (ph.at !== "top") { f = el.f[ph.at].w; top = f.offsetTop + f.offsetHeight + 76 - room; }
    if (now) { el.form.style.transition = "none"; }
    el.form.style.transform = "translateY(" + -Math.max(0, Math.min(max, top)) + "px)";
    if (now) { void el.form.offsetWidth; el.form.style.transition = ""; }
  }
  function drawPhone() {
    var m = ph.mode, v = S.cur.rec.v;
    el.view.hidden = m !== "form"; el.sent.hidden = m !== "sent"; el.tryform.hidden = m !== "try";
    if (m === "form") {
      el.f.forEach(function (f, i) { fieldText(i, ph.full ? v[i] : ""); f.w.classList.remove("ib-is-on"); });
      el.send.classList.remove("ib-is-down", "ib-is-tap");
      scrollPhone(true);
    }
    if (m === "sent") {
      el.thanks.textContent = "Thanks, " + S.cur.rec.name.split(" ")[0] + ". We will be in touch soon.";
      el.sent.classList.toggle("ib-is-left", !ph.star);
      el.sent.classList.remove("ib-is-in");
    }
  }

  /* ---------- drawing: the inbox ---------- */
  function tagFor(st, pop) {
    var t = h("span", "ib-tag " + TAGS[st][1] + (pop ? " ib-is-pop" : ""));
    if (st === "new") { t.innerHTML = STAR; }
    t.appendChild(document.createTextNode(TAGS[st][0]));
    return t;
  }
  function drawTiles(quiet) {
    var n = { "new": 0, progress: 0, done: 0 }, more = skin().more, list = rows();
    list.forEach(function (r) { if (n[r.st] != null) { n[r.st] += 1; } });
    [n["new"] + more[0], n.progress + more[1], n.done + more[2], more[3] + list.length - S.base.length].forEach(function (v, i) {
      var t = el.n[i];
      if (t.textContent === String(v)) { return; }
      t.textContent = v;
      if (quiet) { t.classList.remove("ib-is-tick"); } else { kick(t, "ib-is-tick"); }
    });
  }
  function drawList(fresh, pop) {         /* fresh: the row that just landed. pop: the row whose status just changed. */
    var list = el.list;
    list.textContent = ""; list.classList.remove("ib-is-shift");
    rows().forEach(function (r) {
      var row = h("div", "ib-row" + (r === S.open ? " ib-is-open" : "") + (r.st === "new" ? " ib-is-new" : r.st === "progress" ? "" : " ib-is-quiet"));
      row.setAttribute("data-id", r.id);
      add(row, add(h("span", "ib-row-top"), h("b", "ib-row-name", r.name), h("span", "ib-ago", ago(r))),
        add(h("span", "ib-row-tags"), h("span", "ib-tag", r.kind), tagFor(r.st, pop === r.id)),
        h("span", "ib-row-sum", r.sum));
      list.appendChild(row);
      if (fresh === r.id) { row.classList.add("ib-is-in"); list.style.setProperty("--ib-h", row.offsetHeight + "px"); list.classList.add("ib-is-shift"); }
    });
  }
  function drawDetail(fx) {               /* fx: "in" (just opened), "st" (status changed), "saved" (note saved) */
    var r = S.open, d = el.detail, fields = h("div", "ib-d-fields"), chips = h("span", "ib-chips");
    var copy = h("span", "ib-act", "Copy details"), save = h("span", "ib-act ib-act-ink", "Save");
    d.textContent = ""; d.classList.remove("ib-is-in");
    if (!r) { return; }
    r.fields.forEach(function (f) {
      var v = h("span", "ib-d-v");
      if (f[2] === "file") { v.innerHTML = art(r.art); v.appendChild(h("span", "", f[1])); v.className += " ib-d-file"; } else { v.textContent = f[1]; }
      add(fields, add(h("div", "ib-d-f" + (f[2] === "file" ? " ib-is-file" : f[1].length > 22 ? " ib-is-wide" : "")), h("span", "ib-d-l", f[0]), v));
    });
    Object.keys(TAGS).forEach(function (st) {
      var c = h("span", "ib-chip" + (st === r.st ? " ib-is-on" : ""), TAGS[st][0]);
      c.setAttribute("data-st", st); chips.appendChild(c);
    });
    copy.setAttribute("data-ib-copy", ""); save.setAttribute("data-ib-save", "");
    el.note = h("span", "ib-note-t", r.typed);
    add(d,
      add(h("div", "ib-d-top"), h("b", "ib-d-name", r.name), add(h("span", "ib-d-meta"), h("span", "ib-tag", r.kind), tagFor(r.st, fx === "st"), h("span", "ib-ago", ago(r)))),
      fields,
      add(h("div", "ib-d-acts"), h("span", "ib-act", "Call"), h("span", "ib-act", "Text"), h("span", "ib-act", "Email"), copy),
      add(h("div", "ib-d-row"), h("span", "ib-d-l", "Status"), chips),
      add(h("div", "ib-d-notes"), h("span", "ib-d-l", "Staff notes. Only staff see these."),
        add(h("div", "ib-note" + (r.focus ? " ib-is-on" : "")), el.note, h("i", "ib-caret")),
        add(h("div", "ib-d-save"), save, h("span", "ib-saved" + (r.saved ? " ib-is-on" : "") + (fx === "saved" ? " ib-is-pop" : ""), "Note saved."))));
    if (fx === "in") { d.classList.add("ib-is-in"); }
  }
  function setSt(r, st) { r.st = st; drawList(null, r.id); drawDetail("st"); drawTiles(); }
  function rowEl(id) { return el.list.querySelector('[data-id="' + id + '"]'); }

  /* ---------- drawing: caption, dots, progress bar ---------- */
  function drawDeck() {
    var m = S.mode, k = S.k, text = m === "try" ? TRY : m === "mine" ? MINE[k] : CAP[k];
    if (el.capt.textContent !== text) { el.capk.textContent = m === "auto" ? "Step " + k + " of 6. " : ""; el.capt.textContent = text; }
    el.capn.textContent = m === "try" ? "" : k;
    el.dots.forEach(function (d, i) {
      if (m !== "try" && i + 1 === k) { d.setAttribute("aria-current", "step"); } else { d.removeAttribute("aria-current"); }
      d.classList.toggle("ib-is-past", m !== "try" && i + 1 < k);
    });
    el.trybtn.textContent = m === "try" ? "Back to the demo" : "Send one yourself";
  }
  function drawBar() {
    var d = S.dur, done = 0, total = 0, k;
    for (k = 1; k <= 6; k++) { total += d[k]; if (k < S.k) { done += d[k]; } }
    if (S.k) { done += S.atEnd ? d[S.k] : Math.min(S.t, d[S.k]); }
    el.bar.style.transform = "scaleX(" + (S.mode === "try" || !total ? 0 : Math.min(1, done / total)).toFixed(4) + ")";
  }

  /* ---------- the drawn pointer ---------- */
  function curPut() { el.cur.style.transform = "translate(" + C.x.toFixed(1) + "px," + C.y.toFixed(1) + "px)"; el.cur.classList.toggle("ib-is-on", C.on); }
  function curTo() { var g = C.get && C.get(); return g && g[0] ? spot(g[0], g[1], g[2], el.win) : null; }
  function curAim(get) {                  /* start a move toward a point on an element */
    var to;
    C.get = get; C.busy = true;
    if (!C.on) { to = curTo() || { x: 0, y: 0 }; C.x = Math.min(el.win.clientWidth - 30, to.x + 150); C.y = to.y + 130; C.on = true; }
    C.x0 = C.x; C.y0 = C.y;
  }
  function curStep(p) {
    var to = curTo(), e = ease(p);
    if (p >= 1) { C.busy = false; }
    if (!to) { return; }
    C.x = C.x0 + (to.x - C.x0) * e; C.y = C.y0 + (to.y - C.y0) * e - Math.sin(Math.PI * e) * 12;
    curPut();
  }
  function curClick() { kick(el.cur, "ib-is-click"); }
  function curPlace() { var to = C.on && !C.busy && curTo(); if (to) { C.x = to.x; C.y = to.y; } curPut(); }

  /* ---------- the star in flight ---------- */
  function flyPath() {                    /* a curve from the star on the phone to the top of the list */
    var st = el.stage, a = spot(el.pstar, 0.5, 0.5, st), b = spot(el.list, 0, 0, st);
    var x1 = b.x + 34, y1 = b.y + 30, dx = x1 - a.x, dy = y1 - a.y, out, d;
    if (Math.abs(dx) > Math.abs(dy)) {    /* side by side: up and over */
      d = [a.x + dx * 0.05, a.y - 290, x1 - dx * 0.5, y1 - 230];
    } else {                              /* stacked: swing out, then down */
      out = Math.min(120, st.clientWidth - a.x - 40);
      d = [a.x + out, a.y + dy * 0.16, x1 + out + 50, y1 - dy * 0.42];
    }
    el.path.setAttribute("d", "M" + a.x + " " + a.y + "C" + d[0] + " " + d[1] + " " + d[2] + " " + d[3] + " " + x1 + " " + y1);
    F = { len: el.path.getTotalLength(), stacked: Math.abs(dx) <= Math.abs(dy) };
  }
  function flyInit() {
    flyPath();
    ph.star = false; el.sent.classList.add("ib-is-left"); el.air.classList.add("ib-is-on");
    flyStep(0);
    if (S.cur.mine && F.stacked && el.win.getBoundingClientRect().top > window.innerHeight * 0.5) {
      el.win.parentNode.scrollIntoView({ behavior: "smooth", block: "start" });   /* on a phone, follow the visitor's own star down to the inbox */
    }
  }
  function flyStep(p) {
    var e, at, pt, up, s, tail, turn;
    if (!F) { return; }
    F.p = p;
    e = p * p * (3 - 2 * p); at = F.len * e; pt = el.path.getPointAtLength(at); up = Math.sin(Math.PI * p);
    s = (1 + 0.6 * up) * (p > 0.86 ? 1 - (p - 0.86) / 0.14 * 0.5 : 1);   /* lift, then tuck in to land */
    tail = F.len * 0.36 * up;
    turn = " rotate(" + (e * 240).toFixed(1) + "deg) scale(" + s.toFixed(3) + ")";
    el.fly.style.transform = "translate(" + pt.x.toFixed(1) + "px," + pt.y.toFixed(1) + "px)" + turn;
    el.flysh.style.transform = "translate(" + (pt.x + 2 + 11 * up).toFixed(1) + "px," + (pt.y + 2 + 11 * up).toFixed(1) + "px)" + turn;   /* the shadow drifts away as the star lifts */
    el.path.style.strokeDasharray = tail.toFixed(1) + " " + (F.len + 20).toFixed(1);
    el.path.style.strokeDashoffset = (tail - at).toFixed(1);
  }
  function flyEnd() { F = null; el.air.classList.remove("ib-is-on"); }

  /* ---------- the scene after step j (0 means before anything has happened) ---------- */
  function snap(j) {
    var c = S.cur, r = c.rec;
    flyEnd();
    ph.mode = j >= 2 ? "sent" : c.mine ? "try" : "form"; ph.full = j >= 1; ph.at = j >= 1 ? "end" : "top"; ph.star = false;
    c.here = j >= 3;
    r.st = j >= 6 ? "done" : j >= 5 ? "progress" : "new";
    r.typed = j >= 5 ? r.note : ""; r.saved = j >= 5; r.focus = false;
    if (j >= 4) { S.open = r; } else if (!S.open || S.open === r || rows().indexOf(S.open) < 0) { S.open = S.landed[0] || S.base[0]; }
    C.busy = false; C.on = !c.mine && (j === 4 || j === 5);
    C.get = j === 4 ? function () { return [rowEl(r.id), 0.6, 0.6]; } : j === 5 ? saveSpot : null;
    drawPhone(); drawList(); drawDetail(); drawTiles(true); curPlace();
  }
  function saveSpot() { return [el.detail.querySelector("[data-ib-save]"), 0.5, 0.6]; }
  function chipSpot(st) { return function () { return [el.detail.querySelector('[data-st="' + st + '"]'), 0.5, 0.6]; }; }

  /* ---------- the script: what happens, and when, in step k ---------- */
  function plan(k) {
    var ev = [], t = 0, c = S.cur, r = c.rec;
    function at(f) { ev.push({ a: t, b: t, f: f }); }                              /* do this now */
    function wait(ms) { t += ms; }
    function over(ms, f, init) { ev.push({ a: t, b: t + ms, f: f, i: init }); t += ms; }   /* do this over time, f(0..1) */
    function go(get, ms) { over(ms, curStep, function () { curAim(get); }); at(curClick); wait(180); }   /* point and click */
    if (k === 1) {                        /* the form types itself, then Send is pressed */
      wait(700);
      skin().form.forEach(function (f, i) {
        var s = r.v[i];
        at(function () { focusField(i); }); wait(260);
        if (f[1] === "type") { over(s.length * 38, function (p) { fieldText(i, s.slice(0, Math.round(p * s.length))); }); }
        else { wait(240); at(function () { fieldText(i, s); }); wait(260); }
        wait(160);
      });
      at(function () { focusField(-1); }); wait(450);
      at(function () { el.send.classList.add("ib-is-down"); kick(el.send, "ib-is-tap"); }); wait(260);
      at(function () { el.send.classList.remove("ib-is-down"); }); wait(220);
    }
    if (k === 2) {                        /* "Request received", then the star flies */
      at(function () { ph.mode = "sent"; ph.star = true; drawPhone(); el.sent.classList.add("ib-is-in"); }); wait(950);
      over(2000, flyStep, flyInit); at(flyEnd);
    }
    if (k === 3) {                        /* it lands at the top as New */
      at(function () { c.here = true; drawList(r.id); drawTiles(); }); wait(c.mine ? 1500 : 2300);
    }
    if (k === 4) {                        /* staff open it */
      go(function () { return [rowEl(r.id), 0.6, 0.6]; }, 950);
      at(function () { S.open = r; drawList(); drawDetail("in"); }); wait(c.mine ? 800 : 2700);
      if (c.mine) { at(function () { C.on = false; curPut(); }); wait(300); }
    }
    if (k === 5) {                        /* In progress, then a note */
      go(chipSpot("progress"), 800);
      at(function () { setSt(r, "progress"); }); wait(1000);
      go(function () { return [el.note.parentNode, 0.3, 0.5]; }, 650);
      at(function () { r.focus = true; drawDetail(); }); wait(220);
      over(r.note.length * 40, function (p) {
        var s = r.note.slice(0, Math.round(p * r.note.length));
        if (s !== r.typed) { r.typed = s; el.note.textContent = s; }
      });
      wait(380);
      go(saveSpot, 520);
      at(function () { r.focus = false; r.saved = true; drawDetail("saved"); }); wait(1700);
    }
    if (k === 6) {                        /* Done */
      go(chipSpot("done"), 760);
      at(function () { setSt(r, "done"); }); wait(1500);
      at(function () { C.on = false; curPut(); }); wait(900);
    }
    return { ev: ev, d: t };
  }

  /* ---------- the clock ---------- */
  function run() {                        /* fire every event the clock has reached, in order */
    var i, e, p;
    for (i = 0; i < P.ev.length; i++) {
      e = P.ev[i];
      if (e.done) { continue; }
      if (S.t < e.a) { break; }
      if (!e.on) { e.on = true; if (e.i) { e.i(); } }
      p = e.b > e.a ? Math.min(1, (S.t - e.a) / (e.b - e.a)) : 1;
      e.f(p);
      if (p < 1) { break; }
      e.done = true;
    }
  }
  function enter(k) { S.k = k; S.t = 0; S.atEnd = false; P = plan(k); drawDeck(); }
  function jump(k, end) {                 /* show step k at once: from its start, or already finished */
    S.k = k; S.t = 0; S.atEnd = !!end;
    snap(end ? k : k - 1);
    P = plan(k);
    drawDeck(); drawBar();
  }
  function begin() { setCur(sample(skin(), S.r)); jump(1, calm); }   /* the next sample request */
  function leave() { fold(); S.mode = "auto"; begin(); }             /* back to the script */
  function stepOn() {
    if (S.mode === "mine" && S.k >= 4) { S.want = false; S.atEnd = true; sync(); return; }   /* the visitor's request is open: stop here */
    if (S.k >= 6) { fold(); begin(); kick(el.form, "ib-is-in"); } else { enter(S.k + 1); }
  }
  function tick(now) {
    var dt = last ? Math.min(64, now - last) : 16;   /* a long gap never becomes a jump */
    raf = requestAnimationFrame(tick);
    last = now;
    if (S.atEnd) { stepOn(); }
    else {
      S.t += dt; run();
      if (S.t >= P.d) { stepOn(); if (raf && !S.atEnd) { run(); } }   /* start the next step in the same frame */
    }
    drawBar();
  }
  function sync() {                       /* run the clock only when the demo should be moving */
    var go = S.on && S.seen && !document.hidden && S.want && !calm && S.mode !== "try" && !!P;
    var playing = S.want && S.mode !== "try";
    if (go && !raf) { last = 0; raf = requestAnimationFrame(tick); }
    if (!go && raf) { cancelAnimationFrame(raf); raf = 0; }
    root.classList.toggle("ib-paused", !go);
    el.play.classList.toggle("ib-is-play", !playing);
    el.playt.textContent = playing ? "Pause" : "Play";
  }
  function clearFx() {                    /* drop one-shot animation classes so nothing replays when a hidden view comes back */
    var fx = ["ib-is-in", "ib-is-tick", "ib-is-pop", "ib-is-tap", "ib-is-click", "ib-is-swap", "ib-is-shift"];
    all("." + fx.join(",.")).forEach(function (n) { n.classList.remove.apply(n.classList, fx); });
  }
  function relayout() {                   /* sizes changed, or the page was just shown */
    var p;
    if (ph.mode === "form") { scrollPhone(); }
    curPlace();
    if (F) { p = F.p; flyPath(); flyStep(p || 0); }
  }

  /* ---------- controls ---------- */
  function load(i) {                      /* switch business, or start over */
    var sk = SKINS[i];
    S.skin = i; S.r = 0; S.landed = []; S.base = baseRows(sk); S.open = null; S.mode = "auto";
    el.tabs.forEach(function (b, j) { b.setAttribute("aria-pressed", j === i ? "true" : "false"); });
    ref("pbiz").textContent = sk.biz; ref("abiz").textContent = sk.biz;
    ref("purl").textContent = sk.url; ref("aurl").textContent = sk.url + "/admin";
    ref("tryh").textContent = sk.ask; ref("trylabel").textContent = sk.pick[0];
    el.pick.textContent = "";
    sk.pick[1].forEach(function (o) { el.pick.appendChild(h("option", "", o)); });
    buildForm();
    setCur(sample(sk, 0));
    jump(calm ? 4 : 1, calm);             /* with reduced motion, start on the frame that shows the most */
    sync();
  }
  function goStep(k) {
    if (S.mode !== "auto") { fold(); S.mode = "auto"; S.want = true; setCur(sample(skin(), S.r)); }   /* back to the script, playing */
    jump(k, calm || !S.want);                /* playing: run the step. paused: show it finished. */
    sync();
  }
  function onPlay() {
    if (S.mode !== "auto") { leave(); S.want = true; } else { S.want = !S.want; }
    sync();
  }
  function onNext() {
    if (S.mode !== "auto") { leave(); }
    else if (S.k >= 6) { fold(); begin(); }
    else { jump(S.k + 1, true); }
    sync();
  }
  function onTry() {                      /* "Send one yourself": stop the script and hand over the phone */
    if (S.mode === "try") { leave(); sync(); return; }
    fold();
    S.mode = "try";
    setCur(sample(skin(), S.r));
    snap(0);
    ph.mode = "try"; drawPhone();
    P = null; S.k = 0; S.t = 0; S.atEnd = false;
    el.err.hidden = true; el.name.removeAttribute("aria-invalid");
    drawDeck(); drawBar(); sync();
    el.name.focus();
  }
  function onSend(e) {                    /* the visitor's own request. It lives in this page only. */
    var name = el.name.value.replace(/\s+/g, " ").trim().slice(0, 40), sk = skin(), pick = el.pick.value;
    e.preventDefault();
    if (S.mode !== "try") { return; }
    if (!name) { el.err.hidden = false; el.name.setAttribute("aria-invalid", "true"); el.name.focus(); return; }
    setCur({ id: "m" + (++uid), name: name, kind: sk.kind, st: "new", sum: pick + ". Sent from this page.", min: 0, note: "", typed: "",
      fields: [[sk.pick[0], pick], ["Sent from", "The demo form on this page"], ["Saved", "Nowhere. This is only a demo."]] }, true);
    S.mode = "mine"; S.want = true;
    jump(calm ? 4 : 2, calm);
    if (calm) { S.want = false; }
    sync();
    el.trybtn.focus();
  }
  function onPoke(e) {                    /* a visitor clicks inside the inbox: let them look around */
    var t = e.target.closest ? e.target.closest("[data-id],[data-st],[data-ib-copy]") : null, id, st, r, text, said;
    if (!t) { return; }
    id = t.getAttribute("data-id"); st = t.getAttribute("data-st");
    if (!calm && P && !S.atEnd) { S.want = false; jump(S.cur.mine ? 4 : S.k, true); sync(); }   /* finish the step in view first */
    C.on = false; curPut();
    if (id) {
      r = rows().filter(function (x) { return x.id === id; })[0];
      if (r) { S.open = r; drawList(); drawDetail("in"); }
    } else if (st && S.open) {
      setSt(S.open, st);
    } else if (S.open) {
      r = S.open;
      text = [r.name, r.kind + ", " + TAGS[r.st][0]].concat(r.fields.map(function (f) { return f[0] + ": " + f[1]; })).join("\n");
      said = function (ok) { var b = el.detail.querySelector("[data-ib-copy]"); if (b) { b.textContent = ok ? "Copied" : "Could not copy"; } };
      try { navigator.clipboard.writeText(text).then(function () { said(true); }, function () { said(false); }); } catch (ex) { said(false); }
    }
  }

  /* ---------- start up ---------- */
  function boot() {
    var mq, onMq;
    if (root) { return true; }
    root = document.querySelector("[data-ib-root]");
    if (!root) { return false; }
    ["stage", "view", "form", "sent", "pstar", "thanks", "tryform", "err", "win", "body", "list", "detail", "cur", "air", "path", "fly", "flysh", "capk", "capt", "capn", "bar", "play", "playt", "next", "again", "trybtn"].forEach(function (k) { el[k] = ref(k); });
    el.name = root.querySelector("#ib-try-name"); el.pick = root.querySelector("#ib-try-pick");
    el.n = all("[data-ib-n]"); el.tabs = all("[data-ib-skin]"); el.dots = all("[data-ib-k]");

    mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    onMq = function (again) {             /* reduced motion: no autoplay, step through by hand */
      calm = !!(mq && mq.matches);
      root.classList.toggle("ib-calm", calm);
      el.play.hidden = calm; el.next.hidden = !calm;
      if (again) { load(S.skin); }
    };
    onMq(false);
    if (mq && mq.addEventListener) { mq.addEventListener("change", onMq); }

    el.tabs.forEach(function (b, i) {
      b.addEventListener("click", function () { S.want = true; load(i); kick(el.form, "ib-is-in"); kick(el.body, "ib-is-swap"); });
    });
    el.dots.forEach(function (b, i) { b.addEventListener("click", function () { goStep(i + 1); }); });
    el.play.addEventListener("click", onPlay);
    el.next.addEventListener("click", onNext);
    el.again.addEventListener("click", function () { S.want = true; load(S.skin); });
    el.trybtn.addEventListener("click", onTry);
    el.tryform.addEventListener("submit", onSend);
    el.name.addEventListener("input", function () { el.err.hidden = true; el.name.removeAttribute("aria-invalid"); });
    el.win.addEventListener("click", onPoke);
    document.addEventListener("visibilitychange", sync);

    load(0);
    if ("IntersectionObserver" in window) {   /* play only while the stage is on screen */
      new IntersectionObserver(function (es) {
        S.seen = es[es.length - 1].isIntersecting;
        if (S.seen) { relayout(); }
        sync();
      }, { rootMargin: "-10% 0px -10% 0px" }).observe(el.stage);
    } else { S.seen = true; sync(); }
    if ("ResizeObserver" in window) { new ResizeObserver(relayout).observe(el.stage); } else { window.addEventListener("resize", relayout); }
    return true;
  }

  WW.inbox = {
    start: function () { if (boot()) { S.on = true; clearFx(); relayout(); sync(); } },
    stop: function () { if (root) { S.on = false; sync(); clearFx(); } }
  };
  boot();
})();
