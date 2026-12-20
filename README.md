# Estado de MundoConan

Página de estado de las webs públicas de MundoConan, al estilo de GitHub o Discord: resumen general, estado de cada web, historial de 90 días, gráfica de tiempos de respuesta e incidencias.

- URL final: `https://estado.mundoconan.com`
- URL provisional de GitHub Pages: `https://mundoconan.github.io/estado/`
- Repo: `https://github.com/MundoConan/estado`

## Cómo funciona

1. `comprobaciones.yml` ejecuta `scripts/comprobar`. La idea es que corra cada 5 minutos, lanzado desde fuera por un cron con `workflow_dispatch`; hasta que ese disparo esté montado lo lanza el `schedule` de GitHub, que corre cada pocas horas (ver «Ritmo de las comprobaciones»).
2. El script comprueba las 7 webs y guarda el resultado en JSON.
3. Los JSON viven en la rama `data`, no en `main` (que está protegida).
4. `despliegue.yml` publica `docs/` en GitHub Pages combinando la página de `main` con los datos de `data`.
5. La página es estática (HTML, CSS y JavaScript sin framework ni librerías externas) y lee esos JSON.
6. Las incidencias y mantenimientos se escriben a mano en Markdown y un conversor los pasa a JSON.

## Ritmo de las comprobaciones

GitHub no ejecuta los `schedule` en punto: su documentación avisa de que retrasa los trabajos programados cuando hay carga (sobre todo al empezar cada hora) y de que algunos se llegan a descartar. Con `cron: '*/5 * * * *'` a solas, `Comprobaciones` corría en la práctica cada pocas horas: entre el 17 y el 19 de diciembre de 2026 hubo 9 ejecuciones programadas, separadas entre 3 y 6 horas y media. Como hacen falta 2 fallos seguidos para marcar una caída, una web podía llevar horas caída antes de aparecer en la página.

El workflow tampoco puede relanzarse solo: lo que hace el `GITHUB_TOKEN` no dispara otros workflows.

Por eso `Comprobaciones` acepta `workflow_dispatch` y se lanza desde fuera cada 5 minutos, con credenciales de una GitHub App de la organización que solo tiene permiso *Actions: lectura y escritura* en este repo. Así no dependen de la cuenta de ninguna persona y la organización puede revocarlas cuando quiera. El `schedule` se queda como respaldo: si el disparo externo falla, se sigue comprobando, aunque sea cada pocas horas.

El código del disparo y cómo se monta están en [`disparador/`](disparador/README.md). Hasta que esté montado, solo corre el `schedule`.

## Estructura del repo

```text
.github/workflows/
  comprobaciones.yml      cada 5 min: comprueba, guarda en data y despliega si toca
  despliegue.yml          publica docs/ en GitHub Pages con los datos de data
  pruebas.yml             gofmt, go vet, go test y las pruebas del disparo en cada PR y push a main
docs/
  index.html              página de estado
  estilo.css              estilos (tema claro y oscuro, móvil)
  app.js                  lógica de la página (sin dependencias)
  datos/                  JSON que lee la página (los escribe el bot/conversor)
disparador/               cron de Cloudflare Workers que lanza Comprobaciones por workflow_dispatch
incidencias/
  _PLANTILLA.md           plantilla para publicar una incidencia o mantenimiento
pruebas/
  datos/                  escenarios de datos para desarrollar la página
  incidencias/            ejemplos de incidencias
scripts/
  comprobar/              comprobador de webs en Go (solo librería estándar)
  incidencias/            conversor de Markdown a JSON
sitios.json               webs vigiladas y umbrales
```

## La página en local

La página carga por defecto `docs/datos/`. Con `?pruebas=<escenario>` carga en su lugar `pruebas/datos/<escenario>/`:

- `todo_ok`: las 7 webs en verde, 90 días llenos, sin incidencias.
- `con_problemas`: una caída, dos lentas, aviso de certificado, huecos y las tres incidencias de ejemplo.
- `recien_arrancada`: solo dos días de historial.
- `vacio`: sin webs ni historial.
- `roto`: `actual.json` corrupto, para comprobar el mensaje de error.

Para verla hace falta un servidor local (por ejemplo, la extensión Live Server de VS Code abriendo `docs/index.html` desde la raíz del repo). Abriendo el fichero directamente con `file://` el navegador no deja leer los JSON. Ejemplos:

```text
http://127.0.0.1:5500/docs/index.html?pruebas=todo_ok
http://127.0.0.1:5500/docs/index.html?pruebas=con_problemas
```

La página se actualiza sola cada 5 minutos y sigue el tema claro/oscuro del sistema; el botón de la cabecera permite cambiarlo y recuerda la elección.

## Cómo añadir o quitar una web

Todo está en `sitios.json`; no hace falta tocar código.

1. Añade o edita una entrada en `sitios`:

   ```json
   { "id": "nueva", "nombre": "Nueva", "url": "https://nueva.mundoconan.com", "texto_esperado": "Texto que aparece en la web" }
   ```

   - `id`: minúsculas, sin tildes ni espacios. Es la clave en todos los JSON.
   - `url`: solo `https://`, pública. Si la web redirige, pon la URL final.
   - `texto_esperado`: un texto estable que aparezca tal cual en el HTML (normalmente el `<title>`), dentro del primer MB de la página.

2. Comprueba que el texto aparece de verdad:

   ```bash
   curl -sL https://nueva.mundoconan.com | grep -o "Texto que aparece en la web" | head -1
   ```

3. Abre una rama, haz el cambio y abre una PR. Otra persona la revisa y la fusiona.
4. Los umbrales (`lenta_ms`, `timeout_ms`, `dias_certificado`, `dias_historial`, `intervalo_minutos`, `fallos_para_caida` y `commit`) también están en `sitios.json`. No se cambian sin consultarlo.

Para quitar una web, borra su entrada de `sitios` y abre una PR.

## Cómo publicar una incidencia o un mantenimiento

1. Copia `incidencias/_PLANTILLA.md` a `incidencias/AAAA_MM_DD_titulo_corto.md`.
2. Rellena la cabecera:

   - `titulo`: lo que se ve en la página.
   - `tipo`: `incidencia` o `mantenimiento`.
   - `estado`: `programado`, `en_curso` o `resuelto`.
   - `inicio` y `fin`: fecha y hora con zona horaria (`+01:00` en invierno, `+02:00` en verano). `fin` puede quedar vacío mientras esté en curso.
   - `webs`: ids de `sitios.json` entre corchetes, o `[todas]`.

3. Escribe el texto debajo de la cabecera. Las actualizaciones van bajo `## Actualizaciones`.
4. Regenera el JSON y sube los dos ficheros en la misma PR:

   ```bash
   go run ./scripts/incidencias
   ```

   Esto escribe `docs/datos/incidencias.json`. Las pruebas comprueban con `-check` que el JSON coincide con los Markdown; si no, la PR falla.

5. Abre la PR y espera la revisión de otra persona.

Los ejemplos de `pruebas/incidencias/` son solo para pruebas y no aparecen en la página real.

## Cómo se guardan los datos

La página solo lee tres ficheros de `docs/datos/`:

- `actual.json`: estado de cada web ahora mismo (`ok`, `lenta` o `caida`, tiempo de respuesta, días de certificado y aviso).
- `historial.json`: por web y día UTC, una cadena de 288 letras (`o` funciona, `l` lenta, `x` caída, `·` sin datos) y 24 medias horarias de tiempo de respuesta. Se recorta solo a 90 días.
- `incidencias.json`: lo genera el conversor; nadie lo escribe a mano.

Además, el bot guarda `docs/datos/interno.json`, que la página no lee: contador de fallos consecutivos, acumuladores de tiempos y horas del último chequeo y despliegue.

Reglas del motor:

- Una sola petición por web, con `User-Agent: MundoConanEstado/1.0`, máximo 15 s y sin seguir redirecciones.
- Funciona si responde 200 y el texto esperado aparece en el HTML. Más de 3 s es `lenta`.
- Solo se marca `caida` tras 2 fallos seguidos; al responder bien vuelve a `ok` (o a `lenta` si tarda más de 3 s).
- Aviso de certificado si quedan menos de 14 días.
- Los datos se guardan en cada ejecución (cada 5 minutos) en la rama `data`. La rama `data` es una foto que se reemplaza entera en cada ejecución, no un historial de commits.
- El despliegue copia de `data` solo `actual.json` e `historial.json`, y las comprobaciones solo los tres ficheros del bot (`actual.json`, `historial.json` e `interno.json`). `incidencias.json` siempre es el de `main`, para que una incidencia recién fusionada no se pise con una foto anterior.
- La página se despliega con más calma para no pasar el límite de publicaciones de Pages: al momento si cambia el estado, cada 10 minutos si hay webs lentas o caídas y cada hora si todo va bien.
- Si entre dos despliegues no se guardó un tramo, el historial rellena esos huecos con el último estado conocido.

## Qué hacer si…

- **La página no se actualiza.** Mira en la pestaña Actions la última ejecución de `Comprobaciones`. Si su evento es `workflow_dispatch` y es de hace menos de 5 minutos, el ritmo es el bueno. Si solo hay ejecuciones con evento `schedule`, el disparo externo está parado y está funcionando el respaldo (cada pocas horas). Comprueba también que `Comprobaciones` no esté desactivado (GitHub desactiva los programados tras 60 días sin actividad en el repo) y que el último `Despliegue` terminó bien. Pages guarda los ficheros en caché unos 10 minutos; si los datos tienen más de hora y media, la propia página avisa.
- **Una web sale caída y no lo está.** Puede ser que no responda 200, que falte el texto esperado o que tarde más de 15 s. Prueba con `curl -sL -A "MundoConanEstado/1.0" <url> | grep "<texto>"`. Recuerda que hacen falta 2 fallos seguidos para marcarla caída.
- **Una web cambió de título o de texto.** Saldrá caída sin estarlo. Cambia `texto_esperado` en `sitios.json` y abre una PR.
- **El certificado caduca pronto.** La página muestra el aviso. Renueva el certificado en el servidor; el aviso desaparece en la siguiente comprobación.
- **La página dice «No se han podido cargar los datos».** Revisa que exista la rama `data` con `docs/datos/actual.json` y que el último despliegue haya terminado bien.
- **El conversor falla.** Revisa la cabecera del Markdown: `tipo`, `estado`, fechas RFC3339 con zona horaria y webs que existan en `sitios.json`.

## Ajustes de GitHub que deben estar activos

- Permiso de escritura para el equipo de desarrollo en el repo.
- Actions → General → Workflow permissions: basta con solo lectura. Cada workflow pide en su bloque `permissions:` lo que necesita (`contents: write` en `comprobaciones.yml`; `pages: write` e `id-token: write` para el despliegue), y eso vale aunque el valor por defecto sea solo lectura.
- Pages → Build and deployment → Source: **GitHub Actions**.
- Protección de `main`: PR con 1 aprobación y, antes de fusionar, el check `pruebas` en verde (Settings → Rules → Rulesets → `reglas` → Require status checks to pass → `pruebas`). El bot no escribe en `main`, así que no necesita excepción; la rama `data` no debe estar protegida.
- GitHub App de la organización para el disparo de `Comprobaciones` (todavía sin crear): permiso de repositorio **Actions: Read and write**, instalada solo en `estado` y sin webhooks. Sus credenciales no van al repo: van como secretos del Worker que dispara.
- Actions debe poder crear y actualizar la rama `data` la primera vez (la crea el propio bot).

## Desarrollo local

Requisitos: Go 1.26, Node 24 y Git.

```bash
go test ./...                 # pruebas automáticas
go vet ./...
gofmt -l .                    # debe salir vacío
go run ./scripts/incidencias -check
node --test disparador/worker.test.mjs   # pruebas del disparo (no tocan GitHub ni Cloudflare)
go run ./scripts/comprobar -dir /tmp/estado   # ejecuta contra las webs reales sin hacer commit
```

Las pruebas levantan servidores HTTP de mentira: no tocan ninguna web real. Para probar el camino del bot (commit y push a `data`) hace falta un remoto de prueba. En Windows, con `core.autocrlf=true`, `gofmt -l` marca todos los ficheros por el retorno de carro; lo que vale es lo que corre en el CI.

## Equipo

- **Azuel:** coordinación y versión 0.1 (motor, página, incidencias y README).
- **Detective A:** página (revisión y mejoras).
- **Detective B:** incidencias, README y pruebas (revisión y mejoras).

Cualquier cambio va en su rama y con PR revisada por otra persona; nada directo a `main` salvo los datos del bot, que van a `data`.
