"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import s from "../turnos-admin.module.css";

type Blocked = { date: string; reason: string };

const pretty = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

export default function DiasAdmin({
  today,
  initial,
  holidays,
  loadError,
}: {
  today: string;
  initial: Blocked[];
  holidays: { date: string; name: string }[];
  loadError: string | null;
}) {
  const [supabase] = useState(createClient);
  const [items, setItems] = useState(initial);
  const [date, setDate] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(loadError);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!date) return setError("Elegí una fecha.");
    const { error: err } = await supabase.from("blocked_dates").insert({ date, reason: reason.trim() });
    if (err) {
      setError(err.code === "23505" ? "Ese día ya está bloqueado." : "No pudimos guardar el cambio. Probá de nuevo.");
      return;
    }
    setItems((list) => [...list, { date, reason: reason.trim() }].sort((a, b) => a.date.localeCompare(b.date)));
    setDate("");
    setReason("");
  }

  async function remove(d: string) {
    setError(null);
    const { error: err } = await supabase.from("blocked_dates").delete().eq("date", d);
    if (err) return setError("No pudimos quitar ese día. Probá de nuevo.");
    setItems((list) => list.filter((x) => x.date !== d));
  }

  return (
    <>
      {error && <p role="alert" className={s.error}>{error}</p>}

      <form onSubmit={add} className={s.inlineForm}>
        <label className={s.field}>
          Fecha
          <input type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} required />
        </label>
        <label className={s.field}>
          Motivo (se muestra en la web)
          <input
            type="text"
            maxLength={120}
            placeholder="Ej. Vacaciones"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </label>
        <button type="submit" className={s.btnDark}>Bloquear día</button>
      </form>

      <h2 className={s.sectionTitle}>Bloqueados por vos</h2>
      {items.length === 0 ? (
        <p className={s.mutedText}>No hay días bloqueados.</p>
      ) : (
        <ul className={s.simpleList}>
          {items.map((b) => (
            <li key={b.date} className={s.simpleItem}>
              <span>
                <strong>{pretty(b.date)}</strong>
                {b.reason && <> · {b.reason}</>}
              </span>
              <button type="button" className={s.iconBtn} onClick={() => remove(b.date)} aria-label={`Quitar el bloqueo del ${pretty(b.date)}`}>
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <h2 className={s.sectionTitle}>Feriados cargados</h2>
      <p className={s.mutedText}>
        Vienen del archivo src/config/holidays.ts. Cuando el Gobierno publique los días no laborables con fines turísticos de
        2027, hay que sumarlos ahí.
      </p>
      <ul className={s.simpleList}>
        {holidays.map((h) => (
          <li key={h.date} className={s.simpleItem}>
            <span>
              <strong>{pretty(h.date)}</strong> · {h.name}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
