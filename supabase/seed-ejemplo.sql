-- =====================================================================
-- OPCIONAL · Datos de EJEMPLO para probar el panel.
-- Crea un paciente de prueba con 5 mediciones.
-- Cambiá 'paciente.prueba@gmail.com' por el mail de Google con el que vas a probar.
-- Correr DESPUÉS de la migración. Para borrarlos, ver el final.
-- =====================================================================

insert into public.patients (email, full_name)
values ('paciente.prueba@gmail.com', 'Paciente de prueba')
on conflict (email) do nothing;

insert into public.measurements (
  patient_id, measured_on, talla_cm, peso_kg, grasa_pct, masa_muscular_kg,
  pliegue_triceps, pliegue_subescapular, pliegue_supraespinal,
  pliegue_abdominal, pliegue_muslo, pliegue_pantorrilla,
  perimetro_brazo_relajado, perimetro_brazo_contraido, perimetro_cintura,
  perimetro_cadera, perimetro_muslo, perimetro_pantorrilla,
  diametro_humero, diametro_femur, somato_endo, somato_meso, somato_ecto, notas
)
select p.id, v.*
from public.patients p,
(values
  ('2026-05-15'::date, 165.0, 68.4, 24.8, 28.9, 20.0, 15.0, 13.0, 21.0, 18.0, 11.0, 28.5, 29.5, 76.0, 99.0, 55.0, 35.5, 6.2, 9.0, 4.2, 3.4, 2.1, 'Primera consulta'),
  ('2026-07-01'::date, 165.0, 67.6, 23.6, 29.2, 18.0, 14.0, 12.0, 20.0, 17.0, 10.0, 28.2, 29.4, 75.0, 98.2, 54.5, 35.4, 6.2, 9.0, 3.9, 3.5, 2.2, null),
  ('2026-08-12'::date, 165.0, 66.9, 22.5, 29.6, 17.0, 13.0, 11.0, 18.0, 16.0, 9.0, 27.9, 29.2, 74.0, 97.6, 54.0, 35.2, 6.2, 9.0, 3.6, 3.6, 2.3, null),
  ('2026-09-25'::date, 165.0, 66.5, 21.7, 29.9, 16.0, 12.0, 10.5, 17.0, 15.0, 8.5, 27.7, 29.1, 73.0, 97.0, 53.5, 35.1, 6.2, 9.0, 3.3, 3.7, 2.4, null),
  ('2026-11-06'::date, 165.0, 66.1, 20.9, 30.3, 15.0, 11.0, 10.0, 16.0, 14.0, 8.0, 27.5, 29.0, 72.0, 96.5, 53.0, 35.0, 6.2, 9.0, 3.1, 3.8, 2.5, 'Buena evolución')
) as v
where p.email = 'paciente.prueba@gmail.com'
  and not exists (
    select 1 from public.measurements m
    where m.patient_id = p.id and m.measured_on = v.column1
  );

-- Para BORRAR estos datos de ejemplo:
-- delete from public.patients where email = 'paciente.prueba@gmail.com';
