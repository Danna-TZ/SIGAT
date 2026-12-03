# SIGAT · Backend simulado

API REST sin dependencias externas (solo Node 18+). La "base de datos" es el archivo `data/db.json`.

## Ejecutar
```bash
cd backend
npm run dev      # o: npm start
npm test         # pruebas automáticas (opcional)
```
Queda en `http://localhost:3000/api`. El frontend debe tener `VITE_API_URL=http://localhost:3000/api` en su `.env`.

## Datos
- La primera vez se crea `data/db.json` desde `data/seed.js` (las contraseñas se guardan cifradas).
- Para volver a los datos iniciales: apaga el servidor, borra `data/db.json` y vuelve a iniciarlo.

## Endpoints
| Método | Ruta | Quién | Para qué |
|---|---|---|---|
| POST | `/api/auth/login` | público | Valida documento + contraseña + rol y devuelve un token |
| GET | `/api/db` | con sesión | Descarga los datos (sin contraseñas) |
| PUT | `/api/db/:entidad` | según rol | Guarda una entidad (`{ "datos": [...] }`) |
| GET | `/api/health` | público | Comprueba que el servidor está activo |

Permisos de escritura: coordinador = todo; docente = sus `notas` y `novedades`; acudiente = sus `comunicadosLeidos`; estudiante = nada.
