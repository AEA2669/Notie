/* Word count, character count, save status. */
(function (RTN) {
  "use strict";

  function statusText() {
    var state = RTN.state.ui.saveStatus;
    if (state === "saving" || state === "dirty") return "Saving…";
    if (state === "error") return "Save failed — storage full";
    var when = RTN.state.ui.savedAt ? new Date(RTN.state.ui.savedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "";
    return when ? "Saved " + when : "Saved";
  }

  RTN.statusbar = {
    updateCounts: function () {
      var text = RTN.editor.quill ? RTN.editor.getText() : "";
      var words = RTN.countWords(text);
      var chars = text.length;
      var w = document.getElementById("word-count");
      var c = document.getElementById("char-count");
      if (w) w.textContent = words.toLocaleString() + (words === 1 ? " word" : " words");
      if (c) c.textContent = chars.toLocaleString() + (chars === 1 ? " character" : " characters");
      var phone = document.getElementById("phone-status");
      if (phone) phone.textContent = words + (words === 1 ? " word" : " words") + " · " + statusText();
    },

    update: function () {
      RTN.statusbar.updateCounts();
      var el = document.getElementById("save-status");
      if (el) {
        el.dataset.state = RTN.state.ui.saveStatus;
        el.textContent = statusText();
      }
      var folder = document.getElementById("status-folder");
      var note = RTN.notes.current();
      if (folder) {
        var name = note && note.folderId ? RTN.folders.pathName(note.folderId) : "All notes";
        var tags = note && note.tags && note.tags.length ? " · #" + note.tags.join(" #") : "";
        folder.textContent = name + tags;
      }
    }
  };
})(window.RTN = window.RTN || {});
