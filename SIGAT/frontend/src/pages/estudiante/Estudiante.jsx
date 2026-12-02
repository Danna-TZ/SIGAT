import { useNavigate } from "react-router-dom";
import useSeccion from "../../hooks/useSeccion";
import {
  House,
  Star,
  CalendarDays,
  Bell,
  LogOut,
  LayoutGrid,
  BookOpen,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { obtenerBaseDatos } from "../../services/dbService";
import "./estudiante.css";

const SECCIONES = [
  { id: "inicio", label: "Inicio", Icono: House },
  { id: "notas", label: "Notas", Icono: Star },
  { id: "horario", label: "Horario", Icono: CalendarDays },
  { id: "comunicados", label: "Comunicados", Icono: Bell },
];

const PERIODOS = [1, 2, 3, 4];
const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"];
const HORAS = Array.from({ length: 12 }, (_, i) => `${String(i + 7).padStart(2, "0")}:00`);

// [color del borde, color de fondo] — según la asignatura
const PALETA = [
  ["#2f6fd6", "#e8effc"],
  ["#e08a1e", "#fdf0dc"],
  ["#3a9b2e", "#e6f5df"],
  ["#d6336c", "#fbe3ec"],
  ["#8e44ad", "#f1e4f6"],
  ["#17a2b8", "#dff4f7"],
];

/* ---------- Utilidades ---------- */
const promedio = (valores) =>
  valores.length ? valores.reduce((a, b) => a + b, 0) / valores.length : null;
const fmt = (n) => (n === null || n === undefined ? "—" : n.toFixed(1));
const esBaja = (n) => n !== null && n < 4;
const etiqueta = (n) =>
  n === null ? "Sin notas" : n >= 4.5 ? "Excelente" : n >= 4 ? "Bueno" : n >= 3 ? "Aceptable" : "Bajo";

function Nota({ valor }) {
  if (valor === null || valor === undefined) {
    return <span className="sin-nota">—</span>;
  }
  return <span className={`nota${esBaja(valor) ? " baja" : ""}`}>{fmt(valor)}</span>;
}

function Clase({ clase }) {
  return (
    <div className="clase" style={{ "--c": clase.color[0], "--bg": clase.color[1] }}>
      <strong>{clase.materia}</strong>
      <span>{clase.docente}</span>
      <span>{clase.ambiente}</span>
    </div>
  );
}

export default function Estudiante() {
  const [seccion, setSeccion] = useSeccion(
    "/estudiante",
    SECCIONES.map((s) => s.id),
    "inicio"
  );
  const { usuario, cerrarSesion } = useAuth();
  const navigate = useNavigate();

  const bd = obtenerBaseDatos();
  const idEstudiante = usuario?.idReferencia;

  const estudiante = (bd.estudiantes || []).find((e) => e.id === idEstudiante);
  const curso = (bd.cursos || []).find((c) => c.id === estudiante?.idCurso);

  const nombreCompleto = estudiante?.nombre || "Estudiante";
  const partes = nombreCompleto.split(" ").filter(Boolean);
  const nombrePila = partes[0] || "Estudiante";
  const iniciales = partes.slice(0, 2).map((p) => p[0]).join("").toUpperCase();

  /* ----- Materias y notas del estudiante ----- */
  const materias = (bd.matriculas || [])
    .filter((m) => m.idEstudiante === idEstudiante)
    .map((m) => {
      const asignatura = (bd.asignaturas || []).find((a) => a.id === m.idAsignatura);
      const notasMateria = (bd.notas || []).filter((n) => n.idMatricula === m.id);
      const notas = PERIODOS.map((p) => {
        const nota = notasMateria.find((n) => Number(n.periodo) === p);
        return nota ? Number(nota.calificacion) : null;
      });
      return {
        id: m.id,
        nombre: asignatura?.nombre || "Asignatura",
        notas,
        promedio: promedio(notas.filter((n) => n !== null)),
      };
    });

  const porPeriodo = PERIODOS.map((_, i) =>
    promedio(materias.map((m) => m.notas[i]).filter((n) => n !== null))
  );
  const general = promedio(porPeriodo.filter((n) => n !== null));
  const periodoActual =
    porPeriodo.reduce((ultimo, valor, i) => (valor !== null ? i + 1 : ultimo), 0) || 1;

  /* ----- Horario del curso del estudiante ----- */
  const clases = {};
  (bd.horarios || [])
    .filter((h) => h.idCurso === estudiante?.idCurso)
    .forEach((h) => {
      const asignatura = (bd.asignaturas || []).find((a) => a.id === h.idAsignatura);
      const docente = (bd.docentes || []).find((d) => d.id === h.idDocente);
      clases[`${h.dia}-${h.hora}`] = {
        materia: asignatura?.nombre || "Asignatura",
        docente: docente?.nombre || "Docente por asignar",
        ambiente: h.ambiente,
        color: PALETA[(Number(h.idAsignatura) || 0) % PALETA.length],
      };
    });
  const hayHorario = Object.keys(clases).length > 0;

  /* ----- Comunicados y asistencia ----- */
  const comunicados = bd.comunicados || [];
  const nuevos = comunicados.filter((c) => c.nuevo).length;
  const asistencia = (bd.asistencias || []).find((a) => a.idEstudiante === idEstudiante);

  const fechaHoy = (() => {
    const f = new Date().toLocaleDateString("es-CO", {
      weekday: "long", day: "numeric", month: "long", year: "numeric",
    });
    return f.charAt(0).toUpperCase() + f.slice(1);
  })();

  function irA(id) {
    setSeccion(id);
    window.scrollTo(0, 0);
  }

  function salir() {
    if (!window.confirm("¿Deseas cerrar sesión?")) return;
    cerrarSesion();
    navigate("/login", { replace: true });
  }

  return (
    <div className="estudiante-page">
      <header>
        <nav className="sigat-nav" aria-label="Principal">
          <div className="brand">
            <span className="logo-box" aria-hidden="true">
              <LayoutGrid size={18} />
            </span>
            <div>
              <strong>SIGAT</strong>
              <span className="rol-badge">ESTUDIANTE</span>
            </div>
          </div>

          <ul className="topnav">
            {SECCIONES.map(({ id, label, Icono }) => (
              <li key={id}>
                <button
                  type="button"
                  className={seccion === id ? "activo" : ""}
                  aria-current={seccion === id ? "page" : undefined}
                  onClick={() => irA(id)}
                >
                  <Icono size={16} />
                  {label}
                </button>
              </li>
            ))}
          </ul>

          <div className="user">
            <span className="hello">
              Hola, <strong>{nombrePila}</strong>
            </span>
            <span className="avatar-sm" aria-hidden="true">{iniciales}</span>
            <button type="button" className="btn-salir" onClick={salir}>
              <LogOut size={14} />
              Salir
            </button>
          </div>
        </nav>
      </header>

      <main className="contenedor">
        {/* ---------- INICIO ---------- */}
        {seccion === "inicio" && (
          <section aria-labelledby="tInicio">
            <h1 id="tInicio" className="titulo">Bienvenido/a, {nombrePila}</h1>
            <p className="subtitulo">Portal del estudiante — {fechaHoy}</p>

            <div className="hero-card">
              <div className="hero-left">
                <span className="avatar-lg" aria-hidden="true">{iniciales}</span>
                <div>
                  <h2>{nombreCompleto}</h2>
                  <p>
                    Curso: {curso?.nombre || "Sin curso"} · Doc: {estudiante?.documento || "—"}
                  </p>
                </div>
              </div>
              <div className="hero-right">
                <small>Promedio general</small>
                <div className="hero-prom">{fmt(general)}</div>
              </div>
            </div>

            <div className="grid-4">
              {porPeriodo.map((valor, i) => (
                <div className="card-periodo" key={i}>
                  <small>Período {i + 1}</small>
                  <div className={`valor${esBaja(valor) ? " baja" : ""}`}>{fmt(valor)}</div>
                  <div
                    className="progress"
                    role="progressbar"
                    aria-label={`Período ${i + 1}`}
                    aria-valuenow={valor ?? 0}
                    aria-valuemin={0}
                    aria-valuemax={5}
                  >
                    <div
                      className={`progress-bar${esBaja(valor) ? " baja" : ""}`}
                      style={{ width: `${((valor ?? 0) / 5) * 100}%` }}
                    />
                  </div>
                  <span className="estado">{etiqueta(valor)}</span>
                </div>
              ))}
            </div>

            <div className="grid-2">
              <button type="button" className="acceso" onClick={() => irA("notas")}>
                <span className="ico"><BookOpen size={18} /></span>
                <span>
                  <strong>Ver notas completas</strong>
                  <small>Detalle por período y materia</small>
                </span>
                <ChevronRight size={18} className="flecha" />
              </button>

              <button type="button" className="acceso" onClick={() => irA("horario")}>
                <span className="ico"><CalendarDays size={18} /></span>
                <span>
                  <strong>Ver horario</strong>
                  <small>Clases de la semana</small>
                </span>
                <ChevronRight size={18} className="flecha" />
              </button>

              <button type="button" className="acceso" onClick={() => irA("comunicados")}>
                <span className="ico"><Bell size={18} /></span>
                <span>
                  <strong>Comunicados</strong>
                  <small>
                    {nuevos === 1 ? "1 mensaje nuevo" : `${nuevos} mensajes nuevos`}
                  </small>
                </span>
                <ChevronRight size={18} className="flecha" />
              </button>

              <div className="acceso">
                <span className="ico"><CheckCircle2 size={18} /></span>
                <span>
                  <strong>Asistencia</strong>
                  <small>
                    {asistencia ? `${asistencia.porcentaje}% de asistencia` : "Sin registro"}
                  </small>
                </span>
              </div>
            </div>
          </section>
        )}

        {/* ---------- NOTAS ---------- */}
        {seccion === "notas" && (
          <section aria-labelledby="tNotas">
            <div className="fila-titulo">
              <button type="button" className="volver" onClick={() => irA("inicio")}>
                <ChevronLeft size={16} /> Volver
              </button>
              <h1 id="tNotas" className="titulo">Mis notas</h1>
            </div>

            <div className="grid-4" style={{ marginTop: 0 }}>
              {[
                ["Promedio", fmt(general)],
                ["Estado", general === null ? "—" : general >= 3 ? "Aprobado" : "Reprobado"],
                ["Curso", curso?.nombre || "—"],
                ["Período actual", `${periodoActual}°`],
              ].map(([titulo, valor]) => (
                <div className="resumen" key={titulo}>
                  <small>{titulo}</small>
                  <div className="valor">{valor}</div>
                </div>
              ))}
            </div>

            <div className="tabla-card">
              <table>
                <caption hidden>Notas por materia y período</caption>
                <thead>
                  <tr>
                    <th scope="col">Materia</th>
                    {PERIODOS.map((p) => (
                      <th scope="col" key={p}>Período {p}</th>
                    ))}
                    <th scope="col">Promedio</th>
                  </tr>
                </thead>
                <tbody>
                  {materias.map((m) => (
                    <tr key={m.id}>
                      <th scope="row">{m.nombre}</th>
                      {m.notas.map((n, i) => (
                        <td key={i}><Nota valor={n} /></td>
                      ))}
                      <td><Nota valor={m.promedio} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {materias.length === 0 && (
                <p className="vacio">Todavía no tienes materias matriculadas.</p>
              )}
            </div>
          </section>
        )}

        {/* ---------- HORARIO ---------- */}
        {seccion === "horario" && (
          <section aria-labelledby="tHorario">
            <h1 id="tHorario" className="titulo">Horario semanal</h1>
            <p className="subtitulo">Clases del curso {curso?.nombre || ""}</p>

            {!hayHorario ? (
              <div className="tabla-card">
                <p className="vacio">No hay un horario registrado para tu curso.</p>
              </div>
            ) : (
              <>
                {/* Escritorio: tabla */}
                <div className="tabla-card" style={{ marginTop: 0 }}>
                  <table className="tabla-horario">
                    <caption hidden>Horario semanal por hora y día</caption>
                    <thead>
                      <tr>
                        <th scope="col">Hora</th>
                        {DIAS.map((d) => (
                          <th scope="col" key={d}>{d}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {HORAS.map((hora) => (
                        <tr key={hora}>
                          <th scope="row" className="hora">{hora}</th>
                          {DIAS.map((dia) => {
                            const clase = clases[`${dia}-${hora}`];
                            return (
                              <td key={dia}>
                                {clase ? <Clase clase={clase} /> : <span className="libre">Disponible</span>}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Móvil: una tarjeta por día */}
                <div className="lista-dias">
                  {DIAS.map((dia) => {
                    const horasDia = HORAS.filter((h) => clases[`${dia}-${h}`]);
                    return (
                      <article className="dia-card" key={dia}>
                        <h2>{dia}</h2>
                        {horasDia.length ? (
                          horasDia.map((hora) => (
                            <div className="fila" key={hora}>
                              <span className="hora">{hora}</span>
                              <Clase clase={clases[`${dia}-${hora}`]} />
                            </div>
                          ))
                        ) : (
                          <p className="sin-clases">Sin clases programadas</p>
                        )}
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </section>
        )}

        {/* ---------- COMUNICADOS ---------- */}
        {seccion === "comunicados" && (
          <section aria-labelledby="tCom">
            <h1 id="tCom" className="titulo">Comunicados</h1>
            <div className="lista-com">
              {comunicados.map((c) => (
                <div className="com-item" key={c.id}>
                  <div className="com-top">
                    <strong>{c.titulo}</strong>
                    {c.nuevo && <span className="badge-nuevo">Nuevo</span>}
                  </div>
                  <p>{c.texto}</p>
                  {c.fecha && <small>{c.fecha}</small>}
                </div>
              ))}
              {comunicados.length === 0 && <p className="vacio">No tienes comunicados.</p>}
            </div>
          </section>
        )}
      </main>

      <nav className="bottom-nav" aria-label="Navegación inferior">
        {SECCIONES.map(({ id, label, Icono }) => (
          <button
            type="button"
            key={id}
            className={seccion === id ? "activo" : ""}
            aria-current={seccion === id ? "page" : undefined}
            onClick={() => irA(id)}
          >
            <Icono size={20} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}