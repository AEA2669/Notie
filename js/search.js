/* Fuse.js fuzzy search plus exact substring matching. */
(function (RTN) {
  "use strict";

  var fuse = null;

  function docs() {
    var list = [];
    RTN.state.notes.forEach(function (note) {
      list.push({
        id: note.id,
        title: RTN.notes.displayTitle(note),
        text: note.text || "",
        tags: (note.tags || []).join(" ")
      });
    });
    return list;
  }

  RTN.search = {
    rebuild: function () {
      fuse = new Fuse(docs(), {
        includeScore: true,
        threshold: 0.38,
        ignoreLocation: true,
        keys: [
          { name: "title", weight: 0.5 },
          { name: "tags", weight: 0.2 },
          { name: "text", weight: 0.3 }
        ]
      });
    },

    query: function (q) {
      q = String(q || "").trim();
      if (!q) return [];
      if (!fuse) RTN.search.rebuild();
      var ids = [];
      var seen = {};
      var lower = q.toLowerCase();
      RTN.state.notes.forEach(function (note) {
        var blob = (RTN.notes.displayTitle(note) + " " + (note.text || "") + " " + (note.tags || []).join(" ")).toLowerCase();
        if (blob.indexOf(lower) !== -1) {
          ids.push(note.id);
          seen[note.id] = true;
        }
      });
      fuse.search(q).forEach(function (hit) {
        if (!seen[hit.item.id]) {
          ids.push(hit.item.id);
          seen[hit.item.id] = true;
        }
      });
      return ids;
    },

    setQuery: function (q) {
      RTN.state.ui.searchQuery = q || "";
      RTN.emit("notes:listChanged");
    }
  };
})(window.RTN = window.RTN || {});
