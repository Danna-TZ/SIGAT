
import { useAuth } from "../context/AuthContext";

export default function PanelTemporal({ titulo }) {
  const { usuario, cerrarSesion } = useAuth();

  return (
    <main style={{ padding: "30px" }}>
      <h1>{titulo}</h1>
      <p>Bienvenido/a, {usuario?.usuario}</p>
      <p>Rol: {usuario?.rol}</p>

      <button onClick={cerrarSesion}>
        Cerrar sesión
      </button>
    </main>
  );
}
