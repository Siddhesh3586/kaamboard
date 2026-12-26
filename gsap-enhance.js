/* GSAP Enhance — TaskBoard "Workshop Job Board" animation personality.
   Work-order cards slide in from the left like orders on a rail:
   firm power3 arrival, tiny 3px settle, no bounce, no float.
   Safe by design:
   - No GSAP (CDN fail / offline)  -> does nothing, content fully visible.
   - prefers-reduced-motion        -> does nothing.
   - Never hides content via CSS; initial states are set by GSAP only,
     and a safety timeout force-clears anything left transparent.
   - Transform/opacity only. No scroll-jacking, pinning, blur or parallax.
   - Idempotent: a second run is a no-op. */
(function () {
  "use strict";
  if (typeof window === "undefined") return;
  if (window.__gsapEnhanceDone) return;
  window.__gsapEnhanceDone = true;

  var gsap = window.gsap;
  if (!gsap) return; // CDN failed: leave the page exactly as it was.
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var hasST = typeof window.ScrollTrigger !== "undefined";
  if (hasST) gsap.registerPlugin(window.ScrollTrigger);

  function visible(el) {
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  /* Rail slide: in from the left, firm stop, tiny settle back to rest. */
  function railIn(cards) {
    cards = cards.filter(visible).slice(0, 14);
    if (!cards.length) return;
    gsap.fromTo(cards,
      { x: -38, autoAlpha: 0 },
      {
        keyframes: [
          { x: 3, autoAlpha: 1, duration: 0.48, ease: "power3.out" },
          { x: 0, duration: 0.16, ease: "power2.out" }
        ],
        stagger: 0.055,
        overwrite: true,
        clearProps: "transform,opacity,visibility"
      });
    /* Safety net: a card must never stay invisible. */
    setTimeout(function () {
      cards.forEach(function (el) {
        if (el.isConnected && gsap.getProperty(el, "opacity") === 0) {
          gsap.set(el, { clearProps: "transform,opacity,visibility" });
        }
      });
    }, 2500);
  }

  function run() {
    /* Steel top bar drops in firmly; brand bars stamp up in sequence. */
    var topbar = document.querySelector(".topbar");
    if (topbar && visible(topbar)) {
      gsap.from(topbar, {
        y: -16, autoAlpha: 0, duration: 0.45, ease: "power3.out",
        clearProps: "transform,opacity,visibility"
      });
    }
    var bars = document.querySelectorAll(".brand-mark i");
    if (bars.length) {
      gsap.from(bars, {
        scaleY: 0, transformOrigin: "50% 100%", duration: 0.4,
        stagger: 0.08, delay: 0.15, ease: "power3.out",
        clearProps: "transform,opacity,visibility"
      });
    }

    /* Initial work orders ride the rail in. (CSS card entrance is off
       for this identity, so GSAP owns card motion; without GSAP the
       cards simply appear — content is never hidden.) */
    railIn(Array.prototype.slice.call(document.querySelectorAll(".task")));

    /* Re-renders (add / move / edit / filter) replace card nodes:
       new orders slide in the same way. Skipped while typing in
       search, so keystrokes don't restart the whole board. */
    var board = document.getElementById("board");
    if (board && "MutationObserver" in window) {
      var queued = false;
      var observer = new MutationObserver(function (mutations) {
        var active = document.activeElement;
        if (active && active.id === "searchInput") return;
        var fresh = [];
        mutations.forEach(function (m) {
          Array.prototype.forEach.call(m.addedNodes, function (node) {
            if (node.nodeType !== 1) return;
            if (node.classList && node.classList.contains("task")) fresh.push(node);
            else if (node.querySelectorAll) {
              Array.prototype.forEach.call(node.querySelectorAll(".task"), function (t) { fresh.push(t); });
            }
          });
        });
        if (!fresh.length || queued) return;
        queued = true;
        requestAnimationFrame(function () {
          queued = false;
          railIn(fresh.filter(function (el) { return el.isConnected; }));
        });
      });
      observer.observe(board, { childList: true, subtree: true });
    }

    /* How-it-works plates slide in from the left on scroll. */
    if (hasST) {
      var plates = Array.prototype.slice.call(document.querySelectorAll(".how article")).filter(visible);
      if (plates.length) {
        gsap.set(plates, { x: -28, autoAlpha: 0 });
        window.ScrollTrigger.batch(plates, {
          start: "top 92%",
          once: true,
          onEnter: function (batch) {
            gsap.to(batch, {
              x: 0, autoAlpha: 1, duration: 0.55, stagger: 0.08,
              ease: "power3.out", overwrite: true,
              clearProps: "transform,opacity,visibility"
            });
          }
        });
        setTimeout(function () {
          plates.forEach(function (el) {
            if (gsap.getProperty(el, "opacity") === 0) {
              gsap.set(el, { clearProps: "transform,opacity,visibility" });
            }
          });
        }, 4000);
      }
    }

    /* FAB stamps in from the right edge. */
    var fab = document.getElementById("fabBtn");
    if (fab && visible(fab)) {
      gsap.from(fab, {
        x: 26, autoAlpha: 0, duration: 0.5, delay: 0.35, ease: "power3.out",
        clearProps: "transform,opacity,visibility"
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else {
    run();
  }
})();
