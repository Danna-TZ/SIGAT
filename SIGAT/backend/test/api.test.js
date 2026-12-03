import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { crearApp } from "../src/app.js";
import { datosIniciales } from "../data/seed.js";

const directorio = fs.mkdtempSync(path.join(os.tmpdir(), "sigat-"));
const app = crearApp({
  directorioDatos: directorio,
  semilla: datosIniciales,
  secreto: "secreto-de-prueba",
  origenes: ["http://localhost:5173"],
});
let base = "";

const pedir = async (ruta, { metodo = "GET", token, cuerpo } = {}) => {
  const r = await fetch(base + ruta, {
    method: metodo,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  return { estado: r.status, datos: await r.json().catch(() => null) };
};
const entrar = async (documento, rol, password = "123456") =>
  (await pedir("/api/auth/login", { metodo: "POST", cuerpo: { documento, password, rol } }));

before(async () => {
  await app.iniciar();
  await new Promise((ok) => app.servidor.listen(0, ok));
  base = `http://localhost:${app.servidor.address().port}`;
});
after(() => {
  app.servidor.close();
  fs.rmSync(directorio, { recursive: true, force: true });
});

test("db.json se crea con contraseñas cifradas", () => {
  const texto = fs.readFileSync(path.join(directorio, "db.json"), "utf8");
  assert.ok(!texto.includes('"password"'));
  assert.ok(texto.includes("pbkdf2$sha256$"));
});

test("login correcto e incorrecto", async () => {
  const bien = await entrar("9009009001", "coordinador");
  assert.equal(bien.estado, 200);
  assert.ok(bien.datos.token);
  assert.equal(bien.datos.usuario.password, undefined);
  assert.equal((await entrar("9009009001", "coordinador", "mala")).estado, 401);
  assert.equal((await entrar("9009009001", "docente")).estado, 401); // rol equivocado
});

test("sin token no hay acceso y el token manipulado se rechaza", async () => {
  assert.equal((await pedir("/api/db")).estado, 401);
  const { datos } = await entrar("9009009001", "coordinador");
  assert.equal((await pedir("/api/db", { token: datos.token + "x" })).estado, 401);
});

test("solo el coordinador recibe cuentas y nadie recibe hashes", async () => {
  const c = await entrar("9009009001", "coordinador");
  const d = await entrar("1020304050", "docente");
  const dbC = (await pedir("/api/db", { token: c.datos.token })).datos;
  const dbD = (await pedir("/api/db", { token: d.datos.token })).datos;
  assert.ok(dbC.usuarios.length >= 4);
  assert.ok(!JSON.stringify(dbC).includes("passwordHash"));
  assert.deepEqual(dbD.usuarios, []);
});

test("el coordinador crea una cuenta y la contraseña queda cifrada", async () => {
  const c = await entrar("9009009001", "coordinador");
  const { datos: db } = await pedir("/api/db", { token: c.datos.token });
  const usuarios = [...db.usuarios, { id: 99, usuario: "7007", documento: "7007007001", password: "clave99", rol: "acudiente", idReferencia: 9, activo: true }];
  assert.equal((await pedir("/api/db/usuarios", { metodo: "PUT", token: c.datos.token, cuerpo: { datos: usuarios } })).estado, 200);
  assert.ok(!fs.readFileSync(path.join(directorio, "db.json"), "utf8").includes("clave99"));
  assert.equal((await entrar("7007007001", "acudiente", "clave99")).estado, 200);
});

test("cambiar la contraseña invalida la anterior", async () => {
  const c = await entrar("9009009001", "coordinador");
  const { datos: db } = await pedir("/api/db", { token: c.datos.token });
  const usuarios = db.usuarios.map((u) => (u.documento === "7007007001" ? { ...u, password: "nueva123" } : u));
  await pedir("/api/db/usuarios", { metodo: "PUT", token: c.datos.token, cuerpo: { datos: usuarios } });
  assert.equal((await entrar("7007007001", "acudiente", "clave99")).estado, 401);
  assert.equal((await entrar("7007007001", "acudiente", "nueva123")).estado, 200);
});

test("un docente solo modifica sus propias notas", async () => {
  const d = await entrar("1020304050", "docente"); // docente id 1
  const { datos: db } = await pedir("/api/db", { token: d.datos.token });
  const propia = { id: 500, idMatricula: 1, idDocente: 1, periodo: 1, calificacion: 4, observacion: "" };
  assert.equal((await pedir("/api/db/notas", { metodo: "PUT", token: d.datos.token, cuerpo: { datos: [...db.notas, propia] } })).estado, 200);

  const ajena = db.notas.map((n) => (n.idDocente === 2 ? { ...n, calificacion: 1 } : n));
  assert.equal((await pedir("/api/db/notas", { metodo: "PUT", token: d.datos.token, cuerpo: { datos: ajena } })).estado, 403);

  const borrando = (await pedir("/api/db", { token: d.datos.token })).datos.notas.filter((n) => n.idDocente !== 2);
  assert.equal((await pedir("/api/db/notas", { metodo: "PUT", token: d.datos.token, cuerpo: { datos: borrando } })).estado, 403);
});

test("un docente no puede tocar cuentas ni catálogos", async () => {
  const d = await entrar("1020304050", "docente");
  for (const entidad of ["usuarios", "estudiantes", "comunicados"]) {
    assert.equal((await pedir(`/api/db/${entidad}`, { metodo: "PUT", token: d.datos.token, cuerpo: { datos: [] } })).estado, 403);
  }
});

test("un estudiante no puede escribir nada", async () => {
  const e = await entrar("1001001001", "estudiante");
  assert.equal((await pedir("/api/db/notas", { metodo: "PUT", token: e.datos.token, cuerpo: { datos: [] } })).estado, 403);
});

test("un acudiente solo marca sus propios comunicados leídos", async () => {
  const a = await entrar("5005005001", "acudiente"); // acudiente id 1
  const ok = await pedir("/api/db/comunicadosLeidos", { metodo: "PUT", token: a.datos.token, cuerpo: { datos: [{ idAcudiente: 1, idComunicado: 1 }] } });
  assert.equal(ok.estado, 200);
  const ajeno = await pedir("/api/db/comunicadosLeidos", { metodo: "PUT", token: a.datos.token, cuerpo: { datos: [{ idAcudiente: 1, idComunicado: 1 }, { idAcudiente: 2, idComunicado: 1 }] } });
  assert.equal(ajeno.estado, 403);
});

test("CORS: solo responde a los orígenes permitidos", async () => {
  const bien = await fetch(base + "/api/health", { headers: { Origin: "http://localhost:5173" } });
  const mal = await fetch(base + "/api/health", { headers: { Origin: "http://otro.com" } });
  assert.equal(bien.headers.get("access-control-allow-origin"), "http://localhost:5173");
  assert.equal(mal.headers.get("access-control-allow-origin"), null);
});

test("tras 5 intentos fallidos se bloquea el login", async () => {
  for (let i = 0; i < 5; i++) await entrar("1001001001", "estudiante", "mala");
  assert.equal((await entrar("1001001001", "estudiante")).estado, 429);
});
