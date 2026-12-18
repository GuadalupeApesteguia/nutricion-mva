"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import confetti from "canvas-confetti";
import RevealTitle from "@/components/RevealTitle";
import {
  Service,
  Modality,
  PatientData,
  Appointment,
} from "@/types/booking";
import { SERVICES, AVAILABLE_SLOTS, NUTRITIONIST_INFO } from "@/data/services";
import {
  buildWhatsAppLink,
  createGoogleCalendarUrl,
  downloadIcsFile,
} from "@/utils/storage";
import type { BusySlot } from "@/lib/turnos";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  ArrowRight,
  Download,
  Send,
  RotateCcw,
} from "lucide-react";

const STEP_LABELS = ["Servicio", "Día y horario", "Tus datos", "Listo"];

export default function TurneroOnline() {
  // 1: servicio · 2: día y horario · 3: tus datos · 4: confirmación
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);

  // Filters & selections
  const [modalityFilter, setModalityFilter] = useState<Modality | "all">("presencial");
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedTime, setSelectedTime] = useState<string>("");

  // Patient form state
  const [formData, setFormData] = useState<PatientData>({
    fullName: "",
    phone: "",
    email: "",
    idNumber: "",
    sportOrGoal: "Rendimiento y composición corporal",
    notes: "",
  });

  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});
  const [createdAppointment, setCreatedAppointment] =
    useState<Appointment | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [emailNotice, setEmailNotice] = useState<"enviado" | "simulado" | "error" | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);

  // Horarios ya reservados por cualquier paciente. Si no se pueden consultar,
  // igual la base rechaza un turno repetido al confirmar.
  const [busySlots, setBusySlots] = useState<BusySlot[]>([]);
  const loadBusySlots = useCallback(async () => {
    try {
      const res = await fetch("/api/appointments");
      if (res.ok) setBusySlots((await res.json()).busy);
    } catch (err) {
      console.error("No se pudieron consultar los horarios ocupados:", err);
    }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- actualiza recién cuando responde el servidor
    void loadBusySlots();
  }, [loadBusySlots]);

  // Filtered services
  const filteredServices = useMemo(() => {
    if (modalityFilter === "all") return SERVICES;
    return SERVICES.filter((s) => s.modalities.includes(modalityFilter));
  }, [modalityFilter]);

  // Calendar helpers
  const today = new Date();
  const [calendarMonth, setCalendarMonth] = useState<Date>(
    new Date(today.getFullYear(), today.getMonth(), 1)
  );

  const monthNames = [
    "Enero",
    "Febrero",
    "Marzo",
    "Abril",
    "Mayo",
    "Junio",
    "Julio",
    "Agosto",
    "Septiembre",
    "Octubre",
    "Noviembre",
    "Diciembre",
  ];

  const handlePrevMonth = () => {
    setCalendarMonth(
      new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1)
    );
  };

  const handleNextMonth = () => {
    setCalendarMonth(
      new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1)
    );
  };

  // Generate calendar days for current month
  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 = Domingo
    // Normalize to Monday = 0
    const startingDay = firstDayIndex === 0 ? 6 : firstDayIndex - 1;
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const days = [];
    for (let i = 0; i < startingDay; i++) {
      days.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(
        d
      ).padStart(2, "0")}`;
      const dayOfWeek = new Date(year, month, d).getDay();
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6; // Sábado o Domingo cerrado
      const isPast =
        new Date(year, month, d, 23, 59, 59).getTime() < today.getTime();

      days.push({
        dayNumber: d,
        dateStr,
        isWeekend,
        isPast,
        isDisabled: isWeekend || isPast,
      });
    }
    return days;
  }, [calendarMonth, today]);

  // Check which slots are booked on the selected date
  const bookedSlotsForSelectedDate = useMemo(() => {
    if (!selectedDate) return [];
    return busySlots.filter((b) => b.date === selectedDate).map((b) => b.time);
  }, [selectedDate, busySlots]);

  // Validate form
  const validateForm = () => {
    const errors: { [key: string]: string } = {};
    if (!formData.fullName.trim()) errors.fullName = "El nombre es obligatorio.";
    if (!formData.phone.trim())
      errors.phone = "El número de WhatsApp es necesario para contactarte.";
    if (!formData.email.trim() || !formData.email.includes("@"))
      errors.email = "Ingresá un correo electrónico válido.";
    if (!formData.idNumber.trim())
      errors.idNumber = "Ingresá tu DNI o pasaporte.";
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSelectService = (service: Service) => {
    setSelectedService(service);
    setBookingError(null);
    setCurrentStep(2);
  };

  const handleContinueToForm = () => {
    if (!selectedDate || !selectedTime) return;
    setBookingError(null);
    setCurrentStep(3);
  };

  // Handle booking submission
  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedService || !selectedDate || !selectedTime) {
      setBookingError("Elegí un servicio, un día y un horario antes de confirmar.");
      return;
    }
    if (!validateForm() || isSubmitting) return;

    setIsSubmitting(true);
    setBookingError(null);

    // La modalidad que eligió el paciente, si el servicio la ofrece
    const modality: Modality =
      selectedService.modalities.find((m) => m === modalityFilter) ??
      selectedService.modalities[0];

    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: selectedService.id,
          modality,
          date: selectedDate,
          time: selectedTime,
          patient: formData,
        }),
      });
      const data = await res.json();

      if (res.status === 409) {
        // Otro paciente reservó ese horario mientras se completaban los datos
        setBookingError(data.error);
        setSelectedTime("");
        setCurrentStep(2);
        await loadBusySlots();
        return;
      }
      if (!res.ok) {
        setBookingError(data.error);
        return;
      }

      setCreatedAppointment(data.appointment);
      setEmailNotice(data.email);
      setCurrentStep(4);
      void loadBusySlots();
    } catch (err) {
      console.error("Error al reservar:", err);
      setBookingError("No pudimos guardar tu turno. Revisá tu conexión y probá de nuevo.");
      return;
    } finally {
      setIsSubmitting(false);
    }

    // Launch confetti!
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ["#f6c6d6", "#fadde7", "#b9e0f4", "#dcf0fa"],
      });
    } catch {
      // Confetti fallback
    }

    const el = document.getElementById("turnero");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const handleResetBooking = () => {
    setSelectedService(null);
    setSelectedDate("");
    setSelectedTime("");
    setEmailNotice(null);
    setFormData({
      fullName: "",
      phone: "",
      email: "",
      idNumber: "",
      sportOrGoal: "Rendimiento y composición corporal",
      notes: "",
    });
    setCreatedAppointment(null);
    setCurrentStep(1);
  };

  const labelStyle: React.CSSProperties = {
    display: "block",
    fontSize: "0.8rem",
    fontWeight: 700,
    color: "var(--text-body)",
    marginBottom: "6px",
  };
  const inputStyle = (hasError?: string): React.CSSProperties => ({
    width: "100%",
    padding: "11px 14px",
    borderRadius: "var(--radius-sm)",
    border: hasError ? "1.5px solid #dc2626" : "1.5px solid var(--border-medium)",
    fontSize: "0.9rem",
    backgroundColor: "#ffffff",
  });

  return (
    <section
      id="turnero"
      style={{
        paddingTop: "50px",
        paddingBottom: "80px",
        scrollMarginTop: "80px",
      }}
    >
      <div className="main-container">
        {/* Section Header */}
        <div style={{ textAlign: "center", marginBottom: "32px" }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              backgroundColor: "var(--primary-50)",
              border: "1px solid var(--primary-200)",
              padding: "4px 14px",
              borderRadius: "var(--radius-full)",
              marginBottom: "12px",
            }}
          >
            <CalendarIcon size={14} color="var(--primary-700)" />
            <span
              style={{
                fontSize: "0.82rem",
                fontWeight: 700,
                color: "var(--primary-800)",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
              }}
            >
              Turnero Oficial Online
            </span>
          </div>

          <RevealTitle
            segments={[{ text: "Reservá tu" }, { text: "Turno", em: true }]}
            style={{ marginBottom: "10px" }}
          />
          <p
            style={{
              fontSize: "1.02rem",
              color: "var(--text-muted)",
              maxWidth: "600px",
              margin: "0 auto",
            }}
          >
            Elegí la modalidad y el servicio, seleccioná fecha y horario
            disponible y confirmá en el acto.
          </p>
        </div>

        {/* Stepper */}
        <nav
          aria-label="Progreso de la reserva"
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "flex-start",
            marginBottom: "36px",
          }}
        >
          {STEP_LABELS.map((label, idx) => {
            const stepNum = idx + 1;
            const isActive = currentStep === stepNum;
            const isDone = currentStep > stepNum;
            return (
              <React.Fragment key={label}>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "6px",
                    width: "76px",
                  }}
                >
                  <div
                    style={{
                      width: "32px",
                      height: "32px",
                      borderRadius: "50%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "0.82rem",
                      fontWeight: 700,
                      backgroundColor: isActive || isDone ? "var(--accent-sage)" : "#ffffff",
                      color: isActive || isDone ? "var(--text-dark)" : "var(--text-light)",
                      border:
                        isActive || isDone
                          ? "2px solid var(--accent-sage)"
                          : "1.5px solid var(--border-medium)",
                    }}
                  >
                    {isDone ? <Check size={14} strokeWidth={3} /> : stepNum}
                  </div>
                  <span
                    style={{
                      fontSize: "0.72rem",
                      fontWeight: 600,
                      textAlign: "center",
                      color: isActive ? "var(--text-dark)" : "var(--text-light)",
                    }}
                  >
                    {label}
                  </span>
                </div>
                {stepNum < STEP_LABELS.length && (
                  <div
                    style={{
                      width: "36px",
                      height: "2px",
                      marginTop: "15px",
                      backgroundColor: isDone ? "var(--accent-sage)" : "var(--border-light)",
                    }}
                  />
                )}
              </React.Fragment>
            );
          })}
        </nav>

        {currentStep !== 4 && bookingError && (
          <p
            role="alert"
            style={{
              color: "#dc2626",
              fontWeight: 600,
              marginBottom: "16px",
              textAlign: "center",
            }}
          >
            {bookingError}
          </p>
        )}

        {/* PASO 1: SERVICIO */}
        {currentStep === 1 && (
          <div
            className="glass-panel animate-fade-in"
            style={{
              maxWidth: "640px",
              margin: "0 auto",
              borderRadius: "var(--radius-lg)",
              padding: "30px 32px",
            }}
          >
            <p className="turnero-step-label">Tipo de consulta</p>
            <div
              style={{
                display: "flex",
                gap: "8px",
                flexWrap: "wrap",
                marginBottom: "18px",
              }}
            >
              {(
                [
                  { id: "presencial", label: "Presencial" },
                  { id: "online", label: "Virtual" },
                ] as { id: Modality; label: string }[]
              ).map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  aria-pressed={modalityFilter === pill.id}
                  onClick={() => setModalityFilter(pill.id)}
                  style={{
                    padding: "7px 16px",
                    borderRadius: "var(--radius-full)",
                    fontSize: "0.84rem",
                    fontWeight: 600,
                    border:
                      modalityFilter === pill.id
                        ? "1.5px solid var(--text-dark)"
                        : "1px solid var(--border-medium)",
                    backgroundColor:
                      modalityFilter === pill.id ? "var(--text-dark)" : "#ffffff",
                    color: modalityFilter === pill.id ? "#ffffff" : "var(--text-body)",
                  }}
                >
                  {pill.label}
                </button>
              ))}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {filteredServices.map((service) => {
                const isSelected = selectedService?.id === service.id;
                return (
                  <button
                    key={service.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleSelectService(service)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "12px",
                      padding: "16px 18px",
                      borderRadius: "var(--radius-md)",
                      textAlign: "left",
                      border: isSelected
                        ? "1.5px solid var(--primary-400)"
                        : "1px solid var(--border-medium)",
                      backgroundColor: isSelected ? "var(--primary-400)" : "#ffffff",
                      color: isSelected ? "var(--primary-950)" : "var(--text-body)",
                    }}
                  >
                    <div>
                      <p style={{ fontSize: "0.96rem", fontWeight: 700 }}>{service.name}</p>
                      <p
                        style={{
                          fontSize: "0.8rem",
                          marginTop: "2px",
                          color: isSelected ? "var(--primary-950)" : "var(--text-muted)",
                        }}
                      >
                        {service.duration}
                      </p>
                    </div>
                    <ArrowRight size={18} />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* PASO 2: DÍA Y HORARIO */}
        {currentStep === 2 && selectedService && (
          <div
            className="glass-panel animate-fade-in"
            style={{
              maxWidth: "640px",
              margin: "0 auto",
              borderRadius: "var(--radius-lg)",
              padding: "30px 32px",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "24px",
              }}
            >
              <p style={{ fontSize: "0.92rem", fontWeight: 600, color: "var(--text-dark)" }}>
                {selectedService.name}
              </p>
              <button
                onClick={() => setCurrentStep(1)}
                style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--primary-700)", textDecoration: "underline" }}
              >
                Cambiar servicio
              </button>
            </div>

            <p className="turnero-step-label">Día</p>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "18px",
              }}
            >
              <h3 style={{ fontSize: "1.1rem", fontWeight: 600, color: "var(--primary-900)" }}>
                {monthNames[calendarMonth.getMonth()]} {calendarMonth.getFullYear()}
              </h3>
              <div style={{ display: "flex", gap: "6px" }}>
                <button
                  onClick={handlePrevMonth}
                  style={{
                    padding: "6px",
                    borderRadius: "50%",
                    border: "1px solid var(--border-medium)",
                    backgroundColor: "#ffffff",
                    color: "var(--primary-800)",
                  }}
                  aria-label="Mes anterior"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  onClick={handleNextMonth}
                  style={{
                    padding: "6px",
                    borderRadius: "50%",
                    border: "1px solid var(--border-medium)",
                    backgroundColor: "#ffffff",
                    color: "var(--primary-800)",
                  }}
                  aria-label="Mes siguiente"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(7, 1fr)",
                textAlign: "center",
                marginBottom: "8px",
                fontWeight: 600,
                fontSize: "0.76rem",
                color: "var(--text-light)",
              }}
            >
              <span>Lun</span>
              <span>Mar</span>
              <span>Mié</span>
              <span>Jue</span>
              <span>Vie</span>
              <span style={{ color: "#c2410c" }}>Sáb</span>
              <span style={{ color: "#c2410c" }}>Dom</span>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(7, 1fr)",
                gap: "6px",
                marginBottom: "14px",
              }}
            >
              {calendarDays.map((item, idx) => {
                if (!item) return <div key={`empty-${idx}`} />;
                const isSelected = selectedDate === item.dateStr;
                return (
                  <button
                    key={item.dateStr}
                    disabled={item.isDisabled}
                    onClick={() => {
                      setSelectedDate(item.dateStr);
                      setSelectedTime("");
                      setBookingError(null);
                    }}
                    style={{
                      aspectRatio: "1",
                      borderRadius: "var(--radius-sm)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "0.86rem",
                      fontWeight: isSelected ? 700 : 500,
                      backgroundColor: isSelected
                        ? "var(--accent-sage)"
                        : item.isDisabled
                        ? "rgba(0,0,0,0.02)"
                        : "#ffffff",
                      color: isSelected
                        ? "var(--text-dark)"
                        : item.isDisabled
                        ? "#cbd5e1"
                        : "var(--text-dark)",
                      border: isSelected
                        ? "2px solid var(--accent-sage)"
                        : item.isDisabled
                        ? "1px dashed rgba(0,0,0,0.06)"
                        : "1px solid var(--border-light)",
                      cursor: item.isDisabled ? "not-allowed" : "pointer",
                    }}
                  >
                    {item.dayNumber}
                  </button>
                );
              })}
            </div>
            <p
              style={{
                fontSize: "0.76rem",
                color: "var(--text-light)",
                textAlign: "center",
                marginBottom: "28px",
              }}
            >
              * Horarios de atención: Lunes a Viernes. Sábados y Domingos cerrado.
            </p>

            <p className="turnero-step-label">Horario</p>
            {selectedDate ? (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(96px, 1fr))",
                  gap: "8px",
                  marginBottom: "10px",
                }}
              >
                {AVAILABLE_SLOTS.map((slot) => {
                  const isBooked = bookedSlotsForSelectedDate.includes(slot);
                  const isSelected = selectedTime === slot;
                  return (
                    <button
                      key={slot}
                      disabled={isBooked}
                      onClick={() => {
                        setSelectedTime(slot);
                        setBookingError(null);
                      }}
                      style={{
                        minHeight: "44px",
                        padding: "8px 6px",
                        borderRadius: "var(--radius-full)",
                        fontSize: "0.86rem",
                        fontWeight: isSelected ? 700 : 500,
                        textAlign: "center",
                        backgroundColor: isSelected
                          ? "var(--accent-sage)"
                          : isBooked
                          ? "transparent"
                          : "#ffffff",
                        color: isBooked ? "#b3a7a3" : "var(--text-dark)",
                        border: isSelected
                          ? "2px solid var(--accent-sage)"
                          : "1px solid var(--border-medium)",
                        textDecoration: isBooked ? "line-through" : "none",
                        cursor: isBooked ? "not-allowed" : "pointer",
                      }}
                    >
                      {slot} hs
                    </button>
                  );
                })}
              </div>
            ) : (
              <p style={{ fontSize: "0.88rem", color: "var(--text-muted)", marginBottom: "10px" }}>
                👈 Seleccioná un día hábil en el calendario para ver los horarios.
              </p>
            )}
            <p style={{ fontSize: "0.76rem", color: "var(--text-light)", marginBottom: "28px" }}>
              Los horarios tachados ya están ocupados.
            </p>

            <div style={{ display: "flex", gap: "10px" }}>
              <button
                onClick={() => setCurrentStep(1)}
                className="btn-secondary"
                style={{ padding: "12px 20px", fontSize: "0.9rem" }}
              >
                <ChevronLeft size={16} />
                <span>Volver</span>
              </button>
              <button
                onClick={handleContinueToForm}
                disabled={!selectedDate || !selectedTime}
                className="btn-primary"
                style={{
                  flex: 1,
                  padding: "12px 20px",
                  fontSize: "0.9rem",
                  justifyContent: "center",
                  opacity: !selectedDate || !selectedTime ? 0.5 : 1,
                  cursor: !selectedDate || !selectedTime ? "not-allowed" : "pointer",
                }}
              >
                <span>Continuar a tus datos</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* PASO 3: TUS DATOS */}
        {currentStep === 3 && selectedService && (
          <div
            className="glass-panel animate-fade-in"
            style={{
              maxWidth: "520px",
              margin: "0 auto",
              borderRadius: "var(--radius-lg)",
              padding: "30px 32px",
            }}
          >
            <div
              style={{
                backgroundColor: "var(--primary-100)",
                borderRadius: "var(--radius-md)",
                padding: "12px 16px",
                marginBottom: "24px",
              }}
            >
              <p style={{ fontSize: "0.92rem", fontWeight: 600, color: "var(--text-dark)" }}>
                {selectedService.name}
              </p>
              <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginTop: "2px" }}>
                {new Date(selectedDate + "T12:00:00").toLocaleDateString("es-AR", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })}{" "}
                · {selectedTime} hs
              </p>
            </div>

            <form
              onSubmit={handleConfirmBooking}
              style={{ display: "flex", flexDirection: "column", gap: "16px" }}
            >
              <div>
                <label style={labelStyle}>Nombre y apellido *</label>
                <input
                  type="text"
                  placeholder="Ej. Juan Pérez"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  style={inputStyle(formErrors.fullName)}
                />
                {formErrors.fullName && (
                  <span style={{ fontSize: "0.72rem", color: "#dc2626" }}>{formErrors.fullName}</span>
                )}
              </div>

              <div>
                <label style={labelStyle}>DNI o pasaporte *</label>
                <input
                  type="text"
                  placeholder="Ej. 40.123.456"
                  value={formData.idNumber}
                  onChange={(e) => setFormData({ ...formData, idNumber: e.target.value })}
                  style={inputStyle(formErrors.idNumber)}
                />
                {formErrors.idNumber && (
                  <span style={{ fontSize: "0.72rem", color: "#dc2626" }}>{formErrors.idNumber}</span>
                )}
              </div>

              <div>
                <label style={labelStyle}>Celular *</label>
                <input
                  type="tel"
                  placeholder="Ej. +54 9 291 1234567"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  style={inputStyle(formErrors.phone)}
                />
                {formErrors.phone && (
                  <span style={{ fontSize: "0.72rem", color: "#dc2626" }}>{formErrors.phone}</span>
                )}
                <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", display: "block", marginTop: "4px" }}>
                  📲 Virginia usará este WhatsApp para enviarte tu plan y seguimiento.
                </span>
              </div>

              <div>
                <label style={labelStyle}>Correo electrónico *</label>
                <input
                  type="email"
                  placeholder="tunombre@ejemplo.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  style={inputStyle(formErrors.email)}
                />
                {formErrors.email && (
                  <span style={{ fontSize: "0.72rem", color: "#dc2626" }}>{formErrors.email}</span>
                )}
              </div>

              <div>
                <label style={labelStyle}>Deporte / objetivo principal</label>
                <select
                  value={formData.sportOrGoal}
                  onChange={(e) => setFormData({ ...formData, sportOrGoal: e.target.value })}
                  style={inputStyle()}
                >
                  <option value="Rendimiento deportivo general">Rendimiento Deportivo General</option>
                  <option value="Running / Maratón / Trail">Running / Maratón / Trail</option>
                  <option value="Gimnasio / Hipertrofia (Masa muscular)">
                    Gimnasio / Hipertrofia (Masa muscular)
                  </option>
                  <option value="Crossfit / Funcional">Crossfit / Entrenamiento Funcional</option>
                  <option value="Fútbol / Básquet / Rugby">
                    Deportes de equipo (Fútbol, Básquet, Rugby, etc.)
                  </option>
                  <option value="Descenso de masa grasa">Descenso de masa grasa saludable</option>
                  <option value="Reeducación alimentaria y salud">
                    Reeducación alimentaria y hábitos de salud
                  </option>
                  <option value="Otro">Otro (especificar en notas)</option>
                </select>
              </div>

              <div>
                <label style={labelStyle}>Observaciones (opcional)</label>
                <textarea
                  rows={2}
                  placeholder="¿Alguna alergia o información que quieras anticipar?"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  style={{ ...inputStyle(), resize: "vertical" }}
                />
              </div>

              <div style={{ display: "flex", gap: "10px", marginTop: "6px" }}>
                <button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  className="btn-secondary"
                  style={{ padding: "13px 20px", fontSize: "0.9rem" }}
                >
                  <ChevronLeft size={16} />
                  <span>Volver</span>
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-primary"
                  style={{
                    flex: 1,
                    padding: "13px 20px",
                    fontSize: "0.95rem",
                    justifyContent: "center",
                    opacity: isSubmitting ? 0.8 : 1,
                    cursor: isSubmitting ? "not-allowed" : "pointer",
                  }}
                >
                  {isSubmitting ? (
                    <span>Enviando...</span>
                  ) : (
                    <>
                      <span>Confirmar turno</span>
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </div>
              <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", textAlign: "center" }}>
                Para cancelar o reprogramar, escribile a Virginia por WhatsApp con al menos 24 h de anticipación.
              </p>
            </form>
          </div>
        )}

        {/* PASO 4: CONFIRMACIÓN */}
        {currentStep === 4 && createdAppointment && (
          <div className="animate-fade-in" style={{ maxWidth: "480px", margin: "0 auto" }}>
            <div
              className="glass-panel"
              style={{
                borderRadius: "var(--radius-xl)",
                padding: "40px 36px",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  width: "56px",
                  height: "56px",
                  borderRadius: "50%",
                  backgroundColor: "var(--accent-gold-soft)",
                  color: "var(--accent-gold)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 14px auto",
                }}
              >
                <Check size={26} strokeWidth={3} />
              </div>

              <h3
                style={{
                  fontFamily: "var(--font-script)",
                  fontWeight: 400,
                  fontSize: "3rem",
                  lineHeight: 1,
                  color: "var(--primary-700)",
                  marginBottom: "16px",
                }}
              >
                ¡Listo!
              </h3>

              <p
                style={{
                  fontSize: "1rem",
                  fontWeight: 600,
                  color: "var(--primary-950)",
                  lineHeight: 1.5,
                  marginBottom: "6px",
                }}
              >
                {createdAppointment.patient.fullName}, tu turno de{" "}
                <strong>{createdAppointment.serviceName}</strong> quedó
                confirmado para el{" "}
                {new Date(createdAppointment.date + "T12:00:00").toLocaleDateString(
                  "es-AR",
                  { weekday: "long", day: "numeric", month: "long" }
                )}{" "}
                a las {createdAppointment.time} hs.
              </p>

              <p
                style={{
                  fontSize: "0.9rem",
                  color: "var(--text-muted)",
                  marginBottom: "22px",
                }}
              >
                {createdAppointment.modality === "presencial"
                  ? `📍 ${NUTRITIONIST_INFO.address}`
                  : "💻 Modalidad online (videollamada)"}
              </p>

              <p
                style={{
                  fontSize: "0.85rem",
                  color: "var(--text-muted)",
                  lineHeight: 1.6,
                  marginBottom: "30px",
                }}
              >
                {emailNotice === "error"
                  ? "No pudimos mandarte el comprobante por mail, pero tu turno quedó guardado."
                  : emailNotice === "simulado"
                  ? `Modo de prueba: te mandaríamos la confirmación a ${createdAppointment.patient.email}.`
                  : `Te mandamos la confirmación a ${createdAppointment.patient.email}.`}{" "}
                Virginia va a escribirte por WhatsApp a {createdAppointment.patient.phone} para
                enviarte tu plan y coordinar el seguimiento.
              </p>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                  marginBottom: "18px",
                }}
              >
                <a
                  href={createGoogleCalendarUrl(createdAppointment)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary"
                  style={{
                    width: "100%",
                    padding: "14px 20px",
                    fontSize: "0.95rem",
                    justifyContent: "center",
                  }}
                >
                  <CalendarIcon size={18} />
                  <span>Agregar a Google Calendar</span>
                </a>

                <button
                  onClick={() => downloadIcsFile(createdAppointment)}
                  className="btn-secondary"
                  style={{
                    width: "100%",
                    padding: "10px 16px",
                    fontSize: "0.85rem",
                    justifyContent: "center",
                  }}
                >
                  <Download size={16} />
                  <span>Descargar comprobante (.ics)</span>
                </button>
              </div>

              <a
                href={buildWhatsAppLink(createdAppointment)}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  fontSize: "0.82rem",
                  color: "var(--primary-700)",
                  fontWeight: 600,
                  textDecoration: "underline",
                  marginBottom: "18px",
                }}
              >
                <Send size={13} />
                <span>¿Tenés dudas previas? Chatear por WhatsApp</span>
              </a>

              <button
                onClick={handleResetBooking}
                style={{
                  display: "flex",
                  margin: "0 auto",
                  fontSize: "0.85rem",
                  color: "var(--text-light)",
                  alignItems: "center",
                  gap: "6px",
                  fontWeight: 600,
                }}
              >
                <RotateCcw size={14} />
                Agendar otro turno
              </button>
            </div>
          </div>
        )}
      </div>

      <style jsx>{`
        .turnero-step-label {
          margin: 0 0 12px;
          font-size: 0.78rem;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: var(--text-light);
        }
      `}</style>
    </section>
  );
}
