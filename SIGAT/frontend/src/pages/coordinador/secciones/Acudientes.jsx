import { useState } from "react";
import { Plus, Pencil, Trash2, Users } from "lucide-react";
import {
  Modal, Confirmar, Campo, Encabezado, Buscador, Vacio, Pill, coincide, useEjecutar,
} from "../componentes/Comunes";
import {
  guardarAcudiente, eliminarAcudiente, vincularAcudiente, desvincularAcudiente,
  TIPOS_DOC, PARENTESCOS,
} from "../../../services/coordinadorService";

function FormAcudiente({ acudiente, ejecutar, onClose }) {
  const editando = Boolean(acudiente);
  const [f, setF] = useState({
    nombre: acudiente?.nombre ?? "",
    tipoDocumento: acudiente?.tipoDocumento ?? "CC",
    documento: acudiente?.documento ?? "",
    correo: acudiente?.correo ?? "",
    telefono: acudiente?.telefono ?? "",
    password: "",
  });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  function enviar(e) {
    e.preventDefault();
    const r = ejecutar(
      () => guardarAcudiente({ ...f, id: acudiente?.id }),
      editando ? "Acudiente actualizado." : "Acudiente registrado correctamente."
    );
    if (r.ok) onClose();
  }

  return (
    <Modal titulo={editando ? "Editar acudiente" : "Nuevo acudiente"} onClose={onClose} ancho={620}>
      <form onSubmit={enviar} noValidate>
        <div className="rejilla">
          <Campo etiqueta="Nombre completo" id="a-nombre" requerido className="span2">
            <input id="a-nombre" value={f.nombre} onChange={set("nombre")} autoFocus />
          </Campo>
          <Campo etiqueta="Tipo de documento" id="a-tipo">
            <select id="a-tipo" value={f.tipoDocumento} onChange={set("tipoDocumento")}>
              {TIPOS_DOC.map((t) => <option key={t}>{t}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Documento" id="a-doc" requerido>
            <input id="a-doc" inputMode="numeric" value={f.documento}
              onChange={(e) => setF({ ...f, documento: e.target.value.replace(/\D/g, "") })} />
          </Campo>
          <Campo etiqueta="Correo electrónico" id="a-correo" requerido>
            <input id="a-correo" type="email" value={f.correo} onChange={set("correo")} />
          </Campo>
          <Campo etiqueta="Teléfono" id="a-tel">
            <input id="a-tel" type="tel" inputMode="tel" value={f.telefono} onChange={set("telefono")} />
          </Campo>
          <Campo
            etiqueta={editando ? "Nueva contraseña (opcional)" : "Contraseña inicial"}
            id="a-pass" requerido={!editando}
            ayuda={editando ? "Déjala vacía para no cambiarla." : "Mínimo 6 caracteres."}
          >
            <input id="a-pass" type="text" autoComplete="off" value={f.password} onChange={set("password")} />
          </Campo>
        </div>
        <div className="modal-pie">
          <button type="button" className="btn fantasma" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn primario">{editando ? "Guardar cambios" : "Registrar acudiente"}</button>
        </div>
      </form>
    </Modal>
  );
}

function Vinculos({ bd, idAcudiente, ejecutar, onClose }) {
  const acudiente = bd.acudientes.find((a) => a.id === idAcudiente);
  const [idEstudiante, setIdEstudiante] = useState("");
  const [parentesco, setParentesco] = useState("Madre");

  const vinculados = bd.acudienteEstudiante
    .filter((v) => v.idAcudiente === idAcudiente)
    .map((v) => ({ ...v, estudiante: bd.estudiantes.find((e) => e.id === v.idEstudiante) }))
    .filter((v) => v.estudiante);
  const disponibles = bd.estudiantes.filter((e) => !vinculados.some((v) => v.idEstudiante === e.id));

  function agregar() {
    const r = ejecutar(
      () => vincularAcudiente({ idAcudiente, idEstudiante, parentesco }),
      "Estudiante vinculado."
    );
    if (r.ok) setIdEstudiante("");
  }

  return (
    <Modal titulo={`Estudiantes a cargo de ${acudiente?.nombre ?? ""}`} onClose={onClose} ancho={560}>
      {vinculados.length === 0 && <p className="vacio">Este acudiente aún no tiene estudiantes vinculados.</p>}
      <div className="lista-simple">
        {vinculados.map((v) => (
          <div key={v.idEstudiante}>
            <span>
              <strong>{v.estudiante.nombre}</strong>{" "}
              <Pill tipo="gris">{v.parentesco}</Pill>
              <small>{bd.cursos.find((c) => c.id === v.estudiante.idCurso)?.nombre}</small>
            </span>
            <button type="button" className="btn fantasma sm"
              onClick={() => ejecutar(() => desvincularAcudiente(idAcudiente, v.idEstudiante), "Vínculo eliminado.")}>
              Quitar
            </button>
          </div>
        ))}
      </div>

      <div className="rejilla" style={{ marginTop: 16, alignItems: "end" }}>
        <Campo etiqueta="Vincular estudiante" id="v-est">
          <select id="v-est" value={idEstudiante} onChange={(e) => setIdEstudiante(e.target.value)}>
            <option value="">Seleccionar estudiante</option>
            {disponibles.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
          </select>
        </Campo>
        <Campo etiqueta="Parentesco" id="v-par">
          <select id="v-par" value={parentesco} onChange={(e) => setParentesco(e.target.value)}>
            {PARENTESCOS.map((p) => <option key={p}>{p}</option>)}
          </select>
        </Campo>
      </div>
      <div className="modal-pie">
        <button type="button" className="btn fantasma" onClick={onClose}>Cerrar</button>
        <button type="button" className="btn primario" disabled={!idEstudiante} onClick={agregar}>Vincular</button>
      </div>
    </Modal>
  );
}

export default function Acudientes({ bd, refrescar, avisar }) {
  const ejecutar = useEjecutar(avisar, refrescar);
  const [busqueda, setBusqueda] = useState("");
  const [modal, setModal] = useState(null);

  const filas = bd.acudientes
    .filter((a) => coincide(busqueda, a.nombre, a.documento, a.correo))
    .map((a) => ({
      ...a,
      hijos: bd.acudienteEstudiante
        .filter((v) => v.idAcudiente === a.id)
        .map((v) => ({ nombre: bd.estudiantes.find((e) => e.id === v.idEstudiante)?.nombre, parentesco: v.parentesco }))
        .filter((h) => h.nombre),
    }));

  function borrar() {
    const r = ejecutar(() => eliminarAcudiente(modal.acudiente.id), "Acudiente eliminado.");
    if (r.ok) setModal(null);
  }

  return (
    <section>
      <Encabezado titulo="Acudientes" descripcion="Padres de familia y los estudiantes que tienen a cargo.">
        <button type="button" className="btn primario" onClick={() => setModal({ tipo: "form" })}>
          <Plus size={16} /> Nuevo acudiente
        </button>
      </Encabezado>

      <div className="filtros">
        <Buscador valor={busqueda} onChange={setBusqueda} placeholder="Buscar por nombre, documento o correo" />
      </div>

      <div className="tabla-card">
        <table>
          <thead>
            <tr><th>Acudiente</th><th>Contacto</th><th>Estudiantes a cargo</th><th><span className="oculto-visual">Acciones</span></th></tr>
          </thead>
          <tbody>
            {filas.map((a) => (
              <tr key={a.id}>
                <td><strong>{a.nombre}</strong><small>{a.tipoDocumento || "CC"} {a.documento}</small></td>
                <td>{a.correo}<small>{a.telefono || "Sin teléfono"}</small></td>
                <td>
                  {a.hijos.length
                    ? a.hijos.map((h) => <div key={h.nombre}>{h.nombre} <span className="muted">({h.parentesco})</span></div>)
                    : <span className="libre">Sin vínculos</span>}
                </td>
                <td>
                  <div className="fila-acc">
                    <button type="button" className="btn borde sm" onClick={() => setModal({ tipo: "vinculos", id: a.id })}><Users size={14} /> Vínculos</button>
                    <button type="button" className="icon-btn" aria-label={`Editar ${a.nombre}`} onClick={() => setModal({ tipo: "form", acudiente: a })}><Pencil size={15} /></button>
                    <button type="button" className="icon-btn rojo" aria-label={`Eliminar ${a.nombre}`} onClick={() => setModal({ tipo: "borrar", acudiente: a })}><Trash2 size={15} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filas.length === 0 && <Vacio texto="No hay acudientes que coincidan." />}
      </div>

      {modal?.tipo === "form" && <FormAcudiente acudiente={modal.acudiente} ejecutar={ejecutar} onClose={() => setModal(null)} />}
      {modal?.tipo === "vinculos" && <Vinculos bd={bd} idAcudiente={modal.id} ejecutar={ejecutar} onClose={() => setModal(null)} />}
      {modal?.tipo === "borrar" && (
        <Confirmar
          titulo="Eliminar acudiente"
          mensaje={`Se eliminará a ${modal.acudiente.nombre}, su cuenta de acceso y sus vínculos con estudiantes. Los estudiantes no se eliminan.`}
          onConfirmar={borrar}
          onCancelar={() => setModal(null)}
        />
      )}
    </section>
  );
}