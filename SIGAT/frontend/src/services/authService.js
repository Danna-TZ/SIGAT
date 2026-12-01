import {
  obtenerBaseDatos,
  guardarBaseDatos
} from "./dbService";

import {
  hashPassword,
  verificarPassword
} from "./passwordService";

const CLAVE_SESION = "SIGAT_SESION";

// Convierte las contraseñas antiguas a hashes.
// No elimina usuarios ni modifica las demás entidades.
async function migrarContrasenas(bd) {
  let huboCambios = false;

  for (const usuario of bd.usuarios || []) {
    if (usuario.passwordHash) {
      // Si ya tiene hash, elimina cualquier contraseña antigua.
      if (Object.prototype.hasOwnProperty.call(usuario, "password")) {
        delete usuario.password;
        huboCambios = true;
      }

      continue;
    }

    // Convierte las contraseñas antiguas que estaban en texto normal.
    if (typeof usuario.password === "string" && usuario.password) {
      usuario.passwordHash = await hashPassword(usuario.password);

      delete usuario.password;

      huboCambios = true;
    }
  }

  if (huboCambios) {
    guardarBaseDatos(bd);
  }
}

export async function iniciarSesion(documento, password, rol) {
  const bd = obtenerBaseDatos();

  // Primero migramos las contraseñas antiguas.
  await migrarContrasenas(bd);

  const encontrado = (bd.usuarios || []).find(
    (usuario) =>
      usuario.documento === documento.trim() &&
      usuario.rol === rol
  );

  if (!encontrado) {
    throw new Error(
      "Documento o contraseña incorrectos para el rol seleccionado."
    );
  }

  if (encontrado.activo === false) {
    throw new Error(
      "Tu cuenta está desactivada. Comunícate con la coordinación."
    );
  }

  const contrasenaValida = await verificarPassword(
    password,
    encontrado.passwordHash
  );

  if (!contrasenaValida) {
    throw new Error(
      "Documento o contraseña incorrectos para el rol seleccionado."
    );
  }

  const usuarioSeguro = {
    id: encontrado.id,
    usuario: encontrado.usuario,
    documento: encontrado.documento,
    rol: encontrado.rol,
    idReferencia: encontrado.idReferencia
  };

  // Token de demostración, no es un JWT real.
  const tokenSimulado =
    "SIGAT-DEMO-" +
    btoa(
      JSON.stringify({
        id: usuarioSeguro.id,
        rol: usuarioSeguro.rol
      })
    );

  const sesion = {
    usuario: usuarioSeguro,
    token: tokenSimulado
  };

  localStorage.setItem(
    CLAVE_SESION,
    JSON.stringify(sesion)
  );

  return sesion;
}

export function obtenerSesion() {
  try {
    const sesion = localStorage.getItem(CLAVE_SESION);
    return sesion ? JSON.parse(sesion) : null;
  } catch {
    localStorage.removeItem(CLAVE_SESION);
    return null;
  }
}

export function obtenerUsuarioActual() {
  const sesion = obtenerSesion();

  return sesion ? sesion.usuario : null;
}

export function cerrarSesion() {
  localStorage.removeItem(CLAVE_SESION);
}

export function estaAutenticado() {
  return obtenerSesion() !== null;
}