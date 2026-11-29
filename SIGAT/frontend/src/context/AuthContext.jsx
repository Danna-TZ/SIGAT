
import { createContext, useContext, useState } from "react";

import {
  iniciarSesion as iniciarSesionServicio,
  obtenerSesion,
  cerrarSesion as cerrarSesionServicio
} from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(() => obtenerSesion());

  function iniciarSesionContexto(documento, password, rol) {
    const nuevaSesion = iniciarSesionServicio(
      documento,
      password,
      rol
    );

    setSesion(nuevaSesion);
    return nuevaSesion;
  }

  function cerrarSesionContexto() {
    cerrarSesionServicio();
    setSesion(null);
  }

  const valor = {
    usuario: sesion?.usuario ?? null,
    token: sesion?.token ?? null,
    autenticado: Boolean(sesion),
    iniciarSesion: iniciarSesionContexto,
    cerrarSesion: cerrarSesionContexto
  };

  return (
    <AuthContext.Provider value={valor}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const contexto = useContext(AuthContext);

  if (!contexto) {
    throw new Error(
      "useAuth debe utilizarse dentro de AuthProvider"
    );
  }

  return contexto;
}
