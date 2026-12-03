import { useState } from "react";
import { Plus } from "lucide-react";
import { Modal, Confirmar, Campo, Encabezado, Vacio, useEjecutar } from "../componentes/Comunes";
import { guardarHorario, eliminarHorario, DIAS, HORAS } from "../../../services/coordinadorService";

const PALETA = [
  ["#2f6fd6", "#e8effc"], ["#e08a1e", "#fdf0dc"], ["#3a9b2e", "#e6f5df"],
  ["#d6336c", "#fbe3ec"], ["#8e44ad", "#f1e4f6"], ["#17a2b8", "#dff4f7"],
];

function FormClase({ bd, clase, inicial, ejecutar, onClose, onBorrar }) {
  const editando = Boolean(clase?.id);
  const [f, setF] = useState({
    idCurso: clase?.idCurso ?? inicial?.idCurso ?? bd.cursos[0]?.id ?? "",
    idAsignatura: clase?.idAsignatura ?? "",
    dia: clase?.dia ?? inicial?.dia ?? DIAS[0],
    hora: clase?.hora ?? inicial?.hora ?? HORAS[0],
    ambiente: clase?.ambiente ?? bd.salas[0]?.nombre ?? "",
  });

  // Solo las asignaturas que tienen docente en el curso elegido
  const asignaciones = bd.docenteAsignatura.filter((a) => a.idCurso === Number(f.idCurso));
  const asignacion = asignaciones.find((a) => a.idAsignatura === Number(f.idAsignatura));
  const docente = bd.docentes.find((d) => d.id === asignacion?.idDocente);

  function enviar(e) {
    e.preventDefault();
    const r = ejecutar(() => guardarHorario({ ...f, id: clase?.id }), editando ? "Clase actualizada." : "Clase programada.");
    if (r.ok) onClose();
  }

  return (
    <Modal titulo={editando ? "Editar clase" : "Programar clase"} onClose={onClose} ancho={560}>
      <form onSubmit={enviar} noValidate>
        <div className="rejilla">
          <Campo etiqueta="Curso" id="h-curso" requerido>
            <select id="h-curso" value={f.idCurso} onChange={(e) => setF({ ...f, idCurso: e.target.value, idAsignatura: "" })}>
              {bd.cursos.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Asignatura" id="h-asig" requerido>
            <select id="h-asig" value={f.idAsignatura} onChange={(e) => setF({ ...f, idAsignatura: e.target.value })}>
              <option value="">Seleccionar asignatura</option>
              {asignaciones.map((a) => (
                <option key={a.idAsignatura} value={a.idAsignatura}>
                  {bd.asignaturas.find((s) => s.id === a.idAsignatura)?.nombre}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Docente" id="h-doc" ayuda="Sale de la asignación del curso (Académico → Asignaciones).">
            <input id="h-doc" readOnly value={docente?.nombre ?? "—"} />
          </Campo>
          <Campo etiqueta="Sala" id="h-sala" requerido>
            <select id="h-sala" value={f.ambiente} onChange={(e) => setF({ ...f, ambiente: e.target.value })}>
              {bd.salas.map((s) => <option key={s.id}>{s.nombre}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Día" id="h-dia" requerido>
            <select id="h-dia" value={f.dia} onChange={(e) => setF({ ...f, dia: e.target.value })}>
              {DIAS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Hora" id="h-hora" requerido>
            <select id="h-hora" value={f.hora} onChange={(e) => setF({ ...f, hora: e.target.value })}>
              {HORAS.map((h) => <option key={h}>{h}</option>)}
            </select>
          </Campo>
        </div>
        <div className="modal-pie">
          {editando && <button type="button" className="btn peligro" style={{ marginRight: "auto" }} onClick={onBorrar}>Eliminar clase</button>}
          <button type="button" className="btn fantasma" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn primario">Guardar</button>
        </div>
      </form>
    </Modal>
  );
}

export default function Horarios({ bd, refrescar, avisar }) {
  const ejecutar = useEjecutar(avisar, refrescar);
  const [curso, setCurso] = useState("Todos");
  const [docente, setDocente] = useState("Todos");
  const [sala, setSala] = useState("Todas");
  const [modal, setModal] = useState(null); // { tipo: 'form'|'borrar', clase, inicial }

  const visibles = bd.horarios
    .filter((h) => curso === "Todos" || h.idCurso === Number(curso))
    .filter((h) => docente === "Todos" || h.idDocente === Number(docente))
    .filter((h) => sala === "Todas" || h.ambiente === sala);

  const claseEn = (dia, hora) => visibles.filter((h) => h.dia === dia && h.hora === hora);

  function borrar() {
    ejecutar(() => eliminarHorario(modal.clase.id), "Clase eliminada.");
    setModal(null);
  }

  return (
    <section>
      <Encabezado titulo="Horarios" descripcion="Programa las clases; el sistema evita cruces de curso, docente y sala.">
        <button type="button" className="btn primario" onClick={() => setModal({ tipo: "form", inicial: curso !== "Todos" ? { idCurso: Number(curso) } : undefined })}>
          <Plus size={16} /> Programar clase
        </button>
      </Encabezado>

      <div className="filtros">
        <select aria-label="Curso" style={{ width: "auto" }} value={curso} onChange={(e) => setCurso(e.target.value)}>
          <option>Todos</option>
          {bd.cursos.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select>
        <select aria-label="Docente" style={{ width: "auto" }} value={docente} onChange={(e) => setDocente(e.target.value)}>
          <option>Todos</option>
          {bd.docentes.map((d) => <option key={d.id} value={d.id}>{d.nombre}</option>)}
        </select>
        <select aria-label="Sala" style={{ width: "auto" }} value={sala} onChange={(e) => setSala(e.target.value)}>
          <option>Todas</option>
          {bd.salas.map((s) => <option key={s.id}>{s.nombre}</option>)}
        </select>
      </div>

      <div className="tabla-card">
        <table className="tabla-horario">
          <thead>
            <tr><th>Hora</th>{DIAS.map((d) => <th key={d}>{d}</th>)}</tr>
          </thead>
          <tbody>
            {HORAS.map((hora) => (
              <tr key={hora}>
                <td className="hora">{hora}</td>
                {DIAS.map((dia) => {
                  const clases = claseEn(dia, hora);
                  return (
                    <td key={dia}>
                      {clases.map((h) => {
                        const [c, fondo] = PALETA[(Number(h.idAsignatura) || 0) % PALETA.length];
                        return (
                          <button key={h.id} type="button" className="clase" style={{ "--c": c, "--bg": fondo }}
                            onClick={() => setModal({ tipo: "form", clase: h })}>
                            <strong>{bd.asignaturas.find((a) => a.id === h.idAsignatura)?.nombre}</strong>
                            <span>{bd.cursos.find((x) => x.id === h.idCurso)?.nombre} · {h.ambiente}</span>
                            <span>{bd.docentes.find((d) => d.id === h.idDocente)?.nombre}</span>
                          </button>
                        );
                      })}
                      {clases.length === 0 && (
                        <button type="button" className="celda-libre" aria-label={`Programar clase el ${dia} a las ${hora}`}
                          onClick={() => setModal({ tipo: "form", inicial: { dia, hora, idCurso: curso !== "Todos" ? Number(curso) : undefined } })}>
                          +
                        </button>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {bd.horarios.length === 0 && <Vacio texto="Aún no hay clases programadas." />}

      {modal?.tipo === "form" && (
        <FormClase bd={bd} clase={modal.clase} inicial={modal.inicial} ejecutar={ejecutar}
          onClose={() => setModal(null)} onBorrar={() => setModal({ tipo: "borrar", clase: modal.clase })} />
      )}
      {modal?.tipo === "borrar" && (
        <Confirmar titulo="Eliminar clase"
          mensaje={`Se eliminará la clase del ${modal.clase.dia} a las ${modal.clase.hora}.`}
          onConfirmar={borrar} onCancelar={() => setModal(null)} />
      )}
    </section>
  );
}