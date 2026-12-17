/* ==========================================================================
   not-found.js — prints the missing address as a git error, and suggests the
   closest real page. The path comes from the URL, so it is only ever written
   with textContent.
   ========================================================================== */
(function () {
  "use strict";

  var err = document.querySelector("[data-git-error]");
  var hint = document.querySelector("[data-git-hint]");
  if (!err || !hint) return;

  var path = window.location.pathname.replace(/^\/+|\/+$/g, "");
  try { path = decodeURIComponent(path); } catch (e) { /* keep it encoded */ }
  if (!path || /(^|\/)404(\.html)?$/.test(path)) return;

  var cmd = document.querySelector("[data-git-cmd]");
  if (cmd) cmd.textContent = "$ git checkout " + path.slice(0, 120);
  err.textContent = "error: pathspec '" + path.slice(0, 120) + "' did not match any file(s) known to git";

  function distance(a, b) {
    var row = [], i, j;
    for (j = 0; j <= b.length; j++) row[j] = j;
    for (i = 1; i <= a.length; i++) {
      var diag = row[0];
      row[0] = i;
      for (j = 1; j <= b.length; j++) {
        var up = row[j];
        row[j] = Math.min(up + 1, row[j - 1] + 1, diag + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
        diag = up;
      }
    }
    return row[b.length];
  }

  var last = path.split("/").pop().toLowerCase().replace(/\.html?$/, "").slice(0, 40);
  var best = null, bestScore = Infinity;
  ["index", "about", "resume", "projects", "skills", "achievements", "contact"].forEach(function (name) {
    var score = distance(last, name);
    if (score < bestScore) { bestScore = score; best = name; }
  });
  if (!best || bestScore > Math.max(2, Math.floor(best.length / 3))) return;

  var link = document.createElement("a");
  link.href = "/" + best + ".html";
  link.textContent = best + ".html";
  hint.textContent = "hint: did you mean '";
  hint.appendChild(link);
  hint.appendChild(document.createTextNode("'?"));
  hint.hidden = false;
})();
