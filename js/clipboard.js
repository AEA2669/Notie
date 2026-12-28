/* Paste, copy, drop, TSV detection, plain-text paste. */
(function (RTN) {
  "use strict";

  var pendingTsv = null;

  function looksLikeTsv(text) {
    if (!text) return false;
    var lines = text.replace(/\r\n/g, "\n").split("\n").filter(function (l) { return l.length; });
    if (lines.length < 2) return false;
    var tabbed = lines.filter(function (l) { return l.indexOf("\t") !== -1; });
    return tabbed.length >= 2;
  }

  function tsvToTable(text) {
    var lines = text.replace(/\r\n/g, "\n").split("\n").filter(function (l) { return l.length; });
    var rows = lines.map(function (line) { return line.split("\t"); });
    var html = "<table>";
    rows.forEach(function (cols, r) {
      html += "<tr>";
      cols.forEach(function (cell) {
        var tag = r === 0 ? "th" : "td";
        html += "<" + tag + ">" + RTN.escapeHtml(cell) + "</" + tag + ">";
      });
      html += "</tr>";
    });
    html += "</table><p><br></p>";
    return html;
  }

  function insertPlain(text) {
    var quill = RTN.editor.quill;
    var range = quill.getSelection(true) || { index: quill.getLength(), length: 0 };
    quill.deleteText(range.index, range.length, "user");
    quill.insertText(range.index, text, "user");
    quill.setSelection(range.index + text.length, 0, "silent");
  }

  function handleFiles(files) {
    var list = Array.prototype.slice.call(files || []).filter(function (f) { return /^image\//.test(f.type); });
    if (!list.length) return Promise.resolve(false);
    return list.reduce(function (chain, file) {
      return chain.then(function () {
        return RTN.images.ingestFile(file).then(function (rec) {
          return RTN.editor.insertImageRecord(rec);
        });
      });
    }, Promise.resolve()).then(function () { return true; });
  }

  RTN.clipboard = {
    init: function () {
      var quill = RTN.editor.quill;
      quill.root.addEventListener("paste", function (e) {
        if (RTN.clipboard._plainOnce) {
          RTN.clipboard._plainOnce = false;
          e.preventDefault();
          e.stopPropagation();
          var plain = e.clipboardData ? e.clipboardData.getData("text/plain") : "";
          insertPlain(plain || "");
          return;
        }
        RTN.clipboard.onPaste(e);
      }, true);

      var shell = document.getElementById("editor-shell");
      shell.addEventListener("dragover", function (e) {
        if (e.dataTransfer && Array.prototype.some.call(e.dataTransfer.items || [], function (it) { return it.kind === "file"; })) {
          e.preventDefault();
          shell.classList.add("dragover");
        }
      });
      shell.addEventListener("dragleave", function () { shell.classList.remove("dragover"); });
      shell.addEventListener("drop", function (e) {
        shell.classList.remove("dragover");
        var files = e.dataTransfer && e.dataTransfer.files;
        if (files && files.length) {
          e.preventDefault();
          handleFiles(files).catch(function (err) {
            RTN.toast("Could not insert image");
            console.error(err);
          });
        }
      });
    },

    pastePlainNext: function () {
      RTN.clipboard._plainOnce = true;
      RTN.editor.focus();
      RTN.toast("Paste now to insert plain text");
    },

    onPaste: function (e) {
      var cd = e.clipboardData;
      if (!cd) return;
      var files = cd.files;
      var html = cd.getData("text/html");
      var text = cd.getData("text/plain");

      if (files && files.length && (!html || (files.length && !text))) {
        e.preventDefault();
        e.stopPropagation();
        handleFiles(files);
        return;
      }

      if (html) {
        e.preventDefault();
        e.stopPropagation();
        var prepared = RTN.sanitize.preparePasteHtml(html);
        RTN.images.extractDataImages(prepared).then(function (withImages) {
          RTN.editor.insertHtml(withImages);
          if (files && files.length) handleFiles(files);
        }).catch(function (err) {
          console.error(err);
          RTN.editor.insertHtml(prepared);
        });
        return;
      }

      if (text) {
        e.preventDefault();
        e.stopPropagation();
        insertPlain(text);
        if (looksLikeTsv(text)) {
          pendingTsv = text;
          RTN.toast("Tab-separated text pasted", {
            action: "Paste as table",
            onAction: function () { RTN.clipboard.pastePendingTable(); }
          });
        }
      }
    },

    pastePendingTable: function () {
      if (!pendingTsv) return;
      RTN.editor.insertHtml(tsvToTable(pendingTsv));
      pendingTsv = null;
    },

    convertSelectionToTable: function () {
      var quill = RTN.editor.quill;
      var range = quill.getSelection(true);
      if (!range || !range.length) {
        RTN.toast("Select tab-separated lines first");
        return;
      }
      var text = quill.getText(range.index, range.length);
      if (!looksLikeTsv(text) && text.indexOf("\t") === -1) {
        RTN.toast("Selection is not tab-separated");
        return;
      }
      quill.deleteText(range.index, range.length, "user");
      quill.setSelection(range.index, 0, "silent");
      RTN.editor.insertHtml(tsvToTable(text));
    },

    copyAs: function (kind) {
      var note = RTN.notes.current();
      if (!note) return;
      RTN.exportApi.buildHtml(note, { visibleOnly: false }).then(function (html) {
        var text;
        if (kind === "plain") text = RTN.exportApi.toPlain(note, html);
        else if (kind === "markdown") text = RTN.exportApi.toMarkdown(html);
        else text = html;
        if (kind === "rich" && navigator.clipboard && window.ClipboardItem) {
          var item = new ClipboardItem({
            "text/html": new Blob([html], { type: "text/html" }),
            "text/plain": new Blob([RTN.exportApi.toPlain(note, html)], { type: "text/plain" })
          });
          return navigator.clipboard.write([item]);
        }
        return navigator.clipboard.writeText(text);
      }).then(function () {
        RTN.toast("Copied");
      }).catch(function () {
        RTN.toast("Copy failed");
      });
    }
  };
})(window.RTN = window.RTN || {});
