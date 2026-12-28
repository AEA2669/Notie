/* Custom table sort, filter, fill, duplicate, clear. */
(function (RTN) {
  "use strict";

  var filters = new WeakMap();
  var toolsBtn = null;
  var pill = null;

  function currentTable() {
    var quill = RTN.editor.quill;
    var sel = quill.getSelection();
    var node = null;
    if (sel) {
      try {
        var leaf = quill.getLeaf(sel.index);
        node = leaf && leaf[0] && leaf[0].domNode;
      } catch (err) {
        node = null;
      }
    }
    if (!node) {
      var native = window.getSelection();
      node = native && native.anchorNode;
    }
    var el = node && (node.nodeType === 1 ? node : node.parentElement);
    var cell = el && el.closest && el.closest("td, th");
    var table = cell && cell.closest("table");
    return { table: table, cell: cell, row: cell && cell.parentElement };
  }

  function cellText(cell) {
    return (cell && (cell.innerText || cell.textContent) || "").replace(/\s+/g, " ").trim();
  }

  function columnIndex(row, cell) {
    var cells = Array.prototype.slice.call(row.children);
    var idx = 0;
    for (var i = 0; i < cells.length; i++) {
      if (cells[i] === cell) return idx;
      idx += parseInt(cells[i].getAttribute("colspan") || "1", 10);
    }
    return 0;
  }

  function cellAt(row, col) {
    var idx = 0;
    var cells = Array.prototype.slice.call(row.children);
    for (var i = cells.length - 1; i >= 0; i--) {
      // walk forward instead
    }
    for (var j = 0; j < cells.length; j++) {
      var span = parseInt(cells[j].getAttribute("colspan") || "1", 10);
      if (col >= idx && col < idx + span) return cells[j];
      idx += span;
    }
    return null;
  }

  function hasMerges(table) {
    return Array.prototype.some.call(table.querySelectorAll("td, th"), function (cell) {
      return (parseInt(cell.getAttribute("colspan") || "1", 10) > 1) || (parseInt(cell.getAttribute("rowspan") || "1", 10) > 1);
    });
  }

  function bodyRows(table) {
    var body = table.tBodies[0] || table;
    return Array.prototype.slice.call(body.querySelectorAll(":scope > tr"));
  }

  function headerRows(table) {
    if (table.tHead) return Array.prototype.slice.call(table.tHead.querySelectorAll("tr"));
    return [];
  }

  function compareValues(a, b, dir) {
    var ae = !a, be = !b;
    if (ae && be) return 0;
    if (ae) return 1;
    if (be) return -1;
    var an = parseNumber(a);
    var bn = parseNumber(b);
    var result;
    if (an != null && bn != null) result = an - bn;
    else {
      var ad = Date.parse(a);
      var bd = Date.parse(b);
      if (!isNaN(ad) && !isNaN(bd) && /\d/.test(a) && /\d/.test(b) && /[:\-\/]|am|pm/i.test(a + b)) result = ad - bd;
      else result = a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
    }
    return dir === "desc" ? -result : result;
  }

  function parseNumber(value) {
    var s = String(value).replace(/[$€£¥,%\s,]/g, "");
    if (!s || !/^-?\d+(\.\d+)?$/.test(s)) return null;
    return parseFloat(s);
  }

  function replaceTable(table, newTableHtml) {
    var quill = RTN.editor.quill;
    var tables = Array.prototype.slice.call(quill.root.querySelectorAll("table"));
    var idx = tables.indexOf(table);
    var holder = document.createElement("div");
    holder.innerHTML = RTN.editor.getHtml();
    var savedTables = holder.querySelectorAll("table");
    if (idx < 0 || !savedTables[idx]) return;
    savedTables[idx].outerHTML = newTableHtml;
    RTN.editor.loadHtml(holder.innerHTML).then(function () {
      RTN.autosave.markDirty();
    });
  }

  function stampRow(row) {
    var id = "r" + Math.random().toString(36).slice(2, 8);
    row.setAttribute("data-row", id);
    Array.prototype.forEach.call(row.children, function (cell, i) {
      cell.setAttribute("data-row", id);
      var block = cell.querySelector("[data-cell]");
      var cid = id + "-" + i;
      if (block) block.setAttribute("data-cell", cid);
      Array.prototype.forEach.call(cell.querySelectorAll("[data-cell]"), function (el) {
        el.setAttribute("data-cell", cid);
      });
    });
  }

  RTN.tableTools = {
    current: currentTable,

    sync: function () {
      var info = currentTable();
      var shell = document.getElementById("editor-shell");
      if (!toolsBtn) toolsBtn = document.getElementById("table-tools-btn");
      if (!pill) pill = document.getElementById("filter-pill");
      if (!info.table) {
        toolsBtn.classList.add("hidden");
        pill.classList.add("hidden");
        return;
      }
      var sr = shell.getBoundingClientRect();
      var tr = info.table.getBoundingClientRect();
      toolsBtn.classList.remove("hidden");
      toolsBtn.style.left = Math.max(8, tr.right - sr.left + shell.scrollLeft - 92) + "px";
      toolsBtn.style.top = Math.max(8, tr.top - sr.top + shell.scrollTop - 30) + "px";
      var state = filters.get(info.table);
      if (state && state.active) {
        pill.classList.remove("hidden");
        pill.style.left = Math.max(8, tr.left - sr.left + shell.scrollLeft) + "px";
        pill.style.top = Math.max(8, tr.top - sr.top + shell.scrollTop - 26) + "px";
      } else {
        pill.classList.add("hidden");
      }
    },

    reapplyFilters: function () {
      // Filters are view-only and reset on reload.
    },

    sort: function (dir) {
      var info = currentTable();
      if (!info.table || !info.cell) {
        RTN.toast("Click a table cell first");
        return;
      }
      if (hasMerges(info.table)) {
        RTN.toast("Unmerge cells before sorting");
        return;
      }
      var col = columnIndex(info.row, info.cell);
      var clone = info.table.cloneNode(true);
      var heads = headerRows(clone);
      var rows = bodyRows(clone);
      var keepHeader = heads.length > 0;
      var sortable = rows.slice();
      if (!keepHeader && sortable.length && sortable[0].querySelector("th")) {
        keepHeader = true;
        sortable.shift();
      } else if (!keepHeader && sortable.length > 1) {
        // Keep the first body row in place only when the table menu marked a header row.
        var first = sortable[0];
        if (first.classList.contains("ql-table-header-row") || first.parentElement.tagName === "THEAD") {
          keepHeader = true;
          sortable.shift();
        }
      }
      sortable.sort(function (ra, rb) {
        return compareValues(cellText(cellAt(ra, col)), cellText(cellAt(rb, col)), dir);
      });
      var body = clone.tBodies[0];
      if (!body) {
        body = document.createElement("tbody");
        clone.appendChild(body);
      }
      var fixed = [];
      if (!clone.tHead && keepHeader && rows[0]) fixed.push(rows[0]);
      body.innerHTML = "";
      fixed.concat(sortable).forEach(function (row) { body.appendChild(row); });
      replaceTable(info.table, clone.outerHTML);
    },

    openFilter: function () {
      var info = currentTable();
      if (!info.table || !info.cell) {
        RTN.toast("Click a table cell first");
        return;
      }
      var col = columnIndex(info.row, info.cell);
      var rows = bodyRows(info.table);
      if (headerRows(info.table).length === 0 && rows.length && rows[0].querySelector("th")) rows = rows.slice(1);
      var counts = {};
      rows.forEach(function (row) {
        var value = cellText(cellAt(row, col)) || "(blank)";
        counts[value] = (counts[value] || 0) + 1;
      });
      RTN.dialogs.filterTable({
        column: col,
        values: counts,
        onApply: function (selected, contains) {
          RTN.tableTools.applyFilter(info.table, col, selected, contains);
        },
        onClear: function () { RTN.tableTools.clearFilter(info.table); }
      });
    },

    applyFilter: function (table, col, selected, contains) {
      var rows = bodyRows(table);
      var start = 0;
      if (!table.tHead && rows[0] && rows[0].querySelector("th")) start = 1;
      var needle = (contains || "").toLowerCase();
      rows.forEach(function (row, i) {
        if (i < start) {
          row.classList.remove("rtn-row-filtered");
          return;
        }
        var value = cellText(cellAt(row, col)) || "(blank)";
        var ok = !selected || selected[value];
        if (ok && needle && value.toLowerCase().indexOf(needle) === -1) ok = false;
        row.classList.toggle("rtn-row-filtered", !ok);
      });
      filters.set(table, { active: true, col: col, selected: selected, contains: contains });
      RTN.tableTools.sync();
    },

    clearFilter: function (table) {
      table = table || currentTable().table;
      if (!table) return;
      Array.prototype.forEach.call(table.querySelectorAll("tr.rtn-row-filtered"), function (row) {
        row.classList.remove("rtn-row-filtered");
      });
      filters.delete(table);
      RTN.tableTools.sync();
    },

    fill: function (color) {
      var info = currentTable();
      if (!info.table) return;
      var selected = info.table.querySelectorAll("td.ql-cell-selected, th.ql-cell-selected, td.ql-cell-focused, th.ql-cell-focused");
      var cells = selected.length ? selected : (info.cell ? [info.cell] : []);
      Array.prototype.forEach.call(cells, function (cell) {
        cell.style.backgroundColor = color;
      });
      RTN.autosave.markDirty();
    },

    duplicateRow: function () {
      var info = currentTable();
      if (!info.row || !info.table) return;
      if (hasMerges(info.table)) {
        RTN.toast("Unmerge cells before duplicating a row");
        return;
      }
      var clone = info.table.cloneNode(true);
      var rows = Array.prototype.slice.call(clone.querySelectorAll("tr"));
      var liveRows = Array.prototype.slice.call(info.table.querySelectorAll("tr"));
      var idx = liveRows.indexOf(info.row);
      var copy = rows[idx].cloneNode(true);
      stampRow(copy);
      rows[idx].parentNode.insertBefore(copy, rows[idx].nextSibling);
      replaceTable(info.table, clone.outerHTML);
    },

    duplicateColumn: function () {
      var info = currentTable();
      if (!info.table || !info.cell) return;
      if (hasMerges(info.table)) {
        RTN.toast("Unmerge cells before duplicating a column");
        return;
      }
      var col = columnIndex(info.row, info.cell);
      var clone = info.table.cloneNode(true);
      Array.prototype.forEach.call(clone.querySelectorAll("tr"), function (row) {
        var cell = cellAt(row, col);
        if (!cell) return;
        var copy = cell.cloneNode(true);
        cell.parentNode.insertBefore(copy, cell.nextSibling);
      });
      Array.prototype.forEach.call(clone.querySelectorAll("tr"), stampRow);
      replaceTable(info.table, clone.outerHTML);
    },

    clearContents: function () {
      var info = currentTable();
      if (!info.table) return;
      var selected = info.table.querySelectorAll("td.ql-cell-selected, th.ql-cell-selected, td.ql-cell-focused, th.ql-cell-focused");
      var cells = selected.length ? selected : (info.cell ? [info.cell] : []);
      Array.prototype.forEach.call(cells, function (cell) {
        Array.prototype.forEach.call(cell.querySelectorAll("p, div"), function (block) {
          block.innerHTML = "<br>";
        });
        if (!cell.querySelector("p, div")) cell.textContent = "";
      });
      // Reload so Quill's blot tree matches the emptied cells.
      var html = info.table.outerHTML;
      replaceTable(info.table, html);
    },

    openMenu: function (anchor) {
      RTN.menus.show(anchor, [
        { label: "Sort A → Z", action: function () { RTN.tableTools.sort("asc"); } },
        { label: "Sort Z → A", action: function () { RTN.tableTools.sort("desc"); } },
        { label: "Filter…", action: function () { RTN.tableTools.openFilter(); } },
        { label: "Clear filter", action: function () { RTN.tableTools.clearFilter(); } },
        { sep: true },
        { label: "Fill color…", action: function () { RTN.dialogs.pickColor(function (c) { RTN.tableTools.fill(c); }); } },
        { label: "Duplicate row", action: function () { RTN.tableTools.duplicateRow(); } },
        { label: "Duplicate column", action: function () { RTN.tableTools.duplicateColumn(); } },
        { label: "Clear contents", action: function () { RTN.tableTools.clearContents(); } }
      ]);
    }
  };
})(window.RTN = window.RTN || {});
