/* HTML, PDF, DOCX, Markdown, TXT export and copy helpers. */
(function (RTN) {
  "use strict";

  var docxLoading = null;

  function inlineImages(html) {
    var doc = new DOMParser().parseFromString(html || "", "text/html");
    var imgs = Array.prototype.slice.call(doc.querySelectorAll("img[data-img-id]"));
    return Promise.all(imgs.map(function (img) {
      return RTN.images.dataUrlFor(img.getAttribute("data-img-id")).then(function (url) {
        if (url) img.setAttribute("src", url);
      });
    })).then(function () { return doc.body.innerHTML; });
  }

  function applyVisibleFilter(html) {
    var live = RTN.editor.quill.root;
    var doc = new DOMParser().parseFromString(html || "", "text/html");
    var liveTables = live.querySelectorAll("table");
    var exportTables = doc.querySelectorAll("table");
    Array.prototype.forEach.call(exportTables, function (table, i) {
      var liveTable = liveTables[i];
      if (!liveTable) return;
      var liveRows = liveTable.querySelectorAll("tr");
      var rows = table.querySelectorAll("tr");
      Array.prototype.forEach.call(rows, function (row, r) {
        if (liveRows[r] && liveRows[r].classList.contains("rtn-row-filtered")) row.remove();
      });
    });
    return doc.body.innerHTML;
  }

  function exportCss() {
    return "body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1B2330;line-height:1.6;max-width:860px;margin:32px auto;padding:0 20px;}" +
      "h1,h2,h3{line-height:1.3} table{border-collapse:collapse;margin:12px 0} td,th{border:1px solid #ccc;padding:4px 8px;vertical-align:top}" +
      "img{max-width:100%} blockquote{border-left:3px solid #1F6FEB;margin:8px 0;padding-left:12px;color:#5B6675}" +
      "pre{background:#F3F5F8;padding:10px;overflow:auto} .rtn-callout{border-left:3px solid #1F6FEB;background:#E3EEFF;padding:8px 10px;margin:8px 0}" +
      "hr{border:0;border-top:1px solid #DDE2EA}";
  }

  function loadDocx() {
    if (window.docx) return Promise.resolve(window.docx);
    if (docxLoading) return docxLoading;
    docxLoading = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = "assets/vendor/docx/index.iife.js";
      s.onload = function () { resolve(window.docx); };
      s.onerror = reject;
      document.body.appendChild(s);
    });
    return docxLoading;
  }

  function rgb(color) {
    if (!color) return null;
    var c = color.trim();
    if (c.charAt(0) === "#") {
      if (c.length === 4) c = "#" + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
      return c.slice(1).toUpperCase();
    }
    var m = c.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
    if (!m) return null;
    return [m[1], m[2], m[3]].map(function (n) {
      return ("0" + parseInt(n, 10).toString(16)).slice(-2);
    }).join("").toUpperCase();
  }

  function styleMap(el) {
    var map = {};
    String(el.getAttribute("style") || "").split(";").forEach(function (part) {
      var i = part.indexOf(":");
      if (i > 0) map[part.slice(0, i).trim().toLowerCase()] = part.slice(i + 1).trim();
    });
    return map;
  }

  RTN.exportApi = {
    buildHtml: function (note, opts) {
      opts = opts || {};
      var html = note.html || "";
      if (opts.visibleOnly) html = applyVisibleFilter(html);
      return inlineImages(html);
    },

    toPlain: function (note, html) {
      var doc = new DOMParser().parseFromString(html || note.html || "", "text/html");
      var lines = [];
      function walk(node) {
        if (node.nodeType === 3) return;
        if (node.nodeType !== 1) return;
        var tag = node.tagName;
        if (tag === "TABLE") {
          Array.prototype.forEach.call(node.querySelectorAll("tr"), function (tr) {
            var cells = Array.prototype.map.call(tr.children, function (td) {
              return (td.innerText || td.textContent || "").replace(/\s+/g, " ").trim();
            });
            lines.push(cells.join("\t"));
          });
          lines.push("");
          return;
        }
        if (tag === "BR") { lines.push(""); return; }
        if (/^(P|DIV|H1|H2|H3|LI|BLOCKQUOTE|PRE)$/.test(tag)) {
          var text = (node.innerText || node.textContent || "").replace(/\n+$/, "");
          if (tag === "LI") {
            var list = node.getAttribute("data-list");
            var prefix = list === "checked" ? "[x] " : list === "unchecked" ? "[ ] " : "- ";
            lines.push(prefix + text.trim());
          } else {
            lines.push(text);
          }
          return;
        }
        Array.prototype.forEach.call(node.childNodes, walk);
      }
      Array.prototype.forEach.call(doc.body.childNodes, walk);
      var title = RTN.notes.displayTitle(note);
      return title + "\n\n" + lines.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
    },

    toMarkdown: function (html) {
      var doc = new DOMParser().parseFromString(html || "", "text/html");
      Array.prototype.forEach.call(doc.querySelectorAll("table"), function (table) {
        Array.prototype.forEach.call(table.querySelectorAll("td, th"), function (cell) {
          var text = (cell.innerText || cell.textContent || "").replace(/\s+/g, " ").trim();
          cell.textContent = text;
        });
        if (!table.querySelector("th")) {
          var first = table.querySelector("tr");
          if (first) {
            Array.prototype.forEach.call(Array.prototype.slice.call(first.children), function (cell) {
              var th = doc.createElement("th");
              th.textContent = cell.textContent;
              cell.parentNode.replaceChild(th, cell);
            });
          }
        }
      });
      Array.prototype.forEach.call(doc.querySelectorAll("li[data-list]"), function (li) {
        var checked = li.getAttribute("data-list") === "checked";
        li.setAttribute("data-checked", checked ? "true" : "false");
      });
      var turndown = new TurndownService({ headingStyle: "atx", codeBlockStyle: "fenced" });
      if (window.turndownPluginGfm) turndown.use(window.turndownPluginGfm.gfm);
      turndown.addRule("checklist", {
        filter: function (node) {
          return node.nodeName === "LI" && (node.getAttribute("data-list") === "checked" || node.getAttribute("data-list") === "unchecked");
        },
        replacement: function (content, node) {
          var checked = node.getAttribute("data-list") === "checked";
          return (checked ? "- [x] " : "- [ ] ") + content.trim() + "\n";
        }
      });
      turndown.addRule("callout", {
        filter: function (node) { return node.classList && node.classList.contains("rtn-callout"); },
        replacement: function (content, node) {
          return "> **" + (node.getAttribute("data-type") || "note") + ":** " + content.trim() + "\n\n";
        }
      });
      return turndown.turndown(doc.body.innerHTML).replace(/\n{3,}/g, "\n\n").trim() + "\n";
    },

    htmlFile: function (note, opts) {
      return RTN.exportApi.buildHtml(note, opts).then(function (body) {
        var title = RTN.notes.displayTitle(note);
        var doc = "<!DOCTYPE html><html><head><meta charset=\"utf-8\"><title>" + RTN.escapeHtml(title) +
          "</title><style>" + exportCss() + "</style></head><body><h1>" + RTN.escapeHtml(title) + "</h1>" +
          body + "</body></html>";
        RTN.downloadBlob(new Blob([doc], { type: "text/html" }), RTN.safeFilename(title) + ".html");
      });
    },

    textFile: function (note, opts) {
      return RTN.exportApi.buildHtml(note, opts).then(function (html) {
        var text = RTN.exportApi.toPlain(note, html);
        RTN.downloadBlob(new Blob([text], { type: "text/plain" }), RTN.safeFilename(RTN.notes.displayTitle(note)) + ".txt");
      });
    },

    markdownFile: function (note, opts) {
      return RTN.exportApi.buildHtml(note, opts).then(function (html) {
        var md = "# " + RTN.notes.displayTitle(note) + "\n\n" + RTN.exportApi.toMarkdown(html);
        var ids = RTN.images.collectIds(note.html);
        if (!ids.length) {
          RTN.downloadBlob(new Blob([md], { type: "text/markdown" }), RTN.safeFilename(RTN.notes.displayTitle(note)) + ".md");
          return;
        }
        var zip = new JSZip();
        var folder = zip.folder("images");
        return Promise.all(ids.map(function (id) {
          return RTN.db.getImage(id).then(function (rec) {
            if (!rec) return;
            var ext = (rec.mime || "image/png").split("/")[1] || "png";
            var name = id + "." + ext.replace("jpeg", "jpg");
            folder.file(name, rec.blob);
            md = md.split(id).join("images/" + name);
          });
        })).then(function () {
          zip.file(RTN.safeFilename(RTN.notes.displayTitle(note)) + ".md", md);
          return zip.generateAsync({ type: "blob" });
        }).then(function (blob) {
          RTN.downloadBlob(blob, RTN.safeFilename(RTN.notes.displayTitle(note)) + "-markdown.zip");
        });
      });
    },

    pdf: function (note, opts) {
      return RTN.exportApi.buildHtml(note, opts).then(function (body) {
        var root = document.getElementById("print-root");
        root.innerHTML = "<h1>" + RTN.escapeHtml(RTN.notes.displayTitle(note)) + "</h1>" + body;
        document.body.classList.add("printing");
        var cleanup = function () {
          document.body.classList.remove("printing");
          window.removeEventListener("afterprint", cleanup);
        };
        window.addEventListener("afterprint", cleanup);
        setTimeout(function () { window.print(); }, 50);
      });
    },

    docxFile: function (note, opts) {
      return Promise.all([loadDocx(), RTN.exportApi.buildHtml(note, opts)]).then(function (pair) {
        var docx = pair[0];
        var html = pair[1];
        var children = htmlToDocx(docx, html, note);
        var doc = new docx.Document({
          sections: [{ properties: {}, children: children }]
        });
        return docx.Packer.toBlob(doc);
      }).then(function (blob) {
        RTN.downloadBlob(blob, RTN.safeFilename(RTN.notes.displayTitle(note)) + ".docx");
      });
    }
  };

  function htmlToDocx(docx, html, note) {
    var doc = new DOMParser().parseFromString(html || "", "text/html");
    var out = [new docx.Paragraph({
      heading: docx.HeadingLevel.HEADING_1,
      children: [new docx.TextRun({ text: RTN.notes.displayTitle(note), bold: true })]
    })];

    function runsFrom(node, inherited) {
      inherited = inherited || {};
      var runs = [];
      Array.prototype.forEach.call(node.childNodes, function (child) {
        if (child.nodeType === 3) {
          if (!child.nodeValue) return;
          runs.push(new docx.TextRun(Object.assign({ text: child.nodeValue }, inherited)));
          return;
        }
        if (child.nodeType !== 1) return;
        if (child.tagName === "BR") {
          runs.push(new docx.TextRun({ break: 1 }));
          return;
        }
        if (child.tagName === "IMG") {
          return;
        }
        var next = Object.assign({}, inherited);
        var st = styleMap(child);
        if (child.tagName === "STRONG" || child.tagName === "B" || st["font-weight"] === "bold" || parseInt(st["font-weight"], 10) >= 700) next.bold = true;
        if (child.tagName === "EM" || child.tagName === "I" || st["font-style"] === "italic") next.italics = true;
        if (child.tagName === "U" || (st["text-decoration"] || "").indexOf("underline") !== -1) next.underline = {};
        if (child.tagName === "S" || child.tagName === "STRIKE" || (st["text-decoration"] || "").indexOf("line-through") !== -1) next.strike = true;
        if (child.tagName === "SUB") next.subScript = true;
        if (child.tagName === "SUP") next.superScript = true;
        if (st.color) next.color = rgb(st.color);
        if (st["background-color"] || st.background) next.highlight = undefined;
        if (st["background-color"]) next.shading = { type: docx.ShadingType.CLEAR, fill: rgb(st["background-color"]) };
        if (st["font-size"]) {
          var px = parseFloat(st["font-size"]);
          if (st["font-size"].indexOf("pt") !== -1) next.size = Math.round(parseFloat(st["font-size"]) * 2);
          else if (px) next.size = Math.round(px * 1.5);
        }
        if (st["font-family"]) next.font = st["font-family"].split(",")[0].replace(/['"]/g, "");
        if (child.tagName === "A" && child.getAttribute("href")) {
          runs.push(new docx.ExternalHyperlink({
            link: child.getAttribute("href"),
            children: [new docx.TextRun({ text: child.textContent || child.getAttribute("href"), style: "Hyperlink" })]
          }));
          return;
        }
        runs = runs.concat(runsFrom(child, next));
      });
      return runs;
    }

    function paragraphFrom(el, extra) {
      extra = extra || {};
      var alignMap = { center: docx.AlignmentType.CENTER, right: docx.AlignmentType.RIGHT, justify: docx.AlignmentType.JUSTIFIED };
      var align = null;
      if (el.classList) {
        if (el.classList.contains("ql-align-center")) align = alignMap.center;
        if (el.classList.contains("ql-align-right")) align = alignMap.right;
        if (el.classList.contains("ql-align-justify")) align = alignMap.justify;
      }
      var st = styleMap(el);
      if (st["text-align"] && alignMap[st["text-align"]]) align = alignMap[st["text-align"]];
      return new docx.Paragraph(Object.assign({
        children: runsFrom(el),
        alignment: align || undefined
      }, extra));
    }

    function imageParagraphs(el) {
      var imgs = el.tagName === "IMG" ? [el] : Array.prototype.slice.call(el.querySelectorAll("img"));
      return Promise.resolve(imgs);
    }

    function tableFrom(table) {
      var rows = [];
      Array.prototype.forEach.call(table.querySelectorAll("tr"), function (tr) {
        var cells = [];
        Array.prototype.forEach.call(tr.children, function (cell) {
          var st = styleMap(cell);
          var fill = rgb(st["background-color"] || st.background || cell.getAttribute("bgcolor"));
          var span = parseInt(cell.getAttribute("colspan") || "1", 10);
          var rowSpan = parseInt(cell.getAttribute("rowspan") || "1", 10);
          cells.push(new docx.TableCell({
            columnSpan: span > 1 ? span : undefined,
            rowSpan: rowSpan > 1 ? rowSpan : undefined,
            shading: fill ? { type: docx.ShadingType.CLEAR, fill: fill } : undefined,
            children: [new docx.Paragraph({ children: runsFrom(cell) })]
          }));
        });
        rows.push(new docx.TableRow({ children: cells }));
      });
      return new docx.Table({
        width: { size: 100, type: docx.WidthType.PERCENTAGE },
        rows: rows
      });
    }

    function walk(node) {
      Array.prototype.forEach.call(node.childNodes, function (child) {
        if (child.nodeType !== 1) return;
        var tag = child.tagName;
        if (tag === "H1") out.push(paragraphFrom(child, { heading: docx.HeadingLevel.HEADING_1 }));
        else if (tag === "H2") out.push(paragraphFrom(child, { heading: docx.HeadingLevel.HEADING_2 }));
        else if (tag === "H3") out.push(paragraphFrom(child, { heading: docx.HeadingLevel.HEADING_3 }));
        else if (tag === "BLOCKQUOTE") out.push(paragraphFrom(child, { italics: true }));
        else if (tag === "PRE") out.push(new docx.Paragraph({ children: [new docx.TextRun({ text: child.textContent || "", font: "Consolas" })] }));
        else if (tag === "UL" || tag === "OL") {
          Array.prototype.forEach.call(child.children, function (li) {
            var list = li.getAttribute("data-list");
            var prefix = "";
            if (list === "checked") prefix = "☑ ";
            else if (list === "unchecked") prefix = "☐ ";
            var para = paragraphFrom(li, tag === "OL" && !list ? { numbering: undefined } : {});
            if (prefix) {
              out.push(new docx.Paragraph({ children: [new docx.TextRun(prefix)].concat(runsFrom(li)) }));
            } else if (tag === "OL") {
              out.push(new docx.Paragraph({ children: runsFrom(li), numbering: { reference: "rtn-ol", level: 0 } }));
            } else {
              out.push(new docx.Paragraph({ children: runsFrom(li), bullet: { level: 0 } }));
            }
          });
        } else if (tag === "TABLE") out.push(tableFrom(child));
        else if (tag === "HR") out.push(new docx.Paragraph({ border: { bottom: { style: docx.BorderStyle.SINGLE, size: 6, color: "CCCCCC" } }, children: [] }));
        else if (tag === "IMG") {
          // Images are embedded after the walk if data URLs are present; handled below synchronously via base64 when possible.
          out.push(imageRunParagraph(docx, child));
        } else if (child.querySelector && child.querySelector("img") && (tag === "P" || tag === "DIV")) {
          Array.prototype.forEach.call(child.querySelectorAll("img"), function (img) {
            out.push(imageRunParagraph(docx, img));
          });
          if ((child.textContent || "").trim()) out.push(paragraphFrom(child));
        } else if (tag === "P" || tag === "DIV") out.push(paragraphFrom(child));
        else walk(child);
      });
    }

    walk(doc.body);
    return out.filter(Boolean);
  }

  function imageRunParagraph(docx, img) {
    var src = img.getAttribute("src") || "";
    if (src.indexOf("data:image/") !== 0) {
      return new docx.Paragraph({ children: [new docx.TextRun({ text: img.getAttribute("alt") || "[image]", italics: true })] });
    }
    try {
      var comma = src.indexOf(",");
      var meta = src.slice(0, comma);
      var b64 = src.slice(comma + 1);
      var binary = atob(b64);
      var bytes = new Uint8Array(binary.length);
      for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      var type = meta.indexOf("jpeg") !== -1 || meta.indexOf("jpg") !== -1 ? "jpg" : meta.indexOf("gif") !== -1 ? "gif" : "png";
      var width = parseInt(img.getAttribute("width") || "480", 10) || 480;
      var height = Math.round(width * 0.66);
      return new docx.Paragraph({
        children: [new docx.ImageRun({ data: bytes, transformation: { width: width, height: height }, type: type })]
      });
    } catch (err) {
      return new docx.Paragraph({ children: [new docx.TextRun("[image]")] });
    }
  }
})(window.RTN = window.RTN || {});
