import { ErrorHttp } from "./errores.js";

/* Entidades (tablas) de la base de datos */
export const ENTIDADES = [
  "usuarios", "docentes", "estudiantes", "acudientes", "acudienteEstudiante",
  "coordinadores", "salas", "cursos", "asignaturas", "matriculas",
  "docenteAsignatura", "notas", "horarios", "comunicados", "asistencias",
  "reservas", "equipos", "novedades", "mantenimientos", "comunicadosLeidos",
];

const ROLES = ["docente", "estudiante", "acudiente", "coordinador"];

/* Qué entidades puede modificar cada rol */
const ESCRITURA = {
  coordinador: ENTIDADES,
  docente: ["notas", "novedades"],
  acudiente: ["comunicadosLeidos"],
  estudiante: [],
};

/* Entidades donde cada rol solo puede tocar registros propios (campo dueño) */
const DUENO = {
  docente: { notas: "idDocente", novedades: "idDocente" },
  acudiente: { comunicadosLeidos: "idAcudiente" },
};

export const puedeEscribir = (rol, entidad) =>
  (ESCRITURA[rol] || []).includes(entidad);

const clave = (entidad, fila) =>
  entidad === "comunicadosLeidos"
    ? `${fila.idAcudiente}:${fila.idComunicado}`
    : String(fila.id);

export function validarFormato(filas) {
  if (!Array.isArray(filas) || filas.length > 50000) {
    throw new ErrorHttp(400, "Los datos deben ser una lista válida.");
  }
  if (filas.some((f) => f === null || typeof f !== "object" || Array.isArray(f))) {
    throw new ErrorHttp(400, "Cada registro debe ser un objeto.");
  }
}

/* Un docente solo puede crear/editar/borrar sus propias notas y reportes;
   un acudiente solo sus propios comunicados leídos. */
export function validarRegistrosPropios(entidad, anteriores, nuevos, rol, idReferencia) {
  const campo = DUENO[rol]?.[entidad];
  if (!campo) return;

  const antes = new Map(anteriores.map((f) => [clave(entidad, f), f]));
  const despues = new Map(nuevos.map((f) => [clave(entidad, f), f]));

  if (despues.size !== nuevos.length) {
    throw new ErrorHttp(400, "Hay registros duplicados.");
  }

  for (const k of new Set([...antes.keys(), ...despues.keys()])) {
    const a = antes.get(k);
    const d = despues.get(k);

    if (a && d && JSON.stringify(a) === JSON.stringify(d)) continue;

    if ((a && a[campo] !== idReferencia) || (d && d[campo] !== idReferencia)) {
      throw new ErrorHttp(403, "Solo puedes modificar tus propios registros.");
    }
  }
}

/* Cuentas: las contraseñas llegan en texto plano solo cuando se crean o se
   cambian; aquí se convierten a hash. Las demás conservan su hash anterior. */
export async function fusionarUsuarios(existentes, entrantes, hashPassword) {
  const porId = new Map(existentes.map((u) => [u.id, u]));
  const resultado = [];

  for (const u of entrantes) {
    if (!Number.isInteger(u.id) || typeof u.documento !== "string" || !ROLES.includes(u.rol)) {
      throw new ErrorHttp(400, "Hay una cuenta con datos inválidos.");
    }

    const { password, passwordHash: _descartado, ...resto } = u;
    let passwordHash = porId.get(u.id)?.passwordHash;

    if (typeof password === "string" && password !== "") {
      if (password.length < 6) {
        throw new ErrorHttp(400, "La contraseña debe tener al menos 6 caracteres.");
      }
      passwordHash = await hashPassword(password);
    }

    if (!passwordHash) {
      throw new ErrorHttp(400, `La cuenta ${u.documento} no tiene contraseña.`);
    }

    resultado.push({ ...resto, passwordHash });
  }

  if (!resultado.some((u) => u.rol === "coordinador" && u.activo !== false)) {
    throw new ErrorHttp(400, "Debe quedar al menos un coordinador activo.");
  }

  return resultado;
}

/* Nunca se envían hashes ni contraseñas al navegador */
export const sinSecretos = (usuarios) =>
  usuarios.map(({ password: _p, passwordHash: _h, ...resto }) => resto);
