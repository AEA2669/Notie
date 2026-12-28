/* Full backup ZIP export and restore (replace or merge). */
(function (RTN) {
  "use strict";

  function stamp() {
    var d = new Date();
    function p(n) { return String(n).padStart(2, "0"); }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + "-" + p(d.getHours()) + p(d.getMinutes());
  }

  function notesArray() {
    var list = [];
    RTN.state.notes.forEach(function (n) { list.push(n); });
    return list;
  }

  RTN.backup = {
    exportZip: function () {
      RTN.autosave.flush();
      var zip = new JSZip();
      return Promise.all([RTN.db.getAllImages(), RTN.db.getAllVersions()]).then(function (pair) {
        var images = pair[0];
        var versions = pair[1];
        var manifest = {
          app: "rich-text-notepad",
          backupVersion: 1,
          schemaVersion: 1,
          exportedAt: Date.now(),
          counts: {
            notes: RTN.state.notes.size,
            folders: RTN.state.folders.length,
            tags: RTN.state.tags.length,
            trash: RTN.state.trash.length,
            images: images.length,
            versions: versions.length
          }
        };
        zip.file("manifest.json", JSON.stringify(manifest, null, 2));
        zip.file("notes.json", JSON.stringify(notesArray(), null, 2));
        zip.file("trash.json", JSON.stringify(RTN.state.trash, null, 2));
        zip.file("folders.json", JSON.stringify(RTN.state.folders, null, 2));
        zip.file("tags.json", JSON.stringify(RTN.state.tags, null, 2));
        zip.file("settings.json", JSON.stringify(RTN.state.settings, null, 2));
        zip.file("versions.json", JSON.stringify(versions.map(function (v) {
          return {
            id: v.id, noteId: v.noteId, title: v.title, html: v.html, text: v.text,
            createdAt: v.createdAt, reason: v.reason, wordCount: v.wordCount
          };
        }), null, 2));
        var index = [];
        var folder = zip.folder("images");
        images.forEach(function (img) {
          var ext = ((img.mime || "image/png").split("/")[1] || "png").replace("jpeg", "jpg").replace("svg+xml", "svg");
          var name = img.id + "." + ext;
          folder.file(name, img.blob);
          index.push({ id: img.id, file: name, mime: img.mime, name: img.name, size: img.size, width: img.width, height: img.height, createdAt: img.createdAt });
        });
        folder.file("index.json", JSON.stringify(index, null, 2));
        return zip.generateAsync({ type: "blob" });
      }).then(function (blob) {
        RTN.downloadBlob(blob, "rich-text-notepad-backup-" + stamp() + ".zip");
        RTN.toast("Backup exported");
        return blob;
      });
    },

    readZip: function (file) {
      return JSZip.loadAsync(file).then(function (zip) {
        var manifestFile = zip.file("manifest.json");
        if (!manifestFile) throw new Error("Not a Rich Text Notepad backup");
        return manifestFile.async("string").then(function (text) {
          var manifest = JSON.parse(text);
          if (manifest.app !== "rich-text-notepad" || manifest.backupVersion !== 1) {
            throw new Error("Unsupported backup");
          }
          function read(name, fallback) {
            var f = zip.file(name);
            if (!f) return Promise.resolve(fallback);
            return f.async("string").then(function (s) { return JSON.parse(s); });
          }
          return Promise.all([
            read("notes.json", []),
            read("trash.json", []),
            read("folders.json", []),
            read("tags.json", []),
            read("settings.json", null),
            read("versions.json", []),
            read("images/index.json", [])
          ]).then(function (parts) {
            return {
              zip: zip,
              manifest: manifest,
              notes: parts[0],
              trash: parts[1],
              folders: parts[2],
              tags: parts[3],
              settings: parts[4],
              versions: parts[5],
              imageIndex: parts[6]
            };
          });
        });
      });
    },

    restore: function (parsed, mode) {
      var safety = mode === "replace" ? RTN.backup.exportZip() : Promise.resolve();
      return safety.then(function () {
        return RTN.backup.writeImages(parsed);
      }).then(function () {
        return RTN.backup.writeVersions(parsed, mode);
      }).then(function () {
        if (mode === "replace") {
          RTN.storage.replaceAll({
            notes: parsed.notes,
            folders: parsed.folders,
            tags: parsed.tags,
            trash: parsed.trash,
            settings: parsed.settings || RTN.state.settings
          });
        } else {
          RTN.backup.mergeLocal(parsed);
        }
        RTN.storage.loadAll();
        RTN.search.rebuild();
        RTN.theme.apply(RTN.state.settings.theme);
        RTN.layout.apply();
        var first = parsed.notes[0] && parsed.notes[0].id;
        if (first && RTN.state.notes.get(first)) RTN.notes.open(first);
        else if (RTN.state.notes.size) RTN.notes.open(RTN.state.notes.keys().next().value);
        else RTN.notes.create();
        RTN.toast(mode === "replace" ? "Backup restored" : "Backup merged");
      });
    },

    writeImages: function (parsed) {
      var jobs = (parsed.imageIndex || []).map(function (meta) {
        var file = parsed.zip.file("images/" + meta.file);
        if (!file) return Promise.resolve();
        return file.async("blob").then(function (blob) {
          return RTN.db.putImage({
            id: meta.id,
            blob: blob,
            mime: meta.mime || blob.type,
            width: meta.width || 0,
            height: meta.height || 0,
            size: meta.size || blob.size,
            createdAt: meta.createdAt || Date.now(),
            name: meta.name || meta.file
          });
        });
      });
      return Promise.all(jobs);
    },

    writeVersions: function (parsed, mode) {
      var jobs = [];
      if (mode === "replace") {
        jobs.push(RTN.db.getAllVersions().then(function (all) {
          return Promise.all(all.map(function (v) { return RTN.db.deleteVersion(v.id); }));
        }));
      }
      return Promise.all(jobs).then(function () {
        return Promise.all((parsed.versions || []).map(function (v) { return RTN.db.putVersion(v); }));
      });
    },

    mergeLocal: function (parsed) {
      (parsed.folders || []).forEach(function (folder) {
        if (!RTN.folders.get(folder.id)) RTN.state.folders.push(folder);
      });
      RTN.storage.saveFolders();
      (parsed.tags || []).forEach(function (tag) { RTN.tags.ensure(tag.name); });
      (parsed.notes || []).forEach(function (incoming) {
        var existing = RTN.state.notes.get(incoming.id);
        if (!existing) {
          RTN.state.notes.set(incoming.id, incoming);
          RTN.storage.saveNote(incoming);
          return;
        }
        if ((incoming.updatedAt || 0) > (existing.updatedAt || 0)) {
          var older = RTN.clone(existing);
          older.id = RTN.uid("n");
          older.title = (RTN.notes.displayTitle(existing) || "Untitled") + " (backup)";
          RTN.state.notes.set(older.id, older);
          RTN.storage.saveNote(older);
          RTN.state.notes.set(incoming.id, incoming);
          RTN.storage.saveNote(incoming);
        } else if ((incoming.updatedAt || 0) < (existing.updatedAt || 0)) {
          var copy = RTN.clone(incoming);
          copy.id = RTN.uid("n");
          copy.title = (RTN.notes.displayTitle(incoming) || "Untitled") + " (backup)";
          RTN.state.notes.set(copy.id, copy);
          RTN.storage.saveNote(copy);
        }
      });
      (parsed.trash || []).forEach(function (note) {
        var exists = RTN.state.trash.some(function (t) { return t.id === note.id; });
        if (!exists && !RTN.state.notes.get(note.id)) RTN.state.trash.push(note);
      });
      RTN.storage.saveTrash();
    }
  };
})(window.RTN = window.RTN || {});
