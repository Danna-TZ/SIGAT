
import { obtenerBaseDatos } from "./dbService";

const CLAVE_SESION = "SIGAT_SESION";

// Iniciar sesión mediante documento, contraseña y rol
export function iniciarSesion(documento, password, rol) {
  const bd = obtenerBaseDatos();

  const encontrado = bd.usuarios.find(
    (u) =>
      u.documento === documento.trim() &&
      u.password === password &&
      u.rol === rol
  );

  if (!encontrado) {
    throw new Error(
      "Documento o contraseña incorrectos para el rol seleccionado."
    );
  }

  // No guardar ni devolver la contraseña
  const usuarioSeguro = {
    id: encontrado.id,
    usuario: encontrado.usuario,
    documento: encontrado.documento,
    rol: encontrado.rol,
    idReferencia: encontrado.idReferencia
  };

  // Token ficticio para la simulación académica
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

// Obtener la sesión actual
export function obtenerSesion() {
  const sesion = localStorage.getItem(CLAVE_SESION);

  return sesion ? JSON.parse(sesion) : null;
}

// Obtener el usuario autenticado
export function obtenerUsuarioActual() {
  const sesion = obtenerSesion();

  return sesion ? sesion.usuario : null;
}

// Cerrar sesión
export function cerrarSesion() {
  localStorage.removeItem(CLAVE_SESION);
}

// Comprobar si hay una sesión iniciada
export function estaAutenticado() {
  return obtenerSesion() !== null;
}
