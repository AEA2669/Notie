/* Keyboard shortcuts. */
(function (RTN) {
  "use strict";

  function mod(e) { return e.ctrlKey || e.metaKey; }

  RTN.shortcuts = {
    init: function () {
      document.addEventListener("keydown", function (e) {
        if (!mod(e)) return;
        var key = e.key.toLowerCase();
        if (key === "n") { e.preventDefault(); RTN.notes.create(); }
        else if (key === "s") { e.preventDefault(); RTN.autosave.flush(); RTN.toast("Saved"); }
        else if (key === "k") {
          e.preventDefault();
          var top = document.getElementById("top-search");
          var side = document.getElementById("sidebar-search");
          var useTop = top && top.offsetParent !== null;
          var input = useTop ? top : side;
          if (!useTop) {
            RTN.layout.setOverlay(true);
            if (RTN.state.settings.navMode === "sidebar" && window.innerWidth >= 992) {
              RTN.state.ui.sidebarOpen = true;
              RTN.layout.apply();
            }
          }
          input.focus();
          input.select();
        } else if (key === "f") { e.preventDefault(); RTN.toolbar.toggleFind(false); }
        else if (key === "h") { e.preventDefault(); RTN.toolbar.toggleFind(true); }
        else if (key === "\\" ) { e.preventDefault(); RTN.layout.toggleSidebar(); }
        else if (key === "e" && e.shiftKey) { e.preventDefault(); RTN.dialogs.exportMenu(); }
        else if (key === "t" && e.altKey) {
          e.preventDefault();
          var anchor = document.getElementById("tb-table") || document.getElementById("toolbar");
          RTN.dialogs.tableGrid(anchor);
        } else if (e.shiftKey && (key === "7" || e.code === "Digit7")) {
          e.preventDefault();
          RTN.editor.quill.format("list", "ordered", "user");
        } else if (e.shiftKey && (key === "8" || e.code === "Digit8")) {
          e.preventDefault();
          RTN.editor.quill.format("list", "bullet", "user");
        } else if (e.shiftKey && (key === "9" || e.code === "Digit9")) {
          e.preventDefault();
          RTN.editor.quill.format("list", "unchecked", "user");
        } else if (key === "v" && e.shiftKey) {
          RTN.clipboard._plainOnce = true;
        }
      });
    }
  };
})(window.RTN = window.RTN || {});
