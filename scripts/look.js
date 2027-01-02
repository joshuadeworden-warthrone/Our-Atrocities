// The visitor's choices that change how a page looks, put on <html> before the part of the page below the header is drawn.
// build_control_center.py writes this into the menu, because the menu is on every page. The choices are kept in oa-prefs (docs/control-center.md).
(function (w, d) {
  var h = d.documentElement, me = d.currentScript, saw = null, care = null;
  function put(name, on) { h.classList.toggle(name, !!on); }
  // A photo from our own shelf has two smaller copies beside it. One that waits its turn (loading="lazy") becomes the tiny one. One that opens the
  // page stays wide enough to be read, so it becomes the small one. The swap is made as the page is read.
  function less(i) {
    var a = i.getAttribute("src") || "", b = a.replace(/(\/photos\/[^\/?#]+?)(-small|-tiny)?\.webp/, i.getAttribute("loading") == "lazy" ? "$1-tiny.webp" : "$1-small.webp");
    if (/-small\.webp/.test(i.getAttribute("srcset") || "")) i.removeAttribute("srcset");
    if (b != a) i.src = b;
  }
  w.OALook = function (p) {
    if (!p) try { p = JSON.parse(localStorage.getItem("oa-prefs")); } catch (e) { p = null; }
    if (!p || typeof p != "object") p = {};
    var low = p.quality == "lite" || p.quality != "high" && !!(navigator.connection || {}).saveData;
    put("oa-text-large", p.text == "large"); put("oa-text-xl", p.text == "xl"); put("oa-contrast", p.contrast == "on");
    put("oa-reduce-motion", p.motion == "reduced" || p.motion != "full" && matchMedia("(prefers-reduced-motion: reduce)").matches);
    put("oa-blur", p.blur === true); put("oa-warn", p.warn === true); put("oa-no-trace", p.remember === false); put("oa-less-data", low);
    if (low || !w.OAPrefs) put("oa-lite", low);
    if ((p.blur === true || p.warn === true) && !care) { care = d.createElement("script"); care.src = me.dataset.care; d.head.appendChild(care); }
    if (low && !saw) {
      saw = new MutationObserver(function (list) {
        if (h.classList.contains("oa-less-data")) list.forEach(function (x) { x.addedNodes.forEach(function (n) { if (n.tagName == "IMG") less(n); else if (n.firstElementChild) n.querySelectorAll("img").forEach(less); }); });
      });
      saw.observe(h, { childList: true, subtree: true });
    }
  };
  w.OALook();
})(window, document);
