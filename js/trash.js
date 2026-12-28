/* Trash view, restore, permanent delete, empty, retention. */
(function (RTN) {
  "use strict";

  RTN.trash = {
    restore: function (id) {
      var idx = RTN.state.trash.findIndex(function (n) { return n.id === id; });
      if (idx === -1) return;
      var note = RTN.state.trash.splice(idx, 1)[0];
      delete note.deletedAt;
      if (note.folderId && !RTN.folders.get(note.folderId)) note.folderId = null;
      RTN.state.notes.set(note.id, note);
      RTN.storage.saveNote(note);
      RTN.storage.saveTrash();
      RTN.search.rebuild();
      RTN.emit("notes:listChanged");
      RTN.notes.open(note.id);
      RTN.toast("Note restored");
    },

    destroy: function (id) {
      RTN.state.trash = RTN.state.trash.filter(function (n) { return n.id !== id; });
      RTN.storage.saveTrash();
      RTN.db.deleteVersionsFor(id);
      RTN.emit("notes:listChanged");
      RTN.images.gc();
    },

    empty: function () {
      var ids = RTN.state.trash.map(function (n) { return n.id; });
      RTN.state.trash = [];
      RTN.storage.saveTrash();
      ids.forEach(function (id) { RTN.db.deleteVersionsFor(id); });
      RTN.emit("notes:listChanged");
      RTN.images.gc();
      RTN.toast("Trash emptied");
    },

    purgeExpired: function () {
      var days = RTN.state.settings.trashRetentionDays;
      if (!days || days <= 0) return;
      var cutoff = Date.now() - days * 86400000;
      var keep = [];
      RTN.state.trash.forEach(function (note) {
        if ((note.deletedAt || 0) < cutoff) RTN.db.deleteVersionsFor(note.id);
        else keep.push(note);
      });
      if (keep.length !== RTN.state.trash.length) {
        RTN.state.trash = keep;
        RTN.storage.saveTrash();
      }
    }
  };
})(window.RTN = window.RTN || {});
