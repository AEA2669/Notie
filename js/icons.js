/* Inline SVG icon set. Stroke icons, 16px, currentColor. */
(function (RTN) {
  "use strict";

  function svg(body) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + body + "</svg>";
  }

  RTN.icons = {
    menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>'),
    search: svg('<circle cx="11" cy="11" r="6"/><path d="M20 20l-3.5-3.5"/>'),
    settings: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9c.3.6.9 1 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    sun: svg('<circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.1 5.1l1.6 1.6M17.3 17.3l1.6 1.6M18.9 5.1l-1.6 1.6M6.7 17.3l-1.6 1.6"/>'),
    moon: svg('<path d="M15.2 3.4A8.4 8.4 0 1 0 20.6 15 6.6 6.6 0 0 1 15.2 3.4z" fill="currentColor" stroke="none"/>'),
    undo: svg('<path d="M9 8H5V4"/><path d="M5 8a8 8 0 1 1-1 6"/>'),
    redo: svg('<path d="M15 8h4V4"/><path d="M19 8a8 8 0 1 0 1 6"/>'),
    bold: svg('<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z"/>'),
    italic: svg('<path d="M10 5h8M6 19h8M14 5l-4 14"/>'),
    underline: svg('<path d="M7 5v7a5 5 0 0 0 10 0V5M5 20h14"/>'),
    strike: svg('<path d="M5 12h14M8 7c.6-1.4 2-2 4-2 2.4 0 4 1.2 4 3 0 1.2-.6 2-2 2.6M8 16.5c.7 1.4 2.2 2.5 4.2 2.5 2.3 0 3.8-1.1 3.8-2.8"/>'),
    sub: svg('<path d="M4 7h8M8 7v10"/><path d="M15 17h5l-5 4h5"/>'),
    super: svg('<path d="M4 10h8M8 10v10"/><path d="M15 6h5l-5 4h5"/>'),
    color: svg('<path d="M5 19h14"/><path d="M8 15l4-10 4 10M9.2 12h5.6"/>'),
    highlight: svg('<path d="M4 20h16"/><path d="M8 16l8-8 3 3-8 8H8z"/>'),
    h1: svg('<path d="M5 6v12M13 6v12M5 12h8M17 10l2-1v9"/>'),
    h2: svg('<path d="M4 6v12M11 6v12M4 12h7M15 10c.4-1.2 1.4-2 2.7-2 1.6 0 2.6 1 2.6 2.3 0 2.4-5.3 2.6-5.3 5.7H20"/>'),
    h3: svg('<path d="M4 6v12M11 6v12M4 12h7M15.2 9.2c.5-1 1.5-1.7 2.7-1.7 1.5 0 2.5.9 2.5 2.1 0 1.2-1 1.9-2.3 1.9h-.6M15.2 16.6c.5 1 1.5 1.7 2.8 1.7 1.6 0 2.6-1 2.6-2.3 0-1.3-1.1-2.1-2.6-2.1"/>'),
    bullet: svg('<path d="M9 7h11M9 12h11M9 17h11"/><circle cx="5" cy="7" r="1.2" fill="currentColor" stroke="none"/><circle cx="5" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="5" cy="17" r="1.2" fill="currentColor" stroke="none"/>'),
    number: svg('<path d="M10 7h10M10 12h10M10 17h10M5 6v4M4 10h2M4.2 15.5c.4-.6 1.6-.6 1.8.2.2.8-1.8 1.4-1.8 2.3H6.2"/>'),
    check: svg('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 12l3 3 5-6"/>'),
    outdent: svg('<path d="M4 6h16M12 12h8M4 18h16M8 9l-4 3 4 3"/>'),
    indent: svg('<path d="M4 6h16M12 12h8M4 18h16M4 9l4 3-4 3"/>'),
    alignLeft: svg('<path d="M4 7h16M4 12h10M4 17h16"/>'),
    alignCenter: svg('<path d="M4 7h16M7 12h10M4 17h16"/>'),
    alignRight: svg('<path d="M4 7h16M10 12h10M4 17h16"/>'),
    alignJustify: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
    link: svg('<path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1"/>'),
    image: svg('<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.4"/><path d="M4 16l5-4 4 3 3-2 4 3"/>'),
    table: svg('<rect x="4" y="5" width="16" height="14" rx="1"/><path d="M4 10h16M4 15h16M10 5v14M15 5v14"/>'),
    blocks: svg('<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>'),
    quote: svg('<path d="M8 17H5a3 3 0 0 1-3-3V9a4 4 0 0 1 4-4h1v4H6a1 1 0 0 0-1 1v1h3zM19 17h-3a3 3 0 0 1-3-3V9a4 4 0 0 1 4-4h1v4h-1a1 1 0 0 0-1 1v1h3z"/>'),
    code: svg('<path d="M8 8l-4 4 4 4M16 8l4 4-4 4"/>'),
    clear: svg('<path d="M5 7h9l5 5-6 6H8L4 13z"/><path d="M9 17h10"/>'),
    find: svg('<circle cx="11" cy="11" r="6"/><path d="M20 20l-3.5-3.5"/>'),
    zoomOut: svg('<circle cx="11" cy="11" r="6"/><path d="M20 20l-3.5-3.5M8 11h6"/>'),
    zoomIn: svg('<circle cx="11" cy="11" r="6"/><path d="M20 20l-3.5-3.5M11 8v6M8 11h6"/>'),
    more: svg('<circle cx="6" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="18" cy="12" r="1.3" fill="currentColor" stroke="none"/>'),
    export: svg('<path d="M12 4v10M8 8l4-4 4 4"/><path d="M5 14v5h14v-5"/>'),
    pin: svg('<path d="M9 4h6l-1 6 3 3H7l3-3z"/><path d="M12 13v7"/>'),
    trash: svg('<path d="M5 7h14M9 7V5h6v2M8 7l1 12h6l1-12"/>'),
    folder: svg('<path d="M4 7h6l2 2h8v9H4z"/>'),
    tag: svg('<path d="M4 12V5h7l9 9-7 7z"/><circle cx="8" cy="8" r="1.2" fill="currentColor" stroke="none"/>'),
    close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    chevron: svg('<path d="M9 6l6 6-6 6"/>'),
    history: svg('<path d="M4 12a8 8 0 1 0 2.3-5.6"/><path d="M4 5v4h4M12 8v5l3 2"/>'),
    copy: svg('<rect x="8" y="8" width="11" height="11" rx="1"/><path d="M5 15V5h10"/>'),
    save: svg('<path d="M5 5h11l3 3v11H5z"/><path d="M8 5v5h8V5M8 19v-6h8v6"/>'),
    download: svg('<path d="M12 4v11M8 11l4 4 4-4"/><path d="M5 19h14"/>'),
    restore: svg('<path d="M4 12a8 8 0 1 0 2.2-5.5"/><path d="M4 4v5h5"/>'),
    info: svg('<circle cx="12" cy="12" r="8"/><path d="M12 11v5M12 8h.01"/>')
  };

  RTN.icon = function (name) {
    return RTN.icons[name] || "";
  };
})(window.RTN = window.RTN || {});
