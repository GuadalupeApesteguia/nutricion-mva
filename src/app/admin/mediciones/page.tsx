import type { Metadata } from "next";
import Link from "next/link";
import Logo from "@/components/Logo";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import MedicionesAdmin, { type PatientOption, type RecentMeasurement } from "./MedicionesAdmin";
import s from "./mediciones.module.css";

export const metadata: Metadata = {
  title: "Cargar mediciones | Nutrición MVA",
  robots: { index: false },
};

export default async function MedicionesPage() {
  // Siempre se arma en el momento (depende de quién inició sesión),
  // aunque al compilar falten las variables de Supabase.
  await connection();

  if (!isSupabaseConfigured) {
    return <Shell><p className={s.muted}>Falta configurar Supabase en .env.local.</p></Shell>;
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const user = auth.user;

  if (!user?.email) {
    return (
      <Shell>
        <h1 className={s.title}>Ingresá para continuar</h1>
        <p className={s.muted}>Esta sección es solo para la nutricionista.</p>
        <Link href="/mis-datos" className={s.btn}>Ingresar con Google →</Link>
      </Shell>
    );
  }

  const email = user.email.toLowerCase();
  const { data: admin, error: adminError } = await supabase
    .from("admins")
    .select("email")
    .eq("email", email)
    .maybeSingle();

  if (adminError) {
    return (
      <Shell>
        <h1 className={s.title}>La base de datos todavía no está lista</h1>
        <p className={s.muted}>
          Corré el archivo supabase/migrations/20261113000000_antropometria.sql en
          Supabase → SQL Editor. (Detalle: {adminError.message})
        </p>
      </Shell>
    );
  }

  if (!admin) {
    return (
      <Shell>
        <h1 className={s.title}>Sin acceso</h1>
        <p className={s.muted}>
          La cuenta {email} no es administradora. Pedí que la agreguen a la tabla
          “admins” en Supabase.
        </p>
      </Shell>
    );
  }

  const [{ data: patients }, { data: recent }] = await Promise.all([
    supabase.from("patients").select("id, email, full_name").order("full_name"),
    supabase
      .from("measurements")
      .select("id, measured_on, peso_kg, grasa_pct, masa_muscular_kg, patients(full_name)")
      .is("deleted_at", null)
      .order("measured_on", { ascending: false })
      .order("id", { ascending: false })
      .limit(12),
  ]);

  return (
    <Shell>
      <span className={s.eyebrow}>Panel de la nutricionista</span>
      <h1 className={s.title}>
        Cargar <em>mediciones</em>
      </h1>
      <p className={s.muted}>
        Cada paciente ve sus mediciones al entrar a “Ver mis datos” con el mail de
        Google que cargues acá.
      </p>
      <MedicionesAdmin
        patients={(patients ?? []) as PatientOption[]}
        recent={(recent ?? []) as unknown as RecentMeasurement[]}
      />
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className={s.page}>
      <header className={s.header}>
        <Logo />
        <nav className={s.headerLinks}>
          <Link href="/admin">Turnos</Link>
          <Link href="/admin/dias">Días sin atención</Link>
          <Link href="/admin/solicitudes">Pedidos de datos</Link>
          <Link href="/mis-datos">Mis datos</Link>
        </nav>
      </header>
      <div className={s.wrap}>{children}</div>
    </main>
  );
}
