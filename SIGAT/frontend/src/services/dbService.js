import { datosIniciales, VERSION_BD } from "../data/baseDatos";

const CLAVE_BD = "SIGAT_BD";
const CLAVE_VERSION = "SIGAT_BD_VERSION";

// Inicializar la base de datos simulada.
// Si cambió VERSION_BD (nuevos datos iniciales), se restablece una sola vez.
export function inicializarBaseDatos() {
  const datosGuardados = localStorage.getItem(CLAVE_BD);
  const versionGuardada = Number(localStorage.getItem(CLAVE_VERSION));

  if (!datosGuardados || versionGuardada !== VERSION_BD) {
    localStorage.setItem(CLAVE_BD, JSON.stringify(datosIniciales));
    localStorage.setItem(CLAVE_VERSION, String(VERSION_BD));

    console.log("Base de datos SIGAT inicializada (versión " + VERSION_BD + ")");
  }
}

// Obtener todos los datos
export function obtenerBaseDatos() {
  inicializarBaseDatos();

  const guardados = JSON.parse(
    localStorage.getItem(CLAVE_BD)
  );

  // Completa entidades que falten en una base ya guardada.
  const iniciales = JSON.parse(JSON.stringify(datosIniciales));

  return { ...iniciales, ...guardados };
}

// Guardar todos los datos
export function guardarBaseDatos(datos) {
  localStorage.setItem(
    CLAVE_BD,
    JSON.stringify(datos)
  );
}

// Consultar una entidad
export function consultarEntidad(entidad) {
  const bd = obtenerBaseDatos();

  return bd[entidad] || [];
}

// Actualizar una entidad
export function actualizarEntidad(entidad, nuevosDatos) {
  const bd = obtenerBaseDatos();

  if (!Array.isArray(bd[entidad])) {
    throw new Error("La entidad no existe");
  }

  bd[entidad] = nuevosDatos;

  guardarBaseDatos(bd);
}

// Restablecer los datos iniciales
export function reiniciarBaseDatos() {
  localStorage.setItem(
    CLAVE_BD,
    JSON.stringify(datosIniciales)
  );
  localStorage.setItem(CLAVE_VERSION, String(VERSION_BD));

  console.log("Base de datos SIGAT restablecida");
}