"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import s from "../turnos-admin.module.css";

export type DataRequest = {
  id: string;
  type: "acceso" | "correccion" | "supresion";
  email: string;
  message: string;
  status: "pendiente" | "en_curso" | "resuelto" | "rechazado";
  created_at: string;
  resolved_at: string | null;
};

const TYPE_LABEL: Record<DataRequest["type"], string> = {
  acceso: "Acceso a mis datos",
  correccion: "Corrección de datos",
  supresion: "Baja / supresión de datos",
};
const STATUS_LABEL: Record<DataRequest["status"], string> = {
  pendiente: "Pendiente",
  en_curso: "En curso",
  resuelto: "Resuelto",
  rechazado: "Rechazado",
};

/** Vence a los 10 días corridos (acceso) o a los 5 días hábiles (corrección o supresión). Ignora feriados. */
export function dueDate(request: Pick<DataRequest, "type" | "created_at">): Date {
  const start = new Date(request.created_at);
  const due = new Date(start);
  if (request.type === "acceso") {
    due.setDate(due.getDate() + 10);
    return due;
  }
  let left = 5;
  while (left > 0) {
    due.setDate(due.getDate() + 1);
    const day = due.getDay();
    if (day !== 0 && day !== 6) left -= 1;
  }
  return due;
}

const fmt = (d: Date | string) =>
  new Date(d).toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Argentina/Buenos_Aires" });

export default function SolicitudesAdmin({ initial, loadError }: { initial: DataRequest[]; loadError: string | null }) {
  const [supabase] = useState(createClient);
  const [items, setItems] = useState(initial);
  const [error, setError] = useState<string | null>(loadError);
  // Momento en que se abrió la página, para marcar los pedidos vencidos
  const [openedAt] = useState(() => Date.now());

  async function setStatus(id: string, status: DataRequest["status"]) {
    setError(null);
    const resolved_at = status === "resuelto" || status === "rechazado" ? new Date().toISOString() : null;
    const { error: err } = await supabase.from("data_requests").update({ status, resolved_at }).eq("id", id);
    if (err) return setError("No pudimos guardar el cambio. Probá de nuevo.");
    setItems((list) => list.map((r) => (r.id === id ? { ...r, status, resolved_at } : r)));
  }

  return (
    <>
      {error && <p role="alert" className={s.error}>{error}</p>}
      {items.length === 0 ? (
        <p className={s.mutedText}>Todavía no hay pedidos.</p>
      ) : (
        <ul className={s.simpleList}>
          {items.map((r) => {
            const due = dueDate(r);
            const open = r.status === "pendiente" || r.status === "en_curso";
            const overdue = open && due.getTime() < openedAt;
            return (
              <li key={r.id} className={s.simpleItem} data-overdue={overdue}>
                <span>
                  <strong>{TYPE_LABEL[r.type]}</strong> · {r.email}
                  <br />
                  <span className={s.mutedText}>
                    Pedido el {fmt(r.created_at)} · {open ? `responder antes del ${fmt(due)}` : `cerrado`}
                    {overdue && " · ¡VENCIDO!"}
                  </span>
                  {r.message && <><br />“{r.message}”</>}
                </span>
                <select
                  aria-label={`Estado del pedido de ${r.email}`}
                  value={r.status}
                  onChange={(e) => setStatus(r.id, e.target.value as DataRequest["status"])}
                >
                  {Object.entries(STATUS_LABEL).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
