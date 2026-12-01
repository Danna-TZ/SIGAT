import { useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import {
  Modal, Confirmar, Campo, Encabezado, Pestanas, Vacio, Pill, useEjecutar,
} from "../componentes/Comunes";
import {
  guardarCurso, eliminarCurso, guardarAsignatura, eliminarAsignatura,
  guardarSala, eliminarSala, crearAsignacion, cambiarDocenteAsignacion, eliminarAsignacion,
} from "../../../services/coordinadorService";

/* ---------- Catálogo genérico (cursos, asignaturas, salas) ---------- */
function Catalogo({ singular, plural, lista, detalle, onGuardar, onEliminar, ejecutar }) {
  const [modal, setModal] = useState(null); // { tipo: 'form'|'borrar', item }
  const [nombre, setNombre] = useState("");

  function abrirForm(item) {
    setNombre(item?.nombre ?? "");
    setModal({ tipo: "form", item });
  }

  function enviar(e) {
    e.preventDefault();
    const r = ejecutar(
      () => onGuardar({ id: modal.item?.id, nombre }),
      modal.item ? `${singular} actualizado.` : `${singular} creado.`
    );
    if (r.ok) setModal(null);
  }

  function borrar() {
    ejecutar(() => onEliminar(modal.item.id), `${singular} eliminado.`);
    setModal(null);
  }

  return (
    <>
      <div className="acciones-enc" style={{ marginBottom: 12 }}>
        <button type="button" className="btn primario" onClick={() => abrirForm(null)}>
          <Plus size={16} /> Nuevo {singular.toLowerCase()}
        </button>
      </div>

      <div className="tabla-card">
        <table>
          <thead>
            <tr><th>Nombre</th><th>{detalle.titulo}</th><th><span className="oculto-visual">Acciones</span></th></tr>
          </thead>
          <tbody>
            {lista.map((item) => (
              <tr key={item.id}>
                <td><strong>{item.nombre}</strong></td>
                <td>{detalle.valor(item)}</td>
                <td>
                  <div className="fila-acc">
                    <button type="button" className="icon-btn" aria-label={`Editar ${item.nombre}`} onClick={() => abrirForm(item)}><Pencil size={15} /></button>
                    <button type="button" className="icon-btn rojo" aria-label={`Eliminar ${item.nombre}`} onClick={() => setModal({ tipo: "borrar", item })}><Trash2 size={15} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {lista.length === 0 && <Vacio texto={`No hay ${plural} registrados.`} />}
      </div>

      {modal?.tipo === "form" && (
        <Modal titulo={modal.item ? `Editar ${singular.toLowerCase()}` : `Nuevo ${singular.toLowerCase()}`} onClose={() => setModal(null)} ancho={420}>
          <form onSubmit={enviar} noValidate>
            <Campo etiqueta="Nombre" id="cat-nombre" requerido>
              <input id="cat-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} autoFocus />
            </Campo>
            <div className="modal-pie">
              <button type="button" className="btn fantasma" onClick={() => setModal(null)}>Cancelar</button>
              <button type="submit" className="btn primario">Guardar</button>
            </div>
          </form>
        </Modal>
      )}
      {modal?.tipo === "borrar" && (
        <Confirmar
          titulo={`Eliminar ${singular.toLowerCase()}`}
          mensaje={`¿Eliminar "${modal.item.nombre}"? Si está en uso, el sistema no lo permitirá.`}
          onConfirmar={borrar}
          onCancelar={() => setModal(null)}
        />
      )}
    </>
  );
}

/* ---------- Asignaciones docente ⇄ asignatura ⇄ curso ---------- */
function Asignaciones({ bd, ejecutar }) {
  const [modal, setModal] = useState(null); // { tipo: 'nueva'|'cambiar'|'borrar', fila }
  const [f, setF] = useState({ idCurso: "", idAsignatura: "", idDocente: "" });

  const filas = bd.docenteAsignatura.map((a) => ({
    ...a,
    curso: bd.cursos.find((c) => c.id === a.idCurso)?.nombre ?? "?",
    asignatura: bd.asignaturas.find((s) => s.id === a.idAsignatura)?.nombre ?? "?",
    docente: bd.docentes.find((d) => d.id === a.idDocente)?.nombre ?? "?",
    estudiantes: bd.matriculas.filter((m) => m.idCurso === a.idCurso && m.idAsignatura === a.idAsignatura).length,
    clases: bd.horarios.filter((h) => h.idCurso === a.idCurso && h.idAsignatura === a.idAsignatura).length,
  })).sort((x, y) => x.curso.localeCompare(y.curso) || x.asignatura.localeCompare(y.asignatura));

  const asignaturasLibres = bd.asignaturas.filter(
    (s) => !bd.docenteAsignatura.some((a) => a.idCurso === Number(f.idCurso) && a.idAsignatura === s.id)
  );

  function abrirNueva() {
    setF({ idCurso: bd.cursos[0]?.id ?? "", idAsignatura: "", idDocente: "" });
    setModal({ tipo: "nueva" });
  }
  function abrirCambiar(fila) {
    setF({ idCurso: fila.idCurso, idAsignatura: fila.idAsignatura, idDocente: fila.idDocente });
    setModal({ tipo: "cambiar", fila });
  }

  function enviar(e) {
    e.preventDefault();
    const r = modal.tipo === "nueva"
      ? ejecutar(() => crearAsignacion(f), "Asignación creada; se matriculó a los estudiantes del curso.")
      : ejecutar(() => cambiarDocenteAsignacion(f), "Docente actualizado.");
    if (r.ok) setModal(null);
  }

  function borrar() {
    const { fila } = modal;
    ejecutar(() => eliminarAsignacion(fila.idCurso, fila.idAsignatura), "Asignación eliminada.");
    setModal(null);
  }

  return (
    <>
      <div className="acciones-enc" style={{ marginBottom: 12 }}>
        <button type="button" className="btn primario" onClick={abrirNueva}><Plus size={16} /> Nueva asignación</button>
      </div>

      <div className="tabla-card">
        <table>
          <thead>
            <tr><th>Curso</th><th>Asignatura</th><th>Docente</th><th>Estudiantes</th><th>Clases</th><th><span className="oculto-visual">Acciones</span></th></tr>
          </thead>
          <tbody>
            {filas.map((a) => (
              <tr key={`${a.idCurso}-${a.idAsignatura}`}>
                <td><Pill tipo="info">{a.curso}</Pill></td>
                <td><strong>{a.asignatura}</strong></td>
                <td>{a.docente}</td>
                <td>{a.estudiantes}</td>
                <td>{a.clases}</td>
                <td>
                  <div className="fila-acc">
                    <button type="button" className="btn borde sm" onClick={() => abrirCambiar(a)}>Cambiar docente</button>
                    <button type="button" className="icon-btn rojo" aria-label="Eliminar asignación" onClick={() => setModal({ tipo: "borrar", fila: a })}><Trash2 size={15} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filas.length === 0 && <Vacio texto="No hay asignaciones registradas." />}
      </div>

      {(modal?.tipo === "nueva" || modal?.tipo === "cambiar") && (
        <Modal titulo={modal.tipo === "nueva" ? "Nueva asignación" : "Cambiar docente"} onClose={() => setModal(null)} ancho={460}>
          <form onSubmit={enviar} noValidate>
            <div className="rejilla" style={{ gridTemplateColumns: "1fr" }}>
              {modal.tipo === "nueva" ? (
                <>
                  <Campo etiqueta="Curso" id="as-curso" requerido>
                    <select id="as-curso" value={f.idCurso} onChange={(e) => setF({ ...f, idCurso: e.target.value, idAsignatura: "" })}>
                      {bd.cursos.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                    </select>
                  </Campo>
                  <Campo etiqueta="Asignatura" id="as-asig" requerido ayuda="Solo aparecen las que aún no tienen docente en ese curso.">
                    <select id="as-asig" value={f.idAsignatura} onChange={(e) => setF({ ...f, idAsignatura: e.target.value })}>
                      <option value="">Seleccionar asignatura</option>
                      {asignaturasLibres.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
                    </select>
                  </Campo>
                </>
              ) : (
                <p><strong>{modal.fila.curso}</strong> · {modal.fila.asignatura}</p>
              )}
              <Campo etiqueta="Docente" id="as-doc" requerido>
                <select id="as-doc" value={f.idDocente} onChange={(e) => setF({ ...f, idDocente: e.target.value })}>
                  <option value="">Seleccionar docente</option>
                  {bd.docentes.map((d) => <option key={d.id} value={d.id}>{d.nombre}</option>)}
                </select>
              </Campo>
            </div>
            <div className="modal-pie">
              <button type="button" className="btn fantasma" onClick={() => setModal(null)}>Cancelar</button>
              <button type="submit" className="btn primario">Guardar</button>
            </div>
          </form>
        </Modal>
      )}
      {modal?.tipo === "borrar" && (
        <Confirmar
          titulo="Eliminar asignación"
          mensaje={`Se quitará ${modal.fila.asignatura} de ${modal.fila.curso}. También se eliminarán ${modal.fila.estudiantes} matrículas con sus notas y ${modal.fila.clases} clases del horario. Esta acción no se puede deshacer.`}
          onConfirmar={borrar}
          onCancelar={() => setModal(null)}
        />
      )}
    </>
  );
}

/* ---------- Sección ---------- */
export default function Academico({ bd, refrescar, avisar }) {
  const ejecutar = useEjecutar(avisar, refrescar);
  const [pestana, setPestana] = useState("cursos");

  return (
    <section>
      <Encabezado titulo="Gestión académica" descripcion="Cursos, asignaturas, salas y la asignación de docentes." />
      <Pestanas
        valor={pestana}
        onChange={setPestana}
        items={[["cursos", "Cursos"], ["asignaturas", "Asignaturas"], ["asignaciones", "Asignaciones"], ["salas", "Salas"]]}
      />

      {pestana === "cursos" && (
        <Catalogo
          singular="Curso" plural="cursos" lista={bd.cursos} ejecutar={ejecutar}
          onGuardar={guardarCurso} onEliminar={eliminarCurso}
          detalle={{ titulo: "Estudiantes", valor: (c) => bd.estudiantes.filter((e) => e.idCurso === c.id).length }}
        />
      )}
      {pestana === "asignaturas" && (
        <Catalogo
          singular="Asignatura" plural="asignaturas" lista={bd.asignaturas} ejecutar={ejecutar}
          onGuardar={guardarAsignatura} onEliminar={eliminarAsignatura}
          detalle={{ titulo: "Cursos donde se dicta", valor: (a) => bd.docenteAsignatura.filter((x) => x.idAsignatura === a.id).length }}
        />
      )}
      {pestana === "salas" && (
        <Catalogo
          singular="Sala" plural="salas" lista={bd.salas} ejecutar={ejecutar}
          onGuardar={guardarSala} onEliminar={eliminarSala}
          detalle={{ titulo: "Clases en el horario", valor: (s) => bd.horarios.filter((h) => h.ambiente === s.nombre).length }}
        />
      )}
      {pestana === "asignaciones" && <Asignaciones bd={bd} ejecutar={ejecutar} />}
    </section>
  );
}