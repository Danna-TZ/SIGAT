// Súbela cada vez que cambies la estructura o los datos iniciales:
// el navegador reiniciará la base de datos simulada una sola vez.
export const VERSION_BD = 2;

export const datosIniciales = {

  usuarios: [
  {
    id: 1,
    usuario: "docente",
    documento: "1020304050",
    password: "123456",
    rol: "docente",
    idReferencia: 1
  },
  {
    id: 2,
    usuario: "estudiante",
    documento: "1001001001",
    password: "123456",
    rol: "estudiante",
    idReferencia: 1
  },
  {
    id: 3,
    usuario: "acudiente",
    documento: "5005005001",
    password: "123456",
    rol: "acudiente",
    idReferencia: 1
  },
  {
    id: 4,
    usuario: "coordinador",
    documento: "9009009001",
    password: "123456",
    rol: "coordinador",
    idReferencia: 1
  }
],

  docentes: [
    {
      id: 1,
      nombre: "Laura Patricia Gómez",
      documento: "1020304050",
      correo: "laura@sigat.test"
    },
    {
      id: 2,
      nombre: "Carlos Ospina",
      documento: "1020304051",
      correo: "carlos@sigat.test"
    },
    {
      id: 3,
      nombre: "Marta Ríos",
      documento: "1020304052",
      correo: "marta@sigat.test"
    },
    {
      id: 4,
      nombre: "Jorge Herrera",
      documento: "1020304053",
      correo: "jorge@sigat.test"
    }
  ],

  estudiantes: [
    {
      id: 1,
      nombre: "Valeria Ríos Mendoza",
      documento: "1001001001",
      idCurso: 1
    },
    {
      id: 2,
      nombre: "Alejandro Martínez",
      documento: "1001001002",
      idCurso: 1
    },
    {
      id: 3,
      nombre: "Camila Torres",
      documento: "1001001003",
      idCurso: 2
    }
  ],

  acudientes: [
    {
      id: 1,
      nombre: "Sandra Milena Mendoza",
      documento: "5005005001",
      correo: "sandra@sigat.test"
    }
  ],

  acudienteEstudiante: [
    {
      idAcudiente: 1,
      idEstudiante: 1,
      parentesco: "Madre"
    }
  ],

  cursos: [
    {
      id: 1,
      nombre: "10°A"
    },
    {
      id: 2,
      nombre: "11°A"
    }
  ],

  asignaturas: [
    {
      id: 1,
      nombre: "Bases de Datos"
    },
    {
      id: 2,
      nombre: "Programación"
    },
    {
      id: 3,
      nombre: "Redes"
    },
    {
      id: 4,
      nombre: "Matemáticas"
    },
    {
      id: 5,
      nombre: "Inglés"
    }
  ],

  matriculas: [
    {
      id: 1,
      idEstudiante: 1,
      idAsignatura: 1,
      idCurso: 1
    },
    {
      id: 2,
      idEstudiante: 2,
      idAsignatura: 1,
      idCurso: 1
    },
    {
      id: 3,
      idEstudiante: 3,
      idAsignatura: 2,
      idCurso: 2
    },
    { id: 4, idEstudiante: 1, idAsignatura: 3, idCurso: 1 },
    { id: 5, idEstudiante: 1, idAsignatura: 4, idCurso: 1 },
    { id: 6, idEstudiante: 1, idAsignatura: 5, idCurso: 1 }
  ],

  docenteAsignatura: [
    {
      idDocente: 1,
      idCurso: 1,
      idAsignatura: 1
    },
    {
      idDocente: 1,
      idCurso: 2,
      idAsignatura: 2
    },
    { idDocente: 2, idCurso: 1, idAsignatura: 3 },
    { idDocente: 3, idCurso: 1, idAsignatura: 4 },
    { idDocente: 4, idCurso: 1, idAsignatura: 5 }
  ],

  notas: [
    {
      id: 1,
      idMatricula: 1,
      idDocente: 1,
      periodo: 1,
      calificacion: 4.3,
      observacion: "Buen desempeño"
    },
    {
      id: 2,
      idMatricula: 1,
      idDocente: 1,
      periodo: 2,
      calificacion: 4.4,
      observacion: "Excelente participación"
    },
    {
      id: 3,
      idMatricula: 1,
      idDocente: 1,
      periodo: 3,
      calificacion: 4.5,
      observacion: "Buen trabajo"
    },
    {
      id: 4,
      idMatricula: 1,
      idDocente: 1,
      periodo: 4,
      calificacion: 4.7,
      observacion: "Excelente desempeño"
    },
    {
      id: 5,
      idMatricula: 2,
      idDocente: 1,
      periodo: 1,
      calificacion: 3.8,
      observacion: "Debe reforzar algunos temas"
    },

    // Redes (matrícula 4, docente 2)
    { id: 6,  idMatricula: 4, idDocente: 2, periodo: 1, calificacion: 3.8, observacion: "" },
    { id: 7,  idMatricula: 4, idDocente: 2, periodo: 2, calificacion: 4.0, observacion: "" },
    { id: 8,  idMatricula: 4, idDocente: 2, periodo: 3, calificacion: 4.3, observacion: "" },
    { id: 9,  idMatricula: 4, idDocente: 2, periodo: 4, calificacion: 4.5, observacion: "" },

    // Matemáticas (matrícula 5, docente 3)
    { id: 10, idMatricula: 5, idDocente: 3, periodo: 1, calificacion: 4.9, observacion: "" },
    { id: 11, idMatricula: 5, idDocente: 3, periodo: 2, calificacion: 4.7, observacion: "" },
    { id: 12, idMatricula: 5, idDocente: 3, periodo: 3, calificacion: 5.0, observacion: "" },
    { id: 13, idMatricula: 5, idDocente: 3, periodo: 4, calificacion: 4.8, observacion: "" },

    // Inglés (matrícula 6, docente 4)
    { id: 14, idMatricula: 6, idDocente: 4, periodo: 1, calificacion: 4.3, observacion: "" },
    { id: 15, idMatricula: 6, idDocente: 4, periodo: 2, calificacion: 4.5, observacion: "" },
    { id: 16, idMatricula: 6, idDocente: 4, periodo: 3, calificacion: 4.6, observacion: "" },
    { id: 17, idMatricula: 6, idDocente: 4, periodo: 4, calificacion: 4.7, observacion: "" }
  ],

  // Horario semanal del docente (una franja = 1 hora)
  horarios: [
    { id: 1, idDocente: 1, idCurso: 1, idAsignatura: 1, dia: "Lunes",     hora: "07:00", ambiente: "Laboratorio 305" },
    { id: 2, idDocente: 1, idCurso: 2, idAsignatura: 2, dia: "Lunes",     hora: "09:00", ambiente: "Aula 201" },
    { id: 3, idDocente: 1, idCurso: 1, idAsignatura: 1, dia: "Martes",    hora: "08:00", ambiente: "Laboratorio 305" },
    { id: 4, idDocente: 1, idCurso: 2, idAsignatura: 2, dia: "Miércoles", hora: "10:00", ambiente: "Sala A" },
    { id: 5, idDocente: 1, idCurso: 1, idAsignatura: 1, dia: "Jueves",    hora: "07:00", ambiente: "Laboratorio 305" },
    { id: 6, idDocente: 1, idCurso: 2, idAsignatura: 2, dia: "Viernes",   hora: "09:00", ambiente: "Aula 201" },

    // Clases de 10°A con otros docentes
    { id: 7,  idDocente: 2, idCurso: 1, idAsignatura: 3, dia: "Martes",    hora: "10:00", ambiente: "Laboratorio 305" },
    { id: 8,  idDocente: 3, idCurso: 1, idAsignatura: 4, dia: "Miércoles", hora: "08:00", ambiente: "Aula 102" },
    { id: 9,  idDocente: 4, idCurso: 1, idAsignatura: 5, dia: "Jueves",    hora: "10:00", ambiente: "Aula 103" },
    { id: 10, idDocente: 3, idCurso: 1, idAsignatura: 4, dia: "Viernes",   hora: "07:00", ambiente: "Aula 102" },
    { id: 11, idDocente: 2, idCurso: 1, idAsignatura: 3, dia: "Viernes",   hora: "11:00", ambiente: "Laboratorio 305" }
  ],

  comunicados: [
    { id: 1, titulo: "Entrega de boletines", texto: "Los boletines del cuarto período se entregan el viernes.", fecha: "2026-11-27", nuevo: true },
    { id: 2, titulo: "Jornada deportiva", texto: "El martes la jornada de la tarde será deportiva.", fecha: "2026-11-26", nuevo: true },
    { id: 3, titulo: "Cambio de aula", texto: "La clase de Redes pasa al laboratorio 2.", fecha: "2026-11-25", nuevo: true }
  ],

  asistencias: [
    { idEstudiante: 1, porcentaje: 95 },
    { idEstudiante: 2, porcentaje: 92 },
    { idEstudiante: 3, porcentaje: 97 }
  ],

  reservas: [],
  equipos: [],
  novedades: [],
  mantenimientos: []
};