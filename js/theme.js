/* Dark / Light / System theme switching and accent colors. */
(function (RTN) {
  "use strict";

  var media = window.matchMedia ? window.matchMedia("(prefers-color-scheme: light)") : null;

  var accents = {
    blue: {
      dark: { accent: "#5AA2FF", hover: "#7DB6FF", soft: "rgba(90, 162, 255, 0.18)", selected: "#2F3B52" },
      light: { accent: "#1F6FEB", hover: "#1858C4", soft: "rgba(31, 111, 235, 0.12)", selected: "#E3EEFF" }
    },
    teal: {
      dark: { accent: "#3DCCC7", hover: "#6EDDD9", soft: "rgba(61, 204, 199, 0.18)", selected: "#243C3C" },
      light: { accent: "#0F766E", hover: "#0B5F59", soft: "rgba(15, 118, 110, 0.12)", selected: "#D8F3F0" }
    },
    violet: {
      dark: { accent: "#B59CFF", hover: "#C9B6FF", soft: "rgba(181, 156, 255, 0.18)", selected: "#35304A" },
      light: { accent: "#6D4AFF", hover: "#5736E0", soft: "rgba(109, 74, 255, 0.12)", selected: "#ECE7FF" }
    },
    rose: {
      dark: { accent: "#FF8FB3", hover: "#FFB0C8", soft: "rgba(255, 143, 179, 0.18)", selected: "#4A303A" },
      light: { accent: "#C43B6E", hover: "#A32E5A", soft: "rgba(196, 59, 110, 0.12)", selected: "#FDE7EF" }
    },
    amber: {
      dark: { accent: "#F0B429", hover: "#F6C85A", soft: "rgba(240, 180, 41, 0.18)", selected: "#433820" },
      light: { accent: "#B45309", hover: "#92400E", soft: "rgba(180, 83, 9, 0.12)", selected: "#FDE8CF" }
    },
    green: {
      dark: { accent: "#5DCAA5", hover: "#86D9BC", soft: "rgba(93, 202, 165, 0.18)", selected: "#243C34" },
      light: { accent: "#0F7B4C", hover: "#0B633D", soft: "rgba(15, 123, 76, 0.12)", selected: "#DDF5E8" }
    }
  };

  function resolved(theme) {
    if (theme === "system") return media && media.matches ? "light" : "dark";
    return theme === "light" ? "light" : "dark";
  }

  RTN.theme = {
    accents: accents,

    applyAccent: function () {
      var name = (RTN.state.settings && RTN.state.settings.accent) || "blue";
      var palette = accents[name] || accents.blue;
      var tone = palette[resolved((RTN.state.settings && RTN.state.settings.theme) || "system")];
      var root = document.documentElement.style;
      root.setProperty("--accent", tone.accent);
      root.setProperty("--accent-hover", tone.hover);
      root.setProperty("--accent-soft", tone.soft);
      root.setProperty("--bg-selected", tone.selected);
    },

    apply: function (theme) {
      var next = theme || (RTN.state.settings && RTN.state.settings.theme) || "system";
      document.documentElement.setAttribute("data-theme", resolved(next));
      document.documentElement.setAttribute("data-theme-pref", next);
      RTN.theme.applyAccent();
      var dark = resolved(next) === "dark";
      ["btn-theme", "btn-theme-tabs"].forEach(function (id) {
        var btn = document.getElementById(id);
        if (!btn) return;
        btn.innerHTML = (dark ? RTN.icon("sun") : RTN.icon("moon")) + '<span class="theme-label">' + (dark ? "Light" : "Dark") + "</span>";
        btn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
        btn.title = dark ? "Switch to light theme" : "Switch to dark theme";
      });
    },

    toggle: function () {
      var current = resolved(RTN.state.settings.theme);
      RTN.state.settings.theme = current === "dark" ? "light" : "dark";
      RTN.storage.saveSettings();
      RTN.theme.apply(RTN.state.settings.theme);
      RTN.emit("settings:changed", RTN.state.settings);
    },

    init: function () {
      RTN.theme.apply(RTN.state.settings.theme);
      if (media) {
        var onChange = function () {
          if (RTN.state.settings.theme === "system") RTN.theme.apply("system");
        };
        if (media.addEventListener) media.addEventListener("change", onChange);
        else if (media.addListener) media.addListener(onChange);
      }
    }
  };
})(window.RTN = window.RTN || {});
