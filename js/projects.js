/* ==========================================================================
   projects.js — jQuery category filter + accessible native <dialog> case
   studies. Content for each case study lives in a <template> in projects.html.
   ========================================================================== */
(function ($) {
  "use strict";

  $(function () {
    var $cards = $("[data-project-card]");
    var $filterButtons = $(".filter-btn");
    var $result = $("[data-filter-result]");

    /* Fill the counts from the actual cards, so they can never go stale. */
    $filterButtons.each(function () {
      var filter = $(this).data("filter");
      var count = filter === "all" ? $cards.length : 0;
      if (filter !== "all") {
        $cards.each(function () {
          if (String($(this).data("categories")).split(/\s+/).indexOf(filter) !== -1) count++;
        });
      }
      $(this).find(".filter-count").text(count);
    });

    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var Flip = window.Flip;
    var flip = null;
    if (window.gsap && Flip) window.gsap.registerPlugin(Flip);

    function applyFilter(filter, initial) {
      if (flip) { flip.progress(1); flip = null; }
      var animate = !initial && !reduce && window.gsap && Flip;

      /* Cards whose scroll reveal has not fired yet must be visible before
         their positions are recorded. */
      if (!initial && window.gsap) {
        window.gsap.killTweensOf($cards.toArray());
        window.gsap.set($cards.toArray(), { autoAlpha: 1, y: 0 });
        $cards.addClass("is-revealed");
      }
      var state = animate ? Flip.getState($cards.toArray()) : null;

      var visible = 0;
      $cards.each(function () {
        var categories = String($(this).data("categories")).split(/\s+/);
        var show = filter === "all" || categories.indexOf(filter) !== -1;
        $(this).toggleClass("is-filtered", !show);
        if (show) visible++;
      });

      $filterButtons.each(function () {
        $(this).attr("aria-pressed", String($(this).data("filter") === filter));
      });

      if ($result.length) {
        var branch = filter === "all" ? "main" : filter;
        var verb = initial ? "On branch" : "Switched to branch";
        $result.text(verb + " '" + branch + "' · " + visible + (visible === 1 ? " project" : " projects"));
      }

      function settled() {
        flip = null;
        if (window.ScrollTrigger) window.ScrollTrigger.refresh();
      }

      if (state) {
        flip = Flip.from(state, {
          duration: 0.55,
          ease: "power3.inOut",
          stagger: 0.04,
          absolute: true,
          onEnter: function (els) {
            return window.gsap.fromTo(els, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.4 });
          },
          onLeave: function (els) {
            return window.gsap.to(els, { opacity: 0, scale: 0.94, duration: 0.25 });
          },
          onComplete: settled
        });
      } else if (!initial) {
        settled();
      }
    }

    $filterButtons.on("click", function () {
      applyFilter(String($(this).data("filter")), false);
    });

    applyFilter("all", true);

    /* ---- Case-study dialog ------------------------------------------------
       Still a native <dialog>. It opens at its final size and a clip-path
       animates from the card's footprint, so the text never stretches. */
    var dialog = document.getElementById("case-dialog");
    var content = document.getElementById("case-content");
    var title = document.getElementById("case-title");
    var kicker = document.getElementById("case-kicker");
    var opener = null;
    var morph = null;
    var closing = false;
    var viaHash = false;

    function frames(card) {
      var full = { opacity: 1, transform: "none", clipPath: "inset(0px 0px round 16px)" };
      var c = card ? card.getBoundingClientRect() : null;
      if (viaHash || !c || c.bottom < 0 || c.top > window.innerHeight) {
        return [{ opacity: 0 }, { opacity: 1 }];
      }
      var d = dialog.getBoundingClientRect();
      var x = Math.max(0, (d.width - c.width) / 2);
      var y = Math.max(0, (d.height - c.height) / 2);
      var dx = c.left + c.width / 2 - (d.left + d.width / 2);
      var dy = c.top + c.height / 2 - (d.top + d.height / 2);
      return [{
        opacity: 0.35,
        transform: "translate(" + dx + "px, " + dy + "px)",
        clipPath: "inset(" + y + "px " + x + "px round 16px)"
      }, full];
    }

    function openCase(button) {
      if (!dialog || !content || dialog.open) return;
      var project = button.getAttribute("data-project");
      var template = document.getElementById("case-" + project);
      if (!template) return;

      opener = button;
      title.textContent = button.getAttribute("data-title") || "Case study";
      kicker.textContent = button.getAttribute("data-kicker") || "Project case study";
      content.replaceChildren(document.importNode(template.content, true));

      if (typeof dialog.showModal === "function") {
        dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
      }
      dialog.scrollTop = 0;
      document.body.classList.add("modal-open");
      var closeButton = dialog.querySelector("[data-close-case]");
      if (closeButton) closeButton.focus();

      if (!reduce && dialog.animate) {
        morph = dialog.animate(frames(button.closest("[data-project-card]")), {
          duration: viaHash ? 250 : 460,
          easing: "cubic-bezier(.22, 1, .36, 1)"
        });
      }
    }

    function finishClose() {
      closing = false;
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
      if (morph) { morph.cancel(); morph = null; }
      document.body.classList.remove("modal-open");
      if (opener && opener.isConnected) opener.focus({ preventScroll: true });
    }

    function closeCase() {
      if (!dialog || !dialog.open || closing) return;
      if (reduce || !dialog.animate) { finishClose(); return; }
      closing = true;
      if (morph) morph.cancel();
      viaHash = false;
      var steps = frames(opener ? opener.closest("[data-project-card]") : null).reverse();
      steps[1].opacity = 0;
      morph = dialog.animate(steps, {
        duration: 280,
        easing: "cubic-bezier(.4, 0, .2, 1)",
        fill: "forwards"
      });
      morph.onfinish = finishClose;
    }

    $(document).on("click", "[data-case]", function () {
      viaHash = false;
      openCase(this);
    });

    $(document).on("click", "[data-close-case]", function () {
      closeCase();
    });

    if (dialog) {
      dialog.addEventListener("click", function (event) {
        if (event.target === dialog) closeCase();
      });
      dialog.addEventListener("cancel", function (event) {
        event.preventDefault();
        closeCase();
      });
      dialog.addEventListener("close", function () {
        document.body.classList.remove("modal-open");
      });
    }

    /* Allow links like projects.html#commitit to open the right case study. */
    if (window.location.hash) {
      var hash = window.location.hash.slice(1);
      var card = document.getElementById(hash);
      var caseButton = card ? card.querySelector("[data-case]") : null;
      if (caseButton) {
        window.setTimeout(function () {
          viaHash = true;
          openCase(caseButton);
        }, 320);
      }
    }
  });
})(jQuery);
