
import {
  obtenerBaseDatos,
  actualizarEntidad
} from "./dbService";

import { obtenerUsuarioActual } from "./authService";

// Consultar las notas de una matrícula
export function obtenerNotasPorMatricula(idMatricula) {
  const bd = obtenerBaseDatos();

  return bd.notas.filter(
    (nota) => nota.idMatricula === Number(idMatricula)
  );
}

// Consultar las notas de un estudiante
export function obtenerNotasEstudiante(idEstudiante) {
  const bd = obtenerBaseDatos();

  const matriculas = bd.matriculas.filter(
    (m) => m.idEstudiante === Number(idEstudiante)
  );

  return matriculas.map((matricula) => {
    const asignatura = bd.asignaturas.find(
      (a) => a.id === matricula.idAsignatura
    );

    const notas = bd.notas.filter(
      (n) => n.idMatricula === matricula.id
    );

    return {
      idMatricula: matricula.id,
      asignatura: asignatura?.nombre ?? "Sin asignatura",
      notas
    };
  });
}

// Consultar las notas del estudiante autenticado
export function obtenerMisNotasEstudiante() {
  const usuario = obtenerUsuarioActual();

  if (!usuario || usuario.rol !== "estudiante") {
    throw new Error("No tienes permiso para consultar estas notas");
  }

  return obtenerNotasEstudiante(usuario.idReferencia);
}

// Consultar las notas de un estudiante vinculado al acudiente
export function obtenerNotasAcudiente(idEstudiante) {
  const usuario = obtenerUsuarioActual();

  if (!usuario || usuario.rol !== "acudiente") {
    throw new Error("No tienes permiso para consultar estas notas");
  }

  const bd = obtenerBaseDatos();

  const vinculo = bd.acudienteEstudiante.some(
    (relacion) =>
      relacion.idAcudiente === usuario.idReferencia &&
      relacion.idEstudiante === Number(idEstudiante)
  );

  if (!vinculo) {
    throw new Error("Este estudiante no está vinculado a tu cuenta");
  }

  return obtenerNotasEstudiante(idEstudiante);
}

// Consultar los estudiantes de un curso y asignatura
export function obtenerEstudiantesParaCalificar(idCurso, idAsignatura) {
  const usuario = obtenerUsuarioActual();

  if (!usuario || usuario.rol !== "docente") {
    throw new Error("Solo un docente puede consultar esta información");
  }

  const bd = obtenerBaseDatos();

  const asignacion = bd.docenteAsignatura.some(
    (d) =>
      d.idDocente === usuario.idReferencia &&
      d.idCurso === Number(idCurso) &&
      d.idAsignatura === Number(idAsignatura)
  );

  if (!asignacion) {
    throw new Error("No tienes asignada esta asignatura y curso");
  }

  return bd.matriculas
    .filter(
      (m) =>
        m.idCurso === Number(idCurso) &&
        m.idAsignatura === Number(idAsignatura)
    )
    .map((matricula) => {
      const estudiante = bd.estudiantes.find(
        (e) => e.id === matricula.idEstudiante
      );

      return {
        idMatricula: matricula.id,
        idEstudiante: estudiante.id,
        nombre: estudiante.nombre,
        documento: estudiante.documento,
        notas: obtenerNotasPorMatricula(matricula.id)
      };
    });
}

// Registrar o modificar una nota
export function guardarNota({
  idMatricula,
  periodo,
  calificacion,
  observacion = ""
}) {
  const usuario = obtenerUsuarioActual();

  if (!usuario || usuario.rol !== "docente") {
    throw new Error("Solo un docente puede registrar notas");
  }

  const matriculaId = Number(idMatricula);
  const numeroPeriodo = Number(periodo);
  const valor = Number(calificacion);

  if (![1, 2, 3, 4].includes(numeroPeriodo)) {
    throw new Error("El período debe ser 1, 2, 3 o 4");
  }

  if (!Number.isFinite(valor) || valor < 0 || valor > 5) {
    throw new Error("La calificación debe estar entre 0 y 5");
  }

  const bd = obtenerBaseDatos();

  const matricula = bd.matriculas.find(
    (m) => m.id === matriculaId
  );

  if (!matricula) {
    throw new Error("La matrícula no existe");
  }

  const asignacion = bd.docenteAsignatura.some(
    (d) =>
      d.idDocente === usuario.idReferencia &&
      d.idCurso === matricula.idCurso &&
      d.idAsignatura === matricula.idAsignatura
  );

  if (!asignacion) {
    throw new Error("No tienes permiso para calificar esta matrícula");
  }

  const notas = [...bd.notas];

  const indice = notas.findIndex(
    (n) =>
      n.idMatricula === matriculaId &&
      n.periodo === numeroPeriodo
  );

  const registro = {
    id: indice >= 0
      ? notas[indice].id
      : Math.max(0, ...notas.map((n) => n.id)) + 1,
    idMatricula: matriculaId,
    idDocente: usuario.idReferencia,
    periodo: numeroPeriodo,
    calificacion: valor,
    observacion,
    fechaRegistro: new Date().toISOString().slice(0, 10)
  };

  if (indice >= 0) {
    notas[indice] = registro;
  } else {
    notas.push(registro);
  }

  actualizarEntidad("notas", notas);

  return registro;
}

// Calcular el promedio de las notas registradas
export function calcularPromedio(notas) {
  if (!notas.length) {
    return 0;
  }

  const suma = notas.reduce(
    (total, nota) => total + Number(nota.calificacion),
    0
  );

  return Number((suma / notas.length).toFixed(2));
}
