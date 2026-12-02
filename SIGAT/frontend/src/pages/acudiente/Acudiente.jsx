import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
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
  Users,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { obtenerBaseDatos } from "../../services/dbService";
// Reutiliza el diseño del portal del estudiante (está aislado con @scope).
import "../estudiante/estudiante.css";
import "./acudiente.css";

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

function formatearFecha(fecha) {
  if (!fecha) return "";
  const f = new Date(`${String(fecha).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(f.getTime())) return String(fecha);
  return f.toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" });
}

/* Comunicados leídos: se guardan por acudiente en este navegador. */
const claveLeidos = (idAcudiente) => `SIGAT_COM_LEIDOS_${idAcudiente}`;

function leerLeidos(idAcudiente) {
  try {
    const lista = JSON.parse(localStorage.getItem(claveLeidos(idAcudiente)));
    return Array.isArray(lista) ? lista : [];
  } catch {
    return [];
  }
}

function guardarLeidos(idAcudiente, lista) {
  try {
    localStorage.setItem(claveLeidos(idAcudiente), JSON.stringify(lista));
  } catch {
    // Sin almacenamiento disponible: el estado solo dura la visita.
  }
}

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

function SelectorHijos({ hijos, actualId, onElegir }) {
  if (hijos.length < 2) return null;

  return (
    <div className="selector-hijos" role="group" aria-label="Seleccionar estudiante">
      {hijos.map(({ estudiante }) => (
        <button
          type="button"
          key={estudiante.id}
          className={estudiante.id === actualId ? "activo" : ""}
          aria-pressed={estudiante.id === actualId}
          onClick={() => onElegir(estudiante.id)}
        >
          <Users size={14} />
          {estudiante.nombre.split(" ")[0]}
        </button>
      ))}
    </div>
  );
}

function SinHijos() {
  return (
    <div className="tabla-card">
      <p className="vacio">
        Todavía no tienes estudiantes vinculados a tu cuenta.
        <br />
        Comunícate con la coordinación para que los vinculen.
      </p>
    </div>
  );
}

export default function Acudiente() {
  const { usuario, cerrarSesion } = useAuth();
  const navigate = useNavigate();
  const { seccion: seccionUrl, detalle } = useParams();
  const [parametros] = useSearchParams();

  const seccion = SECCIONES.some((s) => s.id === seccionUrl) ? seccionUrl : "inicio";
  const idAcudiente = usuario?.idReferencia;

  const [bd, setBd] = useState(() => obtenerBaseDatos());
  const [leidos, setLeidos] = useState(() => leerLeidos(idAcudiente));

  // Si el coordinador cambia datos en otra pestaña, se actualiza aquí.
  useEffect(() => {
    const refrescar = () => setBd(obtenerBaseDatos());
    window.addEventListener("storage", refrescar);
    window.addEventListener("focus", refrescar);
    return () => {
      window.removeEventListener("storage", refrescar);
      window.removeEventListener("focus", refrescar);
    };
  }, []);

  // Al abrir un comunicado se marca como leído.
  useEffect(() => {
    if (seccion !== "comunicados" || !detalle) return;
    const id = Number(detalle);
    setLeidos((previos) => {
      if (previos.includes(id)) return previos;
      const siguientes = [...previos, id];
      guardarLeidos(idAcudiente, siguientes);
      return siguientes;
    });
  }, [seccion, detalle, idAcudiente]);

  /* ----- Acudiente y estudiantes vinculados (solo los suyos) ----- */
  const acudiente = (bd.acudientes || []).find((a) => a.id === idAcudiente);
  const nombreCompleto = acudiente?.nombre || "Acudiente";
  const nombrePila = nombreCompleto.split(" ").filter(Boolean)[0] || "Acudiente";
  const iniciales = nombreCompleto
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  const hijos = (bd.acudienteEstudiante || [])
    .filter((v) => v.idAcudiente === idAcudiente)
    .map((v) => ({
      estudiante: (bd.estudiantes || []).find((e) => e.id === v.idEstudiante),
      parentesco: v.parentesco,
    }))
    .filter((h) => h.estudiante);

  const idElegido = Number(parametros.get("hijo"));
  const hijoActual = hijos.find((h) => h.estudiante.id === idElegido) || hijos[0] || null;
  const estudiante = hijoActual?.estudiante || null;
  const idEstudiante = estudiante?.id;
  const curso = (bd.cursos || []).find((c) => c.id === estudiante?.idCurso);

  // Se conserva el estudiante elegido en la URL cuando hay más de uno.
  const consulta = hijos.length > 1 && hijoActual ? `?hijo=${idEstudiante}` : "";

  /* ----- Materias y notas del estudiante ----- */
  const matriculas = (bd.matriculas || []).filter((m) => m.idEstudiante === idEstudiante);

  const materias = matriculas.map((m) => {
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
      observaciones: notasMateria
        .filter((n) => String(n.observacion || "").trim())
        .map((n) => ({ periodo: Number(n.periodo), texto: n.observacion })),
      promedio: promedio(notas.filter((n) => n !== null)),
    };
  });

  const observaciones = materias
    .flatMap((m) => m.observaciones.map((o) => ({ ...o, materia: m.nombre })))
    .sort((a, b) => b.periodo - a.periodo);

  const enRiesgo = materias.filter((m) => m.promedio !== null && m.promedio < 3);

  const porPeriodo = PERIODOS.map((_, i) =>
    promedio(materias.map((m) => m.notas[i]).filter((n) => n !== null))
  );
  const general = promedio(porPeriodo.filter((n) => n !== null));
  const periodoActual =
    porPeriodo.reduce((ultimo, valor, i) => (valor !== null ? i + 1 : ultimo), 0) || 1;

  /* ----- Horario del curso ----- */
  const clases = {};
  (bd.horarios || [])
    .filter((h) => estudiante && h.idCurso === estudiante.idCurso)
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
  const comunicados = [...(bd.comunicados || [])].sort(
    (a, b) => String(b.fecha).localeCompare(String(a.fecha)) || b.id - a.id
  );
  const esNuevo = (c) => Boolean(c.nuevo) && !leidos.includes(c.id);
  const nuevos = comunicados.filter(esNuevo).length;
  const comunicadoAbierto = detalle
    ? comunicados.find((c) => c.id === Number(detalle))
    : null;
  const asistencia = (bd.asistencias || []).find((a) => a.idEstudiante === idEstudiante);

  const fechaHoy = (() => {
    const f = new Date().toLocaleDateString("es-CO", {
      weekday: "long", day: "numeric", month: "long", year: "numeric",
    });
    return f.charAt(0).toUpperCase() + f.slice(1);
  })();

  /* ----- Navegación (cada paso queda en el historial del navegador) ----- */
  function irA(id) {
    navigate(`/acudiente/${id}${consulta}`);
    window.scrollTo(0, 0);
  }

  function abrirComunicado(id) {
    navigate(`/acudiente/comunicados/${id}${consulta}`);
    window.scrollTo(0, 0);
  }

  function elegirHijo(id) {
    navigate(`/acudiente/${seccion}?hijo=${id}`);
  }

  function salir() {
    if (!window.confirm("¿Deseas cerrar sesión?")) return;
    cerrarSesion();
    navigate("/login", { replace: true });
  }

  const selector = (
    <SelectorHijos hijos={hijos} actualId={idEstudiante} onElegir={elegirHijo} />
  );

  return (
    <div className="estudiante-page acudiente-page">
      <header>
        <nav className="sigat-nav" aria-label="Principal">
          <div className="brand">
            <span className="logo-box" aria-hidden="true">
              <LayoutGrid size={18} />
            </span>
            <div>
              <strong>SIGAT</strong>
              <span className="rol-badge">ACUDIENTE</span>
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
                  {id === "comunicados" && nuevos > 0 && (
                    <span className="nav-badge">{nuevos}</span>
                  )}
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
            <p className="subtitulo">Portal del acudiente — {fechaHoy}</p>

            {!estudiante ? (
              <SinHijos />
            ) : (
              <>
                {selector}

                <div className="hero-card">
                  <div className="hero-left">
                    <span className="avatar-lg" aria-hidden="true">
                      {estudiante.nombre.split(" ").slice(0, 2).map((p) => p[0]).join("").toUpperCase()}
                    </span>
                    <div>
                      <h2>{estudiante.nombre}</h2>
                      <p>
                        Curso: {curso?.nombre || "Sin curso"} · Doc: {estudiante.documento || "—"}
                        {hijoActual.parentesco ? ` · ${hijoActual.parentesco}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="hero-right">
                    <small>Promedio general</small>
                    <div className="hero-prom">{fmt(general)}</div>
                  </div>
                </div>

                {enRiesgo.length > 0 && (
                  <div className="alerta-riesgo" role="alert">
                    <strong>Atención: bajo desempeño</strong>
                    {enRiesgo.map((m) => `${m.nombre} (${fmt(m.promedio)})`).join(", ")}
                  </div>
                )}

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
                        {nuevos === 0
                          ? "Sin mensajes nuevos"
                          : nuevos === 1
                            ? "1 mensaje nuevo"
                            : `${nuevos} mensajes nuevos`}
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
              </>
            )}
          </section>
        )}

        {/* ---------- NOTAS ---------- */}
        {seccion === "notas" && (
          <section aria-labelledby="tNotas">
            <div className="fila-titulo">
              <button type="button" className="volver" onClick={() => irA("inicio")}>
                <ChevronLeft size={16} /> Volver
              </button>
              <h1 id="tNotas" className="titulo">
                Notas{estudiante ? ` — ${estudiante.nombre}` : ""}
              </h1>
            </div>

            {!estudiante ? (
              <SinHijos />
            ) : (
              <>
                {selector}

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
                    <p className="vacio">Todavía no hay materias matriculadas.</p>
                  )}
                </div>

                {observaciones.length > 0 && (
                  <div className="lista-com obs-lista">
                    <div className="obs-titulo">Observaciones de los docentes</div>
                    {observaciones.map((o, i) => (
                      <div className="com-item" key={i}>
                        <div className="com-top">
                          <strong>{o.materia}</strong>
                          <small>Período {o.periodo}</small>
                        </div>
                        <p>{o.texto}</p>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {/* ---------- HORARIO ---------- */}
        {seccion === "horario" && (
          <section aria-labelledby="tHorario">
            <h1 id="tHorario" className="titulo">Horario semanal</h1>
            <p className="subtitulo">
              {estudiante ? `${estudiante.nombre} · Curso ${curso?.nombre || ""}` : "Clases del curso"}
            </p>

            {!estudiante ? (
              <SinHijos />
            ) : (
              <>
                {selector}

                {!hayHorario ? (
                  <div className="tabla-card">
                    <p className="vacio">No hay un horario registrado para este curso.</p>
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
              </>
            )}
          </section>
        )}

        {/* ---------- COMUNICADOS (lista) ---------- */}
        {seccion === "comunicados" && !detalle && (
          <section aria-labelledby="tCom">
            <div className="fila-titulo">
              <h1 id="tCom" className="titulo">Comunicados</h1>
              {nuevos > 0 && (
                <span className="badge-nuevo">
                  {nuevos === 1 ? "1 nuevo" : `${nuevos} nuevos`}
                </span>
              )}
            </div>

            <div className="lista-com">
              {comunicados.map((c) => (
                <button
                  type="button"
                  className={`com-item com-btn${esNuevo(c) ? "" : " leido"}`}
                  key={c.id}
                  onClick={() => abrirComunicado(c.id)}
                >
                  <span className="com-top">
                    <strong>{c.titulo}</strong>
                    {esNuevo(c) && <span className="badge-nuevo">Nuevo</span>}
                  </span>
                  <span className="com-resumen">{c.texto}</span>
                  <span className="com-pie">
                    <small>{formatearFecha(c.fecha)}</small>
                    <ChevronRight size={16} className="flecha" />
                  </span>
                </button>
              ))}
              {comunicados.length === 0 && <p className="vacio">No tienes comunicados.</p>}
            </div>
          </section>
        )}

        {/* ---------- COMUNICADOS (detalle) ---------- */}
        {seccion === "comunicados" && detalle && (
          <section aria-labelledby="tDetalle">
            <div className="fila-titulo">
              <button type="button" className="volver" onClick={() => irA("comunicados")}>
                <ChevronLeft size={16} /> Comunicados
              </button>
            </div>

            {comunicadoAbierto ? (
              <article className="detalle-com">
                <h1 id="tDetalle">{comunicadoAbierto.titulo}</h1>
                <small className="fecha">{formatearFecha(comunicadoAbierto.fecha)}</small>
                <p>{comunicadoAbierto.texto}</p>
              </article>
            ) : (
              <div className="tabla-card">
                <p className="vacio" id="tDetalle">Este comunicado ya no está disponible.</p>
              </div>
            )}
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
            {id === "comunicados" && nuevos > 0 && (
              <span className="nav-badge">{nuevos}</span>
            )}
          </button>
        ))}
      </nav>
    </div>
  );
}
