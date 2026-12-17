/* ==========================================================================
   home-log.js — homepage as a commit history
   1. Intro: a commit message types out, then the real headline rises in.
   2. Branch rail: each section's piece of the line fills as you scroll.
   3. Repo dates: refreshed from GitHub, with the dates in the HTML as fallback.
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var gsap = window.gsap;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var cmd = document.querySelector("[data-cmd]");
  var full = cmd ? cmd.textContent : "";
  var intro = null;

  function announceDone() {
    root.setAttribute("data-intro", "done");
    document.dispatchEvent(new CustomEvent("home:intro-done"));
  }

  /* ---- 1. Intro ---------------------------------------------------------- */
  var skipEvents = ["pointerdown", "keydown", "wheel", "touchstart"];
  function skip() {
    if (intro) intro.progress(1);
  }

  function finish() {
    skipEvents.forEach(function (e) { window.removeEventListener(e, skip); });
    if (cmd) cmd.textContent = full;
    intro = null;
    announceDone();
  }

  function play() {
    if (intro) return;
    var lines = document.querySelectorAll(".hero__title .line > span");
    var rest = [".hero__eyebrow", ".hero__copy", ".hero__actions", ".hero__proof", ".hero__stage"];
    var typed = { n: 0 };
    root.removeAttribute("data-intro");

    intro = gsap.timeline({ onComplete: finish });
    intro
      .set(lines, { yPercent: 112, y: 0 }, 0)
      .set(rest.concat(".log-status"), { opacity: 0 }, 0)
      .call(function () {
        cmd.textContent = "";
        root.classList.remove("intro-pending");
      }, null, 0.001)
      .to(typed, {
        n: full.length, duration: 0.62, ease: "none",
        onUpdate: function () { cmd.textContent = full.slice(0, Math.round(typed.n)); }
      }, 0.05)
      .to(lines, { yPercent: 0, duration: 0.65, stagger: 0.09, ease: "power4.out" }, 0.02)
      .to(".log-status", { opacity: 1, duration: 0.25 }, 0.62)
      .to(rest, { opacity: 1, duration: 0.4, stagger: 0.03, ease: "power2.out" }, 0.08);

    skipEvents.forEach(function (e) {
      window.addEventListener(e, skip, { passive: true });
    });
  }

  if (root.classList.contains("intro-pending") && gsap && cmd) {
    try { sessionStorage.setItem("aai-intro", "1"); } catch (e) { /* private mode */ }
    play();
  } else {
    root.classList.remove("intro-pending");
    announceDone();
  }

  var replay = document.querySelector("[data-replay]");
  if (replay) {
    if (!gsap || reduce) replay.hidden = true;
    replay.addEventListener("click", function () {
      window.setTimeout(play, 30);
    });
  }

  /* ---- 2. Branch rail ---------------------------------------------------- */
  var ScrollTrigger = window.ScrollTrigger;
  var sections = Array.prototype.slice.call(document.querySelectorAll(".log-section"));
  var rows = Array.prototype.slice.call(document.querySelectorAll(".work-list li"));

  if (!gsap || !ScrollTrigger || reduce) {
    document.querySelectorAll(".log-dot, .work-list li").forEach(function (el) {
      el.classList.add("is-on");
    });
  } else {
    gsap.registerPlugin(ScrollTrigger);
    sections.forEach(function (section, i) {
      var fill = section.querySelector(".log-rail i");
      var dot = section.querySelector(".log-dot");
      if (fill) {
        gsap.fromTo(fill, { scaleY: 0 }, {
          scaleY: 1, ease: "none",
          scrollTrigger: {
            trigger: fill.parentNode,
            start: i === 0 ? "top 30%" : "top 68%",
            end: "bottom 68%",
            scrub: 0.4
          }
        });
      }
      if (dot) {
        if (i === 0) {
          dot.classList.add("is-on");
        } else {
          ScrollTrigger.create({
            trigger: dot, start: "top 70%",
            onEnter: function () { dot.classList.add("is-on"); },
            onLeaveBack: function () { dot.classList.remove("is-on"); }
          });
        }
      }
    });
    rows.forEach(function (row) {
      ScrollTrigger.create({
        trigger: row, start: "top 72%",
        onEnter: function () { row.classList.add("is-on"); },
        onLeaveBack: function () { row.classList.remove("is-on"); }
      });
    });
  }

  /* ---- 3. Repo dates ----------------------------------------------------- */
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function paint(dates) {
    document.querySelectorAll("[data-pushed]").forEach(function (el) {
      var iso = dates[el.getAttribute("data-pushed")];
      var d = iso ? new Date(iso) : null;
      if (!d || isNaN(d)) return;
      var text = MONTHS[d.getMonth()] + " " + d.getFullYear();
      if (el.hasAttribute("data-day")) text = d.getDate() + " " + text;
      el.textContent = text;
    });
  }

  var cached = null;
  try { cached = JSON.parse(sessionStorage.getItem("aai-repos") || "null"); } catch (e) { /* ignore */ }

  if (cached) {
    paint(cached);
  } else if (window.fetch && location.protocol !== "file:") {
    var get = function (url) {
      return fetch(url).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      });
    };
    Promise.all([
      get("https://api.github.com/users/AhadIKK/repos?per_page=30"),
      get("https://api.github.com/repos/Fizan-Feroz/SynCura")
    ]).then(function (res) {
      var dates = {};
      res[0].concat([res[1]]).forEach(function (repo) { dates[repo.name] = repo.pushed_at; });
      try { sessionStorage.setItem("aai-repos", JSON.stringify(dates)); } catch (e) { /* ignore */ }
      paint(dates);
    }).catch(function () { /* the dates in the HTML stay */ });
  }
})();
