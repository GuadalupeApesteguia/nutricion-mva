import type { Metadata } from "next";
import Link from "next/link";
import Logo from "@/components/Logo";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { sortAppointments, toAppointment, todayInArgentina, type AppointmentRow } from "@/lib/turnos";
import TurnosAdmin from "./TurnosAdmin";
import s from "./mediciones/mediciones.module.css";

export const metadata: Metadata = {
  title: "Turnos | Nutrición MVA",
  robots: { index: false },
};

export default async function AdminPage() {
  // Siempre se arma en el momento: depende de quién inició sesión.
  await connection();

  if (!isSupabaseConfigured) {
    return <Aviso title="Falta configurar Supabase" text="Completá los datos en .env.local." />;
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const email = auth.user?.email?.toLowerCase();

  if (!email) {
    return (
      <Aviso title="Ingresá para continuar" text="Esta sección es solo para la nutricionista.">
        <Link href="/mis-datos" className={s.btn}>Ingresar con Google →</Link>
      </Aviso>
    );
  }

  const { data: admin, error: adminError } = await supabase
    .from("admins")
    .select("email")
    .eq("email", email)
    .maybeSingle();

  if (adminError) {
    return <Aviso title="No pudimos verificar tu acceso" text={`Probá de nuevo en un rato. (Detalle: ${adminError.message})`} />;
  }
  if (!admin) {
    return <Aviso title="Sin acceso" text={`La cuenta ${email} no es administradora.`} />;
  }

  const { data, error } = await supabase
    .from("appointments")
    .select("*")
    .is("deleted_at", null)
    .order("appointment_date", { ascending: false })
    .limit(1000);

  if (error) {
    return (
      <Aviso
        title="No pudimos cargar los turnos"
        text={`Si es la primera vez, corré supabase/migrations/20261204000000_turnos.sql en Supabase → SQL Editor. (Detalle: ${error.message})`}
      />
    );
  }

  const today = todayInArgentina();
  return (
    <TurnosAdmin
      today={today}
      initialAppointments={sortAppointments((data as AppointmentRow[]).map(toAppointment), today)}
    />
  );
}

function Aviso({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <main className={s.page}>
      <header className={s.header}>
        <Logo />
      </header>
      <div className={s.wrap}>
        <h1 className={s.title}>{title}</h1>
        <p className={s.muted}>{text}</p>
        {children}
      </div>
    </main>
  );
}
