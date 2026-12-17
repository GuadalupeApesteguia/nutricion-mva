-- =====================================================================
-- Nutrición MVA · Endurecer la reserva de turnos (revisión de seguridad)
-- Pegar completo en Supabase → SQL Editor → Run. Se puede recorrer varias veces.
--
-- Qué arregla:
--   Antes, un visitante podía reservar en CUALQUIER horario (ej: 03:03),
--   insertando filas directo contra la API, sin pasar por la web. Ahora la
--   base solo acepta los horarios reales de atención. Sigue habiendo un
--   turno por horario (índice único), así que no se puede llenar de basura.
-- =====================================================================

drop policy if exists "appointments: visitante reserva" on public.appointments;
create policy "appointments: visitante reserva" on public.appointments
  for insert to anon
  with check (
    status = 'confirmado'
    and email is not null
    and extract(isodow from appointment_date) <= 5
    and appointment_date >= (now() at time zone 'America/Argentina/Buenos_Aires')::date
    and appointment_date <= (now() at time zone 'America/Argentina/Buenos_Aires')::date + 365
    -- Solo los horarios de la agenda (ver AVAILABLE_SLOTS en src/data/services.ts)
    and appointment_time in (
      '08:30','09:30','10:30','11:30','14:00','15:00','16:00','17:00','18:00','19:00'
    )
  );
