import http from "node:http";

import { ErrorHttp } from "./errores.js";
import { crearAlmacen } from "./almacen.js";
import { crearToken, hashPassword, verificarPassword, verificarToken } from "./seguridad.js";
import {
  ENTIDADES, fusionarUsuarios, puedeEscribir, sinSecretos,
  validarFormato, validarRegistrosPropios,
} from "./permisos.js";

const VIDA_TOKEN = 8 * 60 * 60; // 8 horas
const MAX_FALLOS = 5;
const VENTANA_BLOQUEO = 10 * 60 * 1000; // 10 minutos
const LIMITE_CUERPO = 5 * 1024 * 1024;
const MSG_LOGIN = "Documento o contraseña incorrectos para el rol seleccionado.";

export function crearApp({ directorioDatos, semilla, secreto, origenes }) {
  const almacen = crearAlmacen(directorioDatos, semilla);
  const fallos = new Map(); // "ip|documento" -> { cantidad, desde }
  let hashFalso = "";

  /* ---------- Utilidades HTTP ---------- */
  function cabecerasCors(req, res) {
    const origen = req.headers.origin;
    if (origen && origenes.includes(origen)) {
      res.setHeader("Access-Control-Allow-Origin", origen);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS");
    }
  }

  function responder(res, estado, cuerpo) {
    res.writeHead(estado, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(cuerpo));
  }

  function leerJson(req) {
    return new Promise((resolver, rechazar) => {
      const trozos = [];
      let tamano = 0;
      let excedido = false;

      req.on("data", (trozo) => {
        tamano += trozo.length;
        if (tamano > LIMITE_CUERPO) excedido = true;
        else trozos.push(trozo);
      });
      req.on("end", () => {
        if (excedido) return rechazar(new ErrorHttp(413, "La petición es demasiado grande."));
        try {
          resolver(JSON.parse(Buffer.concat(trozos).toString("utf8") || "{}"));
        } catch {
          rechazar(new ErrorHttp(400, "El cuerpo no es un JSON válido."));
        }
      });
      req.on("error", rechazar);
    });
  }

  /* ---------- Autenticación ---------- */
  function autenticar(req) {
    const cabecera = req.headers.authorization || "";
    const token = cabecera.startsWith("Bearer ") ? cabecera.slice(7) : "";
    const datos = verificarToken(token, secreto);

    // Se consulta la cuenta real: si la borraron o la desactivaron, el token deja de servir.
    const cuenta = datos && almacen.leer().usuarios.find((u) => u.id === datos.sub);

    if (!cuenta || cuenta.activo === false) {
      throw new ErrorHttp(401, "Tu sesión no es válida o ya venció. Inicia sesión de nuevo.");
    }

    return { id: cuenta.id, rol: cuenta.rol, idReferencia: cuenta.idReferencia };
  }

  async function iniciarSesion(req, res) {
    const { documento, password, rol } = await leerJson(req);

    if (typeof documento !== "string" || typeof password !== "string" || typeof rol !== "string") {
      throw new ErrorHttp(400, "Envía documento, contraseña y rol.");
    }

    const llave = `${req.socket.remoteAddress}|${documento.trim()}`;
    const registro = fallos.get(llave);

    if (registro && Date.now() - registro.desde > VENTANA_BLOQUEO) fallos.delete(llave);

    if ((fallos.get(llave)?.cantidad || 0) >= MAX_FALLOS) {
      throw new ErrorHttp(429, "Demasiados intentos fallidos. Espera unos minutos e inténtalo de nuevo.");
    }

    const cuenta = almacen.leer().usuarios.find(
      (u) => u.documento === documento.trim() && u.rol === rol
    );

    // Siempre se calcula un hash (aunque la cuenta no exista) para no revelar qué documentos existen.
    const valida = await verificarPassword(password, cuenta?.passwordHash ?? hashFalso);

    if (!cuenta || !valida) {
      const previo = fallos.get(llave);
      fallos.set(llave, { cantidad: (previo?.cantidad || 0) + 1, desde: previo?.desde || Date.now() });
      throw new ErrorHttp(401, MSG_LOGIN);
    }

    if (cuenta.activo === false) {
      throw new ErrorHttp(403, "Tu cuenta está desactivada. Comunícate con la coordinación.");
    }

    fallos.delete(llave);

    const usuario = {
      id: cuenta.id,
      usuario: cuenta.usuario,
      documento: cuenta.documento,
      rol: cuenta.rol,
      idReferencia: cuenta.idReferencia,
    };

    responder(res, 200, { token: crearToken({ sub: cuenta.id, rol: cuenta.rol }, secreto, VIDA_TOKEN), usuario });
  }

  /* ---------- Base de datos ---------- */
  function instantanea(sesion) {
    const bd = almacen.leer();
    const resultado = {};

    for (const entidad of ENTIDADES) resultado[entidad] = bd[entidad] || [];

    // Solo el coordinador administra cuentas; y nadie recibe contraseñas ni hashes.
    resultado.usuarios = sesion.rol === "coordinador" ? sinSecretos(resultado.usuarios) : [];

    return resultado;
  }

  async function guardarEntidad(req, res, sesion, entidad) {
    if (!ENTIDADES.includes(entidad)) throw new ErrorHttp(404, "La entidad no existe.");

    if (!puedeEscribir(sesion.rol, entidad)) {
      throw new ErrorHttp(403, `Tu rol no puede modificar «${entidad}».`);
    }

    const { datos } = await leerJson(req);
    validarFormato(datos);

    const actuales = almacen.leer()[entidad] || [];

    validarRegistrosPropios(entidad, actuales, datos, sesion.rol, sesion.idReferencia);

    const nuevos = entidad === "usuarios"
      ? await fusionarUsuarios(actuales, datos, hashPassword)
      : datos;

    almacen.reemplazar(entidad, nuevos);
    responder(res, 200, { ok: true });
  }

  /* ---------- Enrutador ---------- */
  async function manejar(req, res) {
    cabecerasCors(req, res);

    if (req.method === "OPTIONS") {
      res.writeHead(204);
      return res.end();
    }

    try {
      const ruta = new URL(req.url, "http://localhost").pathname.replace(/\/+$/, "") || "/";

      if (req.method === "GET" && ruta === "/api/health") return responder(res, 200, { ok: true });
      if (req.method === "POST" && ruta === "/api/auth/login") return await iniciarSesion(req, res);

      const sesion = autenticar(req);

      if (req.method === "GET" && ruta === "/api/db") return responder(res, 200, instantanea(sesion));

      const coincide = ruta.match(/^\/api\/db\/([A-Za-z]+)$/);
      if (req.method === "PUT" && coincide) return await guardarEntidad(req, res, sesion, coincide[1]);

      responder(res, 404, { message: "Ruta no encontrada." });
    } catch (error) {
      if (error instanceof ErrorHttp) return responder(res, error.estado, { message: error.message });
      console.error(error);
      responder(res, 500, { message: "Error interno del servidor." });
    }
  }

  const servidor = http.createServer(manejar);

  return {
    servidor,
    almacen,
    async iniciar() {
      hashFalso = await hashPassword("contraseña-inexistente");
      await almacen.iniciar();
    },
  };
}
