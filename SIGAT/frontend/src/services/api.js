import axios from "axios";

const CLAVE_SESION = "SIGAT_SESION";

// Instancia centralizada de Axios.
// La URL base se define en el archivo .env  (VITE_API_URL=http://localhost:3000/api)
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10000,
});

// Antes de cada petición: agrega el token de la sesión (si existe).
api.interceptors.request.use((config) => {
  try {
    const sesion = JSON.parse(localStorage.getItem(CLAVE_SESION));

    if (sesion?.token) {
      config.headers.Authorization = `Bearer ${sesion.token}`;
    }
  } catch {
    // Sesión dañada: se envía la petición sin token.
  }

  return config;
});

// Después de cada respuesta: maneja errores comunes.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // 401 = sesión vencida o token inválido.
    if (error.response?.status === 401) {
      localStorage.removeItem(CLAVE_SESION);

      if (!window.location.pathname.startsWith("/login")) {
        window.location.replace("/login");
      }
    }

    // Mensaje listo para mostrar al usuario.
    error.mensaje =
      error.response?.data?.message ||
      (error.code === "ECONNABORTED"
        ? "El servidor tardó demasiado en responder."
        : error.request && !error.response
          ? "No se pudo conectar con el servidor."
          : error.message);

    console.error("Error en la comunicación con el servidor:", error.mensaje);

    return Promise.reject(error);
  }
);

export default api;

