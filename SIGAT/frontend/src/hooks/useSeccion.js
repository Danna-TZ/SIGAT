import { useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";

/**
 * Sincroniza la sección activa de un panel con la URL.
 * Así los botones atrás / adelante del navegador funcionan.
 *
 * Uso:
 *   const [seccion, setSeccion] = useSeccion("/docente", ["qr", "notas"], "qr");
 *
 * La ruta debe declararse como  /docente/:seccion?
 */
export default function useSeccion(base, validas, porDefecto) {
  const { seccion } = useParams();
  const navigate = useNavigate();

  const actual = validas.includes(seccion) ? seccion : porDefecto;

  const cambiar = useCallback(
    (id) => {
      if (id !== actual) navigate(`${base}/${id}`);
    },
    [navigate, base, actual]
  );

  return [actual, cambiar];
}
