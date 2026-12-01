const ITERACIONES = 310000;
const LONGITUD_SAL = 16;
const LONGITUD_HASH = 256;
const ALGORITMO = "PBKDF2";
const HASH = "SHA-256";

function convertirABase64(bytes) {
  let binario = "";

  bytes.forEach((byte) => {
    binario += String.fromCharCode(byte);
  });

  return btoa(binario);
}

function convertirDesdeBase64(texto) {
  const binario = atob(texto);

  return Uint8Array.from(binario, (caracter) =>
    caracter.charCodeAt(0)
  );
}

async function derivarHash(password, sal, iteraciones) {
  if (!globalThis.crypto?.subtle) {
    throw new Error(
      "Tu navegador no permite realizar el hash de contraseña. Abre SIGAT desde localhost o una conexión segura."
    );
  }

  const codificador = new TextEncoder();

  const clave = await crypto.subtle.importKey(
    "raw",
    codificador.encode(password),
    ALGORITMO,
    false,
    ["deriveBits"]
  );

  const resultado = await crypto.subtle.deriveBits(
    {
      name: ALGORITMO,
      salt: sal,
      iterations: iteraciones,
      hash: HASH
    },
    clave,
    LONGITUD_HASH
  );

  return new Uint8Array(resultado);
}

export async function hashPassword(password) {
  if (typeof password !== "string" || !password) {
    throw new Error("La contraseña no puede estar vacía.");
  }

  const sal = crypto.getRandomValues(
    new Uint8Array(LONGITUD_SAL)
  );

  const hash = await derivarHash(
    password,
    sal,
    ITERACIONES
  );

  return [
    "pbkdf2",
    "sha256",
    ITERACIONES,
    convertirABase64(sal),
    convertirABase64(hash)
  ].join("$");
}

export async function verificarPassword(
  password,
  hashGuardado
) {
  if (
    typeof password !== "string" ||
    typeof hashGuardado !== "string"
  ) {
    return false;
  }

  try {
    const partes = hashGuardado.split("$");

    if (partes.length !== 5) return false;

    const [
      algoritmo,
      tipoHash,
      iteracionesTexto,
      salTexto,
      hashTexto
    ] = partes;

    if (
      algoritmo !== "pbkdf2" ||
      tipoHash !== "sha256"
    ) {
      return false;
    }

    const iteraciones = Number(iteracionesTexto);

    if (
      !Number.isInteger(iteraciones) ||
      iteraciones < 100000 ||
      iteraciones > 1000000
    ) {
      return false;
    }

    const sal = convertirDesdeBase64(salTexto);
    const hashOriginal = convertirDesdeBase64(hashTexto);

    const hashCalculado = await derivarHash(
      password,
      sal,
      iteraciones
    );

    if (hashCalculado.length !== hashOriginal.length) {
      return false;
    }

    let diferencia = 0;

    for (let i = 0; i < hashCalculado.length; i++) {
      diferencia |= hashCalculado[i] ^ hashOriginal[i];
    }

    return diferencia === 0;
  } catch {
    return false;
  }
}