import { useState } from "react";
import { Plus, Pencil, Trash2, UploadCloud, Download } from "lucide-react";
import {
  Modal, Confirmar, Campo, Encabezado, Buscador, Vacio, Pill,
  promedio, fmt, claseNota, coincide, useEjecutar,
} from "../componentes/Comunes";
import {
  guardarEstudiante, eliminarEstudiante, analizarCsv, matricularMasivo,
  plantillaCsv, TIPOS_DOC, PARENTESCOS,
} from "../../../services/coordinadorService";

/* ---------- Formulario (crear / editar) ---------- */
function FormEstudiante({ bd, estudiante, ejecutar, onClose }) {
  const editando = Boolean(estudiante);
  const [f, setF] = useState({
    nombre: estudiante?.nombre ?? "",
    tipoDocumento: estudiante?.tipoDocumento ?? "TI",
    documento: estudiante?.documento ?? "",
    fechaNacimiento: estudiante?.fechaNacimiento ?? "",
    idCurso: estudiante?.idCurso ?? bd.cursos[0]?.id ?? "",
    idAcudiente: "",
    parentesco: "Madre",
    asistencia: bd.asistencias.find((a) => a.idEstudiante === estudiante?.id)?.porcentaje ?? "",
    password: "",
  });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const cambioCurso = editando && Number(f.idCurso) !== estudiante.idCurso;

  function enviar(e) {
    e.preventDefault();
    const r = ejecutar(
      () => guardarEstudiante({ ...f, id: estudiante?.id }),
      editando ? "Estudiante actualizado." : "Estudiante matriculado correctamente."
    );
    if (r.ok) onClose();
  }

  return (
    <Modal titulo={editando ? "Editar estudiante" : "Nuevo estudiante"} onClose={onClose} ancho={620}>
      <form onSubmit={enviar} noValidate>
        <div className="rejilla">
          <Campo etiqueta="Nombre completo" id="e-nombre" requerido className="span2">
            <input id="e-nombre" value={f.nombre} onChange={set("nombre")} autoFocus />
          </Campo>
          <Campo etiqueta="Tipo de documento" id="e-tipo">
            <select id="e-tipo" value={f.tipoDocumento} onChange={set("tipoDocumento")}>
              {TIPOS_DOC.map((t) => <option key={t}>{t}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Documento" id="e-doc" requerido>
            <input id="e-doc" inputMode="numeric" value={f.documento}
              onChange={(e) => setF({ ...f, documento: e.target.value.replace(/\D/g, "") })} />
          </Campo>
          <Campo etiqueta="Curso" id="e-curso" requerido>
            <select id="e-curso" value={f.idCurso} onChange={set("idCurso")}>
              {bd.cursos.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Fecha de nacimiento" id="e-nac">
            <input id="e-nac" type="date" value={f.fechaNacimiento} onChange={set("fechaNacimiento")} />
          </Campo>
          <Campo etiqueta="Asistencia (%)" id="e-asi">
            <input id="e-asi" type="number" min="0" max="100" value={f.asistencia} onChange={set("asistencia")} />
          </Campo>
          <Campo
            etiqueta={editando ? "Nueva contraseña (opcional)" : "Contraseña inicial"}
            id="e-pass" requerido={!editando}
            ayuda={editando ? "Déjala vacía para no cambiarla." : "Mínimo 6 caracteres. Se la entregas al estudiante."}
          >
            <input id="e-pass" type="text" autoComplete="off" value={f.password} onChange={set("password")} />
          </Campo>

          {!editando && (
            <>
              <Campo etiqueta="Acudiente (opcional)" id="e-acu">
                <select id="e-acu" value={f.idAcudiente} onChange={set("idAcudiente")}>
                  <option value="">Sin acudiente por ahora</option>
                  {bd.acudientes.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
                </select>
              </Campo>
              {f.idAcudiente && (
                <Campo etiqueta="Parentesco" id="e-par">
                  <select id="e-par" value={f.parentesco} onChange={set("parentesco")}>
                    {PARENTESCOS.map((p) => <option key={p}>{p}</option>)}
                  </select>
                </Campo>
              )}
            </>
          )}

          {cambioCurso && (
            <p className="aviso-form span2">
              Al cambiar de curso se reemplazan sus matrículas por las asignaturas del nuevo curso
              y se eliminan sus notas actuales.
            </p>
          )}
        </div>
        <div className="modal-pie">
          <button type="button" className="btn fantasma" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn primario">{editando ? "Guardar cambios" : "Matricular"}</button>
        </div>
      </form>
    </Modal>
  );
}

/* ---------- Carga masiva CSV ---------- */
function CargaMasiva({ ejecutar, avisar, onClose }) {
  const [filas, setFilas] = useState([]);
  const [arrastrando, setArrastrando] = useState(false);
  const validas = filas.filter((f) => !f.errores.length).length;

  async function leer(archivo) {
    if (!archivo) return;
    if (!/\.csv$/i.test(archivo.name)) {
      avisar("Solo se aceptan archivos .csv (en Excel: Guardar como CSV).", "er");
      return;
    }
    const r = analizarCsv(await archivo.text());
    if (r.error) { setFilas([]); avisar(r.error, "er"); return; }
    setFilas(r.filas);
  }

  function descargarPlantilla() {
    const enlace = Object.assign(document.createElement("a"), {
      href: URL.createObjectURL(new Blob([plantillaCsv()], { type: "text/csv" })),
      download: "plantilla_matricula.csv",
    });
    enlace.click();
    URL.revokeObjectURL(enlace.href);
  }

  function confirmar() {
    const r = ejecutar(() => matricularMasivo(filas), (n) => `${n} estudiantes matriculados.`);
    if (r.ok) onClose();
  }

  return (
    <Modal titulo="Matrícula masiva (CSV)" onClose={onClose} ancho={720}>
      <label
        className={`zona-carga ${arrastrando ? "arrastrando" : ""}`}
        htmlFor="archivo-csv"
        onDragOver={(e) => { e.preventDefault(); setArrastrando(true); }}
        onDragLeave={() => setArrastrando(false)}
        onDrop={(e) => { e.preventDefault(); setArrastrando(false); leer(e.dataTransfer.files[0]); }}
      >
        <UploadCloud size={26} />
        <div>Arrastra tu archivo aquí o haz clic para elegirlo</div>
        <small>Columnas: nombres, apellidos, tipo_doc, documento, curso, acudiente, correo</small>
      </label>
      <input id="archivo-csv" className="oculto-visual" type="file" accept=".csv,text/csv"
        onChange={(e) => leer(e.target.files[0])} />

      <p style={{ margin: "10px 0" }}>
        <button type="button" className="btn fantasma sm" onClick={descargarPlantilla}>
          <Download size={14} /> Descargar plantilla
        </button>
        <span className="muted sub" style={{ display: "inline", marginLeft: 8 }}>
          La contraseña inicial de cada estudiante será su documento.
        </span>
      </p>

      {filas.length > 0 && (
        <>
          <p style={{ marginBottom: 8 }}>
            <strong>{validas}</strong> válidas · <strong>{filas.length - validas}</strong> con errores
          </p>
          <div className="tabla-card" style={{ maxHeight: 260, overflowY: "auto" }}>
            <table style={{ minWidth: 0 }}>
              <thead>
                <tr><th>Línea</th><th>Estudiante</th><th>Curso</th><th>Estado</th></tr>
              </thead>
              <tbody>
                {filas.map((f) => (
                  <tr key={f.linea} className={f.errores.length ? "fila-error" : ""}>
                    <td>{f.linea}</td>
                    <td>{f.datos.nombres} {f.datos.apellidos}</td>
                    <td>{f.datos.curso}</td>
                    <td>{f.errores.length ? <Pill tipo="er">{f.errores.join(", ")}</Pill> : <Pill tipo="ok">Válida</Pill>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <div className="modal-pie">
        <button type="button" className="btn fantasma" onClick={onClose}>Cancelar</button>
        <button type="button" className="btn primario" disabled={!validas} onClick={confirmar}>
          Matricular {validas || ""} estudiantes
        </button>
      </div>
    </Modal>
  );
}

/* ---------- Sección ---------- */
export default function Estudiantes({ bd, refrescar, avisar }) {
  const ejecutar = useEjecutar(avisar, refrescar);
  const [busqueda, setBusqueda] = useState("");
  const [curso, setCurso] = useState("Todos");
  const [modal, setModal] = useState(null); // { tipo: 'form'|'masivo'|'borrar', estudiante }

  const filas = bd.estudiantes
    .filter((e) => curso === "Todos" || e.idCurso === Number(curso))
    .filter((e) => coincide(busqueda, e.nombre, e.documento))
    .map((e) => {
      const matriculas = bd.matriculas.filter((m) => m.idEstudiante === e.id);
      const notas = bd.notas
        .filter((n) => matriculas.some((m) => m.id === n.idMatricula))
        .map((n) => Number(n.calificacion));
      const acudientes = bd.acudienteEstudiante
        .filter((v) => v.idEstudiante === e.id)
        .map((v) => bd.acudientes.find((a) => a.id === v.idAcudiente)?.nombre)
        .filter(Boolean);
      return {
        ...e,
        curso: bd.cursos.find((c) => c.id === e.idCurso)?.nombre ?? "—",
        materias: matriculas.length,
        promedio: promedio(notas),
        asistencia: bd.asistencias.find((a) => a.idEstudiante === e.id)?.porcentaje,
        acudientes,
      };
    });

  function borrar() {
    const { estudiante } = modal;
    const r = ejecutar(() => eliminarEstudiante(estudiante.id), "Estudiante eliminado.");
    if (r.ok) setModal(null);
  }

  return (
    <section aria-labelledby="t-est">
      <Encabezado titulo="Estudiantes" descripcion="Matrícula, datos personales y acceso de los estudiantes.">
        <button type="button" className="btn borde" onClick={() => setModal({ tipo: "masivo" })}>
          <UploadCloud size={16} /> Carga masiva
        </button>
        <button type="button" className="btn primario" onClick={() => setModal({ tipo: "form" })}>
          <Plus size={16} /> Nuevo estudiante
        </button>
      </Encabezado>

      <div className="filtros">
        <Buscador valor={busqueda} onChange={setBusqueda} placeholder="Buscar por nombre o documento" />
        <select aria-label="Filtrar por curso" style={{ width: "auto" }} value={curso} onChange={(e) => setCurso(e.target.value)}>
          <option>Todos</option>
          {bd.cursos.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select>
      </div>

      <div className="tabla-card">
        <table>
          <thead>
            <tr>
              <th>Estudiante</th><th>Curso</th><th>Acudiente</th><th>Materias</th>
              <th>Promedio</th><th>Asistencia</th><th><span className="oculto-visual">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            {filas.map((e) => (
              <tr key={e.id}>
                <td><strong>{e.nombre}</strong><small>{e.tipoDocumento || "TI"} {e.documento}</small></td>
                <td><Pill tipo="info">{e.curso}</Pill></td>
                <td>{e.acudientes.length ? e.acudientes.join(", ") : (e.acudienteNombre || <span className="libre">Sin acudiente</span>)}</td>
                <td>{e.materias}</td>
                <td>{e.promedio === null ? <span className="libre">—</span> : <span className={`nota ${claseNota(e.promedio)}`}>{fmt(e.promedio)}</span>}</td>
                <td>{e.asistencia != null ? `${e.asistencia}%` : <span className="libre">—</span>}</td>
                <td>
                  <div className="fila-acc">
                    <button type="button" className="icon-btn" aria-label={`Editar ${e.nombre}`} onClick={() => setModal({ tipo: "form", estudiante: e })}><Pencil size={15} /></button>
                    <button type="button" className="icon-btn rojo" aria-label={`Eliminar ${e.nombre}`} onClick={() => setModal({ tipo: "borrar", estudiante: e })}><Trash2 size={15} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filas.length === 0 && <Vacio texto="No hay estudiantes que coincidan." />}
      </div>

      {modal?.tipo === "form" && (
        <FormEstudiante bd={bd} estudiante={modal.estudiante} ejecutar={ejecutar} onClose={() => setModal(null)} />
      )}
      {modal?.tipo === "masivo" && (
        <CargaMasiva ejecutar={ejecutar} avisar={avisar} onClose={() => setModal(null)} />
      )}
      {modal?.tipo === "borrar" && (
        <Confirmar
          titulo="Eliminar estudiante"
          mensaje={`Se eliminará a ${modal.estudiante.nombre} junto con su cuenta, sus ${modal.estudiante.materias} matrículas, sus notas y sus vínculos con acudientes. Esta acción no se puede deshacer.`}
          onConfirmar={borrar}
          onCancelar={() => setModal(null)}
        />
      )}
    </section>
  );
}