---
name: Estado de MundoConan
description: "Página de estado de las webs de MundoConan: un solo cuerpo de letra y el estado dicho con casillas llenas, huecas y tachadas."
# Tokens copiados el 2026-12-22 de docs/estilo.css, docs/index.html y docs/app.js (rama estilo_pagina).
# Colores: las claves sin sufijo son el tema claro (los valores por defecto de :root) y las que acaban
# en -oscuro, el tema oscuro. Las que valen en los dos temas llevan un solo valor.
colors:
  # Tema claro: papeles y tintas
  fondo: "#f4f6fb"
  superficie: "#ffffff"
  superficie-2: "#f6f8fc"
  texto: "#0e1630"
  texto-2: "#3e4b6b"
  texto-3: "#58637d"
  borde: "rgba(20, 35, 75, .1)"
  borde-fuerte: "rgba(20, 35, 75, .3)"
  casilla-borde: "rgba(14, 22, 48, .5)"
  # Tema oscuro: papeles y tintas
  fondo-oscuro: "#070b16"
  superficie-oscuro: "#141e35"
  superficie-2-oscuro: "rgba(234, 240, 253, .05)"
  texto-oscuro: "#eaf0fd"
  texto-2-oscuro: "#b1bdd8"
  texto-3-oscuro: "#8494b5"
  borde-oscuro: "rgba(255, 255, 255, .09)"
  borde-fuerte-oscuro: "rgba(255, 255, 255, .28)"
  casilla-borde-oscuro: "rgba(234, 240, 253, .5)"
  # Marcas de estado
  verde: "#2bc48a"
  verde-borde: "#12925f"
  ambar: "#c96a00"
  ambar-oscuro: "#f5b942"
  carmesi: "#d3192f"
  carmesi-oscuro: "#ff5468"
  dorado: "#b4770f"
  dorado-oscuro: "#f5b942"
  azul: "#2f5bea"
  azul-oscuro: "#5b8cff"
  # Placa invertida (tema claro: azul noche)
  placa-1: "#141e35"
  placa-2: "#070b16"
  placa-texto: "#eaf0fd"
  placa-texto-2: "#b1bdd8"
  placa-filete: "rgba(234, 240, 253, .24)"
  placa-casilla: "rgba(234, 240, 253, .62)"
  placa-carmesi: "#ff5468"
  placa-ambar: "#f5b942"
  # Placa invertida (tema oscuro: casi blanca)
  placa-1-oscuro: "#eaf0fd"
  placa-2-oscuro: "#eaf0fd"
  placa-texto-oscuro: "#070b16"
  placa-texto-2-oscuro: "#3e4b6b"
  placa-filete-oscuro: "rgba(7, 11, 22, .18)"
  placa-casilla-oscuro: "rgba(7, 11, 22, .5)"
  placa-carmesi-oscuro: "#d3192f"
  placa-ambar-oscuro: "#c96a00"
  # Azulejo de marca (tema claro: azul con trazo dorado)
  azulejo-1: "#1f2c49"
  azulejo-2: "#070b16"
  azulejo-trazo: "#f5b942"
  azulejo-realce: "#eaf0fd"
  # Azulejo de marca (tema oscuro: dorado con trazo azul noche)
  azulejo-1-oscuro: "#f5b942"
  azulejo-2-oscuro: "#d9a232"
  azulejo-trazo-oscuro: "#070b16"
  azulejo-realce-oscuro: "#ffffff"
# Las claves de components llevan las referencias al tema claro; en el tema oscuro cada clave de color
# cambia su sufijo a -oscuro (las que no llevan sufijo y son iguales en los dos temas no cambian).
typography:
  body:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  veredicto:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: "1rem"
    fontWeight: 800
    lineHeight: 1.5
    letterSpacing: "0.06em"
  titulo:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: "1rem"
    fontWeight: 800
    lineHeight: 1.5
    letterSpacing: "-0.01em"
  etiqueta:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.5
    letterSpacing: "0.1em"
  cifra:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.5
  code:
    fontFamily: 'ui-monospace, "Cascadia Mono", "SF Mono", Consolas, Menlo, monospace'
rounded:
  radio: "16px"
  radio-control: "12px"
  # Formas pequeñas: el radio baja en proporción al lado de la figura (detallado en «Shapes»).
  radio-azulejo: "11px"
  radio-azulejo-medio: "10px"
  radio-azulejo-pie: "9px"
  radio-tooltip: "8px"
  radio-foco: "4px"
  radio-vineta: "2px"
  radio-riel: "1.5px"
# La hoja no declara variables de espaciado: estos son los escalones que se repiten en sus reglas.
spacing:
  salto: "4px"
  hueco: "8px"
  celda: "12px"
  margen: "16px"
  bloque: "20px"
  panel: "24px"
  seccion: "40px"
components:
  placa:
    textColor: "{colors.placa-texto}"
    rounded: "{rounded.radio}"
    padding: "20px 24px"
  placa-veredicto:
    typography: "{typography.veredicto}"
    textColor: "{colors.placa-texto}"
  caja:
    backgroundColor: "{colors.superficie}"
    rounded: "{rounded.radio}"
  aviso:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.texto}"
    rounded: "{rounded.radio-control}"
    padding: "12px 16px"
  boton-fantasma:
    textColor: "{colors.placa-texto}"
    rounded: "{rounded.radio-control}"
    padding: "8px 16px"
  boton-icono:
    textColor: "{colors.texto}"
    rounded: "{rounded.radio-control}"
    width: "40px"
    height: "40px"
  rango:
    textColor: "{colors.texto-2}"
    rounded: "{rounded.radio-control}"
    padding: "8px 12px"
  rango-activo:
    backgroundColor: "{colors.texto}"
    textColor: "{colors.superficie}"
    rounded: "{rounded.radio-control}"
    padding: "8px 12px"
  casilla:
    size: "20px"
  casilla-grande:
    size: "44px"
  riel:
    height: "16px"
  tooltip:
    backgroundColor: "{colors.placa-1}"
    textColor: "{colors.placa-texto}"
    padding: "6px 10px"
  azulejo:
    size: "36px"
  cabecera:
    textColor: "{colors.texto}"
    height: "64px"
  fila:
    textColor: "{colors.texto}"
    padding: "12px"
  incidencia:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.texto}"
    padding: "16px 24px"
---

# Design System: Estado de MundoConan

## Overview

**Creative North Star: "El horario de bolsillo"**

Estado de MundoConan es la página de estado de las siete webs públicas de la familia MundoConan. Su sistema visual sale del horario de aerolínea de bolsillo de 1971 (mundo `rw-timetable-slide-rack` del catálogo de Impeccable), la dirección que Azuel eligió el 2026-12-21 al comparar tres vistas previas (referencia de tirada `seed:e79eecb96b74d575`). De ese horario toma dos cosas: un solo tamaño de letra en toda la página y el estado dicho con marcas en casillas fijas. De la familia hereda el azul noche, la cabecera de cristal con la cerradura de marca, los radios de 16 y 12 px y los filetes de 1 px. Su gesto propio es la placa del veredicto: la única superficie invertida de la pantalla.

Es una pantalla para operar y leer de un vistazo, casi siempre desde el móvil. La precisión manda sobre la expresión y la marca vive en los detalles. Las webs no van en tarjetas: van en filas dentro de una sola caja rayada. La jerarquía no cambia el tamaño de la letra; la dan el peso, las mayúsculas, la inversión y los filetes. Los colores de estado son rellenos de casilla, nunca pastillas, puntos ni bandas. Las marcas de datos son planas: el degradado solo aparece en la placa y en el azulejo de marca.

Dos compromisos de producto acotan este sistema: nada se carga de fuera (ni fuentes, ni librerías, ni recursos remotos: pila de fuentes del sistema e iconos SVG propios), y la página hereda la identidad de la familia sin dejar de ser ella misma. Se rechazó, al elegir la dirección, el esquema de la categoría: una rejilla de tarjetas por web con su pastilla, su barra de 90 días y su miniatura de respuesta. Del horario original no se importa ni la cama dorada ni la inclinación de 11 grados.

*Todos los valores de este documento están copiados de lo construido (`docs/estilo.css`, `docs/index.html`, `docs/app.js`; rama `estilo_pagina`, 2026-12-22).*

**Key Characteristics:**
- Un solo cuerpo de letra (16 px): el rango lo dan peso, mayúsculas, inversión y filetes.
- El estado se dice en casillas cuadradas: llena hay datos, hueca no los hay, verde confirma, ámbar avisa, carmesí tacha.
- Una sola placa invertida por pantalla: el veredicto, con el enlace a la incidencia en curso.
- Filas rayadas con filetes de 1 px en vez de tarjetas; radios de 16 px (cajas) y 12 px (controles).
- Azul noche de la familia en los dos temas, con la placa invertida en cada uno.
- Riel de 90 casillas por web: los días sin datos se ven tan anchos como los que los tienen.
- Sin fuentes ni recursos externos: pila del sistema e iconos SVG de un solo trazo.

## Colors

La paleta es la de la familia MundoConan: papeles y tintas azules nocturnos que hacen de neutros, tres colores de estado que rellenan casillas, un azul para lo interactivo y un dorado de marca. Cambia de tema entera: en oscuro los papeles se vuelven azul noche y las tintas casi blancas, y el ámbar y el carmesí se aclaran para seguir leyéndose. El verde es el mismo en los dos temas. Las claves del frontmatter son los nombres de las variables de la hoja (`--fondo`, `--texto-2`…); las que acaban en `-oscuro` son el tema oscuro.

### Primary

- **Verde de confirmación** (`verde`, #2bc48a): relleno de la casilla y del día que funcionan, y del cuadro grande de la placa cuando todo va bien. En claro lleva un filete **verde filete** (`verde-borde`, #12925f), porque el relleno solo contrasta 2,24:1 con el blanco; en oscuro el filete es el mismo verde.
- **Carmesí de caída** (`carmesi`, #d3192f en claro; `carmesi-oscuro`, #ff5468 en oscuro): la cruz que tacha la casilla y el relleno del día caído. Sobre la placa usa su propio par (`placa-carmesi`, #ff5468; `placa-carmesi-oscuro`, #d3192f): la etiqueta «En curso», el subrayado de sus enlaces al pasar el puntero y el tachado del cuadro grande.

### Secondary

- **Ámbar de aviso** (`ambar`, #c96a00 en claro; `ambar-oscuro`, #f5b942 en oscuro): relleno de la casilla y del día lentos, filete del aviso, icono de aviso y umbral de 3 segundos de la gráfica. Nunca es color de texto: en claro contrasta 3,79:1 con el blanco. Sobre la placa, `placa-ambar` (#f5b942) y `placa-ambar-oscuro` (#c96a00).
- **Azul interactivo** (`azul`, #2f5bea en claro; `azul-oscuro`, #5b8cff en oscuro): enlaces al pasar el puntero, anillo de foco, selección de texto y línea de la gráfica. No es un acento decorativo: marca lo que se puede tocar o seleccionar.

### Tertiary

- **Dorado de marca** (`dorado`, #b4770f en claro; `dorado-oscuro`, #f5b942 en oscuro): filete y núcleo de la casilla de mantenimiento programado. En oscuro coincide con el ámbar.
- **Azulejo de marca** (`azulejo-1` → `azulejo-2`, degradado a 135°; claro #1f2c49 → #070b16 con trazo #f5b942; oscuro #f5b942 → #d9a232 con trazo #070b16): el cuadro de la cabecera y del pie donde vive la lupa. Al pasar el puntero el trazo pasa al realce (`azulejo-realce`, #eaf0fd; `azulejo-realce-oscuro`, #ffffff).

### Neutral

- **Azul niebla** (`fondo`, #f4f6fb) y **Azul noche** (`fondo-oscuro`, #070b16): el papel de la página en cada tema.
- **Blanco papel** (`superficie`, #ffffff) y **Azul noche superficie** (`superficie-oscuro`, #141e35): cajas, avisos y cabecera.
- **Superficie hundida** (`superficie-2`, #f6f8fc en claro; `superficie-2-oscuro`, un velo del 5 % del blanco frío): cabecera de tabla, leyenda, grupos de incidencias, pie y fondo de fila al pasar.
- **Tinta noche** (`texto`, #0e1630) y **Casi blanco frío** (`texto-oscuro`, #eaf0fd): texto principal; también el cuadro de la casilla tachada y el fondo del segmento de rango activo.
- **Tinta atenuada** (`texto-2`, #3e4b6b; `texto-2-oscuro`, #b1bdd8): detalles, ejes, notas de sección y texto del pie.
- **Tinta tenue** (`texto-3`, #58637d; `texto-3-oscuro`, #8494b5): iconos junto a enlaces, etiquetas de incidencia, extremos del riel y notas.
- **Filetes**: `borde` (tinta al 10 % en claro, luz al 9 % en oscuro) para cajas, celdas, cabecera y pie; `borde-fuerte` (30 % y 28 %) para el filete de botones y segmentos, la base de la gráfica y el subrayado en reposo de los enlaces; `casilla-borde` (50 %) para el trazo de la casilla hueca y del día sin datos.
- **Placa invertida** (claro: `placa-1` #141e35 → `placa-2` #070b16; oscuro: `placa-1-oscuro` → `placa-2-oscuro`, #eaf0fd): la placa es el tema contrario. Lleva su propia tinta (`placa-texto` #eaf0fd / `placa-texto-oscuro` #070b16), su tinta atenuada (`placa-texto-2` #b1bdd8 / #3e4b6b), su filete de columna (`placa-filete`, luz al 24 % / tinta al 18 %) y el trazo de su cuadro grande (`placa-casilla`, 62 % / 50 %).

**Contraste medido.** Razones WCAG 2 calculadas el 2026-12-22 sobre los valores de las variables, en sus fondos reales de cada tema: la tinta principal queda a 12,77:1 o más; la atenuada, a 7,58:1 o más; la tenue, a 4,78:1 o más (justo por encima de 4,5:1 sobre la superficie hundida en oscuro); el azul, a 4,61:1 o más; el carmesí de la placa como texto, a 4,65:1 o más. No es un muestreo en pantalla.

### Named Rules

**La regla de la casilla fija.** El estado se dice siempre en la misma casilla cuadrada: llena hay datos, hueca no los hay; verde confirma, ámbar avisa, carmesí tacha. Nunca con pastillas, puntos ni bandas de color.

**La regla del carmesí reservado.** El carmesí es de la caída y de lo que está en curso. Lo interactivo va en azul: enlaces al pasar, anillo de foco, selección y línea de la gráfica.

**La regla de una sola placa.** En cada pantalla hay una sola superficie invertida: la placa del veredicto. Si los datos no cargan, la placa de error ocupa su lugar.

**La regla de los datos planos.** El degradado solo vive en la placa y en el azulejo de marca. Las marcas de datos (casillas, días, líneas de la gráfica) son relleno plano con filete.

## Typography

**Display Font:** no hay. El veredicto de la placa va en la misma pila del cuerpo, a peso 800 y en mayúsculas.
**Body Font:** la sans del sistema (`ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`); en cada equipo es su fuente de interfaz.
**Label/Mono Font:** las etiquetas van en la misma sans. La monoespaciada del sistema (`ui-monospace, "Cascadia Mono", "SF Mono", Consolas, Menlo, monospace`) solo para nombres de fichero y código.

**Character:** una sola voz, sin adornos. Todo el texto hereda el mismo tamaño (el del cuerpo: 16 px con el ajuste por defecto del navegador) y la misma línea de 24 px. La jerarquía es de peso y de caja, no de escala.

### Hierarchy

- **Veredicto** (800, 16 px heredado, línea de 24 px, mayúsculas, tracking de .06em, títulos equilibrados): la frase que dice qué pasa, en la placa.
- **Título** (800, tracking de −.01em): el nombre de la marca, los títulos de sección («Incidencias y mantenimientos», «Tiempo de respuesta») y la marca del pie.
- **Etiqueta** (700, mayúsculas): rótulos de columna de tabla (.06em), etiquetas de incidencia (.08em), la etiqueta «En curso» y los grupos de incidencias (.1em). El título de la página va a .2em y pierde las mayúsculas y el tracking por debajo de 720 px.
- **Cifra** (700 sobre el cuerpo, tabulares): tiempo de respuesta y porcentaje, en negrita dentro de su celda. También van en tabulares los ejes de la gráfica y el tooltip del historial.
- **Body** (400, línea de 24 px): todo lo demás. El texto de las incidencias no pasa de 66ch por línea.
- **Semipesado** (600): lo que se lee pegado a una casilla (el nombre del estado, la leyenda), el aviso de certificado, el botón de rango y el tooltip.
- **Enlace con peso** (700): los nombres de web, los títulos de incidencia y los enlaces de la placa.

### Named Rules

**La regla del cuerpo único.** Un solo tamaño de letra en toda la página: el del cuerpo. El rango lo dan el peso, las mayúsculas, la inversión y los filetes; ningún titular se agranda y ninguna nota se empequeñece.

**La regla del peso como escala.** 400 el cuerpo; 600 lo que se lee pegado a una casilla; 700 las etiquetas, las cifras y los enlaces con nombre; 800 el veredicto, la marca y los títulos de sección.

**La regla de la etiqueta en mayúsculas.** Toda etiqueta va en mayúsculas, a peso 700 y con tracking de .06 a .1 em. Los títulos de peso 800 van en caja normal, con tracking de −.01em y nunca por debajo de −.04em.

**La regla de la pila del sistema.** No se carga ninguna fuente externa: es un compromiso de Azuel. La página tiene que verse aunque cualquier tercero esté caído, así que la letra es la de interfaz de cada sistema y este sistema no tiene cara de display propia.

## Layout

Una sola columna centrada en un contenedor de `min(1280px, 100% − 48px)`: 1280 px como máximo y 24 px de margen a cada lado (16 px por debajo de 720 px). Todo apila en vertical; las rejillas solo aparecen dentro de cada pieza (la tabla, la placa, la incidencia, la gráfica).

- **Primer viewport** (1280 × 900): cabecera de 64 px; 20 px debajo, la placa del veredicto (84 px de alto cuando su detalle cabe en una línea: 20 + 44 + 20); 20 px debajo, la caja de las webs, con la cabecera de tabla de 56 px y siete filas de 48 px más su filete.
- **Ritmo vertical**: 20 px entre bloques (placa, cajas, avisos); 40 px entre secciones y antes del pie; 12 px de un título de sección a su caja; 4 px de una nota a lo que tiene debajo.
- **Renglón de 24 px**: la línea mide 24 px (1,5 sobre el cuerpo) y el relleno de una fila es medio renglón arriba y abajo (12 px). Por dentro de un bloque, los párrafos se separan 4 px.
- **Tabla de webs**: ancho fijo repartido en columnas medidas en em: web 10,5em, estado 8em, tiempo de respuesta 8,25em y porcentaje 6,5em; el riel se queda con el resto. La tabla de gráficas reparte web 10,5em y rango 10em, y la gráfica toma el resto.
- **Riel**: 90 casillas de 16 px de alto que reparten a partes iguales el hueco, con 2 px de separación (1 px por debajo de 1200 px). Su ancho es flexible: salen de 6 px con el contenedor a su máximo (1280 px de contenido, desde unos 1328 px de ventana) y unos 5,5 px en una ventana de 1280 px.
- **Gráfica**: 80 px de dibujo, 48 px reservados a las cifras del eje vertical y una línea de 24 px para las fechas. Se dibuja con el ancho real de su hueco y se repinta al cambiar el tamaño.
- **Medida de lectura**: el texto de las incidencias, sus metadatos y sus actualizaciones no pasan de 66ch por línea.
- **Espaciado**: la hoja no declara variables de espaciado. Los escalones del frontmatter son los que se repiten en sus reglas: 4, 8, 12, 16, 20, 24 y 40 px. Entre un icono o una casilla y su texto hay 8, 10 o 14 px según el bloque.

**Responsive.** Tres cortes, todos de anchura máxima:

- **Hasta 1199 px**: el riel separa sus casillas 1 px.
- **Hasta 959 px**: cada fila de tabla se apila. Nombre y estado van en la primera línea; las cifras debajo, con su etiqueta delante («Tiempo de respuesta:», «Últimos 90 días:»); el riel, a todo el ancho; y bajo él, «hace 90 días» y «hoy». La cabecera de la tabla se oculta a la vista. La placa pasa a dos columnas (cuadro y texto), con el veredicto sobre el detalle y sin filete entre ellos, y la incidencia en curso ocupa una tercera fila a todo el ancho, bajo un filete. Incidencias y estados vacíos bajan su relleno a 16 px.
- **Hasta 719 px**: márgenes de 16 px; azulejo de 32 px; el título de la página pierde las mayúsculas y el tracking; la placa y el aviso bajan su relleno; las filas se aprietan a 12 px; el pie apila sus dos líneas.

**Temas.** Claro y oscuro usan las mismas variables. El tema va en `data-tema`, en el elemento raíz: el oscuro es el que viene por defecto (lo trae el HTML) y el claro se elige con el botón de la cabecera, que lo recuerda en el navegador. Se aplica antes de pintar la página, y el color de la barra del navegador acompaña al tema (#070b16 y #f4f6fb); con el claro, también van en claro los controles y la barra de scroll del navegador.

### Named Rules

**La regla de la caja rayada.** Lo que se repite (webs, incidencias, gráficas) va en filas dentro de una caja rayada con filetes de 1 px, no en tarjetas.

**La regla del renglón.** La línea mide 24 px y el relleno de fila es medio renglón arriba y abajo (12 px). Los huecos se miden en múltiplos de 4 px.

## Elevation & Depth

Sistema plano. La profundidad se dice de dos maneras y nunca las dos en el mismo elemento. Las cajas (webs, incidencias, gráficas) son superficie con un filete de 1 px y sin sombra; los avisos, los botones de icono y los segmentos llevan su filete, también sin sombra. La sombra solo aparece en la placa del veredicto y en el tooltip, que no llevan filete. La cabecera es de cristal: se queda fijada arriba, con la superficie al 84 %, `saturate(160%) blur(14px)` y filete inferior de 1 px. La inversión de la placa es la elevación mayor de la página.

### Shadow Vocabulary

- **Sombra** (`--sombra`): en claro `0 8px 24px rgba(11, 21, 48, .14)`; en oscuro `0 8px 24px rgba(0, 0, 0, .45)`. Blanda, con 8 px de desplazamiento y 24 px de desenfoque. Solo en la placa y en el tooltip.
- **Filete** (1 px, `--borde`): el nivel de las cajas, las celdas, la cabecera, el pie y los grupos.
- **Cristal** (`backdrop-filter: saturate(160%) blur(14px)` sobre la superficie al 84 %): solo en la cabecera fijada.

### Named Rules

**La regla de filete o sombra.** Cada elemento declara su nivel una sola vez: las cajas con filete de 1 px y sin sombra; la placa y el tooltip con sombra y sin filete.

**La regla de la sombra blanda.** Las sombras llevan desplazamiento y desenfoque. No hay sombras duras ni sombras de color.

## Shapes

Lenguaje de rectángulos con esquinas apenas redondeadas. Hay dos radios con nombre: 16 px para cajas y placas (`--radio`) y 12 px para controles, avisos y segmentos (`--radio-control`). El azulejo de marca redondea a 11 px sus 36 px de lado (10 px cuando baja a 32 px; 9 px a 28 px en el pie). La casilla de 20 px redondea a 3 px, el cuadro grande de 44 px a 6 px, la casilla del riel a 1,5 px y el tooltip a 8 px. No hay píldoras ni círculos.

El filete de 1 px es la línea de todo el sistema: cajas, celdas, cabecera, pie y columnas de la placa. Los trazos de dibujo: 1,8 para los iconos (sobre una caja de 20), 2 para el contorno de la casilla y su tachado (4 en el cuadro grande), 2 para la línea de la gráfica, 1,5 en discontinua (5 y 5) para el umbral de 3 segundos y 1 para la rejilla. El anillo de foco es de 2 px, separado 2 px.

Los iconos son SVG propios de línea, sin relleno, en el color del texto, con extremos y uniones redondos: la lupa de la marca (22 px), la luna y el sol del tema (20 px), el enlace externo y la flecha abajo (16 px) y el aviso en triángulo (20 px).

## Components

### Cabecera de cristal
Deja pasar el contenido por debajo sin perder de vista la marca.
- **Alto:** 64 px, con el contenido en el contenedor general y 16 px entre la cerradura y el botón de tema.
- **Fondo:** superficie al 84 % con `saturate(160%) blur(14px)`; filete inferior de 1 px.
- **Piezas:** la cerradura de marca a la izquierda y el botón de tema a la derecha.

### Cerradura de marca
El nombre de la familia con su azulejo: es la cerradura que llevan cuatro de las siete webs de MundoConan.
- **Azulejo:** 36 × 36 px (32 px por debajo de 720 px; 28 px en el pie), degradado a 135° de `--azulejo-1` a `--azulejo-2`, con la lupa trazada en `--azulejo-trazo` (22 px; 20 px en pantallas estrechas; 16 px en el pie). Al pasar el puntero, el trazo pasa a `--azulejo-realce`.
- **«MundoConan»:** peso 800 y tracking de −.01em. Es el enlace a la web principal, sin subrayado.
- **Título de la página** («Estado de los servicios»), debajo: peso 700, mayúsculas, tracking de .2em y tinta atenuada. Por debajo de 720 px va en caja normal.
- **Uso:** la cerradura va en la cabecera y repetida en el pie. El nombre de la marca sobre el título es parte de esta cerradura; no se copia como rótulo encima de otros titulares.

### Icono de pestaña
- **Qué es:** la lupa, dibujada a mano sobre una rejilla de 16 × 16. Azulejo dorado de esquinas redondeadas (radio 3,5), lupa redonda de aro fino, mango azul noche y cristal azul liso. Sin brillos ni reflejos en el cristal: decisión de Azuel del 2026-12-21, que descartó el otro candidato (un Conan chiquito con la lupa).
- **Cómo se dibuja:** un SVG propio metido en la propia página como icono (`<link rel="icon" type="image/svg+xml">` con el dibujo en un data URI, en `docs/index.html`); no carga nada remoto. Lleva un rectángulo de 16 × 16 y radio 3,5 en dorado (#f5b942, el mismo valor que el ámbar en oscuro); un círculo de radio 4,25 centrado en x = 6,75 e y = 6,75, relleno de azul (#4f7cff, un azul propio del icono que no está en la paleta de la página) y filete de 1 en tinta noche (#0e1630); y un mango que va de (x = 9,9; y = 9,9) a (x = 13,1; y = 13,1), en tinta noche, con grosor 2,2 y extremo redondo. La versión enviada no lleva los dos trazos blancos (un reflejo en diagonal y un punto) que tenía el dibujo mientras se juzgaba.
- **Comprobado a:** 16 × 16 y 32 × 32 px a tamaño real, sobre fondo claro y oscuro, y en una maqueta de pestaña con el icono a 16 px junto al título.
  - La captura de juicio que vio Azuel muestra los dos candidatos así, ampliados ×8 desde sus rásters de 16 y 32 px. En ella la lupa lleva todavía el reflejo en diagonal.
  - La versión enviada, sin reflejo, la comprobó el documentador el 2026-12-22 con la misma dirección de datos de `docs/index.html`, a 16 y 32 px, sobre fondo claro (#f4f6fb, blanco, #141e35) y oscuro (#070b16), y en la maqueta de pestaña. A 16 px se lee como una lupa sobre un azulejo dorado. Las capturas de las dos comprobaciones están en el material de trabajo del encargo, fuera del repo.

### Iconos de línea
Un solo trazo y un solo grosor (1,8), extremos y uniones redondos, sin relleno y en el color del texto. Los hay de seis motivos: lupa, luna, sol, enlace externo, flecha abajo y aviso. Cada uno se dibuja sobre una caja de 16 o de 20 y se usa a ese tamaño; la lupa (caja de 20) se muestra a 22, 20 o 16 px según dónde va.

### Placa del veredicto
La única superficie invertida. Dice en una línea qué pasa y si el equipo lo sabe.
- **Forma:** radio de 16 px; relleno en degradado a 115° de `--placa-1` a `--placa-2`; sombra; texto en la tinta de la placa; relleno de 20 px arriba y abajo y 24 px a los lados.
- **Rejilla:** cuatro columnas: el cuadro grande (44 px), el veredicto, el detalle y, a la derecha, la incidencia en curso. El detalle lleva un filete vertical de 1 px a su izquierda (`--placa-filete`).
- **Cuadro grande** (44 px, esquinas de 6 px, trazo de 2): hueco, con el trazo de la placa, mientras carga o no hay webs; lleno de verde cuando todo funciona; lleno de ámbar cuando hay webs lentas; tachado con una cruz carmesí de trazo 4 cuando hay caídas. El tachado se dibuja solo cuando el veredicto cambia a caída con la página abierta.
- **Veredicto:** peso 800, mayúsculas y tracking de .06em («Todo funciona correctamente», «1 web caída»).
- **Detalle:** en la tinta atenuada de la placa («Caídas: Cartas. Lentas: FanArts, Music.»).
- **Incidencia en curso:** la etiqueta «En curso» en el carmesí de la placa (peso 700, mayúsculas, .1em) y, a su lado, el enlace al título de la incidencia (peso 700, subrayado de 1 px en el filete de la placa, icono de flecha abajo). Con más de una, un segundo enlace «y N más» (peso 600) lleva a la sección. Al pasar el puntero, el subrayado se vuelve carmesí. Es la acción principal de la página y solo existe cuando hay una incidencia en curso.
- **Estrecho** (hasta 959 px): dos columnas (cuadro y texto), el veredicto sobre el detalle y sin filete entre ellos, y la incidencia en una tercera fila a todo el ancho, bajo un filete.
- **Foco:** dentro de la placa, el anillo de foco toma el color de su tinta.

### Placa de error
La misma placa, tachada, cuando los datos no cargan: cuadro grande alineado arriba, veredicto («No se han podido cargar los datos»), detalle y, debajo, el botón «Reintentar ahora». Ocupa el lugar de la placa del veredicto y vacía las cajas.

### Botón fantasma (en la placa)
- **Forma:** radio de 12 px; relleno de 8 px por 16 px; sin fondo; filete de 1 px en el trazo de la placa; texto en la tinta de la placa, a peso 700.
- **Al pasar:** fondo con la tinta de la placa al 10 % y filete en la tinta de la placa.

### Botón de icono (tema)
- **Forma:** 40 × 40 px, radio de 12 px, sin fondo y filete de 1 px en el filete fuerte; icono de luna o de sol, de 20 px, en la tinta.
- **Al pasar:** fondo en la superficie hundida y filete en la tinta tenue. El área de contacto llega a 44 px sin mover el dibujo.
- **Estados:** muestra el icono del tema al que cambiaría, y su nombre accesible lo dice («Cambiar a tema oscuro»).

### Caja
- **Forma:** radio de 16 px, superficie, filete de 1 px y sin sombra; recorta su contenido en las esquinas. Vacía, desaparece y no deja ni el filete.
- **Dentro:** filas rayadas (tabla), grupos e incidencias, o la frase de estado vacío (16 px arriba y abajo, 24 px a los lados, en la tinta atenuada).

### Tabla rayada
- **Cabecera:** fondo en la superficie hundida, 56 px de alto, texto en mayúsculas (.06em) alineado abajo, con 6 px de relleno arriba y abajo. Lleva los rótulos y, sobre el riel, sus extremos «hace 90 días» y «hoy».
- **Celdas:** relleno de 12 px, texto a la izquierda y centrado en alto; filete de 1 px entre columnas y bajo cada fila (la última no lo lleva).
- **Fila de web:** el nombre como enlace (peso 700, con el icono de enlace externo en tinta tenue), la casilla de estado con su palabra, el tiempo de respuesta y el porcentaje en cifras tabulares alineadas a la derecha, y el riel. Al pasar el puntero, la fila se tiñe con la superficie hundida.
- **Aviso de certificado:** cuando caduca en menos de 14 días, una fila más bajo su web, con el icono de aviso en ámbar y el texto a peso 600. El filete que las separa se quita, para que se lean como un bloque.
- **Estrecho:** cada fila se apila (ver Layout) y las cifras enseñan su etiqueta («Tiempo de respuesta:»).

### Casilla de estado
La marca que dice el estado, siempre igual, con la palabra al lado.
- **Forma:** cuadrada, de 20 px (16 px en la leyenda; 44 px en la placa), esquinas de 3 px y trazo de 2.
- **Hueca:** superficie por dentro y trazo al 50 % de la tinta. No hay datos, el estado no se reconoce o todavía está cargando.
- **Llena de verde**, con filete verde: funciona; incidencia resuelta.
- **Llena de ámbar**: va lenta.
- **Tachada**: trazo en la tinta y cruz carmesí. Cayó; incidencia en curso.
- **Programada**: trazo dorado y un núcleo cuadrado de 8 px dorado. Mantenimiento programado.

### Riel de 90 días
Noventa casillas, una por día, de «hace 90 días» a «hoy».
- **Forma:** 16 px de alto, ancho repartido a partes iguales, esquinas de 1,5 px, filete de 1 px y separación de 2 px.
- **Día sin datos:** hueco (superficie y trazo al 50 %). Se ve tan ancho como los demás, y eso es lo que hace fiable el historial.
- **Día con datos:** relleno plano verde, ámbar o carmesí con su filete. Manda lo peor del día: un solo tramo caído o lento tiñe el día entero.
- **Al pasar o tocar un día:** la casilla se alza al 125 % y se aclara un 10 %, y sale el tooltip con la fecha y el porcentaje.
- **Extremos:** «hace 90 días» y «hoy» en tinta tenue, en la cabecera de la tabla; en pantallas estrechas, bajo el riel.

### Tooltip del historial
- **Forma:** sin flecha y sin filete; radio de 8 px; fondo en el primer azul de la placa y texto en su tinta (peso 600, cifras tabulares); relleno de 6 px por 10 px; sombra.
- **Colocación:** 8 px por encima del día, centrado en él y sin salirse de la ventana. Se oculta al salir de la lista, al desplazarse y al cambiar el tamaño de la ventana.

### Leyenda
Bajo la tabla de webs, a modo de pie: fondo en la superficie hundida, filete superior de 1 px, relleno de 10 px por 16 px y texto a peso 600 en la tinta atenuada, con casillas de 16 px: «Funciona», «Lenta», «Caída», «Sin datos».

### Aviso sobre los propios datos
- **Forma:** filete completo de 1 px en ámbar (no una banda lateral), radio de 12 px, superficie, relleno de 12 px por 16 px (8 por 12 por debajo de 720 px), icono de aviso en ámbar a la izquierda y texto en la tinta.
- **Cuándo:** los datos tienen más de hora y media, o el refresco ha fallado con el estado ya en pantalla. Va 20 px debajo de la placa.

### Incidencia y grupo
- **Grupo** («En curso», «Programadas», «Resueltas recientes»): banda de fondo hundido, con 6 px de relleno arriba y abajo y 24 px a los lados; texto en mayúsculas (.1em), a peso 700 y en la tinta atenuada; filete debajo.
- **Incidencia:** casilla de 20 px a la izquierda (tachada si está en curso, con núcleo dorado si está programada, llena de verde si está resuelta) y el cuerpo a 14 px de ella. El título es un enlace (peso 700, icono de enlace externo); a su derecha, las etiquetas («Incidencia» o «Mantenimiento» · el estado) en mayúsculas (.08em) y en tinta tenue; fechas y webs en la tinta atenuada; texto y actualizaciones de 66ch como máximo, con viñetas cuadradas de 6 px en la tinta tenue. Relleno de 16 px por 24 px y filete de 1 px entre incidencias.

### Segmento de rango
- **Forma:** grupo con filete fuerte de 1 px y radio de 12 px que recorta sus botones; un filete fuerte los separa.
- **Botones** («24 h», «7 días»): relleno de 8 px por 12 px, texto a peso 600 en la tinta atenuada y sin borde propio.
- **Activo:** fondo en la tinta y texto en la superficie; la inversión marca la elección.
- **Al pasar:** fondo hundido y texto en la tinta. **Foco:** anillo por dentro (2 px, a 3 px del borde).

### Gráfica de tiempo de respuesta
- **Forma:** 80 px de dibujo; cifras del eje vertical a la izquierda, en 48 px, en tinta tenue y tabulares; fechas debajo, en una línea de 24 px. Sin caja propia: va en la fila de su web.
- **Trazos:** rejilla en el filete, base en el filete fuerte, umbral de 3 segundos en ámbar y discontinuo (1,5; 5 y 5), línea en el azul interactivo (2, extremos redondos) y puntos de radio 2,6 con filete de superficie cuando hay 60 o menos. La línea se corta donde hay un hueco de más de dos horas y media.
- **Vacía:** «Todavía no hay datos de tiempo de respuesta en este rango.», en la tinta atenuada y con 28 px arriba y abajo.

### Enlace de texto
- **Reposo:** color del texto y subrayado de 1 px en el filete fuerte, separado 3 px de las letras.
- **Al pasar:** azul interactivo y subrayado del mismo color. Los enlaces que abren una pestaña nueva llevan el icono de enlace externo.

### Pie
Filete superior de 1 px, fondo hundido y relleno de 20 px arriba y 24 px abajo. Lleva la marca repetida (azulejo de 28 px y nombre a peso 800) y, bajo un filete, dos líneas en la tinta atenuada.

### Foco, selección, salto y movimiento
- **Foco:** anillo de 2 px en el azul interactivo, a 2 px y con esquinas de 4 px (de 12 px en botones y segmentos); dentro de la placa, en la tinta de la placa.
- **Selección de texto:** azul interactivo al 24 %.
- **«Saltar al contenido»:** fuera de la vista hasta que recibe el foco; entonces baja a 12 px del borde, con fondo en la tinta, texto en la superficie a peso 700 y radio de 12 px.
- **Movimiento:** los cambios de color, filete y fondo duran 140 ms, con `cubic-bezier(.2, .8, .2, 1)`. El único movimiento dibujado es el tachado del cuadro grande (480 ms, con la misma curva). Con `prefers-reduced-motion`, la hoja apaga todas las transiciones y animaciones.

## Do's and Don'ts

### Do:

- **Do** decir cada estado con su casilla y su palabra: «Funciona», «Lenta», «Caída», «Sin datos».
- **Do** dejar los días sin datos como casillas huecas, tan anchas como las llenas.
- **Do** mantener la placa del veredicto como única superficie invertida y poner en ella el enlace a la incidencia en curso.
- **Do** jerarquizar con peso (400, 600, 700, 800), mayúsculas, inversión y filetes, sin tocar el tamaño de la letra.
- **Do** usar cifras tabulares para tiempos, porcentajes, ejes y fechas.
- **Do** dibujar los iconos a mano en SVG, con un solo trazo de 1,8 y extremos redondos, en el color del texto.
- **Do** tomar cada color de su variable de tema y comprobar el cambio en claro, en oscuro y a 390 px.

### Don't:

- **Don't** montar una rejilla de tarjetas por web con pastilla, barra de 90 días y miniatura de respuesta: es el esquema que esta dirección rechaza.
- **Don't** cargar fuentes, librerías de iconos ni ningún recurso remoto.
- **Don't** usar emojis ni caracteres Unicode como iconos.
- **Don't** agrandar titulares ni empequeñecer notas para jerarquizar: solo hay un tamaño de letra.
- **Don't** poner degradados, brillos ni sombras de color en las marcas de datos.
- **Don't** usar el carmesí para lo interactivo o para decorar: es de la caída y de lo en curso.
- **Don't** poner una segunda superficie invertida en la misma pantalla.
- **Don't** usar píldoras, sombras duras ni bandas de color a un lado de una caja.
- **Don't** pasar de 66ch por línea en el texto de las incidencias.
