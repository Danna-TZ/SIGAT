import { Encabezado, Pill, formatoFecha, promedio, fmt } from "../componentes/Comunes";
import { estadoSeguimiento } from "../../../services/coordinadorService";

export default function Resumen({ bd, irA, nombre }) {
  const novedades = bd.novedades.filter((r) => r.estado === "Con novedad");
  const pendientes = novedades.filter((r) => estadoSeguimiento(r) === "Pendiente");
  const enProceso = novedades.filter((r) => estadoSeguimiento(r) === "En proceso");
  const general = promedio(bd.notas.map((n) => Number(n.calificacion)));
  const nuevos = bd.comunicados.filter((c) => c.nuevo).length;

  const tarjetas = [
    ["Estudiantes", bd.estudiantes.length, "estudiantes"],
    ["Docentes", bd.docentes.length, "docentes"],
    ["Acudientes", bd.acudientes.length, "acudientes"],
    ["Cursos", bd.cursos.length, "academico"],
    ["Novedades pendientes", pendientes.length, "reportes", pendientes.length > 0],
    ["Novedades en proceso", enProceso.length, "reportes"],
    ["Promedio general", fmt(general), "notas"],
    ["Comunicados nuevos", nuevos, "comunicados"],
  ];

  const recientes = [...novedades]
    .filter((r) => estadoSeguimiento(r) !== "Resuelta")
    .sort((a, b) => new Date(b.fecha) - new Date(a.fecha))
    .slice(0, 5);

  return (
    <section>
      <Encabezado titulo={`Hola, ${nombre}`} descripcion="Resumen general del sistema SIGAT." />

      <div className="stats">
        {tarjetas.map(([titulo, valor, destino, alerta]) => (
          <button type="button" className="stat" key={titulo} onClick={() => irA(destino)}>
            <small>{titulo}</small>
            <div className={`valor ${alerta ? "rojo" : ""}`}>{valor}</div>
          </button>
        ))}
      </div>

      <div className="dos-col">
        <div className="panel">
          <h2>Novedades por atender</h2>
          {recientes.length === 0 && <p className="muted">No hay novedades abiertas. ¡Todo al día!</p>}
          <div className="lista-simple">
            {recientes.map((r) => (
              <div key={r.id}>
                <span><strong>{r.sala}</strong><small>{r.descripcion}</small></span>
                <span style={{ textAlign: "right" }}>
                  <Pill tipo={estadoSeguimiento(r) === "Pendiente" ? "er" : "wa"}>{estadoSeguimiento(r)}</Pill>
                  <small>{formatoFecha(r.fecha)}</small>
                </span>
              </div>
            ))}
          </div>
          <button type="button" className="btn borde sm" style={{ marginTop: 12 }} onClick={() => irA("reportes")}>Ver todos los reportes</button>
        </div>

        <div className="panel">
          <h2>Estudiantes por curso</h2>
          <div className="lista-simple">
            {bd.cursos.map((c) => (
              <div key={c.id}>
                <span><strong>{c.nombre}</strong></span>
                <span>{bd.estudiantes.filter((e) => e.idCurso === c.id).length} estudiantes</span>
              </div>
            ))}
          </div>
          <button type="button" className="btn borde sm" style={{ marginTop: 12 }} onClick={() => irA("academico")}>Gestionar cursos</button>
        </div>
      </div>
    </section>
  );
}