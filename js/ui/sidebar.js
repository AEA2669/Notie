/* Folder tree, tag list, note rows. */
(function (RTN) {
  "use strict";

  var collapsed = {};

  function noteMenu(note, x, y) {
    var trash = RTN.state.ui.selectedFolderId === "trash";
    if (trash) {
      RTN.menus.showAt(x, y, [
        { label: "Restore", action: function () { RTN.trash.restore(note.id); } },
        { label: "Delete permanently", danger: true, action: function () {
          RTN.dialogs.confirm({ title: "Delete permanently?", message: "This note cannot be recovered.", ok: "Delete", danger: true, onOk: function () { RTN.trash.destroy(note.id); } });
        } }
      ]);
      return;
    }
    RTN.menus.showAt(x, y, [
      { label: "Rename", action: function () {
        RTN.dialogs.prompt({ title: "Rename note", label: "Title", value: note.title || RTN.notes.displayTitle(note), onOk: function (v) { RTN.notes.rename(note.id, v); } });
      } },
      { label: note.pinned ? "Unpin" : "Pin", action: function () { RTN.notes.pin(note.id); } },
      { label: "Move to folder", action: function () { RTN.dialogs.move(note.id); } },
      { label: "Tags", action: function () { RTN.dialogs.tags(note.id); } },
      { label: "Duplicate", action: function () { RTN.notes.duplicate(note.id); } },
      { label: "Export", action: function () { RTN.notes.open(note.id); RTN.dialogs.exportMenu(); } },
      { label: "Version history", action: function () { RTN.notes.open(note.id); RTN.dialogs.versions(); } },
      { sep: true },
      { label: "Delete", danger: true, action: function () { RTN.notes.remove(note.id); } }
    ]);
  }

  function renderFolders(parentId, mount) {
    RTN.folders.children(parentId).forEach(function (folder) {
      var row = document.createElement("button");
      row.type = "button";
      row.className = "folder-row" + (RTN.state.ui.selectedFolderId === folder.id ? " active" : "");
      row.dataset.folderId = folder.id;
      var kids = RTN.folders.children(folder.id);
      row.innerHTML = "<span class=\"twist\">" + (kids.length ? (collapsed[folder.id] ? "▸" : "▾") : "") + "</span>" +
        RTN.icon("folder") + "<span>" + RTN.escapeHtml(folder.name) + "</span><span class=\"folder-count\">" + RTN.folders.count(folder.id) + "</span>";
      row.addEventListener("click", function (e) {
        if (e.target.classList.contains("twist") && kids.length) {
          collapsed[folder.id] = !collapsed[folder.id];
          RTN.sidebar.render();
          return;
        }
        RTN.state.ui.selectedFolderId = folder.id;
        RTN.state.ui.selectedTag = null;
        RTN.sidebar.render();
      });
      row.addEventListener("contextmenu", function (e) {
        e.preventDefault();
        RTN.menus.showAt(e.clientX, e.clientY, [
          { label: "New subfolder", action: function () {
            RTN.dialogs.prompt({ title: "New folder", label: "Name", value: "New folder", onOk: function (v) { RTN.folders.create(v, folder.id); } });
          } },
          { label: "Rename", action: function () {
            RTN.dialogs.prompt({ title: "Rename folder", label: "Name", value: folder.name, onOk: function (v) { RTN.folders.rename(folder.id, v); } });
          } },
          { label: "Delete folder", danger: true, action: function () {
            RTN.dialogs.confirm({ title: "Delete folder?", message: "Notes in this folder move to All notes.", ok: "Delete", danger: true, onOk: function () { RTN.folders.remove(folder.id); } });
          } }
        ]);
      });
      row.addEventListener("dragover", function (e) { e.preventDefault(); });
      row.addEventListener("drop", function (e) {
        e.preventDefault();
        var id = e.dataTransfer.getData("text/note-id");
        if (id) RTN.notes.move(id, folder.id);
      });
      mount.appendChild(row);
      if (kids.length && !collapsed[folder.id]) {
        var wrap = document.createElement("div");
        wrap.className = "folder-children";
        renderFolders(folder.id, wrap);
        mount.appendChild(wrap);
      }
    });
  }

  RTN.sidebar = {
    render: function () {
      var foldersEl = document.getElementById("folder-tree");
      var tagsEl = document.getElementById("tag-list");
      var notesEl = document.getElementById("note-list");
      if (!foldersEl) return;

      foldersEl.innerHTML = "";
      [["all", "All notes"], ["pinned", "Pinned"]].forEach(function (pair) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "folder-row" + (RTN.state.ui.selectedFolderId === pair[0] && !RTN.state.ui.selectedTag ? " active" : "");
        var count = pair[0] === "all" ? RTN.state.notes.size : Array.from(RTN.state.notes.values()).filter(function (n) { return n.pinned; }).length;
        btn.innerHTML = RTN.icon(pair[0] === "pinned" ? "pin" : "folder") + "<span>" + pair[1] + "</span><span class=\"folder-count\">" + count + "</span>";
        btn.onclick = function () {
          RTN.state.ui.selectedFolderId = pair[0];
          RTN.state.ui.selectedTag = null;
          RTN.sidebar.render();
        };
        btn.addEventListener("dragover", function (e) { e.preventDefault(); });
        btn.addEventListener("drop", function (e) {
          e.preventDefault();
          var id = e.dataTransfer.getData("text/note-id");
          if (id && pair[0] === "all") RTN.notes.move(id, null);
        });
        foldersEl.appendChild(btn);
      });
      renderFolders(null, foldersEl);

      tagsEl.innerHTML = "";
      if (!RTN.state.tags.length) tagsEl.innerHTML = "<div class=\"empty-state\">No tags yet</div>";
      RTN.state.tags.forEach(function (tag) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tag-row" + (RTN.state.ui.selectedTag === tag.name ? " active" : "");
        btn.innerHTML = RTN.icon("tag") + "<span>#" + RTN.escapeHtml(tag.name) + "</span><span class=\"tag-count\">" + RTN.tags.count(tag.name) + "</span>";
        btn.onclick = function () { RTN.tags.select(tag.name); RTN.sidebar.render(); };
        tagsEl.appendChild(btn);
      });

      var trashBtn = document.getElementById("btn-trash");
      trashBtn.classList.toggle("active", RTN.state.ui.selectedFolderId === "trash");
      document.getElementById("trash-count").textContent = RTN.state.trash.length ? String(RTN.state.trash.length) : "";

      notesEl.innerHTML = "";
      var list = RTN.notes.visible();
      if (!list.length) {
        notesEl.innerHTML = "<div class=\"empty-state\">" + (RTN.state.ui.selectedFolderId === "trash" ? "Trash is empty" : "No notes") + "</div>";
        return;
      }
      list.forEach(function (note) {
        var row = document.createElement("button");
        row.type = "button";
        row.className = "note-row" + (note.id === RTN.state.ui.activeNoteId ? " selected" : "");
        row.draggable = RTN.state.ui.selectedFolderId !== "trash";
        row.innerHTML =
          "<span class=\"title\">" + (note.pinned ? "<span class=\"pin\">" + RTN.icon("pin") + "</span> " : "") + RTN.escapeHtml(RTN.notes.displayTitle(note)) + "</span>" +
          "<span class=\"date\">" + RTN.escapeHtml(RTN.formatDate(note.updatedAt || note.deletedAt)) + "</span>" +
          "<span class=\"preview\">" + RTN.escapeHtml(note.preview || "Empty note") + "</span>";
        row.addEventListener("click", function () {
          if (RTN.state.ui.selectedFolderId === "trash") {
            RTN.dialogs.confirm({
              title: RTN.notes.displayTitle(note),
              message: "Restore this note from Trash?",
              ok: "Restore",
              onOk: function () { RTN.trash.restore(note.id); }
            });
            return;
          }
          RTN.notes.open(note.id);
        });
        row.addEventListener("contextmenu", function (e) {
          e.preventDefault();
          noteMenu(note, e.clientX, e.clientY);
        });
        var pressTimer = null;
        row.addEventListener("touchstart", function (e) {
          var t = e.touches[0];
          pressTimer = setTimeout(function () { noteMenu(note, t.clientX, t.clientY); }, 550);
        }, { passive: true });
        row.addEventListener("touchend", function () { clearTimeout(pressTimer); });
        row.addEventListener("dragstart", function (e) {
          e.dataTransfer.setData("text/note-id", note.id);
        });
        notesEl.appendChild(row);
      });
    }
  };

  RTN.ui = RTN.ui || {};
  RTN.ui.renderNoteMeta = function () {
    var mount = document.getElementById("note-meta");
    var note = RTN.notes.current();
    if (!mount || !note) return;
    mount.innerHTML = "";
    (note.tags || []).forEach(function (tag) {
      var chip = document.createElement("span");
      chip.className = "chip";
      chip.textContent = "#" + tag;
      mount.appendChild(chip);
    });
    var add = document.createElement("button");
    add.type = "button";
    add.className = "chip";
    add.textContent = note.tags && note.tags.length ? "Edit tags" : "Add tags";
    add.onclick = function () { RTN.dialogs.tags(note.id); };
    mount.appendChild(add);
  };

  RTN.on("notes:listChanged", function () { RTN.sidebar.render(); RTN.tabs && RTN.tabs.render(); });
})(window.RTN = window.RTN || {});
