/* Paste pre-processing and DOMPurify sanitizing. */
(function (RTN) {
  "use strict";

  var ALLOWED_TAGS = [
    "p", "br", "div", "span", "strong", "b", "em", "i", "u", "s", "strike", "sub", "sup",
    "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "pre", "code",
    "ul", "ol", "li", "a", "img", "hr",
    "table", "thead", "tbody", "tfoot", "tr", "td", "th", "colgroup", "col", "caption",
    "details", "summary", "figure", "figcaption"
  ];

  var ALLOWED_ATTR = [
    "style", "class", "href", "target", "rel", "src", "alt", "title", "width", "height",
    "align", "valign", "bgcolor", "border", "cellspacing", "cellpadding",
    "colspan", "rowspan", "span", "start", "type", "checked", "open",
    "data-img-id", "data-row", "data-cell", "data-type", "data-list", "data-checked",
    "data-align", "data-language", "spellcheck", "dir", "id"
  ];

  function parseDecls(cssText) {
    var out = {};
    String(cssText || "").split(";").forEach(function (part) {
      var idx = part.indexOf(":");
      if (idx < 1) return;
      var prop = part.slice(0, idx).trim().toLowerCase();
      var val = part.slice(idx + 1).trim();
      if (!prop || !val) return;
      if (/expression|javascript:|behavior\s*:/i.test(val)) return;
      if (/url\s*\(/i.test(val) && !/url\s*\(\s*['"]?data:image\//i.test(val)) return;
      out[prop] = val;
    });
    return out;
  }

  function declsToText(map) {
    return Object.keys(map).map(function (k) { return k + ": " + map[k]; }).join("; ");
  }

  function parseStylesheet(css) {
    var rules = [];
    var cleaned = String(css || "").replace(/\/\*[\s\S]*?\*\//g, "");
    var re = /([^{}]+)\{([^{}]+)\}/g;
    var m;
    while ((m = re.exec(cleaned))) {
      var selectors = m[1].split(",").map(function (s) { return s.trim(); }).filter(Boolean);
      var decls = parseDecls(m[2]);
      selectors.forEach(function (sel) {
        if (!sel || sel.charAt(0) === "@") return;
        rules.push({ selector: sel, decls: decls });
      });
    }
    return rules;
  }

  function inlineStylesheets(doc) {
    var rules = [];
    Array.prototype.forEach.call(doc.querySelectorAll("style"), function (styleEl) {
      rules = rules.concat(parseStylesheet(styleEl.textContent || ""));
      styleEl.remove();
    });
    rules.forEach(function (rule) {
      var nodes;
      try { nodes = doc.querySelectorAll(rule.selector); } catch (err) { return; }
      Array.prototype.forEach.call(nodes, function (el) {
        var current = parseDecls(el.getAttribute("style") || "");
        var merged = Object.assign({}, rule.decls, current);
        el.setAttribute("style", declsToText(merged));
      });
    });
  }

  function normalizeOffice(doc) {
    Array.prototype.forEach.call(doc.querySelectorAll("*"), function (el) {
      // Drop Office namespace tags by unwrapping later if unknown; convert bgcolor.
      if (el.hasAttribute("bgcolor") && !/background/i.test(el.getAttribute("style") || "")) {
        var style = el.getAttribute("style") || "";
        el.setAttribute("style", (style ? style + "; " : "") + "background-color: " + el.getAttribute("bgcolor"));
      }
      if (el.tagName === "FONT") {
        var span = doc.createElement("span");
        var styles = [];
        if (el.getAttribute("color")) styles.push("color: " + el.getAttribute("color"));
        if (el.getAttribute("face")) styles.push("font-family: " + el.getAttribute("face"));
        if (el.getAttribute("size")) {
          var sizeMap = { 1: "10px", 2: "13px", 3: "16px", 4: "18px", 5: "24px", 6: "32px", 7: "48px" };
          styles.push("font-size: " + (sizeMap[el.getAttribute("size")] || "16px"));
        }
        if (styles.length) span.setAttribute("style", styles.join("; "));
        while (el.firstChild) span.appendChild(el.firstChild);
        el.parentNode.replaceChild(span, el);
      }
    });

    // Unwrap Office o:p and similar unknown tags that survived as elements with a colon.
    Array.prototype.slice.call(doc.querySelectorAll("*")).forEach(function (el) {
      if (el.tagName.indexOf(":") !== -1 || el.tagName === "O:P") {
        var parent = el.parentNode;
        while (el.firstChild) parent.insertBefore(el.firstChild, el);
        parent.removeChild(el);
      }
    });

    // Convert simple Word list paragraphs.
    var lists = [];
    Array.prototype.forEach.call(doc.querySelectorAll("p"), function (p) {
      var style = p.getAttribute("style") || "";
      var cls = p.getAttribute("class") || "";
      if (!/mso-list/i.test(style) && !/MsoList/i.test(cls)) return;
      lists.push(p);
    });
    lists.forEach(function (p) {
      var text = (p.textContent || "").replace(/^\s*[\u00b7\u2022\u25cf\u25cb\u25aa\-]\s*/, "");
      var li = doc.createElement("li");
      li.innerHTML = p.innerHTML.replace(/^\s*(?:<[^>]+>)*\s*[\u00b7\u2022\u25cf\u25cb\u25aa\-]\s*/, "");
      if (!li.textContent.trim()) li.textContent = text;
      var ul = doc.createElement("ul");
      ul.appendChild(li);
      p.parentNode.replaceChild(ul, p);
    });
  }

  function stripLocalImages(doc) {
    Array.prototype.forEach.call(doc.querySelectorAll("img"), function (img) {
      var src = img.getAttribute("src") || "";
      if (/^file:/i.test(src) || /^cid:/i.test(src)) {
        var note = doc.createElement("span");
        note.textContent = "[Image not available from the original document]";
        img.parentNode.replaceChild(note, img);
      }
    });
  }

  RTN.sanitize = {
    preparePasteHtml: function (html) {
      var doc = new DOMParser().parseFromString(html, "text/html");
      inlineStylesheets(doc);
      normalizeOffice(doc);
      stripLocalImages(doc);
      return RTN.sanitize.clean(doc.body.innerHTML);
    },

    clean: function (html) {
      var clean = DOMPurify.sanitize(html || "", {
        ALLOWED_TAGS: ALLOWED_TAGS,
        ALLOWED_ATTR: ALLOWED_ATTR,
        ALLOW_DATA_ATTR: false,
        FORBID_TAGS: ["script", "iframe", "object", "embed", "form", "input", "link", "meta", "base", "style"],
        FORBID_ATTR: ["onerror", "onload", "onclick", "onmouseover"],
        ADD_ATTR: ["target"]
      });
      var doc = new DOMParser().parseFromString(clean, "text/html");
      Array.prototype.forEach.call(doc.querySelectorAll("*"), function (el) {
        Array.prototype.slice.call(el.attributes).forEach(function (attr) {
          if (/^on/i.test(attr.name)) el.removeAttribute(attr.name);
        });
        if (el.hasAttribute("href")) {
          var href = el.getAttribute("href") || "";
          if (/^\s*javascript:/i.test(href) || /^\s*data:/i.test(href)) el.removeAttribute("href");
          else {
            el.setAttribute("target", "_blank");
            el.setAttribute("rel", "noopener noreferrer");
          }
        }
        if (el.hasAttribute("style")) {
          var safe = declsToText(parseDecls(el.getAttribute("style")));
          if (safe) el.setAttribute("style", safe);
          else el.removeAttribute("style");
        }
      });
      return doc.body.innerHTML;
    },

    cleanSvg: function (svgText) {
      return DOMPurify.sanitize(svgText, { USE_PROFILES: { svg: true, svgFilters: true } });
    }
  };

  DOMPurify.addHook("uponSanitizeAttribute", function (node, data) {
    if (data.attrName === "href" && /^\s*javascript:/i.test(data.attrValue || "")) {
      data.keepAttr = false;
    }
  });
})(window.RTN = window.RTN || {});
