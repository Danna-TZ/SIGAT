import { useEffect } from "react";
import { X, Search } from "lucide-react";

/* ---------- Utilidades ---------- */
export const promedio = (valores) =>
  valores.length ? valores.reduce((a, b) => a + b, 0) / valores.length : null;

export const fmt = (n) => (n === null || n === undefined ? "—" : Number(n).toFixed(1));

// Mismos rangos que el panel del docente: ≥4 bien, ≥3 aceptable, <3 bajo
export const claseNota = (n) =>
  n === null || n === undefined ? "" : n >= 4 ? "" : n >= 3 ? "wa" : "er";

export function formatoFecha(fecha) {
  if (!fecha) return "—";
  const v = new Date(fecha);
  if (Number.isNaN(v.getTime())) return fecha;
  return v.toLocaleDateString("es-CO", { year: "numeric", month: "2-digit", day: "2-digit" });
}

export function formatoHora(fecha) {
  if (!fecha) return "";
  const v = new Date(fecha);
  if (Number.isNaN(v.getTime())) return "";
  return v.toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" });
}

export const iniciales = (nombre = "") =>
  nombre.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "CO";

export const coincide = (busqueda, ...campos) => {
  const q = busqueda.trim().toLowerCase();
  return !q || campos.some((c) => String(c ?? "").toLowerCase().includes(q));
};

// Ejecuta una acción del servicio, refresca los datos y muestra el aviso.
// "mensaje" puede ser un texto o una función que recibe el resultado.
export function useEjecutar(avisar, refrescar) {
  return (accion, mensaje) => {
    try {
      const valor = accion();
      refrescar();
      if (mensaje) avisar(typeof mensaje === "function" ? mensaje(valor) : mensaje, "ok");
      return { ok: true, valor };
    } catch (error) {
      avisar(error.message || "No se pudo completar la acción.", "er");
      return { ok: false };
    }
  };
}

/* ---------- Componentes ---------- */
export function Modal({ titulo, onClose, children, ancho = 540 }) {
  useEffect(() => {
    const alPresionar = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", alPresionar);
    return () => document.removeEventListener("keydown", alPresionar);
  }, [onClose]);

  return (
    <div className="modal" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-card" role="dialog" aria-modal="true" aria-label={titulo} style={{ maxWidth: ancho }}>
        <div className="modal-head">
          <h2>{titulo}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar">
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Confirmar({ titulo, mensaje, textoBoton = "Eliminar", onConfirmar, onCancelar }) {
  return (
    <Modal titulo={titulo} onClose={onCancelar} ancho={440}>
      <p>{mensaje}</p>
      <div className="modal-pie">
        <button type="button" className="btn fantasma" onClick={onCancelar}>Cancelar</button>
        <button type="button" className="btn peligro" onClick={onConfirmar}>{textoBoton}</button>
      </div>
    </Modal>
  );
}

export function Campo({ etiqueta, id, requerido, ayuda, className = "", children }) {
  return (
    <div className={`campo ${className}`}>
      <label htmlFor={id}>
        {etiqueta} {requerido && <span className="req">*</span>}
      </label>
      {children}
      {ayuda && <span className="ayuda">{ayuda}</span>}
    </div>
  );
}

export function Encabezado({ titulo, descripcion, children }) {
  return (
    <div className="enc">
      <div>
        <h1>{titulo}</h1>
        {descripcion && <p>{descripcion}</p>}
      </div>
      {children && <div className="acciones-enc">{children}</div>}
    </div>
  );
}

export function Buscador({ valor, onChange, placeholder = "Buscar..." }) {
  return (
    <div className="buscador">
      <Search size={16} />
      <input
        type="search"
        value={valor}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

export function Pestanas({ items, valor, onChange }) {
  return (
    <div className="pestanas" role="tablist">
      {items.map(([id, etiqueta]) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={valor === id}
          className={valor === id ? "activo" : ""}
          onClick={() => onChange(id)}
        >
          {etiqueta}
        </button>
      ))}
    </div>
  );
}

export function Chips({ opciones, valor, onChange }) {
  return (
    <div className="chips">
      {opciones.map((o) => (
        <button
          key={o}
          type="button"
          className={`chip ${valor === o ? "activo" : ""}`}
          aria-pressed={valor === o}
          onClick={() => onChange(o)}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

export function Vacio({ texto }) {
  return <p className="vacio">{texto}</p>;
}

export function Pill({ tipo = "info", children }) {
  return <span className={`pill ${tipo}`}>{children}</span>;
}