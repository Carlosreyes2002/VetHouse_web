/** Vet House — navegación por anclas, cabecera, menú móvil y carrusel de galería. */
(function () {
  "use strict";

  var UMBRAL_SCROLL_CABECERA = 24;
  var MARGEN_EXTRA_CABECERA = 16;
  var COMPENSACION_CABECERA_SIN_ELEMENTO = 96;
  var UMBRAL_DESLIZAMIENTO_TACTIL = 48;
  var ANCHO_MAX_MENU_MOVIL = "860px";

  var consultaPrefiereReducirMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)");

  /** Altura de la barra superior + margen, para que las anclas no queden tapadas. */
  function obtenerCompensacionCabecera() {
    var cabecera = document.querySelector(".site-header");
    if (!cabecera) return COMPENSACION_CABECERA_SIN_ELEMENTO;
    return Math.ceil(cabecera.getBoundingClientRect().height) + MARGEN_EXTRA_CABECERA;
  }

  /** Desplaza hasta el elemento cuyo id coincide con el hash (#seccion). */
  function desplazarHaciaAncla(fragmento, desplazamientoSuave) {
    if (!fragmento || fragmento.length < 2) return;
    var identificador = fragmento.replace(/^#/, "");
    var elemento = document.getElementById(identificador);
    if (!elemento) return;
    var posicionSuperior =
      elemento.getBoundingClientRect().top + window.scrollY - obtenerCompensacionCabecera();
    window.scrollTo({
      top: Math.max(0, posicionSuperior),
      behavior: desplazamientoSuave ? "smooth" : "auto",
    });
  }

  // Enlaces # internos: scroll compensado + historial
  document.addEventListener("click", function (evento) {
    var enlace = evento.target.closest && evento.target.closest('a[href^="#"]');
    if (!enlace) return;
    var destino = enlace.getAttribute("href");
    if (!destino || destino === "#") return;
    if (!document.getElementById(destino.slice(1))) return;
    evento.preventDefault();
    var suave =
      !consultaPrefiereReducirMovimiento.matches &&
      !document.documentElement.classList.contains("no-motion");
    requestAnimationFrame(function () {
      desplazarHaciaAncla(destino, suave);
      if (window.history && window.history.pushState) {
        if (window.location.hash !== destino) {
          window.history.pushState(null, "", destino);
        }
      } else {
        window.location.hash = destino;
      }
    });
  });

  window.addEventListener("popstate", function () {
    if (window.location.hash.length > 1) {
      requestAnimationFrame(function () {
        desplazarHaciaAncla(window.location.hash, false);
      });
    }
  });

  window.addEventListener("load", function () {
    var hash = window.location.hash;
    if (hash.length > 1 && document.getElementById(hash.slice(1))) {
      requestAnimationFrame(function () {
        desplazarHaciaAncla(hash, false);
      });
    }
  });

  var cabecera = document.querySelector(".site-header");
  var botonMenu = document.querySelector(".nav-toggle");
  var menu = document.getElementById("nav-menu");

  // .reveal: sin animación si el usuario prefiere menos movimiento
  if (consultaPrefiereReducirMovimiento.matches) {
    document.documentElement.classList.add("no-motion");
    document.querySelectorAll(".reveal").forEach(function (elemento) {
      elemento.classList.add("is-visible");
    });
  } else {
    var observador = new IntersectionObserver(
      function (entradas) {
        entradas.forEach(function (entrada) {
          if (entrada.isIntersecting) {
            entrada.target.classList.add("is-visible");
            observador.unobserve(entrada.target);
          }
        });
      },
      { rootMargin: "0px 0px 12% 0px", threshold: 0 }
    );
    document.querySelectorAll(".reveal").forEach(function (elemento) {
      observador.observe(elemento);
    });
  }

  if (cabecera) {
    var alDesplazar = function () {
      cabecera.classList.toggle("is-scrolled", window.scrollY > UMBRAL_SCROLL_CABECERA);
    };
    alDesplazar();
    window.addEventListener("scroll", alDesplazar, { passive: true });
  }

  if (botonMenu && cabecera && menu) {
    botonMenu.addEventListener("click", function () {
      var menuAbierto = !cabecera.classList.contains("nav-open");
      cabecera.classList.toggle("nav-open", menuAbierto);
      botonMenu.setAttribute("aria-expanded", menuAbierto);
      botonMenu.setAttribute("aria-label", menuAbierto ? "Cerrar menú" : "Abrir menú");
    });
    menu.querySelectorAll("a").forEach(function (enlaceMenu) {
      enlaceMenu.addEventListener("click", function () {
        if (window.matchMedia("(max-width: " + ANCHO_MAX_MENU_MOVIL + ")").matches) {
          cabecera.classList.remove("nav-open");
          botonMenu.setAttribute("aria-expanded", "false");
          botonMenu.setAttribute("aria-label", "Abrir menú");
        }
      });
    });
  }

  var contenedorGaleria = document.querySelector("[data-gallery]");
  if (!contenedorGaleria) return;

  var carril = contenedorGaleria.querySelector("#gallery-track");
  var visor = contenedorGaleria.querySelector("#gallery-viewport");
  var diapositivas = contenedorGaleria.querySelectorAll(".gallery-slide");
  var botonAnterior = contenedorGaleria.querySelector(".gallery-btn--prev");
  var botonSiguiente = contenedorGaleria.querySelector(".gallery-btn--next");
  var seccionGaleria = contenedorGaleria.closest("#galeria");
  var etiquetaActual = seccionGaleria ? seccionGaleria.querySelector(".gallery-current") : null;
  var etiquetaTotal = seccionGaleria ? seccionGaleria.querySelector(".gallery-total") : null;
  var totalDiapositivas = diapositivas.length;
  var indiceActual = 0;
  var toqueInicioX = null;

  function aplicarTransformacion() {
    if (!carril || !totalDiapositivas) return;
    var porcentaje = (indiceActual / totalDiapositivas) * 100;
    carril.style.transform = "translateX(-" + porcentaje + "%)";
  }

  function actualizarInterfazGaleria() {
    aplicarTransformacion();
    if (etiquetaActual) etiquetaActual.textContent = String(indiceActual + 1);
    if (etiquetaTotal) etiquetaTotal.textContent = String(totalDiapositivas);
    diapositivas.forEach(function (diapositiva, indice) {
      var esActiva = indice === indiceActual;
      diapositiva.setAttribute("aria-hidden", esActiva ? "false" : "true");
      diapositiva.setAttribute("aria-label", indice + 1 + " de " + totalDiapositivas);
    });
  }

  function cambiarDiapositiva(salto) {
    indiceActual = (indiceActual + salto + totalDiapositivas) % totalDiapositivas;
    actualizarInterfazGaleria();
  }

  if (visor && totalDiapositivas > 0) {
    visor.style.setProperty("--gallery-slides", String(totalDiapositivas));
  }
  if (etiquetaTotal) etiquetaTotal.textContent = String(totalDiapositivas);
  actualizarInterfazGaleria();

  if (botonAnterior) {
    botonAnterior.addEventListener("click", function () {
      cambiarDiapositiva(-1);
    });
  }
  if (botonSiguiente) {
    botonSiguiente.addEventListener("click", function () {
      cambiarDiapositiva(1);
    });
  }

  if (visor) {
    visor.addEventListener("keydown", function (evento) {
      if (evento.key === "ArrowLeft") {
        evento.preventDefault();
        cambiarDiapositiva(-1);
      } else if (evento.key === "ArrowRight") {
        evento.preventDefault();
        cambiarDiapositiva(1);
      }
    });
    visor.addEventListener(
      "touchstart",
      function (evento) {
        toqueInicioX = evento.changedTouches[0].screenX;
      },
      { passive: true }
    );
    visor.addEventListener(
      "touchend",
      function (evento) {
        if (toqueInicioX == null) return;
        var toqueFinX = evento.changedTouches[0].screenX;
        var desplazamientoX = toqueFinX - toqueInicioX;
        toqueInicioX = null;
        if (Math.abs(desplazamientoX) < UMBRAL_DESLIZAMIENTO_TACTIL) return;
        cambiarDiapositiva(desplazamientoX < 0 ? 1 : -1);
      },
      { passive: true }
    );
  }
})();
