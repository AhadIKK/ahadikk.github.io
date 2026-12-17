/* ==========================================================================
   skills.js — presents the skill groups as a git diff. All counts are read
   from the list items, so they stay right when a skill is added or changed.
   ========================================================================== */
(function () {
  "use strict";

  var grid = document.querySelector(".skills-grid");
  if (!grid) return;

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  var stat = el("div", "diff-stat");
  stat.appendChild(el("p", "diff-stat__cmd", "$ git diff --stat first-year..today"));
  var totals = { add: 0, ctx: 0, wip: 0 };
  var marks = { add: "+", ctx: "·", wip: "~" };
  var groups = Array.prototype.slice.call(grid.querySelectorAll(".skill-group"));

  groups.forEach(function (group) {
    var match = group.className.match(/skill-group--(\w+)/);
    var file = "skills/" + (match ? match[1] : "misc") + ".md";
    var lines = Array.prototype.slice.call(group.querySelectorAll(".skill-list li"));
    var count = { add: 0, ctx: 0, wip: 0 };
    var row = el("div", "diff-stat__row");
    var bar = el("span", "diff-stat__bar");
    bar.setAttribute("aria-hidden", "true");

    lines.forEach(function (line) {
      var status = line.querySelector(".skill-status");
      var kind = status.classList.contains("skill-status--learning") ? "wip"
        : status.classList.contains("skill-status--shipped") ? "add" : "ctx";
      line.setAttribute("data-diff", kind);
      count[kind]++;
      totals[kind]++;
      bar.appendChild(el("span", "diff-" + kind, marks[kind]));
    });

    var head = el("div", "hunk-head");
    head.setAttribute("aria-hidden", "true");
    head.appendChild(document.createTextNode("diff --git a/" + file + " b/" + file));
    head.appendChild(el("b", "", "@@ -" + (count.ctx ? "1," + count.ctx : "0,0") + " +1," + lines.length + " @@"));
    group.insertBefore(head, group.firstChild);

    row.appendChild(el("span", "", file));
    row.appendChild(el("span", "", "| " + lines.length));
    row.appendChild(bar);
    stat.appendChild(row);
  });

  stat.appendChild(el("p", "diff-stat__total",
    groups.length + " files changed, " + totals.add + " insertions(+), " +
    totals.ctx + " unchanged, " + totals.wip + " in progress(~)"));
  grid.parentNode.insertBefore(stat, grid);
  grid.style.marginTop = "18px";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !("IntersectionObserver" in window)) return;
  grid.classList.add("diff-armed");
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.querySelectorAll(".skill-list li").forEach(function (li, i) {
        li.style.transitionDelay = (0.15 + i * 0.09) + "s";
        window.setTimeout(function () { li.style.transitionDelay = ""; }, 1200);
      });
      entry.target.classList.add("is-applied");
      io.unobserve(entry.target);
    });
  }, { rootMargin: "0px 0px -12% 0px" });
  groups.forEach(function (group) { io.observe(group); });
})();
