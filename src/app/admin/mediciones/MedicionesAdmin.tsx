"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import s from "./mediciones.module.css";

export type PatientOption = { id: number; email: string; full_name: string };
export type RecentMeasurement = {
  id: number;
  measured_on: string;
  peso_kg: number | string;
  grasa_pct: number | string | null;
  masa_muscular_kg: number | string | null;
  patients: { full_name: string } | null;
};

type Field = { name: string; label: string; step?: string; required?: boolean };

const GROUPS: { title: string; unit: string; fields: Field[] }[] = [
  {
    title: "Básicas",
    unit: "",
    fields: [
      { name: "talla_cm", label: "Talla (cm)", step: "0.1" },
      { name: "peso_kg", label: "Peso (kg)", step: "0.01", required: true },
      { name: "grasa_pct", label: "% Grasa", step: "0.1" },
      { name: "masa_muscular_kg", label: "Masa muscular (kg)", step: "0.01" },
    ],
  },
  {
    title: "Pliegues cutáneos",
    unit: "mm",
    fields: [
      { name: "pliegue_triceps", label: "Tríceps" },
      { name: "pliegue_subescapular", label: "Subescapular" },
      { name: "pliegue_supraespinal", label: "Supraespinal" },
      { name: "pliegue_abdominal", label: "Abdominal" },
      { name: "pliegue_muslo", label: "Muslo frontal" },
      { name: "pliegue_pantorrilla", label: "Pantorrilla" },
    ],
  },
  {
    title: "Perímetros",
    unit: "cm",
    fields: [
      { name: "perimetro_brazo_relajado", label: "Brazo relajado" },
      { name: "perimetro_brazo_contraido", label: "Brazo contraído" },
      { name: "perimetro_cintura", label: "Cintura" },
      { name: "perimetro_cadera", label: "Cadera" },
      { name: "perimetro_muslo", label: "Muslo medio" },
      { name: "perimetro_pantorrilla", label: "Pantorrilla" },
    ],
  },
  {
    title: "Diámetros",
    unit: "cm",
    fields: [
      { name: "diametro_humero", label: "Húmero" },
      { name: "diametro_femur", label: "Fémur" },
    ],
  },
  {
    title: "Somatotipo",
    unit: "",
    fields: [
      { name: "somato_endo", label: "Endomorfia" },
      { name: "somato_meso", label: "Mesomorfia" },
      { name: "somato_ecto", label: "Ectomorfia" },
    ],
  },
];

const NEW = "nuevo";
const today = () => new Date().toLocaleDateString("en-CA"); // AAAA-MM-DD local

const fmt = (v: number | string | null, d = 1) =>
  v === null || v === "" ? "—" : Number(v).toLocaleString("es-AR", { maximumFractionDigits: d });

export default function MedicionesAdmin({
  patients,
  recent,
}: {
  patients: PatientOption[];
  recent: RecentMeasurement[];
}) {
  const router = useRouter();
  const [patientId, setPatientId] = useState<string>(patients[0] ? String(patients[0].id) : NEW);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [formKey, setFormKey] = useState(0); // para limpiar el formulario

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg(null);
    setSaving(true);
    const fd = new FormData(e.currentTarget);
    const supabase = createClient();

    try {
      // 1) Paciente: existente o nuevo
      let pid = Number(patientId);
      if (patientId === NEW) {
        const email = String(fd.get("new_email") ?? "").trim().toLowerCase();
        const full_name = String(fd.get("new_name") ?? "").trim();
        if (!email || !full_name) throw new Error("Completá nombre y mail del paciente nuevo.");
        const { data, error } = await supabase
          .from("patients")
          .insert({ email, full_name })
          .select("id")
          .single();
        if (error) {
          throw new Error(
            error.code === "23505" ? "Ya existe un paciente con ese mail." : error.message
          );
        }
        pid = data.id;
      }

      // 2) Medición: solo los campos completados
      const row: Record<string, string | number | null> = {
        patient_id: pid,
        measured_on: String(fd.get("measured_on")),
        notas: String(fd.get("notas") ?? "").trim() || null,
      };
      for (const g of GROUPS) {
        for (const f of g.fields) {
          const raw = String(fd.get(f.name) ?? "").trim().replace(",", ".");
          row[f.name] = raw === "" ? null : Number(raw);
        }
      }

      const { error } = await supabase.from("measurements").insert(row);
      if (error) throw new Error(error.message);

      setMsg({ ok: true, text: "Medición guardada." });
      setFormKey((k) => k + 1);
      if (patientId === NEW) setPatientId(String(pid));
      router.refresh(); // actualiza la lista de pacientes y de mediciones
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "No se pudo guardar." });
    } finally {
      setSaving(false);
    }
  }

  async function onDelete(id: number) {
    if (!confirm("¿Quitar esta medición? Deja de verse, pero queda guardada en la historia clínica.")) return;
    const supabase = createClient();
    // Baja lógica: la medición queda guardada con deleted_at (Ley 26.529: la historia clínica se conserva)
    const { error } = await supabase.from("measurements").update({ deleted_at: new Date().toISOString() }).eq("id", id);
    if (error) setMsg({ ok: false, text: error.message });
    else router.refresh();
  }

  return (
    <>
      <form key={formKey} className={s.form} onSubmit={onSubmit}>
        <fieldset className={s.group}>
          <legend>Paciente</legend>
          <div className={s.row}>
            <label className={s.field}>
              <span>Paciente</span>
              <select value={patientId} onChange={(e) => setPatientId(e.target.value)}>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name} · {p.email}
                  </option>
                ))}
                <option value={NEW}>+ Paciente nuevo</option>
              </select>
            </label>
            <label className={s.field}>
              <span>Fecha de la medición</span>
              <input type="date" name="measured_on" defaultValue={today()} required />
            </label>
          </div>
          {patientId === NEW && (
            <div className={s.row}>
              <label className={s.field}>
                <span>Nombre y apellido</span>
                <input name="new_name" autoComplete="off" required />
              </label>
              <label className={s.field}>
                <span>Mail de Google del paciente</span>
                <input name="new_email" type="email" autoComplete="off" required />
              </label>
            </div>
          )}
        </fieldset>

        {GROUPS.map((g) => (
          <fieldset key={g.title} className={s.group}>
            <legend>
              {g.title} {g.unit && <span className={s.unit}>({g.unit})</span>}
            </legend>
            <div className={s.grid}>
              {g.fields.map((f) => (
                <label key={f.name} className={s.field}>
                  <span>
                    {f.label}
                    {f.required && " *"}
                  </span>
                  <input
                    name={f.name}
                    type="number"
                    inputMode="decimal"
                    step={f.step ?? "0.1"}
                    min="0"
                    required={f.required}
                  />
                </label>
              ))}
            </div>
          </fieldset>
        ))}

        <fieldset className={s.group}>
          <legend>Notas para el paciente</legend>
          <textarea name="notas" rows={2} placeholder="Opcional. El paciente la ve en su panel." />
        </fieldset>

        <div className={s.actions}>
          <button type="submit" className={s.btn} disabled={saving}>
            {saving ? "Guardando…" : "Guardar medición"}
          </button>
          {msg && (
            <p className={msg.ok ? s.ok : s.err} role="status">
              {msg.text}
            </p>
          )}
        </div>
      </form>

      <PatientsEditor patients={patients} />

      <section className={s.recent}>
        <h2 className={s.subtitle}>Últimas mediciones</h2>
        {recent.length === 0 ? (
          <p className={s.muted}>Todavía no cargaste ninguna.</p>
        ) : (
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Paciente</th>
                  <th className={s.num}>Peso (kg)</th>
                  <th className={s.num}>% Grasa</th>
                  <th className={s.num}>Músculo (kg)</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {recent.map((m) => (
                  <tr key={m.id}>
                    <td>
                      {new Date(m.measured_on + "T12:00:00").toLocaleDateString("es-AR")}
                    </td>
                    <td>{m.patients?.full_name ?? "—"}</td>
                    <td className={s.num}>{fmt(m.peso_kg, 2)}</td>
                    <td className={s.num}>{fmt(m.grasa_pct)}</td>
                    <td className={s.num}>{fmt(m.masa_muscular_kg, 2)}</td>
                    <td>
                      <button type="button" className={s.del} onClick={() => onDelete(m.id)}>
                        Borrar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

/* ---------- Pacientes: ver y corregir nombre y mail ---------- */
function PatientsEditor({ patients }: { patients: PatientOption[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function onSave(e: FormEvent<HTMLFormElement>, id: number) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const full_name = String(fd.get("full_name") ?? "").trim();
    const email = String(fd.get("email") ?? "").trim().toLowerCase();
    if (!full_name || !email) {
      setMsg({ ok: false, text: "Completá nombre y mail." });
      return;
    }
    setSaving(true);
    setMsg(null);
    const supabase = createClient();
    const { data, error } = await supabase
      .from("patients")
      .update({ full_name, email })
      .eq("id", id)
      .select("id");
    setSaving(false);
    if (error) {
      setMsg({
        ok: false,
        text: error.code === "23505" ? "Ya hay otro paciente con ese mail." : error.message,
      });
      return;
    }
    if (!data || data.length === 0) {
      // RLS: sin permiso de administrador la base no actualiza nada
      setMsg({ ok: false, text: "No se pudo guardar (¿la cuenta es administradora?)." });
      return;
    }
    setMsg({ ok: true, text: "Paciente actualizado." });
    setEditing(null);
    router.refresh();
  }

  return (
    <section className={s.recent}>
      <h2 className={s.subtitle}>Pacientes</h2>
      <p className={s.muted}>
        El mail tiene que ser exactamente el de la cuenta de Google con la que entra el
        paciente; si no coincide, no va a ver sus mediciones.
      </p>
      {patients.length === 0 ? (
        <p className={s.muted}>Todavía no hay pacientes cargados.</p>
      ) : (
        <ul className={s.patients}>
          {patients.map((p) =>
            editing === p.id ? (
              <li key={p.id} className={s.patientRow}>
                <form className={s.patientForm} onSubmit={(e) => onSave(e, p.id)}>
                  <label className={s.field}>
                    <span>Nombre y apellido</span>
                    <input name="full_name" defaultValue={p.full_name} required autoFocus />
                  </label>
                  <label className={s.field}>
                    <span>Mail de Google</span>
                    <input name="email" type="email" defaultValue={p.email} required />
                  </label>
                  <div className={s.patientActions}>
                    <button type="submit" className={s.btn} disabled={saving}>
                      {saving ? "Guardando…" : "Guardar"}
                    </button>
                    <button
                      type="button"
                      className={s.ghost}
                      onClick={() => {
                        setEditing(null);
                        setMsg(null);
                      }}
                    >
                      Cancelar
                    </button>
                  </div>
                </form>
              </li>
            ) : (
              <li key={p.id} className={s.patientRow}>
                <div className={s.patientInfo}>
                  <strong>{p.full_name}</strong>
                  <span className={s.muted}>{p.email}</span>
                </div>
                <button
                  type="button"
                  className={s.ghost}
                  onClick={() => {
                    setEditing(p.id);
                    setMsg(null);
                  }}
                >
                  Editar
                </button>
              </li>
            )
          )}
        </ul>
      )}
      {msg && (
        <p className={msg.ok ? s.ok : s.err} role="status">
          {msg.text}
        </p>
      )}
    </section>
  );
}
