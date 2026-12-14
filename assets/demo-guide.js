/* "Play with the live demo": bring the demo into view, light it up and show what it can do. */
(function () {
  "use strict";
  var demo = document.querySelector("#demo .demo");
  var wrap = document.getElementById("demo");
  if (!demo || !wrap) return;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var timers = [];
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }

  var hint = document.createElement("div");
  hint.className = "demo-coach";
  hint.setAttribute("role", "status");
  hint.hidden = true;
  var icon = document.createElement("span"); icon.className = "dc-icon"; icon.setAttribute("aria-hidden", "true"); icon.textContent = "👆";
  var text = document.createElement("span"); text.className = "dc-text";
  var lead = document.createElement("b"); lead.textContent = "Your turn.";
  text.appendChild(lead); text.appendChild(document.createTextNode(" Pick a department, then move over the chart to see each month."));
  hint.appendChild(icon); hint.appendChild(text);
  wrap.appendChild(hint);

  function hideHint() { hint.classList.remove("show"); later(function () { hint.hidden = true; }, 250); }

  function sweepChart() {
    var svg = document.getElementById("demo-svg");
    if (!svg) return;
    var steps = 24, i = 0;
    (function step() {
      var r = svg.getBoundingClientRect();
      var x = r.left + r.width * (0.04 + 0.92 * (i / steps));
      svg.dispatchEvent(new MouseEvent("mousemove", { clientX: x, clientY: r.top + r.height / 2, bubbles: true }));
      i++;
      if (i <= steps) later(step, 55);
      else later(function () { svg.dispatchEvent(new MouseEvent("mouseleave")); }, 900);
    })();
  }

  function play() {
    clearTimers();
    var header = document.querySelector(".nav");
    var top = demo.getBoundingClientRect().top;
    var offset = (header ? header.offsetHeight : 70) + 16;
    var bottom = demo.getBoundingClientRect().bottom;
    if (top < offset || bottom > window.innerHeight) {
      window.scrollTo({ top: window.scrollY + top - offset, behavior: reduceMotion ? "auto" : "smooth" });
    }
    demo.classList.remove("demo-spot");
    void demo.offsetWidth;
    demo.classList.add("demo-spot");
    later(function () { demo.classList.remove("demo-spot"); }, 2600);

    hint.hidden = false;
    later(function () { hint.classList.add("show"); }, 20);
    later(hideHint, 7000);

    if (reduceMotion) return;
    var tabs = Array.prototype.slice.call(demo.querySelectorAll('[role="tab"]'));
    var cur = tabs.findIndex(function (t) { return t.getAttribute("aria-selected") === "true"; });
    later(function () { var next = tabs[(cur + 1) % tabs.length]; if (next) next.click(); }, 700);
    later(sweepChart, 1500);
  }

  Array.prototype.forEach.call(document.querySelectorAll('a[href="#demo"]'), function (a) {
    a.addEventListener("click", function (e) { e.preventDefault(); play(); });
  });
  demo.addEventListener("pointerdown", function (e) { if (e.isTrusted && !hint.hidden) hideHint(); });
})();
