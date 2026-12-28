/* Settings, export, versions, backup, confirmations, link and filter dialogs. */
(function (RTN) {
  "use strict";

  var backdrop = null;
  var dialog = null;

  function ensure() {
    backdrop = document.getElementById("dialog-backdrop");
    dialog = document.getElementById("dialog");
  }

  function clearEditorSelection() {
    var selection = window.getSelection();
    if (!selection || !selection.rangeCount) return;
    var node = selection.anchorNode;
    var editor = document.querySelector("#editor .ql-editor");
    if (editor && node && editor.contains(node)) selection.removeAllRanges();
  }

  function guardDialogSelection() {
    if (!backdrop || !backdrop.classList.contains("show")) return;
    clearEditorSelection();
  }

  function releaseEditorForDialog() {
    var quill = RTN.editor && RTN.editor.quill;
    if (!quill) return;
    var mod = quill.getModule("table-better");
    if (mod && mod.hideTools) mod.hideTools();
    quill.root.querySelectorAll(".ql-cell-selected, .ql-cell-focused, .ql-cell-selected-after").forEach(function (el) {
      el.classList.remove("ql-cell-selected", "ql-cell-focused", "ql-cell-selected-after");
    });
    quill.blur();
    clearEditorSelection();
  }

  function guardDialogFocus(e) {
    if (!backdrop || !backdrop.classList.contains("show")) return;
    var editor = document.querySelector("#editor .ql-editor");
    if (!editor || !e.target || !editor.contains(e.target)) return;
    var field = dialog.querySelector("input, select, textarea, button");
    if (field) field.focus();
  }

  function open(html, wide) {
    ensure();
    // A selected table cell can swallow typing even after focus moves into the dialog.
    releaseEditorForDialog();
    dialog.className = "dialog" + (wide ? " wide" : "");
    dialog.innerHTML = html;
    backdrop.classList.add("show");
    var closeBtn = dialog.querySelector("[data-close]");
    if (closeBtn) closeBtn.addEventListener("click", RTN.dialogs.close);
  }

  function aboutHtml() {
    return "<h3>About</h3>" +
      "<p>Rich Text Notepad is free and open source. Anyone can use, copy, and share it.</p>" +
      "<p>Notes, images, and settings stay in this browser. The app does not create an account, show ads, or send your writing to a server.</p>" +
      "<p>License: MIT. Copyright 2026 Rich Text Notepad contributors.</p>" +
      "<p class=\"muted\">Bundled libraries: Quill (BSD-3-Clause), quill-table-better (MIT), DOMPurify (Apache-2.0 or MPL-2.0), Dexie (Apache-2.0), Fuse.js (Apache-2.0), JSZip (MIT or GPL-3.0), Turndown and turndown-plugin-gfm (MIT), and docx (MIT). License texts are included with the project.</p>";
  }

  RTN.dialogs = {
    close: function () {
      ensure();
      backdrop.classList.remove("show");
      dialog.innerHTML = "";
    },

    confirm: function (opts) {
      open(
        "<h2>" + RTN.escapeHtml(opts.title || "Confirm") + "</h2>" +
        "<p>" + RTN.escapeHtml(opts.message || "") + "</p>" +
        "<div class=\"dialog-actions\">" +
        "<button class=\"btn\" data-close type=\"button\">Cancel</button>" +
        "<button class=\"btn " + (opts.danger ? "danger" : "primary") + "\" id=\"dlg-ok\" type=\"button\">" + RTN.escapeHtml(opts.ok || "OK") + "</button>" +
        "</div>"
      );
      document.getElementById("dlg-ok").onclick = function () {
        RTN.dialogs.close();
        if (opts.onOk) opts.onOk();
      };
    },

    prompt: function (opts) {
      open(
        "<h2>" + RTN.escapeHtml(opts.title || "") + "</h2>" +
        "<div class=\"field\"><label>" + RTN.escapeHtml(opts.label || "") + "</label>" +
        "<input id=\"dlg-input\" value=\"" + RTN.escapeHtml(opts.value || "") + "\"></div>" +
        "<div class=\"dialog-actions\"><button class=\"btn\" data-close type=\"button\">Cancel</button>" +
        "<button class=\"btn primary\" id=\"dlg-ok\" type=\"button\">Save</button></div>"
      );
      var input = document.getElementById("dlg-input");
      input.focus();
      input.select();
      setTimeout(function () {
        if (!document.getElementById("dlg-input")) return;
        input.focus();
        input.select();
      }, 0);
      document.getElementById("dlg-ok").onclick = function () {
        var value = input.value;
        RTN.dialogs.close();
        if (opts.onOk) opts.onOk(value);
      };
    },

    link: function () {
      var quill = RTN.editor.quill;
      var range = quill.getSelection(true);
      var existing = quill.getFormat(range).link || "";
      var text = range.length ? quill.getText(range.index, range.length) : "";
      open(
        "<h2>Link</h2>" +
        "<div class=\"field\"><label>Text</label><input id=\"link-text\" value=\"" + RTN.escapeHtml(text) + "\"></div>" +
        "<div class=\"field\"><label>URL</label><input id=\"link-url\" value=\"" + RTN.escapeHtml(existing) + "\" placeholder=\"https://\"></div>" +
        "<div class=\"dialog-actions\">" +
        (existing ? "<button class=\"btn danger\" id=\"link-remove\" type=\"button\">Remove</button>" : "") +
        "<button class=\"btn\" data-close type=\"button\">Cancel</button>" +
        "<button class=\"btn primary\" id=\"dlg-ok\" type=\"button\">Apply</button></div>"
      );
      document.getElementById("dlg-ok").onclick = function () {
        var url = document.getElementById("link-url").value.trim();
        var label = document.getElementById("link-text").value;
        if (!url) return;
        if (!/^https?:\/\//i.test(url) && !/^mailto:/i.test(url)) url = "https://" + url;
        if (range.length) {
          if (label && label !== text) {
            quill.deleteText(range.index, range.length, "user");
            quill.insertText(range.index, label, "link", url, "user");
          } else {
            quill.formatText(range.index, range.length, "link", url, "user");
          }
        } else {
          var insert = label || url;
          quill.insertText(range.index, insert, "link", url, "user");
          quill.setSelection(range.index + insert.length, 0, "silent");
        }
        RTN.dialogs.close();
      };
      var remove = document.getElementById("link-remove");
      if (remove) remove.onclick = function () {
        quill.format("link", false, "user");
        RTN.dialogs.close();
      };
    },

    exportMenu: function () {
      open(
        "<h2>Export note</h2>" +
        "<label class=\"muted\"><input type=\"checkbox\" id=\"exp-visible\"> Export visible rows only</label>" +
        "<div class=\"choice-row\" style=\"margin-top:10px\">" +
        "<button class=\"choice\" data-fmt=\"html\" type=\"button\">HTML</button>" +
        "<button class=\"choice\" data-fmt=\"pdf\" type=\"button\">PDF</button>" +
        "<button class=\"choice\" data-fmt=\"docx\" type=\"button\">Word</button>" +
        "<button class=\"choice\" data-fmt=\"md\" type=\"button\">Markdown</button>" +
        "<button class=\"choice\" data-fmt=\"txt\" type=\"button\">Plain text</button>" +
        "</div>" +
        "<div class=\"dialog-actions\" style=\"justify-content:flex-start\">" +
        "<button class=\"btn\" data-copy=\"rich\" type=\"button\">Copy rich text</button>" +
        "<button class=\"btn\" data-copy=\"markdown\" type=\"button\">Copy Markdown</button>" +
        "<button class=\"btn\" data-copy=\"plain\" type=\"button\">Copy plain text</button>" +
        "</div>" +
        "<div class=\"dialog-actions\"><button class=\"btn\" data-close type=\"button\">Close</button></div>"
      );
      dialog.querySelectorAll("[data-fmt]").forEach(function (btn) {
        btn.onclick = function () {
          var note = RTN.notes.current();
          RTN.autosave.flush();
          note = RTN.notes.current();
          var opts = { visibleOnly: document.getElementById("exp-visible").checked };
          var fmt = btn.getAttribute("data-fmt");
          var job = fmt === "html" ? RTN.exportApi.htmlFile(note, opts)
            : fmt === "pdf" ? RTN.exportApi.pdf(note, opts)
            : fmt === "docx" ? RTN.exportApi.docxFile(note, opts)
            : fmt === "md" ? RTN.exportApi.markdownFile(note, opts)
            : RTN.exportApi.textFile(note, opts);
          Promise.resolve(job).then(function () {
            if (fmt !== "pdf") RTN.toast("Exported " + fmt.toUpperCase());
            RTN.dialogs.close();
          }).catch(function (err) {
            console.error(err);
            RTN.toast("Export failed");
          });
        };
      });
      dialog.querySelectorAll("[data-copy]").forEach(function (btn) {
        btn.onclick = function () { RTN.clipboard.copyAs(btn.getAttribute("data-copy")); };
      });
    },

    about: function () {
      open(
        "<h2>About Rich Text Notepad</h2>" +
        aboutHtml().replace("<h3>About</h3>", "") +
        "<div class=\"dialog-actions\"><button class=\"btn primary\" data-close type=\"button\">Close</button></div>"
      );
    },

    settings: function () {
      var s = RTN.state.settings;
      open(
        "<h2>Settings</h2>" +
        "<div class=\"field\"><label>Theme</label><div class=\"choice-row\">" +
        choice("theme", "system", "System", s.theme) + choice("theme", "light", "Light", s.theme) + choice("theme", "dark", "Dark", s.theme) +
        "</div></div>" +
        "<div class=\"field\"><label>Accent color</label><div class=\"accent-row\" id=\"set-accent\"></div></div>" +
        "<div class=\"field\"><label>Navigation</label><div class=\"choice-row\">" +
        choice("navMode", "sidebar", "Sidebar", s.navMode) + choice("navMode", "tabs", "Tabs", s.navMode) +
        "</div></div>" +
        "<div class=\"field\"><label>Writing background</label><div class=\"choice-row\">" +
        choice("paper", "lined", "Lined", s.paper) + choice("paper", "plain", "Plain", s.paper) +
        "</div></div>" +
        "<div class=\"field\"><label>Margin line</label><div class=\"choice-row\">" +
        choice("marginLine", "on", "On", s.marginLine === false ? "off" : "on") +
        choice("marginLine", "off", "Off", s.marginLine === false ? "off" : "on") +
        "</div><p class=\"muted\">The margin line appears on lined paper, to the left of the writing.</p></div>" +
        "<div class=\"field\"><label>Content width</label><div class=\"choice-row\">" +
        choice("contentWidth", "centered", "Centered", s.contentWidth) + choice("contentWidth", "full", "Full width", s.contentWidth) +
        "</div></div>" +
        "<div class=\"field\"><label>Default font</label><select id=\"set-font-family\">" +
        "<option value=\"sans\"" + (s.fontFamily === "serif" || s.fontFamily === "mono" ? "" : " selected") + ">Sans</option>" +
        "<option value=\"serif\"" + (s.fontFamily === "serif" ? " selected" : "") + ">Serif</option>" +
        "<option value=\"mono\"" + (s.fontFamily === "mono" ? " selected" : "") + ">Monospace</option>" +
        "</select></div>" +
        "<div class=\"field\"><label>Editor font size</label><input id=\"set-font\" type=\"number\" min=\"13\" max=\"22\" value=\"" + s.fontSize + "\"></div>" +
        "<div class=\"field\"><label><input id=\"set-spell\" type=\"checkbox\" " + (s.spellcheck ? "checked" : "") + "> Spellcheck</label></div>" +
        "<div class=\"field\"><label>Version snapshot interval (minutes)</label><input id=\"set-ver\" type=\"number\" min=\"1\" max=\"60\" value=\"" + s.versionIntervalMin + "\"></div>" +
        "<div class=\"field\"><label>Trash retention (days, 0 = never)</label><input id=\"set-trash\" type=\"number\" min=\"0\" max=\"365\" value=\"" + s.trashRetentionDays + "\"></div>" +
        "<p class=\"muted\" id=\"storage-info\">Checking storage…</p>" +
        "<div class=\"dialog-actions\" style=\"justify-content:flex-start\">" +
        "<button class=\"btn\" id=\"set-backup\" type=\"button\">Export backup</button>" +
        "<button class=\"btn\" id=\"set-restore\" type=\"button\">Restore backup</button>" +
        "<button class=\"btn\" id=\"set-about\" type=\"button\">About</button>" +
        "</div>" +
        "<section class=\"about-block\" id=\"settings-about\">" + aboutHtml() + "</section>" +
        "<div class=\"dialog-actions\"><button class=\"btn primary\" id=\"dlg-ok\" type=\"button\">Done</button></div>",
        true
      );
      dialog.querySelectorAll("[data-setting]").forEach(function (btn) {
        btn.onclick = function () {
          var key = btn.getAttribute("data-setting");
          var value = btn.getAttribute("data-value");
          RTN.state.settings[key] = key === "marginLine" ? value === "on" : value;
          RTN.storage.saveSettings();
          RTN.theme.apply(RTN.state.settings.theme);
          RTN.layout.apply();
          RTN.dialogs.settings();
        };
      });
      var accentRow = document.getElementById("set-accent");
      Object.keys(RTN.theme.accents).forEach(function (name) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "accent-swatch" + ((s.accent || "blue") === name ? " active" : "");
        btn.setAttribute("data-accent", name);
        btn.setAttribute("aria-label", name.charAt(0).toUpperCase() + name.slice(1));
        btn.title = name.charAt(0).toUpperCase() + name.slice(1);
        btn.style.background = RTN.theme.accents[name].light.accent;
        btn.onclick = function () {
          RTN.state.settings.accent = name;
          RTN.storage.saveSettings();
          RTN.theme.applyAccent();
          RTN.dialogs.settings();
        };
        accentRow.appendChild(btn);
      });
      document.getElementById("set-backup").onclick = function () { RTN.backup.exportZip(); };
      document.getElementById("set-restore").onclick = function () { RTN.dialogs.close(); RTN.dialogs.restore(); };
      document.getElementById("set-about").onclick = function () { RTN.dialogs.about(); };
      document.getElementById("dlg-ok").onclick = function () {
        RTN.state.settings.fontFamily = document.getElementById("set-font-family").value || "sans";
        RTN.state.settings.fontSize = parseInt(document.getElementById("set-font").value, 10) || 16;
        RTN.state.settings.spellcheck = document.getElementById("set-spell").checked;
        RTN.state.settings.versionIntervalMin = parseInt(document.getElementById("set-ver").value, 10) || 5;
        RTN.state.settings.trashRetentionDays = parseInt(document.getElementById("set-trash").value, 10);
        if (isNaN(RTN.state.settings.trashRetentionDays)) RTN.state.settings.trashRetentionDays = 30;
        RTN.storage.saveSettings();
        RTN.layout.apply();
        RTN.editor.applySpellcheck();
        RTN.dialogs.close();
      };
      Promise.all([RTN.db.estimate(), RTN.db.persisted()]).then(function (pair) {
        var est = pair[0] || {};
        var used = est.usage ? (est.usage / 1048576).toFixed(1) + " MB" : "unknown";
        var quota = est.quota ? (est.quota / 1048576).toFixed(0) + " MB" : "unknown";
        var el = document.getElementById("storage-info");
        if (el) el.textContent = "Storage used: " + used + " of " + quota + ". Persistent: " + (pair[1] ? "yes" : "no") + ". Notes stay on this device; use a backup to move them.";
      });
    },

    restore: function () {
      open(
        "<h2>Restore backup</h2>" +
        "<p class=\"muted\">Choose a backup ZIP exported from Rich Text Notepad.</p>" +
        "<div class=\"field\"><input id=\"backup-file\" type=\"file\" accept=\".zip,application/zip\"></div>" +
        "<div id=\"backup-summary\" class=\"muted\"></div>" +
        "<div class=\"dialog-actions\">" +
        "<button class=\"btn\" data-close type=\"button\">Cancel</button>" +
        "<button class=\"btn\" id=\"restore-merge\" type=\"button\" disabled>Merge</button>" +
        "<button class=\"btn primary\" id=\"restore-replace\" type=\"button\" disabled>Replace all</button>" +
        "</div>"
      );
      var parsed = null;
      document.getElementById("backup-file").onchange = function (e) {
        var file = e.target.files[0];
        if (!file) return;
        RTN.backup.readZip(file).then(function (data) {
          parsed = data;
          var c = data.manifest.counts || {};
          document.getElementById("backup-summary").textContent =
            (c.notes || data.notes.length) + " notes, " + (c.folders || data.folders.length) + " folders, " +
            (c.images || data.imageIndex.length) + " images, " + (c.versions || data.versions.length) + " versions. Exported " +
            RTN.formatDateTime(data.manifest.exportedAt) + ".";
          document.getElementById("restore-merge").disabled = false;
          document.getElementById("restore-replace").disabled = false;
        }).catch(function (err) {
          document.getElementById("backup-summary").textContent = err.message || "Could not read backup";
        });
      };
      document.getElementById("restore-merge").onclick = function () {
        if (!parsed) return;
        RTN.dialogs.close();
        RTN.backup.restore(parsed, "merge").catch(function (err) { RTN.toast(err.message || "Restore failed"); });
      };
      document.getElementById("restore-replace").onclick = function () {
        if (!parsed) return;
        RTN.dialogs.confirm({
          title: "Replace all data?",
          message: "A safety backup will download first, then current notes will be replaced.",
          ok: "Replace",
          danger: true,
          onOk: function () {
            RTN.backup.restore(parsed, "replace").catch(function (err) { RTN.toast(err.message || "Restore failed"); });
          }
        });
      };
    },

    versions: function () {
      var note = RTN.notes.current();
      if (!note) return;
      var drawer = document.getElementById("version-drawer");
      drawer.classList.add("show");
      var body = document.getElementById("version-body");
      body.innerHTML = "<p class=\"muted\">Loading…</p>";
      RTN.versions.list(note.id).then(function (list) {
        if (!list.length) {
          body.innerHTML = "<p class=\"empty-state\">No versions yet. Snapshots are saved while you edit.</p>";
          return;
        }
        body.innerHTML = "";
        list.forEach(function (v) {
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "version-item";
          btn.innerHTML = "<strong>" + RTN.escapeHtml(RTN.formatDateTime(v.createdAt)) + "</strong><div class=\"muted\">" +
            RTN.escapeHtml(v.reason || "") + " · " + (v.wordCount || 0) + " words</div>";
          btn.onclick = function () {
            body.querySelectorAll(".version-item").forEach(function (el) { el.classList.remove("active"); });
            btn.classList.add("active");
            var preview = document.getElementById("version-preview");
            preview.innerHTML = RTN.sanitize.clean(v.html || "");
            RTN.images.resolveIn(preview);
            document.getElementById("version-restore").onclick = function () {
              RTN.versions.restore(v.id).then(function () { drawer.classList.remove("show"); });
            };
            document.getElementById("version-restore-new").onclick = function () {
              RTN.versions.restoreAsNew(v);
              drawer.classList.remove("show");
            };
          };
          body.appendChild(btn);
        });
        body.firstChild.click();
      });
    },

    tags: function (noteId) {
      var note = RTN.state.notes.get(noteId);
      if (!note) return;
      open(
        "<h2>Tags</h2>" +
        "<div class=\"field\"><label>Comma-separated tags</label><input id=\"tag-input\" value=\"" + RTN.escapeHtml((note.tags || []).join(", ")) + "\"></div>" +
        "<div class=\"dialog-actions\"><button class=\"btn\" data-close type=\"button\">Cancel</button>" +
        "<button class=\"btn primary\" id=\"dlg-ok\" type=\"button\">Save</button></div>"
      );
      document.getElementById("dlg-ok").onclick = function () {
        var tags = document.getElementById("tag-input").value.split(",").map(function (s) { return s.trim(); }).filter(Boolean);
        RTN.notes.setTags(noteId, tags);
        RTN.dialogs.close();
      };
    },

    move: function (noteId) {
      var options = "<option value=\"\">All notes</option>" + RTN.state.folders.map(function (f) {
        return "<option value=\"" + RTN.escapeHtml(f.id) + "\">" + RTN.escapeHtml(f.name) + "</option>";
      }).join("");
      open(
        "<h2>Move to folder</h2><div class=\"field\"><select id=\"move-folder\">" + options + "</select></div>" +
        "<div class=\"dialog-actions\"><button class=\"btn\" data-close type=\"button\">Cancel</button>" +
        "<button class=\"btn primary\" id=\"dlg-ok\" type=\"button\">Move</button></div>"
      );
      var note = RTN.state.notes.get(noteId);
      if (note && note.folderId) document.getElementById("move-folder").value = note.folderId;
      document.getElementById("dlg-ok").onclick = function () {
        RTN.notes.move(noteId, document.getElementById("move-folder").value || null);
        RTN.dialogs.close();
      };
    },

    filterTable: function (opts) {
      var values = Object.keys(opts.values).sort();
      var checks = values.map(function (v) {
        return "<label style=\"display:flex;gap:6px;align-items:center;margin:3px 0\"><input type=\"checkbox\" data-val=\"" +
          RTN.escapeHtml(v) + "\" checked> " + RTN.escapeHtml(v) + " <span class=\"muted\">(" + opts.values[v] + ")</span></label>";
      }).join("");
      open(
        "<h2>Filter column</h2>" +
        "<div class=\"field\"><label>Contains</label><input id=\"filter-contains\" placeholder=\"Optional text\"></div>" +
        "<div style=\"max-height:240px;overflow:auto\">" + checks + "</div>" +
        "<div class=\"dialog-actions\">" +
        "<button class=\"btn\" id=\"filter-clear\" type=\"button\">Clear filter</button>" +
        "<button class=\"btn\" data-close type=\"button\">Cancel</button>" +
        "<button class=\"btn primary\" id=\"dlg-ok\" type=\"button\">Apply</button></div>"
      );
      document.getElementById("dlg-ok").onclick = function () {
        var selected = {};
        dialog.querySelectorAll("[data-val]").forEach(function (box) {
          if (box.checked) selected[box.getAttribute("data-val")] = true;
        });
        var contains = document.getElementById("filter-contains").value;
        RTN.dialogs.close();
        opts.onApply(selected, contains);
      };
      document.getElementById("filter-clear").onclick = function () {
        RTN.dialogs.close();
        opts.onClear();
      };
    },

    pickColor: function (cb) {
      var colors = ["#FFC000", "#DDEBF7", "#C6EFCE", "#F8CBAD", "#F4B183", "#FFFFFF", "#000000", "#5AA2FF", "#F87171", "#4ADE80", "#FBBF24", "#E4E6EA"];
      open(
        "<h2>Fill color</h2><div class=\"color-grid\" id=\"fill-grid\"></div>" +
        "<div class=\"field\"><label>Custom</label><input id=\"fill-custom\" type=\"color\" value=\"#FFC000\"></div>" +
        "<div class=\"dialog-actions\"><button class=\"btn\" data-close type=\"button\">Cancel</button>" +
        "<button class=\"btn primary\" id=\"dlg-ok\" type=\"button\">Apply</button></div>"
      );
      var grid = document.getElementById("fill-grid");
      colors.forEach(function (c) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "color-swatch";
        b.style.background = c;
        b.onclick = function () { document.getElementById("fill-custom").value = c.length === 7 ? c : "#FFC000"; };
        grid.appendChild(b);
      });
      document.getElementById("dlg-ok").onclick = function () {
        var color = document.getElementById("fill-custom").value;
        RTN.dialogs.close();
        cb(color);
      };
    },

    tableGrid: function (anchor) {
      RTN.menus.close();
      var menu = document.createElement("div");
      menu.className = "menu";
      menu.style.position = "fixed";
      var label = document.createElement("div");
      label.className = "menu-label";
      label.textContent = "Insert table";
      var grid = document.createElement("div");
      grid.className = "grid-picker";
      var size = document.createElement("div");
      size.className = "muted";
      size.style.padding = "0 8px 8px";
      size.textContent = "1 × 1";
      for (var r = 1; r <= 8; r++) {
        for (var c = 1; c <= 8; c++) {
          (function (rows, cols) {
            var cell = document.createElement("span");
            cell.addEventListener("mouseenter", function () {
              grid.querySelectorAll("span").forEach(function (s, i) {
                var rr = Math.floor(i / 8) + 1;
                var cc = (i % 8) + 1;
                s.classList.toggle("on", rr <= rows && cc <= cols);
              });
              size.textContent = rows + " × " + cols;
            });
            cell.addEventListener("click", function () {
              menu.remove();
              var mod = RTN.editor.quill.getModule("table-better");
              RTN.editor.quill.focus();
              mod.insertTable(rows, cols);
            });
            grid.appendChild(cell);
          })(r, c);
        }
      }
      menu.appendChild(label);
      menu.appendChild(grid);
      menu.appendChild(size);
      document.body.appendChild(menu);
      var rect = anchor.getBoundingClientRect();
      menu.style.left = rect.left + "px";
      menu.style.top = rect.bottom + 4 + "px";
      setTimeout(function () {
        document.addEventListener("mousedown", function closer(e) {
          if (!menu.contains(e.target)) {
            menu.remove();
            document.removeEventListener("mousedown", closer, true);
          }
        }, true);
      }, 0);
    }
  };

  function choice(key, value, label, current) {
    return "<button class=\"choice" + (current === value ? " active" : "") + "\" type=\"button\" data-setting=\"" + key + "\" data-value=\"" + value + "\">" + label + "</button>";
  }

  document.addEventListener("selectionchange", guardDialogSelection);
  document.addEventListener("focusin", guardDialogFocus);

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      RTN.dialogs.close();
      RTN.menus.close();
    }
  });
})(window.RTN = window.RTN || {});
