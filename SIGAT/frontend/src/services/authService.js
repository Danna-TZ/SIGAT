import {
  obtenerBaseDatos,
  protegerContrasenas
} from "./dbService";

import { verificarPassword } from "./passwordService";

const CLAVE_SESION = "SIGAT_SESION";

export async function iniciarSesion(documento, password, rol) {
  // Convierte a hash cualquier contraseña en texto plano pendiente
  // (datos iniciales, cuentas nuevas o contraseñas cambiadas).
  await protegerContrasenas();

  const bd = obtenerBaseDatos();

  const encontrado = (bd.usuarios || []).find(
    (usuario) =>
      usuario.documento === String(documento).trim() &&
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