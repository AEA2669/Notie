/* Image ingest, IndexedDB storage, object URL cache, garbage collection. */
(function (RTN) {
  "use strict";

  var urlCache = {};
  var MAX_SIDE = 2000;

  function blobToDataUrl(blob) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(reader.result); };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = reject;
      img.src = src;
    });
  }

  function canvasBlob(canvas, mime, quality) {
    return new Promise(function (resolve) {
      canvas.toBlob(function (blob) { resolve(blob); }, mime, quality);
    });
  }

  RTN.images = {
    ingestFile: function (file) {
      if (!file) return Promise.reject(new Error("No file"));
      var mime = file.type || "image/png";
      if (mime === "image/svg+xml") {
        return file.text().then(function (text) {
          var clean = RTN.sanitize.cleanSvg(text);
          var blob = new Blob([clean], { type: "image/svg+xml" });
          return RTN.images.storeBlob(blob, file.name || "image.svg", 0, 0);
        });
      }
      if (mime === "image/gif") {
        return RTN.images.storeBlob(file, file.name || "image.gif", 0, 0);
      }
      if (!/^image\//.test(mime)) return Promise.reject(new Error("Not an image"));
      return blobToDataUrl(file).then(function (dataUrl) {
        return loadImage(dataUrl).then(function (img) {
          var w = img.naturalWidth || img.width;
          var h = img.naturalHeight || img.height;
          var scale = Math.min(1, MAX_SIDE / Math.max(w, h));
          if (scale === 1 && file.size < 900000) {
            return RTN.images.storeBlob(file, file.name || "image", w, h);
          }
          var canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(w * scale));
          canvas.height = Math.max(1, Math.round(h * scale));
          var ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          var outMime = mime === "image/png" ? "image/png" : "image/jpeg";
          return canvasBlob(canvas, outMime, 0.86).then(function (blob) {
            return RTN.images.storeBlob(blob || file, file.name || "image", canvas.width, canvas.height);
          });
        });
      });
    },

    ingestDataUrl: function (dataUrl, name) {
      return fetch(dataUrl).then(function (res) { return res.blob(); }).then(function (blob) {
        var file = new File([blob], name || "pasted-image", { type: blob.type || "image/png" });
        return RTN.images.ingestFile(file);
      });
    },

    storeBlob: function (blob, name, width, height) {
      var id = RTN.uid("img");
      var record = {
        id: id,
        blob: blob,
        mime: blob.type || "image/png",
        width: width || 0,
        height: height || 0,
        size: blob.size || 0,
        createdAt: Date.now(),
        name: name || "image"
      };
      return RTN.db.putImage(record).then(function () { return record; });
    },

    urlFor: function (id) {
      if (urlCache[id]) return Promise.resolve(urlCache[id]);
      return RTN.db.getImage(id).then(function (rec) {
        if (!rec || !rec.blob) return "";
        var url = URL.createObjectURL(rec.blob);
        urlCache[id] = url;
        return url;
      });
    },

    dataUrlFor: function (id) {
      return RTN.db.getImage(id).then(function (rec) {
        if (!rec || !rec.blob) return "";
        return blobToDataUrl(rec.blob);
      });
    },

    resolveIn: function (root) {
      var imgs = Array.prototype.slice.call((root || document).querySelectorAll("img[data-img-id]"));
      return Promise.all(imgs.map(function (img) {
        var id = img.getAttribute("data-img-id");
        return RTN.images.urlFor(id).then(function (url) {
          if (url) img.setAttribute("src", url);
        });
      }));
    },

    revokeAll: function () {
      Object.keys(urlCache).forEach(function (id) {
        try { URL.revokeObjectURL(urlCache[id]); } catch (err) { /* ignore */ }
      });
      urlCache = {};
    },

    collectIds: function (html) {
      var ids = [];
      var re = /data-img-id=["']([^"']+)["']/g;
      var m;
      while ((m = re.exec(html || ""))) {
        if (ids.indexOf(m[1]) === -1) ids.push(m[1]);
      }
      return ids;
    },

    referencedIds: function () {
      var ids = {};
      RTN.state.notes.forEach(function (note) {
        (note.imageIds || RTN.images.collectIds(note.html)).forEach(function (id) { ids[id] = true; });
      });
      (RTN.state.trash || []).forEach(function (note) {
        (note.imageIds || RTN.images.collectIds(note.html)).forEach(function (id) { ids[id] = true; });
      });
      return RTN.db.getAllVersions().then(function (versions) {
        versions.forEach(function (v) {
          RTN.images.collectIds(v.html).forEach(function (id) { ids[id] = true; });
        });
        return ids;
      });
    },

    gc: function () {
      var cutoff = Date.now() - 24 * 60 * 60 * 1000;
      return RTN.images.referencedIds().then(function (used) {
        return RTN.db.getAllImages().then(function (images) {
          var jobs = images.filter(function (img) {
            return !used[img.id] && img.createdAt < cutoff;
          }).map(function (img) { return RTN.db.deleteImage(img.id); });
          return Promise.all(jobs);
        });
      });
    },

    extractDataImages: function (html) {
      var doc = new DOMParser().parseFromString(html || "", "text/html");
      var imgs = Array.prototype.slice.call(doc.querySelectorAll("img"));
      var jobs = imgs.map(function (img) {
        var src = img.getAttribute("src") || "";
        if (img.getAttribute("data-img-id")) return Promise.resolve();
        if (src.indexOf("data:image/") === 0) {
          return RTN.images.ingestDataUrl(src, img.getAttribute("alt") || "image").then(function (rec) {
            img.setAttribute("data-img-id", rec.id);
            img.removeAttribute("src");
          });
        }
        return Promise.resolve();
      });
      return Promise.all(jobs).then(function () { return doc.body.innerHTML; });
    }
  };
})(window.RTN = window.RTN || {});
