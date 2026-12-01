import { useState } from "react";
import { Plus, Pencil, Trash2, Eye } from "lucide-react";
import {
  Modal, Confirmar, Campo, Encabezado, Buscador, Pestanas, Chips, Vacio, Pill,
  formatoFecha, formatoHora, coincide, useEjecutar,
} from "../componentes/Comunes";
import {
  guardarReporte, eliminarReporte, actualizarSeguimiento, estadoSeguimiento,
  ESTADOS_SEGUIMIENTO,
} from "../../../services/coordinadorService";

const ELEMENTOS = [
  ["pcs", "PCs funcionando"],
  ["sillas", "Sillas completas"],
  ["aire", "Aire acondicionado"],
  ["videobeam", "Video beam"],
  ["tablero", "Tablero"],
];

const tipoSeguimiento = { Pendiente: "er", "En proceso": "wa", Resuelta: "ok" };

const autorDe = (bd, r) =>
  bd.docentes.find((d) => d.id === r.idDocente)?.nombre ?? r.reportadoPor ?? "Coordinación";

/* ---------- Formulario de reporte ---------- */
function FormReporte({ bd, reporte, ejecutar, onClose }) {
  const editando = Boolean(reporte);
  const [f, setF] = useState({
    sala: reporte?.sala ?? bd.salas[0]?.nombre ?? "",
    estado: reporte?.estado ?? "Bueno",
    descripcion: reporte?.descripcion ?? "",
  });

  function enviar(e) {
    e.preventDefault();
    const r = ejecutar(
      () => guardarReporte({ ...f, id: reporte?.id }),
      editando ? "Reporte actualizado." : "Reporte registrado."
    );
    if (r.ok) onClose();
  }

  return (
    <Modal titulo={editando ? "Editar reporte" : "Nuevo reporte"} onClose={onClose} ancho={520}>
      <form onSubmit={enviar} noValidate>
        <div className="rejilla">
          <Campo etiqueta="Sala" id="r-sala" requerido>
            <select id="r-sala" value={f.sala} onChange={(e) => setF({ ...f, sala: e.target.value })}>
              {bd.salas.map((s) => <option key={s.id}>{s.nombre}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Estado" id="r-estado" requerido>
            <select id="r-estado" value={f.estado} onChange={(e) => setF({ ...f, estado: e.target.value })}>
              <option>Bueno</option>
              <option>Con novedad</option>
            </select>
          </Campo>
          <Campo etiqueta="Descripción" id="r-desc" requerido className="span2" ayuda="Mínimo 10 caracteres.">
            <textarea id="r-desc" value={f.descripcion} onChange={(e) => setF({ ...f, descripcion: e.target.value })} autoFocus />
          </Campo>
        </div>
        <div className="modal-pie">
          <button type="button" className="btn fantasma" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn primario">Guardar</button>
        </div>
      </form>
    </Modal>
  );
}

function DetalleReporte({ bd, reporte, onClose }) {
  const verificados = ELEMENTOS.filter(([id]) => reporte.elementos?.[id]).map(([, t]) => t);
  const seg = estadoSeguimiento(reporte);
  return (
    <Modal titulo="Detalle del reporte" onClose={onClose} ancho={500}>
      <div className="kv"><span>Fecha</span><span>{formatoFecha(reporte.fecha)} · {formatoHora(reporte.fecha)}</span></div>
      <div className="kv"><span>Sala</span><span>{reporte.sala}</span></div>
      <div className="kv"><span>Reportado por</span><span>{autorDe(bd, reporte)}</span></div>
      <div className="kv"><span>Estado</span><span><Pill tipo={reporte.estado === "Bueno" ? "ok" : "er"}>{reporte.estado}</Pill></span></div>
      <div className="kv"><span>Descripción</span><span>{reporte.descripcion}</span></div>
      <div className="kv"><span>Verificados</span><span>{verificados.join(", ") || "Sin elementos marcados"}</span></div>
      <div className="kv"><span>Foto</span><span>{reporte.foto || "No adjunta"}</span></div>
      {seg && (
        <>
          <div className="kv"><span>Seguimiento</span><span><Pill tipo={tipoSeguimiento[seg]}>{seg}</Pill></span></div>
          <div className="kv"><span>Notas</span><span>{reporte.seguimiento?.nota || "Sin seguimiento"}</span></div>
        </>
      )}
      <div className="modal-pie"><button type="button" className="btn borde" onClick={onClose}>Cerrar</button></div>
    </Modal>
  );
}

function FormSeguimiento({ reporte, ejecutar, onClose }) {
  const [f, setF] = useState({
    estado: estadoSeguimiento(reporte),
    nota: reporte.seguimiento?.nota ?? "",
  });

  function enviar(e) {
    e.preventDefault();
    const r = ejecutar(() => actualizarSeguimiento(reporte.id, f), "Novedad actualizada.");
    if (r.ok) onClose();
  }

  return (
    <Modal titulo="Actualizar novedad" onClose={onClose} ancho={500}>
      <p className="muted" style={{ marginBottom: 14 }}>{reporte.sala} · {formatoFecha(reporte.fecha)}: {reporte.descripcion}</p>
      <form onSubmit={enviar} noValidate>
        <div className="rejilla" style={{ gridTemplateColumns: "1fr" }}>
          <Campo etiqueta="Estado" id="s-estado">
            <select id="s-estado" value={f.estado} onChange={(e) => setF({ ...f, estado: e.target.value })}>
              {ESTADOS_SEGUIMIENTO.map((s) => <option key={s}>{s}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Seguimiento: ¿qué falta o qué se hizo?" id="s-nota">
            <textarea id="s-nota" value={f.nota} onChange={(e) => setF({ ...f, nota: e.target.value })} autoFocus />
          </Campo>
        </div>
        <div className="modal-pie">
          <button type="button" className="btn fantasma" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn primario">Guardar</button>
        </div>
      </form>
    </Modal>
  );
}

/* ---------- Pestaña: historial ---------- */
function Historial({ bd, ejecutar }) {
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("Todos");
  const [sala, setSala] = useState("Todas");
  const [modal, setModal] = useState(null); // { tipo, reporte }

  const lista = [...bd.novedades]
    .sort((a, b) => new Date(b.fecha) - new Date(a.fecha))
    .filter((r) => estado === "Todos" || r.estado === estado)
    .filter((r) => sala === "Todas" || r.sala === sala)
    .filter((r) => coincide(busqueda, r.descripcion, r.sala, autorDe(bd, r)));

  function borrar() {
    ejecutar(() => eliminarReporte(modal.reporte.id), "Reporte eliminado.");
    setModal(null);
  }

  return (
    <>
      <div className="filtros">
        <Buscador valor={busqueda} onChange={setBusqueda} placeholder="Buscar en reportes" />
        <select aria-label="Estado" style={{ width: "auto" }} value={estado} onChange={(e) => setEstado(e.target.value)}>
          <option>Todos</option><option>Bueno</option><option>Con novedad</option>
        </select>
        <select aria-label="Sala" style={{ width: "auto" }} value={sala} onChange={(e) => setSala(e.target.value)}>
          <option>Todas</option>
          {bd.salas.map((s) => <option key={s.id}>{s.nombre}</option>)}
        </select>
        <button type="button" className="btn primario" style={{ marginLeft: "auto" }} onClick={() => setModal({ tipo: "form" })}>
          <Plus size={16} /> Nuevo reporte
        </button>
      </div>

      <div className="tabla-card">
        <table>
          <thead>
            <tr><th>Fecha / hora</th><th>Sala</th><th>Reportó</th><th>Estado</th><th>Descripción</th><th><span className="oculto-visual">Acciones</span></th></tr>
          </thead>
          <tbody>
            {lista.map((r) => (
              <tr key={r.id}>
                <td><strong>{formatoFecha(r.fecha)}</strong><small>{formatoHora(r.fecha)}</small></td>
                <td>{r.sala}</td>
                <td>{autorDe(bd, r)}</td>
                <td><Pill tipo={r.estado === "Bueno" ? "ok" : "er"}>{r.estado}</Pill></td>
                <td className="muted" style={{ maxWidth: 260 }}>{r.descripcion}</td>
                <td>
                  <div className="fila-acc">
                    <button type="button" className="icon-btn" aria-label="Ver detalle" onClick={() => setModal({ tipo: "ver", reporte: r })}><Eye size={15} /></button>
                    <button type="button" className="icon-btn" aria-label="Editar reporte" onClick={() => setModal({ tipo: "form", reporte: r })}><Pencil size={15} /></button>
                    <button type="button" className="icon-btn rojo" aria-label="Eliminar reporte" onClick={() => setModal({ tipo: "borrar", reporte: r })}><Trash2 size={15} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {lista.length === 0 && <Vacio texto="No hay reportes que coincidan." />}
      </div>

      {modal?.tipo === "form" && <FormReporte bd={bd} reporte={modal.reporte} ejecutar={ejecutar} onClose={() => setModal(null)} />}
      {modal?.tipo === "ver" && <DetalleReporte bd={bd} reporte={modal.reporte} onClose={() => setModal(null)} />}
      {modal?.tipo === "borrar" && (
        <Confirmar titulo="Eliminar reporte"
          mensaje={`Se eliminará el reporte de ${modal.reporte.sala} del ${formatoFecha(modal.reporte.fecha)} junto con su seguimiento.`}
          onConfirmar={borrar} onCancelar={() => setModal(null)} />
      )}
    </>
  );
}

/* ---------- Pestaña: seguimiento de novedades ---------- */
function Seguimiento({ bd, ejecutar }) {
  const [filtro, setFiltro] = useState("Todas");
  const [editando, setEditando] = useState(null);

  const novedades = bd.novedades
    .filter((r) => r.estado === "Con novedad")
    .sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
  const lista = novedades.filter((r) => filtro === "Todas" || estadoSeguimiento(r) === filtro);

  return (
    <>
      <div className="stats" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
        {ESTADOS_SEGUIMIENTO.map((e) => (
          <div className="stat" key={e}>
            <small>{e}</small>
            <div className="valor">{novedades.filter((r) => estadoSeguimiento(r) === e).length}</div>
          </div>
        ))}
      </div>

      <div className="filtros">
        <Chips opciones={["Todas", ...ESTADOS_SEGUIMIENTO]} valor={filtro} onChange={setFiltro} />
      </div>

      <div className="tabla-card">
        <table>
          <thead>
            <tr><th>Reporte</th><th>Sala</th><th>Novedad</th><th>Estado</th><th>Seguimiento</th><th><span className="oculto-visual">Acciones</span></th></tr>
          </thead>
          <tbody>
            {lista.map((r) => {
              const est = estadoSeguimiento(r);
              return (
                <tr key={r.id}>
                  <td><strong>{formatoFecha(r.fecha)}</strong><small>{formatoHora(r.fecha)}</small></td>
                  <td>{r.sala}</td>
                  <td className="muted" style={{ maxWidth: 240 }}>{r.descripcion}</td>
                  <td><Pill tipo={tipoSeguimiento[est]}>{est}</Pill><small>Act. {r.seguimiento?.actualizado ?? "—"}</small></td>
                  <td style={{ maxWidth: 240 }}>{r.seguimiento?.nota || <span className="libre">Sin seguimiento</span>}</td>
                  <td><div className="fila-acc"><button type="button" className="btn borde sm" onClick={() => setEditando(r)}>Actualizar</button></div></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {lista.length === 0 && <Vacio texto="No hay novedades en este estado." />}
      </div>

      {editando && <FormSeguimiento reporte={editando} ejecutar={ejecutar} onClose={() => setEditando(null)} />}
    </>
  );
}

export default function Reportes({ bd, refrescar, avisar }) {
  const ejecutar = useEjecutar(avisar, refrescar);
  const [pestana, setPestana] = useState("historial");

  return (
    <section>
      <Encabezado titulo="Reportes de salas" descripcion="Historial de reportes de los docentes y seguimiento de las novedades." />
      <Pestanas valor={pestana} onChange={setPestana} items={[["historial", "Historial"], ["seguimiento", "Seguimiento de novedades"]]} />
      {pestana === "historial" ? <Historial bd={bd} ejecutar={ejecutar} /> : <Seguimiento bd={bd} ejecutar={ejecutar} />}
    </section>
  );
}