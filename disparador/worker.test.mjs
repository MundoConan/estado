// Pruebas del disparo. No tocan GitHub ni Cloudflare: `fetch` se sustituye por
// una función que contesta como la API, y se firma con una clave generada aquí.
import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, verify } from "node:crypto";
import disparador, { clavePrivada, disparar, jwtDeLaApp } from "./worker.mjs";

const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const PKCS1 = privateKey.export({ type: "pkcs1", format: "pem" });
const PKCS8 = privateKey.export({ type: "pkcs8", format: "pem" });
const ENV = (clave = PKCS1) => ({ APP_ID: "123456", INSTALLATION_ID: "654321", APP_PRIVATE_KEY: clave });

const TOKEN = "https://api.github.com/app/installations/654321/access_tokens";
const DISPATCH = "https://api.github.com/repos/MundoConan/estado/actions/workflows/comprobaciones.yml/dispatches";
const TOKEN_VALIDO = [201, '{"token":"ghs_instalacion","expires_at":"2026-12-19T12:00:00Z"}'];
const DISPATCH_OK = [204, ""];
const CON_TOKEN = { [TOKEN]: TOKEN_VALIDO, [DISPATCH]: DISPATCH_OK };

// GitHub simulado: apunta cada petición y contesta por url con [estado, cuerpo].
function github(t, respuestas) {
  const peticiones = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    peticiones.push({ url, init });
    const [estado, cuerpo] = respuestas[url];
    return new Response(estado === 204 ? null : cuerpo, { status: estado });
  });
  return peticiones;
}

const urls = (peticiones) => peticiones.map((p) => p.url);

function cabeceras(authorization) {
  return {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "MundoConanEstado-disparador",
    Authorization: authorization,
  };
}

// Comprueba un JWT igual que haría GitHub y devuelve sus claims.
function verificarJWT(jwt) {
  const [cabecera, cuerpo, firma] = jwt.split(".");
  assert.deepEqual(JSON.parse(Buffer.from(cabecera, "base64url")), { typ: "JWT", alg: "RS256" });
  const claims = JSON.parse(Buffer.from(cuerpo, "base64url"));
  const datos = Buffer.from(`${cabecera}.${cuerpo}`);
  assert.ok(verify("RSA-SHA256", datos, publicKey, Buffer.from(firma, "base64url")), "la firma no es válida");
  return claims;
}

test("el JWT va firmado en RS256, con la App como emisor y 10 minutos de vida", async (t) => {
  github(t, {});
  const claims = verificarJWT(await jwtDeLaApp(ENV()));
  assert.equal(claims.iss, "123456");
  assert.equal(claims.exp - claims.iat, 600);
  const ahora = Math.floor(Date.now() / 1000);
  assert.ok(claims.iat <= ahora - 55 && claims.iat >= ahora - 65, "iat debería ir un minuto atrás");
});

test("acepta la clave en PKCS#1 (la que descarga GitHub) y en PKCS#8", async (t) => {
  github(t, {});
  assert.match(PKCS1, /^-----BEGIN RSA PRIVATE KEY-----/);
  assert.match(PKCS8, /^-----BEGIN PRIVATE KEY-----/);
  verificarJWT(await jwtDeLaApp(ENV(PKCS1)));
  verificarJWT(await jwtDeLaApp(ENV(PKCS8)));
});

test("la clave en PKCS#1 se convierte al mismo PKCS#8 que generaría Node", () => {
  const real = privateKey.export({ type: "pkcs8", format: "der" });
  assert.match(PKCS1, /^-----BEGIN RSA PRIVATE KEY-----\r?\n/m);
  assert.deepEqual(Buffer.from(clavePrivada(PKCS1)), Buffer.from(real));
  assert.deepEqual(Buffer.from(clavePrivada(PKCS8)), Buffer.from(real));
});

test("pide un token de instalación y dispara el workflow sobre main", async (t) => {
  const peticiones = github(t, CON_TOKEN);
  await disparar(ENV());
  assert.deepEqual(urls(peticiones), [TOKEN, DISPATCH]);

  const [token, dispatch] = peticiones;
  assert.equal(token.init.method, "POST");
  assert.equal(token.init.body, undefined);
  const jwt = token.init.headers.Authorization.slice("Bearer ".length);
  assert.equal(verificarJWT(jwt).iss, "123456");
  assert.deepEqual(token.init.headers, cabeceras(`Bearer ${jwt}`));

  assert.equal(dispatch.init.method, "POST");
  assert.deepEqual(dispatch.init.headers, cabeceras("Bearer ghs_instalacion"));
  assert.deepEqual(JSON.parse(dispatch.init.body), { ref: "main" });
});

test("si GitHub rechaza el token de instalación, falla sin intentar disparar", async (t) => {
  const peticiones = github(t, { [TOKEN]: [401, '{"message":"Bad credentials"}'] });
  await assert.rejects(disparar(ENV()), /token de instalación: HTTP 401 \{"message":"Bad credentials"\}/);
  assert.deepEqual(urls(peticiones), [TOKEN]);
});

test("si el disparo no se acepta, falla con el código de GitHub", async (t) => {
  const peticiones = github(t, { ...CON_TOKEN, [DISPATCH]: [404, '{"message":"Not Found"}'] });
  await assert.rejects(disparar(ENV()), /dispatch: HTTP 404 \{"message":"Not Found"\}/);
  assert.deepEqual(urls(peticiones), [TOKEN, DISPATCH]);
});

test("INSTALLATION_ID solo admite números", async (t) => {
  const peticiones = github(t, CON_TOKEN);
  await assert.rejects(disparar({ ...ENV(), INSTALLATION_ID: "654321/../otra" }), /INSTALLATION_ID debe ser un número/);
  assert.deepEqual(urls(peticiones), []);
});

test("con una clave que no vale, falla antes de llamar a GitHub", async (t) => {
  const peticiones = github(t, CON_TOKEN);
  await assert.rejects(disparar(ENV("no-es-una-clave")));
  assert.deepEqual(urls(peticiones), []);
});

test("el cron le entrega a waitUntil la promesa del disparo", async (t) => {
  github(t, CON_TOKEN);
  let pendiente = null;
  await disparador.scheduled({}, ENV(), { waitUntil: (promesa) => { pendiente = promesa; } });
  await pendiente;
});
