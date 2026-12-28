/* Toast notifications with optional action. */
(function (RTN) {
  "use strict";

  RTN.toast = function (message, opts) {
    opts = opts || {};
    var region = document.getElementById("toast-region");
    var el = document.createElement("div");
    el.className = "toast";
    el.setAttribute("role", "status");
    var text = document.createElement("span");
    text.textContent = message;
    el.appendChild(text);
    if (opts.action) {
      var btn = document.createElement("button");
      btn.className = "btn";
      btn.type = "button";
      btn.textContent = opts.action;
      btn.addEventListener("click", function () {
        if (opts.onAction) opts.onAction();
        el.remove();
      });
      el.appendChild(btn);
    }
    region.appendChild(el);
    var ms = opts.duration || (opts.persist ? 0 : 3200);
    if (ms) setTimeout(function () { el.remove(); }, ms);
    return el;
  };
})(window.RTN = window.RTN || {});
