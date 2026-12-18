"use client";

import { useState, useTransition } from "react";
import { cancelMyAppointment } from "./actions";
import s from "./mis-datos.module.css";

/** Cancelar un turno en dos pasos (sin ventanas emergentes): botón → "¿Seguro?" → confirmar. */
export default function CancelTurno({ id, whatsappUrl, canCancel }: { id: string; whatsappUrl: string; canCancel: boolean }) {
  const [asking, setAsking] = useState(false);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  if (!canCancel) {
    return (
      <p className={s.muted}>
        Para cancelarlo{" "}
        <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" style={{ color: "var(--primary-800)", fontWeight: 700 }}>
          escribile a Virginia por WhatsApp
        </a>
        .
      </p>
    );
  }

  const confirm = () =>
    startTransition(async () => {
      const result = await cancelMyAppointment(id);
      if (!result.ok) {
        setMessage(result.error);
        setAsking(false);
      }
    });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "flex-start" }}>
      {!asking ? (
        <button type="button" className={s.ghostBtn} onClick={() => { setMessage(null); setAsking(true); }}>
          Cancelar turno
        </button>
      ) : (
        <div role="group" aria-label="Confirmar cancelación" style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
          <span>¿Cancelamos este turno?</span>
          <button type="button" className={s.btn} onClick={confirm} disabled={pending}>
            {pending ? "Cancelando…" : "Sí, cancelar"}
          </button>
          <button type="button" className={s.ghostBtn} onClick={() => setAsking(false)} disabled={pending}>
            No, mantenerlo
          </button>
        </div>
      )}
      {message && (
        <p className={s.error} role="alert">
          {message}
        </p>
      )}
    </div>
  );
}
