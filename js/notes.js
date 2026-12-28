/* Create, rename, duplicate, move, pin, delete. */
(function (RTN) {
  "use strict";

  function blankNote(folderId) {
    var now = Date.now();
    return {
      id: RTN.uid("n"),
      title: "",
      html: "<p><br></p>",
      text: "",
      preview: "",
      folderId: folderId && folderId !== "all" && folderId !== "pinned" && folderId !== "trash" ? folderId : null,
      tags: [],
      pinned: false,
      color: null,
      createdAt: now,
      updatedAt: now,
      revision: 1,
      wordCount: 0,
      charCount: 0,
      imageIds: []
    };
  }

  function deriveTitle(note, text) {
    if (note.title && note.title.trim()) return note.title.trim();
    var line = String(text || "").split("\n").map(function (s) { return s.trim(); }).filter(Boolean)[0];
    return line ? line.slice(0, 80) : "Untitled";
  }

  RTN.notes = {
    current: function () {
      return RTN.state.notes.get(RTN.state.ui.activeNoteId) || null;
    },

    displayTitle: function (note) {
      return deriveTitle(note || {}, note && note.text);
    },

    create: function (opts) {
      opts = opts || {};
      var note = blankNote(opts.folderId || RTN.state.ui.selectedFolderId);
      if (opts.title) note.title = opts.title;
      if (opts.html) note.html = opts.html;
      RTN.state.notes.set(note.id, note);
      RTN.storage.saveNote(note);
      RTN.search.rebuild();
      RTN.emit("notes:listChanged");
      RTN.notes.open(note.id);
      return note;
    },

    open: function (id) {
      var note = RTN.state.notes.get(id);
      if (!note) return;
      if (RTN.state.ui.activeNoteId && RTN.state.ui.activeNoteId !== id) {
        RTN.autosave.flush();
      }
      RTN.state.ui.activeNoteId = id;
      if (RTN.state.ui.openTabs.indexOf(id) === -1) RTN.state.ui.openTabs.push(id);
      RTN.storage.saveSession();
      var titleEl = document.getElementById("note-title");
      titleEl.value = note.title || "";
      RTN.editor.loadHtml(note.html || "<p><br></p>").then(function () {
        RTN.ui.renderNoteMeta();
        RTN.statusbar.update();
        RTN.sidebar.render();
        RTN.tabs.render();
        RTN.emit("note:opened", note);
        RTN.layout.closeSidebarIfOverlay();
      });
      if (location.hash !== "#/note/" + id) {
        history.replaceState(null, "", "#/note/" + id);
      }
    },

    applyEditorToNote: function (note) {
      var html = RTN.editor.getHtml();
      var text = RTN.editor.getText();
      var titleEl = document.getElementById("note-title");
      note.title = (titleEl.value || "").trim();
      note.html = html;
      note.text = text;
      note.preview = text.replace(/\s+/g, " ").trim().slice(0, 120);
      note.wordCount = RTN.countWords(text);
      note.charCount = text.length;
      note.imageIds = RTN.images.collectIds(html);
      note.updatedAt = Date.now();
      note.revision = (note.revision || 0) + 1;
      return note;
    },

    rename: function (id, title) {
      var note = RTN.state.notes.get(id);
      if (!note) return;
      note.title = String(title || "").trim();
      note.updatedAt = Date.now();
      RTN.storage.saveNote(note);
      if (RTN.state.ui.activeNoteId === id) document.getElementById("note-title").value = note.title;
      RTN.search.rebuild();
      RTN.emit("notes:listChanged");
    },

    duplicate: function (id) {
      var src = RTN.state.notes.get(id);
      if (!src) return;
      var copy = RTN.clone(src);
      copy.id = RTN.uid("n");
      copy.title = (RTN.notes.displayTitle(src) || "Untitled") + " copy";
      copy.createdAt = Date.now();
      copy.updatedAt = copy.createdAt;
      copy.revision = 1;
      copy.pinned = false;
      RTN.state.notes.set(copy.id, copy);
      RTN.storage.saveNote(copy);
      RTN.search.rebuild();
      RTN.emit("notes:listChanged");
      RTN.notes.open(copy.id);
      return copy;
    },

    move: function (id, folderId) {
      var note = RTN.state.notes.get(id);
      if (!note) return;
      note.folderId = folderId || null;
      note.updatedAt = Date.now();
      RTN.storage.saveNote(note);
      RTN.emit("notes:listChanged");
    },

    pin: function (id, pinned) {
      var note = RTN.state.notes.get(id);
      if (!note) return;
      note.pinned = pinned == null ? !note.pinned : !!pinned;
      RTN.storage.saveNote(note);
      RTN.emit("notes:listChanged");
    },

    setTags: function (id, tags) {
      var note = RTN.state.notes.get(id);
      if (!note) return;
      note.tags = (tags || []).map(function (t) { return String(t).replace(/^#/, "").trim(); }).filter(Boolean);
      note.tags.forEach(function (name) { RTN.tags.ensure(name); });
      note.updatedAt = Date.now();
      RTN.storage.saveNote(note);
      RTN.search.rebuild();
      RTN.emit("notes:listChanged");
      if (RTN.state.ui.activeNoteId === id) RTN.ui.renderNoteMeta();
    },

    remove: function (id) {
      var note = RTN.state.notes.get(id);
      if (!note) return;
      if (RTN.state.ui.activeNoteId === id) RTN.autosave.flush();
      note = RTN.state.notes.get(id);
      var trashed = RTN.clone(note);
      trashed.deletedAt = Date.now();
      RTN.state.trash.unshift(trashed);
      RTN.state.notes.delete(id);
      RTN.storage.deleteNoteKey(id);
      RTN.storage.saveTrash();
      RTN.state.ui.openTabs = RTN.state.ui.openTabs.filter(function (t) { return t !== id; });
      RTN.search.rebuild();
      RTN.emit("notes:listChanged");
      if (RTN.state.ui.activeNoteId === id) {
        var next = RTN.state.ui.openTabs[0] || (RTN.state.notes.size ? RTN.state.notes.keys().next().value : null);
        if (next) RTN.notes.open(next);
        else RTN.notes.create();
      } else {
        RTN.sidebar.render();
        RTN.tabs.render();
      }
      RTN.toast("Note moved to Trash", {
        action: "Undo",
        duration: 6000,
        onAction: function () { RTN.trash.restore(id); }
      });
    },

    visible: function () {
      var folder = RTN.state.ui.selectedFolderId;
      var tag = RTN.state.ui.selectedTag;
      var query = (RTN.state.ui.searchQuery || "").trim();
      var list = [];
      if (folder === "trash") return RTN.state.trash.slice();
      RTN.state.notes.forEach(function (note) { list.push(note); });
      if (folder === "pinned") list = list.filter(function (n) { return n.pinned; });
      else if (folder && folder !== "all") {
        var ids = RTN.folders.descendantIds(folder);
        ids.push(folder);
        list = list.filter(function (n) { return ids.indexOf(n.folderId) !== -1; });
      }
      if (tag) list = list.filter(function (n) { return (n.tags || []).indexOf(tag) !== -1; });
      if (query) {
        var hits = RTN.search.query(query);
        var set = {};
        hits.forEach(function (id) { set[id] = true; });
        list = list.filter(function (n) { return set[n.id]; });
      }
      var sort = RTN.state.ui.noteSort || "updated";
      list.sort(function (a, b) {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        if (sort === "title") return RTN.notes.displayTitle(a).localeCompare(RTN.notes.displayTitle(b));
        if (sort === "created") return b.createdAt - a.createdAt;
        return b.updatedAt - a.updatedAt;
      });
      return list;
    }
  };
})(window.RTN = window.RTN || {});
