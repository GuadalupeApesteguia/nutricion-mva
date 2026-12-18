"use client";

import { useState, useTransition } from "react";
import { BUSINESS } from "@/config/business";
import { DATA_REQUEST_DEADLINES } from "@/config/legal";
import { requestDataChange, type DataRequestType } from "./actions";
import s from "./mis-datos.module.css";

/** Derechos sobre los datos (Ley 25.326): descargar, pedir corrección o pedir la baja. */
export default function DataRights({ email }: { email: string }) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const mailto = (type: DataRequestType) => {
    const subject =
      type === "supresion"
        ? `Solicitud de supresión de datos — ${email}`
        : `Solicitud de rectificación de datos — ${email}`;
    const body =
      `Hola Virginia:\n\nSoy ${email} y quiero ${
        type === "supresion" ? "que den de baja y borren mis datos personales" : "corregir mis datos personales"
      }.\n\nDetalle: \n\nGracias.`;
    return `mailto:${BUSINESS.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const request = (type: Exclude<DataRequestType, "acceso">) => {
    setMessage(null);
    startTransition(async () => {
      const result = await requestDataChange(type);
      setMessage(
        result.ok
          ? { ok: true, text: `Registramos tu pedido. ${DATA_REQUEST_DEADLINES}` }
          : { ok: false, text: result.error ?? "No pudimos registrar el pedido." }
      );
      // Además se abre el mail ya escrito, como respaldo
      window.location.href = mailto(type);
    });
  };

  return (
    <article className={`${s.card} ${s.cardWide}`} aria-labelledby="rights-title">
      <span className={s.cardEyebrow}>Tus datos</span>
      <h2 id="rights-title" className={s.cardTitle}>
        Mis datos personales
      </h2>
      <div className={s.empty}>
        <p className={s.muted}>
          Podés descargar todo lo que guardamos sobre vos, o pedir que lo corrijamos o lo borremos. {DATA_REQUEST_DEADLINES}
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          <a href="/mis-datos/descargar" className={s.btn} download>
            Descargar mis datos (JSON)
          </a>
          <a href="/mis-datos/descargar?formato=csv" className={s.ghostBtn} download>
            Mis mediciones (CSV)
          </a>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          <button type="button" className={s.ghostBtn} disabled={pending} onClick={() => request("correccion")}>
            Pedir corrección
          </button>
          <button type="button" className={s.ghostBtn} disabled={pending} onClick={() => request("supresion")}>
            Pedir la baja de mis datos
          </button>
        </div>
        {message && (
          <p role={message.ok ? "status" : "alert"} className={message.ok ? s.muted : s.error}>
            {message.text}
          </p>
        )}
      </div>
    </article>
  );
}
