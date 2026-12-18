import { CONSENT_TEXT_PATIENT_AREA } from "@/config/legal";
import TextWithLink from "@/components/TextWithLink";
import { acceptConsent } from "./actions";
import s from "./mis-datos.module.css";

/**
 * Antes de mostrar nada de "Mi espacio" se pide el consentimiento con la política vigente.
 * Es un bloque dentro de la página (no un modal): se maneja con teclado y siempre se puede cerrar sesión.
 */
export default function ConsentGate({ failed }: { failed: "1" | "2" | null }) {
  return (
    <section className={`${s.card} ${s.cardSolo}`} aria-labelledby="consent-title">
      <span className={s.cardEyebrow}>Antes de seguir</span>
      <h1 id="consent-title" className={s.cardTitle}>
        Tu consentimiento
      </h1>
      <p className={s.muted}>
        Para mostrarte tus turnos y mediciones necesitamos que leas la política de privacidad y la aceptes. Mientras
        tanto no cargamos tus datos.
      </p>

      <form action={acceptConsent} style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 16 }}>
        <label style={{ display: "flex", alignItems: "flex-start", gap: 12, lineHeight: 1.55, cursor: "pointer" }}>
          <input type="checkbox" name="consent" required aria-required="true" style={{ width: 22, height: 22, marginTop: 2, flexShrink: 0 }} />
          <span>
            <TextWithLink text={CONSENT_TEXT_PATIENT_AREA} />
          </span>
        </label>

        {failed && (
          <p className={s.error} role="alert">
            {failed === "1"
              ? "Para continuar tenés que marcar la casilla."
              : "No pudimos guardar tu consentimiento. Probá de nuevo en un rato."}
          </p>
        )}

        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
          <button type="submit" className={s.btn}>
            Aceptar y continuar
          </button>
        </div>
      </form>

      <form action="/auth/signout" method="post" style={{ marginTop: 16 }}>
        <button type="submit" className={s.ghostBtn}>
          No acepto: cerrar sesión
        </button>
      </form>
    </section>
  );
}
