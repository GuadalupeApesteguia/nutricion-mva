// Antropometría DE EJEMPLO para mostrar el panel del paciente.
// Más adelante estos datos vendrán de la base (cargados por Virginia).

export type Measurement = {
  date: string; // AAAA-MM-DD
  peso: number; // kg
  grasa: number; // % masa adiposa
  musculo: number; // kg masa muscular
  pliegues6: number; // mm, sumatoria de 6 pliegues
};

export type MetricKey = Exclude<keyof Measurement, "date">;

export const METRICS: { key: MetricKey; label: string; unit: string; decimals: number }[] = [
  { key: "peso", label: "Peso", unit: "kg", decimals: 1 },
  { key: "grasa", label: "% Grasa", unit: "%", decimals: 1 },
  { key: "musculo", label: "Masa muscular", unit: "kg", decimals: 1 },
  { key: "pliegues6", label: "Σ 6 pliegues", unit: "mm", decimals: 0 },
];

export const DEMO_HISTORY: Measurement[] = [
  { date: "2026-05-15", peso: 68.4, grasa: 24.8, musculo: 28.9, pliegues6: 98 },
  { date: "2026-07-01", peso: 67.6, grasa: 23.6, musculo: 29.2, pliegues6: 91 },
  { date: "2026-08-12", peso: 66.9, grasa: 22.5, musculo: 29.6, pliegues6: 84 },
  { date: "2026-09-25", peso: 66.5, grasa: 21.7, musculo: 29.9, pliegues6: 79 },
  { date: "2026-11-06", peso: 66.1, grasa: 20.9, musculo: 30.3, pliegues6: 74 },
];

export type MeasurementDetail = {
  talla: number | null;
  pliegues: { name: string; value: number }[];
  perimetros: { name: string; value: number }[];
  diametros: { name: string; value: number }[];
  somatotipo: { endo: number; meso: number; ecto: number } | null;
  notas?: string | null;
};

// Detalle de la última medición (protocolo ISAK)
export const DEMO_LATEST_DETAIL: MeasurementDetail = {
  talla: 165, // cm
  pliegues: [
    { name: "Tríceps", value: 15 },
    { name: "Subescapular", value: 11 },
    { name: "Supraespinal", value: 10 },
    { name: "Abdominal", value: 16 },
    { name: "Muslo frontal", value: 14 },
    { name: "Pantorrilla", value: 8 },
  ], // mm
  perimetros: [
    { name: "Brazo relajado", value: 27.5 },
    { name: "Brazo contraído", value: 29.0 },
    { name: "Cintura", value: 72.0 },
    { name: "Cadera", value: 96.5 },
    { name: "Muslo medio", value: 53.0 },
    { name: "Pantorrilla", value: 35.0 },
  ], // cm
  diametros: [
    { name: "Húmero", value: 6.2 },
    { name: "Fémur", value: 9.0 },
  ], // cm
  somatotipo: { endo: 3.1, meso: 3.8, ecto: 2.5 },
};
