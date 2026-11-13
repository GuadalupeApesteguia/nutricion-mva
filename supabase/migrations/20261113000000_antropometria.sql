-- =====================================================================
-- Nutrición MVA · Antropometrías de pacientes
-- Pegar completo en Supabase → SQL Editor → Run.
-- Se puede volver a correr sin problemas (usa "if not exists").
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) Administradores (pueden cargar y ver todas las mediciones)
--    Solo se modifica desde acá (SQL), nunca desde la página.
-- ---------------------------------------------------------------------
create table if not exists public.admins (
  email text primary key check (email = lower(email))
);

alter table public.admins enable row level security;

-- Cada usuario puede ver solo si su propio mail está en la lista
drop policy if exists "admins: ver el propio" on public.admins;
create policy "admins: ver el propio" on public.admins
  for select to authenticated
  using (email = (select lower(auth.jwt() ->> 'email')));

-- ---------------------------------------------------------------------
-- 2) Pacientes (se identifican por su mail de Google)
-- ---------------------------------------------------------------------
create table if not exists public.patients (
  id bigint generated always as identity primary key,
  email text not null unique check (email = lower(email)),
  full_name text not null,
  created_at timestamptz not null default now()
);

alter table public.patients enable row level security;

-- ---------------------------------------------------------------------
-- 3) Mediciones antropométricas (protocolo ISAK)
-- ---------------------------------------------------------------------
create table if not exists public.measurements (
  id bigint generated always as identity primary key,
  patient_id bigint not null references public.patients (id) on delete cascade,
  measured_on date not null,

  -- Básicas
  talla_cm numeric(5,1),
  peso_kg numeric(5,2) not null check (peso_kg > 0),
  grasa_pct numeric(4,1) check (grasa_pct between 0 and 80),
  masa_muscular_kg numeric(5,2) check (masa_muscular_kg >= 0),

  -- Pliegues cutáneos (mm)
  pliegue_triceps numeric(4,1),
  pliegue_subescapular numeric(4,1),
  pliegue_supraespinal numeric(4,1),
  pliegue_abdominal numeric(4,1),
  pliegue_muslo numeric(4,1),
  pliegue_pantorrilla numeric(4,1),
  -- Sumatoria calculada automáticamente
  pliegues_suma numeric(5,1) generated always as (
    coalesce(pliegue_triceps, 0) + coalesce(pliegue_subescapular, 0) +
    coalesce(pliegue_supraespinal, 0) + coalesce(pliegue_abdominal, 0) +
    coalesce(pliegue_muslo, 0) + coalesce(pliegue_pantorrilla, 0)
  ) stored,

  -- Perímetros (cm)
  perimetro_brazo_relajado numeric(5,1),
  perimetro_brazo_contraido numeric(5,1),
  perimetro_cintura numeric(5,1),
  perimetro_cadera numeric(5,1),
  perimetro_muslo numeric(5,1),
  perimetro_pantorrilla numeric(5,1),

  -- Diámetros (cm)
  diametro_humero numeric(4,1),
  diametro_femur numeric(4,1),

  -- Somatotipo
  somato_endo numeric(3,1),
  somato_meso numeric(3,1),
  somato_ecto numeric(3,1),

  notas text,
  created_at timestamptz not null default now(),
  created_by text default (lower(auth.jwt() ->> 'email'))
);

-- Índice para las reglas de acceso y para listar por paciente/fecha
create index if not exists measurements_patient_date_idx
  on public.measurements (patient_id, measured_on);

alter table public.measurements enable row level security;

-- ---------------------------------------------------------------------
-- 4) Reglas de acceso (RLS)
--    Paciente: solo LEE lo suyo (por su mail de Google).
--    Administrador: lee y escribe todo.
-- ---------------------------------------------------------------------

-- Pacientes
drop policy if exists "patients: ver" on public.patients;
create policy "patients: ver" on public.patients
  for select to authenticated
  using (
    email = (select lower(auth.jwt() ->> 'email'))
    or exists (select 1 from public.admins a where a.email = (select lower(auth.jwt() ->> 'email')))
  );

drop policy if exists "patients: admin crea" on public.patients;
create policy "patients: admin crea" on public.patients
  for insert to authenticated
  with check (exists (select 1 from public.admins a where a.email = (select lower(auth.jwt() ->> 'email'))));

drop policy if exists "patients: admin edita" on public.patients;
create policy "patients: admin edita" on public.patients
  for update to authenticated
  using (exists (select 1 from public.admins a where a.email = (select lower(auth.jwt() ->> 'email'))))
  with check (exists (select 1 from public.admins a where a.email = (select lower(auth.jwt() ->> 'email'))));

drop policy if exists "patients: admin borra" on public.patients;
create policy "patients: admin borra" on public.patients
  for delete to authenticated
  using (exists (select 1 from public.admins a where a.email = (select lower(auth.jwt() ->> 'email'))));

-- Mediciones
drop policy if exists "measurements: ver" on public.measurements;
create policy "measurements: ver" on public.measurements
  for select to authenticated
  using (
    exists (
      select 1 from public.patients p
      where p.id = measurements.patient_id
        and p.email = (select lower(auth.jwt() ->> 'email'))
    )
    or exists (select 1 from public.admins a where a.email = (select lower(auth.jwt() ->> 'email')))
  );

drop policy if exists "measurements: admin crea" on public.measurements;
create policy "measurements: admin crea" on public.measurements
  for insert to authenticated
  with check (exists (select 1 from public.admins a where a.email = (select lower(auth.jwt() ->> 'email'))));

drop policy if exists "measurements: admin edita" on public.measurements;
create policy "measurements: admin edita" on public.measurements
  for update to authenticated
  using (exists (select 1 from public.admins a where a.email = (select lower(auth.jwt() ->> 'email'))))
  with check (exists (select 1 from public.admins a where a.email = (select lower(auth.jwt() ->> 'email'))));

drop policy if exists "measurements: admin borra" on public.measurements;
create policy "measurements: admin borra" on public.measurements
  for delete to authenticated
  using (exists (select 1 from public.admins a where a.email = (select lower(auth.jwt() ->> 'email'))));

-- ---------------------------------------------------------------------
-- 5) Permisos de la API: solo usuarios con sesión (nunca anónimos).
--    Las reglas de arriba deciden QUÉ filas ve cada uno.
-- ---------------------------------------------------------------------
revoke all on public.admins, public.patients, public.measurements from anon;
grant select on public.admins to authenticated;
grant select, insert, update, delete on public.patients to authenticated;
grant select, insert, update, delete on public.measurements to authenticated;

-- ---------------------------------------------------------------------
-- 6) Administradores iniciales  ← REVISAR ESTOS MAILS
-- ---------------------------------------------------------------------
-- Para sumar otra cuenta administradora, agregala a esta lista o corré:
--   insert into public.admins (email) values ('otro@gmail.com');
-- Para sacar una:
--   delete from public.admins where email = 'otro@gmail.com';
insert into public.admins (email) values
  ('nutri.mva@gmail.com')   -- Lic. Virginia Apesteguia
on conflict (email) do nothing;
