
import {
  obtenerBaseDatos,
  actualizarEntidad
} from "./dbService";

// Obtener todos los reportes
export function obtenerNovedades() {
  const bd = obtenerBaseDatos();
  return bd.novedades || [];
}

// Obtener reportes del docente actual
export function obtenerNovedadesDocente(idDocente) {
  return obtenerNovedades().filter(
    (novedad) => novedad.idDocente === idDocente
  );
}

// Registrar una nueva novedad
export function registrarNovedad({
  idDocente,
  sala,
  estado,
  elementos,
  descripcion,
  foto
}) {
  const novedades = obtenerNovedades();

  const nuevaNovedad = {
    id: Date.now(),
    idDocente,
    sala,
    estado,
    elementos,
    descripcion,
    foto,
    fecha: new Date().toISOString()
  };

  actualizarEntidad("novedades", [
    nuevaNovedad,
    ...novedades
  ]);

  return nuevaNovedad;
}
