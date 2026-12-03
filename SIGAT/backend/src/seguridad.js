import crypto from "node:crypto";
import { promisify } from "node:util";

const pbkdf2 = promisify(crypto.pbkdf2);

const ITERACIONES = 310000;
const LONGITUD_HASH = 32;

/* ---------- Contraseñas (PBKDF2-SHA256 con sal aleatoria) ---------- */
export async function hashPassword(password) {
  if (typeof password !== "string" || !password) {
    throw new Error("La contraseña no puede estar vacía.");
  }

  const sal = crypto.randomBytes(16);
  const hash = await pbkdf2(password, sal, ITERACIONES, LONGITUD_HASH, "sha256");

  return [
    "pbkdf2",
    "sha256",
    ITERACIONES,
    sal.toString("base64"),
    hash.toString("base64"),
  ].join("$");
}

export async function verificarPassword(password, guardado) {
  if (typeof password !== "string" || typeof guardado !== "string") return false;

  const partes = guardado.split("$");
  if (partes.length !== 5 || partes[0] !== "pbkdf2" || partes[1] !== "sha256") {
    return false;
  }

  const iteraciones = Number(partes[2]);
  if (!Number.isInteger(iteraciones) || iteraciones < 100000 || iteraciones > 1000000) {
    return false;
  }

  const sal = Buffer.from(partes[3], "base64");
  const esperado = Buffer.from(partes[4], "base64");
  const calculado = await pbkdf2(password, sal, iteraciones, esperado.length, "sha256");

  return calculado.length === esperado.length && crypto.timingSafeEqual(calculado, esperado);
}

/* ---------- Tokens firmados (formato JWT, HS256) ---------- */
const codificar = (valor) => Buffer.from(valor).toString("base64url");

const firmar = (contenido, secreto) =>
  crypto.createHmac("sha256", secreto).update(contenido).digest("base64url");

export function crearToken(datos, secreto, segundosDeVida) {
  const ahora = Math.floor(Date.now() / 1000);
  const cabecera = codificar(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const cuerpo = codificar(JSON.stringify({ ...datos, iat: ahora, exp: ahora + segundosDeVida }));

  return `${cabecera}.${cuerpo}.${firmar(`${cabecera}.${cuerpo}`, secreto)}`;
}

export function verificarToken(token, secreto) {
  if (typeof token !== "string") return null;

  const partes = token.split(".");
  if (partes.length !== 3) return null;

  const esperada = Buffer.from(firmar(`${partes[0]}.${partes[1]}`, secreto));
  const recibida = Buffer.from(partes[2]);

  if (esperada.length !== recibida.length || !crypto.timingSafeEqual(esperada, recibida)) {
    return null;
  }

  try {
    const datos = JSON.parse(Buffer.from(partes[1], "base64url").toString("utf8"));
    if (!datos.exp || datos.exp < Math.floor(Date.now() / 1000)) return null;
    return datos;
  } catch {
    return null;
  }
}
