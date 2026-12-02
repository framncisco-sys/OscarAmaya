/* Paredes Desarrollos Inmobiliarios — Animación de Navidad y Fin de Año
   1) Nieve blanca bien hecha EXCLUSIVAMENTE dentro del menú (#pbr-app-sidebar).
   2) Ventana flotante animada automática el 25 de diciembre y el 1 de enero.
   3) Ocultar temporalmente el banner del dashboard (opcional).
*/
(function () {
  "use strict";

  function prefersReducedMotion() {
    return (
      document.documentElement.getAttribute("data-pbr-reduced-motion") === "1" ||
      (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    );
  }

  /* ——— 1. Nieve blanca elegante SOLO dentro del menú (#pbr-app-sidebar) ——— */
  function initMenuSnow() {
    var sidebar = document.getElementById("pbr-app-sidebar");
    if (!sidebar) return;

    var canvas = document.getElementById("pbr-navidad-menu-snow");
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.id = "pbr-navidad-menu-snow";
      canvas.className = "pbr-navidad-menu-snow";
      canvas.setAttribute("aria-hidden", "true");
      sidebar.insertBefore(canvas, sidebar.firstChild);
    }

    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var width = 0;
    var height = 0;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var flakes = [];
    var rafId = null;

    function createFlake(randomY) {
      var layer = Math.random(); // 0..1 profundidad
      return {
        x: Math.random() * Math.max(width, 220),
        y: randomY ? Math.random() * Math.max(height, 400) : -8 - Math.random() * 20,
        r: 1.0 + layer * 2.1,
        vy: 0.28 + layer * 0.68,
        vx: (Math.random() - 0.5) * 0.28,
        swayAmp: 0.25 + layer * 0.55,
        swayFreq: 0.008 + Math.random() * 0.014,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.55 + layer * 0.42,
      };
    }

    function resize() {
      var rect = sidebar.getBoundingClientRect();
      var newW = Math.max(Math.round(rect.width), 0);
      var newH = Math.max(Math.round(rect.height), 0);
      if (newW < 20 || newH < 20) return;
      width = newW;
      height = newH;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var targetCount = Math.min(88, Math.max(40, Math.round((width * height) / 3600)));
      while (flakes.length < targetCount) {
        flakes.push(createFlake(true));
      }
      if (flakes.length > targetCount) {
        flakes.length = targetCount;
      }
    }

    function drawStatic() {
      resize();
      if (!width || !height) return;
      ctx.clearRect(0, 0, width, height);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 255, 255, " + f.alpha.toFixed(2) + ")";
        ctx.fill();
      }
    }

    var tick = 0;
    function step() {
      if (document.hidden) {
        rafId = window.requestAnimationFrame(step);
        return;
      }
      if (!width || !height) {
        resize();
      }
      if (width > 20 && height > 20) {
        tick += 1;
        ctx.clearRect(0, 0, width, height);
        for (var i = 0; i < flakes.length; i++) {
          var f = flakes[i];
          f.y += f.vy;
          f.x += f.vx + Math.sin(tick * f.swayFreq + f.phase) * f.swayAmp;

          if (f.y > height + 8) {
            f.y = -6;
            f.x = Math.random() * width;
          }
          if (f.x < -8) f.x = width + 6;
          if (f.x > width + 8) f.x = -6;

          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(255, 255, 255, " + f.alpha.toFixed(2) + ")";
          ctx.fill();
        }
      }
      rafId = window.requestAnimationFrame(step);
    }

    resize();
    if (window.ResizeObserver) {
      try {
        var ro = new ResizeObserver(function () {
          resize();
        });
        ro.observe(sidebar);
      } catch (e) {}
    }
    window.addEventListener("resize", resize);

    // En móvil el drawer puede abrirse después; recalcular cuando cambie la clase
    var mo = new MutationObserver(function () {
      window.setTimeout(resize, 120);
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    if (prefersReducedMotion()) {
      drawStatic();
    } else {
      rafId = window.requestAnimationFrame(step);
    }
  }

  /* ——— 2. Ventana flotante animada (25 de diciembre y 1 de enero) ——— */
  function initNavidadModal() {
    var modal = document.getElementById("pbr-navidad-modal");
    if (!modal) return;

    var tipo = modal.getAttribute("data-modal-tipo") || "";
    var fechaClave = modal.getAttribute("data-fecha-clave") || "";
    var esPreview = modal.getAttribute("data-es-preview") === "1";
    var storageKey = "pbr_navidad_modal_visto_" + tipo + "_" + fechaClave;

    if (!esPreview) {
      try {
        if (localStorage.getItem(storageKey) === "1") {
          return;
        }
      } catch (e) {}
    }

    function openModal() {
      modal.hidden = false;
      window.requestAnimationFrame(function () {
        modal.classList.add("is-open");
      });
    }

    function closeModal() {
      modal.classList.remove("is-open");
      if (!esPreview) {
        try {
          localStorage.setItem(storageKey, "1");
        } catch (e) {}
      }
      window.setTimeout(function () {
        modal.hidden = true;
      }, 360);
    }

    modal.querySelectorAll("[data-navidad-modal-close]").forEach(function (btn) {
      btn.addEventListener("click", closeModal);
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && modal.classList.contains("is-open")) {
        closeModal();
      }
    });

    window.setTimeout(openModal, 420);
  }

  /* ——— 3. Ocultar temporalmente banner del dashboard ——— */
  function initBannerToggle() {
    var banner = document.getElementById("pbr-navidad-banner");
    var closeBtn = document.getElementById("pbr-navidad-banner-close");
    if (!banner || !closeBtn) return;

    var key = "pbr_navidad_banner_oculto";
    try {
      if (sessionStorage.getItem(key) === "1") {
        banner.style.display = "none";
        return;
      }
    } catch (e) {}

    closeBtn.addEventListener("click", function () {
      banner.style.display = "none";
      try {
        sessionStorage.setItem(key, "1");
      } catch (e) {}
    });
  }

  function init() {
    initMenuSnow();
    initNavidadModal();
    initBannerToggle();
    // #region agent log
    try {
      var sidebar = document.getElementById("pbr-app-sidebar");
      var badge = document.querySelector(".pbr-navidad-sidebar-badge");
      var bannerTitle = document.querySelector(".pbr-navidad-banner__title");
      var modalTitle = document.getElementById("pbr-navidad-modal-title");
      var garland = document.querySelector(".pbr-navidad-garland");
      var wreathSvg = document.querySelector(".pbr-adviento-wreath__svg");
      var plate = document.querySelector(".pbr-adviento-wreath__plate");
      var header = document.getElementById("pbr-app-header");
      var cs = sidebar ? window.getComputedStyle(sidebar) : null;
      var hcs = header ? window.getComputedStyle(header) : null;
      fetch("http://127.0.0.1:7736/ingest/ca2db92d-f293-4077-9a7c-4ed7653f09ee", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "f90248" },
        body: JSON.stringify({
          sessionId: "f90248",
          runId: "header-pro-v95",
          hypothesisId: "H1-H5",
          location: "pbr-navidad.js:init",
          message: "header quality probe",
          data: {
            bodyOn: document.body.classList.contains("pbr-navidad-on"),
            band: !!document.querySelector(".pbr-navidad-header-band"),
            garlandH: garland ? Math.round(garland.getBoundingClientRect().height) : 0,
            bulbGroups: document.querySelectorAll(".pbr-navidad-bulb").length,
            wreathW: wreathSvg ? Math.round(wreathSvg.getBoundingClientRect().width) : 0,
            wreathH: wreathSvg ? Math.round(wreathSvg.getBoundingClientRect().height) : 0,
            hasPlate: !!plate,
            caption: !!(document.querySelector(".pbr-adviento-wreath__caption")),
            headerPadTop: hcs ? hcs.paddingTop : null,
            headerBg: hcs ? (hcs.backgroundImage || hcs.backgroundColor || "").slice(0, 120) : null,
            badgeText: badge ? (badge.textContent || "").replace(/\s+/g, " ").trim() : null,
            bannerTitle: bannerTitle ? (bannerTitle.textContent || "").trim() : null,
            modalTitle: modalTitle ? (modalTitle.textContent || "").trim() : null,
            sidebarBg: cs ? (cs.backgroundImage || cs.backgroundColor || "").slice(0, 120) : null,
            snow: !!document.getElementById("pbr-navidad-menu-snow"),
          },
          timestamp: Date.now(),
        }),
      }).catch(function () {});
    } catch (e) {}
    // #endregion
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
