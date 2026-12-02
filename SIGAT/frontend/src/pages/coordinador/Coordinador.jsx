import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import useSeccion from "../../hooks/useSeccion";
import {
  LayoutDashboard, GraduationCap, Users, User, BookOpen, CalendarDays, Star,
  ClipboardList, Bell, KeyRound, LogOut, Menu, X, LayoutGrid,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { leerBaseDatos } from "../../services/coordinadorService";
import { iniciales } from "./componentes/Comunes";

import Resumen from "./secciones/Resumen";
import Estudiantes from "./secciones/Estudiantes";
import Docentes from "./secciones/Docentes";
import Acudientes from "./secciones/Acudientes";
import Academico from "./secciones/Academico";
import Notas from "./secciones/Notas";
import Horarios from "./secciones/Horarios";
import Reportes from "./secciones/Reportes";
import Comunicados from "./secciones/Comunicados";
import Usuarios from "./secciones/Usuarios";
import "./coordinador.css";

// Menú lateral agrupado
const MENU = [
  { grupo: null, items: [["resumen", "Resumen", LayoutDashboard]] },
  {
    grupo: "Personas",
    items: [
      ["estudiantes", "Estudiantes", GraduationCap],
      ["docentes", "Docentes", Users],
      ["acudientes", "Acudientes", User],
    ],
  },
  {
    grupo: "Académico",
    items: [
      ["academico", "Cursos y asignaturas", BookOpen],
      ["horarios", "Horarios", CalendarDays],
      ["notas", "Notas", Star],
    ],
  },
  {
    grupo: "Operación",
    items: [
      ["reportes", "Reportes de salas", ClipboardList],
      ["comunicados", "Comunicados", Bell],
    ],
  },
  { grupo: "Sistema", items: [["usuarios", "Usuarios y accesos", KeyRound]] },
];

export default function Coordinador() {
  const { usuario, cerrarSesion } = useAuth();
  const navigate = useNavigate();

  const [seccion, setSeccion] = useSeccion(
    "/coordinador",
    MENU.flatMap((g) => g.items.map((i) => i[0])),
    "resumen"
  );
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [bd, setBd] = useState(() => leerBaseDatos());
  const [aviso, setAviso] = useState(null);
  const temporizador = useRef(null);

  const refrescar = () => setBd(leerBaseDatos());

  function avisar(texto, tipo = "ok") {
    setAviso({ texto, tipo });
    clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => setAviso(null), 5000);
  }

  function irA(id) {
    setSeccion(id);
    setMenuAbierto(false);
    window.scrollTo(0, 0);
  }

  function salir() {
    if (!window.confirm("¿Deseas cerrar sesión?")) return;
    cerrarSesion();
    navigate("/login", { replace: true });
  }

  const nombre =
    bd.coordinadores.find((c) => c.id === usuario?.idReferencia)?.nombre ?? "Coordinación";
  const propiedades = { bd, refrescar, avisar, usuario };

  return (
    <div className="coordinador-page">
      <header className="top">
        <div className="top-left">
          <button
            type="button"
            className="menu-btn"
            aria-label={menuAbierto ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={menuAbierto}
            onClick={() => setMenuAbierto(!menuAbierto)}
          >
            {menuAbierto ? <X size={18} /> : <Menu size={18} />}
          </button>
          <div className="brand" style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span className="logo-box" aria-hidden="true"><LayoutGrid size={18} /></span>
            <div>
              <strong>SIGAT</strong>
              <span className="rol-badge">COORDINADOR</span>
            </div>
          </div>
        </div>

        <div className="user">
          <span className="hello">Hola, <strong>{nombre}</strong></span>
          <span className="avatar-sm" aria-hidden="true">{iniciales(nombre)}</span>
          <button type="button" className="btn-salir" onClick={salir}>
            <LogOut size={14} /> Salir
          </button>
        </div>
      </header>

      {aviso && (
        <div className={`toast ${aviso.tipo}`} role="status" aria-live="polite">
          <span>{aviso.texto}</span>
          <button type="button" aria-label="Cerrar aviso" onClick={() => setAviso(null)}><X size={16} /></button>
        </div>
      )}

      <div className="layout">
        {menuAbierto && <div className="velo" onClick={() => setMenuAbierto(false)} />}

        <nav className={`side ${menuAbierto ? "abierto" : ""}`} aria-label="Menú principal">
          {MENU.map(({ grupo, items }) => (
            <div key={grupo ?? "inicio"}>
              {grupo && <div className="side-grupo">{grupo}</div>}
              {items.map(([id, etiqueta, Icono]) => (
                <button
                  type="button"
                  key={id}
                  className={seccion === id ? "activo" : ""}
                  aria-current={seccion === id ? "page" : undefined}
                  onClick={() => irA(id)}
                >
                  <Icono size={17} />
                  {etiqueta}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <main className="contenido">
          {seccion === "resumen" && <Resumen bd={bd} irA={irA} nombre={nombre.split(" ")[0]} />}
          {seccion === "estudiantes" && <Estudiantes {...propiedades} />}
          {seccion === "docentes" && <Docentes {...propiedades} />}
          {seccion === "acudientes" && <Acudientes {...propiedades} />}
          {seccion === "academico" && <Academico {...propiedades} />}
          {seccion === "horarios" && <Horarios {...propiedades} />}
          {seccion === "notas" && <Notas {...propiedades} />}
          {seccion === "reportes" && <Reportes {...propiedades} />}
          {seccion === "comunicados" && <Comunicados {...propiedades} />}
          {seccion === "usuarios" && <Usuarios {...propiedades} />}
        </main>
      </div>
    </div>
  );
}