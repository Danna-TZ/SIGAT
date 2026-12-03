// Claves de localStorage y limpieza.
// Todo lo que SIGAT guarda en el navegador empieza por "SIGAT_".
export const CLAVE_SESION = "SIGAT_SESION";
export const CLAVE_BD = "SIGAT_BD";

// Borra TODO lo de SIGAT (sesión y copia de los datos). Se usa al cerrar sesión.
export function limpiarAlmacenLocal() {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const clave = localStorage.key(i);
      if (clave && clave.startsWith("SIGAT_")) localStorage.removeItem(clave);
    }
  } catch {
    // Sin acceso al almacenamiento: no hay nada que limpiar.
  }
}
