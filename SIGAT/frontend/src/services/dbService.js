import api from "./api";
import { CLAVE_BD, CLAVE_SESION, limpiarAlmacenLocal } from "./almacenLocal";

/* ------------------------------------------------------------
   Capa de datos del frontend.

   - La base de datos REAL vive en el backend (carpeta /backend).
   - Al iniciar sesión se descarga una copia a localStorage (SIGAT_BD),
     para que las pantallas la lean rápido y sin cambiar su código.
   - Cada cambio se guarda en la copia y se envía al backend (PUT /db/:entidad).
   - Al cerrar sesión la copia se elimina por completo.
   - Las contraseñas nunca se guardan aquí: el backend las cifra.
   ------------------------------------------------------------ */

// Debe coincidir con las entidades del backend (backend/src/permisos.js).
export const ENTIDADES = [
  "usuarios", "docentes", "estudiantes", "acudientes", "acudienteEstudiante",
  "coordinadores", "salas", "cursos", "asignaturas", "matriculas",
  "docenteAsignatura", "notas", "horarios", "comunicados", "asistencias",
  "reservas", "equipos", "novedades", "mantenimientos", "comunicadosLeidos",
];

function completar(datos) {
  const bd = {};
  for (const entidad of ENTIDADES) {
    bd[entidad] = Array.isArray(datos?.[entidad]) ? datos[entidad] : [];
  }
  return bd;
}

const sinContrasenas = (bd) => ({
  ...bd,
  usuarios: bd.usuarios.map(({ password: _p, passwordHash: _h, ...resto }) => resto),
});

const tokenActual = () => {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_SESION))?.token || null;
  } catch {
    return null;
  }
};

// Leer la copia local (si no hay sesión, devuelve todo vacío).
export function obtenerBaseDatos() {
  let guardados = null;

  try {
    guardados = JSON.parse(localStorage.getItem(CLAVE_BD));
  } catch {
    guardados = null;
  }

  return completar(guardados);
}

// Descargar los datos del backend y reemplazar la copia local.
export async function cargarBaseDatosDesdeServidor() {
  const { data } = await api.get("/db");
  const bd = completar(data);

  localStorage.setItem(CLAVE_BD, JSON.stringify(bd));

  return bd;
}

// Elimina la copia local y la sesión.
export function limpiarDatosLocales() {
  limpiarAlmacenLocal();
}

/* ---------- Envío de cambios al backend ---------- */
let cola = Promise.resolve();

function avisarError(mensaje) {
  window.dispatchEvent(new CustomEvent("sigat:sync-error", { detail: mensaje }));
}

function enviar(entidad, filas) {
  // El token se toma ahora: así el cambio se envía aunque el usuario cierre sesión enseguida.
  const token = tokenActual();

  cola = cola
    .then(() =>
      api.put(
        `/db/${entidad}`,
        { datos: filas },
        token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
      )
    )
    .catch(async (error) => {
      avisarError(
        `No se pudo guardar «${entidad}». ${error.mensaje || "Error desconocido."} Los cambios no quedaron registrados.`
      );

      // Se restaura la copia con lo que realmente tiene el servidor.
      if (token && token === tokenActual()) {
        try {
          await cargarBaseDatosDesdeServidor();
        } catch {
          // Sin conexión: se conserva la copia actual.
        }
      }
    });
}

// Guardar todos los datos: solo se envían las entidades que cambiaron.
export function guardarBaseDatos(datos) {
  const anterior = obtenerBaseDatos();
  const nuevo = completar(datos);

  // En la copia local nunca se guardan contraseñas.
  localStorage.setItem(CLAVE_BD, JSON.stringify(sinContrasenas(nuevo)));

  for (const entidad of ENTIDADES) {
    if (JSON.stringify(nuevo[entidad]) !== JSON.stringify(anterior[entidad])) {
      enviar(entidad, nuevo[entidad]);
    }
  }
}

// Consultar una entidad
export function consultarEntidad(entidad) {
  return obtenerBaseDatos()[entidad] || [];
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
