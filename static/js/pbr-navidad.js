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
      var layer = Math.random();
      return {
        x: Math.random() * Math.max(width, 220),
        y: randomY ? Math.random() * Math.max(height, 400) : -12 - Math.random() * 28,
        r: 2.4 + layer * 5.2,
        vy: 0.28 + layer * 0.95,
        vx: (Math.random() - 0.5) * 0.35,
        swayAmp: 0.3 + layer * 0.65,
        swayFreq: 0.008 + Math.random() * 0.014,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI,
        vr: -0.012 + Math.random() * 0.024,
        alpha: 0.55 + layer * 0.42,
      };
    }

    function drawCrystal(f) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.globalAlpha = f.alpha;
      ctx.strokeStyle = "#ffffff";
      ctx.fillStyle = "rgba(255,255,255,0.95)";
      ctx.lineWidth = Math.max(0.7, f.r * 0.16);
      ctx.shadowColor = "rgba(255,255,255,0.9)";
      ctx.shadowBlur = 4 + f.r * 0.8;
      for (var a = 0; a < 6; a++) {
        var ang = (a * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(ang) * f.r, Math.sin(ang) * f.r);
        ctx.stroke();
        var bx = Math.cos(ang) * f.r * 0.55;
        var by = Math.sin(ang) * f.r * 0.55;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(ang + 0.75) * f.r * 0.3, by + Math.sin(ang + 0.75) * f.r * 0.3);
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(ang - 0.75) * f.r * 0.3, by + Math.sin(ang - 0.75) * f.r * 0.3);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(0.7, f.r * 0.14), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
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

      var targetCount = Math.min(110, Math.max(42, Math.round((width * height) / 3800)));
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
        drawCrystal(flakes[i]);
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
          f.rot += f.vr;

          if (f.y > height + 12) {
            f.y = -10;
            f.x = Math.random() * width;
          }
          if (f.x < -12) f.x = width + 8;
          if (f.x > width + 12) f.x = -8;

          drawCrystal(f);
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

    // En móvil el drawer puede abrirse después; recalcular tamaño real del menú
    var mo = new MutationObserver(function () {
      window.setTimeout(resize, 80);
      window.setTimeout(resize, 260);
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    if (sidebar) {
      mo.observe(sidebar, { attributes: true, attributeFilter: ["class", "style", "hidden"] });
    }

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

  /* ——— 3. Nieve en el mensaje estático Feliz Navidad ——— */
  function initBannerSnow() {
    var banner = document.getElementById("pbr-navidad-banner");
    var canvas = document.getElementById("pbr-navidad-banner-snow");
    if (!banner || !canvas) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var width = 0;
    var height = 0;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var flakes = [];
    var tick = 0;

    function makeFlake(randomY) {
      var layer = Math.random();
      return {
        x: Math.random() * Math.max(width, 200),
        y: randomY ? Math.random() * Math.max(height, 80) : -8 - Math.random() * 20,
        r: 1.8 + layer * 3.8,
        vy: 0.25 + layer * 0.7,
        vx: (Math.random() - 0.5) * 0.28,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI,
        vr: -0.02 + Math.random() * 0.04,
        alpha: 0.55 + layer * 0.4,
      };
    }

    function drawCrystal(f) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.globalAlpha = f.alpha;
      ctx.strokeStyle = "#ffffff";
      ctx.fillStyle = "rgba(255,255,255,0.95)";
      ctx.lineWidth = Math.max(0.6, f.r * 0.15);
      ctx.shadowColor = "rgba(255,255,255,0.85)";
      ctx.shadowBlur = 3 + f.r * 0.6;
      for (var a = 0; a < 6; a++) {
        var ang = (a * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(ang) * f.r, Math.sin(ang) * f.r);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(0.6, f.r * 0.12), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function resize() {
      var rect = banner.getBoundingClientRect();
      width = Math.max(Math.round(rect.width), 0);
      height = Math.max(Math.round(rect.height), 0);
      if (width < 20 || height < 20) return;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.min(48, Math.max(18, Math.round((width * height) / 4200)));
      while (flakes.length < n) flakes.push(makeFlake(true));
      if (flakes.length > n) flakes.length = n;
    }

    function step() {
      if (!width || !height) resize();
      if (width > 20 && height > 20 && !document.hidden) {
        tick += 1;
        ctx.clearRect(0, 0, width, height);
        for (var i = 0; i < flakes.length; i++) {
          var f = flakes[i];
          f.y += f.vy;
          f.x += f.vx + Math.sin(tick * 0.012 + f.phase) * 0.35;
          f.rot += f.vr;
          if (f.y > height + 10) {
            f.y = -8;
            f.x = Math.random() * width;
          }
          drawCrystal(f);
        }
      }
      window.requestAnimationFrame(step);
    }

    resize();
    if (window.ResizeObserver) {
      try {
        new ResizeObserver(resize).observe(banner);
      } catch (e) {}
    }
    if (!prefersReducedMotion()) {
      window.requestAnimationFrame(step);
    } else {
      resize();
      for (var i = 0; i < flakes.length; i++) drawCrystal(flakes[i]);
    }
  }

  /* ——— 4. Ocultar temporalmente banner del dashboard ——— */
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
    initBannerSnow();
    initNavidadModal();
    initBannerToggle();
    // #region agent log
    try {
      var sidebar = document.getElementById("pbr-app-sidebar");
      var badge = document.querySelector(".pbr-navidad-sidebar-badge");
      var bannerTitle = document.querySelector(".pbr-navidad-banner__title");
      var modalTitle = document.getElementById("pbr-navidad-modal-title");
      var header = document.getElementById("pbr-app-header");
      var cs = sidebar ? window.getComputedStyle(sidebar) : null;
      var hcs = header ? window.getComputedStyle(header) : null;
      fetch("http://127.0.0.1:7736/ingest/ca2db92d-f293-4077-9a7c-4ed7653f09ee", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "f90248" },
        body: JSON.stringify({
          sessionId: "f90248",
          runId: "force-v103",
          hypothesisId: "BANNER-LAYOUT",
          location: "pbr-navidad.js:init",
          message: "banner size/layout probe v103",
          data: {
            cacheHint: "103",
            metaCache: (document.querySelector('meta[name="pbr-cache-v"]') || {}).content || null,
            bannerSnow: !!document.getElementById("pbr-navidad-banner-snow"),
            bannerBox: (function () {
              var b = document.getElementById("pbr-navidad-banner");
              if (!b) return null;
              var r = b.getBoundingClientRect();
              var cs = window.getComputedStyle(b);
              var close = document.getElementById("pbr-navidad-banner-close");
              var ccs = close ? window.getComputedStyle(close) : null;
              var stars = b.querySelector(".pbr-navidad-banner__stars");
              var scs = stars ? window.getComputedStyle(stars) : null;
              return {
                w: Math.round(r.width),
                h: Math.round(r.height),
                cols: cs.gridTemplateColumns,
                closePos: ccs ? ccs.position : null,
                starsPos: scs ? scs.position : null,
              };
            })(),
            dashLux: !!document.querySelector(".dash--lux"),
            isMobile: document.documentElement.getAttribute("data-pbr-class") === "mobile",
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
