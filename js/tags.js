/* Tag list, assignment, filters. */
(function (RTN) {
  "use strict";

  RTN.tags = {
    ensure: function (name) {
      name = String(name || "").replace(/^#/, "").trim();
      if (!name) return null;
      var existing = RTN.state.tags.filter(function (t) { return t.name === name; })[0];
      if (existing) return existing;
      var tag = { name: name, color: null };
      RTN.state.tags.push(tag);
      RTN.state.tags.sort(function (a, b) { return a.name.localeCompare(b.name); });
      RTN.storage.saveTags();
      return tag;
    },

    count: function (name) {
      var n = 0;
      RTN.state.notes.forEach(function (note) {
        if ((note.tags || []).indexOf(name) !== -1) n++;
      });
      return n;
    },

    pruneUnused: function () {
      var used = {};
      RTN.state.notes.forEach(function (note) {
        (note.tags || []).forEach(function (name) { used[name] = true; });
      });
      RTN.state.tags = RTN.state.tags.filter(function (t) { return used[t.name]; });
      RTN.storage.saveTags();
    },

    select: function (name) {
      RTN.state.ui.selectedTag = RTN.state.ui.selectedTag === name ? null : name;
      RTN.state.ui.selectedFolderId = "all";
      RTN.emit("notes:listChanged");
    }
  };
})(window.RTN = window.RTN || {});
