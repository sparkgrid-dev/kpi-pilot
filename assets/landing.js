// KPI Pilot landing page interactions. All dashboard figures are made up.
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ---------------- Nav ---------------- */
  var nav = $(".nav");
  function onScrollNav() { nav.classList.toggle("scrolled", window.scrollY > 20); }
  window.addEventListener("scroll", onScrollNav, { passive: true });
  onScrollNav();

  var toggle = $(".nav-toggle");
  var menu = $("#mobile-menu");
  function setMenu(open) {
    menu.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    nav.classList.toggle("scrolled", open || window.scrollY > 20);
  }
  toggle.addEventListener("click", function () { setMenu(menu.hidden); });
  $$("a", menu).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !menu.hidden) { setMenu(false); toggle.focus(); } });

  var navLinks = $$(".nav-links a");
  if ("IntersectionObserver" in window) {
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (a) { a.classList.toggle("active", a.getAttribute("href") === "#" + entry.target.id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    navLinks.forEach(function (a) { var s = $(a.getAttribute("href")); if (s) sectionObserver.observe(s); });
  }

  /* ---------------- Count-up helper ---------------- */
  function animateNumber(el, to, opts) {
    opts = opts || {};
    var decimals = opts.decimals || 0;
    var fmt = function (v) {
      var s = v.toFixed(decimals);
      if (opts.grouping) s = Number(s).toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
      return (opts.prefix || "") + s + (opts.suffix || "");
    };
    if (reduceMotion) { el.textContent = fmt(to); return; }
    var from = opts.from || 0;
    var dur = opts.duration || 900;
    var start = null;
    function step(t) {
      if (start === null) start = t;
      var p = Math.min((t - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(from + (to - from) * eased);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ---------------- Interactive demo ---------------- */
  var MONTHS = ["Dec 2025", "Jan 2026", "Feb 2026", "Mar 2026", "Apr 2026", "May 2026", "Jun 2026", "Jul 2026", "Aug 2026", "Sep 2026", "Oct 2026", "Nov 2026"];
  var DEPTS = {
    sales: {
      chart: { label: "Monthly revenue, last 12 months", prefix: "AED ", suffix: "k", decimals: 0, target: 900,
        values: [702, 718, 745, 731, 760, 772, 758, 790, 801, 812, 781, 824] },
      kpis: [
        { name: "Monthly revenue", value: 824, prefix: "AED ", suffix: "k", status: "watch", score: "92%" },
        { name: "New customers", value: 38, status: "good", score: "109%" },
        { name: "Win rate", value: 24, suffix: "%", status: "bad", score: "80%" }
      ],
      ai: "Revenue is 8% below target. Most of the gap comes from the 3 largest accounts renewing late; new customers are ahead of plan, so the month can still close near target."
    },
    ops: {
      chart: { label: "On-time delivery, last 12 months", suffix: "%", decimals: 1, target: 95,
        values: [91.2, 91.8, 92.5, 92.1, 93.0, 93.4, 93.9, 93.6, 94.2, 94.5, 93.1, 94.8] },
      kpis: [
        { name: "On-time delivery", value: 94.8, suffix: "%", decimals: 1, status: "watch", score: "99.8%" },
        { name: "Delivery cycle", value: 2.4, suffix: " days", decimals: 1, status: "good", score: "125%" },
        { name: "Cost per order", value: 47, prefix: "AED ", status: "bad", score: "81%" }
      ],
      ai: "On-time delivery is just under target. Deliveries are getting faster, but cost per order rose 9% after the new courier contract in October, so that is the one to look at first."
    },
    care: {
      chart: { label: "Customer satisfaction, last 12 months", decimals: 1, target: 90,
        values: [83.1, 83.8, 84.5, 84.0, 85.2, 85.9, 86.1, 85.7, 86.6, 86.9, 85.9, 87.2] },
      kpis: [
        { name: "Customer satisfaction", value: 87.2, decimals: 1, status: "watch", score: "97%" },
        { name: "First response time", value: 3.1, suffix: " h", decimals: 1, status: "good", score: "129%" },
        { name: "Customer retention", value: 92.4, suffix: "%", decimals: 1, status: "good", score: "103%" }
      ],
      ai: "Satisfaction has risen for three months and is 2.8 points from target. Replies now take 3.1 hours on average, well inside the 4-hour goal, which usually lifts satisfaction a month later."
    }
  };
  var STATUS_TEXT = { good: "On track", watch: "Watch", bad: "Off track" };

  var tabs = $$(".demo-tabs [role=tab]");
  var kpiBox = $("#demo-kpis");
  var svg = $("#demo-svg");
  var line = $("#demo-line");
  var area = $("#demo-area");
  var targetPath = $("#demo-target");
  var cross = $("#demo-cross");
  var dot = $("#demo-dot");
  var tip = $("#chart-tip");
  var chartBox = $(".demo-chart");
  var chartLabel = $("#chart-label");
  var aiText = $("#demo-ai-text");
  var W = 520, H = 170, PAD_T = 14, PAD_B = 12;
  var current = null, points = [], typingTimer = null, hoverIndex = -1;

  function fmtValue(v, c) { return (c.prefix || "") + Number(v).toFixed(c.decimals || 0) + (c.suffix || ""); }

  function buildChart(c) {
    var all = c.values.concat([c.target]);
    var min = Math.min.apply(null, all), max = Math.max.apply(null, all);
    var span = (max - min) || 1;
    min -= span * 0.15; max += span * 0.1;
    var y = function (v) { return PAD_T + (1 - (v - min) / (max - min)) * (H - PAD_T - PAD_B); };
    points = c.values.map(function (v, i) { return [i * (W / (c.values.length - 1)), y(v), v]; });
    // smooth curve (Catmull-Rom to Bezier)
    var d = "M" + points[0][0] + " " + points[0][1];
    for (var i = 0; i < points.length - 1; i++) {
      var p0 = points[i - 1] || points[i], p1 = points[i], p2 = points[i + 1], p3 = points[i + 2] || p2;
      var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
      var c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += " C" + c1x.toFixed(1) + " " + c1y.toFixed(1) + " " + c2x.toFixed(1) + " " + c2y.toFixed(1) + " " + p2[0].toFixed(1) + " " + p2[1].toFixed(1);
    }
    line.setAttribute("d", d);
    area.setAttribute("d", d + " L" + W + " " + H + " L0 " + H + " Z");
    var ty = y(c.target).toFixed(1);
    targetPath.setAttribute("d", "M0 " + ty + " H" + W);
    if (!reduceMotion && line.getTotalLength) {
      var len = Math.ceil(line.getTotalLength());
      line.style.strokeDasharray = len;
      line.style.setProperty("--len", len);
      line.classList.remove("draw");
      void line.getBoundingClientRect();
      line.classList.add("draw");
    }
  }

  function renderKpis(list) {
    kpiBox.innerHTML = "";
    list.forEach(function (k) {
      var card = document.createElement("div");
      card.className = "kpi";
      var name = document.createElement("span"); name.className = "kpi-name"; name.textContent = k.name;
      var val = document.createElement("strong"); val.textContent = fmtValue(k.value, k);
      var chip = document.createElement("span"); chip.className = "chip chip-" + k.status; chip.textContent = STATUS_TEXT[k.status] + " · " + k.score;
      card.appendChild(name); card.appendChild(val); card.appendChild(chip);
      kpiBox.appendChild(card);
      animateNumber(val, k.value, { prefix: k.prefix, suffix: k.suffix, decimals: k.decimals, duration: 800 });
    });
  }

  function typeText(text) {
    clearInterval(typingTimer);
    if (reduceMotion) { aiText.textContent = text; return; }
    var i = 0;
    aiText.textContent = "";
    aiText.classList.add("typing");
    typingTimer = setInterval(function () {
      i += 2;
      aiText.textContent = text.slice(0, i);
      if (i >= text.length) { clearInterval(typingTimer); aiText.classList.remove("typing"); }
    }, 18);
  }

  function selectDept(key, focusTab) {
    if (key === current) return;
    current = key;
    var dept = DEPTS[key];
    tabs.forEach(function (t) {
      var on = t.dataset.dept === key;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && focusTab) t.focus();
    });
    chartLabel.textContent = dept.chart.label;
    renderKpis(dept.kpis);
    buildChart(dept.chart);
    typeText(dept.ai);
    hideHover();
  }

  // Chart hover and keyboard
  function showHover(i) {
    if (!points.length) return;
    hoverIndex = Math.max(0, Math.min(points.length - 1, i));
    var p = points[hoverIndex], c = DEPTS[current].chart;
    cross.setAttribute("x1", p[0]); cross.setAttribute("x2", p[0]);
    dot.setAttribute("cx", p[0]); dot.setAttribute("cy", p[1]);
    chartBox.classList.add("hovering");
    var rect = svg.getBoundingClientRect(), boxRect = chartBox.getBoundingClientRect();
    var px = rect.left - boxRect.left + (p[0] / W) * rect.width;
    px = Math.max(70, Math.min(boxRect.width - 70, px));
    var pct = Math.round((p[2] / c.target) * 1000) / 10;
    tip.innerHTML = "";
    var month = document.createElement("small"); month.textContent = MONTHS[hoverIndex];
    var val = document.createElement("b"); val.textContent = fmtValue(p[2], c);
    var tgt = document.createElement("small"); tgt.textContent = "Target " + fmtValue(c.target, c) + " · " + pct + "%";
    tip.appendChild(month); tip.appendChild(document.createElement("br"));
    tip.appendChild(val); tip.appendChild(document.createElement("br")); tip.appendChild(tgt);
    tip.style.left = px + "px";
    tip.hidden = false;
  }
  function hideHover() { chartBox.classList.remove("hovering"); tip.hidden = true; hoverIndex = -1; }
  svg.addEventListener("mousemove", function (e) {
    var rect = svg.getBoundingClientRect();
    var rel = (e.clientX - rect.left) / rect.width;
    showHover(Math.round(rel * (points.length - 1)));
  });
  svg.addEventListener("mouseleave", hideHover);
  svg.addEventListener("touchstart", function (e) {
    var rect = svg.getBoundingClientRect();
    var rel = (e.touches[0].clientX - rect.left) / rect.width;
    showHover(Math.round(rel * (points.length - 1)));
  }, { passive: true });
  svg.setAttribute("tabindex", "0");
  svg.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      showHover((hoverIndex < 0 ? points.length - 1 : hoverIndex) + (e.key === "ArrowRight" ? 1 : -1));
    }
  });
  svg.addEventListener("blur", hideHover);

  // Tabs: click + arrow keys
  var userTouched = false;
  tabs.forEach(function (t, idx) {
    t.addEventListener("click", function () { userTouched = true; selectDept(t.dataset.dept); });
    t.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      userTouched = true;
      var next = tabs[(idx + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      selectDept(next.dataset.dept, true);
    });
  });

  selectDept("sales");

  // Gentle auto-tour until the visitor interacts with the demo
  var demoEl = $(".demo");
  ["pointerenter", "focusin", "touchstart"].forEach(function (ev) { demoEl.addEventListener(ev, function () { userTouched = true; }, { passive: true }); });
  if (!reduceMotion) {
    var order = ["sales", "ops", "care"];
    setInterval(function () {
      if (userTouched || document.hidden) return;
      var rect = demoEl.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) return;
      selectDept(order[(order.indexOf(current) + 1) % order.length]);
    }, 7000);
  }

  /* ---------------- 3D tilt + spotlight ---------------- */
  if (finePointer && !reduceMotion) {
    $$(".tilt").forEach(function (el) {
      var max = parseFloat(el.dataset.tilt || "4");
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transition = "transform .1s linear";
        el.style.transform = "rotateX(" + (-y * max).toFixed(2) + "deg) rotateY(" + (x * max).toFixed(2) + "deg)";
      });
      el.addEventListener("pointerleave", function () {
        el.style.transition = "";
        el.style.transform = "";
      });
    });
  }
  $$(".spot").forEach(function (el) {
    el.addEventListener("pointermove", function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty("--mx", (e.clientX - r.left) + "px");
      el.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  });

  /* ---------------- Screenshot hotspots (tap support) ---------------- */
  $$(".hotspot").forEach(function (h) {
    h.addEventListener("click", function () {
      var on = !h.classList.contains("show");
      $$(".hotspot").forEach(function (o) { o.classList.remove("show"); });
      h.classList.toggle("show", on);
    });
  });

  /* ---------------- Scroll reveal + counters ---------------- */
  function startCount(el) {
    if (el.dataset.done) return;
    el.dataset.done = "1";
    animateNumber(el, parseFloat(el.dataset.to), { duration: 1400 });
  }
  var revealEls = $$(".reveal");
  if ("IntersectionObserver" in window) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var siblings = $$(".reveal", el.parentElement);
        var delay = Math.min(siblings.indexOf(el), 5) * 80;
        setTimeout(function () { el.classList.add("in"); }, reduceMotion ? 0 : delay);
        $$(".count", el).forEach(startCount);
        if (el.classList.contains("morph")) el.classList.add("in");
        revealObserver.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }
  // Safety net: never leave content hidden if an observer does not fire
  setTimeout(function () {
    revealEls.forEach(function (el) {
      if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("in");
    });
  }, 2500);

  /* ---------------- How-it-works progress line ---------------- */
  var stepsSection = $("#how"), stepsFill = $("#steps-fill");
  function onScrollSteps() {
    var r = stepsSection.getBoundingClientRect();
    var vh = window.innerHeight;
    var p = (vh - r.top) / (vh * 0.4 + r.height * 0.6);
    p = Math.max(0, Math.min(1, p));
    stepsFill.style.setProperty("--p", (p * 100).toFixed(1) + "%");
  }
  window.addEventListener("scroll", onScrollSteps, { passive: true });
  onScrollSteps();

  /* ---------------- Video tour (click to play, never autoplays) ---------------- */
  var tourVideo = $("#tour-video"), tourPlay = $("#tour-play"), tourMissing = $("#tour-missing");
  function tourUnavailable() {
    tourVideo.hidden = true;
    tourPlay.hidden = false;
    tourMissing.hidden = false;
  }
  if (tourVideo && tourPlay) {
    $("source", tourVideo).addEventListener("error", tourUnavailable);
    tourPlay.addEventListener("click", function () {
      tourMissing.hidden = true;
      tourPlay.hidden = true;
      tourVideo.hidden = false;
      tourVideo.muted = false;
      var playing = tourVideo.play();
      if (playing && playing.catch) playing.catch(function (err) { if (err && err.name === "NotSupportedError") tourUnavailable(); });
      tourVideo.focus();
    });
  }

  /* ---------------- Book a demo form ---------------- */
  var BOOK_ENDPOINT = "https://formsubmit.co/ajax/sparkgrid.dev@gmail.com";
  var bookForm = $("#book-form"), bookStatus = $("#book-status");
  $$('a[href="#book"][data-size]').forEach(function (a) {
    a.addEventListener("click", function () { var s = bookForm && bookForm.elements.company_size; if (s) s.value = a.dataset.size; });
  });
  if (bookForm) {
    bookForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var f = bookForm.elements, bad = null;
      ["name", "email", "company", "company_size"].forEach(function (n) {
        var ok = f[n].value.trim() !== "" && (n !== "email" || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f[n].value.trim()));
        f[n].setAttribute("aria-invalid", ok ? "false" : "true");
        if (!ok && !bad) bad = f[n];
      });
      if (bad) {
        bookStatus.className = "bf-status err";
        bookStatus.textContent = "Please fill in your name, a valid work email, your company and its size.";
        bad.focus();
        return;
      }
      var body = {};
      ["name", "email", "company", "company_size", "phone", "preferred_time", "message"].forEach(function (n) {
        var v = f[n].value.trim();
        if (v !== "") body[n] = v;
      });
      body._subject = "KPI Pilot demo request: " + body.company;
      body._replyto = body.email;
      body._template = "table";
      var button = $("button[type=submit]", bookForm);
      button.disabled = true;
      bookStatus.className = "bf-status";
      bookStatus.textContent = "Sending…";
      /* The live website has no server of its own. Requests are delivered by email through FormSubmit. */
      var sending = BOOK_ENDPOINT.indexOf("__") !== -1
        ? Promise.resolve({ ok: false, status: 0, data: {} })
        : f.website.value.trim() !== ""
        ? Promise.resolve({ ok: true, status: 200, data: { success: "true" } })
        : fetch(BOOK_ENDPOINT, { method: "POST", keepalive: true, headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(body) })
            .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok && String(d.success) === "true", status: r.status, data: d }; }); });
      /* The email service can take a minute to answer. Thank the visitor when it succeeds,
         or after 8 seconds with no answer, whichever comes first (keepalive lets the request finish). */
      var thanked = false;
      function showThanks() {
        if (thanked) return;
        thanked = true;
        clearTimeout(waitTimer);
        bookForm.classList.add("done");
        var done = document.createElement("div"); done.className = "bf-done"; done.setAttribute("role", "status");
        var tick = document.createElement("span"); tick.textContent = "✓"; tick.setAttribute("aria-hidden", "true");
        var h = document.createElement("h3"); h.textContent = "Thank you, your demo request is in.";
        var p = document.createElement("p"); p.textContent = "We will get back to you within one working day to agree a time.";
        done.appendChild(tick); done.appendChild(h); done.appendChild(p);
        bookForm.replaceChildren(done);
      }
      var waitTimer = setTimeout(showThanks, 8000);
      sending
        .then(function (res) {
          if (!res.ok) {
            var msg = "Something went wrong. Please try again in a moment.";
            throw new Error(msg);
          }
          showThanks();
        })
        .catch(function (err) {
          if (thanked) return;
          clearTimeout(waitTimer);
          button.disabled = false;
          bookStatus.className = "bf-status err";
          bookStatus.textContent = err && err.message ? err.message : "Something went wrong. Please try again in a moment.";
        });
    });
  }

  /* ---------------- Pricing toggle + plan finder ---------------- */
  var billing = $(".billing-toggle");
  var periodBtns = $$(".bt-opt", billing);
  function setPeriod(period) {
    periodBtns.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.period === period)); });
    billing.classList.toggle("annual", period === "annual");
    $$(".plan .amt:not(.amt-fixed)").forEach(function (el) {
      var from = parseFloat(el.textContent.replace(/[^0-9.]/g, "")) || 0;
      animateNumber(el, parseFloat(el.dataset[period]), { from: from, duration: 500, grouping: true });
    });
    $$(".plan .billed[data-monthly-text]").forEach(function (el) {
      el.textContent = el.dataset[period + "Text"];
    });
  }
  periodBtns.forEach(function (b) { b.addEventListener("click", function () { setPeriod(b.dataset.period); }); });

  var range = $("#team-size"), out = $("#team-out"), hint = $("#finder-hint");
  var PLAN_NAMES = { starter: "Starter", growth: "Growth", business: "Business", enterprise: "Enterprise" };
  function suggest() {
    var n = parseInt(range.value, 10);
    out.textContent = n >= 150 ? "150+" : String(n);
    var pct = ((n - range.min) / (range.max - range.min)) * 100;
    range.style.setProperty("--fill", pct + "%");
    var plan = n <= 10 ? "starter" : n <= 30 ? "growth" : n <= 100 ? "business" : "enterprise";
    $$(".plan").forEach(function (p) { p.classList.toggle("suggested", p.dataset.plan === plan); });
    hint.innerHTML = "";
    hint.appendChild(document.createTextNode("We suggest "));
    var b = document.createElement("b"); b.textContent = PLAN_NAMES[plan]; hint.appendChild(b);
    hint.appendChild(document.createTextNode(plan === "enterprise" ? ". Let's set it up together." : " for a team this size."));
  }
  range.addEventListener("input", suggest);
  suggest();
})();
