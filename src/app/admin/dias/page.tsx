import type { Metadata } from "next";
import { connection } from "next/server";
import { checkAdmin } from "@/lib/admin";
import { todayInArgentina } from "@/lib/turnos";
import { HOLIDAYS } from "@/config/holidays";
import { AdminBlocked, AdminShell } from "../AdminShell";
import DiasAdmin from "./DiasAdmin";

export const metadata: Metadata = {
  title: "Días sin atención | Nutrición MVA",
  robots: { index: false, follow: false },
};

export default async function DiasPage() {
  await connection();
  const check = await checkAdmin();
  if (check.status !== "ok") return <AdminBlocked check={check} />;

  const today = todayInArgentina();
  const { data, error } = await check.supabase
    .from("blocked_dates")
    .select("date, reason")
    .gte("date", today)
    .order("date");

  const holidays = [...HOLIDAYS].filter(([date]) => date >= today).map(([date, name]) => ({ date, name }));

  return (
    <AdminShell
      current="dias"
      eyebrow="PANEL PROFESIONAL · @NUTRICION.MVA"
      title="Días sin"
      script="atención"
      lead="Cargá vacaciones o ausencias: esos días no se pueden reservar en la web. Los feriados nacionales ya vienen cargados."
    >
      <DiasAdmin
        today={today}
        initial={(data ?? []) as { date: string; reason: string }[]}
        holidays={holidays}
        loadError={
          error
            ? `Si es la primera vez, aplicá la migración 20261218000000_auditoria_legal_seguridad.sql en Supabase. (Detalle: ${error.message})`
            : null
        }
      />
    </AdminShell>
  );
}
