/* ============================================================
   SIGAT · Servicio del coordinador (super administrador)
   CRUD de todas las entidades de la base de datos simulada.

   - Cada función valida los datos y lanza un Error con un
     mensaje en español si algo no es válido.
   - Las eliminaciones cuidan la integridad: o bloquean si hay
     datos que dependen del registro, o eliminan en cascada
     (según se indica en cada función).
   - Cuando exista un backend real, cada función se reemplaza
     por una llamada a la API; las pantallas no cambian.
   ============================================================ */

import { obtenerBaseDatos, guardarBaseDatos } from "./dbService";

/* ---------- Constantes compartidas ---------- */
export const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"];
export const HORAS = Array.from({ length: 12 }, (_, i) => `${String(i + 7).padStart(2, "0")}:00`);
export const PERIODOS = [1, 2, 3, 4];
export const TIPOS_DOC = ["TI", "CC", "RC", "CE", "PEP"];
export const PARENTESCOS = ["Madre", "Padre", "Abuelo/a", "Tío/a", "Acudiente"];
export const ESTADOS_SEGUIMIENTO = ["Pendiente", "En proceso", "Resuelta"];

const RE_DOC = /^\d{5,12}$/;
const RE_CORREO = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/* ---------- Utilidades internas ---------- */
const texto = (v) => String(v ?? "").trim();
const hoy = () => new Date().toISOString().slice(0, 10);
const siguienteId = (lista) => Math.max(0, ...lista.map((x) => Number(x.id) || 0)) + 1;
const mismoTexto = (a, b) => texto(a).toLowerCase() === texto(b).toLowerCase();

// Lee la base, aplica los cambios y la guarda de una vez.
function transaccion(cambios) {
  const bd = obtenerBaseDatos();
  const resultado = cambios(bd);
  guardarBaseDatos(bd);
  return resultado;
}

export function leerBaseDatos() {
  return obtenerBaseDatos();
}

/* ---------- Cuentas de acceso (usuarios) ---------- */
function validarPassword(password) {
  if (texto(password).length < 6) {
    throw new Error("La contraseña debe tener al menos 6 caracteres.");
  }
}

function crearCuenta(bd, { documento, rol, idReferencia, password }) {
  validarPassword(password);
  if (bd.usuarios.some((u) => u.documento === documento && u.rol === rol)) {
    throw new Error(`Ya existe una cuenta de ${rol} con ese documento.`);
  }
  bd.usuarios.push({
    id: siguienteId(bd.usuarios),
    usuario: documento,
    documento,
    password: texto(password),
    rol,
    idReferencia,
    activo: true,
  });
}

function quitarCuenta(bd, rol, idReferencia) {
  bd.usuarios = bd.usuarios.filter(
    (u) => !(u.rol === rol && u.idReferencia === idReferencia)
  );
}

function actualizarCuenta(bd, rol, idReferencia, { documento, password }) {
  const cuenta = bd.usuarios.find((u) => u.rol === rol && u.idReferencia === idReferencia);
  if (!cuenta) return;
  if (documento && documento !== cuenta.documento) {
    if (bd.usuarios.some((u) => u.id !== cuenta.id && u.documento === documento && u.rol === rol)) {
      throw new Error(`Ya existe una cuenta de ${rol} con ese documento.`);
    }
    cuenta.documento = documento;
    cuenta.usuario = documento;
  }
  if (texto(password)) {
    validarPassword(password);
    cuenta.password = texto(password);
  }
}

/* ---------- Validación de personas ---------- */
function validarPersona(d, lista, { exigirCorreo = true } = {}) {
  const nombre = texto(d.nombre);
  const documento = texto(d.documento);
  const correo = texto(d.correo);

  if (nombre.length < 3) throw new Error("Escribe el nombre completo (mínimo 3 caracteres).");
  if (!RE_DOC.test(documento)) throw new Error("El documento debe tener entre 5 y 12 dígitos.");
  if (lista.some((x) => x.id !== d.id && x.documento === documento)) {
    throw new Error("Ya existe una persona registrada con ese documento.");
  }
  if (exigirCorreo && !RE_CORREO.test(correo)) throw new Error("Ingresa un correo electrónico válido.");
  if (!exigirCorreo && correo && !RE_CORREO.test(correo)) throw new Error("El correo electrónico no es válido.");

  return { nombre, documento, correo };
}

/* ============================================================
   ESTUDIANTES (incluye su matrícula en las asignaturas del curso)
   ============================================================ */
function sincronizarMatriculasEstudiante(bd, idEstudiante) {
  const est = bd.estudiantes.find((e) => e.id === idEstudiante);
  if (!est) return;
  const asignaturas = [
    ...new Set(bd.docenteAsignatura.filter((a) => a.idCurso === est.idCurso).map((a) => a.idAsignatura)),
  ];
  asignaturas.forEach((idAsignatura) => {
    const existe = bd.matriculas.some(
      (m) => m.idEstudiante === idEstudiante && m.idAsignatura === idAsignatura && m.idCurso === est.idCurso
    );
    if (!existe) {
      bd.matriculas.push({
        id: siguienteId(bd.matriculas),
        idEstudiante,
        idAsignatura,
        idCurso: est.idCurso,
      });
    }
  });
}

function sincronizarMatriculasCurso(bd, idCurso) {
  bd.estudiantes.filter((e) => e.idCurso === idCurso).forEach((e) => sincronizarMatriculasEstudiante(bd, e.id));
}

function quitarMatriculas(bd, filtro) {
  const ids = bd.matriculas.filter(filtro).map((m) => m.id);
  bd.matriculas = bd.matriculas.filter((m) => !ids.includes(m.id));
  bd.notas = bd.notas.filter((n) => !ids.includes(n.idMatricula));
  return ids.length;
}

export function guardarEstudiante(d) {
  return transaccion((bd) => {
    const base = validarPersona(d, bd.estudiantes, { exigirCorreo: false });
    const idCurso = Number(d.idCurso);
    if (!bd.cursos.some((c) => c.id === idCurso)) throw new Error("Selecciona un curso válido.");
    if (d.fechaNacimiento && d.fechaNacimiento > hoy()) throw new Error("La fecha de nacimiento no puede ser futura.");

    const asistencia = d.asistencia === "" || d.asistencia == null ? null : Number(d.asistencia);
    if (asistencia !== null && (!Number.isFinite(asistencia) || asistencia < 0 || asistencia > 100)) {
      throw new Error("La asistencia debe estar entre 0 y 100.");
    }

    const campos = {
      nombre: base.nombre,
      documento: base.documento,
      tipoDocumento: d.tipoDocumento || "TI",
      fechaNacimiento: d.fechaNacimiento || "",
      idCurso,
    };

    let id = d.id;
    if (id) {
      const est = bd.estudiantes.find((e) => e.id === id);
      if (!est) throw new Error("El estudiante no existe.");
      const cambioCurso = est.idCurso !== idCurso;
      actualizarCuenta(bd, "estudiante", id, { documento: base.documento, password: d.password });
      Object.assign(est, campos);
      if (cambioCurso) {
        quitarMatriculas(bd, (m) => m.idEstudiante === id);
        sincronizarMatriculasEstudiante(bd, id);
      }
    } else {
      id = siguienteId(bd.estudiantes);
      crearCuenta(bd, { documento: base.documento, rol: "estudiante", idReferencia: id, password: d.password });
      bd.estudiantes.push({ id, ...campos, fechaMatricula: hoy() });
      sincronizarMatriculasEstudiante(bd, id);
      if (d.idAcudiente) {
        bd.acudienteEstudiante.push({
          idAcudiente: Number(d.idAcudiente),
          idEstudiante: id,
          parentesco: d.parentesco || "Acudiente",
        });
      }
    }

    // Asistencia
    bd.asistencias = bd.asistencias.filter((a) => a.idEstudiante !== id);
    if (asistencia !== null) bd.asistencias.push({ idEstudiante: id, porcentaje: asistencia });
    return id;
  });
}

export function eliminarEstudiante(id) {
  return transaccion((bd) => {
    if (!bd.estudiantes.some((e) => e.id === id)) throw new Error("El estudiante no existe.");
    const matriculas = quitarMatriculas(bd, (m) => m.idEstudiante === id);
    bd.estudiantes = bd.estudiantes.filter((e) => e.id !== id);
    bd.acudienteEstudiante = bd.acudienteEstudiante.filter((v) => v.idEstudiante !== id);
    bd.asistencias = bd.asistencias.filter((a) => a.idEstudiante !== id);
    quitarCuenta(bd, "estudiante", id);
    return { matriculas };
  });
}

/* ---------- Matrícula masiva (CSV) ---------- */
export const COLUMNAS_CSV = ["nombres", "apellidos", "tipo_doc", "documento", "curso", "acudiente", "correo"];

export function plantillaCsv() {
  return COLUMNAS_CSV.join(",") + "\nAna,Torres,TI,1098000111,10°A,María Torres,maria@correo.com\n";
}

export function analizarCsv(contenido) {
  const bd = obtenerBaseDatos();
  const lineas = contenido.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim());
  if (lineas.length < 2) return { error: "El archivo está vacío o solo tiene encabezados." };

  const sep = lineas[0].includes(";") ? ";" : ",";
  const cab = lineas[0].split(sep).map((h) => h.trim().toLowerCase());
  const faltan = COLUMNAS_CSV.filter((c) => !cab.includes(c));
  if (faltan.length) return { error: "Faltan columnas: " + faltan.join(", ") };

  const vistos = new Set();
  const filas = lineas.slice(1).map((linea, i) => {
    const v = linea.split(sep).map((x) => x.trim());
    const f = {};
    cab.forEach((c, j) => { f[c] = v[j] || ""; });

    const errores = [];
    COLUMNAS_CSV.forEach((c) => { if (!f[c]) errores.push("falta " + c); });
    if (f.documento && !RE_DOC.test(f.documento)) errores.push("documento inválido");
    if (f.documento && (bd.estudiantes.some((e) => e.documento === f.documento) || vistos.has(f.documento))) {
      errores.push("documento repetido");
    }
    if (f.correo && !RE_CORREO.test(f.correo)) errores.push("correo inválido");
    if (f.curso && !bd.cursos.some((c) => mismoTexto(c.nombre, f.curso))) errores.push("curso inexistente");
    if (f.tipo_doc && !TIPOS_DOC.includes(f.tipo_doc.toUpperCase())) errores.push("tipo de documento inválido");
    vistos.add(f.documento);
    return { linea: i + 2, datos: f, errores };
  });
  return { filas };
}

// Crea los estudiantes de las filas válidas. Contraseña inicial = documento.
export function matricularMasivo(filas) {
  return transaccion((bd) => {
    let total = 0;
    filas.filter((f) => !f.errores.length).forEach((f) => {
      const curso = bd.cursos.find((c) => mismoTexto(c.nombre, f.datos.curso));
      if (!curso) return;
      const id = siguienteId(bd.estudiantes);
      crearCuenta(bd, {
        documento: f.datos.documento, rol: "estudiante", idReferencia: id,
        password: f.datos.documento.padEnd(6, "0"),
      });
      bd.estudiantes.push({
        id,
        nombre: `${f.datos.nombres} ${f.datos.apellidos}`.trim(),
        documento: f.datos.documento,
        tipoDocumento: f.datos.tipo_doc.toUpperCase(),
        fechaNacimiento: "",
        idCurso: curso.id,
        fechaMatricula: hoy(),
        acudienteNombre: f.datos.acudiente,
        acudienteCorreo: f.datos.correo,
      });
      sincronizarMatriculasEstudiante(bd, id);
      total += 1;
    });
    return total;
  });
}

/* ============================================================
   DOCENTES
   ============================================================ */
export function guardarDocente(d) {
  return transaccion((bd) => {
    const base = validarPersona(d, bd.docentes);
    const campos = {
      nombre: base.nombre,
      documento: base.documento,
      correo: base.correo,
      tipoDocumento: d.tipoDocumento || "CC",
      telefono: texto(d.telefono),
      especialidad: texto(d.especialidad),
    };
    if (d.id) {
      const doc = bd.docentes.find((x) => x.id === d.id);
      if (!doc) throw new Error("El docente no existe.");
      actualizarCuenta(bd, "docente", d.id, { documento: base.documento, password: d.password });
      Object.assign(doc, campos);
      return d.id;
    }
    const id = siguienteId(bd.docentes);
    crearCuenta(bd, { documento: base.documento, rol: "docente", idReferencia: id, password: d.password });
    bd.docentes.push({ id, ...campos });
    return id;
  });
}

export function eliminarDocente(id) {
  return transaccion((bd) => {
    if (bd.docenteAsignatura.some((a) => a.idDocente === id)) {
      throw new Error("Este docente tiene asignaturas asignadas. Reasígnalas o elimínalas primero en Académico.");
    }
    if (bd.horarios.some((h) => h.idDocente === id)) {
      throw new Error("Este docente tiene clases en el horario. Elimínalas primero en Horarios.");
    }
    bd.docentes = bd.docentes.filter((d) => d.id !== id);
    quitarCuenta(bd, "docente", id);
  });
}

/* ============================================================
   ACUDIENTES (padres de familia) y sus vínculos
   ============================================================ */
export function guardarAcudiente(d) {
  return transaccion((bd) => {
    const base = validarPersona(d, bd.acudientes);
    const campos = {
      nombre: base.nombre,
      documento: base.documento,
      correo: base.correo,
      tipoDocumento: d.tipoDocumento || "CC",
      telefono: texto(d.telefono),
    };
    if (d.id) {
      const a = bd.acudientes.find((x) => x.id === d.id);
      if (!a) throw new Error("El acudiente no existe.");
      actualizarCuenta(bd, "acudiente", d.id, { documento: base.documento, password: d.password });
      Object.assign(a, campos);
      return d.id;
    }
    const id = siguienteId(bd.acudientes);
    crearCuenta(bd, { documento: base.documento, rol: "acudiente", idReferencia: id, password: d.password });
    bd.acudientes.push({ id, ...campos });
    return id;
  });
}

export function eliminarAcudiente(id) {
  return transaccion((bd) => {
    bd.acudientes = bd.acudientes.filter((a) => a.id !== id);
    bd.acudienteEstudiante = bd.acudienteEstudiante.filter((v) => v.idAcudiente !== id);
    quitarCuenta(bd, "acudiente", id);
  });
}

export function vincularAcudiente({ idAcudiente, idEstudiante, parentesco }) {
  return transaccion((bd) => {
    const a = Number(idAcudiente);
    const e = Number(idEstudiante);
    if (!bd.acudientes.some((x) => x.id === a)) throw new Error("Selecciona un acudiente.");
    if (!bd.estudiantes.some((x) => x.id === e)) throw new Error("Selecciona un estudiante.");
    if (bd.acudienteEstudiante.some((v) => v.idAcudiente === a && v.idEstudiante === e)) {
      throw new Error("Ese estudiante ya está vinculado a este acudiente.");
    }
    bd.acudienteEstudiante.push({ idAcudiente: a, idEstudiante: e, parentesco: parentesco || "Acudiente" });
  });
}

export function desvincularAcudiente(idAcudiente, idEstudiante) {
  return transaccion((bd) => {
    bd.acudienteEstudiante = bd.acudienteEstudiante.filter(
      (v) => !(v.idAcudiente === idAcudiente && v.idEstudiante === idEstudiante)
    );
  });
}

/* ============================================================
   CURSOS · ASIGNATURAS · SALAS (catálogos)
   ============================================================ */
function guardarCatalogo(entidad, etiqueta, d, extra) {
  return transaccion((bd) => {
    const nombre = texto(d.nombre);
    if (nombre.length < 2) throw new Error(`Escribe el nombre de ${etiqueta}.`);
    if (bd[entidad].some((x) => x.id !== d.id && mismoTexto(x.nombre, nombre))) {
      throw new Error(`Ya existe ${etiqueta} con ese nombre.`);
    }
    if (d.id) {
      const item = bd[entidad].find((x) => x.id === d.id);
      if (!item) throw new Error("El registro no existe.");
      const anterior = item.nombre;
      item.nombre = nombre;
      if (extra) extra(bd, anterior, nombre);
      return d.id;
    }
    const id = siguienteId(bd[entidad]);
    bd[entidad].push({ id, nombre });
    return id;
  });
}

export const guardarCurso = (d) => guardarCatalogo("cursos", "un curso", d);
export const guardarAsignatura = (d) => guardarCatalogo("asignaturas", "una asignatura", d);
export const guardarSala = (d) =>
  guardarCatalogo("salas", "una sala", d, (bd, anterior, nuevo) => {
    // Mantiene consistentes los textos que usan el nombre de la sala
    bd.horarios.forEach((h) => { if (h.ambiente === anterior) h.ambiente = nuevo; });
    bd.novedades.forEach((n) => { if (n.sala === anterior) n.sala = nuevo; });
  });

export function eliminarCurso(id) {
  return transaccion((bd) => {
    if (bd.estudiantes.some((e) => e.idCurso === id)) throw new Error("Hay estudiantes en este curso. Cámbialos de curso primero.");
    if (bd.docenteAsignatura.some((a) => a.idCurso === id)) throw new Error("Este curso tiene asignaciones de docentes. Elimínalas primero.");
    if (bd.horarios.some((h) => h.idCurso === id)) throw new Error("Este curso tiene clases en el horario. Elimínalas primero.");
    bd.cursos = bd.cursos.filter((c) => c.id !== id);
  });
}

export function eliminarAsignatura(id) {
  return transaccion((bd) => {
    if (bd.docenteAsignatura.some((a) => a.idAsignatura === id)) throw new Error("Esta asignatura está asignada a un curso. Elimina la asignación primero.");
    if (bd.matriculas.some((m) => m.idAsignatura === id)) throw new Error("Hay estudiantes matriculados en esta asignatura.");
    if (bd.horarios.some((h) => h.idAsignatura === id)) throw new Error("Esta asignatura tiene clases en el horario.");
    bd.asignaturas = bd.asignaturas.filter((a) => a.id !== id);
  });
}

export function eliminarSala(id) {
  return transaccion((bd) => {
    const sala = bd.salas.find((s) => s.id === id);
    if (!sala) return;
    if (bd.horarios.some((h) => h.ambiente === sala.nombre)) throw new Error("Esta sala tiene clases en el horario. Cámbialas o elimínalas primero.");
    bd.salas = bd.salas.filter((s) => s.id !== id);
  });
}

/* ---------- Asignaciones: docente ⇄ asignatura ⇄ curso ---------- */
export function crearAsignacion({ idCurso, idAsignatura, idDocente }) {
  return transaccion((bd) => {
    const c = Number(idCurso), a = Number(idAsignatura), d = Number(idDocente);
    if (!bd.cursos.some((x) => x.id === c)) throw new Error("Selecciona un curso.");
    if (!bd.asignaturas.some((x) => x.id === a)) throw new Error("Selecciona una asignatura.");
    if (!bd.docentes.some((x) => x.id === d)) throw new Error("Selecciona un docente.");
    if (bd.docenteAsignatura.some((x) => x.idCurso === c && x.idAsignatura === a)) {
      throw new Error("Esa asignatura ya tiene docente en este curso. Usa Cambiar docente.");
    }
    bd.docenteAsignatura.push({ idDocente: d, idCurso: c, idAsignatura: a });
    sincronizarMatriculasCurso(bd, c);   // matricula a los estudiantes del curso
  });
}

export function cambiarDocenteAsignacion({ idCurso, idAsignatura, idDocente }) {
  return transaccion((bd) => {
    const d = Number(idDocente);
    if (!bd.docentes.some((x) => x.id === d)) throw new Error("Selecciona un docente.");
    const asig = bd.docenteAsignatura.find((x) => x.idCurso === idCurso && x.idAsignatura === idAsignatura);
    if (!asig) throw new Error("La asignación no existe.");
    asig.idDocente = d;
    bd.horarios.forEach((h) => {
      if (h.idCurso === idCurso && h.idAsignatura === idAsignatura) h.idDocente = d;
    });
  });
}

export function eliminarAsignacion(idCurso, idAsignatura) {
  return transaccion((bd) => {
    bd.docenteAsignatura = bd.docenteAsignatura.filter(
      (x) => !(x.idCurso === idCurso && x.idAsignatura === idAsignatura)
    );
    const horarios = bd.horarios.filter((h) => h.idCurso === idCurso && h.idAsignatura === idAsignatura).length;
    bd.horarios = bd.horarios.filter((h) => !(h.idCurso === idCurso && h.idAsignatura === idAsignatura));
    const matriculas = quitarMatriculas(bd, (m) => m.idCurso === idCurso && m.idAsignatura === idAsignatura);
    return { horarios, matriculas };
  });
}

/* ============================================================
   NOTAS
   ============================================================ */
export function guardarNotaCoordinador({ idMatricula, periodo, calificacion, observacion = "" }) {
  return transaccion((bd) => {
    const idM = Number(idMatricula);
    const p = Number(periodo);
    const valor = Number(calificacion);
    if (!PERIODOS.includes(p)) throw new Error("El período debe ser 1, 2, 3 o 4.");
    if (calificacion === "" || !Number.isFinite(valor) || valor < 0 || valor > 5) {
      throw new Error("La calificación debe estar entre 0.0 y 5.0.");
    }
    const mat = bd.matriculas.find((m) => m.id === idM);
    if (!mat) throw new Error("La matrícula no existe.");

    const asignacion = bd.docenteAsignatura.find(
      (a) => a.idCurso === mat.idCurso && a.idAsignatura === mat.idAsignatura
    );
    const existente = bd.notas.find((n) => n.idMatricula === idM && Number(n.periodo) === p);
    const registro = {
      id: existente ? existente.id : siguienteId(bd.notas),
      idMatricula: idM,
      idDocente: asignacion?.idDocente ?? existente?.idDocente ?? null,
      periodo: p,
      calificacion: Math.round(valor * 10) / 10,
      observacion: texto(observacion),
      fechaRegistro: hoy(),
    };
    if (existente) Object.assign(existente, registro);
    else bd.notas.push(registro);
    return registro;
  });
}

export function eliminarNota(id) {
  return transaccion((bd) => {
    bd.notas = bd.notas.filter((n) => n.id !== id);
  });
}

/* ============================================================
   HORARIOS (con detección de cruces)
   ============================================================ */
export function guardarHorario({ id, idCurso, idAsignatura, dia, hora, ambiente }) {
  return transaccion((bd) => {
    const c = Number(idCurso), a = Number(idAsignatura);
    if (!DIAS.includes(dia)) throw new Error("Selecciona el día.");
    if (!HORAS.includes(hora)) throw new Error("Selecciona la hora.");
    if (!bd.salas.some((s) => s.nombre === ambiente)) throw new Error("Selecciona una sala.");

    const asignacion = bd.docenteAsignatura.find((x) => x.idCurso === c && x.idAsignatura === a);
    if (!asignacion) {
      throw new Error("Esa asignatura no tiene docente asignado en ese curso. Créala en Académico → Asignaciones.");
    }

    const choque = bd.horarios.filter((h) => h.id !== id && h.dia === dia && h.hora === hora);
    if (choque.some((h) => h.idCurso === c)) throw new Error("Ese curso ya tiene una clase en ese día y hora.");
    if (choque.some((h) => h.idDocente === asignacion.idDocente)) throw new Error("Ese docente ya tiene una clase en ese día y hora.");
    if (choque.some((h) => h.ambiente === ambiente)) throw new Error("Esa sala ya está ocupada en ese día y hora.");

    const registro = { idDocente: asignacion.idDocente, idCurso: c, idAsignatura: a, dia, hora, ambiente };
    if (id) {
      const h = bd.horarios.find((x) => x.id === id);
      if (!h) throw new Error("La clase no existe.");
      Object.assign(h, registro);
      return id;
    }
    const nuevo = siguienteId(bd.horarios);
    bd.horarios.push({ id: nuevo, ...registro });
    return nuevo;
  });
}

export function eliminarHorario(id) {
  return transaccion((bd) => {
    bd.horarios = bd.horarios.filter((h) => h.id !== id);
  });
}

/* ============================================================
   REPORTES DE SALAS Y SEGUIMIENTO DE NOVEDADES
   (los reportes son los que crean los docentes en "Reportar")
   ============================================================ */
export function estadoSeguimiento(reporte) {
  if (reporte.estado !== "Con novedad") return null;
  return reporte.seguimiento?.estado || "Pendiente";
}

export function guardarReporte({ id, sala, estado, descripcion }) {
  return transaccion((bd) => {
    const desc = texto(descripcion);
    if (!bd.salas.some((s) => s.nombre === sala)) throw new Error("Selecciona una sala.");
    if (!["Bueno", "Con novedad"].includes(estado)) throw new Error("Selecciona el estado.");
    if (desc.length < 10) throw new Error("La descripción debe tener al menos 10 caracteres.");

    if (id) {
      const r = bd.novedades.find((x) => x.id === id);
      if (!r) throw new Error("El reporte no existe.");
      Object.assign(r, { sala, estado, descripcion: desc });
      if (estado === "Bueno") delete r.seguimiento;
      return id;
    }
    const nuevo = {
      id: Date.now(),
      idDocente: null,
      reportadoPor: "Coordinación",
      sala,
      estado,
      elementos: {},
      descripcion: desc,
      foto: null,
      fecha: new Date().toISOString(),
    };
    if (estado === "Con novedad") nuevo.seguimiento = { estado: "Pendiente", nota: "", actualizado: hoy() };
    bd.novedades.unshift(nuevo);
    return nuevo.id;
  });
}

export function eliminarReporte(id) {
  return transaccion((bd) => {
    bd.novedades = bd.novedades.filter((r) => r.id !== id);
  });
}

export function actualizarSeguimiento(id, { estado, nota }) {
  return transaccion((bd) => {
    if (!ESTADOS_SEGUIMIENTO.includes(estado)) throw new Error("Selecciona el estado de la novedad.");
    const r = bd.novedades.find((x) => x.id === id);
    if (!r) throw new Error("El reporte no existe.");
    if (r.estado !== "Con novedad") throw new Error("Solo los reportes con novedad tienen seguimiento.");
    if (estado !== "Pendiente" && texto(nota).length < 3) {
      throw new Error("Indica qué se hizo o qué falta en el seguimiento.");
    }
    r.seguimiento = { estado, nota: texto(nota), actualizado: hoy() };
  });
}

/* ============================================================
   COMUNICADOS
   ============================================================ */
export function guardarComunicado({ id, titulo, texto: cuerpo, fecha, nuevo }) {
  return transaccion((bd) => {
    const t = texto(titulo);
    const c = texto(cuerpo);
    if (t.length < 3) throw new Error("Escribe un título (mínimo 3 caracteres).");
    if (c.length < 5) throw new Error("Escribe el contenido del comunicado.");
    const registro = { titulo: t, texto: c, fecha: fecha || hoy(), nuevo: Boolean(nuevo) };
    if (id) {
      const x = bd.comunicados.find((k) => k.id === id);
      if (!x) throw new Error("El comunicado no existe.");
      Object.assign(x, registro);
      return id;
    }
    const idNuevo = siguienteId(bd.comunicados);
    bd.comunicados.unshift({ id: idNuevo, ...registro });
    return idNuevo;
  });
}

export function eliminarComunicado(id) {
  return transaccion((bd) => {
    bd.comunicados = bd.comunicados.filter((c) => c.id !== id);
  });
}

/* ============================================================
   USUARIOS Y ACCESOS (cuentas de ingreso + coordinadores)
   ============================================================ */
export function nombreDeUsuario(bd, u) {
  const mapa = {
    estudiante: bd.estudiantes,
    docente: bd.docentes,
    acudiente: bd.acudientes,
    coordinador: bd.coordinadores,
  };
  return (mapa[u.rol] || []).find((x) => x.id === u.idReferencia)?.nombre || "Sin persona asociada";
}

export function cambiarPassword(idUsuario, password) {
  return transaccion((bd) => {
    validarPassword(password);
    const u = bd.usuarios.find((x) => x.id === idUsuario);
    if (!u) throw new Error("La cuenta no existe.");
    u.password = texto(password);
  });
}

export function alternarCuenta(idUsuario, idUsuarioActual) {
  return transaccion((bd) => {
    const u = bd.usuarios.find((x) => x.id === idUsuario);
    if (!u) throw new Error("La cuenta no existe.");
    if (u.id === idUsuarioActual) throw new Error("No puedes desactivar tu propia cuenta.");
    if (u.rol === "coordinador" && u.activo !== false) {
      const otros = bd.usuarios.filter((x) => x.rol === "coordinador" && x.id !== u.id && x.activo !== false);
      if (!otros.length) throw new Error("Debe quedar al menos un coordinador activo.");
    }
    u.activo = u.activo === false;
    return u.activo;
  });
}

export function guardarCoordinador(d) {
  return transaccion((bd) => {
    const base = validarPersona(d, bd.coordinadores);
    if (d.id) {
      const c = bd.coordinadores.find((x) => x.id === d.id);
      if (!c) throw new Error("El coordinador no existe.");
      actualizarCuenta(bd, "coordinador", d.id, { documento: base.documento, password: d.password });
      Object.assign(c, base);
      return d.id;
    }
    const id = siguienteId(bd.coordinadores);
    crearCuenta(bd, { documento: base.documento, rol: "coordinador", idReferencia: id, password: d.password });
    bd.coordinadores.push({ id, ...base });
    return id;
  });
}

export function eliminarCoordinador(id, idUsuarioActual) {
  return transaccion((bd) => {
    const cuenta = bd.usuarios.find((u) => u.rol === "coordinador" && u.idReferencia === id);
    if (cuenta?.id === idUsuarioActual) throw new Error("No puedes eliminar tu propia cuenta.");
    if (bd.coordinadores.length <= 1) throw new Error("Debe existir al menos un coordinador.");
    bd.coordinadores = bd.coordinadores.filter((c) => c.id !== id);
    quitarCuenta(bd, "coordinador", id);
  });
}