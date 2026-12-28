/* Sidebar vs tabs, lined/plain, responsive behavior, hamburger. */
(function (RTN) {
  "use strict";

  function breakpoint() {
    var w = window.innerWidth;
    if (w < 768) return "phone";
    if (w < 992) return "tablet";
    if (w < 1200) return "laptop";
    return "desktop";
  }

  RTN.layout = {
    apply: function () {
      var app = document.getElementById("app");
      var s = RTN.state.settings;
      var bp = breakpoint();
      app.classList.toggle("tabs-mode", s.navMode === "tabs");
      app.classList.toggle("paper-lined", s.paper !== "plain");
      app.classList.toggle("paper-plain", s.paper === "plain");
      app.classList.toggle("margin-line", s.paper !== "plain" && s.marginLine !== false);
      app.classList.toggle("content-full", s.contentWidth === "full");
      app.classList.toggle("phone", bp === "phone");
      app.classList.toggle("tablet", bp === "tablet");
      document.documentElement.style.setProperty("--sidebar-w", (s.sidebarWidth || 280) + "px");
      document.documentElement.style.setProperty("--editor-size", (s.fontSize || 16) + "px");
      document.documentElement.style.setProperty("--tab-size", String(s.tabSize || 4));
      var family = s.fontFamily === "serif" ? "var(--font-serif)" : s.fontFamily === "mono" ? "var(--font-mono)" : "var(--font-ui)";
      document.documentElement.style.setProperty("--editor-font", family);
      if (RTN.theme && RTN.theme.applyAccent) RTN.theme.applyAccent();
      var overlay = bp !== "desktop" && bp !== "laptop";
      app.classList.toggle("sidebar-overlay", overlay || s.navMode === "tabs");
      if (!overlay && s.navMode === "sidebar") {
        app.classList.toggle("sidebar-collapsed", !RTN.state.ui.sidebarOpen);
        app.classList.remove("sidebar-open");
      }
      RTN.toolbar && RTN.toolbar.layoutOverflow();
      RTN.toolbar && RTN.toolbar.dockPhone();
    },

    toggleSidebar: function () {
      var app = document.getElementById("app");
      var overlay = app.classList.contains("sidebar-overlay") || app.classList.contains("phone") || app.classList.contains("tablet") || RTN.state.settings.navMode === "tabs";
      if (overlay) {
        var open = !app.classList.contains("sidebar-open") && !(app.classList.contains("phone") && document.getElementById("sidebar").classList.contains("open"));
        RTN.layout.setOverlay(open);
      } else {
        RTN.state.ui.sidebarOpen = !RTN.state.ui.sidebarOpen;
        RTN.storage.saveSession();
        RTN.layout.apply();
      }
    },

    setOverlay: function (open) {
      var app = document.getElementById("app");
      app.classList.toggle("sidebar-open", open);
      document.getElementById("sidebar").classList.toggle("open", open);
      document.getElementById("sidebar-backdrop").classList.toggle("show", open);
    },

    closeSidebarIfOverlay: function () {
      var app = document.getElementById("app");
      if (app.classList.contains("phone") || app.classList.contains("tablet") || app.classList.contains("sidebar-overlay")) {
        RTN.layout.setOverlay(false);
      }
    },

    zoom: function (delta) {
      var z = Math.min(1.6, Math.max(0.8, (RTN.state.ui.zoom || 1) + delta));
      if (delta === 0) z = 1;
      RTN.state.ui.zoom = Math.round(z * 10) / 10;
      document.documentElement.style.setProperty("--zoom", String(RTN.state.ui.zoom));
    },

    initResize: function () {
      var handle = document.getElementById("sidebar-resizer");
      handle.addEventListener("mousedown", function (e) {
        e.preventDefault();
        function move(ev) {
          var w = Math.min(420, Math.max(220, ev.clientX));
          RTN.state.settings.sidebarWidth = w;
          document.documentElement.style.setProperty("--sidebar-w", w + "px");
        }
        function up() {
          document.removeEventListener("mousemove", move);
          document.removeEventListener("mouseup", up);
          RTN.storage.saveSettings();
        }
        document.addEventListener("mousemove", move);
        document.addEventListener("mouseup", up);
      });

      var startX = 0;
      var sidebar = document.getElementById("sidebar");
      sidebar.addEventListener("touchstart", function (e) { startX = e.touches[0].clientX; }, { passive: true });
      sidebar.addEventListener("touchend", function (e) {
        var dx = e.changedTouches[0].clientX - startX;
        if (dx < -60) RTN.layout.setOverlay(false);
      });
    }
  };

  window.addEventListener("resize", function () { RTN.layout.apply(); });
})(window.RTN = window.RTN || {});
