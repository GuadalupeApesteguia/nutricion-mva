# Implementación de la auditoría (rama `fix/auditoria-legal-seguridad`)

Estado: **todo en la rama, nada subido a `main`, nada desplegado, ninguna migración aplicada.**
Verificado: `next build` sin errores, 40 tests pasando, TypeScript sin errores, sin claves secretas en el código del navegador.

## Qué se hizo, por fase

| Fase | Contenido | Archivos principales |
| --- | --- | --- |
| F0 | Configuración central del consultorio (un solo lugar para matrícula, CUIT, honorarios, plazos, proveedores) | `src/config/business.ts`, `holidays.ts`, `legal.ts` |
| F1 | Turnero correcto: feriados, jueves solo online, sede por día, duración real del turno, margen mínimo, días sin atención, hora de Argentina | `src/lib/availability.ts`, `src/data/services.ts`, `src/app/admin/dias/` |
| F2 | Consentimiento obligatorio y literal (con versión y huella), menores con adulto responsable, DNI opcional, validación en el servidor, límite de intentos y captcha | `src/lib/booking-validation.ts`, `src/app/api/appointments/route.ts`, `src/components/BookingFlow/TurneroOnline.tsx` |
| F3 | "Mi espacio": consentimiento vigente antes de ver datos, descarga (JSON y CSV), pedido de corrección o baja, bandeja de pedidos para la licenciada, baja lógica en vez de borrado | `src/app/mis-datos/*`, `src/app/admin/solicitudes/` |
| F4–F5 | Política de privacidad y condiciones reescritas, pie de página global con identidad y leyenda de la AAIP, botón de arrepentimiento preparado (apagado), sin título de "especialista" | `src/app/privacidad`, `src/app/condiciones`, `src/components/SiteFooter.tsx` |
| F6 | Cabeceras de seguridad, CSP en modo reporte, limpieza de cookie del acceso con Google, documentación de permisos | `next.config.ts`, `docs/security.md` |
| F7 | Kiwi: consentimiento expreso antes de reservar, mismas reglas de agenda que el turnero, interruptor de IA, panel accesible (foco, Escape, no tapa el formulario) | `src/components/Kiwi/*` |
| F8 | Calendario accesible (teclado, estados, motivos de día no disponible) | dentro del turnero |
| F9 | `robots`, `sitemap`, `metadataBase` y canonical, imagen para compartir de 88 KB, datos estructurados sin reseñas, sin `keywords` ni viewport duplicado | `src/app/robots.ts`, `sitemap.ts`, `layout.tsx` |

## Migración (NO aplicada)

Archivo: `supabase/migrations/20261218000000_auditoria_legal_seguridad.sql`.

**Hay que aplicarla ANTES de desplegar esta rama**, porque el servidor llama a la función `book_appointment` y usa tablas nuevas.
Para aplicarla: pegar el archivo en el SQL Editor de Supabase, o `supabase db push` con el proyecto vinculado.
Orden de las migraciones: `20261113…antropometria`, `20261204…turnos`, `20261217…turnos_hardening`, `20261218…auditoria_legal_seguridad`.

> **Revisada y probada en una base Postgres simulada** (no en Supabase real): corre completa, se puede volver a correr, y se
> comprobaron ~30 casos de permisos (reserva de visitante, horario repetido, jueves presencial, día bloqueado, menores, que el
> visitante no lea datos, que cada paciente vea solo lo suyo, que nadie borre y que la baja lógica libere el horario).
> Igual conviene aplicarla primero en un proyecto de prueba antes de producción. Nadie puede borrar turnos, pacientes ni
> mediciones desde la web (solo baja lógica).
>
> Límite que sigue existiendo (ya estaba antes): la clave pública de Supabase permite a cualquiera reservar llamando directo a la
> API, salteándose el captcha, el límite de intentos y la regla de feriados del servidor. La base igual impone horarios, jueves,
> días bloqueados y un turno por horario. Cerrarlo del todo exige reservar solo desde el servidor con la clave de servicio (decisión pendiente).

## Variables de entorno nuevas

- `TURNSTILE_SITE_KEY` (pública, se lee al construir el sitio) y `TURNSTILE_SECRET_KEY` (secreta). Sin ellas el captcha queda
  apagado (con aviso en el log). Hay que cargarlas vos en Vercel.
- `NEXT_PUBLIC_SITE_URL` (opcional): dominio público para `sitemap`, `canonical` y datos estructurados. Hoy usa `https://nutricion-mva.vercel.app`.

## Datos que hay que completar (hoy están en `null` y la web los oculta)

En `src/config/business.ts`: matrícula, CUIT, título de posgrado, número de RNBD, honorarios por servicio, si se aceptan obras
sociales/prepagas, y la región real del proyecto de Supabase (la política dice "Estados Unidos"; confirmarla en Supabase).
Cada vez que se cambie el texto de la política hay que subir `privacyPolicyVersion` (así se vuelve a pedir el consentimiento).

## Textos para revisión legal (`// REVISIÓN LEGAL`)

`src/config/legal.ts` (consentimiento del área de pacientes y avisos), `src/app/privacidad/page.tsx` (DNI, transferencia
internacional, Kiwi), `src/app/condiciones/page.tsx` (cancelación y ausencias, arrepentimiento, jurisdicción),
`src/components/ArrepentimientoLink.tsx`, `TurneroOnline.tsx`. Los textos que vinieron literales de la auditoría están tal cual.

## Decisiones propias (y cómo revertirlas)

- **Kiwi con IA queda activo** (`BUSINESS.kiwiAiEnabled = true`), porque la IA ya estaba en producción y elegida por vos; el prompt
  pedía `false`. La política lo explica de forma honesta (Google/Gemini, y que el peso o deporte que compartas va a Google).
  Para apagarla: `kiwiAiEnabled: false` → Kiwi responde solo con respuestas guionadas y no llama al servidor.
- **Reserva dentro de Kiwi**: pide el consentimiento escrito en el chat, es solo para mayores de 18 y, si el captcha está activo,
  deriva al formulario de la web.
- **Límite de intentos en memoria**: frena abusos simples pero no es infalible en un entorno con varias instancias (documentado).
- **Consentimiento y turno se guardan juntos** en una sola operación de base de datos (todo o nada).
- **Feriados**: no pude abrir la página oficial (error 404). Los de 2026 salen de la prensa citando la Resolución 164/2025; los de
  2027 son solo los fijos por ley (faltan los días puente, que aún no se decretaron). **Verificar en `src/config/holidays.ts`.**
- **CSP en modo reporte**: no bloquea nada todavía. Ver el paso para activarla en `docs/security.md`.
- `robots.txt` no bloquea `/admin` ni `/mis-datos` a propósito: tienen `noindex` y bloquearlos impediría que el buscador lo lea.
- La portada no necesita `priority` en imágenes: lo primero en cargar es texto; la foto de "Sobre mí" está más abajo.

## No pude hacer / no verifiqué

- Lighthouse antes/después (no está instalado en la máquina).
- Probar la migración y el flujo completo de reserva contra una base real (no se creó ningún turno real).
- Verificar los avisos de CSP en las páginas de "Mi espacio" con sesión iniciada.

## Tareas tuyas (no se pueden hacer desde el código)

1. Inscribir la base de datos en el RNBD (trámite en TAD, AAIP) y cargar el número.
2. Aceptar/firmar los DPA de Supabase, Vercel, Resend y Google.
3. Pantalla de consentimiento de Google (OAuth): revisar nombre y logo.
4. Activar la verificación en dos pasos en la cuenta de Google de `nutri.mva@gmail.com`.
5. SPF, DKIM y DMARC del dominio de envío en Resend.
6. Consultar al Colegio de Nutricionistas de la Provincia (publicidad, matrícula, uso de "especialista").
7. Consultar a la contadora por ARCA (facturación) antes de cobrar online.
8. Dominio propio.
9. Revisión de todos los textos legales por un abogado.
