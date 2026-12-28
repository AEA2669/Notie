/* Compact toolbar, active states, overflow menu, phone docking. */
(function (RTN) {
  "use strict";

  var findMatches = [];
  var findIndex = 0;

  function btn(id, icon, label, action) {
    return { id: id, icon: icon, label: label, action: action };
  }

  var groups = [];

  function buildGroups() {
    var q = function () { return RTN.editor.quill; };
    groups = [
      { id: "history", items: [
        btn("undo", "undo", "Undo · Ctrl+Z", function () { q().history.undo(); }),
        btn("redo", "redo", "Redo · Ctrl+Y", function () { q().history.redo(); })
      ]},
      { id: "inline", items: [
        btn("bold", "bold", "Bold · Ctrl+B", function () { toggle("bold"); }),
        btn("italic", "italic", "Italic · Ctrl+I", function () { toggle("italic"); }),
        btn("underline", "underline", "Underline · Ctrl+U", function () { toggle("underline"); }),
        btn("strike", "strike", "Strikethrough", function () { toggle("strike"); })
      ]},
      { id: "colors", custom: "colors" },
      { id: "heads", items: [
        btn("h1", "h1", "Heading 1", function () { block("header", 1); }),
        btn("h2", "h2", "Heading 2", function () { block("header", 2); }),
        btn("h3", "h3", "Heading 3", function () { block("header", 3); })
      ]},
      { id: "lists", items: [
        btn("bullet", "bullet", "Bulleted list · Ctrl+Shift+8", function () { block("list", "bullet"); }),
        btn("ordered", "number", "Numbered list · Ctrl+Shift+7", function () { block("list", "ordered"); }),
        btn("check", "check", "Checklist · Ctrl+Shift+9", function () { block("list", "unchecked"); })
      ]},
      { id: "indent", items: [
        btn("outdent", "outdent", "Outdent", function () { q().format("indent", "-1", "user"); }),
        btn("indent", "indent", "Indent", function () { q().format("indent", "+1", "user"); })
      ]},
      { id: "align", custom: "align" },
      { id: "insert", items: [
        btn("link", "link", "Link", function () { RTN.dialogs.link(); }),
        btn("image", "image", "Image", function () { document.getElementById("image-input").click(); }),
        btn("table", "table", "Table · Ctrl+Alt+T", function (ev) { RTN.dialogs.tableGrid(ev.currentTarget); })
      ]},
      { id: "blocks", custom: "blocks" },
      { id: "tools", items: [
        btn("clear", "clear", "Clear formatting", function () { clearFormat(); }),
        btn("find", "find", "Find · Ctrl+F", function () { RTN.toolbar.toggleFind(false); }),
        btn("zoomOut", "zoomOut", "Zoom out", function () { RTN.layout.zoom(-0.1); }),
        btn("zoomIn", "zoomIn", "Zoom in", function () { RTN.layout.zoom(0.1); })
      ]}
    ];
  }

  function toggle(name) {
    var quill = RTN.editor.quill;
    var fmt = quill.getFormat();
    quill.format(name, !fmt[name], "user");
  }

  function block(name, value) {
    var quill = RTN.editor.quill;
    var fmt = quill.getFormat();
    if (name === "list" && value === "unchecked") {
      var cur = fmt.list;
      quill.format("list", cur === "checked" || cur === "unchecked" ? false : "unchecked", "user");
      return;
    }
    quill.format(name, fmt[name] === value ? false : value, "user");
  }

  function clearFormat() {
    var quill = RTN.editor.quill;
    var range = quill.getSelection(true);
    if (!range) return;
    quill.removeFormat(range.index, range.length || 1, "user");
  }

  function makeButton(item) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "tb-btn";
    b.id = "tb-" + item.id;
    b.dataset.format = item.id;
    b.title = item.label;
    b.setAttribute("aria-label", item.label);
    b.innerHTML = RTN.icon(item.icon);
    b.addEventListener("click", function (ev) {
      ev.preventDefault();
      item.action(ev);
      RTN.toolbar.sync();
    });
    return b;
  }

  function render() {
    var bar = document.getElementById("toolbar");
    bar.innerHTML = "";
    bar.setAttribute("role", "toolbar");
    bar.setAttribute("aria-label", "Formatting");
    groups.forEach(function (group, gi) {
      if (gi) {
        var sep = document.createElement("span");
        sep.className = "tb-sep";
        sep.dataset.group = group.id;
        bar.appendChild(sep);
      }
      var wrap = document.createElement("div");
      wrap.className = "tb-group";
      wrap.dataset.group = group.id;
      if (group.custom === "colors") {
        wrap.appendChild(colorControl("color", "Text color", "color"));
        wrap.appendChild(colorControl("background", "Highlight", "highlight"));
        var font = document.createElement("select");
        font.className = "tb-select";
        font.id = "tb-font";
        font.title = "Font";
        font.innerHTML = "<option value=\"\">Sans</option><option value=\"serif\">Serif</option><option value=\"monospace\">Mono</option>";
        font.addEventListener("change", function () {
          RTN.editor.quill.format("font", font.value || false, "user");
        });
        var size = document.createElement("select");
        size.className = "tb-select";
        size.id = "tb-size";
        size.title = "Font size";
        size.innerHTML = "<option value=\"\">Size</option><option>12px</option><option>14px</option><option>16px</option><option>18px</option><option>20px</option><option>24px</option><option>28px</option>";
        size.addEventListener("change", function () {
          RTN.editor.quill.format("size", size.value || false, "user");
        });
        wrap.appendChild(font);
        wrap.appendChild(size);
      } else if (group.custom === "align") {
        var align = document.createElement("select");
        align.className = "tb-select";
        align.id = "tb-align";
        align.title = "Alignment";
        align.innerHTML = "<option value=\"\">Align</option><option value=\"center\">Center</option><option value=\"right\">Right</option><option value=\"justify\">Justify</option>";
        align.addEventListener("change", function () {
          RTN.editor.quill.format("align", align.value || false, "user");
        });
        wrap.appendChild(align);
      } else if (group.custom === "blocks") {
        var blocks = makeButton(btn("blocks", "blocks", "Blocks", function (ev) {
          RTN.menus.show(ev.currentTarget, [
            { label: "Info callout", action: function () { RTN.blocks.insertCallout(RTN.editor.quill, "info"); } },
            { label: "Warning callout", action: function () { RTN.blocks.insertCallout(RTN.editor.quill, "warning"); } },
            { label: "Success callout", action: function () { RTN.blocks.insertCallout(RTN.editor.quill, "success"); } },
            { label: "Note callout", action: function () { RTN.blocks.insertCallout(RTN.editor.quill, "note"); } },
            { sep: true },
            { label: "Divider", action: function () { RTN.blocks.insertDivider(RTN.editor.quill); } },
            { label: "Toggle section", action: function () { RTN.blocks.insertToggle(RTN.editor.quill); } },
            { label: "Quote", action: function () { block("blockquote", true); } },
            { label: "Code block", action: function () { block("code-block", true); } },
            { sep: true },
            { label: "Subscript", action: function () { RTN.editor.quill.format("script", "sub", "user"); } },
            { label: "Superscript", action: function () { RTN.editor.quill.format("script", "super", "user"); } },
            { label: "Right to left", action: function () {
              var fmt = RTN.editor.quill.getFormat();
              RTN.editor.quill.format("direction", fmt.direction === "rtl" ? false : "rtl", "user");
              RTN.editor.quill.format("align", fmt.direction === "rtl" ? false : "right", "user");
            } },
            { label: "Convert selection to table", action: function () { RTN.clipboard.convertSelectionToTable(); } },
            { label: "Paste as plain text", action: function () { RTN.clipboard.pastePlainNext(); } }
          ]);
        }));
        wrap.appendChild(blocks);
      } else {
        group.items.forEach(function (item) { wrap.appendChild(makeButton(item)); });
      }
      bar.appendChild(wrap);
    });
    var more = document.createElement("button");
    more.type = "button";
    more.className = "tb-btn";
    more.id = "tb-more";
    more.title = "More";
    more.setAttribute("aria-label", "More formatting");
    more.innerHTML = RTN.icon("more");
    more.addEventListener("click", function (ev) { RTN.toolbar.openMore(ev.currentTarget); });
    bar.appendChild(more);
    var phoneMore = document.getElementById("tb-more-phone");
    if (phoneMore && !phoneMore.dataset.bound) {
      phoneMore.dataset.bound = "1";
      phoneMore.addEventListener("click", function (ev) { RTN.toolbar.openMore(ev.currentTarget); });
    }
  }

  function colorControl(format, label, icon) {
    var wrap = document.createElement("span");
    wrap.className = "color-wrap";
    var b = document.createElement("button");
    b.type = "button";
    b.className = "tb-btn";
    b.title = label;
    b.setAttribute("aria-label", label);
    b.innerHTML = RTN.icon(icon);
    var input = document.createElement("input");
    input.type = "color";
    input.value = format === "color" ? "#5AA2FF" : "#FFC000";
    input.setAttribute("aria-label", label);
    input.addEventListener("input", function () {
      RTN.editor.quill.format(format, input.value, "user");
    });
    wrap.appendChild(b);
    wrap.appendChild(input);
    return wrap;
  }

  RTN.toolbar = {
    init: function () {
      buildGroups();
      render();
      RTN.toolbar.layoutOverflow();
      window.addEventListener("resize", function () { RTN.toolbar.layoutOverflow(); RTN.toolbar.dockPhone(); });
      RTN.toolbar.dockPhone();
      if (window.visualViewport) {
        window.visualViewport.addEventListener("resize", RTN.toolbar.dockPhone);
        window.visualViewport.addEventListener("scroll", RTN.toolbar.dockPhone);
      }
      bindFind();
    },

    sync: function () {
      if (!RTN.editor.quill) return;
      var range = RTN.editor.quill.getSelection();
      if (!range) return;
      var fmt = RTN.editor.quill.getFormat(range);
      setActive("bold", !!fmt.bold);
      setActive("italic", !!fmt.italic);
      setActive("underline", !!fmt.underline);
      setActive("strike", !!fmt.strike);
      setActive("h1", fmt.header === 1);
      setActive("h2", fmt.header === 2);
      setActive("h3", fmt.header === 3);
      setActive("bullet", fmt.list === "bullet");
      setActive("ordered", fmt.list === "ordered");
      setActive("check", fmt.list === "checked" || fmt.list === "unchecked");
      setActive("link", !!fmt.link);
      var font = document.getElementById("tb-font");
      var size = document.getElementById("tb-size");
      var align = document.getElementById("tb-align");
      if (font) font.value = fmt.font === "serif" || fmt.font === "monospace" ? fmt.font : "";
      if (size) size.value = fmt.size || "";
      if (align) align.value = fmt.align || "";
    },

    layoutOverflow: function () {
      var phoneMore = document.getElementById("tb-more-phone");
      var moreBtn = document.getElementById("tb-more");
      var barReady = document.getElementById("toolbar");
      if (!barReady || !moreBtn) return;
      if (window.innerWidth < 768) {
        document.querySelectorAll("#toolbar .tb-group, #toolbar .tb-sep").forEach(function (el) { el.classList.remove("hidden"); });
        moreBtn.classList.add("hidden");
        if (phoneMore) phoneMore.classList.remove("hidden");
        var barPhone = barReady;
        var order = ["inline", "insert", "lists", "history", "colors", "heads", "indent", "align", "blocks", "tools"];
        order.forEach(function (id, idx) {
          var group = barPhone.querySelector('.tb-group[data-group="' + id + '"]');
          var sep = barPhone.querySelector('.tb-sep[data-group="' + id + '"]');
          if (idx && sep) barPhone.appendChild(sep);
          if (group) barPhone.appendChild(group);
        });
        barPhone.appendChild(moreBtn);
        return;
      }
      if (phoneMore) phoneMore.classList.add("hidden");
      var barReset = barReady;
      var original = ["history", "inline", "colors", "heads", "lists", "indent", "align", "insert", "blocks", "tools"];
      original.forEach(function (id) {
        var group = barReset.querySelector('.tb-group[data-group="' + id + '"]');
        var sep = barReset.querySelector('.tb-sep[data-group="' + id + '"]');
        if (sep) barReset.appendChild(sep);
        if (group) barReset.appendChild(group);
      });
      barReset.appendChild(moreBtn);
      moreBtn.classList.remove("hidden");
      var bar = barReady;
      var groupsEls = Array.prototype.slice.call(bar.querySelectorAll(".tb-group"));
      groupsEls.forEach(function (el) { el.classList.remove("hidden"); });
      bar.querySelectorAll(".tb-sep").forEach(function (el) { el.classList.remove("hidden"); });
      var more = moreBtn;
      var priority = ["tools", "blocks", "align", "indent", "heads", "colors"];
      var i = 0;
      while (bar.scrollWidth > bar.clientWidth + 2 && i < priority.length) {
        var g = bar.querySelector('.tb-group[data-group="' + priority[i] + '"]');
        var sep = bar.querySelector('.tb-sep[data-group="' + priority[i] + '"]');
        if (g) g.classList.add("hidden");
        if (sep) sep.classList.add("hidden");
        i++;
      }
      more.classList.toggle("hidden", i === 0 && bar.scrollWidth <= bar.clientWidth + 2);
      if (i > 0) more.classList.remove("hidden");
    },

    openMore: function (anchor) {
      var phone = window.innerWidth < 768;
      var hidden = Array.prototype.slice.call(document.querySelectorAll("#toolbar .tb-group.hidden")).map(function (el) { return el.dataset.group; });
      var items = [];
      if (phone) {
        items.push({ label: "Undo", action: function () { RTN.editor.quill.history.undo(); } });
        items.push({ label: "Redo", action: function () { RTN.editor.quill.history.redo(); } });
        items.push({ label: "Strikethrough", action: function () { toggle("strike"); } });
        items.push({ label: "Bulleted list", action: function () { block("list", "bullet"); } });
        items.push({ label: "Numbered list", action: function () { block("list", "ordered"); } });
        items.push({ label: "Checklist", action: function () { block("list", "unchecked"); } });
        items.push({ label: "Link", action: function () { RTN.dialogs.link(); } });
        items.push({ label: "Image", action: function () { document.getElementById("image-input").click(); } });
        items.push({ label: "Table", action: function () { RTN.dialogs.tableGrid(anchor); } });
        items.push({ sep: true });
        items.push({ label: "Heading 1", action: function () { block("header", 1); } });
        items.push({ label: "Heading 2", action: function () { block("header", 2); } });
        items.push({ label: "Heading 3", action: function () { block("header", 3); } });
        items.push({ label: "Text color", action: function () { RTN.editor.quill.format("color", "#5AA2FF", "user"); } });
        items.push({ label: "Highlight", action: function () { RTN.editor.quill.format("background", "#FFC000", "user"); } });
        items.push({ label: "Serif font", action: function () { RTN.editor.quill.format("font", "serif", "user"); } });
        items.push({ label: "Mono font", action: function () { RTN.editor.quill.format("font", "monospace", "user"); } });
        items.push({ label: "Align center", action: function () { RTN.editor.quill.format("align", "center", "user"); } });
        items.push({ label: "Align right", action: function () { RTN.editor.quill.format("align", "right", "user"); } });
        items.push({ label: "Indent", action: function () { RTN.editor.quill.format("indent", "+1", "user"); } });
        items.push({ label: "Outdent", action: function () { RTN.editor.quill.format("indent", "-1", "user"); } });
      } else {
        if (!hidden.length) hidden = ["tools", "blocks"];
        if (hidden.indexOf("heads") !== -1) {
          items.push({ label: "Heading 1", action: function () { block("header", 1); } });
          items.push({ label: "Heading 2", action: function () { block("header", 2); } });
          items.push({ label: "Heading 3", action: function () { block("header", 3); } });
        }
        if (hidden.indexOf("colors") !== -1) {
          items.push({ label: "Serif font", action: function () { RTN.editor.quill.format("font", "serif", "user"); } });
          items.push({ label: "Mono font", action: function () { RTN.editor.quill.format("font", "monospace", "user"); } });
        }
        if (hidden.indexOf("align") !== -1) {
          items.push({ label: "Align center", action: function () { RTN.editor.quill.format("align", "center", "user"); } });
          items.push({ label: "Align right", action: function () { RTN.editor.quill.format("align", "right", "user"); } });
        }
        if (hidden.indexOf("indent") !== -1) {
          items.push({ label: "Indent", action: function () { RTN.editor.quill.format("indent", "+1", "user"); } });
          items.push({ label: "Outdent", action: function () { RTN.editor.quill.format("indent", "-1", "user"); } });
        }
      }
      items.push({ label: "Blocks…", action: function () { document.getElementById("tb-blocks") && document.getElementById("tb-blocks").click(); } });
      items.push({ label: "Find", action: function () { RTN.toolbar.toggleFind(false); } });
      items.push({ label: "Replace", action: function () { RTN.toolbar.toggleFind(true); } });
      items.push({ label: "Clear formatting", action: clearFormat });
      items.push({ label: "Zoom in", action: function () { RTN.layout.zoom(0.1); } });
      items.push({ label: "Zoom out", action: function () { RTN.layout.zoom(-0.1); } });
      items.push({ label: "Version history", action: function () { RTN.dialogs.versions(); } });
      items.push({ label: "About", action: function () { RTN.dialogs.about(); } });
      items.push({ label: "Save version now", action: function () {
        RTN.autosave.flush();
        RTN.versions.snapshot(RTN.notes.current(), "manual").then(function () { RTN.toast("Version saved"); });
      } });
      var status = document.getElementById("phone-status");
      if (status && phone) items.push({ labelOnly: status.textContent });
      RTN.menus.show(anchor, items);
    },

    dockPhone: function () {
      var wrap = document.querySelector(".toolbar-wrap");
      if (!wrap) return;
      if (window.innerWidth >= 768 || !window.visualViewport) {
        wrap.style.bottom = "";
        return;
      }
      var vv = window.visualViewport;
      var offset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      wrap.style.bottom = offset + "px";
    },

    toggleFind: function (replace) {
      var bar = document.getElementById("findbar");
      bar.classList.add("show");
      document.getElementById("find-replace-row").classList.toggle("hidden", !replace);
      document.getElementById("find-input").focus();
      document.getElementById("find-input").select();
    },

    runFind: function () {
      var q = document.getElementById("find-input").value;
      findMatches = RTN.editor.find(q);
      findIndex = 0;
      document.getElementById("find-count").textContent = findMatches.length ? "1 / " + findMatches.length : "0 / 0";
    },

    findStep: function (dir) {
      if (!findMatches.length) RTN.toolbar.runFind();
      if (!findMatches.length) return;
      findIndex = (findIndex + dir + findMatches.length) % findMatches.length;
      var m = findMatches[findIndex];
      RTN.editor.quill.setSelection(m.index, m.length, "user");
      document.getElementById("find-count").textContent = (findIndex + 1) + " / " + findMatches.length;
    }
  };

  function setActive(id, on) {
    var el = document.getElementById("tb-" + id);
    if (!el) return;
    el.classList.toggle("active", !!on);
    el.setAttribute("aria-pressed", on ? "true" : "false");
  }

  function bindFind() {
    document.getElementById("find-input").addEventListener("input", RTN.toolbar.runFind);
    document.getElementById("find-next").onclick = function () { RTN.toolbar.findStep(1); };
    document.getElementById("find-prev").onclick = function () { RTN.toolbar.findStep(-1); };
    document.getElementById("find-close").onclick = function () {
      document.getElementById("findbar").classList.remove("show");
      RTN.editor.clearFindMarks();
    };
    document.getElementById("replace-one").onclick = function () {
      RTN.editor.replaceCurrent(document.getElementById("find-input").value, document.getElementById("replace-input").value);
      RTN.toolbar.runFind();
    };
    document.getElementById("replace-all").onclick = function () {
      var n = RTN.editor.replaceAll(document.getElementById("find-input").value, document.getElementById("replace-input").value);
      RTN.toast(n + " replaced");
      RTN.toolbar.runFind();
    };
  }
})(window.RTN = window.RTN || {});
