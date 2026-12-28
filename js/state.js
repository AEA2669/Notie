/* Central store with a tiny pub/sub bus. */
(function (RTN) {
  "use strict";

  var listeners = {};

  RTN.state = {
    notes: new Map(),
    folders: [],
    tags: [],
    trash: [],
    settings: {},
    ui: {
      activeNoteId: null,
      openTabs: [],
      selectedFolderId: "all",
      selectedTag: null,
      searchQuery: "",
      sidebarOpen: true,
      saveStatus: "saved",
      savedAt: null,
      dirty: false,
      zoom: 1
    }
  };

  RTN.on = function (event, fn) {
    (listeners[event] || (listeners[event] = [])).push(fn);
    return function () {
      listeners[event] = (listeners[event] || []).filter(function (f) { return f !== fn; });
    };
  };

  RTN.emit = function (event, payload) {
    (listeners[event] || []).forEach(function (fn) {
      try { fn(payload); } catch (err) { console.error(err); }
    });
  };

  RTN.uid = function (prefix) {
    return (prefix || "id") + "_" + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  };

  RTN.now = function () { return Date.now(); };

  RTN.clone = function (obj) {
    return JSON.parse(JSON.stringify(obj));
  };

  RTN.defaultSettings = function () {
    return {
      theme: "system",
      accent: "blue",
      navMode: "sidebar",
      paper: "lined",
      marginLine: true,
      sidebarWidth: 280,
      contentWidth: "centered",
      fontFamily: "sans",
      fontSize: 16,
      spellcheck: true,
      versionIntervalMin: 5,
      trashRetentionDays: 30,
      tabSize: 4
    };
  };

  RTN.escapeHtml = function (str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  };

  RTN.formatDate = function (ts) {
    if (!ts) return "";
    var d = new Date(ts);
    var now = new Date();
    var sameDay = d.toDateString() === now.toDateString();
    var yest = new Date(now.getTime() - 86400000);
    var time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    if (sameDay) return time;
    if (d.toDateString() === yest.toDateString()) return "Yesterday";
    var opts = { month: "short", day: "numeric" };
    if (d.getFullYear() !== now.getFullYear()) opts.year = "numeric";
    return d.toLocaleDateString([], opts);
  };

  RTN.formatDateTime = function (ts) {
    if (!ts) return "";
    return new Date(ts).toLocaleString([], {
      month: "short", day: "numeric", year: "numeric",
      hour: "numeric", minute: "2-digit"
    });
  };

  RTN.safeFilename = function (title) {
    var base = String(title || "Untitled").replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim();
    if (!base) base = "Untitled";
    var d = new Date();
    var stamp = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    return base.slice(0, 80) + "-" + stamp;
  };

  RTN.downloadBlob = function (blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  };

  RTN.countWords = function (text) {
    var t = String(text || "").trim();
    if (!t) return 0;
    return t.split(/\s+/).length;
  };
})(window.RTN = window.RTN || {});
