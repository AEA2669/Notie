/* Boot: load state, init modules, restore last session. */
(function (RTN) {
  "use strict";

  function fillIcons() {
    var map = {
      "btn-menu": "menu",
      "btn-menu-tabs": "menu",
      "btn-settings": "settings",
      "btn-settings-tabs": "settings",
      "btn-new-folder": "plus",
      "btn-new-tab": "plus",
      "find-close": "close",
      "version-close": "close"
    };
    Object.keys(map).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.innerHTML = RTN.icon(map[id]);
    });
    var trash = document.getElementById("btn-trash");
    if (trash) trash.insertAdjacentHTML("afterbegin", RTN.icon("trash"));
  }

  function welcomeHtml() {
    return "<p>Welcome. This is a free notebook for school, writing, and everyday work. Your notes stay in this browser.</p>" +
      "<p>Write, make a checklist, add a heading, or paste a table from a spreadsheet or a web page. Table formatting is kept, and you can edit rows, columns, and cells afterward.</p>" +
      "<ol><li data-list=\"unchecked\">Create a note, then add a folder or tag</li>" +
      "<li data-list=\"unchecked\">Search notes from the search field</li>" +
      "<li data-list=\"unchecked\">Export a note, or save a backup from Settings</li></ol>" +
      "<p>Settings lets you choose the theme, accent color, and default font. About explains privacy and the open-source license.</p>";
  }

  function seedIfEmpty() {
    if (RTN.state.notes.size || RTN.state.trash.length) return;
    var note = {
      id: RTN.uid("n"),
      title: "Welcome",
      html: welcomeHtml(),
      text: "Welcome. This is a free notebook for school, writing, and everyday work.",
      preview: "Welcome. This is a free notebook for school, writing, and everyday work.",
      folderId: null,
      tags: [],
      pinned: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      revision: 1,
      wordCount: 16,
      charCount: 78,
      imageIds: []
    };
    RTN.state.notes.set(note.id, note);
    RTN.storage.saveNote(note);
  }

  function bindChrome() {
    document.getElementById("btn-menu").onclick = function () { RTN.layout.toggleSidebar(); };
    document.getElementById("btn-menu-tabs").onclick = function () { RTN.layout.toggleSidebar(); };
    document.getElementById("sidebar-backdrop").onclick = function () { RTN.layout.setOverlay(false); };
    document.getElementById("btn-new").onclick = function () { RTN.notes.create(); };
    document.getElementById("btn-new-tab").onclick = function () { RTN.notes.create(); };
    document.getElementById("btn-theme").onclick = function () { RTN.theme.toggle(); };
    document.getElementById("btn-theme-tabs").onclick = function () { RTN.theme.toggle(); };
    document.getElementById("btn-settings").onclick = function () { RTN.dialogs.settings(); };
    document.getElementById("btn-settings-tabs").onclick = function () { RTN.dialogs.settings(); };
    document.getElementById("btn-export").onclick = function () { RTN.dialogs.exportMenu(); };
    document.getElementById("btn-export-tabs").onclick = function () { RTN.dialogs.exportMenu(); };
    document.getElementById("btn-new-folder").onclick = function () {
      RTN.dialogs.prompt({ title: "New folder", label: "Name", value: "New folder", onOk: function (v) { RTN.folders.create(v, null); } });
    };
    document.getElementById("btn-trash").onclick = function () {
      RTN.state.ui.selectedFolderId = "trash";
      RTN.state.ui.selectedTag = null;
      RTN.sidebar.render();
    };
    document.getElementById("btn-empty-trash").onclick = function () {
      if (!RTN.state.trash.length) return;
      RTN.dialogs.confirm({
        title: "Empty Trash?",
        message: "Permanently delete " + RTN.state.trash.length + " note(s).",
        ok: "Empty Trash",
        danger: true,
        onOk: function () { RTN.trash.empty(); }
      });
    };
    document.getElementById("note-sort").onchange = function (e) {
      RTN.state.ui.noteSort = e.target.value;
      RTN.sidebar.render();
    };

    function bindSearch(id) {
      var input = document.getElementById(id);
      if (!input) return;
      input.addEventListener("input", function () {
        RTN.search.setQuery(input.value);
        var other = document.getElementById(id === "sidebar-search" ? "top-search" : "sidebar-search");
        if (other && other.value !== input.value) other.value = input.value;
        RTN.sidebar.render();
      });
    }
    bindSearch("sidebar-search");
    bindSearch("top-search");

    document.getElementById("image-input").onchange = function (e) {
      var files = e.target.files;
      Array.prototype.forEach.call(files, function (file) {
        RTN.images.ingestFile(file).then(function (rec) { return RTN.editor.insertImageRecord(rec); })
          .catch(function () { RTN.toast("Could not insert image"); });
      });
      e.target.value = "";
    };

    document.getElementById("table-tools-btn").onclick = function (e) {
      RTN.tableTools.openMenu(e.currentTarget);
    };
    document.getElementById("filter-pill").onclick = function () { RTN.tableTools.clearFilter(); };

    document.getElementById("img-handle").addEventListener("mousedown", function (e) { RTN.editor.startImageResize(e); });
    document.getElementById("img-align-left").onclick = function () { RTN.editor.setImageAlign("left"); };
    document.getElementById("img-align-center").onclick = function () { RTN.editor.setImageAlign("center"); };
    document.getElementById("img-align-right").onclick = function () { RTN.editor.setImageAlign("right"); };

    document.getElementById("version-close").onclick = function () {
      document.getElementById("version-drawer").classList.remove("show");
    };
    document.getElementById("dialog-backdrop").addEventListener("mousedown", function (e) {
      if (e.target.id === "dialog-backdrop") RTN.dialogs.close();
    });

    document.getElementById("conflict-load").onclick = function () { RTN.app.resolveConflict("load"); };
    document.getElementById("conflict-keep").onclick = function () { RTN.app.resolveConflict("keep"); };
    document.getElementById("conflict-copy").onclick = function () { RTN.app.resolveConflict("copy"); };
  }

  function applyHash() {
    var hash = location.hash || "";
    var note = hash.match(/^#\/note\/(.+)$/);
    var folder = hash.match(/^#\/folder\/(.+)$/);
    var tag = hash.match(/^#\/tag\/(.+)$/);
    if (note && RTN.state.notes.get(note[1])) return note[1];
    if (folder) RTN.state.ui.selectedFolderId = folder[1];
    if (tag) RTN.state.ui.selectedTag = decodeURIComponent(tag[1]);
    if (hash === "#/trash") RTN.state.ui.selectedFolderId = "trash";
    return null;
  }

  function handleRemote(ev) {
    var key = ev.key || "";
    if (key.indexOf("rtn.note.") === 0) {
      var id = key.slice("rtn.note.".length);
      var incoming = null;
      try { incoming = ev.newValue ? JSON.parse(ev.newValue) : null; } catch (err) { incoming = null; }
      if (!incoming) {
        RTN.state.notes.delete(id);
        RTN.search.rebuild();
        RTN.sidebar.render();
        return;
      }
      var local = RTN.state.notes.get(id);
      if (id === RTN.state.ui.activeNoteId) {
        if (!RTN.state.ui.dirty && (!local || incoming.revision !== local.revision)) {
          RTN.state.notes.set(id, incoming);
          RTN.notes.open(id);
        } else if (RTN.state.ui.dirty && local && incoming.revision !== local.revision) {
          RTN.app.pendingRemote = incoming;
          document.getElementById("conflict-banner").classList.add("show");
        }
      } else {
        RTN.state.notes.set(id, incoming);
      }
      RTN.search.rebuild();
      RTN.sidebar.render();
      RTN.tabs.render();
    } else if (key === "rtn.folders" || key === "rtn.tags" || key === "rtn.trash" || key === "rtn.settings") {
      RTN.storage.loadAll();
      RTN.theme.apply(RTN.state.settings.theme);
      RTN.layout.apply();
      RTN.search.rebuild();
      RTN.sidebar.render();
    }
  }

  RTN.app = {
    pendingRemote: null,

    resolveConflict: function (choice) {
      var incoming = RTN.app.pendingRemote;
      document.getElementById("conflict-banner").classList.remove("show");
      if (!incoming) return;
      if (choice === "load") {
        RTN.state.ui.dirty = false;
        RTN.state.notes.set(incoming.id, incoming);
        RTN.notes.open(incoming.id);
      } else if (choice === "keep") {
        RTN.autosave.flush();
      } else if (choice === "copy") {
        RTN.autosave.flush();
        var local = RTN.notes.current();
        var copy = RTN.clone(local);
        copy.id = RTN.uid("n");
        copy.title = (RTN.notes.displayTitle(local) || "Untitled") + " copy";
        RTN.state.notes.set(copy.id, copy);
        RTN.storage.saveNote(copy);
        RTN.state.notes.set(incoming.id, incoming);
        RTN.notes.open(incoming.id);
      }
      RTN.app.pendingRemote = null;
    },

    boot: function () {
      fillIcons();
      RTN.storage.loadAll();
      var session = RTN.state.session || {};
      RTN.state.ui.sidebarOpen = session.sidebarOpen !== false;
      RTN.state.ui.openTabs = (session.openTabs || []).filter(function (id) { return true; });
      seedIfEmpty();
      RTN.theme.init();
      RTN.editor.init();
      RTN.clipboard.init();
      RTN.toolbar.init();
      RTN.layout.initResize();
      RTN.layout.apply();
      RTN.autosave.init();
      RTN.shortcuts.init();
      bindChrome();
      RTN.search.rebuild();
      RTN.trash.purgeExpired();

      var hashId = applyHash();
      var startId = hashId || session.activeNoteId;
      if (!startId || !RTN.state.notes.get(startId)) startId = RTN.state.notes.keys().next().value;
      RTN.state.ui.openTabs = RTN.state.ui.openTabs.filter(function (id) { return RTN.state.notes.get(id); });
      if (startId && RTN.state.ui.openTabs.indexOf(startId) === -1) RTN.state.ui.openTabs.push(startId);
      if (startId) RTN.notes.open(startId);
      else RTN.notes.create();

      RTN.sidebar.render();
      RTN.tabs.render();
      RTN.on("remote:storage", handleRemote);
      RTN.on("storage:error", function () {
        RTN.toast("Storage is full — export a backup", {
          persist: true,
          action: "Export backup",
          onAction: function () { RTN.backup.exportZip(); }
        });
      });

      setTimeout(function () { RTN.images.gc(); }, 2500);

      if ("serviceWorker" in navigator && location.protocol !== "file:") {
        navigator.serviceWorker.register(new URL("sw.js", window.location.href).href).catch(function () { /* optional */ });
      }
    }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", RTN.app.boot);
  else RTN.app.boot();
})(window.RTN = window.RTN || {});
