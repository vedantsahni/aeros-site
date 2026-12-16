/* aeros.site motion layer (16 Dec proposal): reading progress, count-up numbers, the mouse light, the steps line,
   the hero lift on scroll. Decoration only; with prefers-reduced-motion everything stays still. Load after site.js. */
(function () {
  "use strict";
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* the mouse light over tiles and boxes (works with reduced motion too: it only follows the pointer) */
  $$(".tile, .step, .why > div, .contact, .pricebox, .offer, .faq details").forEach(function (el) {
    el.classList.add("glow");
    el.addEventListener("pointermove", function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty("--mx", (e.clientX - r.left) + "px");
      el.style.setProperty("--my", (e.clientY - r.top) + "px");
    }, { passive: true });
  });

  if (reduced) return;

  /* reading progress line */
  var bar = document.createElement("div");
  bar.className = "sprog";
  bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);

  /* reveal directions for blocks site.js reveals (it adds .rv; these only choose the way in) */
  $$(".make .tile, .why > div, .faq details").forEach(function (el) { el.classList.add("rv-s"); });
  $$(".prose h3, .steps .step").forEach(function (el) { el.classList.add("rv-l"); });
  // blocks of the service pages that site.js does not reveal
  var extra = [".svc-hero .eyebrow, .svc-hero h1, .svc-hero .lead, .svc-hero .facts, .svc-hero .cta",
    "#about h3, #about p, #about li", "#price .eyebrow, #price h2, #price .pricebox", "#faq .related a, #faq > .wrap > .sub"];
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -50px 0px" }) : null;
  extra.forEach(function (sel) {
    $$(sel).forEach(function (el, i) {
      if (el.classList.contains("rv")) return;
      el.classList.add("rv");
      el.style.setProperty("--d", Math.min(i * 0.06, 0.6).toFixed(2) + "s");
      if (io) io.observe(el); else el.classList.add("in");
    });
  });

  /* numbers count up the first time they come into view: "12 hours", "7 revisions", "₹20,000", "44" ... */
  var ease = function (x) { return 1 - Math.pow(1 - x, 3); };
  function countUp(el) {
    var txt = el.textContent;
    if (/[×.+\-–]/.test(txt)) return; // sizes, ranges, "13 + 7": leave them
    var m =/^([^\d]*)(\d[\d,]*)([^\d][\s\S]*)?$/.exec(txt); // exactly one number; "5-7 days" or "66.0 × 8.25 m" stay as they are
    if (!m) return;
    var end = parseInt(m[2].replace(/,/g, ""), 10);
    if (!(end > 1)) return;
    var pre = m[1], post = m[3] || "", comma = m[2].indexOf(",") >= 0;
    var fmt = function (n) { return comma ? n.toLocaleString("en-IN") : String(n); };
    var t0 = 0, dur = end > 999 ? 1400 : 900;
    el.style.fontVariantNumeric = "tabular-nums";
    (function f(t) {
      if (!t0) t0 = t;
      var x = Math.min(1, (t - t0) / dur);
      el.textContent = pre + fmt(Math.round(end * ease(x))) + post;
      if (x < 1) requestAnimationFrame(f); else el.textContent = txt;
    })(performance.now());
  }
  if ("IntersectionObserver" in window) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { cio.unobserve(e.target); countUp(e.target); } });
    }, { threshold: 0.6 });
    var watch = function () { $$(".fact b").forEach(function (el) { if (!el._cu) { el._cu = 1; cio.observe(el); } }); };
    watch();
    // the build film fills its facts once its data has loaded
    if ("MutationObserver" in window) $$("[data-stats]").forEach(function (box) { new MutationObserver(watch).observe(box, { childList: true }); });
  }

  /* scroll-driven bits: progress line, hero lift, the line joining the three steps */
  var hero = document.querySelector(".hero-full");
  var steps = document.querySelector(".steps");
  var stepEls = steps ? $$(".step", steps) : [];
  var ticking = false;
  function frame() {
    ticking = false;
    var h = document.documentElement.scrollHeight - innerHeight;
    bar.style.setProperty("--sp", h > 0 ? (scrollY / h).toFixed(4) : 0);
    if (hero) {
      var hy = Math.min(1, Math.max(0, scrollY / Math.max(1, hero.offsetHeight)));
      hero.style.setProperty("--hy", hy.toFixed(3));
    }
    if (steps && innerWidth > 900) {
      var r = steps.getBoundingClientRect();
      var p = Math.min(1, Math.max(0, (innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35)));
      steps.style.setProperty("--draw", p.toFixed(3));
      stepEls.forEach(function (s, i) { s.classList.toggle("lit", p >= i / Math.max(1, stepEls.length - 1) - 0.02); });
    } else if (steps) {
      stepEls.forEach(function (s) { s.classList.add("lit"); });
    }
  }
  var onScroll = function () { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  frame();
})();

/* phone menu: close it after a link is tapped or when tapping elsewhere */
(function () {
  var m = document.querySelector(".mnav"); if (!m) return;
  m.addEventListener("click", function (e) { if (e.target.closest("a")) m.open = false; });
  document.addEventListener("click", function (e) { if (m.open && !m.contains(e.target)) m.open = false; });
})();

/* phone bar: step aside while the page's own WhatsApp / Call buttons are on screen, so nothing is covered or doubled */
(function () {
  var bar = document.querySelector(".mbar"); if (!bar || !("IntersectionObserver" in window)) return;
  var seen = new Set();
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); });
    document.body.classList.toggle("cta-in", seen.size > 0);
  }, { threshold: 0.2 });
  document.querySelectorAll(".hero .cta, .contact .cta, .offer .wa-btn").forEach(function (el) { io.observe(el); });
})();

/* stills: tap a small picture to see it large; arrows, swipe or a tap on the picture move to the next */
(function () {
  var strips = document.querySelectorAll(".stills"); if (!strips.length || !window.HTMLDialogElement) return;
  var d = document.createElement("dialog"); d.className = "lb"; d.setAttribute("aria-label", "Project stills");
  d.innerHTML = '<button type="button" class="lb-x" aria-label="Close">\u00d7</button><button type="button" class="lb-p" aria-label="Previous still">\u2039</button><div class="lb-w"><img alt="" width="1600" height="900"></div><button type="button" class="lb-n" aria-label="Next still">\u203a</button><p class="lb-c"></p>';
  document.body.appendChild(d);
  var img = d.querySelector("img"), wrap = d.querySelector(".lb-w"), cap = d.querySelector(".lb-c"), set = [], i = 0, x0 = null;
  function pans() { return wrap.scrollWidth > wrap.clientWidth + 4; } // tall phones: the picture is wider than the screen and is dragged sideways
  function centre() { if (pans()) wrap.scrollLeft = (wrap.scrollWidth - wrap.clientWidth) / 2; }
  function show(n) {
    i = (n + set.length) % set.length;
    var t = set[i].querySelector("img").alt;
    img.src = set[i].href; img.alt = t; cap.textContent = t + " \u00b7 " + (i + 1) + " of " + set.length;
    centre();
  }
  strips.forEach(function (s) {
    var row = s.querySelector(".sr");
    s.addEventListener("click", function (e) {
      var a = e.target.closest("a"); if (!a) return;
      e.preventDefault(); e.stopPropagation();
      set = Array.prototype.slice.call(s.querySelectorAll("a")); d.showModal(); show(set.indexOf(a));
      document.documentElement.style.overflow = "hidden";
    });
    // a small arrow on the strip, for people with a mouse: it brings the hidden stills into view
    var nb = document.createElement("button"); nb.type = "button"; nb.className = "sn"; nb.setAttribute("aria-label", "More stills"); nb.textContent = "\u203a";
    nb.addEventListener("click", function (e) {
      e.stopPropagation();
      var end = row.scrollLeft + row.clientWidth >= row.scrollWidth - 4;
      row.scrollTo({ left: end ? 0 : row.scrollLeft + row.clientWidth * 0.8, behavior: "smooth" });
    });
    row.addEventListener("scroll", function () { nb.textContent = row.scrollLeft + row.clientWidth >= row.scrollWidth - 4 ? "\u2039" : "\u203a"; }, { passive: true });
    s.appendChild(nb);
  });
  d.addEventListener("click", function (e) {
    var c = e.target.classList;
    if (e.target === d || c.contains("lb-x") || c.contains("lb-c") || c.contains("lb-w")) d.close();
    else if (c.contains("lb-p")) show(i - 1);
    else if (c.contains("lb-n") || e.target === img) show(i + 1);
  });
  d.addEventListener("keydown", function (e) { if (e.key === "ArrowLeft") show(i - 1); else if (e.key === "ArrowRight") show(i + 1); });
  d.addEventListener("touchstart", function (e) { x0 = pans() ? null : e.touches[0].clientX; }, { passive: true });
  d.addEventListener("touchend", function (e) {
    if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) { e.preventDefault(); show(i + (dx < 0 ? 1 : -1)); }
  });
  d.addEventListener("close", function () { img.removeAttribute("src"); document.documentElement.style.overflow = ""; });
})();
