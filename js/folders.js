/* Nested folders, counts, drag-to-move. */
(function (RTN) {
  "use strict";

  RTN.folders = {
    create: function (name, parentId) {
      var folder = {
        id: RTN.uid("f"),
        name: String(name || "New folder").trim() || "New folder",
        parentId: parentId || null,
        order: RTN.state.folders.length
      };
      RTN.state.folders.push(folder);
      RTN.storage.saveFolders();
      RTN.emit("notes:listChanged");
      return folder;
    },

    rename: function (id, name) {
      var folder = RTN.folders.get(id);
      if (!folder) return;
      folder.name = String(name || "").trim() || folder.name;
      RTN.storage.saveFolders();
      RTN.emit("notes:listChanged");
    },

    remove: function (id) {
      var ids = RTN.folders.descendantIds(id);
      ids.push(id);
      RTN.state.notes.forEach(function (note) {
        if (ids.indexOf(note.folderId) !== -1) {
          note.folderId = null;
          RTN.storage.saveNote(note);
        }
      });
      RTN.state.folders = RTN.state.folders.filter(function (f) { return ids.indexOf(f.id) === -1; });
      RTN.storage.saveFolders();
      if (ids.indexOf(RTN.state.ui.selectedFolderId) !== -1) RTN.state.ui.selectedFolderId = "all";
      RTN.emit("notes:listChanged");
    },

    get: function (id) {
      return RTN.state.folders.filter(function (f) { return f.id === id; })[0] || null;
    },

    children: function (parentId) {
      return RTN.state.folders
        .filter(function (f) { return (f.parentId || null) === (parentId || null); })
        .sort(function (a, b) { return (a.order || 0) - (b.order || 0) || a.name.localeCompare(b.name); });
    },

    descendantIds: function (id) {
      var out = [];
      RTN.folders.children(id).forEach(function (child) {
        out.push(child.id);
        out = out.concat(RTN.folders.descendantIds(child.id));
      });
      return out;
    },

    count: function (id) {
      var ids = RTN.folders.descendantIds(id);
      ids.push(id);
      var n = 0;
      RTN.state.notes.forEach(function (note) {
        if (ids.indexOf(note.folderId) !== -1) n++;
      });
      return n;
    },

    pathName: function (id) {
      var folder = RTN.folders.get(id);
      return folder ? folder.name : "All notes";
    }
  };
})(window.RTN = window.RTN || {});
