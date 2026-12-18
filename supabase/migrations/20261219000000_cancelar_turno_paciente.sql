-- =====================================================================
-- Nutrición MVA · La paciente cancela su propio turno desde "Mi espacio"
--
-- ⚠️ NO está aplicada. Va DESPUÉS de 20261218000000_auditoria_legal_seguridad.sql.
--   Supabase → SQL Editor → pegar completo → Run (se puede repetir sin problemas).
--
-- Por qué una función y no una regla de UPDATE: las pacientes no tienen permiso para
-- editar turnos (y no deben tenerlo: podrían cambiar la fecha o el nombre). Esta función
-- hace UNA sola cosa: pasar SU turno a "cancelado", hasta 24 hs antes.
--
-- Es "security definer" a propósito (corre con permisos del dueño para poder actualizar),
-- por eso: se limita a la persona de la sesión (su mail), solo la puede ejecutar quien
-- inició sesión (nunca un visitante) y fija su search_path.
--
-- El plazo de 24 hs es el mínimo que impone la base. La web muestra y exige el de
-- BUSINESS.cancellationHours (src/config/business.ts); si algún día se sube, la base
-- sigue aceptando desde las 24 hs pero la web ya no ofrece el botón.
-- =====================================================================

create or replace function public.cancel_my_appointment(p_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(auth.jwt() ->> 'email');
  v_row public.appointments%rowtype;
  v_start timestamptz;
begin
  if v_email is null or v_email = '' then
    return jsonb_build_object('result', 'no_session');
  end if;

  select * into v_row
  from public.appointments
  where id = p_id
    and email = v_email
    and deleted_at is null
  for update;

  if not found then
    return jsonb_build_object('result', 'not_found');
  end if;

  if v_row.status = 'cancelado' then
    return jsonb_build_object('result', 'already_cancelled');
  end if;
  if v_row.status not in ('confirmado', 'pendiente') then
    return jsonb_build_object('result', 'not_cancellable');
  end if;

  -- Hora de Argentina (UTC-3 todo el año)
  v_start := (v_row.appointment_date + v_row.appointment_time) at time zone 'America/Argentina/Buenos_Aires';
  if v_start - now() < interval '24 hours' then
    return jsonb_build_object('result', 'too_late');
  end if;

  update public.appointments set status = 'cancelado' where id = v_row.id;

  return jsonb_build_object(
    'result', 'ok',
    'id', v_row.id,
    'service_name', v_row.service_name,
    'appointment_date', v_row.appointment_date,
    'appointment_time', to_char(v_row.appointment_time, 'HH24:MI'),
    'full_name', v_row.full_name,
    'phone', v_row.phone,
    'email', v_row.email
  );
end;
$$;

revoke all on function public.cancel_my_appointment(text) from public, anon;
grant execute on function public.cancel_my_appointment(text) to authenticated;
