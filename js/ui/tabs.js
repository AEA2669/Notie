/* Tab strip: open, close, reorder, overflow. */
(function (RTN) {
  "use strict";

  var dragId = null;

  RTN.tabs = {
    render: function () {
      var list = document.getElementById("tab-list");
      if (!list) return;
      list.innerHTML = "";
      RTN.state.ui.openTabs.forEach(function (id) {
        var note = RTN.state.notes.get(id);
        if (!note) return;
        var tab = document.createElement("div");
        tab.className = "tab" + (id === RTN.state.ui.activeNoteId ? " active" : "");
        tab.draggable = true;
        tab.dataset.id = id;
        tab.innerHTML = "<span class=\"tab-title\">" + RTN.escapeHtml(RTN.notes.displayTitle(note)) + "</span>" +
          "<button class=\"tab-close\" type=\"button\" aria-label=\"Close tab\">×</button>";
        tab.addEventListener("click", function (e) {
          if (e.target.classList.contains("tab-close")) return;
          RTN.notes.open(id);
        });
        tab.querySelector(".tab-close").addEventListener("click", function (e) {
          e.stopPropagation();
          RTN.tabs.close(id);
        });
        tab.addEventListener("auxclick", function (e) {
          if (e.button === 1) RTN.tabs.close(id);
        });
        tab.addEventListener("dragstart", function () { dragId = id; });
        tab.addEventListener("dragover", function (e) { e.preventDefault(); });
        tab.addEventListener("drop", function (e) {
          e.preventDefault();
          if (!dragId || dragId === id) return;
          var tabs = RTN.state.ui.openTabs.filter(function (t) { return t !== dragId; });
          var idx = tabs.indexOf(id);
          tabs.splice(idx, 0, dragId);
          RTN.state.ui.openTabs = tabs;
          RTN.storage.saveSession();
          RTN.tabs.render();
        });
        list.appendChild(tab);
      });
    },

    close: function (id) {
      RTN.autosave.flush();
      RTN.state.ui.openTabs = RTN.state.ui.openTabs.filter(function (t) { return t !== id; });
      if (RTN.state.ui.activeNoteId === id) {
        var next = RTN.state.ui.openTabs[RTN.state.ui.openTabs.length - 1];
        if (next) RTN.notes.open(next);
        else RTN.notes.create();
      } else {
        RTN.storage.saveSession();
        RTN.tabs.render();
      }
    }
  };
})(window.RTN = window.RTN || {});
