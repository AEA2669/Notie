/* Quill setup, load/save note HTML, image resize, find helpers. */
(function (RTN) {
  "use strict";

  var quill = null;
  var loading = false;
  var selectedImg = null;

  function tableModule() {
    return quill ? quill.getModule("table-better") : null;
  }

  function stripRuntime(root) {
    var clone = root.cloneNode(true);
    Array.prototype.forEach.call(clone.querySelectorAll("temporary, .ql-table-temporary, .ql-table-menus-container, .ql-operate-line-container, .ql-table-select-container, .ql-tooltip"), function (el) {
      el.remove();
    });
    Array.prototype.forEach.call(clone.querySelectorAll(".ql-cell-selected, .ql-cell-focused, .ql-cell-selected-after"), function (el) {
      el.classList.remove("ql-cell-selected", "ql-cell-focused", "ql-cell-selected-after");
    });
    Array.prototype.forEach.call(clone.querySelectorAll("tr.rtn-row-filtered"), function (el) {
      el.classList.remove("rtn-row-filtered");
    });
    Array.prototype.forEach.call(clone.querySelectorAll("img"), function (img) {
      if (img.getAttribute("data-img-id")) img.removeAttribute("src");
      else if ((img.getAttribute("src") || "").indexOf("blob:") === 0) img.removeAttribute("src");
    });
    Array.prototype.forEach.call(clone.querySelectorAll(".rtn-find"), function (el) {
      var parent = el.parentNode;
      while (el.firstChild) parent.insertBefore(el.firstChild, el);
      parent.removeChild(el);
    });
    Array.prototype.forEach.call(clone.querySelectorAll("[contenteditable]"), function (el) {
      if (el !== clone) el.removeAttribute("contenteditable");
    });
    return clone.innerHTML;
  }

  RTN.editor = {
    get quill() { return quill; },
    isLoading: function () { return loading; },

    init: function () {
      RTN.blocks.register();
      QuillTableBetter.register();
      Quill.register({ "modules/table-better": QuillTableBetter }, true);

      quill = new Quill("#editor", {
        theme: "snow",
        placeholder: "Start writing…",
        modules: {
          table: false,
          toolbar: "#quill-toolbar-sink",
          "table-better": {
            language: "en_US",
            menus: ["column", "row", "merge", "table", "cell", "wrap", "copy", "delete"],
            toolbarTable: false
          },
          keyboard: { bindings: QuillTableBetter.keyboardBindings },
          history: { delay: 800, maxStack: 200, userOnly: true },
          clipboard: { matchVisual: false }
        }
      });

      RTN.blocks.attachMatchers(quill);
      RTN.blocks.bindToggleClicks(quill);
      RTN.editor.bindImageUi();
      RTN.editor.applySpellcheck();

      quill.on("text-change", function (delta, old, source) {
        if (loading) return;
        if (source === "user") RTN.autosave.markDirty();
        RTN.images.resolveIn(quill.root);
        RTN.statusbar && RTN.statusbar.updateCounts();
        RTN.toolbar && RTN.toolbar.sync();
      });

      quill.on("selection-change", function () {
        RTN.toolbar && RTN.toolbar.sync();
        RTN.tableTools && RTN.tableTools.sync();
      });

      return quill;
    },

    applySpellcheck: function () {
      if (!quill) return;
      quill.root.setAttribute("spellcheck", RTN.state.settings.spellcheck ? "true" : "false");
    },

    loadHtml: function (html) {
      loading = true;
      var mod = tableModule();
      if (mod) mod.hideTools();
      quill.setContents([]);
      var clean = RTN.sanitize.clean(html || "<p><br></p>");
      var delta = quill.clipboard.convert({ html: clean });
      quill.updateContents(delta, "silent");
      if (mod) mod.hideTools();
      quill.history.clear();
      return RTN.images.resolveIn(quill.root).then(function () {
        loading = false;
        RTN.tableTools && RTN.tableTools.reapplyFilters();
      });
    },

    getHtml: function () {
      var mod = tableModule();
      if (mod) mod.hideTools();
      var html = stripRuntime(quill.root);
      return RTN.sanitize.clean(html);
    },

    getText: function () {
      return (quill.getText() || "").replace(/\n$/, "");
    },

    insertHtml: function (html) {
      var range = quill.getSelection(true) || { index: quill.getLength(), length: 0 };
      var delta = quill.clipboard.convert({ html: html });
      var Delta = Quill.import("delta");
      var change = new Delta().retain(range.index).delete(range.length).concat(delta);
      quill.updateContents(change, "user");
      var mod = tableModule();
      if (mod) mod.hideTools();
      quill.setSelection(Math.min(range.index + delta.length(), quill.getLength() - 1), 0, "silent");
      RTN.images.resolveIn(quill.root);
    },

    insertImageRecord: function (rec) {
      var range = quill.getSelection(true) || { index: quill.getLength(), length: 0 };
      return RTN.images.urlFor(rec.id).then(function (url) {
        quill.insertEmbed(range.index, "image", {
          src: url,
          id: rec.id,
          alt: rec.name || "Image",
          width: rec.width && rec.width > 640 ? 640 : rec.width || null
        }, "user");
        quill.setSelection(range.index + 1, 0, "silent");
        RTN.autosave.markDirty();
      });
    },

    bindImageUi: function () {
      var shell = document.getElementById("editor-shell");
      quill.root.addEventListener("click", function (e) {
        if (e.target && e.target.tagName === "IMG") {
          RTN.editor.selectImage(e.target);
        } else {
          RTN.editor.clearImageSelection();
        }
      });
      shell.addEventListener("scroll", function () {
        if (selectedImg) RTN.editor.positionImageUi();
      });
    },

    selectImage: function (img) {
      selectedImg = img;
      RTN.editor.positionImageUi();
    },

    clearImageSelection: function () {
      selectedImg = null;
      var box = document.getElementById("img-resizer");
      var bar = document.getElementById("img-toolbar");
      if (box) box.classList.add("hidden");
      if (bar) bar.classList.add("hidden");
    },

    positionImageUi: function () {
      if (!selectedImg || !selectedImg.isConnected) {
        RTN.editor.clearImageSelection();
        return;
      }
      var shell = document.getElementById("editor-shell");
      var box = document.getElementById("img-resizer");
      var bar = document.getElementById("img-toolbar");
      var sr = shell.getBoundingClientRect();
      var ir = selectedImg.getBoundingClientRect();
      box.classList.remove("hidden");
      bar.classList.remove("hidden");
      box.style.left = (ir.left - sr.left + shell.scrollLeft) + "px";
      box.style.top = (ir.top - sr.top + shell.scrollTop) + "px";
      box.style.width = ir.width + "px";
      box.style.height = ir.height + "px";
      bar.style.left = (ir.left - sr.left + shell.scrollLeft) + "px";
      bar.style.top = (ir.top - sr.top + shell.scrollTop - 34) + "px";
    },

    setImageAlign: function (align) {
      if (!selectedImg) return;
      var blot = Quill.find(selectedImg);
      if (!blot) return;
      blot.format("align", align);
      RTN.autosave.markDirty();
      RTN.editor.positionImageUi();
    },

    startImageResize: function (ev) {
      if (!selectedImg) return;
      ev.preventDefault();
      var startX = ev.clientX;
      var startW = selectedImg.getBoundingClientRect().width;
      function move(e) {
        var w = Math.max(40, Math.round(startW + (e.clientX - startX)));
        selectedImg.setAttribute("width", w);
        selectedImg.style.width = w + "px";
        RTN.editor.positionImageUi();
      }
      function up() {
        document.removeEventListener("mousemove", move);
        document.removeEventListener("mouseup", up);
        RTN.autosave.markDirty();
      }
      document.addEventListener("mousemove", move);
      document.addEventListener("mouseup", up);
    },

    find: function (query) {
      RTN.editor.clearFindMarks();
      if (!query) return [];
      var text = quill.getText();
      var matches = [];
      var q = query.toLowerCase();
      var hay = text.toLowerCase();
      var from = 0;
      while (from < hay.length) {
        var idx = hay.indexOf(q, from);
        if (idx === -1) break;
        matches.push({ index: idx, length: query.length });
        from = idx + Math.max(1, query.length);
      }
      matches.forEach(function (m, i) {
        quill.formatText(m.index, m.length, "background", i === 0 ? "#5AA2FF" : "#FBBF24", "silent");
      });
      if (matches[0]) quill.setSelection(matches[0].index, matches[0].length, "silent");
      return matches;
    },

    clearFindMarks: function () {
      var text = quill.getText();
      // Remove only the temporary find colors we applied, by scanning DOM marks is hard.
      // Re-load is too heavy; instead format background false across document is destructive.
      // Use a DOM walk to unwrap nothing; Quill background is a format. We restore by
      // clearing background only where it matches our find colors.
      var len = Math.max(0, quill.getLength() - 1);
      if (!len) return;
      var delta = quill.getContents();
      var index = 0;
      delta.ops.forEach(function (op) {
        var length = typeof op.insert === "string" ? op.insert.length : 1;
        if (op.attributes && (op.attributes.background === "#5AA2FF" || op.attributes.background === "#FBBF24" || op.attributes.background === "#5aa2ff" || op.attributes.background === "#fbbf24")) {
          quill.formatText(index, length, "background", false, "silent");
        }
        index += length;
      });
    },

    replaceCurrent: function (query, replacement) {
      var sel = quill.getSelection();
      if (!sel || !query) return false;
      var current = quill.getText(sel.index, sel.length);
      if (current.toLowerCase() !== query.toLowerCase()) return false;
      quill.deleteText(sel.index, sel.length, "user");
      quill.insertText(sel.index, replacement, "user");
      quill.setSelection(sel.index + replacement.length, 0, "silent");
      return true;
    },

    replaceAll: function (query, replacement) {
      if (!query) return 0;
      var text = quill.getText();
      var q = query.toLowerCase();
      var hay = text.toLowerCase();
      var positions = [];
      var from = 0;
      while (from < hay.length) {
        var idx = hay.indexOf(q, from);
        if (idx === -1) break;
        positions.push(idx);
        from = idx + Math.max(1, query.length);
      }
      for (var i = positions.length - 1; i >= 0; i--) {
        quill.deleteText(positions[i], query.length, "user");
        quill.insertText(positions[i], replacement, "user");
      }
      return positions.length;
    },

    focus: function () { quill && quill.focus(); }
  };
})(window.RTN = window.RTN || {});
