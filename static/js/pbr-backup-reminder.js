/* Recordatorio mensual elegante: crear copia de seguridad. */
(function () {
  "use strict";

  function init() {
    var modal = document.getElementById("pbr-backup-modal");
    if (!modal) return;

    var mesClave = modal.getAttribute("data-mes-clave") || "";
    var storageKey = "pbr_backup_reminder_snooze_v2_" + mesClave;

    try {
      if (localStorage.getItem(storageKey) === "1") return;
    } catch (e) {}

    function openModal() {
      modal.hidden = false;
      window.requestAnimationFrame(function () {
        modal.classList.add("is-open");
      });
    }

    function closeModal(snooze) {
      modal.classList.remove("is-open");
      if (snooze) {
        try {
          localStorage.setItem(storageKey, "1");
        } catch (e) {}
      }
      window.setTimeout(function () {
        modal.hidden = true;
      }, 320);
    }

    modal.querySelectorAll("[data-backup-modal-close]").forEach(function (el) {
      el.addEventListener("click", function () {
        closeModal(false);
      });
    });

    var snoozeBtn = modal.querySelector("[data-backup-modal-snooze]");
    if (snoozeBtn) {
      snoozeBtn.addEventListener("click", function () {
        closeModal(true);
      });
    }

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && modal.classList.contains("is-open")) {
        closeModal(false);
      }
    });

    // #region agent log
    try {
      fetch("http://127.0.0.1:7736/ingest/ca2db92d-f293-4077-9a7c-4ed7653f09ee", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "f90248" },
        body: JSON.stringify({
          sessionId: "f90248",
          runId: "force-v101",
          hypothesisId: "BACKUP-MONTHLY",
          location: "pbr-backup-reminder.js:init",
          message: "monthly backup modal will open",
          data: { mesClave: mesClave, dias: modal.getAttribute("data-dias") },
          timestamp: Date.now(),
        }),
      }).catch(function () {});
    } catch (e) {}
    // #endregion
    window.setTimeout(openModal, 900);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
