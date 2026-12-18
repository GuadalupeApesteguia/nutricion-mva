-- =====================================================================
-- Nutrición MVA · Auditoría legal y de seguridad (F1, F2, F3, F6)
--
-- ⚠️ NO está aplicada. Revisarla y correrla a propósito:
--     Supabase → SQL Editor → pegar completo → Run
--   o, con la CLI:  supabase db push
-- Va DESPUÉS de 20261113000000, 20261204000000 y 20261217000000.
-- Se puede volver a correr sin problemas (usa "if not exists" / "drop … if exists").
--
-- IMPORTANTE: aplicarla ANTES de publicar el código de esta rama. La web nueva
-- reserva con la función book_appointment y usa las tablas de acá.
--
-- Qué hace:
--   1) appointments: menores/responsable, consentimiento, auditoría y baja lógica.
--   2) consents: registro de cada consentimiento (qué texto, qué versión, cuándo).
--   3) blocked_dates: días sin atención (vacaciones, ausencias) cargados desde /admin.
--   4) data_requests: pedidos de acceso, corrección o supresión de datos (Ley 25.326).
--   5) Auditoría (created_by / updated_by / updated_at) y baja lógica (deleted_at):
--      ya no se borra nada de la historia clínica desde la web.
--   6) book_appointment(): reserva + consentimiento en UNA transacción.
--   7) Reglas de la base: jueves solo online y no se reserva en días bloqueados.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0) Auditoría: quién creó / modificó cada fila
-- ---------------------------------------------------------------------
create or replace function public.set_audit_fields()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  actor text := lower(auth.jwt() ->> 'email');
begin
  if tg_op = 'INSERT' then
    new.created_by := coalesce(new.created_by, actor);
  else
    new.updated_at := now();
    new.updated_by := actor;
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- 1) Consentimientos
-- ---------------------------------------------------------------------
create table if not exists public.consents (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email = lower(email) and length(email) <= 200),
  user_id uuid references auth.users (id) on delete set null,
  -- Sin FK a appointments para no atar el orden de borrado; se enlaza por id.
  appointment_id text check (appointment_id is null or length(appointment_id) <= 20),
  context text not null check (context in ('booking', 'patient_area')),
  policy_version text not null check (length(policy_version) between 1 and 20),
  -- SHA-256 del texto exacto que vio la persona al aceptar
  consent_text_hash text not null check (consent_text_hash ~ '^[0-9a-f]{64}$'),
  is_minor boolean not null default false,
  guardian_name text check (guardian_name is null or length(guardian_name) between 1 and 120),
  guardian_dni text check (guardian_dni is null or length(guardian_dni) <= 30),
  created_at timestamptz not null default now(),
  constraint consents_minor_guardian_chk
    check (not is_minor or (guardian_name is not null and guardian_dni is not null))
);

create index if not exists consents_email_idx on public.consents (email, created_at desc);

alter table public.consents enable row level security;

-- Visitante: solo puede AGREGAR el consentimiento de su reserva. Nunca leerlo.
drop policy if exists "consents: visitante registra" on public.consents;
create policy "consents: visitante registra" on public.consents
  for insert to anon
  with check (context = 'booking' and user_id is null);

-- Paciente con sesión: registra el suyo desde "Mis datos" y lee solo los suyos.
drop policy if exists "consents: paciente registra" on public.consents;
create policy "consents: paciente registra" on public.consents
  for insert to authenticated
  with check (
    context = 'patient_area'
    and user_id = (select auth.uid())
    and email = (select lower(auth.jwt() ->> 'email'))
  );

drop policy if exists "consents: ver" on public.consents;
create policy "consents: ver" on public.consents
  for select to authenticated
  using (
    email = (select lower(auth.jwt() ->> 'email'))
    or exists (select 1 from public.admins a where a.email = (select lower(auth.jwt() ->> 'email')))
  );

-- Sin update ni delete para nadie: es la prueba del consentimiento.
revoke all on public.consents from anon, authenticated;
grant insert (
  id, email, appointment_id, context, policy_version, consent_text_hash,
  is_minor, guardian_name, guardian_dni
) on public.consents to anon;
grant insert (
  id, email, user_id, appointment_id, context, policy_version, consent_text_hash,
  is_minor, guardian_name, guardian_dni
) on public.consents to authenticated;
grant select on public.consents to authenticated;

-- ---------------------------------------------------------------------
-- 2) appointments: menores, consentimiento, auditoría, baja lógica
-- ---------------------------------------------------------------------
alter table public.appointments
  add column if not exists is_minor boolean not null default false,
  add column if not exists guardian_name text,
  add column if not exists guardian_dni text,
  add column if not exists consent_id uuid,
  add column if not exists created_by text,
  add column if not exists updated_by text,
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists deleted_at timestamptz;

alter table public.appointments drop constraint if exists appointments_guardian_len_chk;
alter table public.appointments add constraint appointments_guardian_len_chk
  check (
    (guardian_name is null or length(guardian_name) between 1 and 120)
    and (guardian_dni is null or length(guardian_dni) <= 30)
  );

alter table public.appointments drop constraint if exists appointments_minor_guardian_chk;
alter table public.appointments add constraint appointments_minor_guardian_chk
  check (not is_minor or (guardian_name is not null and guardian_dni is not null));

-- El consentimiento se inserta en la misma transacción: la FK se chequea al final.
alter table public.appointments drop constraint if exists appointments_consent_fk;
alter table public.appointments add constraint appointments_consent_fk
  foreign key (consent_id) references public.consents (id)
  deferrable initially deferred;

-- Un turno dado de baja libera el horario
drop index if exists public.appointments_slot_idx;
create unique index appointments_slot_idx
  on public.appointments (appointment_date, appointment_time)
  where status <> 'cancelado' and deleted_at is null;

drop trigger if exists appointments_audit on public.appointments;
create trigger appointments_audit
  before insert or update on public.appointments
  for each row execute function public.set_audit_fields();

-- ---------------------------------------------------------------------
-- 3) Días sin atención
-- ---------------------------------------------------------------------
create table if not exists public.blocked_dates (
  date date primary key,
  -- Se muestra tal cual en la web ("Sin atención ese día"): no poner datos personales.
  reason text not null default '' check (length(reason) <= 120),
  created_at timestamptz not null default now(),
  created_by text default (lower(auth.jwt() ->> 'email'))
);

alter table public.blocked_dates enable row level security;

drop policy if exists "blocked_dates: todos ven" on public.blocked_dates;
create policy "blocked_dates: todos ven" on public.blocked_dates
  for select to anon, authenticated
  using (true);

drop policy if exists "blocked_dates: admin crea" on public.blocked_dates;
create policy "blocked_dates: admin crea" on public.blocked_dates
  for insert to authenticated
  with check (exists (select 1 from public.admins a where a.email = (select lower(auth.jwt() ->> 'email'))));

drop policy if exists "blocked_dates: admin borra" on public.blocked_dates;
create policy "blocked_dates: admin borra" on public.blocked_dates
  for delete to authenticated
  using (exists (select 1 from public.admins a where a.email = (select lower(auth.jwt() ->> 'email'))));

revoke all on public.blocked_dates from anon, authenticated;
grant select on public.blocked_dates to anon, authenticated;
grant insert (date, reason) on public.blocked_dates to authenticated;
grant delete on public.blocked_dates to authenticated;

-- ---------------------------------------------------------------------
-- 4) Pedidos de acceso / corrección / supresión (Ley 25.326)
--    Plazos: acceso 10 días corridos; corrección o supresión 5 días hábiles.
-- ---------------------------------------------------------------------
create table if not exists public.data_requests (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('acceso', 'correccion', 'supresion')),
  email text not null check (email = lower(email) and length(email) <= 200),
  user_id uuid references auth.users (id) on delete set null,
  message text not null default '' check (length(message) <= 1000),
  status text not null default 'pendiente'
    check (status in ('pendiente', 'en_curso', 'resuelto', 'rechazado')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  updated_by text
);

create index if not exists data_requests_status_idx on public.data_requests (status, created_at);

alter table public.data_requests enable row level security;

drop policy if exists "data_requests: paciente pide" on public.data_requests;
create policy "data_requests: paciente pide" on public.data_requests
  for insert to authenticated
  with check (
    status = 'pendiente'
    and user_id = (select auth.uid())
    and email = (select lower(auth.jwt() ->> 'email'))
  );

drop policy if exists "data_requests: ver" on public.data_requests;
create policy "data_requests: ver" on public.data_requests
  for select to authenticated
  using (
    email = (select lower(auth.jwt() ->> 'email'))
    or exists (select 1 from public.admins a where a.email = (select lower(auth.jwt() ->> 'email')))
  );

drop policy if exists "data_requests: admin resuelve" on public.data_requests;
create policy "data_requests: admin resuelve" on public.data_requests
  for update to authenticated
  using (exists (select 1 from public.admins a where a.email = (select lower(auth.jwt() ->> 'email'))))
  with check (exists (select 1 from public.admins a where a.email = (select lower(auth.jwt() ->> 'email'))));

revoke all on public.data_requests from anon, authenticated;
grant select on public.data_requests to authenticated;
grant insert (type, email, user_id, message) on public.data_requests to authenticated;
grant update (status, resolved_at, updated_by) on public.data_requests to authenticated;

-- ---------------------------------------------------------------------
-- 5) Baja lógica y auditoría en pacientes y mediciones
--    Nadie borra filas desde la web: se marcan con deleted_at.
--    (Borrar de verdad queda para el SQL Editor, p. ej. ante un pedido de supresión.)
-- ---------------------------------------------------------------------
alter table public.patients
  add column if not exists created_by text,
  add column if not exists updated_by text,
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists deleted_at timestamptz;

alter table public.measurements
  add column if not exists updated_by text,
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists deleted_at timestamptz;

drop trigger if exists patients_audit on public.patients;
create trigger patients_audit
  before insert or update on public.patients
  for each row execute function public.set_audit_fields();

drop trigger if exists measurements_audit on public.measurements;
create trigger measurements_audit
  before insert or update on public.measurements
  for each row execute function public.set_audit_fields();

drop policy if exists "appointments: admin borra" on public.appointments;
drop policy if exists "patients: admin borra" on public.patients;
drop policy if exists "measurements: admin borra" on public.measurements;
revoke delete on public.appointments, public.patients, public.measurements from authenticated;

-- ---------------------------------------------------------------------
-- 6) Reserva pública: reglas de la base
-- ---------------------------------------------------------------------
-- El visitante sigue viendo solo QUÉ horarios están ocupados (sin datos de nadie)
drop policy if exists "appointments: visitante ve ocupados" on public.appointments;
create policy "appointments: visitante ve ocupados" on public.appointments
  for select to anon
  using (
    status <> 'cancelado'
    and deleted_at is null
    and appointment_date >= (now() at time zone 'America/Argentina/Buenos_Aires')::date
  );

drop policy if exists "appointments: visitante reserva" on public.appointments;
create policy "appointments: visitante reserva" on public.appointments
  for insert to anon
  with check (
    status = 'confirmado'
    and deleted_at is null
    and email is not null
    and consent_id is not null
    and extract(isodow from appointment_date) <= 5
    and appointment_date >= (now() at time zone 'America/Argentina/Buenos_Aires')::date
    and appointment_date <= (now() at time zone 'America/Argentina/Buenos_Aires')::date + 365
    -- Solo los horarios de la agenda (ver AVAILABLE_SLOTS en src/data/services.ts)
    and appointment_time in (
      '08:30','09:30','10:30','11:30','14:00','15:00','16:00','17:00','18:00','19:00'
    )
    -- Los jueves no hay sede presencial: solo online
    and (modality = 'online' or extract(isodow from appointment_date) <> 4)
    -- Días que la licenciada bloqueó
    and not exists (select 1 from public.blocked_dates b where b.date = appointment_date)
  );
-- Feriados: los valida el servidor con src/config/holidays.ts (la base no los conoce).

revoke insert on public.appointments from anon;
grant insert (
  id, service_id, service_name, modality, appointment_date, appointment_time,
  full_name, phone, email, id_number, sport_or_goal, notes,
  is_minor, guardian_name, guardian_dni, consent_id
) on public.appointments to anon;
grant select (appointment_date, appointment_time, status, deleted_at) on public.appointments to anon;

-- Reserva + consentimiento en una sola transacción: o quedan los dos o ninguno.
-- security invoker: se aplican las mismas reglas (RLS) que a una inserción directa.
create or replace function public.book_appointment(p_appointment jsonb, p_consent jsonb)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_consent uuid := gen_random_uuid();
begin
  insert into public.appointments (
    id, service_id, service_name, modality, appointment_date, appointment_time,
    full_name, phone, email, id_number, sport_or_goal, notes,
    is_minor, guardian_name, guardian_dni, consent_id
  ) values (
    p_appointment ->> 'id',
    p_appointment ->> 'service_id',
    p_appointment ->> 'service_name',
    p_appointment ->> 'modality',
    (p_appointment ->> 'appointment_date')::date,
    (p_appointment ->> 'appointment_time')::time,
    p_appointment ->> 'full_name',
    p_appointment ->> 'phone',
    lower(p_appointment ->> 'email'),
    coalesce(p_appointment ->> 'id_number', ''),
    coalesce(p_appointment ->> 'sport_or_goal', ''),
    coalesce(p_appointment ->> 'notes', ''),
    coalesce((p_appointment ->> 'is_minor')::boolean, false),
    nullif(p_appointment ->> 'guardian_name', ''),
    nullif(p_appointment ->> 'guardian_dni', ''),
    v_consent
  );

  insert into public.consents (
    id, email, appointment_id, context, policy_version, consent_text_hash,
    is_minor, guardian_name, guardian_dni
  ) values (
    v_consent,
    lower(p_appointment ->> 'email'),
    p_appointment ->> 'id',
    'booking',
    p_consent ->> 'policy_version',
    p_consent ->> 'consent_text_hash',
    coalesce((p_appointment ->> 'is_minor')::boolean, false),
    nullif(p_appointment ->> 'guardian_name', ''),
    nullif(p_appointment ->> 'guardian_dni', '')
  );
end;
$$;

revoke all on function public.book_appointment(jsonb, jsonb) from public;
grant execute on function public.book_appointment(jsonb, jsonb) to anon, authenticated;
