import {
  createContext,
  useContext,
  useEffect,
  useState
} from "react";

import {
  iniciarSesion as iniciarSesionServicio,
  obtenerSesion,
  cerrarSesion as cerrarSesionServicio
} from "../services/authService";
import { cargarBaseDatosDesdeServidor } from "../services/dbService";
import { CLAVE_SESION } from "../services/almacenLocal";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(() => obtenerSesion());
  // Si ya había una sesión (recarga de página), primero se actualizan los datos.
  const [listo, setListo] = useState(() => !obtenerSesion());
  const [errorSync, setErrorSync] = useState("");

  useEffect(() => {
    if (listo) return undefined;

    let activo = true;

    cargarBaseDatosDesdeServidor()
      .catch(() => {
        // Sin conexión: se usa la copia que ya estaba en localStorage.
      })
      .finally(() => {
        if (activo) setListo(true);
      });

    return () => {
      activo = false;
    };
  }, [listo]);

  // La sesión es compartida entre pestañas: si se cierra (o se inicia) en otra,
  // esta pestaña lo refleja y, al cerrarse, ya no queda ningún dato en pantalla.
  useEffect(() => {
    const alCambiar = (evento) => {
      if (evento.key === null || evento.key === CLAVE_SESION) {
        setSesion(obtenerSesion());
      }
    };

    window.addEventListener("storage", alCambiar);

    return () => window.removeEventListener("storage", alCambiar);
  }, []);

  // Aviso global cuando un cambio no se pudo guardar en el backend.
  useEffect(() => {
    const mostrar = (evento) => setErrorSync(evento.detail || "No se pudo guardar el cambio.");

    window.addEventListener("sigat:sync-error", mostrar);

    return () => window.removeEventListener("sigat:sync-error", mostrar);
  }, []);

  async function iniciarSesion(documento, password, rol) {
    const nuevaSesion = await iniciarSesionServicio(
      documento,
      password,
      rol
    );

    setSesion(nuevaSesion);

    return nuevaSesion;
  }

  function cerrarSesion() {
    cerrarSesionServicio();
    setSesion(null);
    setErrorSync("");
  }

  const valor = {
    sesion,
    usuario: sesion?.usuario || null,
    token: sesion?.token || null,
    autenticado: Boolean(sesion),
    iniciarSesion,
    cerrarSesion
  };

  return (
    <AuthContext.Provider value={valor}>
      {errorSync && (
        <div
          role="alert"
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            zIndex: 1000,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            padding: "10px 16px",
            background: "#b42318",
            color: "#fff",
            fontSize: 14
          }}
        >
          <span>{errorSync}</span>
          <button
            type="button"
            onClick={() => setErrorSync("")}
            style={{ border: "1px solid #fff", background: "none", color: "#fff", borderRadius: 6, padding: "2px 10px", cursor: "pointer" }}
          >
            Cerrar
          </button>
        </div>
      )}

      {listo ? children : <p style={{ padding: 30 }}>Cargando datos…</p>}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const contexto = useContext(AuthContext);

  if (!contexto) {
    throw new Error(
      "useAuth debe utilizarse dentro de un AuthProvider."
    );
  }

  return contexto;
}
