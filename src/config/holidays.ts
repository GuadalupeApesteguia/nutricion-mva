// Feriados nacionales y días no laborables con fines turísticos (Argentina).
// Los días en que el consultorio no atiende. Formato: "AAAA-MM-DD" → nombre.
//
// ⚠️ VERIFICAR antes de confiar en esta lista:
//  · 2026: los tres días con fines turísticos (23/03, 10/07 y 07/12) salen de la Resolución 164/2025
//    (Boletín Oficial, dic. 2025), según la prensa. La página oficial de argentina.gob.ar no se pudo
//    leer completa al armar esta lista: confirmar contra https://www.argentina.gob.ar/jefatura/feriados-nacionales-2026
//  · 2027: al 18/12/2026 NO estaba publicado el decreto con los días turísticos. Acá van solo los
//    feriados que fija la Ley 27.399 (calculados con sus reglas de traslado). Cuando se publiquen los
//    días turísticos de 2027 hay que sumarlos. Fuente a consultar: argentina.gob.ar y el Boletín Oficial.
// Para ausencias o vacaciones se usa la tabla `blocked_dates` (se carga desde /admin), no este archivo.

export const HOLIDAYS: ReadonlyMap<string, string> = new Map<string, string>([
  // ---- 2026
  ["2026-01-01", "Año Nuevo"],
  ["2026-02-16", "Carnaval"],
  ["2026-02-17", "Carnaval"],
  ["2026-03-23", "Día no laborable con fines turísticos"],
  ["2026-03-24", "Día de la Memoria"],
  ["2026-04-02", "Día del Veterano y de los Caídos en Malvinas"],
  ["2026-04-03", "Viernes Santo"],
  ["2026-05-01", "Día del Trabajador"],
  ["2026-05-25", "Revolución de Mayo"],
  ["2026-06-15", "Paso a la Inmortalidad del Gral. Güemes (trasladado)"],
  ["2026-06-20", "Paso a la Inmortalidad del Gral. Belgrano"],
  ["2026-07-09", "Día de la Independencia"],
  ["2026-07-10", "Día no laborable con fines turísticos"],
  ["2026-08-17", "Paso a la Inmortalidad del Gral. San Martín"],
  ["2026-10-12", "Día del Respeto a la Diversidad Cultural"],
  ["2026-11-23", "Día de la Soberanía Nacional (trasladado)"],
  ["2026-12-07", "Día no laborable con fines turísticos"],
  ["2026-12-08", "Inmaculada Concepción de María"],
  ["2026-12-25", "Navidad"],

  // ---- 2027 (sin los días turísticos: pendientes de decreto)
  ["2027-01-01", "Año Nuevo"],
  ["2027-02-08", "Carnaval"],
  ["2027-02-09", "Carnaval"],
  ["2027-03-24", "Día de la Memoria"],
  ["2027-03-25", "Jueves Santo (día no laborable)"],
  ["2027-03-26", "Viernes Santo"],
  ["2027-04-02", "Día del Veterano y de los Caídos en Malvinas"],
  ["2027-05-01", "Día del Trabajador"],
  ["2027-05-25", "Revolución de Mayo"],
  ["2027-06-20", "Paso a la Inmortalidad del Gral. Belgrano"],
  ["2027-06-21", "Paso a la Inmortalidad del Gral. Güemes (trasladado)"],
  ["2027-07-09", "Día de la Independencia"],
  ["2027-08-16", "Paso a la Inmortalidad del Gral. San Martín (trasladado)"],
  ["2027-10-11", "Día del Respeto a la Diversidad Cultural (trasladado)"],
  ["2027-11-20", "Día de la Soberanía Nacional"],
  ["2027-12-08", "Inmaculada Concepción de María"],
  ["2027-12-25", "Navidad"],
]);
