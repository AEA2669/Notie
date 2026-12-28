/* Optional app-shell cache for offline reloads on http(s). */
const CACHE = "rtn-shell-v8";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/tokens.css",
  "./css/layout.css",
  "./css/components.css",
  "./css/editor.css",
  "./css/print.css",
  "./assets/vendor/quill/quill.js",
  "./assets/vendor/quill/quill.snow.css",
  "./assets/vendor/quill-table-better/quill-table-better.js",
  "./assets/vendor/quill-table-better/quill-table-better.css",
  "./assets/vendor/dompurify/purify.min.js",
  "./assets/vendor/dexie/dexie.min.js",
  "./assets/vendor/fuse/fuse.min.js",
  "./assets/vendor/jszip/jszip.min.js",
  "./assets/vendor/turndown/turndown.js",
  "./assets/vendor/turndown/turndown-plugin-gfm.js",
  "./assets/vendor/docx/index.iife.js",
  "./js/icons.js",
  "./js/state.js",
  "./js/storage.js",
  "./js/db.js",
  "./js/theme.js",
  "./js/sanitize.js",
  "./js/images.js",
  "./js/blocks.js",
  "./js/editor.js",
  "./js/clipboard.js",
  "./js/tableTools.js",
  "./js/notes.js",
  "./js/folders.js",
  "./js/tags.js",
  "./js/search.js",
  "./js/trash.js",
  "./js/versions.js",
  "./js/autosave.js",
  "./js/export.js",
  "./js/backup.js",
  "./js/menus.js",
  "./js/ui/toasts.js",
  "./js/ui/statusbar.js",
  "./js/ui/dialogs.js",
  "./js/ui/sidebar.js",
  "./js/ui/tabs.js",
  "./js/toolbar.js",
  "./js/layout.js",
  "./js/shortcuts.js",
  "./js/app.js",
  "./assets/icons-app/favicon.svg"
];

self.addEventListener("install", function (event) {
  event.waitUntil(caches.open(CACHE).then(function (cache) { return cache.addAll(ASSETS); }));
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then(function (cached) {
      return cached || fetch(event.request).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put(event.request, copy); });
        return res;
      }).catch(function () { return cached; });
    })
  );
});
