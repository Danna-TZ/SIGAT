import { useState } from "react";
import { Modal, Campo, Encabezado, Buscador, Vacio, Pill, promedio, fmt, claseNota, coincide, useEjecutar } from "../componentes/Comunes";
import { guardarNotaCoordinador, eliminarNota, PERIODOS } from "../../../services/coordinadorService";

function FormNota({ fila, periodo, nota, ejecutar, onClose }) {
  const [f, setF] = useState({
    periodo,
    calificacion: nota?.calificacion ?? "",
    observacion: nota?.observacion ?? "",
  });
  const { bd } = fila;
  const actual = bd.notas.find((n) => n.idMatricula === fila.idMatricula && Number(n.periodo) === Number(f.periodo));

  function cambiarPeriodo(e) {
    const p = Number(e.target.value);
    const existente = bd.notas.find((n) => n.idMatricula === fila.idMatricula && Number(n.periodo) === p);
    setF({ periodo: p, calificacion: existente?.calificacion ?? "", observacion: existente?.observacion ?? "" });
  }

  function enviar(e) {
    e.preventDefault();
    const r = ejecutar(
      () => guardarNotaCoordinador({ idMatricula: fila.idMatricula, ...f }),
      "Nota guardada."
    );
    if (r.ok) onClose();
  }

  function borrar() {
    const r = ejecutar(() => eliminarNota(actual.id), "Nota eliminada.");
    if (r.ok) onClose();
  }

  return (
    <Modal titulo="Registrar o editar nota" onClose={onClose} ancho={460}>
      <p style={{ marginBottom: 14 }}>
        <strong>{fila.estudiante}</strong>
        <small>{fila.curso} · {fila.asignatura}</small>
      </p>
      <form onSubmit={enviar} noValidate>
        <div className="rejilla">
          <Campo etiqueta="Período" id="n-per">
            <select id="n-per" value={f.periodo} onChange={cambiarPeriodo}>
              {PERIODOS.map((p) => <option key={p} value={p}>Período {p}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Calificación (0.0 – 5.0)" id="n-cal" requerido>
            <input id="n-cal" type="number" step="0.1" min="0" max="5" value={f.calificacion}
              onChange={(e) => setF({ ...f, calificacion: e.target.value })} autoFocus />
          </Campo>
          <Campo etiqueta="Observación" id="n-obs" className="span2">
            <textarea id="n-obs" value={f.observacion} onChange={(e) => setF({ ...f, observacion: e.target.value })} />
          </Campo>
        </div>
        <div className="modal-pie">
          {actual && <button type="button" className="btn peligro" onClick={borrar} style={{ marginRight: "auto" }}>Eliminar nota</button>}
          <button type="button" className="btn fantasma" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn primario">Guardar</button>
        </div>
      </form>
    </Modal>
  );
}

export default function Notas({ bd, refrescar, avisar }) {
  const ejecutar = useEjecutar(avisar, refrescar);
  const [curso, setCurso] = useState("Todos");
  const [asignatura, setAsignatura] = useState("Todas");
  const [busqueda, setBusqueda] = useState("");
  const [edicion, setEdicion] = useState(null); // { fila, periodo }

  const filas = bd.matriculas
    .map((m) => {
      const e = bd.estudiantes.find((x) => x.id === m.idEstudiante);
      return {
        bd,
        idMatricula: m.id,
        idCurso: m.idCurso,
        idAsignatura: m.idAsignatura,
        estudiante: e?.nombre ?? "—",
        documento: e?.documento ?? "",
        curso: bd.cursos.find((c) => c.id === m.idCurso)?.nombre ?? "—",
        asignatura: bd.asignaturas.find((a) => a.id === m.idAsignatura)?.nombre ?? "—",
        notas: PERIODOS.map((p) => bd.notas.find((n) => n.idMatricula === m.id && Number(n.periodo) === p) ?? null),
      };
    })
    .filter((f) => curso === "Todos" || f.idCurso === Number(curso))
    .filter((f) => asignatura === "Todas" || f.idAsignatura === Number(asignatura))
    .filter((f) => coincide(busqueda, f.estudiante, f.documento))
    .sort((a, b) => a.estudiante.localeCompare(b.estudiante) || a.asignatura.localeCompare(b.asignatura));

  return (
    <section>
      <Encabezado titulo="Notas" descripcion="Consulta y corrige las calificaciones de cualquier curso. Haz clic en una nota para editarla." />

      <div className="filtros">
        <Buscador valor={busqueda} onChange={setBusqueda} placeholder="Buscar estudiante" />
        <select aria-label="Curso" style={{ width: "auto" }} value={curso} onChange={(e) => setCurso(e.target.value)}>
          <option>Todos</option>
          {bd.cursos.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select>
        <select aria-label="Asignatura" style={{ width: "auto" }} value={asignatura} onChange={(e) => setAsignatura(e.target.value)}>
          <option>Todas</option>
          {bd.asignaturas.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
        </select>
      </div>

      <div className="tabla-card">
        <table>
          <thead>
            <tr>
              <th>Estudiante</th><th>Curso</th><th>Asignatura</th>
              {PERIODOS.map((p) => <th key={p}>P{p}</th>)}
              <th>Promedio</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => {
              const valores = f.notas.filter(Boolean).map((n) => Number(n.calificacion));
              const prom = promedio(valores);
              return (
                <tr key={f.idMatricula}>
                  <td><strong>{f.estudiante}</strong></td>
                  <td><Pill tipo="info">{f.curso}</Pill></td>
                  <td>{f.asignatura}</td>
                  {f.notas.map((n, i) => (
                    <td key={i}>
                      <button
                        type="button"
                        className={`nota ${n ? claseNota(Number(n.calificacion)) : "vacia"}`}
                        aria-label={`${n ? "Editar" : "Registrar"} nota del período ${i + 1} de ${f.estudiante} en ${f.asignatura}`}
                        onClick={() => setEdicion({ fila: f, periodo: i + 1, nota: n })}
                      >
                        {n ? fmt(Number(n.calificacion)) : "+"}
                      </button>
                    </td>
                  ))}
                  <td>{prom === null ? <span className="libre">—</span> : <span className={`nota ${claseNota(prom)}`}>{fmt(prom)}</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filas.length === 0 && <Vacio texto="No hay matrículas que coincidan con los filtros." />}
      </div>

      {edicion && (
        <FormNota
          key={`${edicion.fila.idMatricula}-${edicion.periodo}`}
          fila={{ ...edicion.fila, bd }}
          periodo={edicion.periodo}
          nota={edicion.nota}
          ejecutar={ejecutar}
          onClose={() => setEdicion(null)}
        />
      )}
    </section>
  );
}