"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { Appointment, Modality } from "@/types/booking";
import { createClient } from "@/lib/supabase/client";
import { SLOT_TAKEN, newAppointmentId, sortAppointments, toInsert } from "@/lib/turnos";
import { SERVICES, AVAILABLE_SLOTS } from "@/data/services";
import { Phone, Search, Plus, Trash2, Send, CalendarCheck, Building2, Video } from "lucide-react";
import Logo from "@/components/Logo";
import s from "./turnos-admin.module.css";

export default function TurnosAdmin({
  initialAppointments,
  today,
}: {
  initialAppointments: Appointment[];
  today: string;
}) {
  const [supabase] = useState(createClient);
  const [appointments, setAppointments] = useState(initialAppointments);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [modalityFilter, setModalityFilter] = useState<string>("all");

  // Modal for manual appointment
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newApp, setNewApp] = useState({
    serviceId: SERVICES[0].id,
    modality: "presencial" as Modality,
    date: today,
    time: AVAILABLE_SLOTS[0],
    fullName: "",
    phone: "",
    email: "",
    idNumber: "",
    sportOrGoal: "Nutrición general",
    notes: "",
  });

  const showError = (err: { code?: string; message: string }) => {
    console.error("[admin] turnos:", err.message);
    setError(
      err.code === SLOT_TAKEN
        ? "Ya hay otro turno ese día y horario."
        : "No pudimos guardar el cambio. Probá de nuevo."
    );
  };

  const handleStatusChange = async (
    id: string,
    status: Appointment["status"]
  ) => {
    setError(null);
    const { error: err } = await supabase
      .from("appointments")
      .update({ status })
      .eq("id", id)
      .select("id")
      .single();
    if (err) return showError(err);
    setAppointments((list) => list.map((a) => (a.id === id ? { ...a, status } : a)));
  };

  const handleDelete = async (id: string) => {
    if (!confirm("¿Estás segura de eliminar este turno? Deja de verse en la agenda y se libera el horario.")) return;
    setError(null);
    // Baja lógica: el turno queda guardado con deleted_at (la historia clínica no se borra desde la web)
    const { error: err } = await supabase
      .from("appointments")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", id)
      .select("id")
      .single();
    if (err) return showError(err);
    setAppointments((list) => list.filter((a) => a.id !== id));
  };

  const handleCreateManual = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!newApp.fullName.trim() || !newApp.phone.trim()) {
      alert("Por favor completa al menos nombre y teléfono del paciente.");
      return;
    }

    const serviceObj = SERVICES.find((s) => s.id === newApp.serviceId);

    const manualItem: Appointment = {
      id: newAppointmentId(),
      createdAt: new Date().toISOString(),
      serviceId: newApp.serviceId,
      serviceName: serviceObj ? serviceObj.name : "Consulta Nutricional",
      modality: newApp.modality,
      date: newApp.date,
      time: newApp.time,
      patient: {
        fullName: newApp.fullName,
        phone: newApp.phone,
        email: newApp.email,
        idNumber: newApp.idNumber || "S/D",
        sportOrGoal: newApp.sportOrGoal,
        notes: newApp.notes,
      },
      status: "confirmado",
    };

    const { error: err } = await supabase.from("appointments").insert(toInsert(manualItem));
    if (err) return showError(err);
    setAppointments((list) => sortAppointments([manualItem, ...list], today));
    setIsModalOpen(false);
    setNewApp({
      serviceId: SERVICES[0].id,
      modality: "presencial",
      date: today,
      time: AVAILABLE_SLOTS[0],
      fullName: "",
      phone: "",
      email: "",
      idNumber: "",
      sportOrGoal: "Nutrición general",
      notes: "",
    });
  };

  // Filtered appointments
  const filteredAppointments = useMemo(() => {
    return appointments.filter((app) => {
      const matchesSearch =
        app.patient.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        app.patient.idNumber.includes(searchTerm) ||
        app.patient.phone.includes(searchTerm) ||
        app.serviceName.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus =
        statusFilter === "all" || app.status === statusFilter;

      const matchesModality =
        modalityFilter === "all" || app.modality === modalityFilter;

      return matchesSearch && matchesStatus && matchesModality;
    });
  }, [appointments, searchTerm, statusFilter, modalityFilter]);

  // Statistics
  const totalCount = appointments.length;
  const confirmedCount = appointments.filter(
    (a) => a.status === "confirmado"
  ).length;
  const pendingCount = appointments.filter(
    (a) => a.status === "pendiente"
  ).length;
  const presencialCount = appointments.filter(
    (a) => a.modality === "presencial"
  ).length;

  const STATUS_LABEL: Record<Appointment["status"], string> = {
    confirmado: "Confirmado",
    pendiente: "Pendiente",
    completado: "Completado",
    cancelado: "Cancelado",
  };
  const formatDate = (date: string) =>
    new Date(`${date}T12:00:00`).toLocaleDateString("es-AR", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  const openModal = () => {
    setError(null);
    setIsModalOpen(true);
  };

  return (
    <div className={s.page}>
      <header className={s.header}>
        <Logo />
        <nav aria-label="Panel" className={s.nav}>
          <Link href="/admin" className={s.navActive} aria-current="page">Turnos</Link>
          <Link href="/admin/dias">Días sin atención</Link>
          <Link href="/admin/solicitudes">Pedidos de datos</Link>
          <Link href="/admin/mediciones">Mediciones</Link>
          <Link href="/mis-datos">Mis datos</Link>
          <Link href="/" className={s.navOutline}>Ver la web</Link>
        </nav>
      </header>

      <main className={s.wrap}>
        <div className={s.titleRow}>
          <div>
            <p className={s.eyebrow}>PANEL PROFESIONAL · @NUTRICION.MVA</p>
            <h1 className={s.h1}>
              Agenda y <span className={s.script}>pacientes</span>
            </h1>
            <p className={s.lead}>
              Todos los turnos en un lugar: filtrá, cambiá el estado y escribile a cada paciente por WhatsApp.
            </p>
          </div>
          <button type="button" onClick={openModal} className={s.btnDark}>
            <Plus size={18} aria-hidden="true" /> Nuevo turno manual
          </button>
        </div>

        {error && !isModalOpen && (
          <p role="alert" className={s.error}>{error}</p>
        )}

        <div className={s.stats}>
          <div className={s.stat} style={{ background: "#f8e9e8" }}>
            <p>Total agendados</p>
            <p className={s.statNum}>{totalCount}</p>
          </div>
          <div className={s.stat} style={{ background: "#eaf5e5" }}>
            <p>Confirmados</p>
            <p className={s.statNum}>{confirmedCount}</p>
          </div>
          <div className={s.stat} style={{ background: "#f3ece1" }}>
            <p>Pendientes</p>
            <p className={s.statNum}>{pendingCount}</p>
          </div>
          <div className={s.stat} style={{ background: "#fbf3f2" }}>
            <p>Presenciales</p>
            <p className={s.statNum}>{presencialCount}</p>
          </div>
        </div>

        <div className={s.filters}>
          <label className={s.search}>
            <Search size={16} aria-hidden="true" />
            <span className={s.srOnly}>Buscar</span>
            <input
              type="search"
              placeholder="Buscar por paciente, DNI o servicio…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </label>
          <div className={s.selects}>
            <select aria-label="Estado" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">Todos los estados</option>
              <option value="confirmado">Confirmados</option>
              <option value="pendiente">Pendientes</option>
              <option value="completado">Completados</option>
              <option value="cancelado">Cancelados</option>
            </select>
            <select aria-label="Modalidad" value={modalityFilter} onChange={(e) => setModalityFilter(e.target.value)}>
              <option value="all">Todas las modalidades</option>
              <option value="presencial">Presencial</option>
              <option value="online">Online</option>
            </select>
          </div>
        </div>

        {filteredAppointments.length === 0 ? (
          <div className={s.empty}>
            <CalendarCheck size={36} aria-hidden="true" />
            <p className={s.emptyTitle}>
              {appointments.length === 0 ? "Todavía no hay turnos" : "No hay turnos con estos filtros"}
            </p>
            <p>
              {appointments.length === 0
                ? "Cuando alguien reserve desde la web, aparece acá."
                : "Probá cambiar la búsqueda o los filtros."}
            </p>
          </div>
        ) : (
          <ul className={s.list}>
            {filteredAppointments.map((app) => {
              const patientWhatsApp = app.patient.phone.replace(/\D/g, "");
              const waUrl = `https://wa.me/${patientWhatsApp}?text=${encodeURIComponent(
                `Hola ${app.patient.fullName}! Te escribo de parte de la Lic. Virginia Apesteguia (@nutricion.mva) respecto a tu turno de ${app.serviceName} el día ${app.date} a las ${app.time} hs.`
              )}`;

              return (
                <li key={app.id} className={s.card} data-status={app.status}>
                  <div className={s.when}>
                    <p className={s.date}>{formatDate(app.date)}</p>
                    <p className={s.time}>{app.time} hs</p>
                  </div>

                  <div className={s.who}>
                    <p className={s.name}>{app.patient.fullName}</p>
                    <p className={s.meta}>
                      <Phone size={13} aria-hidden="true" /> {app.patient.phone}
                      {app.patient.idNumber && app.patient.idNumber !== "S/D" && <> · DNI {app.patient.idNumber}</>}
                    </p>
                    {app.patient.email && <p className={s.meta}>{app.patient.email}</p>}
                    {app.patient.sportOrGoal && <p className={s.meta}>Objetivo: {app.patient.sportOrGoal}</p>}
                    {app.patient.notes && <p className={s.notes}>&ldquo;{app.patient.notes}&rdquo;</p>}
                  </div>

                  <div className={s.what}>
                    <p className={s.service}>{app.serviceName}</p>
                    <span className={app.modality === "presencial" ? s.chipPink : s.chipGreen}>
                      {app.modality === "presencial" ? (
                        <><Building2 size={13} aria-hidden="true" /> Presencial</>
                      ) : (
                        <><Video size={13} aria-hidden="true" /> Online</>
                      )}
                    </span>
                  </div>

                  <div className={s.actions}>
                    <select
                      aria-label={`Estado del turno de ${app.patient.fullName}`}
                      value={app.status}
                      onChange={(e) => handleStatusChange(app.id, e.target.value as Appointment["status"])}
                      className={s.status}
                      data-status={app.status}
                    >
                      {(Object.keys(STATUS_LABEL) as Appointment["status"][]).map((st) => (
                        <option key={st} value={st}>{STATUS_LABEL[st]}</option>
                      ))}
                    </select>
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={s.iconBtn}
                      aria-label={`Escribirle a ${app.patient.fullName} por WhatsApp`}
                      title="WhatsApp"
                    >
                      <Send size={16} aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDelete(app.id)}
                      className={`${s.iconBtn} ${s.iconDanger}`}
                      aria-label={`Eliminar el turno de ${app.patient.fullName}`}
                      title="Eliminar"
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>

      {isModalOpen && (
        <div className={s.overlay} onClick={(e) => e.target === e.currentTarget && setIsModalOpen(false)}>
          <div className={s.modal} role="dialog" aria-modal="true" aria-labelledby="nuevo-turno">
            <div className={s.modalHead}>
              <h2 id="nuevo-turno" className={s.modalTitle}>
                Nuevo <span className={s.script}>turno</span>
              </h2>
              <button type="button" onClick={() => setIsModalOpen(false)} className={s.iconBtn} aria-label="Cerrar">
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateManual} className={s.form}>
              {error && <p role="alert" className={s.error}>{error}</p>}

              <label className={s.field}>
                Servicio
                <select value={newApp.serviceId} onChange={(e) => setNewApp({ ...newApp, serviceId: e.target.value })}>
                  {SERVICES.map((sv) => (
                    <option key={sv.id} value={sv.id}>{sv.name}</option>
                  ))}
                </select>
              </label>

              <div className={s.row2}>
                <label className={s.field}>
                  Modalidad
                  <select
                    value={newApp.modality}
                    onChange={(e) => setNewApp({ ...newApp, modality: e.target.value as Modality })}
                  >
                    <option value="presencial">Presencial</option>
                    <option value="online">Online</option>
                  </select>
                </label>
                <label className={s.field}>
                  Horario
                  <select value={newApp.time} onChange={(e) => setNewApp({ ...newApp, time: e.target.value })}>
                    {AVAILABLE_SLOTS.map((t) => (
                      <option key={t} value={t}>{t} hs</option>
                    ))}
                  </select>
                </label>
              </div>

              <label className={s.field}>
                Fecha
                <input type="date" value={newApp.date} onChange={(e) => setNewApp({ ...newApp, date: e.target.value })} />
              </label>

              <label className={s.field}>
                Nombre y apellido
                <input
                  type="text"
                  required
                  placeholder="Ej. Sofía Martínez"
                  value={newApp.fullName}
                  onChange={(e) => setNewApp({ ...newApp, fullName: e.target.value })}
                />
              </label>

              <div className={s.row2}>
                <label className={s.field}>
                  Celular
                  <input
                    type="tel"
                    required
                    placeholder="+54 9 291…"
                    value={newApp.phone}
                    onChange={(e) => setNewApp({ ...newApp, phone: e.target.value })}
                  />
                </label>
                <label className={s.field}>
                  DNI (opcional)
                  <input
                    type="text"
                    placeholder="Ej. 39.400.123"
                    value={newApp.idNumber}
                    onChange={(e) => setNewApp({ ...newApp, idNumber: e.target.value })}
                  />
                </label>
              </div>

              <div className={s.modalActions}>
                <button type="button" onClick={() => setIsModalOpen(false)} className={s.btnGhost}>
                  Cancelar
                </button>
                <button type="submit" className={s.btnPink}>
                  Guardar turno
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
