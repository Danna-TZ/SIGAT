
import { useEffect, useId, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";

export default function LectorQR({ onDetectar }) {
  const id = useId().replace(/:/g, "");
  const lectorRef = useRef(null);

  const [activo, setActivo] = useState(false);
  const [mensaje, setMensaje] = useState("");

  async function iniciarEscaneo() {
    try {
      setMensaje("");

      const lector = new Html5Qrcode(id);
      lectorRef.current = lector;

      await lector.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 }
        },
        async (texto) => {
          await detenerEscaneo();
          onDetectar(texto);
        },
        () => {}
      );

      setActivo(true);
    } catch (error) {
      console.error(error);
      setMensaje(
        "No se pudo iniciar la cámara. Revisa los permisos del navegador."
      );
    }
  }

  async function detenerEscaneo() {
    const lector = lectorRef.current;

    if (lector?.isScanning) {
      try {
        await lector.stop();
        lector.clear();
      } catch (error) {
        console.error("Error al detener la cámara:", error);
      }
    }

    lectorRef.current = null;
    setActivo(false);
  }

  useEffect(() => {
    return () => {
      const lector = lectorRef.current;

      if (lector?.isScanning) {
        lector.stop()
          .then(() => lector.clear())
          .catch(console.error);
      }
    };
  }, []);

  return (
    <div className="lector-qr">
      <div id={id} />

      {!activo ? (
        <button
          type="button"
          className="btn primary"
          onClick={iniciarEscaneo}
        >
          Iniciar escáner QR
        </button>
      ) : (
        <button
          type="button"
          className="btn ghost"
          onClick={detenerEscaneo}
        >
          Detener cámara
        </button>
      )}

      {mensaje && <p className="muted">{mensaje}</p>}
    </div>
  );
}
