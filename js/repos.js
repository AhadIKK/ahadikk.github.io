/* ==========================================================================
   repos.js — fills [data-pushed] with each repository's last push date from
   GitHub. The dates written in the HTML stay if the request fails.
   ========================================================================== */
(function () {
  "use strict";

  if (!document.querySelector("[data-pushed]")) return;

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
