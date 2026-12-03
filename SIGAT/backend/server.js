import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { crearApp } from "./src/app.js";
import { datosIniciales } from "./data/seed.js";

const carpeta = path.dirname(fileURLToPath(import.meta.url));
const directorioDatos = path.join(carpeta, "data");

// Secreto para firmar los tokens: de .env, o uno aleatorio guardado en data/.secret
function obtenerSecreto() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;

  const archivo = path.join(directorioDatos, ".secret");
  if (fs.existsSync(archivo)) return fs.readFileSync(archivo, "utf8").trim();

  const nuevo = crypto.randomBytes(48).toString("hex");
  fs.writeFileSync(archivo, nuevo, { mode: 0o600 });
  return nuevo;
}

const puerto = Number(process.env.PORT) || 3000;
const origenes = (process.env.CORS_ORIGIN || "http://localhost:5173,http://127.0.0.1:5173")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const app = crearApp({
  directorioDatos,
  semilla: datosIniciales,
  secreto: obtenerSecreto(),
  origenes,
});

await app.iniciar();

app.servidor.listen(puerto, () => {
  console.log(`API de SIGAT lista en http://localhost:${puerto}/api`);
  console.log(`Orígenes permitidos: ${origenes.join(", ")}`);
});
