import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import { useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Docente from "./pages/docente/Docente";
import Estudiante from "./pages/estudiante/Estudiante";
import Acudiente from "./pages/acudiente/Acudiente";
import Coordinador from "./pages/coordinador/Coordinador";
import Login from "./pages/auth/Login";

function Inicio() {
  const { autenticado, usuario } = useAuth();

  if (!autenticado) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={`/${usuario.rol}`} replace />;
}

// Cada panel recibe la sección en la URL (/docente/notas, /coordinador/horarios...)
// para que las flechas atrás / adelante del navegador funcionen.
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Inicio />} />
        <Route path="/login" element={<Login />} />

        <Route element={<ProtectedRoute rolesPermitidos={["docente"]} />}>
          <Route path="/docente/:seccion?" element={<Docente />} />
        </Route>

        <Route element={<ProtectedRoute rolesPermitidos={["estudiante"]} />}>
          <Route path="/estudiante/:seccion?" element={<Estudiante />} />
        </Route>

        <Route element={<ProtectedRoute rolesPermitidos={["acudiente"]} />}>
          <Route path="/acudiente/:seccion?/:detalle?" element={<Acudiente />} />
        </Route>

        <Route element={<ProtectedRoute rolesPermitidos={["coordinador"]} />}>
          <Route path="/coordinador/:seccion?" element={<Coordinador />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
