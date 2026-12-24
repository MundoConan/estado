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

  // Medidas de la gráfica: alto del dibujo y hueco para sus cifras del eje.
  var ALTO_GRAFICA = 80;
  var MARGEN_EJE_Y = 48;
  var ANCHO_MINIMO_GRAFICA = 160;

  var elResumen = document.getElementById('resumen');
  var elSitios = document.getElementById('sitios');
  var elAviso = document.getElementById('aviso-datos');
  var elSeccionIncidencias = document.getElementById('seccion-incidencias');
  var elIncidencias = document.getElementById('incidencias');
  var elSeccionGraficas = document.getElementById('seccion-graficas');
  var elGraficas = document.getElementById('graficas');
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

  // Lo último pintado en cada caja: solo se reescribe cuando cambia, para no
  // mover el foco ni repetir avisos en el refresco de cada 5 minutos.
  var ultimoHtml = new WeakMap();
  var claseResumenAnterior = null;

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

  /* ---------- Piezas dibujadas ---------- */

  var TACHA = '<path class="tacha" d="M5.5 5.5l9 9M14.5 5.5l-9 9"/>';
  var NUCLEO = '<rect x="6" y="6" width="8" height="8" rx="2"/>';
  var ICO_ENLACE = '<svg class="ico" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M6.5 3.5h6v6M12.5 3.5l-9 9"/></svg>';
  var ICO_ABAJO = '<svg class="ico" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M8 3v10M3.5 8.5 8 13l4.5-4.5"/></svg>';
  var ICO_AVISO = '<svg class="ico" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false"><path d="M10 3.2 17.8 17H2.2L10 3.2Z"/><path d="M10 9v4M10 15.6h.01"/></svg>';

  // Casilla de 20: llena confirma o avisa, hueca no tiene datos, tachada cayó.
  function svgCasilla(clase, tam, interior) {
    return '<svg class="casilla' + (clase ? ' casilla--' + clase : '') + '" viewBox="0 0 20 20"' +
      ' width="' + tam + '" height="' + tam + '" aria-hidden="true" focusable="false">' +
      '<rect x="1" y="1" width="18" height="18" rx="3"/>' + (interior || '') + '</svg>';
  }

  function casillaEstado(clase) {
    if (clase === 'ok') {
      return svgCasilla('ok', 20);
    }
    if (clase === 'lenta') {
      return svgCasilla('lenta', 20);
    }
    if (clase === 'caida') {
      return svgCasilla('caida', 20, TACHA);
    }
    return svgCasilla('', 20);
  }

  function casillaIncidencia(estadoIncidencia) {
    if (estadoIncidencia === 'en_curso') {
      return svgCasilla('caida', 20, TACHA);
    }
    if (estadoIncidencia === 'programado') {
      return svgCasilla('programada', 20, NUCLEO);
    }
    if (estadoIncidencia === 'resuelto') {
      return svgCasilla('ok', 20);
    }
    return svgCasilla('', 20);
  }

  function enlaceExterno(clase, href, texto) {
    return '<a' + (clase ? ' class="' + clase + '"' : '') + ' href="' + escapar(href) +
      '" target="_blank" rel="noopener noreferrer">' + texto + ICO_ENLACE + '</a>';
  }

  function pintarSiCambia(el, html) {
    if (ultimoHtml.get(el) === html) {
      return false;
    }
    ultimoHtml.set(el, html);
    el.innerHTML = html;
    return true;
  }

  function vaciar(el) {
    ultimoHtml.set(el, '');
    el.innerHTML = '';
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

  // Incidencias en curso, primero las que tocan a una web caída, luego a una
  // lenta, y dentro de cada grupo la más reciente.
  function incidenciasEnCurso(datos, caidas, lentas) {
    var lista = datos && Array.isArray(datos.incidencias) ? datos.incidencias : [];

    function toca(incidencia, sitios) {
      var webs = Array.isArray(incidencia.webs) ? incidencia.webs : [];
      if (!webs.length || webs.indexOf('todas') !== -1) {
        return sitios.length > 0;
      }
      return sitios.some(function (s) { return webs.indexOf(s.id) !== -1; });
    }

    function prioridad(incidencia) {
      return toca(incidencia, caidas) ? 2 : (toca(incidencia, lentas) ? 1 : 0);
    }

    return lista.filter(function (i) { return i && i.estado === 'en_curso'; }).sort(function (a, b) {
      return (prioridad(b) - prioridad(a)) || (new Date(b.inicio) - new Date(a.inicio));
    });
  }

  function renderResumen(actual) {
    var sitios = Array.isArray(actual.sitios) ? actual.sitios : [];
    var caidas = sitios.filter(function (s) { return s.estado === 'caida'; });
    var lentas = sitios.filter(function (s) { return s.estado === 'lenta'; });
    var clase;
    var titulo;
    var detalle;

    if (!sitios.length) {
      clase = 'neutro';
      titulo = 'Todavía no hay webs configuradas';
      detalle = 'En cuanto haya webs en sitios.json, aparecerán aquí.';
    } else if (caidas.length) {
      clase = 'caida';
      titulo = caidas.length + ' ' + plural(caidas.length, 'web caída', 'webs caídas');
      detalle = 'Caídas: ' + caidas.map(function (s) { return s.nombre; }).join(', ') + '.';
      if (lentas.length) {
        detalle += ' Lentas: ' + lentas.map(function (s) { return s.nombre; }).join(', ') + '.';
      }
    } else if (lentas.length) {
      clase = 'lenta';
      titulo = lentas.length + ' ' + plural(lentas.length, 'web va lenta', 'webs van lentas');
      detalle = 'Lentas: ' + lentas.map(function (s) { return s.nombre; }).join(', ') + '. El resto funciona correctamente.';
    } else {
      clase = 'ok';
      titulo = 'Todo funciona correctamente';
      detalle = sitios.length + ' ' + plural(sitios.length, 'web comprobada', 'webs comprobadas') + '.';
    }

    var enCurso = incidenciasEnCurso(estado.incidencias, caidas, lentas);
    var incidencia = '';
    if (enCurso.length) {
      incidencia = '<p class="placa-incidencia"><span class="placa-etiqueta">En curso</span>' +
        '<a href="#incidencia-' + escapar(enCurso[0].id) + '">' + escapar(enCurso[0].titulo) + ICO_ABAJO + '</a>';
      if (enCurso.length > 1) {
        incidencia += '<a class="placa-mas" href="#seccion-incidencias">y ' + (enCurso.length - 1) + ' más</a>';
      }
      incidencia += '</p>';
    }

    var html =
      '<svg class="casilla-grande" viewBox="0 0 44 44" width="44" height="44" aria-hidden="true" focusable="false">' +
        '<rect x="2" y="2" width="40" height="40" rx="6"/>' +
        (clase === 'caida' ? '<path class="tacha" pathLength="1" d="M12.5 12.5l19 19M31.5 12.5l-19 19"/>' : '') +
      '</svg>' +
      '<h2 class="placa-veredicto">' + escapar(titulo) + '</h2>' +
      '<p class="placa-detalle">' + escapar(detalle) + '</p>' +
      incidencia;

    var cambio = pintarSiCambia(elResumen, html);
    elResumen.hidden = false;
    elResumen.className = 'placa placa--' + clase +
      ((cambio && claseResumenAnterior !== null && clase === 'caida') ? ' placa--tachar' : '');
    elResumen.setAttribute('aria-busy', 'false');
    claseResumenAnterior = clase;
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
      pintarSiCambia(elAviso, ICO_AVISO + '<span>' + escapar('Los datos tienen más de hora y media (' +
        (horas >= 1 ? 'hace ' + horas + ' h' : 'más de 90 minutos') +
        '). Puede que las comprobaciones se hayan detenido.') + '</span>');
      elAviso.hidden = false;
    } else {
      elAviso.hidden = true;
    }
  }

  /* ---------- Tabla de webs ---------- */

  function infoEstado(estadoSitio) {
    if (estadoSitio === 'ok') {
      return { texto: 'Funciona', clase: 'ok' };
    }
    if (estadoSitio === 'lenta') {
      return { texto: 'Lenta', clase: 'lenta' };
    }
    if (estadoSitio === 'caida') {
      return { texto: 'Caída', clase: 'caida' };
    }
    return { texto: 'Desconocido', clase: 'neutro' };
  }

  function riel(ventana, nombre, pctTexto) {
    var dias = ventana.map(function (d) {
      var clase = d.dia ? claseDia(d.dia) : 'sin';
      var pct = d.porcentaje === null ? 'sin datos' : formatearPct(d.porcentaje);
      return '<span class="dia dia--' + clase + '" data-fecha="' + escapar(d.clave) +
        '" data-pct="' + escapar(pct) + '"></span>';
    }).join('');
    return '<div class="riel" role="img" aria-label="' +
      escapar('Historial de 90 días de ' + nombre + ': ' + pctTexto + ' de tiempo funcionando') + '">' +
      dias + '</div>' +
      '<div class="riel-pie" aria-hidden="true"><span>hace 90 días</span><span>hoy</span></div>';
  }

  function leyenda() {
    return '<ul class="leyenda" aria-label="Leyenda del estado y del historial de 90 días">' +
      '<li>' + svgCasilla('ok', 16) + 'Funciona</li>' +
      '<li>' + svgCasilla('lenta', 16) + 'Lenta</li>' +
      '<li>' + svgCasilla('caida', 16, TACHA) + 'Caída</li>' +
      '<li>' + svgCasilla('', 16) + 'Sin datos</li>' +
    '</ul>';
  }

  function filaSitio(sitio, historial, referencia) {
    var info = infoEstado(sitio.estado);
    var ventana = ventanaHistorial(historial, sitio.id, referencia);
    var pct = porcentajeVentana(ventana);
    var pctTexto = pct === null ? 'sin datos' : formatearPct(pct);
    var tiempo = typeof sitio.tiempo_ms === 'number' && isFinite(sitio.tiempo_ms)
      ? formatearMs(sitio.tiempo_ms) + ' ms'
      : 'sin respuesta';

    var fila =
      '<tr class="fila" data-id="' + escapar(sitio.id) + '" data-estado="' + escapar(sitio.estado) + '">' +
        '<th scope="row" class="celda-web">' + enlaceExterno('web', sitio.url, escapar(sitio.nombre)) + '</th>' +
        '<td class="celda-estado"><span class="estado">' + casillaEstado(info.clase) + info.texto + '</span></td>' +
        '<td class="cifra cifra--tiempo"><span class="cifra-etiqueta">Tiempo de respuesta: </span><strong>' + escapar(tiempo) + '</strong></td>' +
        '<td class="cifra cifra--pct"><span class="cifra-etiqueta">Últimos 90 días: </span><strong>' + escapar(pctTexto) + '</strong></td>' +
        '<td class="celda-riel">' + riel(ventana, sitio.nombre, pctTexto) + '</td>' +
      '</tr>';

    if (sitio.aviso_certificado && typeof sitio.dias_certificado === 'number') {
      fila += '<tr class="fila fila--aviso"><td colspan="5"><p class="aviso-fila">' + ICO_AVISO +
        '<span>El certificado HTTPS caduca en ' + sitio.dias_certificado + ' ' +
        plural(sitio.dias_certificado, 'día', 'días') + '.</span></p></td></tr>';
    }
    return fila;
  }

  function renderSitios(actual, historial) {
    var referencia = fechaReferencia(actual);
    var sitios = Array.isArray(actual.sitios) ? actual.sitios : [];
    if (!sitios.length) {
      pintarSiCambia(elSitios, '<p class="vacio">Todavía no hay webs configuradas. Se añaden en <code>sitios.json</code>.</p>');
      return;
    }

    var html =
      '<table class="tabla">' +
        '<caption class="visualmente-oculto">Estado, tiempo de respuesta e historial de los últimos 90 días de cada web</caption>' +
        '<colgroup><col class="col-web"><col class="col-estado"><col class="col-tiempo"><col class="col-pct"><col></colgroup>' +
        '<thead class="tabla-cabecera"><tr>' +
          '<th scope="col" class="celda-web">Web</th>' +
          '<th scope="col" class="celda-estado">Estado</th>' +
          '<th scope="col" class="cifra">Tiempo de<br>respuesta</th>' +
          '<th scope="col" class="cifra">Últimos<br>90 días</th>' +
          '<th scope="col" class="celda-riel"><span class="riel-extremos"><span>hace 90 días</span><span>hoy</span></span></th>' +
        '</tr></thead>' +
        '<tbody>' + sitios.map(function (sitio) {
          return filaSitio(sitio, historial, referencia);
        }).join('') + '</tbody>' +
      '</table>' +
      leyenda();

    pintarSiCambia(elSitios, html);
  }

  /* ---------- Gráfica de tiempo de respuesta ---------- */

  function puntosGrafica(historial, id, referencia, horas) {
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
    return puntos;
  }

  // El dibujo se genera con el ancho real de su hueco, para que las cifras
  // de los ejes queden en el mismo cuerpo de letra que el resto de la página.
  function pintarGrafica(lienzo, id, nombre, horas, forzar) {
    var referencia = fechaReferencia(estado.actual);
    var puntos = puntosGrafica(estado.historial, id, referencia, horas);

    if (!puntos.length) {
      if (forzar || lienzo.getAttribute('data-vacia') !== '1') {
        lienzo.innerHTML = '<p class="grafica-vacia">Todavía no hay datos de tiempo de respuesta en este rango.</p>';
        lienzo.setAttribute('data-vacia', '1');
      }
      return;
    }

    var ancho = lienzo.clientWidth - MARGEN_EJE_Y;
    if (!(ancho >= ANCHO_MINIMO_GRAFICA)) {
      // El hueco aún no tiene medidas (pestaña oculta): se repinta al volver.
      ancho = ANCHO_MINIMO_GRAFICA * 3;
      lienzo.setAttribute('data-repintar', '1');
    } else {
      lienzo.removeAttribute('data-repintar');
    }
    if (!forzar && lienzo.getAttribute('data-vacia') !== '1' &&
        lienzo.getAttribute('data-ancho') === String(ancho) &&
        lienzo.getAttribute('data-rango') === String(horas)) {
      return;
    }
    lienzo.removeAttribute('data-vacia');
    lienzo.setAttribute('data-ancho', String(ancho));
    lienzo.setAttribute('data-rango', String(horas));

    var fin = referencia.getTime();
    var inicio = fin - horas * 3600000;
    var alto = ALTO_GRAFICA;
    var maximo = Math.max.apply(null, puntos.map(function (p) { return p.valor; }));
    var tope = Math.max(4000, Math.ceil((maximo * 1.15) / 1000) * 1000);

    function x(instante) {
      return ((instante - inicio) / (fin - inicio)) * ancho;
    }
    function y(valor) {
      return (1 - valor / tope) * alto;
    }

    var trazos = [];
    var anterior = null;
    puntos.forEach(function (p) {
      var comando = (anterior === null || p.instante - anterior > 2.5 * 3600000) ? 'M' : 'L';
      trazos.push(comando + x(p.instante).toFixed(1) + ',' + y(p.valor).toFixed(1));
      anterior = p.instante;
    });

    var puntosSVG = puntos.length <= 60 ? puntos.map(function (p) {
      return '<circle class="punto" cx="' + x(p.instante).toFixed(1) + '" cy="' + y(p.valor).toFixed(1) + '" r="2.6"></circle>';
    }).join('') : '';

    var formatoEje = horas <= 24 ? formatoDiaHoraCorto : formatoDiaCorto;
    var yUmbral = y(UMBRAL_LENTA_MS).toFixed(1);
    var yBase = alto - 0.5;

    lienzo.innerHTML =
      '<div class="grafica">' +
        '<div class="eje-y" aria-hidden="true">' +
          '<span class="eje" style="top:.5px">' + (tope / 1000) + ' s</span>' +
          '<span class="eje" style="top:' + yUmbral + 'px">3 s</span>' +
          // Sin etiqueta «0»: pegada a la línea base chocaba con la primera
          // fecha del eje horizontal y con el origen de la línea.
        '</div>' +
        '<svg class="trazo" viewBox="0 0 ' + ancho + ' ' + alto + '" role="img" aria-label="' +
          escapar('Gráfica del tiempo de respuesta de ' + nombre + ' en las últimas ' +
            (horas === 24 ? '24 horas' : '7 días') + '. La línea discontinua marca los 3 segundos.') + '">' +
          '<line class="rejilla" x1="0" y1="0.5" x2="' + ancho + '" y2="0.5"></line>' +
          '<line class="rejilla rejilla--base" x1="0" y1="' + yBase + '" x2="' + ancho + '" y2="' + yBase + '"></line>' +
          '<line class="umbral" x1="0" y1="' + yUmbral + '" x2="' + ancho + '" y2="' + yUmbral + '"></line>' +
          '<path class="linea" d="' + trazos.join(' ') + '"></path>' +
          puntosSVG +
        '</svg>' +
        '<div class="eje-x" aria-hidden="true">' +
          '<span class="eje">' + escapar(formatoEje.format(new Date(inicio))) + '</span>' +
          '<span class="eje">' + escapar(formatoEje.format(new Date(fin))) + '</span>' +
        '</div>' +
      '</div>';
  }

  function pintarFilaGrafica(fila, forzar) {
    var lienzo = fila.querySelector('[data-grafica]');
    if (!lienzo || !estado.actual) {
      return;
    }
    var id = fila.getAttribute('data-id');
    pintarGrafica(lienzo, id, fila.getAttribute('data-nombre'), estado.rangos.get(id) || 24, forzar);
  }

  function repintarGraficas() {
    if (elSeccionGraficas.hidden) {
      return;
    }
    elGraficas.querySelectorAll('.fila-grafica').forEach(function (fila) {
      var lienzo = fila.querySelector('[data-grafica]');
      // Solo las que se dibujaron sin medidas o cuyo hueco cambió de ancho.
      if (lienzo && (lienzo.hasAttribute('data-repintar') ||
          (lienzo.clientWidth > 0 && lienzo.getAttribute('data-ancho') !== String(lienzo.clientWidth - MARGEN_EJE_Y)))) {
        pintarFilaGrafica(fila, false);
      }
    });
  }

  function htmlTablaGraficas(actual) {
    var sitios = Array.isArray(actual.sitios) ? actual.sitios : [];
    var html =
      '<table class="tabla tabla--graficas">' +
        '<caption class="visualmente-oculto">Gráfica del tiempo de respuesta de cada web en las últimas 24 horas o en los últimos 7 días</caption>' +
        '<colgroup><col class="col-web"><col class="col-rango"><col></colgroup>' +
        '<thead class="tabla-cabecera"><tr>' +
          '<th scope="col" class="celda-web">Web</th>' +
          '<th scope="col" class="celda-rango">Rango</th>' +
          '<th scope="col" class="celda-grafica">Tiempo de respuesta</th>' +
        '</tr></thead>' +
        '<tbody>' + sitios.map(function (sitio) {
          var rango = estado.rangos.get(sitio.id) || 24;
          return '<tr class="fila-grafica" data-id="' + escapar(sitio.id) + '" data-nombre="' + escapar(sitio.nombre) + '">' +
            '<th scope="row" class="celda-web">' + enlaceExterno('web', sitio.url, escapar(sitio.nombre)) + '</th>' +
            '<td class="celda-rango"><div class="rangos" role="group" aria-label="' + escapar('Rango de la gráfica de ' + sitio.nombre) + '">' +
              '<button type="button" class="rango" data-rango="24" aria-pressed="' + (rango === 24) + '">24 h</button>' +
              '<button type="button" class="rango" data-rango="168" aria-pressed="' + (rango === 168) + '">7 días</button>' +
            '</div></td>' +
            '<td class="celda-grafica"><div class="lienzo" data-grafica="' + escapar(sitio.id) + '"></div></td>' +
          '</tr>';
        }).join('') + '</tbody>' +
      '</table>';
    return html;
  }

  function pintarTodasGraficas() {
    elGraficas.querySelectorAll('.fila-grafica').forEach(function (fila) {
      pintarFilaGrafica(fila, true);
    });
  }

  // El HTML de la tabla no lleva datos (solo las webs y sus botones de rango), así que no dice
  // si el historial cambió. Las gráficas se repintan en cada carga, se reescriba la tabla o no.
  function renderGraficas(actual) {
    var sitios = Array.isArray(actual.sitios) ? actual.sitios : [];
    if (!sitios.length) {
      elSeccionGraficas.hidden = true;
      vaciar(elGraficas);
      return;
    }

    elSeccionGraficas.hidden = false;
    pintarSiCambia(elGraficas, htmlTablaGraficas(actual));
    pintarTodasGraficas();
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

  // El conversor escribe el texto de la incidencia y, debajo, un renglón
  // «Actualizaciones» seguido de líneas «- fecha: novedad». Si el texto no
  // sigue esa forma, se muestra entero tal cual llega.
  function repartirTexto(texto) {
    var lineas = String(texto == null ? '' : texto).split(/\r?\n/);
    var corte = -1;
    for (var i = 1; i < lineas.length; i++) {
      if (/^(##\s*)?actualizaciones\s*$/i.test(lineas[i].trim())) {
        corte = i;
        break;
      }
    }
    if (corte < 1) {
      return { texto: texto, actualizaciones: null };
    }

    var principal = lineas.slice(0, corte).join('\n').trim();
    var lista = [];
    for (i = corte + 1; i < lineas.length; i++) {
      var linea = lineas[i].trim();
      if (!linea) {
        continue;
      }
      var partida = /^[-*•]\s+(.*)$/.exec(linea);
      if (!partida) {
        return { texto: texto, actualizaciones: null };
      }
      lista.push(partida[1]);
    }

    if (!principal || !lista.length) {
      return { texto: texto, actualizaciones: null };
    }
    return { texto: principal, actualizaciones: lista };
  }

  function tarjetaIncidencia(incidencia, sitios) {
    var tipo = incidencia.tipo === 'mantenimiento' ? 'Mantenimiento' : 'Incidencia';
    var inicio = fechaHoraTexto(incidencia.inicio);
    var fin = incidencia.fin ? fechaHoraTexto(incidencia.fin) : null;
    var fechas = !inicio ? 'Fecha por confirmar' : (fin ? inicio + ' – ' + fin : 'Desde ' + inicio);
    var enlace = GITHUB_INCIDENCIAS + encodeURIComponent(incidencia.id) + '.md';
    var partes = repartirTexto(incidencia.texto);

    return '<article class="incidencia" id="incidencia-' + escapar(incidencia.id) + '" tabindex="-1">' +
      casillaIncidencia(incidencia.estado) +
      '<div class="incidencia-cuerpo">' +
        '<div class="incidencia-cabecera">' +
          '<h4>' + enlaceExterno('', enlace, escapar(incidencia.titulo)) + '</h4>' +
          '<p class="etiquetas"><span class="etiqueta">' + tipo + '</span>' +
            '<span class="etiqueta">' + escapar(etiquetaEstado(incidencia.estado)) + '</span></p>' +
        '</div>' +
        '<p class="incidencia-meta">' + escapar(fechas) + ' · ' + escapar(websTexto(incidencia.webs, sitios)) + '</p>' +
        '<p class="incidencia-texto">' + escapar(partes.texto) + '</p>' +
        (partes.actualizaciones
          ? '<div class="actualizaciones"><p class="actualizaciones-titulo">Actualizaciones</p><ul>' +
              partes.actualizaciones.map(function (a) { return '<li>' + escapar(a) + '</li>'; }).join('') +
            '</ul></div>'
          : '') +
      '</div>' +
    '</article>';
  }

  function renderIncidencias(datos, sitios) {
    elSeccionIncidencias.hidden = false;

    if (!datos) {
      pintarSiCambia(elIncidencias, '<p class="vacio">No se han podido cargar las incidencias.</p>');
      return;
    }

    var lista = Array.isArray(datos.incidencias) ? datos.incidencias.slice() : [];
    if (!lista.length) {
      pintarSiCambia(elIncidencias, '<p class="vacio">No hay incidencias ni mantenimientos registrados.</p>');
      return;
    }

    function porFecha(a, b) {
      return new Date(b.inicio) - new Date(a.inicio);
    }

    var grupos = [
      { titulo: 'En curso', elementos: lista.filter(function (i) { return i.estado === 'en_curso'; }).sort(porFecha) },
      { titulo: 'Programadas', elementos: lista.filter(function (i) { return i.estado === 'programado'; }).sort(function (a, b) { return new Date(a.inicio) - new Date(b.inicio); }) },
      { titulo: 'Resueltas recientes', elementos: lista.filter(function (i) { return i.estado === 'resuelto'; }).sort(porFecha).slice(0, 5) }
    ];

    pintarSiCambia(elIncidencias, grupos.filter(function (g) { return g.elementos.length; }).map(function (grupo) {
      return '<h3 class="grupo">' + grupo.titulo + '</h3>' +
        grupo.elementos.map(function (i) { return tarjetaIncidencia(i, sitios); }).join('');
    }).join(''));
  }

  /* ---------- Carga y refresco ---------- */

  function mostrarError(error) {
    if (window.console && console.error) {
      console.error(error);
    }
    elResumen.hidden = true;
    vaciar(elSitios);
    elSeccionIncidencias.hidden = true;
    elSeccionGraficas.hidden = true;
    vaciar(elGraficas);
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
    renderGraficas(actual);
  }

  // Las cargas se pueden solapar (un refresco que va lento, volver a la pestaña, el botón de
  // reintentar), así que cada una lleva su número. Los datos de una carga solo se enseñan si no
  // han enseñado ya los suyos otra más nueva: la que llega tarde no pisa a la nueva. Y de un fallo
  // solo se entera la página si viene de la última carga empezada, que es la que manda.
  var ultimaCargaEmpezada = 0;
  var ultimaCargaMostrada = 0;

  function cargar() {
    var numero = ++ultimaCargaEmpezada;
    return Promise.all([
      obtenerJSON('actual.json'),
      obtenerJSON('historial.json').catch(function () { return null; }),
      obtenerJSON('incidencias.json').catch(function () { return null; })
    ]).then(function (resultados) {
      // Una carga más nueva ya enseñó sus datos: esta llegó tarde y se descarta.
      if (numero <= ultimaCargaMostrada) {
        return;
      }
      var actual = resultados[0];
      if (!actual || typeof actual !== 'object' || !Array.isArray(actual.sitios)) {
        throw new Error('actual.json no tiene la forma esperada');
      }
      ultimaCargaMostrada = numero;
      estado.actual = actual;
      estado.historial = resultados[1];
      estado.incidencias = resultados[2];
      estado.ultimaCarga = Date.now();
      renderizar();
    }).catch(function (error) {
      // Hay una carga más nueva (en marcha o ya resuelta): ella es la que dice si algo falla.
      if (numero !== ultimaCargaEmpezada) {
        return;
      }
      if (estado.actual) {
        pintarSiCambia(elAviso, ICO_AVISO + '<span>No se ha podido actualizar el estado. Se reintentará en unos minutos.</span>');
        elAviso.hidden = false;
      } else {
        mostrarError(error);
      }
    });
  }

  elBotonReintentar.addEventListener('click', function () {
    elPanelError.hidden = true;
    cargar();
  });

  /* ---------- Rango de la gráfica ---------- */

  elGraficas.addEventListener('click', function (evento) {
    var boton = evento.target.closest('.rango');
    if (!boton) {
      return;
    }
    var fila = boton.closest('.fila-grafica');
    if (!fila) {
      return;
    }
    var id = fila.getAttribute('data-id');
    var rango = Number(boton.getAttribute('data-rango'));
    estado.rangos.set(id, rango);

    fila.querySelectorAll('.rango').forEach(function (b) {
      b.setAttribute('aria-pressed', String(Number(b.getAttribute('data-rango')) === rango));
    });

    // Los botones ya han cambiado en pantalla: lo último pintado debe ser lo que hay, o el
    // siguiente refresco lo vería distinto y reescribiría la tabla con el foco dentro.
    ultimoHtml.set(elGraficas, htmlTablaGraficas(estado.actual));

    pintarFilaGrafica(fila, true);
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
    // Centrado en el día, pero sin salirse de la ventana: el riel llega hasta los bordes de la
    // tabla, así que sus primeros y últimos días quedan pegados a los de la pantalla.
    var mitad = elTooltip.offsetWidth / 2;
    var x = Math.min(window.innerWidth - margen - mitad, Math.max(margen + mitad, caja.left + caja.width / 2));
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

  // El color de la barra del navegador sigue el tema elegido; sin elección,
  // cada pieza se entrega solo a su tema del sistema, como está escrita.
  function fijarThemeColor(tema) {
    var metas = document.querySelectorAll('meta[name="theme-color"]');
    for (var i = 0; i < metas.length; i++) {
      var claro = metas[i].getAttribute('content') === '#f4f6fb';
      if (tema === 'claro' || tema === 'oscuro') {
        metas[i].media = (tema === 'claro') === claro ? 'all' : 'not all';
      } else {
        metas[i].media = claro ? '(prefers-color-scheme: light)' : '(prefers-color-scheme: dark)';
      }
    }
  }

  function actualizarBotonTema() {
    var oscuro = temaEsOscuro();
    var texto = oscuro ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro';
    elBotonTema.setAttribute('aria-label', texto);
    elBotonTema.title = texto;
    fijarThemeColor(document.documentElement.getAttribute('data-tema'));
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
    var consultaOscuro = window.matchMedia('(prefers-color-scheme: dark)');
    if (consultaOscuro.addEventListener) {
      consultaOscuro.addEventListener('change', actualizarBotonTema);
    } else if (consultaOscuro.addListener) {
      consultaOscuro.addListener(actualizarBotonTema);
    }
  }

  /* ---------- Arranque ---------- */

  actualizarBotonTema();
  cargar();
  window.setInterval(function () {
    if (!document.hidden) {
      cargar();
    }
  }, INTERVALO_MS);

  var avisoRedimension = 0;
  window.addEventListener('resize', function () {
    ocultarTooltip();
    window.clearTimeout(avisoRedimension);
    avisoRedimension = window.setTimeout(repintarGraficas, 150);
  });

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) {
      repintarGraficas();
      if (Date.now() - estado.ultimaCarga > INTERVALO_MS) {
        cargar();
      }
    }
  });
})();
