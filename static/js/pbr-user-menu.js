/* Menú de cuenta en cabecera: chip animado (sin botón Salir separado). */
(function () {
  "use strict";

  function init() {
    var root = document.querySelector("[data-pbr-user-menu]");
    if (!root) return;
    var btn = document.getElementById("pbr-user-chip");
    var panel = document.getElementById("pbr-user-menu-panel");
    if (!btn || !panel) return;

    function openMenu() {
      panel.hidden = false;
      btn.setAttribute("aria-expanded", "true");
    }

    function closeMenu() {
      panel.hidden = true;
      btn.setAttribute("aria-expanded", "false");
    }

    function toggleMenu() {
      if (panel.hidden) openMenu();
      else closeMenu();
    }

    btn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      toggleMenu();
    });

    document.addEventListener("click", function (ev) {
      if (!root.contains(ev.target)) closeMenu();
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") closeMenu();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
