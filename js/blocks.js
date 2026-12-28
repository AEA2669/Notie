/* Custom formats: callout, divider, toggle, resizable image. */
(function (RTN) {
  "use strict";

  function caret(quill) {
    var range = quill.getSelection(true);
    if (range) return range.index;
    return Math.max(0, quill.getLength() - 1);
  }

  function blockStart(quill) {
    var index = caret(quill);
    var found = quill.getLine(index);
    var line = found && found[0];
    var offset = found ? found[1] : 0;
    if (!line) return index;
    var lineStart = index - offset;
    var empty = line.length() <= 1;
    if (empty && offset === 0) return lineStart;
    var after = lineStart + line.length();
    quill.insertText(after, "\n", "user");
    return after;
  }

  RTN.blocks = {
    register: function () {
      var Block = Quill.import("blots/block");
      var BlockEmbed = Quill.import("blots/block/embed");
      var Container = Quill.import("blots/container");
      var ImageBlot = Quill.import("formats/image");

      var SizeStyle = Quill.import("attributors/style/size");
      var FontStyle = Quill.import("attributors/style/font");
      SizeStyle.whitelist = null;
      FontStyle.whitelist = null;
      Quill.register(SizeStyle, true);
      Quill.register(FontStyle, true);

      class CalloutBlot extends Block {
        static create(value) {
          var node = super.create();
          var type = (value && value.type) || (typeof value === "string" ? value : "info");
          node.setAttribute("data-type", type);
          node.classList.add("rtn-callout");
          return node;
        }
        static formats(node) {
          return { type: node.getAttribute("data-type") || "info" };
        }
        format(name, value) {
          if (name === "callout") {
            if (value) this.domNode.setAttribute("data-type", value.type || value);
            else this.replaceWith("block");
          } else {
            super.format(name, value);
          }
        }
      }
      CalloutBlot.blotName = "callout";
      CalloutBlot.tagName = "DIV";
      CalloutBlot.className = "rtn-callout";

      class DividerBlot extends BlockEmbed {
        static create() {
          var node = super.create();
          node.setAttribute("contenteditable", "false");
          return node;
        }
        static value() { return true; }
      }
      DividerBlot.blotName = "divider";
      DividerBlot.tagName = "HR";
      DividerBlot.className = "rtn-divider";

      class ToggleSummary extends Block {}
      ToggleSummary.blotName = "toggle-summary";
      ToggleSummary.tagName = "DIV";
      ToggleSummary.className = "rtn-toggle-summary";

      class ToggleBody extends Block {}
      ToggleBody.blotName = "toggle-body";
      ToggleBody.tagName = "P";
      ToggleBody.className = "rtn-toggle-body";

      class ToggleBlot extends Container {
        static create(value) {
          var node = super.create();
          node.classList.add("rtn-toggle");
          var open = !(value && value.open === false);
          if (open) node.classList.add("open");
          node.setAttribute("data-open", open ? "true" : "false");
          return node;
        }
        static formats(node) {
          return { open: node.getAttribute("data-open") !== "false" };
        }
      }
      ToggleBlot.blotName = "toggle";
      ToggleBlot.tagName = "DIV";
      ToggleBlot.className = "rtn-toggle";
      ToggleBlot.allowedChildren = [ToggleSummary, ToggleBody];
      ToggleSummary.requiredContainer = ToggleBlot;
      ToggleBody.requiredContainer = ToggleBlot;

      class RichImage extends ImageBlot {
        static create(value) {
          var src = value && typeof value === "object" ? value.src : value;
          var node = super.create(src || "");
          if (value && typeof value === "object") {
            if (value.id) node.setAttribute("data-img-id", value.id);
            if (value.alt) node.setAttribute("alt", value.alt);
            if (value.width) node.setAttribute("width", value.width);
            if (value.align) node.classList.add("align-" + value.align);
          }
          return node;
        }
        static formats(node) {
          var formats = ImageBlot.formats ? ImageBlot.formats(node) : {};
          if (typeof formats !== "object" || formats == null) formats = {};
          if (node.hasAttribute("data-img-id")) formats.id = node.getAttribute("data-img-id");
          if (node.hasAttribute("width")) formats.width = node.getAttribute("width");
          if (node.classList.contains("align-left")) formats.align = "left";
          if (node.classList.contains("align-center")) formats.align = "center";
          if (node.classList.contains("align-right")) formats.align = "right";
          return formats;
        }
        static value(node) {
          return {
            src: node.getAttribute("src") || "",
            id: node.getAttribute("data-img-id"),
            alt: node.getAttribute("alt") || "",
            width: node.getAttribute("width"),
            align: node.classList.contains("align-center") ? "center" : node.classList.contains("align-right") ? "right" : node.classList.contains("align-left") ? "left" : null
          };
        }
        format(name, value) {
          if (name === "width") {
            if (value) this.domNode.setAttribute("width", value);
            else this.domNode.removeAttribute("width");
          } else if (name === "align") {
            this.domNode.classList.remove("align-left", "align-center", "align-right");
            if (value) this.domNode.classList.add("align-" + value);
          } else if (name === "id" && value) {
            this.domNode.setAttribute("data-img-id", value);
          } else {
            super.format(name, value);
          }
        }
      }
      RichImage.blotName = "image";
      RichImage.tagName = "IMG";

      Quill.register(CalloutBlot, true);
      Quill.register(DividerBlot, true);
      Quill.register(ToggleSummary, true);
      Quill.register(ToggleBody, true);
      Quill.register(ToggleBlot, true);
      Quill.register(RichImage, true);
    },

    attachMatchers: function (quill) {
      var Delta = Quill.import("delta");
      quill.clipboard.addMatcher("DIV.rtn-callout", function (node, delta) {
        var type = node.getAttribute("data-type") || "info";
        return delta.reduce(function (memo, op) {
          if (typeof op.insert === "string") {
            return memo.insert(op.insert, Object.assign({}, op.attributes, { callout: { type: type } }));
          }
          return memo.push(op);
        }, new Delta());
      });
      quill.clipboard.addMatcher("HR.rtn-divider, HR", function () {
        return new Delta().insert({ divider: true });
      });
      quill.clipboard.addMatcher("DIV.rtn-toggle", function (node, delta) {
        var open = node.getAttribute("data-open") !== "false";
        return delta.reduce(function (memo, op) {
          if (typeof op.insert === "string") {
            return memo.insert(op.insert, Object.assign({}, op.attributes, { toggle: { open: open } }));
          }
          return memo.push(op);
        }, new Delta());
      });
      quill.clipboard.addMatcher("IMG", function (node, delta) {
        var id = node.getAttribute("data-img-id");
        if (!id) return delta;
        return new Delta().insert({
          image: {
            src: node.getAttribute("src") || "",
            id: id,
            alt: node.getAttribute("alt") || "",
            width: node.getAttribute("width") || null,
            align: node.classList.contains("align-center") ? "center" : node.classList.contains("align-right") ? "right" : node.classList.contains("align-left") ? "left" : null
          }
        });
      });
    },

    insertCallout: function (quill, type) {
      var index = blockStart(quill);
      var label = { info: "Info", warning: "Warning", success: "Success", note: "Note" }[type] || "Info";
      quill.insertText(index, label + "\n", "user");
      quill.formatLine(index, label.length + 1, "callout", { type: type }, "user");
      quill.insertText(index + label.length + 1, "\n", "user");
      quill.formatLine(index + label.length + 1, 1, "callout", false, "user");
      quill.setSelection(index + label.length + 1, 0, "silent");
    },

    insertDivider: function (quill) {
      var index = blockStart(quill);
      quill.insertEmbed(index, "divider", true, "user");
      quill.insertText(index + 1, "\n", "user");
      quill.formatLine(index + 1, 1, "callout", false, "user");
      quill.setSelection(index + 2, 0, "silent");
    },

    insertToggle: function (quill) {
      var index = blockStart(quill);
      var summary = "Toggle section";
      var body = "Details";
      quill.insertText(index, summary + "\n" + body + "\n", "user");
      quill.formatLine(index, summary.length + 1, "toggle-summary", true, "user");
      quill.formatLine(index + summary.length + 1, body.length + 1, "toggle-body", true, "user");
      var line = quill.getLine(index)[0];
      if (line && line.parent && line.parent.domNode && line.parent.domNode.classList) {
        line.parent.domNode.classList.add("open");
        line.parent.domNode.setAttribute("data-open", "true");
      }
      var after = index + summary.length + body.length + 2;
      quill.insertText(after, "\n", "user");
      quill.setSelection(index + summary.length, 0, "silent");
    },

    bindToggleClicks: function (quill) {
      quill.root.addEventListener("click", function (e) {
        var summary = e.target.closest && e.target.closest(".rtn-toggle-summary");
        if (!summary) return;
        var toggle = summary.closest(".rtn-toggle");
        if (!toggle) return;
        var rect = summary.getBoundingClientRect();
        if (e.clientX - rect.left > 22) return;
        e.preventDefault();
        toggle.classList.toggle("open");
        toggle.setAttribute("data-open", toggle.classList.contains("open") ? "true" : "false");
        if (RTN.autosave) RTN.autosave.markDirty();
      });

      quill.root.addEventListener("mousedown", function (e) {
        var ui = e.target.closest && e.target.closest("li[data-list] > .ql-ui, li[data-list]");
        if (!ui) return;
        var li = e.target.closest("li[data-list]");
        if (!li) return;
        var uiBox = li.querySelector(".ql-ui");
        var rect = (uiBox || li).getBoundingClientRect();
        if (e.clientX < rect.left - 4 || e.clientX > rect.left + 22) return;
        var state = li.getAttribute("data-list");
        if (state !== "checked" && state !== "unchecked") return;
        e.preventDefault();
        var blot = Quill.find(li);
        if (!blot) return;
        blot.format("list", state === "checked" ? "unchecked" : "checked");
        if (RTN.autosave) RTN.autosave.markDirty();
      });
    }
  };
})(window.RTN = window.RTN || {});
