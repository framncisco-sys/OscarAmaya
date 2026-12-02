/* Recordatorio mensual elegante: crear copia de seguridad. */
(function () {
  "use strict";

  function init() {
    var modal = document.getElementById("pbr-backup-modal");
    if (!modal) return;

    var mesClave = modal.getAttribute("data-mes-clave") || "";
    var storageKey = "pbr_backup_reminder_snooze_" + mesClave;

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

    window.setTimeout(openModal, 900);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
