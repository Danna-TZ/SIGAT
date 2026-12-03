import fs from "node:fs";
import path from "node:path";

import { hashPassword } from "./seguridad.js";

/* Base de datos en un archivo JSON (data/db.json).
   La primera vez se crea desde data/seed.js y las contraseñas se guardan ya cifradas. */
export function crearAlmacen(directorio, semilla) {
  const archivo = path.join(directorio, "db.json");
  let datos = {};

  function guardar() {
    const temporal = `${archivo}.tmp`;
    fs.writeFileSync(temporal, JSON.stringify(datos, null, 2));
    fs.renameSync(temporal, archivo); // escritura atómica
  }

  async function iniciar() {
    fs.mkdirSync(directorio, { recursive: true });

    if (fs.existsSync(archivo)) {
      datos = JSON.parse(fs.readFileSync(archivo, "utf8"));
    } else {
      datos = structuredClone(semilla);

      for (const usuario of datos.usuarios) {
        usuario.passwordHash = await hashPassword(usuario.password);
        delete usuario.password;
      }

      guardar();
      console.log(`Base de datos creada en ${archivo}`);
    }

    // Garantiza que existan todas las entidades de la semilla.
    let completado = false;
    for (const entidad of Object.keys(semilla)) {
      if (!Array.isArray(datos[entidad])) {
        datos[entidad] = [];
        completado = true;
      }
    }
    if (completado) guardar();
  }

  return {
    iniciar,
    leer: () => datos,
    reemplazar(entidad, filas) {
      datos[entidad] = filas;
      guardar();
    },
  };
}
