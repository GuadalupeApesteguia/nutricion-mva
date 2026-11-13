import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import GoogleLoginButton from "./GoogleLoginButton";
import AnthropometryPanel from "./AnthropometryPanel";
import { toDetail, toHistory, type MeasurementRow } from "@/lib/antropometria";
import s from "./mis-datos.module.css";

export const metadata: Metadata = {
  title: "Mis datos | Nutrición MVA",
  robots: { index: false },
};

export default async function MisDatosPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; motivo?: string }>;
}) {
  const { error, motivo } = await searchParams;

  let user = null;
  let sessionError: string | null = null;
  // Mediciones del paciente: null = la base todavía no está creada
  let rows: MeasurementRow[] | null = null;
  let isAdmin = false;
  if (isSupabaseConfigured) {
    try {
      const supabase = await createClient();
      const { data, error: authError } = await supabase.auth.getUser();
      user = data.user;

      if (user?.email) {
        const email = user.email.toLowerCase();
        // Las reglas de la base (RLS) ya limitan lo que se puede leer;
        // además filtramos por el mail para que un admin vea solo lo suyo acá.
        const [meas, adm] = await Promise.all([
          supabase
            .from("measurements")
            .select("*, patients!inner(email)")
            .eq("patients.email", email)
            .order("measured_on", { ascending: true }),
          supabase.from("admins").select("email").eq("email", email).maybeSingle(),
        ]);
        if (meas.error) {
          console.error("[mis-datos] measurements:", meas.error.message);
        } else {
          rows = meas.data as MeasurementRow[];
        }
        isAdmin = !adm.error && !!adm.data;
      }
      // "Auth session missing" es lo normal cuando no hay sesión: no es un error
      if (authError && !/session missing/i.test(authError.message)) {
        sessionError = authError.message;
        console.error("[mis-datos] getUser:", authError.message);
      }
    } catch (e) {
      sessionError = e instanceof Error ? e.message : String(e);
      console.error("[mis-datos] excepción:", sessionError);
    }
  }

  const name =
    (user?.user_metadata?.full_name as string | undefined) ??
    (user?.user_metadata?.name as string | undefined) ??
    user?.email?.split("@")[0] ??
    "";
  const firstName = name.split(" ")[0];
  const avatar = user?.user_metadata?.avatar_url as string | undefined;

  return (
    <main className={s.page}>
      <header className={s.header}>
        <div className={s.wrap}>
          <Link href="/" className={s.logo}>
            mva<span>.</span>
          </Link>
          <Link href="/" className={s.back}>
            ← Volver al inicio
          </Link>
        </div>
      </header>

      <div className={s.wrap}>
        {!user ? (
          /* ---------- Sin sesión: tarjeta de ingreso ---------- */
          <section className={s.loginCard}>
            <span className={s.eyebrow}>Área de pacientes</span>
            <h1 className={s.title}>
              Tus datos, <em>tu evolución</em>.
            </h1>
            <p className={s.lead}>
              Ingresá con tu cuenta de Google para ver tus mediciones,
              antropometrías y el progreso de tus consultas.
            </p>

            <GoogleLoginButton disabled={!isSupabaseConfigured} />

            {error === "login" && (
              <p className={s.error} role="alert">
                No pudimos completar el ingreso. Probá de nuevo.
                {motivo && <span className={s.reason}>Motivo: {motivo}</span>}
              </p>
            )}
            {sessionError && (
              <p className={s.error} role="alert">
                No pudimos consultar tu sesión.
                <span className={s.reason}>Motivo: {sessionError}</span>
              </p>
            )}
            {!isSupabaseConfigured && (
              <p className={s.notice}>
                El ingreso todavía no está activado: falta conectar el
                proyecto de Supabase (ver .env.local.example).
              </p>
            )}

            <p className={s.privacy}>
              Usamos tu cuenta de Google solo para identificarte. Tus datos de
              salud son privados: solo vos y la Lic. Virginia Apesteguia pueden
              verlos.
            </p>
          </section>
        ) : (
          /* ---------- Con sesión: panel del paciente ---------- */
          <section className={s.panel}>
            <div className={s.profile}>
              {avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatar} alt="" className={s.avatar} referrerPolicy="no-referrer" />
              ) : (
                <span className={s.avatarFallback}>{firstName.charAt(0).toUpperCase()}</span>
              )}
              <div>
                <span className={s.eyebrow}>Área de pacientes</span>
                <h1 className={s.title}>
                  Hola, <em>{firstName}</em>.
                </h1>
                <p className={s.email}>{user.email}</p>
              </div>
              <form action="/auth/signout" method="post" className={s.signout}>
                <button type="submit" className={s.ghostBtn}>
                  Cerrar sesión
                </button>
              </form>
            </div>

            {isAdmin && (
              <Link href="/admin/mediciones" className={s.adminLink}>
                Cargar mediciones de pacientes →
              </Link>
            )}

            {/* Antropometría: datos reales, o ejemplo si la base aún no existe */}
            {rows === null ? (
              <AnthropometryPanel isDemo />
            ) : rows.length > 0 ? (
              <AnthropometryPanel
                isDemo={false}
                history={toHistory(rows)}
                detail={toDetail(rows[rows.length - 1])}
              />
            ) : (
              <article className={`${s.card} ${s.cardSolo}`}>
                <span className={s.cardEyebrow}>Mediciones</span>
                <h2 className={s.cardTitle}>Todavía no hay mediciones cargadas</h2>
                <div className={s.empty}>
                  <p className={s.muted}>
                    Después de tu próxima consulta vas a ver acá tus pliegues,
                    perímetros, % de grasa, masa muscular y tu evolución.
                  </p>
                </div>
              </article>
            )}

            <div className={s.grid}>
              <article className={`${s.card} ${s.cardWide}`}>
                <span className={s.cardEyebrow}>04 · Turnos</span>
                <h2 className={s.cardTitle}>Mis turnos</h2>
                <div className={s.empty}>
                  <p className={s.muted}>No tenés turnos próximos.</p>
                  <Link href="/#turnero" className={s.btn}>
                    Reservar turno →
                  </Link>
                </div>
              </article>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
