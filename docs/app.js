/* ============================================================
   Estado de MundoConan · lógica de la página
   Sin dependencias: lee los JSON de datos/ y pinta el estado.
   ============================================================ */

(function () {
  'use strict';

  var INTERVALO_MS = 5 * 60 * 1000;
  var AVISO_DESACTUALIZADO_MS = 90 * 60 * 1000;
  var DIAS_HISTORIAL = 90;
  var UMBRAL_LENTA_MS = 3000;
  var GITHUB_INCIDENCIAS = 'https://github.com/MundoConan/estado/blob/main/incidencias/';

  var elResumen = document.getElementById('resumen');
  var elSitios = document.getElementById('sitios');
  var elAviso = document.getElementById('aviso-datos');
  var elSeccionIncidencias = document.getElementById('seccion-incidencias');
  var elIncidencias = document.getElementById('incidencias');
  var elPanelError = document.getElementById('panel-error');
  var elErrorDetalle = document.getElementById('error-detalle');
  var elBotonReintentar = document.getElementById('boton-reintentar');
  var elNotaActualizado = document.getElementById('nota-actualizado');
  var elTooltip = document.getElementById('tooltip');
  var elBotonTema = document.getElementById('boton-tema');

  var parametros = new URLSearchParams(window.location.search);
  var escenario = parametros.get('pruebas');
  if (escenario && !/^[a-z0-9_-]+$/.test(escenario)) {
    escenario = null;
  }
  var baseDatos = escenario ? '../pruebas/datos/' + escenario + '/' : 'datos/';

  var estado = {
    actual: null,
    historial: null,
    incidencias: null,
    rangos: new Map(),
    ultimaCarga: 0
  };

  var formatoNumero = new Intl.NumberFormat('es-ES');
  var formatoPorcentaje = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });
  var formatoHora = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' });
  var formatoFechaHora = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short' });
  var formatoDia = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  // Las horas del historial se guardan en UTC; los ejes de la gráfica usan
  // la misma referencia para que las etiquetas coincidan con los puntos.
  var formatoDiaHoraCorto = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
  var formatoDiaCorto = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' });

  function escapar(texto) {
    return String(texto == null ? '' : texto).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function plural(n, singular, plural_) {
    return n === 1 ? singular : plural_;
  }

  function formatearPct(pct) {
    return formatoPorcentaje.format(pct) + ' %';
  }

  function formatearMs(ms) {
    return formatoNumero.format(Math.round(ms));
  }

  function fechaReferencia(actual) {
    var fecha = new Date(actual && actual.actualizado);
    return isNaN(fecha.getTime()) ? new Date() : fecha;
  }

  function claveDia(fecha) {
    return fecha.toISOString().slice(0, 10);
  }

  function fechaDiaTexto(clave) {
    var fecha = new Date(clave + 'T00:00:00Z');
    return isNaN(fecha.getTime()) ? clave : formatoDia.format(fecha);
  }

  function fechaHoraTexto(iso) {
    var fecha = new Date(iso);
    return isNaN(fecha.getTime()) ? null : formatoFechaHora.format(fecha);
  }

  /* ---------- Datos ---------- */

  function obtenerJSON(nombre) {
    var url = baseDatos + nombre + '?t=' + Date.now();
    return fetch(url, { cache: 'no-store' }).then(function (respuesta) {
      if (!respuesta.ok) {
        throw new Error(nombre + ': HTTP ' + respuesta.status);
      }
      return respuesta.json();
    });
  }

  function diasDe(historial, id) {
    if (!historial || !historial.sitios || !historial.sitios[id]) {
      return {};
    }
    return historial.sitios[id];
  }

  function contarDia(dia) {
    var resultado = { ok: 0, lenta: 0, caida: 0, sin: 0, total: 0 };
    if (!dia || typeof dia.e !== 'string') {
      return resultado;
    }
    for (var i = 0; i < dia.e.length; i++) {
      var c = dia.e.charAt(i);
      if (c === 'o') {
        resultado.ok++;
        resultado.total++;
      } else if (c === 'l') {
        resultado.lenta++;
        resultado.total++;
      } else if (c === 'x') {
        resultado.caida++;
        resultado.total++;
      } else {
        resultado.sin++;
      }
    }
    return resultado;
  }

  function porcentajeDia(dia) {
    var c = contarDia(dia);
    if (!c.total) {
      return null;
    }
    return ((c.ok + c.lenta) / c.total) * 100;
  }

  function claseDia(dia) {
    var c = contarDia(dia);
    if (!c.total) {
      return 'sin';
    }
    if (c.caida > 0) {
      return 'caida';
    }
    if (c.lenta > 0) {
      return 'lenta';
    }
    return 'ok';
  }

  function ventanaHistorial(historial, id, referencia) {
    var dias = diasDe(historial, id);
    var ventana = [];
    for (var i = DIAS_HISTORIAL - 1; i >= 0; i--) {
      var fecha = new Date(referencia.getTime() - i * 86400000);
      var clave = claveDia(fecha);
      var dia = dias[clave] || null;
      ventana.push({ clave: clave, dia: dia, porcentaje: porcentajeDia(dia) });
    }
    return ventana;
  }

  function porcentajeVentana(ventana) {
    var ok = 0;
    var total = 0;
    for (var i = 0; i < ventana.length; i++) {
      var c = contarDia(ventana[i].dia);
      ok += c.ok + c.lenta;
      total += c.total;
    }
    return total ? (ok / total) * 100 : null;
  }

  /* ---------- Resumen ---------- */

  function renderResumen(actual) {
    var sitios = Array.isArray(actual.sitios) ? actual.sitios : [];
    var caidas = sitios.filter(function (s) { return s.estado === 'caida'; });
    var lentas = sitios.filter(function (s) { return s.estado === 'lenta'; });
    var clase;
    var icono;
    var titulo;
    var detalle;

    if (!sitios.length) {
      clase = 'neutro';
      icono = 'ℹ️';
      titulo = 'Todavía no hay webs configuradas';
      detalle = 'En cuanto haya webs en sitios.json, aparecerán aquí.';
    } else if (caidas.length) {
      clase = 'caida';
      icono = '🔴';
      titulo = caidas.length + ' ' + plural(caidas.length, 'web caída', 'webs caídas');
      detalle = 'Caídas: ' + caidas.map(function (s) { return s.nombre; }).join(', ') + '.';
      if (lentas.length) {
        detalle += ' Lentas: ' + lentas.map(function (s) { return s.nombre; }).join(', ') + '.';
      }
    } else if (lentas.length) {
      clase = 'lenta';
      icono = '🟡';
      titulo = lentas.length + ' ' + plural(lentas.length, 'web va lenta', 'webs van lentas');
      detalle = 'Lentas: ' + lentas.map(function (s) { return s.nombre; }).join(', ') + '. El resto funciona correctamente.';
    } else {
      clase = 'ok';
      icono = '🟢';
      titulo = 'Todo funciona correctamente';
      detalle = sitios.length + ' ' + plural(sitios.length, 'web comprobada', 'webs comprobadas') + '.';
    }

    elResumen.hidden = false;
    elResumen.className = 'resumen resumen--' + clase;
    elResumen.setAttribute('aria-busy', 'false');
    elResumen.innerHTML =
      '<span class="resumen-icono" aria-hidden="true">' + icono + '</span>' +
      '<div><h2>' + escapar(titulo) + '</h2><p>' + escapar(detalle) + '</p></div>';
  }

  function renderActualizado(actual, referencia) {
    var fecha = new Date(actual.actualizado);
    if (isNaN(fecha.getTime())) {
      elNotaActualizado.textContent = 'Se comprueba cada 5 minutos.';
      elAviso.hidden = true;
      return;
    }

    var hora = formatoHora.format(fecha);
    if (escenario) {
      elNotaActualizado.textContent = 'Datos de prueba (' + escenario + ') · último estado a las ' + hora + '.';
      elAviso.hidden = true;
      return;
    }

    elNotaActualizado.textContent = 'Último estado guardado a las ' + hora + ' (hora local) · Se comprueba cada 5 minutos.';
    var antiguedad = Date.now() - fecha.getTime();
    if (antiguedad > AVISO_DESACTUALIZADO_MS) {
      var horas = Math.floor(antiguedad / 3600000);
      elAviso.hidden = false;
      elAviso.textContent = '⚠️ Los datos tienen más de hora y media (' +
        (horas >= 1 ? 'hace ' + horas + ' h' : 'más de 90 minutos') +
        '). Puede que las comprobaciones se hayan detenido.';
    } else {
      elAviso.hidden = true;
    }
  }

  /* ---------- Tarjetas de sitio ---------- */

  function infoEstado(estadoSitio) {
    if (estadoSitio === 'ok') {
      return { texto: 'Funciona', emoji: '🟢', clase: 'ok' };
    }
    if (estadoSitio === 'lenta') {
      return { texto: 'Lenta', emoji: '🟡', clase: 'lenta' };
    }
    if (estadoSitio === 'caida') {
      return { texto: 'Caída', emoji: '🔴', clase: 'caida' };
    }
    return { texto: 'Desconocido', emoji: '⚪', clase: 'neutro' };
  }

  function segmentosHistorial(ventana) {
    return ventana.map(function (d) {
      var clase = d.dia ? claseDia(d.dia) : 'sin';
      var pct = d.porcentaje === null ? 'sin datos' : formatearPct(d.porcentaje);
      return '<span class="dia dia--' + clase + '" data-fecha="' + escapar(d.clave) +
        '" data-pct="' + escapar(pct) + '"></span>';
    }).join('');
  }

  function tarjetaSitio(sitio, historial, referencia) {
    var info = infoEstado(sitio.estado);
    var ventana = ventanaHistorial(historial, sitio.id, referencia);
    var pct = porcentajeVentana(ventana);
    var pctTexto = pct === null ? 'sin datos' : formatearPct(pct);
    var tiempo = typeof sitio.tiempo_ms === 'number' && isFinite(sitio.tiempo_ms)
      ? formatearMs(sitio.tiempo_ms) + ' ms'
      : 'sin respuesta';
    var rango = estado.rangos.get(sitio.id) || 24;
    var cert = '';

    if (sitio.aviso_certificado && typeof sitio.dias_certificado === 'number') {
      cert = '<p class="aviso-certificado">⚠️ El certificado HTTPS caduca en ' +
        sitio.dias_certificado + ' ' + plural(sitio.dias_certificado, 'día', 'días') + '.</p>';
    }

    return '<article class="sitio" data-id="' + escapar(sitio.id) + '" data-estado="' + escapar(sitio.estado) + '">' +
      '<div class="sitio-cabecera">' +
        '<h3><a href="' + escapar(sitio.url) + '" target="_blank" rel="noopener noreferrer">' + escapar(sitio.nombre) + '</a></h3>' +
        '<span class="pastilla pastilla--' + info.clase + '"><span aria-hidden="true">' + info.emoji + '</span> ' + info.texto + '</span>' +
      '</div>' +
      '<p class="sitio-datos">' +
        '<span>Tiempo de respuesta: <strong>' + escapar(tiempo) + '</strong></span>' +
        '<span>Últimos 90 días: <strong>' + escapar(pctTexto) + '</strong></span>' +
      '</p>' +
      cert +
      '<div class="historial">' +
        '<div class="barra" role="img" aria-label="Historial de 90 días de ' + escapar(sitio.nombre) + ': ' + escapar(pctTexto) + ' de tiempo funcionando">' +
          segmentosHistorial(ventana) +
        '</div>' +
        '<div class="historial-pie"><span>hace 90 días</span><span>hoy</span></div>' +
      '</div>' +
      '<figure class="grafica">' +
        '<div class="grafica-cabecera">' +
          '<figcaption>Tiempo de respuesta</figcaption>' +
          '<div class="rangos" role="group" aria-label="Rango de la gráfica de ' + escapar(sitio.nombre) + '">' +
            '<button type="button" class="rango" data-rango="24" aria-pressed="' + (rango === 24) + '">24 h</button>' +
            '<button type="button" class="rango" data-rango="168" aria-pressed="' + (rango === 168) + '">7 días</button>' +
          '</div>' +
        '</div>' +
        '<div class="grafica-lienzo" data-grafica="' + escapar(sitio.id) + '">' +
          graficaSVG(historial, sitio.id, sitio.nombre, referencia, rango) +
        '</div>' +
      '</figure>' +
    '</article>';
  }

  function renderSitios(actual, historial) {
    var referencia = fechaReferencia(actual);
    var sitios = Array.isArray(actual.sitios) ? actual.sitios : [];
    if (!sitios.length) {
      elSitios.innerHTML = '<p class="vacio">Todavía no hay webs configuradas. Se añaden en <code>sitios.json</code>.</p>';
      return;
    }
    elSitios.innerHTML = sitios.map(function (sitio) {
      return tarjetaSitio(sitio, historial, referencia);
    }).join('');
  }

  /* ---------- Gráfica SVG ---------- */

  function graficaSVG(historial, id, nombre, referencia, horas) {
    var dias = diasDe(historial, id);
    var fin = referencia.getTime();
    var inicio = fin - horas * 3600000;
    var puntos = [];

    Object.keys(dias).forEach(function (clave) {
      var partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(clave);
      var dia = dias[clave];
      if (!partes || !dia || !Array.isArray(dia.t)) {
        return;
      }
      var anio = Number(partes[1]);
      var mes = Number(partes[2]);
      var numeroDia = Number(partes[3]);
      for (var h = 0; h < 24; h++) {
        var valor = dia.t[h];
        if (typeof valor !== 'number' || !isFinite(valor)) {
          continue;
        }
        var instante = Date.UTC(anio, mes - 1, numeroDia, h);
        if (instante < inicio || instante > fin) {
          continue;
        }
        puntos.push({ instante: instante, valor: valor });
      }
    });

    puntos.sort(function (a, b) { return a.instante - b.instante; });
    if (!puntos.length) {
      return '<p class="grafica-vacia">Todavía no hay datos de tiempo de respuesta en este rango.</p>';
    }

    // El viewBox es pequeño a propósito: así el texto se lee en tarjetas
    // estrechas sin tener que ampliar la gráfica.
    var ancho = 320;
    var alto = 140;
    var margenIzq = 34;
    var margenDer = 8;
    var margenSup = 10;
    var margenInf = 20;
    var maximo = Math.max.apply(null, puntos.map(function (p) { return p.valor; }));
    var tope = Math.max(4000, Math.ceil((maximo * 1.15) / 1000) * 1000);

    function x(instante) {
      return margenIzq + ((instante - inicio) / (fin - inicio)) * (ancho - margenIzq - margenDer);
    }
    function y(valor) {
      return margenSup + (1 - valor / tope) * (alto - margenSup - margenInf);
    }

    var trazos = [];
    var anterior = null;
    puntos.forEach(function (p) {
      var comando = (anterior === null || p.instante - anterior > 2.5 * 3600000) ? 'M' : 'L';
      trazos.push(comando + x(p.instante).toFixed(1) + ',' + y(p.valor).toFixed(1));
      anterior = p.instante;
    });

    var puntosSVG = puntos.length <= 60 ? puntos.map(function (p) {
      return '<circle class="punto" cx="' + x(p.instante).toFixed(1) + '" cy="' + y(p.valor).toFixed(1) + '" r="2.4"></circle>';
    }).join('') : '';

    var formatoEje = horas <= 24 ? formatoDiaHoraCorto : formatoDiaCorto;
    var etiquetaInicio = formatoEje.format(new Date(inicio));
    var etiquetaFin = formatoEje.format(new Date(fin));

    return '<svg viewBox="0 0 ' + ancho + ' ' + alto + '" role="img" aria-label="' +
      escapar('Gráfica del tiempo de respuesta de ' + nombre + ' en las últimas ' +
        (horas === 24 ? '24 horas' : '7 días') + '. La línea discontinua marca los 3 segundos.') + '">' +
      '<line class="rejilla" x1="' + margenIzq + '" y1="' + y(tope) + '" x2="' + (ancho - margenDer) + '" y2="' + y(tope) + '"></line>' +
      '<line class="rejilla" x1="' + margenIzq + '" y1="' + y(0) + '" x2="' + (ancho - margenDer) + '" y2="' + y(0) + '"></line>' +
      '<line class="umbral" x1="' + margenIzq + '" y1="' + y(UMBRAL_LENTA_MS) + '" x2="' + (ancho - margenDer) + '" y2="' + y(UMBRAL_LENTA_MS) + '"></line>' +
      '<text x="' + (margenIzq - 6) + '" y="' + (y(tope) + 3) + '" text-anchor="end">' + (tope / 1000) + ' s</text>' +
      '<text x="' + (margenIzq - 6) + '" y="' + (y(UMBRAL_LENTA_MS) + 3) + '" text-anchor="end">3 s</text>' +
      '<text x="' + (margenIzq - 6) + '" y="' + (y(0) + 3) + '" text-anchor="end">0</text>' +
      '<path class="linea" d="' + trazos.join(' ') + '"></path>' +
      puntosSVG +
      '<text x="' + margenIzq + '" y="' + (alto - 6) + '" text-anchor="start">' + escapar(etiquetaInicio) + '</text>' +
      '<text x="' + (ancho - margenDer) + '" y="' + (alto - 6) + '" text-anchor="end">' + escapar(etiquetaFin) + '</text>' +
    '</svg>';
  }

  /* ---------- Incidencias ---------- */

  function etiquetaEstado(estadoIncidencia) {
    if (estadoIncidencia === 'en_curso') {
      return 'En curso';
    }
    if (estadoIncidencia === 'programado') {
      return 'Programada';
    }
    if (estadoIncidencia === 'resuelto') {
      return 'Resuelta';
    }
    return estadoIncidencia;
  }

  function websTexto(webs, sitios) {
    if (!Array.isArray(webs) || !webs.length || webs.indexOf('todas') !== -1) {
      return 'Todas las webs';
    }
    var nombres = new Map((sitios || []).map(function (s) { return [s.id, s.nombre]; }));
    return webs.map(function (w) { return nombres.get(w) || w; }).join(', ');
  }

  function tarjetaIncidencia(incidencia, sitios) {
    var tipo = incidencia.tipo === 'mantenimiento' ? 'Mantenimiento' : 'Incidencia';
    var inicio = fechaHoraTexto(incidencia.inicio);
    var fin = incidencia.fin ? fechaHoraTexto(incidencia.fin) : null;
    var fechas = !inicio ? 'Fecha por confirmar' : (fin ? inicio + ' – ' + fin : 'Desde ' + inicio);
    var enlace = GITHUB_INCIDENCIAS + encodeURIComponent(incidencia.id) + '.md';

    return '<article class="incidencia incidencia--' + escapar(incidencia.estado) + '">' +
      '<div class="incidencia-cabecera">' +
        '<span class="etiqueta etiqueta--' + escapar(incidencia.tipo) + '">' + tipo + '</span>' +
        '<span class="etiqueta etiqueta--' + escapar(incidencia.estado) + '">' + etiquetaEstado(incidencia.estado) + '</span>' +
      '</div>' +
      '<h4><a href="' + escapar(enlace) + '" target="_blank" rel="noopener noreferrer">' + escapar(incidencia.titulo) + '</a></h4>' +
      '<p class="incidencia-meta">' + escapar(fechas) + ' · ' + escapar(websTexto(incidencia.webs, sitios)) + '</p>' +
      '<p class="incidencia-texto">' + escapar(incidencia.texto) + '</p>' +
    '</article>';
  }

  function renderIncidencias(datos, sitios) {
    elSeccionIncidencias.hidden = false;

    if (!datos) {
      elIncidencias.innerHTML = '<p class="vacio">No se han podido cargar las incidencias.</p>';
      return;
    }

    var lista = Array.isArray(datos.incidencias) ? datos.incidencias.slice() : [];
    if (!lista.length) {
      elIncidencias.innerHTML = '<p class="vacio">No hay incidencias ni mantenimientos registrados.</p>';
      return;
    }

    function porFecha(a, b) {
      return new Date(b.inicio) - new Date(a.inicio);
    }

    var grupos = [
      { titulo: 'En curso', clase: 'en_curso', elementos: lista.filter(function (i) { return i.estado === 'en_curso'; }).sort(porFecha) },
      { titulo: 'Programadas', clase: 'programado', elementos: lista.filter(function (i) { return i.estado === 'programado'; }).sort(function (a, b) { return new Date(a.inicio) - new Date(b.inicio); }) },
      { titulo: 'Resueltas recientes', clase: 'resuelto', elementos: lista.filter(function (i) { return i.estado === 'resuelto'; }).sort(porFecha).slice(0, 5) }
    ];

    elIncidencias.innerHTML = grupos.filter(function (g) { return g.elementos.length; }).map(function (grupo) {
      return '<div class="grupo-incidencias">' +
        '<h3>' + grupo.titulo + '</h3>' +
        '<div class="incidencias">' + grupo.elementos.map(function (i) { return tarjetaIncidencia(i, sitios); }).join('') + '</div>' +
      '</div>';
    }).join('');
  }

  /* ---------- Carga y refresco ---------- */

  function mostrarError(error) {
    if (window.console && console.error) {
      console.error(error);
    }
    elResumen.hidden = true;
    elSitios.innerHTML = '';
    elSeccionIncidencias.hidden = true;
    elAviso.hidden = true;
    elPanelError.hidden = false;
    elErrorDetalle.textContent = 'No se ha podido leer el estado de las webs. Revisa la conexión o inténtalo de nuevo en unos minutos.';
  }

  function renderizar() {
    var actual = estado.actual;
    elPanelError.hidden = true;
    renderResumen(actual);
    renderActualizado(actual, fechaReferencia(actual));
    renderSitios(actual, estado.historial);
    renderIncidencias(estado.incidencias, actual.sitios);
  }

  function cargar() {
    return Promise.all([
      obtenerJSON('actual.json'),
      obtenerJSON('historial.json').catch(function () { return null; }),
      obtenerJSON('incidencias.json').catch(function () { return null; })
    ]).then(function (resultados) {
      var actual = resultados[0];
      if (!actual || typeof actual !== 'object' || !Array.isArray(actual.sitios)) {
        throw new Error('actual.json no tiene la forma esperada');
      }
      estado.actual = actual;
      estado.historial = resultados[1];
      estado.incidencias = resultados[2];
      estado.ultimaCarga = Date.now();
      renderizar();
    }).catch(function (error) {
      if (estado.actual) {
        elAviso.hidden = false;
        elAviso.textContent = '⚠️ No se ha podido actualizar el estado. Se reintentará en unos minutos.';
      } else {
        mostrarError(error);
      }
    });
  }

  elBotonReintentar.addEventListener('click', function () {
    elPanelError.hidden = true;
    cargar();
  });

  elSitios.addEventListener('click', function (evento) {
    var boton = evento.target.closest('.rango');
    if (!boton) {
      return;
    }
    var tarjeta = boton.closest('.sitio');
    if (!tarjeta) {
      return;
    }
    var id = tarjeta.getAttribute('data-id');
    var rango = Number(boton.getAttribute('data-rango'));
    estado.rangos.set(id, rango);

    tarjeta.querySelectorAll('.rango').forEach(function (b) {
      b.setAttribute('aria-pressed', String(Number(b.getAttribute('data-rango')) === rango));
    });

    var lienzo = tarjeta.querySelector('[data-grafica]');
    if (lienzo && estado.actual) {
      var nombre = '';
      var enlace = tarjeta.querySelector('.sitio-cabecera h3 a');
      if (enlace) {
        nombre = enlace.textContent;
      }
      lienzo.innerHTML = graficaSVG(estado.historial, id, nombre, fechaReferencia(estado.actual), rango);
    }
  });

  /* ---------- Tooltip del historial ---------- */

  function mostrarTooltip(evento) {
    var segmento = evento.target.closest('.dia');
    if (!segmento) {
      return;
    }
    var fecha = fechaDiaTexto(segmento.getAttribute('data-fecha'));
    elTooltip.textContent = fecha + ' · ' + segmento.getAttribute('data-pct');
    elTooltip.hidden = false;

    var caja = segmento.getBoundingClientRect();
    var margen = 10;
    var x = Math.min(window.innerWidth - margen, Math.max(margen, caja.left + caja.width / 2));
    var y = caja.top - 8;
    elTooltip.style.left = x + 'px';
    elTooltip.style.top = y + 'px';
  }

  function ocultarTooltip() {
    elTooltip.hidden = true;
  }

  elSitios.addEventListener('pointerover', mostrarTooltip);
  elSitios.addEventListener('pointerdown', mostrarTooltip);
  elSitios.addEventListener('pointerout', function (evento) {
    if (!elSitios.contains(evento.relatedTarget)) {
      ocultarTooltip();
    }
  });
  window.addEventListener('scroll', ocultarTooltip, { passive: true });
  window.addEventListener('resize', ocultarTooltip);

  /* ---------- Tema ---------- */

  function temaEsOscuro() {
    var tema = document.documentElement.getAttribute('data-tema');
    if (tema === 'oscuro') {
      return true;
    }
    if (tema === 'claro') {
      return false;
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function actualizarBotonTema() {
    var oscuro = temaEsOscuro();
    elBotonTema.textContent = oscuro ? '☀️' : '🌙';
    elBotonTema.setAttribute('aria-label', oscuro ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro');
    elBotonTema.title = oscuro ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro';
  }

  elBotonTema.addEventListener('click', function () {
    var nuevo = temaEsOscuro() ? 'claro' : 'oscuro';
    document.documentElement.setAttribute('data-tema', nuevo);
    try {
      localStorage.setItem('estado-tema', nuevo);
    } catch (e) {}
    actualizarBotonTema();
  });

  if (window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', actualizarBotonTema);
  }

  /* ---------- Arranque ---------- */

  actualizarBotonTema();
  cargar();
  window.setInterval(function () {
    if (!document.hidden) {
      cargar();
    }
  }, INTERVALO_MS);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && Date.now() - estado.ultimaCarga > INTERVALO_MS) {
      cargar();
    }
  });
})();
