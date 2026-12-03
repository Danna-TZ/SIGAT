import { useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { Modal, Confirmar, Campo, Encabezado, Vacio, Pill, useEjecutar } from "../componentes/Comunes";
import { guardarComunicado, eliminarComunicado } from "../../../services/coordinadorService";

function FormComunicado({ comunicado, ejecutar, onClose }) {
  const editando = Boolean(comunicado);
  const [f, setF] = useState({
    titulo: comunicado?.titulo ?? "",
    texto: comunicado?.texto ?? "",
    fecha: comunicado?.fecha ?? new Date().toISOString().slice(0, 10),
    nuevo: comunicado?.nuevo ?? true,
  });

  function enviar(e) {
    e.preventDefault();
    const r = ejecutar(
      () => guardarComunicado({ ...f, id: comunicado?.id }),
      editando ? "Comunicado actualizado." : "Comunicado publicado."
    );
    if (r.ok) onClose();
  }

  return (
    <Modal titulo={editando ? "Editar comunicado" : "Nuevo comunicado"} onClose={onClose} ancho={540}>
      <form onSubmit={enviar} noValidate>
        <div className="rejilla">
          <Campo etiqueta="Título" id="c-titulo" requerido className="span2">
            <input id="c-titulo" value={f.titulo} onChange={(e) => setF({ ...f, titulo: e.target.value })} autoFocus />
          </Campo>
          <Campo etiqueta="Contenido" id="c-texto" requerido className="span2">
            <textarea id="c-texto" value={f.texto} onChange={(e) => setF({ ...f, texto: e.target.value })} />
          </Campo>
          <Campo etiqueta="Fecha" id="c-fecha">
            <input id="c-fecha" type="date" value={f.fecha} onChange={(e) => setF({ ...f, fecha: e.target.value })} />
          </Campo>
          <label className="check" style={{ alignSelf: "end", paddingBottom: 10 }}>
            <input type="checkbox" checked={f.nuevo} onChange={(e) => setF({ ...f, nuevo: e.target.checked })} />
            Marcar como nuevo
          </label>
        </div>
        <div className="modal-pie">
          <button type="button" className="btn fantasma" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn primario">{editando ? "Guardar cambios" : "Publicar"}</button>
        </div>
      </form>
    </Modal>
  );
}

export default function Comunicados({ bd, refrescar, avisar }) {
  const ejecutar = useEjecutar(avisar, refrescar);
  const [modal, setModal] = useState(null);

  const lista = [...bd.comunicados].sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));

  function borrar() {
    ejecutar(() => eliminarComunicado(modal.comunicado.id), "Comunicado eliminado.");
    setModal(null);
  }

  return (
    <section>
      <Encabezado titulo="Comunicados" descripcion="Los comunicados se muestran en el portal de los estudiantes.">
        <button type="button" className="btn primario" onClick={() => setModal({ tipo: "form" })}>
          <Plus size={16} /> Nuevo comunicado
        </button>
      </Encabezado>

      <div className="tabla-card">
        {lista.map((c) => (
          <div key={c.id} style={{ display: "flex", gap: 12, justifyContent: "space-between", alignItems: "flex-start", padding: "14px 16px", borderBottom: "1px solid #eef1f4" }}>
            <div>
              <strong>{c.titulo}</strong> {c.nuevo && <Pill tipo="ok">Nuevo</Pill>}
              <p className="muted" style={{ marginTop: 3 }}>{c.texto}</p>
              <small>{c.fecha}</small>
            </div>
            <div className="fila-acc" style={{ flex: "none" }}>
              <button type="button" className="icon-btn" aria-label={`Editar ${c.titulo}`} onClick={() => setModal({ tipo: "form", comunicado: c })}><Pencil size={15} /></button>
              <button type="button" className="icon-btn rojo" aria-label={`Eliminar ${c.titulo}`} onClick={() => setModal({ tipo: "borrar", comunicado: c })}><Trash2 size={15} /></button>
            </div>
          </div>
        ))}
        {lista.length === 0 && <Vacio texto="No hay comunicados publicados." />}
      </div>

      {modal?.tipo === "form" && <FormComunicado comunicado={modal.comunicado} ejecutar={ejecutar} onClose={() => setModal(null)} />}
      {modal?.tipo === "borrar" && (
        <Confirmar titulo="Eliminar comunicado" mensaje={`¿Eliminar el comunicado "${modal.comunicado.titulo}"?`}
          onConfirmar={borrar} onCancelar={() => setModal(null)} />
      )}
    </section>
  );
}