/* aeros.site: scroll reveal, the scroll-driven build film, and the work cards (HLS). Plain JS, no build step. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- scroll reveal: fade + slide up once, staggered inside each grid ---------- */
  (function reveal() {
    var groups = [
      [".hero .eyebrow, .hero h1, .hero .lead, .hero .cta, .hero .facts, .heroclip"],
      ["#stages .eyebrow, #stages h2, #stages .sub"], ["#stages .stager"],
      ["#inside .eyebrow, #inside h2, #inside .sub"],
      ["#offer .offer"],
      ["#work .eyebrow, #work h2, #work .sub"], ["#work .card"],
      ["#make .eyebrow, #make h2, #make .sub"], ["#make .tile"],
      ["#how .eyebrow, #how h2, #how .sub"], ["#how .step"],
      ["#why .eyebrow, #why h2, #why .sub"], ["#why .why > div"],
      ["#faq .eyebrow, #faq h2, #faq .sub"], ["#faq details"],
      ["#contact .contact"]
    ];
    var els = [];
    groups.forEach(function (g) {
      $$(g[0]).forEach(function (el, i) {
        el.classList.add("rv");
        el.style.setProperty("--d", (i * 0.08).toFixed(2) + "s");
        els.push(el);
      });
    });
    if (reduced || !("IntersectionObserver" in window)) {
      els.forEach(function (el) { el.classList.add("in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -60px 0px" });
    els.forEach(function (el) { io.observe(el); });
  })();



  /* ---------- hero film: start it even where autoplay is held back (Low Power Mode, in-app browsers) ---------- */
  (function hero() {
    var v = $(".hero-bg"); if (!v || !v.play) return; // a still picture needs no starting
    // the blueprint loop: its still (the poster) is always there; the film is fetched only where it is welcome
    if (v.dataset.lo) {
      var c = navigator.connection || {};
      var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (c.saveData || calm || /(^|-)2g$/.test(c.effectiveType || "")) return;
      v.src = (window.innerWidth <= 760 || /3g/.test(c.effectiveType || "")) ? v.dataset.lo : v.dataset.hi;
    }
    v.muted = true;
    var go = function () { var p = v.play(); if (p && p.catch) p.catch(function () {}); };
    go();
    ["touchstart", "pointerdown", "scroll"].forEach(function (ev) { window.addEventListener(ev, function once() { if (v.paused) go(); window.removeEventListener(ev, once); }, { passive: true }); });
    document.addEventListener("visibilitychange", function () { if (!document.hidden && v.paused) go(); });
    // rest the loop while the hero is off screen
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) go(); else v.pause(); }); }, { threshold: 0.05 }).observe(v);
  })();

  /* ---------- drag to build: five stills cross-fade under a slider; plays itself once when first seen ---------- */
  (function stager() {
    var root = $("[data-stager]"); if (!root) return;
    var imgs = $$(".stager-view img", root), range = $("[data-stage-range]", root);
    var names = ["Drawing", "Foundation", "Steel frame", "Roof & panels", "Finished"];
    var nameEl = $("[data-stage-name]", root), pctEl = $("[data-stage-pct]", root), steps = $$("[data-go]", root);
    var touched = false, anim = 0;
    imgs.forEach(function (im) { im.loading = "eager"; });
    function show(v) {
      v = Math.max(0, Math.min(4, v));
      imgs.forEach(function (im, i) { im.style.opacity = Math.max(0, 1 - Math.abs(v - i)).toFixed(3); });
      var k = Math.round(v);
      nameEl.textContent = names[k];
      pctEl.textContent = Math.round(v / 4 * 100) + "%";
      range.value = v; range.style.setProperty("--p", (v / 4 * 100) + "%");
      steps.forEach(function (b, i) { if (i === k) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); });
    }
    function tween(to, ms) {
      cancelAnimationFrame(anim);
      var from = parseFloat(range.value), t0 = performance.now();
      (function f(t) {
        var x = Math.min(1, (t - t0) / ms), e = x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
        show(from + (to - from) * e);
        if (x < 1) anim = requestAnimationFrame(f);
      })(t0);
    }
    imgs.forEach(function (im) { im.classList.remove("on"); });
    show(0);
    range.addEventListener("input", function () { touched = true; cancelAnimationFrame(anim); show(parseFloat(range.value)); });
    steps.forEach(function (b) { b.addEventListener("click", function () { touched = true; tween(+b.getAttribute("data-go"), 700); }); });
    if (reduced || !("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting || touched) return;
        io.disconnect();
        setTimeout(function () { if (!touched) tween(4, 5200); }, 500);
      });
    }, { threshold: 0.55 });
    io.observe(root);
  })();

  /* ---------- work cards: full-quality films over HLS ---------- */
  (function work() {
    var HLS_JS = "https://cdn.jsdelivr.net/npm/hls.js@1.7.5/dist/hls.min.js";
    var HLS_SRI = "sha384-OYXwUsBNRex9vwWB4Qxhv5BJQXmysScivKT6Q/AC3xiCOcczxtUcVMrTZ4DbM7M2";
    var forceJs = /[?&]hlsjs=1(&|$)/.test(location.search); // test switch: take the hls.js road even where HLS is native
    var players = $$(".player[data-hls]");
    if (!players.length) return;
    var native = function (v) { return !forceJs && !!v.canPlayType("application/vnd.apple.mpegurl"); };
    var hlsP = null;
    var loadHls = function () {
      if (window.Hls) return Promise.resolve(window.Hls);
      if (hlsP) return hlsP;
      hlsP = new Promise(function (res, rej) {
        var s = document.createElement("script");
        s.src = HLS_JS;
        s.integrity = HLS_SRI;
        s.crossOrigin = "anonymous";
        s.async = true;
        s.onload = function () { window.Hls ? res(window.Hls) : rej(new Error("hls.js")); };
        s.onerror = function () { hlsP = null; s.remove(); rej(new Error("hls.js")); };
        document.head.appendChild(s);
      });
      return hlsP;
    };
    // fetch the player script once the work section is near, so the first tap does not wait on the CDN
    var needJs = players.some(function (p) { return !native($("video", p)); });
    if (needJs && "IntersectionObserver" in window) {
      var near = new IntersectionObserver(function (es) {
        if (es.some(function (e) { return e.isIntersecting; })) { near.disconnect(); loadHls().catch(function () {}); }
      }, { rootMargin: "600px 0px" });
      near.observe($("#work"));
    }
    players.forEach(function (p) {
      var v = $("video", p);
      var btn = $(".playbtn", p);
      var url = p.getAttribute("data-hls");
      var started = false;
      v.addEventListener("play", function () {
        players.forEach(function (o) { var ov = $("video", o); if (ov !== v && !ov.paused) ov.pause(); });
      });
      btn.addEventListener("click", function () {
        if (started) return;
        started = true;
        btn.hidden = true;
        v.controls = true;
        v.muted = false;
        v.preload = "auto";
        var go = function () { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); };
        if (native(v)) {
          p.setAttribute("data-mode", "native");
          v.src = url;
          go();
          return;
        }
        loadHls().then(function (Hls) {
          if (!Hls.isSupported()) { p.setAttribute("data-mode", "src"); v.src = url; go(); return; }
          p.setAttribute("data-mode", "hls.js");
          var h = new Hls({ startLevel: -1, capLevelToPlayerSize: false, maxBufferLength: 30 });
          var tries = 0;
          h.on(Hls.Events.ERROR, function (_e, d) {
            if (!d || !d.fatal) return;
            if (++tries > 3) { h.destroy(); return; }
            if (d.type === Hls.ErrorTypes.NETWORK_ERROR) h.startLoad();
            else if (d.type === Hls.ErrorTypes.MEDIA_ERROR) h.recoverMediaError();
            else h.destroy();
          });
          h.loadSource(url);
          h.attachMedia(v);
          go();
        }).catch(function () {
          // the player script did not load: let the browser try the playlist itself
          p.setAttribute("data-mode", "src");
          v.src = url;
          go();
        });
      });
    });
  })();

  /* ---------- floating WhatsApp button: lifted above the controls of a started card video it would cover ---------- */
  (function wa() {
    var btn = $(".wa");
    if (!btn) return;
    var vids = $$(".player video");
    var place = function () {
      var h = btn.offsetHeight, w = btn.offsetWidth;
      var restBottom = innerHeight - (parseFloat(getComputedStyle(btn).bottom) || 0);
      var restTop = restBottom - h;
      var right = innerWidth - (parseFloat(getComputedStyle(btn).right) || 0), left = right - w;
      var shift = 0;
      vids.forEach(function (v) {
        if (!v.controls) return;
        var r = v.getBoundingClientRect();
        var barTop = r.bottom - 64; // the native control bar
        if (r.right > left && r.left < right && barTop < restBottom && r.bottom > restTop) shift = Math.max(shift, restBottom - barTop + 10);
      });
      btn.style.transform = shift ? "translateY(" + -shift + "px)" : "";
    };
    window.addEventListener("scroll", place, { passive: true });
    window.addEventListener("resize", place);
    vids.forEach(function (v) { v.addEventListener("play", place); });
  })();

  /* ---------- watch it build: the page's scroll drives the film ---------- */
  // every <section class="film"> on the page is one player; it stays shut (a picture and a Watch button, its
  // [data-for] card or #build-lite) until the visitor asks for it
  function film(sec, liteSec) {
    if (!sec || sec.hasAttribute("data-off")) return; // switched off: remove hidden + data-off on #build to turn it on
    // per page: data-base (film folder), data-lo / data-hi (phone / sharp file in it), data-slow, data-after (Skip target)
    var BASE = sec.dataset.base || "media/scroll";
    var FILES = { 540: sec.dataset.lo || "video/film-540.mp4", 1080: sec.dataset.hi || "video/film-1080.mp4" };
    var AFTER = sec.dataset.after || "#work";
    var SLOW = parseFloat(sec.dataset.slow) || 3; // scroll distance per frame, x the manifest's pxPerFrame
    var HOLD = 1.3; // screens the stage stays pinned after the last frame, while the info fades in over the finished building
    var PLAY_FPS = 30; // Play: the page scrolls itself at the film's own pace
    var wrap = $(".film-wrap", sec);
    var stage = $(".film-stage", sec);
    var lo = $(".fv.lo", stage);
    var hi = $(".fv.hi", stage);
    var el = {
      load: $(".film-load", stage), pct: $(".film-load .pct", stage), bar: $(".film-load .bar i", stage),
      info: $(".film-info", stage), text: $(".film-text", stage), intro: $(".film-intro", stage),
      introPlay: $("[data-play-intro]", stage), block: $(".film-block", stage), quote: $("[data-film-quote]", stage),
      card: $(".film-pct", stage), cardVal: $(".film-pct b", stage), cardBar: $(".film-pct .bar i", stage),
      rail: $(".film-rail", stage), prog: $(".film-prog", stage), hint: $(".film-hint", stage),
      ctl: $(".film-ctl", stage), play: $("[data-play]", stage)
    };
    var once = function (t, ev) { return new Promise(function (r) { t.addEventListener(ev, function () { r(); }, { once: true }); }); };
    var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    // Data Saver on or a cellular line, where the browser says so: no 91 MB sharp film
    var slowLine = function () { var c = navigator.connection; return !!c && (!!c.saveData || c.type === "cellular"); };
    var navTop = function () { return parseFloat(getComputedStyle(stage).top) || 0; };

    var m = null, sw = null, vmap = null, map = null;
    var go = false, ready = false, open = false, lite = null, wantSharp = false;
    var vid = lo, frame = 0, hold = 0, height = 0, slowTotal = 1, handoverFrom = Infinity, chapters = [];
    var playing = false, playRaf = 0;
    var shownBlock = -2, railBtns = [];

    /* data */
    var getJson = function (u) { return fetch(u).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); };
    Promise.all([getJson(BASE + "/manifest.json"), getJson(BASE + "/scroll.json"), getJson(BASE + "/video.json")]).then(function (a) {
      if (!a[0] || !a[0].n) { setLite("fail"); return; }
      m = a[0];
      if (a[1] && Array.isArray(a[1].w)) sw = a[1].w;
      if (a[2] && Array.isArray(a[2].vf) && a[2].fps > 0) vmap = a[2];
      // scroll distance per frame: scroll.json's weights (the scroll follows how much the picture changes); else even
      var w = new Float64Array(m.n), cum = new Float64Array(m.n + 1);
      var even = sw && sw.length === m.n ? sw : null;
      for (var f = 0; f < m.n; f++) {
        w[f] = even ? Math.max(0.05, even[f]) : 1;
        cum[f + 1] = cum[f] + w[f];
      }
      map = { w: w, cum: cum, total: cum[m.n - 1] };
      slowTotal = map.total + 1;
      height = Math.round(slowTotal * m.pxPerFrame * SLOW);
      chapters = m.milestones.slice(0, -1).map(function (f) { return { f: f, b: (m.ui[f] && m.ui[f].b) || 0 }; });
      var hf = m.milestones.filter(function (x) { var b = m.blocks[(m.ui[x] && m.ui[x].b) || 0]; return b && /handover/i.test(b.eyebrow || ""); })[0];
      handoverFrom = hf === undefined ? Infinity : hf;
      fillStats();
      buildRail();
      maybeOpen();
      render();
    });

    function fillStats() {
      var st = Array.isArray(m.stats) ? m.stats : [];
      $$("[data-stats]", sec).concat(liteSec ? $$("[data-stats]", liteSec) : []).forEach(function (box) {
        box.textContent = "";
        st.forEach(function (s) {
          var d = document.createElement("div"); d.className = "fact";
          var b = document.createElement("b"); b.textContent = s[0];
          var sp = document.createElement("span"); sp.textContent = s[1];
          d.appendChild(b); d.appendChild(sp); box.appendChild(d);
        });
      });
      var s0 = $("[data-stat0]", stage);
      if (st[0] && s0) s0.textContent = st[0][0] + ", " + st[0][1] + ".";
    }

    function buildRail() {
      el.rail.textContent = "";
      railBtns = chapters.map(function (c, i) {
        var next = chapters[i + 1] ? chapters[i + 1].f : m.n - 1;
        var b = document.createElement("button");
        var t = m.blocks[c.b];
        b.type = "button";
        b.style.width = ((next - c.f) / (m.n - 1)) * 100 + "%";
        if (t) { b.title = t.eyebrow + " — " + t.h; b.setAttribute("aria-label", "Go to " + t.eyebrow + ": " + t.h); }
        b.appendChild(document.createElement("i"));
        b.addEventListener("click", function () { goTo(c.f); });
        b._f = c.f; b._next = next;
        el.rail.appendChild(b);
        return b;
      });
    }

    /* the light version: the finished building and the facts, the film only on request */
    function setLite(kind) {
      lite = kind;
      stopPlay();
      if (wholeAc) wholeAc.abort();
      lo.removeAttribute("src"); lo.load();
      hi.removeAttribute("src"); hi.load();
      sec.hidden = true;
      if (!liteSec) return;
      liteSec.hidden = false;
      if (pick) liteSec.classList.remove("on");
      $$("[data-watch]", liteSec).forEach(function (b) { b.hidden = kind === "fail"; });
      var net = $("[data-net]", liteSec);
      if (net) net.hidden = kind !== "net";
    }
    var pick = !!liteSec && liteSec.classList.contains("pick"); // a card in a list: it stays in place once the film opens
    if (liteSec) $$("[data-watch]", liteSec).forEach(function (b) {
      b.addEventListener("click", function () {
        $$(".player video").forEach(function (v) { if (!v.paused) v.pause(); }); // a short film playing in a card stops
        if (lite) {
          lite = null;
          if (pick) { liteSec.classList.add("on"); var t = $(".pick-go span", liteSec); if (t) t.textContent = "Back to the film"; } else liteSec.hidden = true;
          sec.hidden = false;
          go = false;
          start();
        }
        sec.scrollIntoView({ behavior: "instant", block: "start" });
      });
    });

    // the film is optional: it loads only when the visitor taps Watch it build
    var c0 = navigator.connection;
    setLite(c0 && (c0.saveData || /2g|3g/.test(c0.effectiveType || "")) ? "net" : reduced ? "calm" : "ask");

    /* the 960 x 540 film streams first so the film can start soon; the whole film then loads behind it */
    function start() {
      if (go) return;
      go = true;
      ready = false;
      checkSharp();
      var failed = function () { if (!lite) setLite("fail"); };
      lo.addEventListener("error", failed, { once: true });
      var p = function () {
        var b = lo.buffered, d = lo.duration || 0;
        if (d && b.length) showLoaded(Math.min(1, b.end(b.length - 1) / Math.min(d, 4)));
      };
      lo.addEventListener("progress", p);
      lo.src = BASE + "/" + FILES[540];
      once(lo, "loadeddata").then(function () {
        lo.removeEventListener("progress", p);
        if (lite) return;
        showLoaded(1);
        ready = true;
        vid = lo;
        lo.classList.add("on");
        maybeOpen();
        loadWhole();
      });
    }
    function showLoaded(x) {
      var n = Math.round(x * 100);
      el.pct.textContent = n + "%";
      el.bar.style.width = n + "%";
    }

    // the full 1920 x 1080 film: at once on anything wider than a phone or a phone held sideways; on a phone held
    // upright once the visitor is watching (past frame 30), if its screen has the pixels for it
    function checkSharp() {
      if (wantSharp || !go) return;
      var big = Math.max(screen.width, screen.height) * (window.devicePixelRatio || 1) >= 1400;
      if (innerWidth >= 820 || (big && (innerWidth > innerHeight || frame > 30))) {
        wantSharp = true;
        if (ready) loadWhole();
      }
    }
    window.addEventListener("resize", checkSharp);

    // fetched whole into a blob, so every seek is instant. A hidden tab pauses the download and resumes from the same
    // byte (a Range request) when it is back.
    function pull(px, signal) {
      var url = BASE + "/" + FILES[px];
      var parts = [], got = 0;
      var shown = function () {
        return new Promise(function (res, rej) {
          if (signal.aborted) return rej(new Error("left"));
          if (document.visibilityState === "visible") return res();
          var g = function () {
            if (document.visibilityState !== "visible") return;
            document.removeEventListener("visibilitychange", g);
            res();
          };
          document.addEventListener("visibilitychange", g);
          signal.addEventListener("abort", function () { rej(new Error("left")); }, { once: true });
        });
      };
      var round = function () {
        return shown().then(function () {
          var ac = new AbortController();
          var stop = function () { ac.abort(); };
          var hide = function () { if (document.visibilityState === "hidden") ac.abort(); };
          signal.addEventListener("abort", stop, { once: true });
          document.addEventListener("visibilitychange", hide);
          var done = function () { signal.removeEventListener("abort", stop); document.removeEventListener("visibilitychange", hide); };
          return fetch(url, { signal: ac.signal, headers: got ? { Range: "bytes=" + got + "-" } : undefined }).then(function (r) {
            if (!r.ok || !r.body) throw new Error(String(r.status));
            if (got && r.status !== 206) { parts.length = 0; got = 0; } // the whole file came again: start over
            var reader = r.body.getReader();
            var next = function () {
              return reader.read().then(function (x) {
                if (x.done) return;
                parts.push(x.value);
                got += x.value.length;
                return next();
              });
            };
            return next();
          }).then(function () {
            done();
            return URL.createObjectURL(new Blob(parts, { type: "video/mp4" }));
          }, function (e) {
            done();
            if (signal.aborted || !ac.signal.aborted) throw e; // left, or a real failure
            return round(); // the tab was hidden: wait for it, then go on from byte `got`
          });
        });
      };
      return round();
    }

    var wholeAc = null, wholeUrl = "", wholePx = 0;
    function loadWhole() {
      if (!ready || lite) return;
      var px = wantSharp && !slowLine() ? 1080 : 540;
      if (px === wholePx) return;
      if (wholeAc) {
        wholeAc.abort();
        vid = lo;
        hi.classList.remove("on");
        delete stage.dataset.sharp;
        hi.removeAttribute("src"); hi.load();
        if (wholeUrl) URL.revokeObjectURL(wholeUrl);
        wholeUrl = "";
      }
      wholePx = px;
      var ac = wholeAc = new AbortController();
      pull(px, ac.signal).then(function (url) {
        if (ac.signal.aborted) { URL.revokeObjectURL(url); return; }
        wholeUrl = url;
        hi.src = url;
        return once(hi, "loadeddata").then(function () {
          var tries = 0;
          var sync = function () {
            if (ac.signal.aborted || tries++ >= 20 || Math.abs(hi.currentTime - lo.currentTime) < 1e-3) return;
            hi.currentTime = lo.currentTime;
            return Promise.race([once(hi, "seeked"), wait(1500)]).then(sync);
          };
          return sync();
        }).then(function () {
          if (ac.signal.aborted) return;
          vid = hi;
          hi.classList.add("on");
          stage.dataset.sharp = String(px);
          onScroll();
        });
      }).catch(function () { /* the streamed 540 film stays */ });
    }

    /* the tall scroll section is laid out once the film can be scrolled; while it loads the film is one screen */
    function maybeOpen() {
      if (open || !ready || !m || lite) return;
      var d = $(AFTER);
      var y0 = d.getBoundingClientRect().top;
      var keep = y0 <= navTop() + 1 ? y0 : null; // the visitor already scrolled past: keep what they read where it is
      open = true;
      wrap.style.height = "calc(" + height + "px + " + HOLD * 100 + "svh)";
      sec.classList.add("open");
      if (keep !== null) window.scrollBy({ top: d.getBoundingClientRect().top - keep, behavior: "instant" });
      onScroll();
      render();
    }

    /* page scroll -> target frame; the shown frame glides to it; a new seek only once the last one finished */
    var raf = 0, target = 0, cur = -1, shownF = -1, seekAt = 0, kicks = 0, force = false, rest = 0;
    var EASE = 0.1;
    function targetOf() {
      if (!open || !map) { setHold(0); return 0; }
      var r = wrap.getBoundingClientRect();
      var top = navTop();
      var stH = stage.offsetHeight;
      var span = r.height - stH * (1 + HOLD); // the film's own scroll; the last HOLD screens are the pause
      var p = Math.min(1, Math.max(0, (top - r.top) / Math.max(1, span)));
      setHold(Math.min(1, Math.max(0, (top - r.top - span) / Math.max(1, stH * HOLD))));
      var x = p * map.total, a = 0, b = m.n - 1;
      while (a < b) {
        var mid = (a + b + 1) >> 1;
        if (map.cum[mid] <= x) a = mid; else b = mid - 1;
      }
      return Math.min(m.n - 1, a + (x - map.cum[a]) / map.w[a]);
    }
    function setHold(h) { if (h !== hold) { hold = h; render(); } }
    function step() {
      raf = 0;
      if (cur < 0) cur = target;
      var gap = target - cur;
      cur = Math.abs(gap) < 0.02 ? target : cur + gap * EASE;
      var f = Math.round(cur);
      if (f !== shownF) { shownF = f; frame = f; render(); checkSharp(); }
      var v = vid;
      if (v && v.readyState >= 1 && m) {
        // a seek the browser parked (window in the background) is asked for again after 0.7 s; after three, the player
        // is nudged awake
        var now = performance.now();
        var stuck = (v.seeking && now - seekAt > 700) || force;
        if (!v.seeking) kicks = 0;
        if (!v.seeking || stuck) {
          var at = -1;
          if (vmap && vmap.vf.length === m.n) {
            // film frame -> video frame from video.json: frame i is video frame vf[i], the frames between lie evenly
            // up to vf[i+1]; seek to the middle of that video frame
            var i = Math.min(m.n - 1, Math.floor(cur));
            var va = vmap.vf[i], vb = i + 1 < m.n ? vmap.vf[i + 1] : va;
            var want = Math.round(va + (cur - i) * (vb - va));
            if (stuck || Math.floor(v.currentTime * vmap.fps + 1e-3) !== want) at = (want + 0.5) / vmap.fps;
          } else {
            var t = (cur + 0.75) / m.fps;
            if (stuck || Math.abs(v.currentTime - t) > 0.25 / m.fps) at = t;
          }
          if (at >= 0) {
            if (stuck && ++kicks >= 3) {
              kicks = 0;
              var pr = v.play(); if (pr) pr.then(function () { v.pause(); }).catch(function () {});
            }
            v.currentTime = force ? at - 0.2 / (vmap ? vmap.fps : m.fps * 2) : at;
            force = false;
            seekAt = now;
          }
        }
      }
      if (cur !== target || (v && v.seeking)) raf = requestAnimationFrame(step);
    }
    // when the scrolling stops, the glide settles on a whole film frame
    function onScroll() {
      target = targetOf();
      if (!raf) raf = requestAnimationFrame(step);
      clearTimeout(rest);
      rest = setTimeout(function () {
        target = Math.round(target);
        if (!raf) raf = requestAnimationFrame(step);
      }, 150);
    }
    // back from another tab or app: restart the loop and ask for the frame again; phones get a muted play-then-pause
    // to wake a video the browser put to sleep
    function wake() {
      if (document.visibilityState !== "visible" || !open) return;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      seekAt = 0;
      var again = function () { force = true; onScroll(); };
      var v = vid;
      if (v && (v.error || v.readyState < 2)) {
        v.addEventListener("loadeddata", again, { once: true });
        v.load();
      } else if (v && navigator.maxTouchPoints > 0) {
        var pr = v.play();
        if (pr) pr.then(function () { v.pause(); again(); }).catch(again);
      }
      again();
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("focus", wake);
    window.addEventListener("pageshow", wake);

    // a phone held sideways: the header slides away while the film fills the screen (CSS does it under this flag)
    var root = document.documentElement;
    var flagged = false; // two films on a page: each clears only the flag it set
    function fullFlag() {
      var r = wrap.getBoundingClientRect();
      if (open && !sec.hidden && r.top <= 1 && r.bottom > innerHeight * 0.5) { root.setAttribute("data-film-full", ""); flagged = true; }
      else if (flagged) { root.removeAttribute("data-film-full"); flagged = false; }
    }
    window.addEventListener("scroll", fullFlag, { passive: true });
    window.addEventListener("resize", fullFlag);

    /* what is on the stage for the current frame and hold */
    function show(node, on) { if (node.hidden === on) node.hidden = !on; }
    function render() {
      show(el.load, !open);
      var intro = frame < 24 && hold === 0;
      var fade = frame < 12 ? 1 : Math.max(0, (24 - frame) / 12);
      show(el.intro, intro);
      if (intro) el.intro.style.opacity = fade;
      show(el.introPlay, open);
      show(el.hint, open && frame < 24);
      if (frame < 24) el.hint.style.opacity = fade;
      show(el.ctl, hold < 0.2);
      show(el.play, open);
      show(el.rail, open && railBtns.length > 1);
      el.text.style.opacity = hold > 0 ? Math.max(0, 1 - hold * 5) : 1;
      el.text.style.visibility = hold > 0.2 ? "hidden" : "";
      show(el.info, hold > 0);
      if (hold > 0) el.info.style.opacity = Math.min(1, hold * 4);
      if (!m) return;
      el.prog.style.width = (frame / (m.n - 1)) * 100 + "%";
      var ui = m.ui[frame];
      var bi = !intro && ui ? ui.b : -1;
      if (bi !== shownBlock) {
        shownBlock = bi;
        var blk = bi >= 0 ? m.blocks[bi] : null;
        show(el.block, !!blk);
        if (blk) {
          el.block.children[0].textContent = blk.eyebrow;
          el.block.children[1].textContent = blk.h;
          el.block.children[2].textContent = blk.sub;
          el.block.classList.remove("fup");
          void el.block.offsetWidth; // restart the fade-up for the new chapter
          el.block.classList.add("fup");
        }
      }
      show(el.quote, frame >= handoverFrom);
      var card = ui && ui.k >= 0 ? m.cards[ui.k] : null;
      show(el.card, !!card);
      if (card && el.cardVal.textContent !== card[1]) {
        el.cardVal.textContent = card[1];
        el.cardBar.style.width = card[1];
      }
      railBtns.forEach(function (b) {
        var on = frame >= b._f && frame < b._next;
        if (on !== b.hasAttribute("aria-current")) on ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current");
      });
    }

    /* jumps, Play, Skip */
    function filmBox() {
      var stH = stage.offsetHeight;
      return { top: wrap.getBoundingClientRect().top + scrollY - navTop(), span: wrap.offsetHeight - stH * (1 + HOLD), stH: stH };
    }
    function goTo(f) {
      if (!m || !open) return;
      var b = filmBox();
      var x = map ? map.cum[f] : f;
      window.scrollTo({ top: Math.round(b.top + (x / Math.max(1, slowTotal - 1)) * b.span) + 1, behavior: "smooth" });
    }
    function stopPlay() {
      cancelAnimationFrame(playRaf);
      playRaf = 0;
      if (!playing) return;
      playing = false;
      el.play.setAttribute("aria-pressed", "false");
      el.play.lastChild.textContent = "Play";
      el.play.firstChild.innerHTML = '<path d="M7 4v16l13-8z"/>';
    }
    function startPlay() {
      if (!m || !open) return;
      var b = filmBox();
      var end = b.top + b.span + b.stH * HOLD * 0.4; // stop once the info over the finished building is fully in
      var y = scrollY;
      if (y < b.top || y >= b.top + b.span - 2) y = b.top; // before the film or at its end: from the start
      var pxs = b.span / (m.n / PLAY_FPS);
      var last = performance.now();
      window.scrollTo({ top: y, behavior: "instant" });
      playing = true;
      el.play.setAttribute("aria-pressed", "true");
      el.play.lastChild.textContent = "Pause";
      el.play.firstChild.innerHTML = '<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>';
      var tick = function (now) {
        y = Math.min(end, y + (Math.min(100, now - last) / 1000) * pxs);
        last = now;
        window.scrollTo({ top: y, behavior: "instant" });
        if (y >= end) return stopPlay();
        playRaf = requestAnimationFrame(tick);
      };
      playRaf = requestAnimationFrame(tick);
    }
    // the visitor's own scrolling, touch, key or click takes the film back from Play (the film's own buttons excepted)
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach(function (n) {
      window.addEventListener(n, function (e) {
        if (!playing) return;
        var onCtl = e.target && e.target.closest && e.target.closest("[data-play], [data-play-intro]");
        if (onCtl && (e.type === "pointerdown" || e.key === "Enter" || e.key === " ")) return;
        stopPlay();
      }, { passive: true });
    });
    el.play.addEventListener("click", function () { playing ? stopPlay() : startPlay(); });
    el.introPlay.addEventListener("click", startPlay);
    $("[data-again]", stage).addEventListener("click", function () { goTo(0); });
    // straight past the film (no glide through ~36 000 px of it)
    $$("[data-film-skip]", sec).forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.preventDefault();
        stopPlay();
        var w = $(AFTER);
        w.scrollIntoView({ behavior: "instant", block: "start" });
        w.setAttribute("tabindex", "-1");
        w.focus({ preventScroll: true });
      });
    });
    render();
  }
  $$("section.film").forEach(function (s) { film(s, $('[data-for="' + s.id + '"]') || $("#build-lite")); });
})();
