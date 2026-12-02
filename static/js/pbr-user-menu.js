/* Menú de cuenta: chip cabecera + tarjeta de sesión del menú lateral. */
(function () {
  "use strict";

  // #region agent log
  function debugLog(hypothesisId, message, data) {
    fetch("http://127.0.0.1:7736/ingest/ca2db92d-f293-4077-9a7c-4ed7653f09ee", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "f90248" },
      body: JSON.stringify({
        sessionId: "f90248",
        runId: "menu-pro",
        hypothesisId: hypothesisId,
        location: "pbr-user-menu.js",
        message: message,
        data: data || {},
        timestamp: Date.now(),
      }),
    }).catch(function () {});
  }
  // #endregion

  function wireMenu(rootSel, btnId, panelId, label) {
    var root = document.querySelector(rootSel) || document.getElementById(btnId);
    var btn = document.getElementById(btnId);
    var panel = document.getElementById(panelId);
    if (!btn || !panel) {
      debugLog("B", label + " missing", { btn: !!btn, panel: !!panel });
      return;
    }
    var scope = root && root.contains ? root : btn.parentElement;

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
      debugLog("C", label + " toggled", { open: !panel.hidden });
    });

    document.addEventListener("click", function (ev) {
      if (scope && !scope.contains(ev.target)) closeMenu();
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") closeMenu();
    });

    debugLog("A", label + " ready", {
      hasSalirVisible: !!document.querySelector(".app-sidebar__session-actions:not([hidden]) .app-sidebar__session-btn--logout"),
      searchOpen: !!document.querySelector(".app-sidebar__search-panel--open"),
      navidad: document.body.classList.contains("pbr-navidad-on"),
    });
  }

  function init() {
    wireMenu("[data-pbr-user-menu]", "pbr-user-chip", "pbr-user-menu-panel", "header-chip");
    wireMenu("[data-pbr-sidebar-session]", "pbr-sidebar-session-toggle", "pbr-sidebar-session-panel", "sidebar-session");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
