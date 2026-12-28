/* Debounced autosave and flush triggers. */
(function (RTN) {
  "use strict";

  var timer = null;
  var saving = false;

  function setStatus(state, when) {
    RTN.state.ui.saveStatus = state;
    if (when) RTN.state.ui.savedAt = when;
    RTN.statusbar && RTN.statusbar.update();
  }

  RTN.autosave = {
    markDirty: function () {
      if (RTN.editor.isLoading()) return;
      RTN.state.ui.dirty = true;
      setStatus("saving");
      clearTimeout(timer);
      timer = setTimeout(function () { RTN.autosave.flush(); }, 600);
    },

    flush: function () {
      clearTimeout(timer);
      var note = RTN.notes.current();
      if (!note) return true;
      if (!RTN.state.ui.dirty && RTN.state.ui.saveStatus !== "error") {
        // Still persist title edits that may not have marked dirty through Quill.
      }
      saving = true;
      setStatus("saving");
      try {
        RTN.notes.applyEditorToNote(note);
        var ok = RTN.storage.saveNote(note);
        if (!ok) {
          setStatus("error");
          RTN.state.ui.dirty = true;
          saving = false;
          return false;
        }
        RTN.state.ui.dirty = false;
        setStatus("saved", Date.now());
        RTN.search.rebuild();
        RTN.sidebar && RTN.sidebar.render();
        RTN.tabs && RTN.tabs.render();
        RTN.versions.maybeInterval(note);
        RTN.emit("note:saved", note);
        saving = false;
        return true;
      } catch (err) {
        console.error(err);
        setStatus("error");
        saving = false;
        return false;
      }
    },

    init: function () {
      window.addEventListener("blur", function () { RTN.autosave.flush(); });
      document.addEventListener("visibilitychange", function () {
        if (document.visibilityState === "hidden") RTN.autosave.flush();
      });
      window.addEventListener("pagehide", function () { RTN.autosave.flush(); });
      var title = document.getElementById("note-title");
      title.addEventListener("input", function () { RTN.autosave.markDirty(); });
      RTN.db.persist();
    }
  };
})(window.RTN = window.RTN || {});
