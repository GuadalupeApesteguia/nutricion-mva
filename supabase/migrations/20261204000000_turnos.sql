-- =====================================================================
-- Nutrición MVA · Turnos
-- Pegar completo en Supabase → SQL Editor → Run.
-- Necesita que ya esté corrido 20261113000000_antropometria.sql
-- Se puede volver a correr sin problemas.
-- =====================================================================

create table if not exists public.appointments (
  -- Código que ve el paciente, ej: mva-3f9a01bc
  id text primary key check (id ~ '^mva-[0-9a-f]{8}$'),
  created_at timestamptz not null default now(),

  service_id text not null check (length(service_id) <= 60),
  service_name text not null check (length(service_name) <= 120),
  modality text not null check (modality in ('presencial', 'online')),
  appointment_date date not null,
  appointment_time time not null,
  status text not null default 'confirmado'
    check (status in ('confirmado', 'pendiente', 'completado', 'cancelado')),

  -- Datos del paciente (el mail puede faltar en los turnos cargados a mano)
  full_name text not null check (length(full_name) between 1 and 120),
  phone text not null check (length(phone) between 1 and 40),
  email text check (email = lower(email) and length(email) <= 200),
  id_number text not null default '' check (length(id_number) <= 30),
  sport_or_goal text not null default '' check (length(sport_or_goal) <= 200),
  notes text not null default '' check (length(notes) <= 1000)
);

-- No puede haber dos turnos activos el mismo día y horario
create unique index if not exists appointments_slot_idx
  on public.appointments (appointment_date, appointment_time)
  where status <> 'cancelado';

-- Para que cada paciente encuentre rápido los suyos
create index if not exists appointments_email_idx
  on public.appointments (email, appointment_date);

alter table public.appointments enable row level security;

-- ---------------------------------------------------------------------
-- Reglas de acceso
--   Visitante (sin sesión): reserva, y ve solo QUÉ horarios están ocupados.
--   Paciente con sesión: ve sus turnos (por su mail de Google).
--   Administradora: ve y maneja todos.
-- ---------------------------------------------------------------------
drop policy if exists "appointments: visitante ve ocupados" on public.appointments;
create policy "appointments: visitante ve ocupados" on public.appointments
  for select to anon
  using (
    status <> 'cancelado'
    and appointment_date >= (now() at time zone 'America/Argentina/Buenos_Aires')::date
  );

drop policy if exists "appointments: visitante reserva" on public.appointments;
create policy "appointments: visitante reserva" on public.appointments
  for insert to anon
  with check (
    status = 'confirmado'
    and email is not null
    and extract(isodow from appointment_date) <= 5
    and appointment_date >= (now() at time zone 'America/Argentina/Buenos_Aires')::date
    and appointment_date <= (now() at time zone 'America/Argentina/Buenos_Aires')::date + 365
  );

drop policy if exists "appointments: ver" on public.appointments;
create policy "appointments: ver" on public.appointments
  for select to authenticated
  using (
    email = (select lower(auth.jwt() ->> 'email'))
    or exists (select 1 from public.admins a where a.email = (select lower(auth.jwt() ->> 'email')))
  );

drop policy if exists "appointments: admin crea" on public.appointments;
create policy "appointments: admin crea" on public.appointments
  for insert to authenticated
  with check (exists (select 1 from public.admins a where a.email = (select lower(auth.jwt() ->> 'email'))));

drop policy if exists "appointments: admin edita" on public.appointments;
create policy "appointments: admin edita" on public.appointments
  for update to authenticated
  using (exists (select 1 from public.admins a where a.email = (select lower(auth.jwt() ->> 'email'))))
  with check (exists (select 1 from public.admins a where a.email = (select lower(auth.jwt() ->> 'email'))));

drop policy if exists "appointments: admin borra" on public.appointments;
create policy "appointments: admin borra" on public.appointments
  for delete to authenticated
  using (exists (select 1 from public.admins a where a.email = (select lower(auth.jwt() ->> 'email'))));

-- ---------------------------------------------------------------------
-- Permisos de la API. Al visitante se le habilitan columnas puntuales:
-- nunca puede leer nombres, teléfonos ni mails.
-- ---------------------------------------------------------------------
revoke all on public.appointments from anon, authenticated;
grant select (appointment_date, appointment_time, status) on public.appointments to anon;
grant insert (
  id, service_id, service_name, modality, appointment_date, appointment_time,
  full_name, phone, email, id_number, sport_or_goal, notes
) on public.appointments to anon;
grant select, insert, update, delete on public.appointments to authenticated;
