/* ==========================================================================
   home.js — typewriter for the hero role line
   ========================================================================== */
(function () {
  "use strict";

  var roleEl = document.getElementById("typed-role");
  if (!roleEl) return;

  var roles = (window.PROFILE && window.PROFILE.roles) || [
    "Full Stack Developer",
    "AI Prompt Engineer",
    "CSE Student"
  ];
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var roleIndex = 0;
  var charIndex = roles[0].length;
  var deleting = false;

  roleEl.textContent = roles[0];

  if (reduceMotion || roles.length < 2) return;

  function tick() {
    var current = roles[roleIndex];

    if (!deleting && charIndex === current.length) {
      window.setTimeout(function () {
        deleting = true;
        tick();
      }, 1800);
      return;
    }

    if (deleting && charIndex === 0) {
      deleting = false;
      roleIndex = (roleIndex + 1) % roles.length;
      window.setTimeout(tick, 280);
      return;
    }

    charIndex += deleting ? -1 : 1;
    roleEl.textContent = roles[roleIndex].slice(0, charIndex);
    window.setTimeout(tick, deleting ? 32 : 62);
  }

  window.setTimeout(tick, 1700);
})();

/* ==========================================================================
   Project deck — stacked cards that deal themselves. GSAP does the motion;
   with reduced motion the cards swap instantly and never auto-advance.
   ========================================================================== */
(function () {
  "use strict";

  var deck = document.querySelector(".deck");
  if (!deck) return;

  var cards = Array.prototype.slice.call(deck.querySelectorAll(".deck-card"));
  var order = cards.slice(); // order[0] is the front card
  var gsap = window.gsap;
  if (!gsap || cards.length < 2) {
    deck.classList.add("is-static");
    return;
  }

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var small = window.matchMedia("(max-width: 600px)");
  var counter = deck.querySelector("[data-deck-current]");
  var bar = deck.querySelector("[data-deck-progress]");
  var playBtn = deck.querySelector("[data-deck-play]");
  var moving = null;
  var timer = null;
  var userPaused = reduce;
  var hover = false;
  var focused = false;
  var inView = true;
  var ready = false;

  function slot(i) {
    var k = small.matches ? 0.45 : 1;
    return {
      x: [0, 22, 42, 60][i] * k,
      y: [0, -16, -30, -42][i],
      rotation: [0, 3, 6, 9][i] * (small.matches ? 0.6 : 1),
      scale: [1, 0.955, 0.91, 0.87][i],
      opacity: 1
    };
  }

  function mark() {
    order.forEach(function (card, i) {
      card.inert = i !== 0;
      card.classList.toggle("is-front", i === 0);
    });
    var n = String(cards.indexOf(order[0]) + 1);
    counter.textContent = n.length < 2 ? "0" + n : n;
  }

  function place() {
    order.forEach(function (card, i) {
      gsap.set(card, slot(i));
      gsap.set(card, { zIndex: order.length - i });
    });
    mark();
  }

  function sync() {
    if (!timer) return;
    timer.paused(!ready || userPaused || hover || focused || !inView || document.hidden || !!moving);
  }

  function restart() {
    if (timer) timer.kill();
    timer = gsap.fromTo(bar, { scaleX: 0 }, {
      scaleX: 1, duration: 4.5, ease: "none", paused: true,
      onComplete: function () { go(1); }
    });
    sync();
  }

  function go(dir) {
    if (moving) moving.progress(1);
    var leaving;
    if (dir > 0) {
      leaving = order.shift();
      order.push(leaving);
    } else {
      leaving = order.pop();
      order.unshift(leaving);
    }
    mark();

    if (reduce) {
      place();
      restart();
      return;
    }

    var last = order.length - 1;
    var out = -(leaving.offsetWidth * (small.matches ? 0.35 : 0.55));
    moving = gsap.timeline({
      defaults: { duration: 0.6, ease: "power3.inOut" },
      onComplete: function () {
        moving = null;
        place();
        sync();
      }
    });

    if (dir > 0) {
      moving.to(leaving, { x: out, y: 24, rotation: -10, opacity: 0.35, duration: 0.38, ease: "power2.in" }, 0)
        .set(leaving, { zIndex: 0 }, 0.38)
        .to(leaving, Object.assign(slot(last), { duration: 0.5, ease: "power3.out" }), 0.38);
      order.slice(0, last).forEach(function (card, i) {
        moving.set(card, { zIndex: order.length - i }, 0.38).to(card, slot(i), 0.12);
      });
    } else {
      moving.to(leaving, { x: out, y: 24, rotation: -10, opacity: 0.35, duration: 0.38, ease: "power2.in" }, 0)
        .set(leaving, { zIndex: order.length + 1 }, 0.38)
        .to(leaving, Object.assign(slot(0), { duration: 0.5, ease: "power3.out" }), 0.38);
      order.slice(1).forEach(function (card, i) {
        moving.to(card, slot(i + 1), 0.12);
      });
    }
    restart();
  }

  place();
  restart();
  window.setTimeout(function () { ready = true; sync(); }, 2200);

  deck.querySelector("[data-deck-next]").addEventListener("click", function () { go(1); });
  deck.querySelector("[data-deck-prev]").addEventListener("click", function () { go(-1); });

  function paintPlay() {
    playBtn.setAttribute("aria-label", userPaused ? "Play rotation" : "Pause rotation");
    playBtn.querySelector("[data-icon-pause]").hidden = userPaused;
    playBtn.querySelector("[data-icon-play]").hidden = !userPaused;
  }
  if (reduce) playBtn.hidden = true;
  paintPlay();
  playBtn.addEventListener("click", function () {
    userPaused = !userPaused;
    paintPlay();
    sync();
  });

  var area = deck.querySelector(".deck__cards");
  area.addEventListener("pointerenter", function (e) {
    if (e.pointerType === "mouse") { hover = true; sync(); }
  });
  area.addEventListener("pointerleave", function () { hover = false; sync(); });
  area.addEventListener("focusin", function () { focused = true; sync(); });
  area.addEventListener("focusout", function () { focused = false; sync(); });
  document.addEventListener("visibilitychange", sync);

  deck.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight") go(1);
    if (e.key === "ArrowLeft") go(-1);
  });

  var startX = null;
  area.addEventListener("pointerdown", function (e) { startX = e.clientX; });
  area.addEventListener("pointercancel", function () { startX = null; });
  area.addEventListener("pointerup", function (e) {
    if (startX === null) return;
    var dx = e.clientX - startX;
    startX = null;
    if (Math.abs(dx) > 45) go(dx < 0 ? 1 : -1);
  });
  area.addEventListener("dragstart", function (e) { e.preventDefault(); });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
      sync();
    }, { threshold: 0.25 }).observe(deck);
  }

  if (small.addEventListener) small.addEventListener("change", place);
})();
