import { CalendarDays } from "lucide-react";

const HORAS = [
  "07:00", "08:00", "09:00", "10:00", "11:00", "12:00",
  "13:00", "14:00", "15:00", "16:00", "17:00", "18:00",
];
const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"];

// [fondo, borde] — el color depende de la asignatura
const PALETA = [
  ["#e8f0fe", "#4285f4"],
  ["#e8f8e0", "#39a900"],
  ["#fff3e0", "#e67e22"],
  ["#fce4ec", "#e91e63"],
  ["#f3e5f5", "#9c27b0"],
  ["#e0f7fa", "#00bcd4"],
];

function Clase({ clase, compacta = false }) {
  const [fondo, borde] = clase.color;
  return (
    <div className="cls" style={{ background: fondo, borderColor: borde }}>
      <b style={compacta ? { fontSize: 12 } : undefined}>{clase.materia}</b>
      <span>{clase.detalle}</span>
    </div>
  );
}

export default function Horario({ baseDatos, idDocente }) {
  const horarios = (baseDatos.horarios || []).filter(
    (item) => item.idDocente === idDocente
  );

  // Índice "Día-Hora" → clase
  const clases = {};
  horarios.forEach((item) => {
    const curso = (baseDatos.cursos || []).find((c) => c.id === item.idCurso);
    const asignatura = (baseDatos.asignaturas || []).find(
      (a) => a.id === item.idAsignatura
    );
    clases[`${item.dia}-${item.hora}`] = {
      materia: asignatura?.nombre || "Asignatura",
      detalle: `${curso?.nombre || "Curso"} · ${item.ambiente}`,
      color: PALETA[(Number(item.idAsignatura) || 0) % PALETA.length],
    };
  });

  return (
    <section className="view on w-xl">
      <div className="crumb">
        Inicio / <b>Horario</b>
      </div>
      <h1 className="h1 mb">Horario semanal</h1>

      {horarios.length === 0 ? (
        <div className="card">
          <CalendarDays size={32} />
          <h2 className="h3" style={{ marginTop: 12 }}>
            No hay un horario registrado
          </h2>
          <p className="muted" style={{ marginTop: 6 }}>
            Cuando se agregue una programación semanal para este docente,
            aparecerá aquí.
          </p>
        </div>
      ) : (
        <>
          {/* Escritorio: tabla completa */}
          <div className="card nopad only-d">
            <div className="scroll">
              <table className="sched">
                <thead>
                  <tr>
                    <th>Hora</th>
                    {DIAS.map((dia) => (
                      <th key={dia}>{dia}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {HORAS.map((hora) => (
                    <tr key={hora}>
                      <td className="mono">{hora}</td>
                      {DIAS.map((dia) => {
                        const clase = clases[`${dia}-${hora}`];
                        return (
                          <td key={dia}>
                            {clase ? (
                              <Clase clase={clase} />
                            ) : (
                              <span className="free">Disponible</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Móvil: una tarjeta por día */}
          <div className="only-m stack">
            {DIAS.map((dia) => {
              const horasDia = HORAS.filter((hora) => clases[`${dia}-${hora}`]);
              return (
                <div className="card" style={{ padding: 16 }} key={dia}>
                  <h3 style={{ fontSize: 14, color: "var(--p)" }}>{dia}</h3>
                  {horasDia.length ? (
                    horasDia.map((hora) => (
                      <div className="day" key={hora}>
                        <span className="mono">{hora}</span>
                        <Clase clase={clases[`${dia}-${hora}`]} compacta />
                      </div>
                    ))
                  ) : (
                    <p className="xs" style={{ color: "var(--bd)", marginTop: 8 }}>
                      Sin clases programadas
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}