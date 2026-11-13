import type { Measurement, MeasurementDetail } from "@/data/antropometria-demo";

// Fila tal como viene de la tabla public.measurements de Supabase.
// (Los numeric de Postgres llegan como number o string según el caso.)
export type MeasurementRow = {
  id: number;
  patient_id: number;
  measured_on: string;
  talla_cm: number | string | null;
  peso_kg: number | string;
  grasa_pct: number | string | null;
  masa_muscular_kg: number | string | null;
  pliegue_triceps: number | string | null;
  pliegue_subescapular: number | string | null;
  pliegue_supraespinal: number | string | null;
  pliegue_abdominal: number | string | null;
  pliegue_muslo: number | string | null;
  pliegue_pantorrilla: number | string | null;
  pliegues_suma: number | string | null;
  perimetro_brazo_relajado: number | string | null;
  perimetro_brazo_contraido: number | string | null;
  perimetro_cintura: number | string | null;
  perimetro_cadera: number | string | null;
  perimetro_muslo: number | string | null;
  perimetro_pantorrilla: number | string | null;
  diametro_humero: number | string | null;
  diametro_femur: number | string | null;
  somato_endo: number | string | null;
  somato_meso: number | string | null;
  somato_ecto: number | string | null;
  notas: string | null;
};

const num = (v: number | string | null | undefined): number | null =>
  v === null || v === undefined || v === "" ? null : Number(v);

/** Convierte filas de la base al formato del gráfico/resumen. */
export function toHistory(rows: MeasurementRow[]): Measurement[] {
  return rows.map((r) => ({
    date: r.measured_on,
    peso: num(r.peso_kg) ?? 0,
    grasa: num(r.grasa_pct) ?? NaN,
    musculo: num(r.masa_muscular_kg) ?? NaN,
    pliegues6: num(r.pliegues_suma) ?? NaN,
  }));
}

/** Detalle ISAK de una medición (para la sección "Detalle"). */
export function toDetail(r: MeasurementRow): MeasurementDetail {
  const list = (pairs: [string, number | string | null][]) =>
    pairs
      .map(([name, v]) => ({ name, value: num(v) }))
      .filter((x): x is { name: string; value: number } => x.value !== null);

  const endo = num(r.somato_endo);
  const meso = num(r.somato_meso);
  const ecto = num(r.somato_ecto);

  return {
    talla: num(r.talla_cm),
    pliegues: list([
      ["Tríceps", r.pliegue_triceps],
      ["Subescapular", r.pliegue_subescapular],
      ["Supraespinal", r.pliegue_supraespinal],
      ["Abdominal", r.pliegue_abdominal],
      ["Muslo frontal", r.pliegue_muslo],
      ["Pantorrilla", r.pliegue_pantorrilla],
    ]),
    perimetros: list([
      ["Brazo relajado", r.perimetro_brazo_relajado],
      ["Brazo contraído", r.perimetro_brazo_contraido],
      ["Cintura", r.perimetro_cintura],
      ["Cadera", r.perimetro_cadera],
      ["Muslo medio", r.perimetro_muslo],
      ["Pantorrilla", r.perimetro_pantorrilla],
    ]),
    diametros: list([
      ["Húmero", r.diametro_humero],
      ["Fémur", r.diametro_femur],
    ]),
    somatotipo: endo !== null && meso !== null && ecto !== null ? { endo, meso, ecto } : null,
    notas: r.notas,
  };
}
