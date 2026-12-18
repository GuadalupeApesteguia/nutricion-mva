# Seguridad: cómo está protegida la información

Este documento resume quién puede leer y escribir cada cosa. Los permisos reales viven en las migraciones de
`supabase/migrations/` (reglas RLS por fila y permisos `GRANT` por columna). Si cambia una, se actualiza esta tabla.

## Quién es quién

| Rol | Cómo se reconoce | Qué puede hacer |
| --- | --- | --- |
| **Visitante** (`anon`) | Sin sesión: quien reserva un turno desde la web | Ver qué horarios están ocupados (sin datos personales) y crear su propia reserva |
| **Paciente** (`authenticated`) | Entró con Google en "Mi espacio" | Ver solo lo suyo (turnos, mediciones, consentimientos, pedidos) |
| **Administradora** | Su mail figura en la tabla `admins` | Ver y gestionar todo (panel `/admin`). Hoy: solo `nutri.mva@gmail.com` |

La clave de servicio (`service_role`) **no se usa en ningún lado**: ni en el navegador ni en el servidor. Las reservas las
hace el servidor con la clave pública (`anon`) y quedan sujetas a las mismas reglas que cualquier visitante.

## Permisos por tabla

| Tabla | Visitante (`anon`) | Paciente | Administradora |
| --- | --- | --- | --- |
| `appointments` (turnos) | Lee solo `fecha` y `hora` de turnos no cancelados ni dados de baja. Crea turnos con consentimiento, horario de la grilla, jueves solo online y día no bloqueado | Lee los suyos (mismo mail) | Lee, crea y edita. **No borra**: la baja es lógica (`deleted_at`) |
| `patients` | — | Lee su ficha | Lee, crea y edita. Sin borrado físico |
| `measurements` (mediciones) | — | Lee las suyas | Lee, crea y edita. Sin borrado físico (baja lógica) |
| `consents` (consentimientos) | Solo agrega el de su reserva. Nunca lee | Agrega el suyo (contexto `patient_area`) y lee los suyos | Lee todos. Nadie modifica ni borra: es la prueba del consentimiento |
| `blocked_dates` (días sin atención) | Lee (para no ofrecer esos días) | Lee | Crea y borra |
| `data_requests` (pedidos de datos) | — | Crea el suyo y lo lee | Lee y actualiza el estado |
| `admins` | — | Lee solo su propia fila | Lee su fila |

## Otras defensas

- **Reserva atómica**: la función `book_appointment` guarda el turno y el consentimiento juntos (todo o nada). Corre con los
  permisos de quien la llama (`security invoker`), así que no esquiva ninguna regla.
- **Validación en el servidor**: `POST /api/appointments` revisa todo de nuevo (consentimiento, menores, disponibilidad,
  feriados, días bloqueados, largos máximos). Nada se confía a lo que valida el navegador.
- **Frenos**: límite por IP y por mail, y captcha de Cloudflare Turnstile (se activa con las variables de entorno). El límite
  es en memoria de cada instancia del servidor: reduce el abuso pero no es infalible.
- **Cancelación por la paciente**: la función `cancel_my_appointment` (única con `security definer`, solo para usuarios con sesión) cancela
  únicamente el turno cuyo mail coincide con el de la sesión, hasta 24 hs antes. Las pacientes siguen sin poder editar turnos.
- **API pública de horarios**: `GET /api/appointments` devuelve solo fechas, horas y días bloqueados; nunca datos de pacientes.
- **Mails**: todo texto que escribe el paciente se escapa antes de ponerlo en el HTML.
- **Descarga de datos**: `/mis-datos/descargar` filtra siempre por el mail de la sesión.
- **Sesión**: cookies de Supabase (`@supabase/ssr`). Al volver de Google se borra la cookie `*-code-verifier`, que ya no sirve.
- **CORS**: no hay `Access-Control-Allow-Origin` en ninguna ruta `/api/*`; solo responde a la propia web.

## Cabeceras HTTP (`next.config.ts`)

`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
`Permissions-Policy` sin cámara, micrófono ni geolocalización.

**Content-Security-Policy**: está activa en modo `Report-Only` (avisa en la consola del navegador, no bloquea). Para pasarla
a modo bloqueo: abrir el sitio con la consola abierta, navegar por la web, "Mi espacio" y el turnero, y comprobar que no
aparecen avisos de `Content-Security-Policy-Report-Only`. Si no hay, cambiar la clave en `next.config.ts` a
`Content-Security-Policy`. Pendiente a futuro: reemplazar `'unsafe-inline'` por nonces.

## Tareas que son tuyas (no se pueden hacer desde el código)

- Activar la verificación en dos pasos en la cuenta de Google de `nutri.mva@gmail.com` (es la única administradora).
- Configurar SPF, DKIM y DMARC del dominio de envío en Resend.
- Firmar o aceptar los acuerdos de tratamiento de datos (DPA) de Supabase, Vercel, Resend y Google.
- Revisar en la pantalla de consentimiento de Google (OAuth) el nombre y el logo de la aplicación.
