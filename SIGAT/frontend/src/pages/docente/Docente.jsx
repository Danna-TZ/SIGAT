import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import useSeccion from "../../hooks/useSeccion";
import {
  QrCode,
  BookOpen,
  ClipboardList,
  CalendarDays,
  LogOut,
  GraduationCap,
  UploadCloud,
  Search,
  Image as ImageIcon,
  X,
  CheckCircle2,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { obtenerBaseDatos, actualizarEntidad } from "../../services/dbService";
import {
  registrarNovedad,
  obtenerNovedadesDocente,
} from "../../services/novedadService";
import Horario from "./Horario";
import "./docente.css";

const SECCIONES = [
  { id: "qr", label: "Reportar", Icono: QrCode },
  { id: "notas", label: "Notas", Icono: BookOpen },
  { id: "historial", label: "Historial", Icono: ClipboardList },
  { id: "horario", label: "Horario", Icono: CalendarDays },
];

// Respaldo por si la base aún no tiene salas; normalmente salen de la BD.
const AMBIENTES_BASE = [
  "Laboratorio 305",
  "Aula 201",
  "Sala A",
];

const ELEMENTOS = [
  ["pcs", "PCs funcionando"],
  ["sillas", "Sillas completas"],
  ["aire", "Aire acondicionado"],
  ["videobeam", "Video beam"],
  ["tablero", "Tablero"],
];

// Salas administradas por la coordinación (entidad "salas")
function obtenerAmbientes() {
  const salas = obtenerBaseDatos().salas || [];
  return salas.length ? salas.map((s) => s.nombre) : AMBIENTES_BASE;
}

const PERIODOS = [1, 2, 3, 4];

function formatoFecha(fecha) {
  if (!fecha) return "—";
  const valor = new Date(fecha);
  if (Number.isNaN(valor.getTime())) return fecha;
  return valor.toLocaleDateString("es-CO", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

function formatoHora(fecha) {
  if (!fecha) return "—";
  const valor = new Date(fecha);
  if (Number.isNaN(valor.getTime())) return "";
  return valor.toLocaleTimeString("es-CO", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function claseNota(valor) {
  if (valor === null || valor === undefined || valor === "") return "";
  const nota = Number(valor);
  return nota >= 4 ? "ok" : nota >= 3 ? "wa" : "er";
}

export default function Docente() {
  const [seccion, setSeccion] = useSeccion(
    "/docente",
    ["qr", "notas", "historial", "horario"],
    "qr"
  );
  const [sala, setSala] = useState("");
  const [estado, setEstado] = useState("");
  const [elementos, setElementos] = useState({
    pcs: false,
    sillas: false,
    aire: false,
    videobeam: false,
    tablero: false,
  });
  const [descripcion, setDescripcion] = useState("");
  const [foto, setFoto] = useState(null);
  const [fotoPreview, setFotoPreview] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [tipoMensaje, setTipoMensaje] = useState("ok");
  const [busqueda, setBusqueda] = useState("");
  const [cursoFiltro, setCursoFiltro] = useState("Todos");
  const [edicion, setEdicion] = useState(null);
  const [valoresEdicion, setValoresEdicion] = useState({});
  const [reporteDetalle, setReporteDetalle] = useState(null);
  const [actualizacion, setActualizacion] = useState(0);

  const { usuario, cerrarSesion } = useAuth();
  const navigate = useNavigate();

  const baseDatos = obtenerBaseDatos();
  const idDocente = usuario?.idReferencia;

  const docente = baseDatos.docentes?.find(
    (item) => item.id === idDocente
  );
  const nombre = docente?.nombre || "Docente";
  const iniciales = nombre
    .split(" ")
    .filter(Boolean)
    .map((palabra) => palabra[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  // Solo se muestran las matrículas de los cursos y asignaturas asignados al docente.
  const filasNotas = useMemo(() => {
    const asignaciones = (baseDatos.docenteAsignatura || []).filter(
      (item) => item.idDocente === idDocente
    );

    const matriculasDocente = (baseDatos.matriculas || []).filter((matricula) =>
      asignaciones.some(
        (asignacion) =>
          asignacion.idCurso === matricula.idCurso &&
          asignacion.idAsignatura === matricula.idAsignatura
      )
    );

    return matriculasDocente.map((matricula) => {
      const estudiante = (baseDatos.estudiantes || []).find(
        (item) => item.id === matricula.idEstudiante
      );
      const curso = (baseDatos.cursos || []).find(
        (item) => item.id === matricula.idCurso
      );
      const asignatura = (baseDatos.asignaturas || []).find(
        (item) => item.id === matricula.idAsignatura
      );

      const notasEstudiante = (baseDatos.notas || []).filter(
        (nota) =>
          nota.idMatricula === matricula.id &&
          nota.idDocente === idDocente
      );

      const porPeriodo = {};
      PERIODOS.forEach((periodo) => {
        const nota = notasEstudiante.find(
          (item) => Number(item.periodo) === periodo
        );
        porPeriodo[`p${periodo}`] = nota
          ? Number(nota.calificacion)
          : null;
      });

      const existentes = Object.values(porPeriodo).filter(
        (valor) => valor !== null
      );
      const promedio = existentes.length
        ? existentes.reduce((total, valor) => total + valor, 0) /
          existentes.length
        : null;

      return {
        id: matricula.id,
        idMatricula: matricula.id,
        idEstudiante: estudiante?.id,
        nombre: estudiante?.nombre || "Estudiante sin nombre",
        documento: estudiante?.documento || "—",
        curso: curso?.nombre || "Sin curso",
        asignatura: asignatura?.nombre || "Sin asignatura",
        ...porPeriodo,
        promedio,
      };
    });
  }, [baseDatos, idDocente, actualizacion]);

  const cursos = [
    "Todos",
    ...new Set(filasNotas.map((fila) => fila.curso)),
  ];

  const notasFiltradas = filasNotas.filter((fila) => {
    const coincideCurso =
      cursoFiltro === "Todos" || fila.curso === cursoFiltro;
    const termino = busqueda.trim().toLowerCase();
    const coincideBusqueda =
      !termino ||
      fila.nombre.toLowerCase().includes(termino) ||
      String(fila.documento).toLowerCase().includes(termino);
    return coincideCurso && coincideBusqueda;
  });

  const reportes = obtenerNovedadesDocente(idDocente);

  function mostrarMensaje(texto, tipo = "ok") {
    setMensaje(texto);
    setTipoMensaje(tipo);
  }

  function salir() {
    cerrarSesion();
    navigate("/login", { replace: true });
  }

  function simularEscaneoQR() {
    const lista = obtenerAmbientes();
    const ambiente = lista[Math.floor(Math.random() * lista.length)];
    setSala(ambiente);
    setMensaje(`¡QR leído correctamente! Ambiente: ${ambiente}`);
    setTipoMensaje("ok");
  }

  function seleccionarFoto(archivo) {
    if (!archivo) return;

    if (!["image/jpeg", "image/png"].includes(archivo.type)) {
      mostrarMensaje("Solo se permiten fotografías JPG o PNG.", "er");
      return;
    }

    if (archivo.size > 5 * 1024 * 1024) {
      mostrarMensaje("La fotografía no puede superar los 5 MB.", "er");
      return;
    }

    setFoto(archivo);
    const lector = new FileReader();
    lector.onload = () => setFotoPreview(String(lector.result || ""));
    lector.readAsDataURL(archivo);
    setMensaje("");
  }

  function quitarFoto() {
    setFoto(null);
    setFotoPreview("");
  }

  function limpiarFormulario() {
    setSala("");
    setEstado("");
    setElementos({
      pcs: false,
      sillas: false,
      aire: false,
      videobeam: false,
      tablero: false,
    });
    setDescripcion("");
    quitarFoto();
  }

  function guardarReporte(evento) {
    evento.preventDefault();

    if (!sala) {
      mostrarMensaje("Primero identifica o selecciona una sala.", "er");
      return;
    }

    if (!estado || descripcion.trim().length < 10) {
      mostrarMensaje(
        "Selecciona el estado y escribe una descripción de al menos 10 caracteres.",
        "er"
      );
      return;
    }

    try {
      registrarNovedad({
        idDocente,
        sala,
        estado,
        elementos,
        descripcion: descripcion.trim(),
        foto: foto ? foto.name : null,
      });

      limpiarFormulario();
      mostrarMensaje("¡Reporte registrado correctamente!", "ok");
      setActualizacion((valor) => valor + 1);
      setSeccion("historial");
    } catch (error) {
      console.error("Error al registrar la novedad:", error);
      mostrarMensaje("No se pudo guardar el reporte.", "er");
    }
  }

  function iniciarEdicion(fila) {
    setEdicion(fila.idMatricula);
    setValoresEdicion({
      p1: fila.p1 ?? "",
      p2: fila.p2 ?? "",
      p3: fila.p3 ?? "",
      p4: fila.p4 ?? "",
    });
  }

  function cancelarEdicion() {
    setEdicion(null);
    setValoresEdicion({});
  }

  function guardarNotas(fila) {
    const bdActual = obtenerBaseDatos();
    const notasActuales = [...(bdActual.notas || [])];

    for (const periodo of PERIODOS) {
      const clave = `p${periodo}`;
      const valorTexto = String(valoresEdicion[clave] ?? "").trim();

      // Un periodo vacío no modifica una calificación que ya estuviera guardada.
      if (valorTexto === "") continue;

      const calificacion = Number(valorTexto);
      if (
        !Number.isFinite(calificacion) ||
        calificacion < 0 ||
        calificacion > 5
      ) {
        mostrarMensaje("Las calificaciones deben estar entre 0.0 y 5.0.", "er");
        return;
      }

      const indice = notasActuales.findIndex(
        (nota) =>
          nota.idMatricula === fila.idMatricula &&
          nota.idDocente === idDocente &&
          Number(nota.periodo) === periodo
      );

      if (indice >= 0) {
        notasActuales[indice] = {
          ...notasActuales[indice],
          calificacion,
        };
      } else {
        notasActuales.push({
          id: Date.now() + periodo,
          idMatricula: fila.idMatricula,
          idDocente,
          periodo,
          calificacion,
          observacion: "",
        });
      }
    }

    actualizarEntidad("notas", notasActuales);
    cancelarEdicion();
    setActualizacion((valor) => valor + 1);
    mostrarMensaje("Calificaciones actualizadas correctamente.", "ok");
  }

  function abrirDetalle(reporte) {
    setReporteDetalle(reporte);
  }

  return (
    <div className="docente-page">
      <header className="hdr">
        <div className="brand">
          <div className="logo">
            <GraduationCap color="white" size={23} />
          </div>
          <div>
            <b>SIGAT</b>
            <small className="pill">DOCENTE</small>
          </div>
        </div>

        <nav className="topnav">
          {SECCIONES.map(({ id, label, Icono }) => (
            <button
              type="button"
              key={id}
              className={seccion === id ? "on" : ""}
              onClick={() => setSeccion(id)}
            >
              <Icono size={16} />
              {label}
            </button>
          ))}
        </nav>

        <div className="user">
          <span className="hello">
            Hola, <b>{nombre.split(" ")[0]}</b>
          </span>
          <span className="avatar">{iniciales}</span>
          <button type="button" className="btn-out" onClick={salir}>
            <LogOut size={15} />
            Salir
          </button>
        </div>
      </header>

      <main>
        {seccion === "qr" && (
          <section className="view on w-sm">
            <div className="crumb">
              Inicio / <b>Reportar novedad</b>
            </div>

            <div className="card" id="qrcard">
              <h2 className="h2">Reportar novedad de sala</h2>
              <p className="muted mb">
                Identifica el espacio tecnológico y registra su estado.
              </p>

              <div className="qbox">
                <div style={{ display: "flex" }}>
                  <QrCode size={58} />
                  <span>Simulación de lectura del código QR</span>
                </div>
              </div>

              <div className="stack-s">
                <button
                  type="button"
                  className="btn primary full"
                  onClick={simularEscaneoQR}
                >
                  <QrCode size={16} />
                  Simular lectura QR
                </button>
              </div>

              {sala && (
                <p className="muted" style={{ marginTop: 12 }}>
                  <CheckCircle2
                    size={15}
                    style={{ verticalAlign: "middle", marginRight: 5 }}
                  />
                  Ambiente identificado: <b>{sala}</b>
                </p>
              )}
            </div>

            <form
              className="card report-form"
              onSubmit={guardarReporte}
              style={{ marginTop: 18 }}
            >
              <div className="form-head">
                <QrCode size={24} />
                <div>
                  <h2 className="h3">Datos del reporte</h2>
                  <p className="muted xs">
                    Completa la información del espacio tecnológico.
                  </p>
                </div>
              </div>

              <div className="field">
                <label htmlFor="sala-docente">Sala o espacio tecnológico</label>
                <select
                  id="sala-docente"
                  value={sala}
                  onChange={(evento) => setSala(evento.target.value)}
                  required
                >
                  <option value="">Seleccionar sala</option>
                  {obtenerAmbientes().map((ambiente) => (
                    <option key={ambiente} value={ambiente}>
                      {ambiente}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="estado-docente">Estado general del espacio</label>
                <select
                  id="estado-docente"
                  value={estado}
                  onChange={(evento) => setEstado(evento.target.value)}
                  required
                >
                  <option value="">Seleccionar estado</option>
                  <option value="Bueno">Bueno</option>
                  <option value="Con novedad">Con novedad</option>
                </select>
              </div>

              <div className="field">
                <label>Verificación de elementos</label>
                <div className="checks">
                  {ELEMENTOS.map(([id, texto]) => (
                    <label
                      key={id}
                      className={elementos[id] ? "on" : ""}
                    >
                      <input
                        type="checkbox"
                        checked={elementos[id]}
                        onChange={(evento) =>
                          setElementos((actuales) => ({
                            ...actuales,
                            [id]: evento.target.checked,
                          }))
                        }
                      />
                      {texto}
                    </label>
                  ))}
                </div>
              </div>

              <div className="field">
                <label htmlFor="descripcion-docente">
                  Descripción de la novedad
                </label>
                <textarea
                  id="descripcion-docente"
                  value={descripcion}
                  onChange={(evento) => setDescripcion(evento.target.value)}
                  placeholder="Describe el estado del espacio o las novedades encontradas..."
                  maxLength={500}
                  required
                />
                <small className="muted">
                  {descripcion.length}/500 caracteres
                </small>
              </div>

              <div className="field">
                <label>Fotografía del espacio (opcional)</label>
                <label
                  className={`drop ${foto ? "has" : ""}`}
                  onDragOver={(evento) => evento.preventDefault()}
                  onDrop={(evento) => {
                    evento.preventDefault();
                    seleccionarFoto(evento.dataTransfer.files[0]);
                  }}
                >
                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    hidden
                    onChange={(evento) =>
                      seleccionarFoto(evento.target.files[0])
                    }
                  />
                  {fotoPreview ? (
                    <div className="foto-preview">
                      <img
                        src={fotoPreview}
                        alt="Vista previa de la fotografía"
                      />
                      <p>{foto?.name}</p>
                      <small>Haz clic para cambiar la fotografía</small>
                    </div>
                  ) : (
                    <>
                      <UploadCloud size={32} />
                      <p>Arrastra tu fotografía aquí</p>
                      <small>o haz clic para seleccionar un archivo</small>
                      <small>Formatos JPG y PNG · Máximo 5 MB</small>
                    </>
                  )}
                </label>
                {foto && (
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={quitarFoto}
                  >
                    Quitar fotografía
                  </button>
                )}
              </div>

              {mensaje && seccion === "qr" && (
                <p className={tipoMensaje === "er" ? "err" : "muted"}>
                  {mensaje}
                </p>
              )}

              <button className="btn primary full" type="submit">
                Registrar novedad
              </button>
            </form>
          </section>
        )}

        {seccion === "notas" && (
          <section className="view on w-xl">
            <div className="crumb">
              Inicio / <b>Notas</b>
            </div>
            <h1 className="h1">Gestión de notas</h1>
            <p className="muted mb" style={{ marginTop: 6 }}>
              {notasFiltradas.length} estudiantes · Calificaciones de tus cursos y asignaturas asignados
            </p>

            <div className="card pad-s mb">
              <div className="filters">
                <div style={{ position: "relative", flex: "1 1 200px" }}>
                  <Search
                    size={16}
                    style={{
                      position: "absolute",
                      left: 12,
                      top: 12,
                      color: "var(--mu)",
                    }}
                  />
                  <input
                    aria-label="Buscar estudiante"
                    style={{ paddingLeft: 36 }}
                    value={busqueda}
                    onChange={(evento) => setBusqueda(evento.target.value)}
                    placeholder="Buscar por nombre o documento..."
                  />
                </div>
                <div className="chips">
                  {cursos.map((curso) => (
                    <button
                      type="button"
                      key={curso}
                      className={`chip ${cursoFiltro === curso ? "on" : ""}`}
                      onClick={() => setCursoFiltro(curso)}
                    >
                      {curso}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="card nopad">
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Estudiante</th>
                      <th>Documento</th>
                      <th>Curso</th>
                      <th>P1</th>
                      <th>P2</th>
                      <th>P3</th>
                      <th>P4</th>
                      <th>Promedio</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {notasFiltradas.map((fila) => {
                      const estaEditando = edicion === fila.idMatricula;
                      return (
                        <tr key={fila.idMatricula}>
                          <td style={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                            {fila.nombre}
                            <div className="muted xs">{fila.asignatura}</div>
                          </td>
                          <td className="mono">{fila.documento}</td>
                          <td>
                            <span className="tag cur">{fila.curso}</span>
                          </td>
                          {PERIODOS.map((periodo) => {
                            const clave = `p${periodo}`;
                            return (
                              <td key={clave}>
                                {estaEditando ? (
                                  <input
                                    type="number"
                                    min="0"
                                    max="5"
                                    step="0.1"
                                    aria-label={`Nota periodo ${periodo}`}
                                    value={valoresEdicion[clave] ?? ""}
                                    onChange={(evento) =>
                                      setValoresEdicion((actuales) => ({
                                        ...actuales,
                                        [clave]: evento.target.value,
                                      }))
                                    }
                                  />
                                ) : fila[clave] === null ? (
                                  <span className="muted">—</span>
                                ) : (
                                  <span
                                    className={`nota ${claseNota(fila[clave])}`}
                                  >
                                    {fila[clave].toFixed(1)}
                                  </span>
                                )}
                              </td>
                            );
                          })}
                          <td>
                            {fila.promedio === null ? (
                              <span className="muted">—</span>
                            ) : (
                              <span
                                className={`nota ${claseNota(fila.promedio)}`}
                              >
                                {fila.promedio.toFixed(1)}
                              </span>
                            )}
                          </td>
                          <td>
                            {estaEditando ? (
                              <div style={{ display: "flex", gap: 6 }}>
                                <button
                                  type="button"
                                  className="mini save"
                                  onClick={() => guardarNotas(fila)}
                                >
                                  Guardar
                                </button>
                                <button
                                  type="button"
                                  className="mini cancel"
                                  onClick={cancelarEdicion}
                                >
                                  Cancelar
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                className="mini"
                                onClick={() => iniciarEdicion(fila)}
                              >
                                Editar
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {notasFiltradas.length === 0 && (
                      <tr>
                        <td colSpan={9} className="center muted">
                          No hay estudiantes asignados que coincidan con la búsqueda.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            {mensaje && (
              <p className={tipoMensaje === "er" ? "err" : "muted"} style={{ marginTop: 12 }}>
                {mensaje}
              </p>
            )}
          </section>
        )}

        {seccion === "historial" && (
          <section className="view on w-lg">
            <div className="crumb">
              Inicio / <b>Historial</b>
            </div>
            <div className="row-b mb">
              <h1 className="h1 m0">Historial de reportes</h1>
              <button
                type="button"
                className="btn primary sm"
                onClick={() => {
                  setMensaje("");
                  setSeccion("qr");
                }}
              >
                <QrCode size={14} />
                Nuevo reporte
              </button>
            </div>

            {mensaje && (
              <p className={tipoMensaje === "er" ? "err" : "muted"} style={{ marginBottom: 12 }}>
                {mensaje}
              </p>
            )}

            <div className="card nopad">
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Fecha / Hora</th>
                      <th>Sala</th>
                      <th>Estado</th>
                      <th>Descripción</th>
                      <th>Foto</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportes.map((reporte) => (
                      <tr key={reporte.id}>
                        <td>
                          <b>{formatoFecha(reporte.fecha)}</b>
                          <div className="muted xs">
                            {formatoHora(reporte.fecha)}
                          </div>
                        </td>
                        <td style={{ fontWeight: 500 }}>{reporte.sala}</td>
                        <td>
                          <span
                            className={`tag ${
                              reporte.estado === "Bueno" ? "ok" : "wa"
                            }`}
                          >
                            {reporte.estado}
                          </span>
                        </td>
                        <td>
                          <span className="clamp">{reporte.descripcion}</span>
                        </td>
                        <td className="center">
                          {reporte.foto ? (
                            <ImageIcon size={16} color="var(--p)" />
                          ) : (
                            <span style={{ color: "var(--bd)" }}>—</span>
                          )}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="mini"
                            onClick={() => abrirDetalle(reporte)}
                          >
                            Ver detalle
                          </button>
                        </td>
                      </tr>
                    ))}
                    {reportes.length === 0 && (
                      <tr>
                        <td colSpan={6} className="center muted">
                          Todavía no has registrado novedades.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {seccion === "horario" && (
          <Horario baseDatos={baseDatos} idDocente={idDocente} />
        )}
      </main>

      <nav className="bnav">
        {SECCIONES.map(({ id, label, Icono }) => (
          <button
            type="button"
            key={id}
            className={seccion === id ? "on" : ""}
            onClick={() => setSeccion(id)}
          >
            <Icono size={20} />
            {label}
          </button>
        ))}
      </nav>

      {reporteDetalle && (
        <div
          className="modal"
          role="presentation"
          onClick={(evento) => {
            if (evento.target === evento.currentTarget) {
              setReporteDetalle(null);
            }
          }}
        >
          <div className="card" role="dialog" aria-modal="true" aria-label="Detalle del reporte">
            <div className="mhead">
              <h3 className="h3">Detalle del reporte</h3>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setReporteDetalle(null)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="kv">
              <span>Sala</span>
              <span>{reporteDetalle.sala}</span>
            </div>
            <div className="kv">
              <span>Fecha</span>
              <span>
                {formatoFecha(reporteDetalle.fecha)}{" "}
                {formatoHora(reporteDetalle.fecha)}
              </span>
            </div>
            <div className="kv">
              <span>Estado</span>
              <span>{reporteDetalle.estado}</span>
            </div>
            <div className="kv">
              <span>Descripción</span>
              <span>{reporteDetalle.descripcion}</span>
            </div>
            <div className="kv">
              <span>Fotografía</span>
              <span>{reporteDetalle.foto || "No adjunta"}</span>
            </div>
            <div className="kv">
              <span>Elementos</span>
              <span>
                {ELEMENTOS.filter(([id]) => reporteDetalle.elementos?.[id])
                  .map(([, texto]) => texto)
                  .join(", ") || "Sin elementos marcados"}
              </span>
            </div>
            <button
              type="button"
              className="btn primary full"
              style={{ marginTop: 18 }}
              onClick={() => setReporteDetalle(null)}
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}