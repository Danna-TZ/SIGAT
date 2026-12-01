import { useState } from "react";
import { Plus, Pencil, Trash2, KeyRound } from "lucide-react";
import {
  Modal, Confirmar, Campo, Encabezado, Buscador, Chips, Vacio, Pill, coincide, useEjecutar,
} from "../componentes/Comunes";
import {
  nombreDeUsuario, cambiarPassword, alternarCuenta, guardarCoordinador, eliminarCoordinador,
} from "../../../services/coordinadorService";

const ETIQUETA_ROL = {
  estudiante: "Estudiante", docente: "Docente", acudiente: "Acudiente", coordinador: "Coordinador",
};

function FormPassword({ cuenta, nombre, ejecutar, onClose }) {
  const [password, setPassword] = useState("");

  function enviar(e) {
    e.preventDefault();
    const r = ejecutar(() => cambiarPassword(cuenta.id, password), "Contraseña actualizada.");
    if (r.ok) onClose();
  }

  return (
    <Modal titulo="Cambiar contraseña" onClose={onClose} ancho={420}>
      <p style={{ marginBottom: 12 }}><strong>{nombre}</strong><small>{ETIQUETA_ROL[cuenta.rol]} · {cuenta.documento}</small></p>
      <form onSubmit={enviar} noValidate>
        <Campo etiqueta="Nueva contraseña" id="u-pass" requerido ayuda="Mínimo 6 caracteres.">
          <input id="u-pass" type="text" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus />
        </Campo>
        <div className="modal-pie">
          <button type="button" className="btn fantasma" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn primario">Guardar</button>
        </div>
      </form>
    </Modal>
  );
}

function FormCoordinador({ coordinador, ejecutar, onClose }) {
  const editando = Boolean(coordinador);
  const [f, setF] = useState({
    nombre: coordinador?.nombre ?? "",
    documento: coordinador?.documento ?? "",
    correo: coordinador?.correo ?? "",
    password: "",
  });

  function enviar(e) {
    e.preventDefault();
    const r = ejecutar(
      () => guardarCoordinador({ ...f, id: coordinador?.id }),
      editando ? "Coordinador actualizado." : "Coordinador registrado."
    );
    if (r.ok) onClose();
  }

  return (
    <Modal titulo={editando ? "Editar coordinador" : "Nuevo coordinador"} onClose={onClose} ancho={520}>
      <form onSubmit={enviar} noValidate>
        <div className="rejilla">
          <Campo etiqueta="Nombre completo" id="k-nombre" requerido className="span2">
            <input id="k-nombre" value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} autoFocus />
          </Campo>
          <Campo etiqueta="Documento" id="k-doc" requerido>
            <input id="k-doc" inputMode="numeric" value={f.documento} onChange={(e) => setF({ ...f, documento: e.target.value.replace(/\D/g, "") })} />
          </Campo>
          <Campo etiqueta="Correo electrónico" id="k-correo" requerido>
            <input id="k-correo" type="email" value={f.correo} onChange={(e) => setF({ ...f, correo: e.target.value })} />
          </Campo>
          <Campo etiqueta={editando ? "Nueva contraseña (opcional)" : "Contraseña inicial"} id="k-pass" requerido={!editando} className="span2"
            ayuda={editando ? "Déjala vacía para no cambiarla." : "Mínimo 6 caracteres."}>
            <input id="k-pass" type="text" autoComplete="off" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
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

export default function Usuarios({ bd, refrescar, avisar, usuario }) {
  const ejecutar = useEjecutar(avisar, refrescar);
  const [busqueda, setBusqueda] = useState("");
  const [rol, setRol] = useState("Todos");
  const [modal, setModal] = useState(null);

  const roles = ["Todos", ...Object.values(ETIQUETA_ROL)];
  const lista = bd.usuarios
    .map((u) => ({ ...u, nombre: nombreDeUsuario(bd, u) }))
    .filter((u) => rol === "Todos" || ETIQUETA_ROL[u.rol] === rol)
    .filter((u) => coincide(busqueda, u.nombre, u.documento));

  function alternar(u) {
    ejecutar(() => alternarCuenta(u.id, usuario.id), (activa) => activa ? "Cuenta activada." : "Cuenta desactivada.");
  }

  function borrarCoordinador() {
    ejecutar(() => eliminarCoordinador(modal.coordinador.id, usuario.id), "Coordinador eliminado.");
    setModal(null);
  }

  return (
    <section>
      <Encabezado titulo="Usuarios y accesos" descripcion="Cuentas de ingreso: cambia contraseñas, activa o desactiva el acceso y administra coordinadores.">
        <button type="button" className="btn primario" onClick={() => setModal({ tipo: "coord" })}>
          <Plus size={16} /> Nuevo coordinador
        </button>
      </Encabezado>

      <div className="filtros">
        <Buscador valor={busqueda} onChange={setBusqueda} placeholder="Buscar por nombre o documento" />
        <Chips opciones={roles} valor={rol} onChange={setRol} />
      </div>

      <div className="tabla-card">
        <table>
          <thead>
            <tr><th>Persona</th><th>Rol</th><th>Documento</th><th>Acceso</th><th><span className="oculto-visual">Acciones</span></th></tr>
          </thead>
          <tbody>
            {lista.map((u) => {
              const activa = u.activo !== false;
              const coord = u.rol === "coordinador" ? bd.coordinadores.find((c) => c.id === u.idReferencia) : null;
              return (
                <tr key={u.id}>
                  <td><strong>{u.nombre}</strong>{u.id === usuario.id && <small>Tu cuenta</small>}</td>
                  <td><Pill tipo="info">{ETIQUETA_ROL[u.rol] ?? u.rol}</Pill></td>
                  <td>{u.documento}</td>
                  <td><Pill tipo={activa ? "ok" : "er"}>{activa ? "Activa" : "Desactivada"}</Pill></td>
                  <td>
                    <div className="fila-acc">
                      <button type="button" className="btn borde sm" onClick={() => setModal({ tipo: "pass", cuenta: u, nombre: u.nombre })}><KeyRound size={14} /> Contraseña</button>
                      <button type="button" className="btn borde sm" disabled={u.id === usuario.id} onClick={() => alternar(u)}>{activa ? "Desactivar" : "Activar"}</button>
                      {coord && (
                        <>
                          <button type="button" className="icon-btn" aria-label="Editar coordinador" onClick={() => setModal({ tipo: "coord", coordinador: coord })}><Pencil size={15} /></button>
                          <button type="button" className="icon-btn rojo" aria-label="Eliminar coordinador" disabled={u.id === usuario.id} onClick={() => setModal({ tipo: "borrar", coordinador: coord })}><Trash2 size={15} /></button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {lista.length === 0 && <Vacio texto="No hay cuentas que coincidan." />}
      </div>

      <p className="muted" style={{ marginTop: 12, fontSize: 12.5 }}>
        Las cuentas de estudiantes, docentes y acudientes se crean desde sus propias secciones.
      </p>

      {modal?.tipo === "pass" && <FormPassword cuenta={modal.cuenta} nombre={modal.nombre} ejecutar={ejecutar} onClose={() => setModal(null)} />}
      {modal?.tipo === "coord" && <FormCoordinador coordinador={modal.coordinador} ejecutar={ejecutar} onClose={() => setModal(null)} />}
      {modal?.tipo === "borrar" && (
        <Confirmar titulo="Eliminar coordinador" mensaje={`Se eliminará a ${modal.coordinador.nombre} y su cuenta de acceso.`}
          onConfirmar={borrarCoordinador} onCancelar={() => setModal(null)} />
      )}
    </section>
  );
}