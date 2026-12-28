/* Lightweight popup menus. */
(function (RTN) {
  "use strict";

  var openMenu = null;

  function close() {
    if (openMenu) openMenu.remove();
    openMenu = null;
  }

  RTN.menus = {
    close: close,

    show: function (anchor, items, opts) {
      close();
      opts = opts || {};
      var menu = document.createElement("div");
      menu.className = "menu" + (opts.fixed ? " context-menu" : "");
      menu.setAttribute("role", "menu");
      items.forEach(function (item) {
        if (item.sep) {
          var sep = document.createElement("div");
          sep.className = "menu-sep";
          menu.appendChild(sep);
          return;
        }
        if (item.labelOnly) {
          var lab = document.createElement("div");
          lab.className = "menu-label";
          lab.textContent = item.labelOnly;
          menu.appendChild(lab);
          return;
        }
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "menu-item" + (item.danger ? " danger" : "");
        btn.setAttribute("role", "menuitem");
        btn.textContent = item.label;
        btn.addEventListener("click", function (e) {
          e.stopPropagation();
          close();
          if (item.action) item.action();
        });
        menu.appendChild(btn);
      });
      document.body.appendChild(menu);
      var rect = anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : { left: opts.x || 0, bottom: opts.y || 0, top: opts.y || 0 };
      var left = opts.x != null ? opts.x : rect.left;
      var top = opts.y != null ? opts.y : rect.bottom + 4;
      var maxBottom = window.innerHeight - 8;
      if (window.innerWidth < 768) {
        var bar = document.querySelector(".toolbar-wrap");
        if (bar) maxBottom = Math.min(maxBottom, bar.getBoundingClientRect().top - 6);
      }
      menu.style.maxHeight = Math.max(180, maxBottom - 8) + "px";
      if (opts.y == null && (rect.top > window.innerHeight / 2 || top + menu.offsetHeight > maxBottom)) {
        top = Math.max(8, rect.top - menu.offsetHeight - 4);
      }
      menu.style.left = Math.max(8, Math.min(left, window.innerWidth - menu.offsetWidth - 8)) + "px";
      menu.style.top = Math.max(8, Math.min(top, maxBottom - menu.offsetHeight)) + "px";
      menu.style.position = "fixed";
      openMenu = menu;
      setTimeout(function () {
        document.addEventListener("mousedown", onDoc, true);
      }, 0);
    },

    showAt: function (x, y, items) {
      RTN.menus.show(document.body, items, { x: x, y: y, fixed: true });
    }
  };

  function onDoc(e) {
    if (openMenu && !openMenu.contains(e.target)) {
      close();
      document.removeEventListener("mousedown", onDoc, true);
    }
  }
})(window.RTN = window.RTN || {});
