// Dispara el workflow Comprobaciones de MundoConan/estado. Lo llama un cron de
// Cloudflare Workers cada 5 minutos (wrangler.toml), porque GitHub retrasa
// mucho los schedule.
//
// Se autentica como una GitHub App de la organización. Son tres secretos del
// Worker, nunca en el código ni en el repo (ver README.md):
//   APP_ID           número de la GitHub App
//   INSTALLATION_ID  número de su instalación en la organización
//   APP_PRIVATE_KEY  clave privada de la App (el .pem), en PKCS#1 o PKCS#8
const API = "https://api.github.com";
const WORKFLOW = `${API}/repos/MundoConan/estado/actions/workflows/comprobaciones.yml/dispatches`;
const CABECERAS = {
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  "User-Agent": "MundoConanEstado-disparador",
};

export default {
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(disparar(env));
  },
};

export async function disparar(env) {
  const token = await tokenDeInstalacion(env);
  const respuesta = await fetch(WORKFLOW, {
    method: "POST",
    headers: { ...CABECERAS, Authorization: `Bearer ${token}` },
    body: JSON.stringify({ ref: "main" }),
  });
  // 204: GitHub ha puesto la ejecución en cola.
  if (respuesta.status !== 204) {
    throw new Error(`dispatch: HTTP ${respuesta.status} ${await respuesta.text()}`);
  }
}

// Se pide un token nuevo en cada llamada: vale una hora y así no hay que
// guardarlo entre ejecuciones. La url es fija y va por https a api.github.com;
// INSTALLATION_ID se comprueba para que no pueda cambiar la ruta.
async function tokenDeInstalacion(env) {
  if (!/^\d+$/.test(env.INSTALLATION_ID)) {
    throw new Error("INSTALLATION_ID debe ser un número");
  }
  const respuesta = await fetch(`${API}/app/installations/${env.INSTALLATION_ID}/access_tokens`, {
    method: "POST",
    headers: { ...CABECERAS, Authorization: `Bearer ${await jwtDeLaApp(env)}` },
  });
  if (respuesta.status !== 201) {
    throw new Error(`token de instalación: HTTP ${respuesta.status} ${await respuesta.text()}`);
  }
  return (await respuesta.json()).token;
}

// JWT firmado en RS256, como pide GitHub. Vale 10 minutos y solo sirve para
// pedir el token de instalación. iat va un minuto atrás por si el reloj del
// Worker va adelantado.
export async function jwtDeLaApp(env) {
  const ahora = Math.floor(Date.now() / 1000);
  const codificar = (objeto) => base64Url(new TextEncoder().encode(JSON.stringify(objeto)));
  const cabecera = codificar({ typ: "JWT", alg: "RS256" });
  const cuerpo = codificar({ iat: ahora - 60, exp: ahora + 540, iss: env.APP_ID });
  const clave = await crypto.subtle.importKey(
    "pkcs8",
    clavePrivada(env.APP_PRIVATE_KEY),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const firma = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", clave, new TextEncoder().encode(`${cabecera}.${cuerpo}`));
  return `${cabecera}.${cuerpo}.${base64Url(firma)}`;
}

function base64Url(bytes) {
  let binario = "";
  for (const b of new Uint8Array(bytes)) binario += String.fromCharCode(b);
  return btoa(binario).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// WebCrypto solo importa claves en PKCS#8. GitHub entrega la clave en PKCS#1
// (-----BEGIN RSA PRIVATE KEY-----), así que si viene así se envuelve.
export function clavePrivada(pem) {
  const pkcs1 = Uint8Array.from(atob(pem.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "")), (c) => c.charCodeAt(0));
  if (!pem.includes("BEGIN RSA PRIVATE KEY")) return pkcs1;
  // AlgorithmIdentifier de rsaEncryption: OID 1.2.840.113549.1.1.1 y NULL.
  const algoritmo = Uint8Array.of(0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01, 0x05, 0x00);
  const info = concatenar(etiquetaDER(0x02, [0]), algoritmo, etiquetaDER(0x04, pkcs1));
  return concatenar([0x30], longitudDER(info.length), info);
}

function etiquetaDER(etiqueta, contenido) {
  return concatenar([etiqueta], longitudDER(contenido.length), contenido);
}

// Longitud en DER: un byte si cabe en 7 bits; si no, 0x80 | número de bytes.
function longitudDER(bytes) {
  if (bytes < 0x80) return [bytes];
  const digitos = [];
  for (let n = bytes; n > 0; n = Math.floor(n / 256)) digitos.unshift(n & 0xff);
  return [0x80 | digitos.length, ...digitos];
}

function concatenar(...partes) {
  const salida = new Uint8Array(partes.reduce((n, parte) => n + parte.length, 0));
  let posicion = 0;
  for (const parte of partes) {
    salida.set(parte, posicion);
    posicion += parte.length;
  }
  return salida;
}
