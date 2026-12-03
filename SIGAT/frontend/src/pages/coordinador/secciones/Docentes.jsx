import { useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import {
  Modal, Confirmar, Campo, Encabezado, Buscador, Vacio, Pill, coincide, useEjecutar,
} from "../componentes/Comunes";
import { guardarDocente, eliminarDocente, TIPOS_DOC } from "../../../services/coordinadorService";

function FormDocente({ docente, ejecutar, onClose }) {
  const editando = Boolean(docente);
  const [f, setF] = useState({
    nombre: docente?.nombre ?? "",
    tipoDocumento: docente?.tipoDocumento ?? "CC",
    documento: docente?.documento ?? "",
    correo: docente?.correo ?? "",
    telefono: docente?.telefono ?? "",
    especialidad: docente?.especialidad ?? "",
    password: "",
  });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  function enviar(e) {
    e.preventDefault();
    const r = ejecutar(
      () => guardarDocente({ ...f, id: docente?.id }),
      editando ? "Docente actualizado." : "Docente registrado correctamente."
    );
    if (r.ok) onClose();
  }

  return (
    <Modal titulo={editando ? "Editar docente" : "Nuevo docente"} onClose={onClose} ancho={620}>
      <form onSubmit={enviar} noValidate>
        <div className="rejilla">
          <Campo etiqueta="Nombre completo" id="d-nombre" requerido className="span2">
            <input id="d-nombre" value={f.nombre} onChange={set("nombre")} autoFocus />
          </Campo>
          <Campo etiqueta="Tipo de documento" id="d-tipo">
            <select id="d-tipo" value={f.tipoDocumento} onChange={set("tipoDocumento")}>
              {TIPOS_DOC.map((t) => <option key={t}>{t}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Documento" id="d-doc" requerido>
            <input id="d-doc" inputMode="numeric" value={f.documento}
              onChange={(e) => setF({ ...f, documento: e.target.value.replace(/\D/g, "") })} />
          </Campo>
          <Campo etiqueta="Correo electrónico" id="d-correo" requerido>
            <input id="d-correo" type="email" value={f.correo} onChange={set("correo")} />
          </Campo>
          <Campo etiqueta="Teléfono" id="d-tel">
            <input id="d-tel" type="tel" inputMode="tel" value={f.telefono} onChange={set("telefono")} />
          </Campo>
          <Campo etiqueta="Área o especialidad" id="d-esp">
            <input id="d-esp" value={f.especialidad} onChange={set("especialidad")} placeholder="Ej. Matemáticas" />
          </Campo>
          <Campo
            etiqueta={editando ? "Nueva contraseña (opcional)" : "Contraseña inicial"}
            id="d-pass" requerido={!editando}
            ayuda={editando ? "Déjala vacía para no cambiarla." : "Mínimo 6 caracteres."}
          >
            <input id="d-pass" type="text" autoComplete="off" value={f.password} onChange={set("password")} />
          </Campo>
        </div>
        <div className="modal-pie">
          <button type="button" className="btn fantasma" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn primario">{editando ? "Guardar cambios" : "Registrar docente"}</button>
        </div>
      </form>
    </Modal>
  );
}

export default function Docentes({ bd, refrescar, avisar }) {
  const ejecutar = useEjecutar(avisar, refrescar);
  const [busqueda, setBusqueda] = useState("");
  const [modal, setModal] = useState(null);

  const filas = bd.docentes
    .filter((d) => coincide(busqueda, d.nombre, d.documento, d.correo, d.especialidad))
    .map((d) => ({
      ...d,
      asignaciones: bd.docenteAsignatura
        .filter((a) => a.idDocente === d.id)
        .map((a) => `${bd.cursos.find((c) => c.id === a.idCurso)?.nombre ?? "?"} · ${bd.asignaturas.find((s) => s.id === a.idAsignatura)?.nombre ?? "?"}`),
    }));

  function borrar() {
    ejecutar(() => eliminarDocente(modal.docente.id), "Docente eliminado.");
    setModal(null);
  }

  return (
    <section>
      <Encabezado titulo="Docentes" descripcion="Registro y datos de contacto de los docentes.">
        <button type="button" className="btn primario" onClick={() => setModal({ tipo: "form" })}>
          <Plus size={16} /> Nuevo docente
        </button>
      </Encabezado>

      <div className="filtros">
        <Buscador valor={busqueda} onChange={setBusqueda} placeholder="Buscar por nombre, documento o correo" />
      </div>

      <div className="tabla-card">
        <table>
          <thead>
            <tr><th>Docente</th><th>Contacto</th><th>Especialidad</th><th>Asignaciones</th><th><span className="oculto-visual">Acciones</span></th></tr>
          </thead>
          <tbody>
            {filas.map((d) => (
              <tr key={d.id}>
                <td><strong>{d.nombre}</strong><small>{d.tipoDocumento || "CC"} {d.documento}</small></td>
                <td>{d.correo}<small>{d.telefono || "Sin teléfono"}</small></td>
                <td>{d.especialidad || <span className="libre">—</span>}</td>
                <td>
                  {d.asignaciones.length
                    ? d.asignaciones.map((a) => <div key={a}><Pill tipo="info">{a}</Pill></div>)
                    : <span className="libre">Sin asignaciones</span>}
                </td>
                <td>
                  <div className="fila-acc">
                    <button type="button" className="icon-btn" aria-label={`Editar ${d.nombre}`} onClick={() => setModal({ tipo: "form", docente: d })}><Pencil size={15} /></button>
                    <button type="button" className="icon-btn rojo" aria-label={`Eliminar ${d.nombre}`} onClick={() => setModal({ tipo: "borrar", docente: d })}><Trash2 size={15} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filas.length === 0 && <Vacio texto="No hay docentes que coincidan." />}
      </div>

      {modal?.tipo === "form" && <FormDocente docente={modal.docente} ejecutar={ejecutar} onClose={() => setModal(null)} />}
      {modal?.tipo === "borrar" && (
        <Confirmar
          titulo="Eliminar docente"
          mensaje={`Se eliminará a ${modal.docente.nombre} y su cuenta de acceso. Si tiene asignaturas o clases asignadas, el sistema no lo permitirá hasta que las reasignes.`}
          onConfirmar={borrar}
          onCancelar={() => setModal(null)}
        />
      )}
    </section>
  );
}