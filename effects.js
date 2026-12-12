(function () {
  "use strict";

  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;

  if (!reducedMotion) {
    document.documentElement.classList.add("js-motion");
  }

  var revealItems = Array.prototype.slice.call(document.querySelectorAll(".reveal"));

  if (reducedMotion || !("IntersectionObserver" in window)) {
    revealItems.forEach(function (item) {
      item.classList.add("is-visible");
    });
  } else {
    var revealObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -8% 0px" }
    );

    revealItems.forEach(function (item) {
      revealObserver.observe(item);
    });
  }

  var counters = Array.prototype.slice.call(document.querySelectorAll("[data-count]"));

  function setFinalCount(counter) {
    counter.textContent = counter.getAttribute("data-count") || "0";
  }

  function animateCount(counter) {
    var target = Number(counter.getAttribute("data-count") || 0);
    var startedAt = null;
    var duration = 900;

    function step(now) {
      if (startedAt === null) startedAt = now;
      var progress = Math.min(1, (now - startedAt) / duration);
      var eased = 1 - Math.pow(1 - progress, 3);
      counter.textContent = String(Math.round(target * eased));
      if (progress < 1) {
        window.requestAnimationFrame(step);
      } else {
        counter.textContent = String(target);
      }
    }

    window.requestAnimationFrame(step);
  }

  if (reducedMotion || !("IntersectionObserver" in window)) {
    counters.forEach(setFinalCount);
  } else {
    var countObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          animateCount(entry.target);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.7 }
    );

    counters.forEach(function (counter) {
      countObserver.observe(counter);
    });
  }

  var tiltCards = Array.prototype.slice.call(document.querySelectorAll(".example-card"));

  if (!reducedMotion && finePointer && tiltCards.length) {
    tiltCards.forEach(function (card) {
      var reset = function () {
        card.classList.remove("is-tilting");
        card.style.setProperty("--tilt-x", "0deg");
        card.style.setProperty("--tilt-y", "0deg");
      };

      card.addEventListener(
        "pointermove",
        function (event) {
          var rect = card.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          var px = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
          var py = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
          card.style.setProperty("--tilt-x", ((0.5 - py) * 4.5).toFixed(2) + "deg");
          card.style.setProperty("--tilt-y", ((px - 0.5) * 5.5).toFixed(2) + "deg");
          card.style.setProperty("--glare-x", (px * 100).toFixed(1) + "%");
          card.style.setProperty("--glare-y", (py * 100).toFixed(1) + "%");
          card.classList.add("is-tilting");
        },
        { passive: true }
      );

      card.addEventListener("pointerleave", reset, { passive: true });
      card.addEventListener("pointercancel", reset, { passive: true });
    });
  }

  var canvas = document.getElementById("hero-liquid");
  var hero = document.querySelector(".hero");

  if (!canvas || !hero) return;

  var context = canvas.getContext("2d", { alpha: true });
  if (!context) return;

  var width = 0;
  var height = 0;
  var dpr = 1;
  var rafId = null;
  var isVisible = true;
  var hasPointer = false;
  var pointer = { x: 0.5, y: 0.42, targetX: 0.5, targetY: 0.42 };

  var blobs = [
    { x: 0.34, y: 0.38, r: 0.58, a: 0.2, ax: 0.1, ay: 0.07, sx: 0.00018, sy: 0.00013, phase: 0.2, pull: 0.12 },
    { x: 0.67, y: 0.44, r: 0.46, a: 0.15, ax: 0.08, ay: 0.06, sx: -0.00015, sy: 0.0002, phase: 1.7, pull: 0.2 },
    { x: 0.51, y: 0.64, r: 0.36, a: 0.12, ax: 0.13, ay: 0.04, sx: 0.00022, sy: -0.00012, phase: 3.2, pull: 0.26 },
    { x: 0.46, y: 0.23, r: 0.3, a: 0.14, ax: 0.08, ay: 0.09, sx: -0.0002, sy: -0.00017, phase: 5.1, pull: 0.16 }
  ];

  function resize() {
    var rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 1.6);
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(performance.now());
  }

  function draw(now) {
    if (!width || !height) return;

    pointer.x += (pointer.targetX - pointer.x) * 0.065;
    pointer.y += (pointer.targetY - pointer.y) * 0.065;

    context.clearRect(0, 0, width, height);
    context.globalCompositeOperation = "lighter";

    var longest = Math.max(width, height);
    var pullX = (pointer.x - 0.5) * 2;
    var pullY = (pointer.y - 0.5) * 2;

    blobs.forEach(function (blob) {
      var driftX = Math.sin(now * blob.sx + blob.phase) * blob.ax;
      var driftY = Math.cos(now * blob.sy + blob.phase) * blob.ay;
      var cx = (blob.x + driftX + pullX * blob.pull) * width;
      var cy = (blob.y + driftY + pullY * blob.pull) * height;
      var radius = longest * blob.r * (1 + Math.sin(now * 0.00035 + blob.phase) * 0.07);
      var gradient = context.createRadialGradient(cx, cy, 0, cx, cy, radius);

      gradient.addColorStop(0, "rgba(166, 255, 127, " + blob.a + ")");
      gradient.addColorStop(0.42, "rgba(82, 183, 102, " + blob.a * 0.42 + ")");
      gradient.addColorStop(1, "rgba(0, 0, 0, 0)");

      context.fillStyle = gradient;
      context.beginPath();
      context.arc(cx, cy, radius, 0, Math.PI * 2);
      context.fill();
    });

    context.globalCompositeOperation = "source-over";
  }

  function tick(now) {
    draw(now);
    rafId = window.requestAnimationFrame(tick);
  }

  function start() {
    if (reducedMotion || rafId !== null) return;
    rafId = window.requestAnimationFrame(tick);
  }

  function stop() {
    if (rafId === null) return;
    window.cancelAnimationFrame(rafId);
    rafId = null;
  }

  hero.addEventListener(
    "pointermove",
    function (event) {
      if (!finePointer) return;
      var rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      hasPointer = true;
      pointer.targetX = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
      pointer.targetY = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    },
    { passive: true }
  );

  hero.addEventListener(
    "pointerleave",
    function () {
      if (!hasPointer) return;
      pointer.targetX = 0.5;
      pointer.targetY = 0.42;
    },
    { passive: true }
  );

  if (reducedMotion) {
    resize();
  } else {
    if ("ResizeObserver" in window) {
      new ResizeObserver(resize).observe(canvas);
    } else {
      window.addEventListener("resize", resize, { passive: true });
    }

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            isVisible = entry.isIntersecting;
            if (isVisible) start();
            else stop();
          });
        },
        { threshold: 0 }
      ).observe(hero);
    }

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop();
      else if (isVisible) start();
    });

    resize();
    start();
  }
})();
