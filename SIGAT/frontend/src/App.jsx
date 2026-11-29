import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import { useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Docente from "./pages/docente/Docente";
import Estudiante from "./pages/estudiante/Estudiante";
import Login from "./pages/auth/Login";
import PanelTemporal from "./components/PanelTemporal";

function Inicio() {
  const { autenticado, usuario } = useAuth();

  if (!autenticado) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={`/${usuario.rol}`} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Inicio />} />
        <Route path="/login" element={<Login />} />

        <Route
            element={<ProtectedRoute rolesPermitidos={["docente"]} />}
        >
        <Route path="/docente" element={<Docente />} />
        </Route>

        <Route element={<ProtectedRoute rolesPermitidos={["estudiante"]} />}>
          <Route path="/estudiante" element={<Estudiante />} />
        </Route>

        <Route element={<ProtectedRoute rolesPermitidos={["acudiente"]} />}>
          <Route
            path="/acudiente"
            element={<PanelTemporal titulo="Panel del Acudiente" />}
          />
        </Route>

        <Route element={<ProtectedRoute rolesPermitidos={["coordinador"]} />}>
           <Route
             path="/coordinador"
             element={<PanelTemporal titulo="Panel del Coordinador" />}
           />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}