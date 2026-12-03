import api from "./api";
import { CLAVE_SESION, limpiarAlmacenLocal } from "./almacenLocal";
import { cargarBaseDatosDesdeServidor } from "./dbService";

// El backend valida el documento y la contraseña (cifrada con PBKDF2)
// y devuelve un token firmado.
export async function iniciarSesion(documento, password, rol) {
  let datos;

  try {
    const respuesta = await api.post("/auth/login", {
      documento: String(documento).trim(),
      password,
      rol
    });

    datos = respuesta.data;
  } catch (error) {
    throw new Error(error.mensaje || "No se pudo iniciar sesión.");
  }

  const sesion = {
    usuario: datos.usuario,
    token: datos.token
  };

  localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));

  // Descarga los datos del backend a localStorage mientras dure la sesión.
  try {
    await cargarBaseDatosDesdeServidor();
  } catch (error) {
    limpiarAlmacenLocal();
    throw new Error(error.mensaje || "No se pudieron cargar los datos del sistema.");
  }

  return sesion;
}

export function obtenerSesion() {
  try {
    const sesion = localStorage.getItem(CLAVE_SESION);
    return sesion ? JSON.parse(sesion) : null;
  } catch {
    limpiarAlmacenLocal();
    return null;
  }
}

export function obtenerUsuarioActual() {
  const sesion = obtenerSesion();

  return sesion ? sesion.usuario : null;
}

// Cierra la sesión y elimina TODO lo que SIGAT guardó en localStorage.
export function cerrarSesion() {
  limpiarAlmacenLocal();
}

export function estaAutenticado() {
  return obtenerSesion() !== null;
}
