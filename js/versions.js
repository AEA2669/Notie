/* Snapshot scheduling, list, preview, restore, pruning. */
(function (RTN) {
  "use strict";

  var lastSnap = {};

  function snapshot(note, reason) {
    if (!note) return Promise.resolve();
    var rec = {
      id: RTN.uid("v"),
      noteId: note.id,
      title: note.title || "",
      html: note.html || "",
      text: note.text || "",
      createdAt: Date.now(),
      reason: reason || "manual",
      wordCount: note.wordCount || 0
    };
    lastSnap[note.id] = rec.createdAt;
    return RTN.db.putVersion(rec).then(function () {
      return RTN.versions.prune(note.id);
    });
  }

  RTN.versions = {
    snapshot: snapshot,

    maybeInterval: function (note) {
      if (!note) return;
      var mins = RTN.state.settings.versionIntervalMin || 5;
      var last = lastSnap[note.id] || 0;
      if (Date.now() - last < mins * 60000) return;
      if (!note.html) return;
      snapshot(note, "interval");
    },

    list: function (noteId) {
      return RTN.db.versionsFor(noteId);
    },

    restore: function (versionId) {
      return RTN.db.getAllVersions().then(function () {
        return RTN.versions.list(RTN.state.ui.activeNoteId);
      }).then(function (list) {
        var version = list.filter(function (v) { return v.id === versionId; })[0];
        if (!version) return;
        var note = RTN.notes.current();
        return snapshot(note, "before-restore").then(function () {
          note.title = version.title || note.title;
          note.html = version.html;
          note.text = version.text;
          document.getElementById("note-title").value = note.title || "";
          return RTN.editor.loadHtml(note.html).then(function () {
            RTN.autosave.flush();
            RTN.toast("Version restored");
          });
        });
      });
    },

    restoreAsNew: function (version) {
      return RTN.notes.create({
        title: (version.title || "Untitled") + " restored",
        html: version.html,
        folderId: (RTN.notes.current() || {}).folderId
      });
    },

    prune: function (noteId) {
      return RTN.db.versionsFor(noteId).then(function (list) {
        var keep = {};
        list.slice(0, 50).forEach(function (v) { keep[v.id] = true; });
        var days = {};
        var cutoff = Date.now() - 30 * 86400000;
        list.forEach(function (v) {
          if (v.createdAt < cutoff) return;
          var day = new Date(v.createdAt).toISOString().slice(0, 10);
          if (!days[day]) {
            days[day] = true;
            keep[v.id] = true;
          }
        });
        var jobs = list.filter(function (v) { return !keep[v.id]; }).map(function (v) {
          return RTN.db.deleteVersion(v.id);
        });
        return Promise.all(jobs);
      });
    }
  };
})(window.RTN = window.RTN || {});
