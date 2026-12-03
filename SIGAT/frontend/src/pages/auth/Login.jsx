import { useEffect, useRef, useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import "./login.css";

const ROLES = {
  docente: {
    nombre: "Docente",
    desc: "Gestiona tus cursos, QR, novedades y estudiantes"
  },
  estudiante: {
    nombre: "Estudiante",
    desc: "Consulta tus notas y actividades"
  },
  acudiente: {
    nombre: "Padre de familia",
    desc: "Sigue el avance de tu hijo"
  },
  coordinador: {
    nombre: "Coordinador",
    desc: "Seguimiento académico y convivencia"
  }
};

const RUTAS = {
  docente: "/docente",
  estudiante: "/estudiante",
  acudiente: "/acudiente",
  coordinador: "/coordinador"
};

function IconoRol({ rol, size = 18 }) {
  const atributos = {
    viewBox: "0 0 24 24",
    width: size,
    height: size,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round"
  };

  switch (rol) {
    case "docente":
      return (
        <svg {...atributos}>
          <path d="M22 10 12 5 2 10l10 5 10-5Z" />
          <path d="M6 12v5c3 2 9 2 12 0v-5" />
        </svg>
      );

    case "estudiante":
      return (
        <svg {...atributos}>
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
        </svg>
      );

    case "coordinador":
      return (
        <svg {...atributos}>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M3 9h18M8 4v5M8 14h4" />
        </svg>
      );

    case "acudiente":
      return (
        <svg {...atributos}>
          <circle cx="9" cy="8" r="3.5" />
          <path d="M2 20c0-3.5 3-6 7-6s7 2.5 7 6" />
          <circle cx="18" cy="9" r="2.5" />
          <path d="M18 14c2.5 0 4 1.8 4 4.5" />
        </svg>
      );

    default:
      return null;
  }
}

export default function Login() {
  const navigate = useNavigate();

  const {
    iniciarSesion,
    autenticado,
    usuario
  } = useAuth();

  // El rol elegido vive en la URL (/login?rol=docente) para que
  // las flechas del navegador regresen a la selección de rol.
  const [parametros, setParametros] = useSearchParams();
  const rolParametro = parametros.get("rol");
  const rolActual = ROLES[rolParametro] ? rolParametro : null;
  const [documento, setDocumento] = useState("");
  const [password, setPassword] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);

  const [docError, setDocError] = useState("");
  const [passError, setPassError] = useState("");
  const [alerta, setAlerta] = useState(null);
  const [cargando, setCargando] = useState(false);

  const documentoRef = useRef(null);

  const rolesPublicos = [
    "docente",
    "estudiante",
    "coordinador",
    "acudiente"
  ];

  useEffect(() => {
    limpiarFormulario();

    if (rolActual) {
      documentoRef.current?.focus();
    }
  }, [rolActual]);

  if (autenticado) {
    return (
      <Navigate
        to={RUTAS[usuario?.rol] || "/login"}
        replace
      />
    );
  }

  function seleccionarRol(rol) {
    setParametros({ rol });
  }

  function limpiarFormulario() {
    setDocumento("");
    setPassword("");
    setDocError("");
    setPassError("");
    setAlerta(null);
    setMostrarPassword(false);
  }

  function volverRoles() {
    setParametros({});
  }

  function manejarDocumento(e) {
    const valor = e.target.value.replace(/\D/g, "");

    setDocumento(valor);
    setDocError("");
  }

  function manejarPassword(e) {
    setPassword(e.target.value);
    setPassError("");
  }

  function validarFormulario() {
    let valido = true;

    if (!documento.trim()) {
      setDocError("Ingresa tu número de documento.");
      valido = false;
    } else if (
      documento.length < 5 ||
      documento.length > 12
    ) {
      setDocError(
        "El documento debe tener entre 5 y 12 dígitos."
      );
      valido = false;
    }

    if (!password) {
      setPassError("Ingresa tu contraseña.");
      valido = false;
    } else if (password.length < 4) {
      setPassError("Mínimo 4 caracteres.");
      valido = false;
    }

    return valido;
  }

  function mostrarAlerta(tipo, mensaje) {
    setAlerta({
      tipo,
      mensaje
    });
  }

  // Ahora es asíncrona porque verifica el hash de la contraseña.
  async function manejarInicioSesion(e) {
    e.preventDefault();

    setAlerta(null);

    if (!validarFormulario() || !rolActual) {
      return;
    }

    setCargando(true);

    try {
      const sesion = await iniciarSesion(
        documento,
        password,
        rolActual
      );

      mostrarAlerta(
        "ok",
        `Ingreso correcto como ${ROLES[rolActual].nombre}. Redirigiendo...`
      );

      setTimeout(() => {
        navigate(
          RUTAS[sesion.usuario.rol] || "/login",
          { replace: true }
        );
      }, 300);

    } catch (error) {
      mostrarAlerta(
        "error",
        error.message || "No se pudo iniciar sesión."
      );

      setCargando(false);
    }
  }

  function recuperarPassword(e) {
    e.preventDefault();

    mostrarAlerta(
      "error",
      "Comunícate con coordinación o revisa tu correo institucional para restablecer tu contraseña."
    );
  }

  const nombreRol = rolActual
    ? ROLES[rolActual].nombre
    : "";

  return (
    <div className="login-page">
      <header className="topbar">
        <div className="logo-box" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" />
          </svg>
        </div>

        <div>
          <strong className="brand">SIGAT</strong>

          <span className="badge" id="roleBadge">
            {rolActual
              ? `ACCESO ${nombreRol.toUpperCase()}`
              : "PORTAL INSTITUCIONAL"}
          </span>
        </div>
      </header>

      <main className="main">
        {!rolActual ? (
          <section className="view" id="viewRoles">
            <div className="roles-head">
              <h1 className="roles-title">
                Bienvenido a SIGAT
              </h1>

              <p className="roles-sub">
                Selecciona cómo quieres ingresar
              </p>
            </div>

            <div className="roles-grid" id="rolesGrid">
              {rolesPublicos.map((rol) => (
                <button
                  type="button"
                  className="role-card"
                  data-rol={rol}
                  key={rol}
                  onClick={() => seleccionarRol(rol)}
                >
                  <span className="rc-icon">
                    <IconoRol rol={rol} size={22} />
                  </span>

                  <span>
                    <strong>{ROLES[rol].nombre}</strong>
                    <span>{ROLES[rol].desc}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        ) : (
          <section className="view" id="viewLogin">
            <div className="role-pill" id="rolePill">
              <span className="role-icon" id="pillIcon">
                <IconoRol rol={rolActual} size={16} />
              </span>

              <span id="roleText">
                Acceso {nombreRol}
              </span>
            </div>

            <section className="card">
              <div className="card-icon" id="cardIcon">
                <IconoRol rol={rolActual} size={26} />
              </div>

              <h1>Iniciar sesión</h1>

              <p className="subtitle">
                Ingresa tus credenciales para continuar
              </p>

              {alerta && (
                <div
                  className={`alert ${
                    alerta.tipo === "ok"
                      ? "success-box"
                      : "error-box"
                  }`}
                  role="alert"
                >
                  {alerta.mensaje}
                </div>
              )}

              <form
                id="loginForm"
                noValidate
                onSubmit={manejarInicioSesion}
              >
                <div className="field">
                  <label htmlFor="documento">
                    Número de documento{" "}
                    <span className="req">*</span>
                  </label>

                  <div className="input-wrap">
                    <svg
                      className="ico"
                      viewBox="0 0 24 24"
                      width="18"
                      height="18"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <circle cx="12" cy="8" r="4" />
                      <path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
                    </svg>

                    <input
                      ref={documentoRef}
                      type="text"
                      id="documento"
                      name="documento"
                      placeholder="Ej: 1023456789"
                      inputMode="numeric"
                      autoComplete="username"
                      value={documento}
                      onChange={manejarDocumento}
                      className={docError ? "invalid" : ""}
                    />
                  </div>

                  <small className="error">
                    {docError}
                  </small>
                </div>

                <div className="field">
                  <label htmlFor="password">
                    Contraseña{" "}
                    <span className="req">*</span>
                  </label>

                  <div className="input-wrap">
                    <svg
                      className="ico"
                      viewBox="0 0 24 24"
                      width="18"
                      height="18"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect
                        x="4"
                        y="11"
                        width="16"
                        height="10"
                        rx="2"
                      />
                      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                    </svg>

                    <input
                      type={mostrarPassword ? "text" : "password"}
                      id="password"
                      name="password"
                      placeholder="Tu contraseña"
                      autoComplete="current-password"
                      value={password}
                      onChange={manejarPassword}
                      className={passError ? "invalid" : ""}
                    />

                    <button
                      type="button"
                      className="toggle"
                      aria-label={
                        mostrarPassword
                          ? "Ocultar contraseña"
                          : "Mostrar contraseña"
                      }
                      onClick={() =>
                        setMostrarPassword(!mostrarPassword)
                      }
                    >
                      {mostrarPassword ? (
                        <svg
                          viewBox="0 0 24 24"
                          width="18"
                          height="18"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M17.9 17.9A10 10 0 0 1 12 19c-6 0-10-7-10-7a18 18 0 0 1 4.1-4.9M9.9 5.1A9 9 0 0 1 12 5c6 0 10 7 10 7a18 18 0 0 1-2.2 3.2M1 1l22 22" />
                        </svg>
                      ) : (
                        <svg
                          viewBox="0 0 24 24"
                          width="18"
                          height="18"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>
                  </div>

                  <small className="error">
                    {passError}
                  </small>
                </div>

                <a
                  href="#"
                  className="forgot"
                  id="forgot"
                  onClick={recuperarPassword}
                >
                  ¿Olvidaste tu contraseña?
                </a>

                <button
                  type="submit"
                  className="btn-primary"
                  id="submitBtn"
                  disabled={cargando}
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="18"
                    height="18"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                    <path d="m10 17 5-5-5-5" />
                    <path d="M15 12H3" />
                  </svg>

                  <span>
                    {cargando
                      ? "Ingresando..."
                      : "Iniciar sesión SIGAT"}
                  </span>
                </button>
              </form>

              <div className="card-footer">
                <a
                  href="#"
                  className="back"
                  id="back"
                  onClick={(e) => {
                    e.preventDefault();
                    volverRoles();
                  }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="14"
                    height="14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m15 18-6-6 6-6" />
                  </svg>

                  Volver
                </a>
              </div>
            </section>
          </section>
        )}

        <p className="legal">
          © 2026 SIGAT — Uso exclusivo de personal autorizado
        </p>
      </main>
    </div>
  );
}