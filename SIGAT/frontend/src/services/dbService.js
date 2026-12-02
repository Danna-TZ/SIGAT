import { datosIniciales, VERSION_BD } from "../data/baseDatos";
import { hashPassword } from "./passwordService";

const CLAVE_BD = "SIGAT_BD";
const CLAVE_VERSION = "SIGAT_BD_VERSION";

/* ------------------------------------------------------------
   Protección de contraseñas
   Cualquier usuario que tenga un campo "password" en texto
   plano (datos iniciales, cuentas creadas o contraseñas
   cambiadas por el coordinador) se convierte a "passwordHash"
   (PBKDF2) y el texto plano se elimina del almacenamiento.
   Una contraseña en texto plano siempre es la más reciente,
   por eso reemplaza al hash anterior.
   ------------------------------------------------------------ */
const esPendiente = (u) => typeof u?.password === "string" && u.password !== "";
const hayPendientes = (bd) => (bd?.usuarios || []).some(esPendiente);

async function ejecutarProteccion() {
  for (let ronda = 0; ronda < 5; ronda++) {
    const crudo = localStorage.getItem(CLAVE_BD);
    if (!crudo) return;

    let bd;
    try {
      bd = JSON.parse(crudo);
    } catch {
      return;
    }

    const pendientes = (bd.usuarios || []).filter(esPendiente);
    if (!pendientes.length) return;

    const calculados = new Map();
    for (const u of pendientes) {
      calculados.set(u.id, {
        password: u.password,
        hash: await hashPassword(u.password)
      });
    }

    // Se vuelve a leer: pudo cambiar mientras se calculaban los hashes.
    const actual = JSON.parse(localStorage.getItem(CLAVE_BD));
    let huboCambios = false;

    for (const u of actual.usuarios || []) {
      const calculo = calculados.get(u.id);
      if (calculo && u.password === calculo.password) {
        u.passwordHash = calculo.hash;
        delete u.password;
        huboCambios = true;
      }
    }

    if (huboCambios) {
      localStorage.setItem(CLAVE_BD, JSON.stringify(actual));
    }
  }
}

let proteccionEnCurso = null;

export function protegerContrasenas() {
  if (!proteccionEnCurso) {
    proteccionEnCurso = ejecutarProteccion().finally(() => {
      proteccionEnCurso = null;
    });
  }
  return proteccionEnCurso;
}

function protegerEnSegundoPlano() {
  protegerContrasenas().catch((error) =>
    console.warn("No se pudieron proteger las contraseñas:", error.message)
  );
}

// Inicializar la base de datos simulada.
// Si cambió VERSION_BD (nuevos datos iniciales), se restablece una sola vez.
export function inicializarBaseDatos() {
  const datosGuardados = localStorage.getItem(CLAVE_BD);
  const versionGuardada = Number(localStorage.getItem(CLAVE_VERSION));

  if (!datosGuardados || versionGuardada !== VERSION_BD) {
    localStorage.setItem(CLAVE_BD, JSON.stringify(datosIniciales));
    localStorage.setItem(CLAVE_VERSION, String(VERSION_BD));

    console.log("Base de datos SIGAT inicializada (versión " + VERSION_BD + ")");
    protegerEnSegundoPlano();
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

  if (hayPendientes(datos)) {
    protegerEnSegundoPlano();
  }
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
  protegerEnSegundoPlano();
}
