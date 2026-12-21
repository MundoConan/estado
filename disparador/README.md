# Disparador de `Comprobaciones`

GitHub retrasa mucho los `schedule` (en este repo corría cada pocas horas en vez de cada 5 minutos), así que `Comprobaciones` se lanza desde aquí: un cron de Cloudflare Workers pide a GitHub cada 5 minutos que ejecute el workflow por `workflow_dispatch`. El `schedule` del workflow se queda como respaldo.

`worker.mjs` no tiene dependencias. Se autentica como una GitHub App de la organización: no depende de la cuenta de ninguna persona, no caduca y la organización puede revocarla cuando quiera. Sus credenciales van como secretos del Worker; nunca al código ni al repo.

**Estado (21-dic-2026):** ya está montado. La App `mundoconan-estado-disparador` existe, el Worker `estado-disparador` está publicado en la cuenta de Cloudflare de la organización con los tres secretos, y hay un `workflow_dispatch` cada 5 minutos. Los pasos de abajo quedan para recrearlo, revisarlo o moverlo.

## 1. Crear la GitHub App (la crea quien sea propietario de la organización)

Organization Settings → Developer settings → GitHub Apps → New GitHub App:

- **GitHub App name**: tiene que ser único en GitHub (por ejemplo `mundoconan-estado-disparador`).
- **Homepage URL**: `https://github.com/MundoConan/estado`.
- **Request user authorization (OAuth) during installation**, **Add setup URL** y el webhook **Active**: sin marcar, no hacen falta.
- **Permissions → Repository permissions → Actions: Read and write**. Todo lo demás se queda en «No access».
- **Where can this GitHub App be installed?**: **Only on this account**.
- **Create GitHub App**.

Después, en la página de la App:

1. Apunta el **App ID**.
2. **Credentials → Key pairs → New key**: descarga un `.pem` con la clave privada. GitHub no guarda copia: si se pierde, hay que generar otra.
3. **Install App** → la organización → **Only select repositories** → `estado` → **Install**.
4. Apunta el **installation ID**: es el número final de la url de la instalación, `https://github.com/organizations/MundoConan/settings/installations/<número>`.

## 2. Publicar el Worker (en la cuenta de Cloudflare de la organización)

Mejor en la cuenta de la organización y no en la de una persona: si esa persona se va o pierde la cuenta, el disparo se para y la clave se queda en su cuenta. La organización ya usa Cloudflare para los DNS de `mundoconan.com`, así que puede ir en esa misma cuenta. El plan gratuito admite 5 cron por cuenta.

Hace falta Node, para `npx wrangler`. La versión va fijada en los comandos para que todos los despliegues usen la misma; para cambiarla, cambiar el número.

```bash
cd disparador
npx wrangler@4.176.0 deploy
npx wrangler@4.176.0 secret put APP_ID             # pega el App ID
npx wrangler@4.176.0 secret put INSTALLATION_ID    # pega el installation ID
npx wrangler@4.176.0 secret put APP_PRIVATE_KEY < ruta/al/archivo.pem
```

Hasta que estén los tres secretos, cada disparo dará error en el log; no pasa nada. El `.pem` no se guarda en el clon ni en el repo.

## 3. Comprobar

En el repo, la pestaña Actions tiene que mostrar ejecuciones de `Comprobaciones` con el evento `workflow_dispatch` cada 5 minutos:

```bash
gh run list --repo MundoConan/estado --workflow comprobaciones.yml --limit 12
```

El cron tarda en propagarse: pueden faltar los primeros disparos, hasta 15 minutos. El historial de ejecuciones del cron está en el panel de Cloudflare: Worker → Settings → Trigger Events → View events.

## Si deja de funcionar

La página avisa con «Los datos tienen más de hora y media» en cuanto el disparo lleva parado un rato. Mientras tanto sigue el `schedule`, cada pocas horas. En el log del Worker:

- **`token de instalación: HTTP 401`**: el `.pem` o el App ID no son los de la App, o la clave se borró de la App (hay que generar otra y volver a subirla).
- **`dispatch: HTTP 404`**: la App no está instalada en `estado`, o `INSTALLATION_ID` no es el de esa instalación.
- **`dispatch: HTTP 403 Resource not accessible by integration`**: a la App le falta el permiso *Actions: Read and write*.
- **`INSTALLATION_ID debe ser un número`**: falta algún secreto por poner.

En local: `node --test disparador/worker.test.mjs`.
