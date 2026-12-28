/* Dexie IndexedDB: images and version snapshots. */
(function (RTN) {
  "use strict";

  var db = new Dexie("rtn_db");
  db.version(1).stores({
    images: "id, createdAt",
    versions: "id, noteId, createdAt"
  });

  var channel = null;
  try { channel = new BroadcastChannel("rtn"); } catch (err) { channel = null; }

  function notify(type, payload) {
    if (channel) channel.postMessage({ type: type, payload: payload || {} });
  }

  if (channel) {
    channel.onmessage = function (ev) {
      RTN.emit("remote:idb", ev.data || {});
    };
  }

  RTN.db = {
    ready: db.open(),

    putImage: function (record) {
      return db.images.put(record).then(function () {
        notify("image", { id: record.id });
        return record;
      });
    },

    getImage: function (id) { return db.images.get(id); },

    getAllImages: function () { return db.images.toArray(); },

    deleteImage: function (id) {
      return db.images.delete(id).then(function () { notify("image", { id: id, deleted: true }); });
    },

    putVersion: function (record) {
      return db.versions.put(record).then(function () {
        notify("version", { id: record.id, noteId: record.noteId });
        return record;
      });
    },

    versionsFor: function (noteId) {
      return db.versions.where("noteId").equals(noteId).reverse().sortBy("createdAt").then(function (rows) {
        return rows.sort(function (a, b) { return b.createdAt - a.createdAt; });
      });
    },

    getAllVersions: function () { return db.versions.toArray(); },

    deleteVersion: function (id) { return db.versions.delete(id); },

    deleteVersionsFor: function (noteId) {
      return db.versions.where("noteId").equals(noteId).delete();
    },

    clearAll: function () {
      return Promise.all([db.images.clear(), db.versions.clear()]);
    },

    estimate: function () {
      if (navigator.storage && navigator.storage.estimate) return navigator.storage.estimate();
      return Promise.resolve({ usage: 0, quota: 0 });
    },

    persist: function () {
      if (navigator.storage && navigator.storage.persist) return navigator.storage.persist();
      return Promise.resolve(false);
    },

    persisted: function () {
      if (navigator.storage && navigator.storage.persisted) return navigator.storage.persisted();
      return Promise.resolve(false);
    }
  };
})(window.RTN = window.RTN || {});
