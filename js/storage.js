/* localStorage persistence, quota handling, migrations, cross-tab sync. */
(function (RTN) {
  "use strict";

  var PREFIX = "rtn.";
  var SCHEMA = 1;

  function key(name) { return PREFIX + name; }

  function readJSON(name, fallback) {
    try {
      var raw = localStorage.getItem(key(name));
      if (raw == null) return fallback;
      return JSON.parse(raw);
    } catch (err) {
      console.warn("Failed to read", name, err);
      return fallback;
    }
  }

  function writeJSON(name, value) {
    try {
      localStorage.setItem(key(name), JSON.stringify(value));
      return true;
    } catch (err) {
      if (isQuota(err)) {
        RTN.state.ui.saveStatus = "error";
        RTN.emit("storage:error", { error: err, key: name });
        return false;
      }
      throw err;
    }
  }

  function isQuota(err) {
    return err && (err.name === "QuotaExceededError" || err.name === "NS_ERROR_DOM_QUOTA_REACHED" || err.code === 22 || err.code === 1014);
  }

  RTN.storage = {
    loadAll: function () {
      migrate();
      var index = readJSON("notes.index", []);
      RTN.state.notes = new Map();
      index.forEach(function (id) {
        var note = readJSON("note." + id, null);
        if (note && note.id) RTN.state.notes.set(note.id, note);
      });
      RTN.state.folders = readJSON("folders", []);
      RTN.state.tags = readJSON("tags", []);
      RTN.state.trash = readJSON("trash", []);
      var savedSettings = readJSON("settings", null);
      var hadStoredData = index.length > 0 || RTN.state.trash.length > 0 || !!savedSettings;
      RTN.state.settings = Object.assign(RTN.defaultSettings(), savedSettings || {});
      // Older installs opened in dark mode before a theme was saved. Keep that look.
      if (hadStoredData && (!savedSettings || !savedSettings.theme)) RTN.state.settings.theme = "dark";
      if (!RTN.state.settings.accent) RTN.state.settings.accent = "blue";
      if (!RTN.state.settings.fontFamily) RTN.state.settings.fontFamily = "sans";
      if (RTN.state.settings.marginLine == null) RTN.state.settings.marginLine = true;
      // Save defaults on the first visit so a later reload does not look like an older install.
      if (!savedSettings) writeJSON("settings", RTN.state.settings);
      RTN.state.session = readJSON("session", {
        activeNoteId: null,
        openTabs: [],
        sidebarOpen: true
      });
    },

    saveNote: function (note) {
      var ok = writeJSON("note." + note.id, note);
      if (!ok) return false;
      var index = readJSON("notes.index", []);
      if (index.indexOf(note.id) === -1) {
        index.push(note.id);
        if (!writeJSON("notes.index", index)) return false;
      }
      return true;
    },

    deleteNoteKey: function (id) {
      try { localStorage.removeItem(key("note." + id)); } catch (err) { /* ignore */ }
      var index = readJSON("notes.index", []).filter(function (x) { return x !== id; });
      return writeJSON("notes.index", index);
    },

    saveFolders: function () { return writeJSON("folders", RTN.state.folders); },
    saveTags: function () { return writeJSON("tags", RTN.state.tags); },
    saveTrash: function () { return writeJSON("trash", RTN.state.trash); },
    saveSettings: function () { return writeJSON("settings", RTN.state.settings); },
    saveSession: function () {
      return writeJSON("session", {
        activeNoteId: RTN.state.ui.activeNoteId,
        openTabs: RTN.state.ui.openTabs,
        sidebarOpen: RTN.state.ui.sidebarOpen
      });
    },

    replaceAll: function (payload) {
      // payload: notes[], folders, tags, trash, settings
      var oldIndex = readJSON("notes.index", []);
      oldIndex.forEach(function (id) {
        try { localStorage.removeItem(key("note." + id)); } catch (err) { /* ignore */ }
      });
      var index = [];
      (payload.notes || []).forEach(function (note) {
        if (!writeJSON("note." + note.id, note)) throw new Error("quota");
        index.push(note.id);
      });
      if (!writeJSON("notes.index", index)) throw new Error("quota");
      if (!writeJSON("folders", payload.folders || [])) throw new Error("quota");
      if (!writeJSON("tags", payload.tags || [])) throw new Error("quota");
      if (!writeJSON("trash", payload.trash || [])) throw new Error("quota");
      if (payload.settings) writeJSON("settings", payload.settings);
      writeJSON("schemaVersion", SCHEMA);
    },

    rawDump: function () {
      var dump = {};
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(PREFIX) === 0) dump[k] = localStorage.getItem(k);
      }
      return dump;
    }
  };

  function migrate() {
    var version = readJSON("schemaVersion", 0);
    if (version === SCHEMA) return;
    try {
      localStorage.setItem(key("backup." + Date.now()), JSON.stringify(RTN.storage.rawDump()));
      // keep only the latest safety copy
      var backups = [];
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(PREFIX + "backup.") === 0) backups.push(k);
      }
      backups.sort();
      while (backups.length > 1) localStorage.removeItem(backups.shift());
    } catch (err) { /* ignore backup failure */ }
    if (!version) {
      writeJSON("schemaVersion", SCHEMA);
    }
  }

  window.addEventListener("storage", function (e) {
    if (!e.key || e.key.indexOf(PREFIX) !== 0) return;
    RTN.emit("remote:storage", { key: e.key, newValue: e.newValue });
  });
})(window.RTN = window.RTN || {});
