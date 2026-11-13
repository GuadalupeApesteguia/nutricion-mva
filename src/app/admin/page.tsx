"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { Appointment, Modality } from "@/types/booking";
import {
  updateAppointmentStatus,
  deleteAppointment,
  saveAppointment,
} from "@/utils/storage";
import { useStoredAppointments } from "@/utils/useStoredAppointments";
import { NUTRITIONIST_INFO, SERVICES, AVAILABLE_SLOTS } from "@/data/services";
import {
  Calendar,
  Clock,
  User,
  Phone,
  Mail,
  FileText,
  Search,
  Filter,
  CheckCircle2,
  Clock3,
  XCircle,
  Plus,
  Trash2,
  Send,
  ArrowLeft,
  CalendarCheck,
  Building2,
  Video,
  Shield,
} from "lucide-react";

export default function AdminPage() {
  // Turnos guardados; se actualizan solos al cambiar (ver useStoredAppointments)
  const appointments = useStoredAppointments();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [modalityFilter, setModalityFilter] = useState<string>("all");

  // Modal for manual appointment
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newApp, setNewApp] = useState({
    serviceId: SERVICES[0].id,
    modality: "presencial" as Modality,
    date: new Date().toISOString().split("T")[0],
    time: AVAILABLE_SLOTS[0],
    fullName: "",
    phone: "",
    email: "",
    idNumber: "",
    sportOrGoal: "Nutrición general",
    notes: "",
  });

  const handleStatusChange = (
    id: string,
    newStatus: Appointment["status"]
  ) => {
    updateAppointmentStatus(id, newStatus);
  };

  const handleDelete = (id: string) => {
    if (confirm("¿Estás segura de eliminar este turno?")) {
      deleteAppointment(id);
    }
  };

  const handleCreateManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newApp.fullName.trim() || !newApp.phone.trim()) {
      alert("Por favor completa al menos nombre y teléfono del paciente.");
      return;
    }

    const serviceObj = SERVICES.find((s) => s.id === newApp.serviceId);

    const manualItem: Appointment = {
      id: `mva-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: new Date().toISOString(),
      serviceId: newApp.serviceId,
      serviceName: serviceObj ? serviceObj.name : "Consulta Nutricional",
      modality: newApp.modality,
      date: newApp.date,
      time: newApp.time,
      patient: {
        fullName: newApp.fullName,
        phone: newApp.phone,
        email: newApp.email || "sin-email@paciente.com",
        idNumber: newApp.idNumber || "S/D",
        sportOrGoal: newApp.sportOrGoal,
        notes: newApp.notes,
      },
      status: "confirmado",
    };

    saveAppointment(manualItem);
    setIsModalOpen(false);
    setNewApp({
      serviceId: SERVICES[0].id,
      modality: "presencial",
      date: new Date().toISOString().split("T")[0],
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

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "var(--bg-page)" }}>
      {/* Admin Nav */}
      <nav
        style={{
          backgroundColor: "var(--primary-950)",
          color: "#ffffff",
          padding: "16px 0",
          borderBottom: "1px solid rgba(255,255,255,0.1)",
        }}
      >
        <div
          className="main-container"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <Link
              href="/"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                color: "var(--primary-300)",
                fontSize: "0.85rem",
                fontWeight: 600,
              }}
            >
              <ArrowLeft size={16} />
              Volver a la Web
            </Link>
            <span style={{ color: "rgba(255,255,255,0.2)" }}>|</span>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Shield size={18} color="var(--primary-400)" />
              <span style={{ fontWeight: 800, fontSize: "1.05rem" }}>
                Panel Profesional · @nutricion.mva
              </span>
            </div>
          </div>

          <button
            onClick={() => setIsModalOpen(true)}
            className="btn-primary"
            style={{
              padding: "8px 16px",
              fontSize: "0.85rem",
            }}
          >
            <Plus size={16} />
            <span>Nuevo Turno Manual</span>
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="main-container" style={{ paddingTop: "36px", paddingBottom: "60px" }}>
        {/* Page Title & Subtitle */}
        <div style={{ marginBottom: "28px" }}>
          <h1
            style={{
              fontSize: "1.8rem",
              fontWeight: 800,
              color: "var(--primary-950)",
              marginBottom: "6px",
            }}
          >
            Gestión de Agenda y Pacientes
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.92rem" }}>
            Administrá todos los turnos agendados, filtrá por fecha o modalidad
            y contactá directamente a tus pacientes por WhatsApp.
          </p>
        </div>

        {/* Stats Row */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "18px",
            marginBottom: "32px",
          }}
        >
          <div
            className="glass-panel"
            style={{
              padding: "18px",
              borderRadius: "var(--radius-md)",
              backgroundColor: "#ffffff",
              borderLeft: "4px solid var(--primary-700)",
            }}
          >
            <p
              style={{
                fontSize: "0.78rem",
                fontWeight: 700,
                color: "var(--text-light)",
                textTransform: "uppercase",
              }}
            >
              Total Agendados
            </p>
            <p
              style={{
                fontSize: "1.8rem",
                fontWeight: 800,
                color: "var(--primary-900)",
              }}
            >
              {totalCount}
            </p>
          </div>

          <div
            className="glass-panel"
            style={{
              padding: "18px",
              borderRadius: "var(--radius-md)",
              backgroundColor: "#ffffff",
              borderLeft: "4px solid #16a34a",
            }}
          >
            <p
              style={{
                fontSize: "0.78rem",
                fontWeight: 700,
                color: "var(--text-light)",
                textTransform: "uppercase",
              }}
            >
              Confirmados
            </p>
            <p
              style={{
                fontSize: "1.8rem",
                fontWeight: 800,
                color: "#16a34a",
              }}
            >
              {confirmedCount}
            </p>
          </div>

          <div
            className="glass-panel"
            style={{
              padding: "18px",
              borderRadius: "var(--radius-md)",
              backgroundColor: "#ffffff",
              borderLeft: "4px solid #eab308",
            }}
          >
            <p
              style={{
                fontSize: "0.78rem",
                fontWeight: 700,
                color: "var(--text-light)",
                textTransform: "uppercase",
              }}
            >
              Pendientes
            </p>
            <p
              style={{
                fontSize: "1.8rem",
                fontWeight: 800,
                color: "#ca8a04",
              }}
            >
              {pendingCount}
            </p>
          </div>

          <div
            className="glass-panel"
            style={{
              padding: "18px",
              borderRadius: "var(--radius-md)",
              backgroundColor: "#ffffff",
              borderLeft: "4px solid #2563eb",
            }}
          >
            <p
              style={{
                fontSize: "0.78rem",
                fontWeight: 700,
                color: "var(--text-light)",
                textTransform: "uppercase",
              }}
            >
              Presencial Bahía Blanca
            </p>
            <p
              style={{
                fontSize: "1.8rem",
                fontWeight: 800,
                color: "#2563eb",
              }}
            >
              {presencialCount}
            </p>
          </div>
        </div>

        {/* Filters & Search Bar */}
        <div
          className="glass-panel"
          style={{
            padding: "16px 20px",
            borderRadius: "var(--radius-md)",
            backgroundColor: "#ffffff",
            marginBottom: "24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "16px",
          }}
        >
          {/* Search */}
          <div
            style={{
              position: "relative",
              flex: "1 1 280px",
              maxWidth: "400px",
            }}
          >
            <Search
              size={16}
              color="var(--text-light)"
              style={{
                position: "absolute",
                left: "12px",
                top: "50%",
                transform: "translateY(-50%)",
              }}
            />
            <input
              type="text"
              placeholder="Buscar por paciente, DNI o servicio..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: "100%",
                padding: "9px 12px 9px 36px",
                borderRadius: "var(--radius-sm)",
                border: "1.5px solid var(--border-medium)",
                fontSize: "0.88rem",
                backgroundColor: "#ffffff",
              }}
            />
          </div>

          {/* Filter Dropdowns */}
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{
                padding: "9px 12px",
                borderRadius: "var(--radius-sm)",
                border: "1.5px solid var(--border-medium)",
                fontSize: "0.85rem",
                fontWeight: 600,
                backgroundColor: "#ffffff",
              }}
            >
              <option value="all">Todos los Estados</option>
              <option value="confirmado">Confirmados</option>
              <option value="pendiente">Pendientes</option>
              <option value="completado">Completados</option>
              <option value="cancelado">Cancelados</option>
            </select>

            <select
              value={modalityFilter}
              onChange={(e) => setModalityFilter(e.target.value)}
              style={{
                padding: "9px 12px",
                borderRadius: "var(--radius-sm)",
                border: "1.5px solid var(--border-medium)",
                fontSize: "0.85rem",
                fontWeight: 600,
                backgroundColor: "#ffffff",
              }}
            >
              <option value="all">Todas las Modalidades</option>
              <option value="presencial">Presencial (Bahía Blanca)</option>
              <option value="online">Online (Videollamada)</option>
            </select>
          </div>
        </div>

        {/* Appointments Table / Cards */}
        {filteredAppointments.length === 0 ? (
          <div
            className="glass-panel"
            style={{
              padding: "50px 20px",
              textAlign: "center",
              borderRadius: "var(--radius-lg)",
              backgroundColor: "#ffffff",
              color: "var(--text-light)",
            }}
          >
            <CalendarCheck size={40} style={{ margin: "0 auto 12px auto" }} />
            <p style={{ fontWeight: 600, fontSize: "1.1rem" }}>
              No se encontraron turnos con los filtros actuales
            </p>
            <p style={{ fontSize: "0.85rem" }}>
              Intentá cambiar los términos de búsqueda o crear uno nuevo.
            </p>
          </div>
        ) : (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "14px",
            }}
          >
            {filteredAppointments.map((app) => {
              const patientWhatsApp = app.patient.phone.replace(/\D/g, "");
              const waUrl = `https://wa.me/${patientWhatsApp}?text=${encodeURIComponent(
                `Hola ${app.patient.fullName}! 👋 Te escribo de parte de la Lic. Virginia Apesteguia (@nutricion.mva) respecto a tu turno de ${app.serviceName} el día ${app.date} a las ${app.time} hs.`
              )}`;

              return (
                <div
                  key={app.id}
                  className="glass-panel appointment-card"
                  style={{
                    padding: "20px 24px",
                    borderRadius: "var(--radius-md)",
                    backgroundColor: "#ffffff",
                    border: "1px solid var(--border-light)",
                    display: "grid",
                    gridTemplateColumns: "1.2fr 1fr 1fr auto",
                    gap: "20px",
                    alignItems: "center",
                  }}
                >
                  {/* Col 1: Patient info */}
                  <div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        marginBottom: "4px",
                      }}
                    >
                      <span
                        style={{
                          fontWeight: 800,
                          fontSize: "1.05rem",
                          color: "var(--primary-900)",
                        }}
                      >
                        {app.patient.fullName}
                      </span>
                      <span
                        style={{
                          fontSize: "0.72rem",
                          color: "var(--text-light)",
                          backgroundColor: "var(--bg-subtle)",
                          padding: "2px 6px",
                          borderRadius: "var(--radius-xs)",
                        }}
                      >
                        DNI: {app.patient.idNumber}
                      </span>
                    </div>

                    <p
                      style={{
                        fontSize: "0.82rem",
                        color: "var(--text-muted)",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <Phone size={13} /> {app.patient.phone}
                    </p>

                    <p
                      style={{
                        fontSize: "0.78rem",
                        color: "var(--text-light)",
                        marginTop: "4px",
                      }}
                    >
                      🎯 {app.patient.sportOrGoal}
                    </p>
                    {app.patient.notes && (
                      <p
                        style={{
                          fontSize: "0.75rem",
                          color: "var(--primary-700)",
                          fontStyle: "italic",
                          marginTop: "2px",
                        }}
                      >
                        &ldquo;{app.patient.notes}&rdquo;
                      </p>
                    )}
                  </div>

                  {/* Col 2: Service & Modality */}
                  <div>
                    <p
                      style={{
                        fontWeight: 700,
                        fontSize: "0.9rem",
                        color: "var(--text-dark)",
                        marginBottom: "4px",
                      }}
                    >
                      {app.serviceName}
                    </p>
                    <span
                      style={{
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        padding: "3px 8px",
                        borderRadius: "var(--radius-full)",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                        backgroundColor:
                          app.modality === "presencial"
                            ? "var(--primary-50)"
                            : "#eff6ff",
                        color:
                          app.modality === "presencial"
                            ? "var(--primary-800)"
                            : "#1d4ed8",
                      }}
                    >
                      {app.modality === "presencial" ? (
                        <>
                          <Building2 size={12} /> Bahía Blanca (Paraguay 316)
                        </>
                      ) : (
                        <>
                          <Video size={12} /> Videollamada Online
                        </>
                      )}
                    </span>
                  </div>

                  {/* Col 3: Date, Time & Status */}
                  <div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        fontSize: "0.9rem",
                        fontWeight: 700,
                        color: "var(--primary-900)",
                        marginBottom: "4px",
                      }}
                    >
                      <Calendar size={15} color="var(--primary-600)" />
                      {app.date}
                      <span style={{ color: "var(--text-light)" }}>•</span>
                      <Clock size={15} color="var(--primary-600)" />
                      {app.time} hs
                    </div>

                    {/* Status badge selector */}
                    <select
                      value={app.status}
                      onChange={(e) =>
                        handleStatusChange(app.id, e.target.value as Appointment["status"])
                      }
                      style={{
                        fontSize: "0.78rem",
                        fontWeight: 700,
                        padding: "4px 8px",
                        borderRadius: "var(--radius-sm)",
                        border: "1px solid var(--border-medium)",
                        backgroundColor:
                          app.status === "confirmado"
                            ? "#dcfce7"
                            : app.status === "pendiente"
                            ? "#fef9c3"
                            : app.status === "completado"
                            ? "#f1f5f9"
                            : "#fee2e2",
                        color:
                          app.status === "confirmado"
                            ? "#15803d"
                            : app.status === "pendiente"
                            ? "#a16207"
                            : app.status === "completado"
                            ? "#475569"
                            : "#b91c1c",
                        cursor: "pointer",
                      }}
                    >
                      <option value="confirmado">✓ Confirmado</option>
                      <option value="pendiente">⏳ Pendiente</option>
                      <option value="completado">★ Completado</option>
                      <option value="cancelado">✕ Cancelado</option>
                    </select>
                  </div>

                  {/* Col 4: Actions */}
                  <div style={{ display: "flex", gap: "8px" }}>
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Escribir al paciente por WhatsApp"
                      style={{
                        width: "36px",
                        height: "36px",
                        borderRadius: "50%",
                        backgroundColor: "#25d366",
                        color: "#ffffff",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        boxShadow: "0 2px 6px rgba(37, 211, 102, 0.3)",
                      }}
                    >
                      <Send size={16} />
                    </a>

                    <button
                      onClick={() => handleDelete(app.id)}
                      title="Eliminar turno"
                      style={{
                        width: "36px",
                        height: "36px",
                        borderRadius: "50%",
                        backgroundColor: "#fee2e2",
                        color: "#dc2626",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Manual Appointment Modal */}
      {isModalOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 999,
            padding: "20px",
          }}
        >
          <div
            className="glass-panel"
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "var(--radius-xl)",
              padding: "32px",
              width: "100%",
              maxWidth: "540px",
              boxShadow: "var(--shadow-lg)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "20px",
              }}
            >
              <h3
                style={{
                  fontSize: "1.3rem",
                  fontWeight: 800,
                  color: "var(--primary-950)",
                }}
              >
                Agendar Turno Manual
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{
                  padding: "6px",
                  borderRadius: "50%",
                  color: "var(--text-light)",
                }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateManual}>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "14px",
                }}
              >
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "0.82rem",
                      fontWeight: 700,
                      marginBottom: "4px",
                    }}
                  >
                    Servicio
                  </label>
                  <select
                    value={newApp.serviceId}
                    onChange={(e) =>
                      setNewApp({ ...newApp, serviceId: e.target.value })
                    }
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "var(--radius-sm)",
                      border: "1.5px solid var(--border-medium)",
                    }}
                  >
                    {SERVICES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "12px",
                  }}
                >
                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "0.82rem",
                        fontWeight: 700,
                        marginBottom: "4px",
                      }}
                    >
                      Modalidad
                    </label>
                    <select
                      value={newApp.modality}
                      onChange={(e) =>
                        setNewApp({ ...newApp, modality: e.target.value as Modality })
                      }
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "var(--radius-sm)",
                        border: "1.5px solid var(--border-medium)",
                      }}
                    >
                      <option value="presencial">Presencial (Bahía Blanca)</option>
                      <option value="online">Online (Videollamada)</option>
                    </select>
                  </div>

                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "0.82rem",
                        fontWeight: 700,
                        marginBottom: "4px",
                      }}
                    >
                      Horario
                    </label>
                    <select
                      value={newApp.time}
                      onChange={(e) =>
                        setNewApp({ ...newApp, time: e.target.value })
                      }
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "var(--radius-sm)",
                        border: "1.5px solid var(--border-medium)",
                      }}
                    >
                      {AVAILABLE_SLOTS.map((t) => (
                        <option key={t} value={t}>
                          {t} hs
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "0.82rem",
                      fontWeight: 700,
                      marginBottom: "4px",
                    }}
                  >
                    Fecha
                  </label>
                  <input
                    type="date"
                    value={newApp.date}
                    onChange={(e) =>
                      setNewApp({ ...newApp, date: e.target.value })
                    }
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "var(--radius-sm)",
                      border: "1.5px solid var(--border-medium)",
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "0.82rem",
                      fontWeight: 700,
                      marginBottom: "4px",
                    }}
                  >
                    Nombre del Paciente *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Sofía Martínez"
                    value={newApp.fullName}
                    onChange={(e) =>
                      setNewApp({ ...newApp, fullName: e.target.value })
                    }
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "var(--radius-sm)",
                      border: "1.5px solid var(--border-medium)",
                    }}
                  />
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "12px",
                  }}
                >
                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "0.82rem",
                        fontWeight: 700,
                        marginBottom: "4px",
                      }}
                    >
                      Teléfono / WhatsApp *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="+54 9 291..."
                      value={newApp.phone}
                      onChange={(e) =>
                        setNewApp({ ...newApp, phone: e.target.value })
                      }
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "var(--radius-sm)",
                        border: "1.5px solid var(--border-medium)",
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "0.82rem",
                        fontWeight: 700,
                        marginBottom: "4px",
                      }}
                    >
                      DNI (opcional)
                    </label>
                    <input
                      type="text"
                      placeholder="Ej. 39.400.123"
                      value={newApp.idNumber}
                      onChange={(e) =>
                        setNewApp({ ...newApp, idNumber: e.target.value })
                      }
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "var(--radius-sm)",
                        border: "1.5px solid var(--border-medium)",
                      }}
                    />
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    gap: "10px",
                    marginTop: "16px",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="btn-secondary"
                    style={{ padding: "8px 16px" }}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="btn-primary"
                    style={{ padding: "8px 20px" }}
                  >
                    Guardar Turno
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      <style jsx>{`
        @media (max-width: 860px) {
          .appointment-card {
            grid-template-columns: 1fr !important;
            gap: 14px !important;
          }
        }
      `}</style>
    </div>
  );
}
