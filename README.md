# Tutorías entre Pares — Frontend

Aplicación web en React + Vite para la gestión de tutorías académicas entre pares (Universidad de Lima).

## Ejecución local

1. Asegúrate de tener el backend (`backend-tutoria`) en ejecución con PostgreSQL conectado y migrado (`npm run migrate`).
2. Configura opcionalmente `VITE_API_URL` en `.env` (por defecto apunta a `http://localhost:3001/api`):
   ```env
   VITE_API_URL=http://localhost:3001/api
   ```
3. Instala dependencias y levanta el servidor de desarrollo:
   ```bash
   npm ci
   npm run dev
   ```

## Comandos disponibles

```bash
npm run lint                      # Verifica estilo y reglas de React/ESLint
npm run build                     # Genera el bundle de producción en dist/
node --test tests/*.test.mjs      # Ejecuta las pruebas unitarias locales
```

## Cuentas de prueba

Inicia sesión en `/login` usando cualquiera de las cuentas semilla migradas en el backend (contraseña: **`Tutorias2026!`**):

| Rol | Correo institucional | Contraseña |
| --- | --- | --- |
| Tutor / Estudiante | `sebastian.rojas@aloe.ulima.edu.pe` | `Tutorias2026!` |
| Tutor / Estudiante | `anita.alvarado@aloe.ulima.edu.pe` | `Tutorias2026!` |
| Estudiante | `20240930@aloe.ulima.edu.pe` | `Tutorias2026!` |
| Estudiante | `20241845@aloe.ulima.edu.pe` | `Tutorias2026!` |
