import type { Metadata } from "next";
import Link from "next/link";
import Logo from "@/components/Logo";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import GoogleLoginButton from "./GoogleLoginButton";
import ConsentGate from "./ConsentGate";
import DataRights from "./DataRights";
import CancelTurno from "./CancelTurno";
import { canCancelOnline } from "@/lib/availability";
import SiteFooter from "@/components/SiteFooter";
import { BUSINESS } from "@/config/business";
import AnthropometryPanel from "./AnthropometryPanel";
import { toDetail, toHistory, type MeasurementRow } from "@/lib/antropometria";
import { sortAppointments, toAppointment, todayInArgentina, type AppointmentRow } from "@/lib/turnos";
import type { Appointment } from "@/types/booking";
import s from "./mis-datos.module.css";

const formatDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

export const metadata: Metadata = {
  title: "Mis datos | Nutrición MVA",
  robots: { index: false },
};

export default async function MisDatosPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; motivo?: string; consentError?: string }>;
}) {
  const { error, motivo, consentError } = await searchParams;

  let user = null;
  let sessionError: string | null = null;
  // Mediciones del paciente: null = la base todavía no está creada
  let rows: MeasurementRow[] | null = null;
  let isAdmin = false;
  // ¿Aceptó la política vigente? Sin eso no se cargan ni se muestran sus datos.
  let hasConsent = false;
  // Próximos turnos del paciente: null = no se pudieron consultar
  let turnos: Appointment[] | null = null;
  const today = todayInArgentina();
  if (isSupabaseConfigured) {
    try {
      const supabase = await createClient();
      const { data, error: authError } = await supabase.auth.getUser();
      user = data.user;

      if (user?.email) {
        const email = user.email.toLowerCase();

        const consent = await supabase
          .from("consents")
          .select("id")
          .eq("email", email)
          .eq("policy_version", BUSINESS.privacyPolicyVersion)
          .limit(1);
        if (consent.error) console.error("[mis-datos] consentimiento:", consent.error.message);
        hasConsent = !consent.error && (consent.data?.length ?? 0) > 0;
      }

      if (user?.email && hasConsent) {
        const email = user.email.toLowerCase();
        // Las reglas de la base (RLS) ya limitan lo que se puede leer;
        // además filtramos por el mail para que un admin vea solo lo suyo acá.
        const [meas, adm, apps] = await Promise.all([
          supabase
            .from("measurements")
            .select("*, patients!inner(email)")
            .eq("patients.email", email)
            .is("deleted_at", null)
            .order("measured_on", { ascending: true }),
          supabase.from("admins").select("email").eq("email", email).maybeSingle(),
          supabase
            .from("appointments")
            .select("*")
            .eq("email", email)
            .is("deleted_at", null)
            .gte("appointment_date", today)
            .in("status", ["confirmado", "pendiente"]),
        ]);
        if (meas.error) {
          console.error("[mis-datos] measurements:", meas.error.message);
        } else {
          rows = meas.data as MeasurementRow[];
        }
        if (apps.error) {
          console.error("[mis-datos] appointments:", apps.error.message);
        } else {
          turnos = sortAppointments((apps.data as AppointmentRow[]).map(toAppointment), today);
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
    <>
    <main className={s.page}>
      <header className={s.header}>
        <div className={s.wrap}>
          <Logo />
          <Link href="/" className={s.back}>
            ← Volver al inicio
          </Link>
        </div>
      </header>

      <div className={s.wrap}>
        {!user ? (
          /* ---------- Sin sesión: tarjeta de ingreso ---------- */
          <section className={s.loginCard}>
            <div className={s.loginText}>
              <span className={s.eyebrow}>Para pacientes</span>
              <h1 className={s.title}>
                Tu <em>espacio</em>
              </h1>
              <p className={s.lead}>
                Tus mediciones, tu plan y tus turnos en un solo lugar.
              </p>
            </div>

            <div className={s.loginBox}>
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

              <p className={s.altLink}>
                ¿Todavía no sos paciente?{" "}
                <Link href="/#turnero">Reservá tu primera consulta</Link>
              </p>

              <p className={s.privacy}>
                Usamos tu cuenta de Google solo para identificarte. Tus datos
                de salud son privados: solo vos y la Lic. Virginia Apesteguia
                pueden verlos.
              </p>
            </div>
          </section>
        ) : !hasConsent ? (
          /* ---------- Con sesión pero sin consentimiento vigente ---------- */
          <ConsentGate failed={consentError === "1" || consentError === "2" ? consentError : null} />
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

              {turnos && turnos.length > 0 && (
                <div className={s.nextTurno}>
                  <div>
                    <span className={s.nextTurnoLabel}>Próximo turno</span>
                    <p className={s.nextTurnoDate}>
                      {formatDate(turnos[0].date)} · {turnos[0].time} h
                    </p>
                  </div>
                  <Link href="/#turnero" className={s.nextTurnoBtn}>
                    Reprogramar
                  </Link>
                </div>
              )}

              <form action="/auth/signout" method="post" className={s.signout}>
                <button type="submit" className={s.ghostBtn}>
                  Cerrar sesión
                </button>
              </form>
            </div>

            {isAdmin && (
              <div className={s.adminLinks}>
                <Link href="/admin" className={s.adminLink}>
                  Ver todos los turnos →
                </Link>
                <Link href="/admin/mediciones" className={s.adminLink}>
                  Cargar mediciones de pacientes →
                </Link>
              </div>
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
                <span className={s.cardEyebrow}>Turnos</span>
                <h2 className={s.cardTitle}>Mis turnos</h2>
                <div className={s.empty}>
                  {turnos === null ? (
                    <p className={s.muted}>No pudimos cargar tus turnos. Probá de nuevo en un rato.</p>
                  ) : turnos.length === 0 ? (
                    <p className={s.muted}>
                      No tenés turnos próximos con el correo <strong>{user.email}</strong>. Si reservaste con otro
                      correo, no aparece acá: escribile a Virginia por WhatsApp y te ayuda con ese turno.
                    </p>
                  ) : (
                    <ul className={s.turnos}>
                      {turnos.map((t) => (
                        <li key={t.id}>
                          <strong>
                            {formatDate(t.date)}, {t.time} hs
                          </strong>
                          <span className={s.muted}>
                            {t.serviceName} ({t.modality === "online" ? "por videollamada" : "presencial"})
                            {t.status === "pendiente" && ", a confirmar"}
                          </span>
                          <CancelTurno
                            id={t.id}
                            canCancel={canCancelOnline(t.date, t.time, new Date(), BUSINESS.cancellationHours)}
                            whatsappUrl={`https://wa.me/${BUSINESS.whatsapp}?text=${encodeURIComponent(`Hola Virginia, necesito cancelar mi turno ${t.id} del ${t.date} a las ${t.time} hs.`)}`}
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                  <Link href="/#turnero" className={s.btn}>
                    Reservar turno →
                  </Link>
                </div>
              </article>
              <DataRights email={user.email ?? ""} />
            </div>
          </section>
        )}
      </div>
    </main>
    <SiteFooter />
    </>
  );
}
