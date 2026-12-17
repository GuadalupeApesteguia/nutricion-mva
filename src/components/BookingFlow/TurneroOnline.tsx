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
  Clock,
  MapPin,
  Ruler,
  Activity,
  Calendar as CalendarIcon,
  User,
  Phone,
  Mail,
  FileText,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Download,
  Send,
  RotateCcw,
} from "lucide-react";

export default function TurneroOnline() {
  // Step state (1: Servicio, 2: Fecha y Hora, 3: Datos, 4: Confirmado)
  const [currentStep, setCurrentStep] = useState<number>(1);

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

  // Avance dentro del paso actual (0 a 1): hace que la barra de pasos
  // vaya "cargando" a medida que se completan los datos.
  const requiredFields = [formData.fullName, formData.idNumber, formData.phone, formData.email];
  const stepProgress =
    currentStep === 2
      ? (selectedDate ? 0.5 : 0) + (selectedTime ? 0.5 : 0)
      : currentStep === 3
      ? requiredFields.filter((v) => v.trim().length > 0).length / requiredFields.length
      : 0;
  const overallProgress = Math.min(1, (currentStep - 1 + stepProgress) / 3);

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

  // Handle service select
  const handleSelectService = (service: Service) => {
    setSelectedService(service);
    setCurrentStep(2);
    // Smooth scroll to turnero
    const el = document.getElementById("turnero");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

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

  // Handle booking submission
  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm() || !selectedService || !selectedDate || !selectedTime || isSubmitting)
      return;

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
        <div style={{ textAlign: "center", marginBottom: "36px" }}>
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
            segments={[{ text: "Reservá tu Consulta en" }, { text: "Simples Pasos", em: true }]}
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
            Elegí la modalidad que mejor se adapte a vos, seleccioná fecha y
            horario disponible y confirmá en el acto.
          </p>
        </div>

        {/* Step Progression Bar */}
        <nav className="stepper" aria-label="Pasos para reservar">
          <div
            className="stepper-track"
            style={{ "--progress": overallProgress } as React.CSSProperties}
            aria-hidden="true"
          >
            <span className="stepper-fill" />
          </div>
          <ol className="stepper-list">
            {[
              { num: 1, label: "Servicio" },
              { num: 2, label: "Fecha y Hora" },
              { num: 3, label: "Tus Datos" },
              { num: 4, label: "Confirmación" },
            ].map((step) => {
              const isCompleted = currentStep > step.num;
              const isCurrent = currentStep === step.num;
              const canGoBack = isCompleted && currentStep !== 4;
              const state = isCompleted ? "done" : isCurrent ? "current" : "todo";

              return (
                <li
                  key={step.num}
                  className="stepper-item"
                  data-state={state}
                  data-loading={isCurrent && stepProgress > 0 ? "true" : undefined}
                >
                  <button
                    type="button"
                    className="stepper-btn"
                    disabled={!canGoBack}
                    onClick={() => canGoBack && setCurrentStep(step.num)}
                    aria-current={isCurrent ? "step" : undefined}
                    aria-label={`Paso ${step.num}: ${step.label}${isCompleted ? " (completado)" : ""}`}
                  >
                    {/* key cambia con el estado para re-disparar la animación de entrada */}
                    <span key={state} className="stepper-dot">
                      {isCompleted ? (
                        <svg viewBox="0 0 24 24" width="18" height="18" className="stepper-check" aria-hidden="true">
                          <path d="M5 12.5l4.5 4.5L19 7.5" />
                        </svg>
                      ) : (
                        step.num
                      )}
                      {isCurrent && (
                        <svg className="stepper-ring" viewBox="0 0 44 44" aria-hidden="true">
                          <circle className="stepper-ring-bg" cx="22" cy="22" r="20.5" />
                          <circle
                            className="stepper-ring-fg"
                            cx="22"
                            cy="22"
                            r="20.5"
                            pathLength={100}
                            style={{ strokeDashoffset: 100 - stepProgress * 100 }}
                          />
                        </svg>
                      )}
                    </span>
                    <span className="stepper-label">{step.label}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* STEP 1: SELECT SERVICE & MODALITY */}
        {currentStep === 1 && (
          <div className="animate-fade-in" id="servicios">
            {/* Filter Pills */}
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                gap: "10px",
                marginBottom: "30px",
                flexWrap: "wrap",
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
                    padding: "8px 20px",
                    borderRadius: "var(--radius-full)",
                    fontSize: "0.88rem",
                    fontWeight: 600,
                    border:
                      modalityFilter === pill.id
                        ? "1.5px solid var(--text-dark)"
                        : "1px solid var(--border-medium)",
                    backgroundColor:
                      modalityFilter === pill.id
                        ? "var(--text-dark)"
                        : "#ffffff",
                    color:
                      modalityFilter === pill.id
                        ? "#ffffff"
                        : "var(--text-body)",
                    boxShadow:
                      modalityFilter === pill.id
                        ? "0 4px 12px rgba(240, 176, 197, 0.2)"
                        : "none",
                    transition: "all var(--tr-fast)",
                  }}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            {/* Services Grid */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
                gap: "24px",
              }}
            >
              {filteredServices.map((service) => {
                const isPresencial = service.modalities.includes("presencial");

                return (
                  <button
                    key={service.id}
                    type="button"
                    onClick={() => handleSelectService(service)}
                    className="glass-panel service-card"
                    data-modality={isPresencial ? "presencial" : "online"}
                    aria-label={`${service.name}: elegir fecha y horario`}
                    style={{
                      borderRadius: "var(--radius-lg)",
                      padding: "30px 28px 26px",
                      minHeight: "180px",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      alignItems: "stretch",
                      gap: "20px",
                      textAlign: "left",
                      cursor: "pointer",
                      width: "100%",
                      position: "relative",
                      overflow: "hidden",
                    }}
                  >
                    {/* Solo el título (la info se agrega más adelante) */}
                    <h3
                      style={{
                        fontSize: "1.7rem",
                        lineHeight: 1.12,
                        fontWeight: 700,
                        color: "var(--primary-900)",
                        margin: 0,
                      }}
                    >
                      {service.name}
                    </h3>
                    <span className="service-card-arrow" aria-hidden="true">
                      <ArrowRight size={18} />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 2: SELECT DATE & TIME */}
        {currentStep === 2 && selectedService && (
          <div className="animate-fade-in">
            {/* Selected Service Card Summary */}
            <div
              className="glass-panel"
              style={{
                borderRadius: "var(--radius-lg)",
                padding: "16px 22px",
                marginBottom: "28px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "14px",
                borderLeft: "4px solid var(--primary-600)",
              }}
            >
              <div>
                <span
                  style={{
                    fontSize: "0.75rem",
                    fontWeight: 700,
                    textTransform: "uppercase",
                    color: "var(--primary-700)",
                  }}
                >
                  Servicio seleccionado:
                </span>
                <h3
                  style={{
                    fontSize: "1.15rem",
                    fontWeight: 700,
                    color: "var(--primary-900)",
                  }}
                >
                  {selectedService.name}
                </h3>
                <p style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                  Duración: {selectedService.duration} · Modalidad:{" "}
                  {selectedService.modalities.join(" / ")}
                </p>
              </div>
              <button
                onClick={() => setCurrentStep(1)}
                className="btn-secondary"
                style={{ padding: "6px 14px", fontSize: "0.82rem" }}
              >
                Cambiar Servicio
              </button>
            </div>

            {bookingError && (
              <p role="alert" style={{ color: "#dc2626", fontWeight: 600, marginBottom: "16px" }}>
                {bookingError}
              </p>
            )}

            {/* Calendar & Time Slots Grid */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1.1fr 1fr",
                gap: "28px",
              }}
              className="calendar-grid"
            >
              {/* Calendar Column */}
              <div
                className="glass-panel"
                style={{
                  borderRadius: "var(--radius-lg)",
                  padding: "24px",
                }}
              >
                {/* Month navigation */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: "20px",
                  }}
                >
                  <h3
                    style={{
                      fontSize: "1.2rem",
                      fontWeight: 700,
                      color: "var(--primary-900)",
                    }}
                  >
                    {monthNames[calendarMonth.getMonth()]}{" "}
                    {calendarMonth.getFullYear()}
                  </h3>
                  <div style={{ display: "flex", gap: "6px" }}>
                    <button
                      onClick={handlePrevMonth}
                      style={{
                        padding: "6px",
                        borderRadius: "var(--radius-sm)",
                        border: "1px solid var(--border-medium)",
                        backgroundColor: "#ffffff",
                        color: "var(--primary-800)",
                      }}
                      aria-label="Mes anterior"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <button
                      onClick={handleNextMonth}
                      style={{
                        padding: "6px",
                        borderRadius: "var(--radius-sm)",
                        border: "1px solid var(--border-medium)",
                        backgroundColor: "#ffffff",
                        color: "var(--primary-800)",
                      }}
                      aria-label="Mes siguiente"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </div>

                {/* Weekday headers */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(7, 1fr)",
                    textAlign: "center",
                    marginBottom: "10px",
                    fontWeight: 600,
                    fontSize: "0.78rem",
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

                {/* Days matrix */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(7, 1fr)",
                    gap: "6px",
                  }}
                >
                  {calendarDays.map((item, idx) => {
                    if (!item) {
                      return <div key={`empty-${idx}`} />;
                    }

                    const isSelected = selectedDate === item.dateStr;

                    return (
                      <button
                        key={item.dateStr}
                        disabled={item.isDisabled}
                        onClick={() => {
                          setSelectedDate(item.dateStr);
                          setSelectedTime(""); // Reset time when date changes
                        }}
                        style={{
                          aspectRatio: "1",
                          borderRadius: "var(--radius-sm)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: "0.88rem",
                          fontWeight: isSelected ? 800 : 500,
                          backgroundColor: isSelected
                            ? "var(--primary-300)"
                            : item.isDisabled
                            ? "rgba(0,0,0,0.02)"
                            : "#ffffff",
                          color: isSelected
                            ? "var(--text-dark)"
                            : item.isDisabled
                            ? "#cbd5e1"
                            : "var(--text-dark)",
                          border: isSelected
                            ? "2px solid var(--primary-400)"
                            : item.isDisabled
                            ? "1px dashed rgba(0,0,0,0.06)"
                            : "1px solid var(--border-light)",
                          cursor: item.isDisabled ? "not-allowed" : "pointer",
                          boxShadow: isSelected
                            ? "0 4px 10px rgba(240, 176, 197, 0.25)"
                            : "none",
                          transition: "all var(--tr-fast)",
                        }}
                      >
                        {item.dayNumber}
                      </button>
                    );
                  })}
                </div>

                <p
                  style={{
                    fontSize: "0.78rem",
                    color: "var(--text-light)",
                    marginTop: "16px",
                    textAlign: "center",
                  }}
                >
                  * Horarios de atención: Lunes a Viernes. Sábados y Domingos
                  cerrado.
                </p>
              </div>

              {/* Time Slots Column */}
              <div
                className="glass-panel"
                style={{
                  borderRadius: "var(--radius-lg)",
                  padding: "24px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <div>
                  <h3
                    style={{
                      fontSize: "1.15rem",
                      fontWeight: 700,
                      color: "var(--primary-900)",
                      marginBottom: "6px",
                    }}
                  >
                    Horarios Disponibles
                  </h3>

                  {selectedDate ? (
                    <p
                      style={{
                        fontSize: "0.85rem",
                        color: "var(--primary-700)",
                        fontWeight: 600,
                        marginBottom: "18px",
                      }}
                    >
                      Para el día:{" "}
                      {new Date(selectedDate + "T12:00:00").toLocaleDateString(
                        "es-AR",
                        {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                        }
                      )}
                    </p>
                  ) : (
                    <p
                      style={{
                        fontSize: "0.85rem",
                        color: "var(--text-muted)",
                        marginBottom: "18px",
                      }}
                    >
                      👈 Seleccioná un día hábil en el calendario para ver los
                      horarios.
                    </p>
                  )}

                  {selectedDate ? (
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fill, minmax(88px, 1fr))",
                        gap: "10px",
                        maxHeight: "320px",
                        overflowY: "auto",
                        paddingRight: "4px",
                      }}
                    >
                      {AVAILABLE_SLOTS.map((slot) => {
                        const isBooked =
                          bookedSlotsForSelectedDate.includes(slot);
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
                              padding: "10px 6px",
                              borderRadius: "var(--radius-sm)",
                              fontSize: "0.88rem",
                              fontWeight: 700,
                              textAlign: "center",
                              backgroundColor: isSelected
                                ? "var(--primary-300)"
                                : isBooked
                                ? "#f1f5f9"
                                : "#ffffff",
                              color: isSelected
                                ? "var(--text-dark)"
                                : isBooked
                                ? "#94a3b8"
                                : "var(--primary-900)",
                              border: isSelected
                                ? "2px solid var(--primary-300)"
                                : isBooked
                                ? "1px dashed #cbd5e1"
                                : "1.5px solid var(--primary-200)",
                              cursor: isBooked ? "not-allowed" : "pointer",
                              boxShadow: isSelected
                                ? "0 4px 10px rgba(240, 176, 197, 0.2)"
                                : "none",
                              transition: "all var(--tr-fast)",
                              position: "relative",
                            }}
                          >
                            <span>{slot} hs</span>
                            {isBooked && (
                              <span
                                style={{
                                  display: "block",
                                  fontSize: "0.62rem",
                                  fontWeight: 600,
                                  color: "#dc2626",
                                  marginTop: "2px",
                                }}
                              >
                                Ocupado
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div
                      style={{
                        padding: "40px 20px",
                        textAlign: "center",
                        backgroundColor: "var(--bg-subtle)",
                        borderRadius: "var(--radius-md)",
                        color: "var(--text-light)",
                      }}
                    >
                      <Clock size={32} style={{ margin: "0 auto 10px auto" }} />
                      <p style={{ fontSize: "0.9rem" }}>
                        Seleccioná una fecha en el calendario
                      </p>
                    </div>
                  )}
                </div>

                {/* Next Step Button */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginTop: "24px",
                    gap: "12px",
                  }}
                >
                  <button
                    onClick={() => setCurrentStep(1)}
                    className="btn-secondary"
                    style={{ padding: "10px 18px", fontSize: "0.9rem" }}
                  >
                    Volver
                  </button>

                  <button
                    disabled={!selectedDate || !selectedTime}
                    onClick={() => setCurrentStep(3)}
                    className="btn-primary"
                    style={{
                      padding: "10px 22px",
                      fontSize: "0.9rem",
                      opacity: !selectedDate || !selectedTime ? 0.5 : 1,
                      cursor:
                        !selectedDate || !selectedTime
                          ? "not-allowed"
                          : "pointer",
                    }}
                  >
                    <span>Continuar a tus Datos</span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: PATIENT DATA FORM */}
        {currentStep === 3 && selectedService && (
          <div className="animate-fade-in" style={{ maxWidth: "680px", margin: "0 auto" }}>
            {/* Appointment Recap Mini Card */}
            <div
              className="glass-panel"
              style={{
                borderRadius: "var(--radius-lg)",
                padding: "16px 20px",
                marginBottom: "24px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "10px",
                backgroundColor: "var(--primary-50)",
                border: "1px solid var(--primary-200)",
              }}
            >
              <div>
                <p
                  style={{
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    color: "var(--primary-700)",
                    textTransform: "uppercase",
                  }}
                >
                  Turno a Reservar:
                </p>
                <p
                  style={{
                    fontSize: "1rem",
                    fontWeight: 800,
                    color: "var(--primary-900)",
                  }}
                >
                  {selectedService.name}
                </p>
                <p
                  style={{
                    fontSize: "0.85rem",
                    color: "var(--text-muted)",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <CalendarIcon size={14} />
                  {selectedDate} a las {selectedTime} hs
                </p>
              </div>

              <button
                onClick={() => setCurrentStep(2)}
                className="btn-secondary"
                style={{ padding: "6px 12px", fontSize: "0.8rem" }}
              >
                Cambiar Fecha
              </button>
            </div>

            {/* Form */}
            <form
              onSubmit={handleConfirmBooking}
              className="glass-panel"
              style={{
                borderRadius: "var(--radius-lg)",
                padding: "32px",
                boxShadow: "var(--shadow-md)",
              }}
            >
              <h3
                style={{
                  fontSize: "1.3rem",
                  fontWeight: 800,
                  color: "var(--primary-950)",
                  marginBottom: "6px",
                }}
              >
                Completá tus Datos
              </h3>
              <p
                style={{
                  fontSize: "0.88rem",
                  color: "var(--text-muted)",
                  marginBottom: "24px",
                }}
              >
                Ingresá tus datos de contacto para coordinar la consulta y
                recibir el recordatorio.
              </p>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "18px",
                  marginBottom: "18px",
                }}
                className="form-grid"
              >
                {/* Full Name */}
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "0.82rem",
                      fontWeight: 700,
                      color: "var(--text-body)",
                      marginBottom: "6px",
                    }}
                  >
                    Nombre y Apellido *
                  </label>
                  <div style={{ position: "relative" }}>
                    <User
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
                      placeholder="Ej. Juan Pérez"
                      value={formData.fullName}
                      onChange={(e) =>
                        setFormData({ ...formData, fullName: e.target.value })
                      }
                      style={{
                        width: "100%",
                        padding: "11px 12px 11px 38px",
                        borderRadius: "var(--radius-sm)",
                        border: formErrors.fullName
                          ? "1.5px solid #dc2626"
                          : "1.5px solid var(--border-medium)",
                        fontSize: "0.9rem",
                        backgroundColor: "#ffffff",
                      }}
                    />
                  </div>
                  {formErrors.fullName && (
                    <span
                      style={{
                        fontSize: "0.72rem",
                        color: "#dc2626",
                        marginTop: "4px",
                        display: "block",
                      }}
                    >
                      {formErrors.fullName}
                    </span>
                  )}
                </div>

                {/* DNI / Pasaporte */}
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "0.82rem",
                      fontWeight: 700,
                      color: "var(--text-body)",
                      marginBottom: "6px",
                    }}
                  >
                    DNI o Pasaporte *
                  </label>
                  <div style={{ position: "relative" }}>
                    <FileText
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
                      placeholder="Ej. 40.123.456"
                      value={formData.idNumber}
                      onChange={(e) =>
                        setFormData({ ...formData, idNumber: e.target.value })
                      }
                      style={{
                        width: "100%",
                        padding: "11px 12px 11px 38px",
                        borderRadius: "var(--radius-sm)",
                        border: formErrors.idNumber
                          ? "1.5px solid #dc2626"
                          : "1.5px solid var(--border-medium)",
                        fontSize: "0.9rem",
                        backgroundColor: "#ffffff",
                      }}
                    />
                  </div>
                  {formErrors.idNumber && (
                    <span
                      style={{
                        fontSize: "0.72rem",
                        color: "#dc2626",
                        marginTop: "4px",
                        display: "block",
                      }}
                    >
                      {formErrors.idNumber}
                    </span>
                  )}
                </div>

                {/* WhatsApp */}
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "0.82rem",
                      fontWeight: 700,
                      color: "var(--text-body)",
                      marginBottom: "6px",
                    }}
                  >
                    Teléfono / WhatsApp *
                  </label>
                  <div style={{ position: "relative" }}>
                    <Phone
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
                      type="tel"
                      placeholder="Ej. +54 9 291 1234567"
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData({ ...formData, phone: e.target.value })
                      }
                      style={{
                        width: "100%",
                        padding: "11px 12px 11px 38px",
                        borderRadius: "var(--radius-sm)",
                        border: formErrors.phone
                          ? "1.5px solid #dc2626"
                          : "1.5px solid var(--border-medium)",
                        fontSize: "0.9rem",
                        backgroundColor: "#ffffff",
                      }}
                    />
                  </div>
                  {formErrors.phone && (
                    <span
                      style={{
                        fontSize: "0.72rem",
                        color: "#dc2626",
                        marginTop: "4px",
                        display: "block",
                      }}
                    >
                      {formErrors.phone}
                    </span>
                  )}
                  <span
                    style={{
                      fontSize: "0.73rem",
                      color: "var(--text-muted)",
                      marginTop: "4px",
                      display: "block",
                    }}
                  >
                    📲 Virginia usará este WhatsApp para enviarte tu plan alimentario y seguimiento.
                  </span>
                </div>

                {/* Email */}
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "0.82rem",
                      fontWeight: 700,
                      color: "var(--text-body)",
                      marginBottom: "6px",
                    }}
                  >
                    Correo Electrónico *
                  </label>
                  <div style={{ position: "relative" }}>
                    <Mail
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
                      type="email"
                      placeholder="tunombre@ejemplo.com"
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      style={{
                        width: "100%",
                        padding: "11px 12px 11px 38px",
                        borderRadius: "var(--radius-sm)",
                        border: formErrors.email
                          ? "1.5px solid #dc2626"
                          : "1.5px solid var(--border-medium)",
                        fontSize: "0.9rem",
                        backgroundColor: "#ffffff",
                      }}
                    />
                  </div>
                  {formErrors.email && (
                    <span
                      style={{
                        fontSize: "0.72rem",
                        color: "#dc2626",
                        marginTop: "4px",
                        display: "block",
                      }}
                    >
                      {formErrors.email}
                    </span>
                  )}
                </div>
              </div>

              {/* Sport / Goal */}
              <div style={{ marginBottom: "18px" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "0.82rem",
                    fontWeight: 700,
                    color: "var(--text-body)",
                    marginBottom: "6px",
                  }}
                >
                  Deporte / Disciplina y Objetivo Principal
                </label>
                <select
                  value={formData.sportOrGoal}
                  onChange={(e) =>
                    setFormData({ ...formData, sportOrGoal: e.target.value })
                  }
                  style={{
                    width: "100%",
                    padding: "11px 14px",
                    borderRadius: "var(--radius-sm)",
                    border: "1.5px solid var(--border-medium)",
                    fontSize: "0.9rem",
                    backgroundColor: "#ffffff",
                  }}
                >
                  <option value="Rendimiento deportivo general">
                    Rendimiento Deportivo General
                  </option>
                  <option value="Running / Maratón / Trail">
                    Running / Maratón / Trail
                  </option>
                  <option value="Gimnasio / Hipertrofia (Masa muscular)">
                    Gimnasio / Hipertrofia (Masa muscular)
                  </option>
                  <option value="Crossfit / Funcional">
                    Crossfit / Entrenamiento Funcional
                  </option>
                  <option value="Fútbol / Básquet / Rugby">
                    Deportes de equipo (Fútbol, Básquet, Rugby, etc.)
                  </option>
                  <option value="Descenso de masa grasa">
                    Descenso de masa grasa saludable
                  </option>
                  <option value="Reeducación alimentaria y salud">
                    Reeducación alimentaria y hábitos de salud
                  </option>
                  <option value="Otro">Otro (especificar en notas)</option>
                </select>
              </div>

              {/* Extra Notes */}
              <div style={{ marginBottom: "26px" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "0.82rem",
                    fontWeight: 700,
                    color: "var(--text-body)",
                    marginBottom: "6px",
                  }}
                >
                  Observaciones o dudas previas (opcional)
                </label>
                <textarea
                  rows={3}
                  placeholder="¿Alguna alergia, suplemento actual o información que quieras anticipar?"
                  value={formData.notes}
                  onChange={(e) =>
                    setFormData({ ...formData, notes: e.target.value })
                  }
                  style={{
                    width: "100%",
                    padding: "12px",
                    borderRadius: "var(--radius-sm)",
                    border: "1.5px solid var(--border-medium)",
                    fontSize: "0.9rem",
                    backgroundColor: "#ffffff",
                    resize: "vertical",
                  }}
                />
              </div>

              {bookingError && (
                <p role="alert" style={{ color: "#dc2626", fontWeight: 600, marginBottom: "16px" }}>
                  {bookingError}
                </p>
              )}

              {/* Form Buttons */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "14px",
                }}
              >
                <button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  className="btn-secondary"
                  style={{ padding: "12px 20px" }}
                >
                  Volver a Horarios
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-primary"
                  style={{
                    padding: "12px 28px",
                    fontSize: "1rem",
                    opacity: isSubmitting ? 0.8 : 1,
                    cursor: isSubmitting ? "not-allowed" : "pointer",
                  }}
                >
                  {isSubmitting ? (
                    <>
                      <span>Enviando confirmación...</span>
                      <RotateCcw size={18} className="animate-spin" />
                    </>
                  ) : (
                    <>
                      <span>Confirmar Reserva</span>
                      <Check size={18} />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* STEP 4: CONFIRMATION & TICKET */}
        {currentStep === 4 && createdAppointment && (
          <div
            className="animate-fade-in"
            style={{ maxWidth: "600px", margin: "0 auto" }}
          >
            {/* Ticket Card */}
            <div
              className="glass-panel"
              style={{
                borderRadius: "var(--radius-xl)",
                padding: "36px",
                textAlign: "center",
                position: "relative",
                border: "2px solid var(--primary-300)",
                boxShadow: "var(--shadow-lg)",
                backgroundColor: "#ffffff",
              }}
            >
              {/* Top Success Badge */}
              <div
                style={{
                  width: "68px",
                  height: "68px",
                  borderRadius: "50%",
                  backgroundColor: "var(--primary-100)",
                  color: "var(--primary-800)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 16px auto",
                  boxShadow: "0 0 20px rgba(240, 176, 197, 0.3)",
                }}
              >
                <Check size={36} strokeWidth={3} />
              </div>

              <span className="badge-deporte" style={{ marginBottom: "10px" }}>
                ✓ Turno Confirmado con Éxito
              </span>

              <h3
                style={{
                  fontSize: "1.8rem",
                  fontWeight: 800,
                  color: "var(--primary-950)",
                  marginBottom: "6px",
                }}
              >
                ¡Listo, {createdAppointment.patient.fullName}!
              </h3>

              <p
                style={{
                  fontSize: "0.92rem",
                  color: "var(--text-muted)",
                  marginBottom: "20px",
                }}
              >
                Tu horario ya quedó confirmado en la agenda.
              </p>

              {/* Email Sent Notice Box */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  padding: "14px 18px",
                  backgroundColor: "var(--primary-50)",
                  border: "1.5px solid var(--primary-200)",
                  borderRadius: "var(--radius-md)",
                  marginBottom: "24px",
                  textAlign: "left",
                }}
              >
                <div
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "50%",
                    backgroundColor: "var(--primary-200)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <Mail size={18} color="var(--primary-850)" />
                </div>
                <div style={{ fontSize: "0.85rem", color: "var(--primary-950)", lineHeight: 1.45 }}>
                  <strong>
                    {emailNotice === "error"
                      ? "No pudimos mandarte el comprobante por mail"
                      : `Copia enviada a ${createdAppointment.patient.email}`}
                  </strong>
                  <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "2px" }}>
                    {emailNotice === "error"
                      ? "Tu turno quedó guardado igual. Guardá esta pantalla."
                      : emailNotice === "simulado"
                      ? "Modo de prueba activo: comprobante y notificación generados."
                      : "Comprobante con detalles e indicaciones previas enviado a tu bandeja."}
                  </div>
                </div>
              </div>

              {/* Ticket Details Box */}
              <div
                style={{
                  backgroundColor: "var(--bg-subtle)",
                  borderRadius: "var(--radius-md)",
                  padding: "20px",
                  textAlign: "left",
                  marginBottom: "26px",
                  border: "1px dashed var(--primary-300)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    borderBottom: "1px solid rgba(0,0,0,0.06)",
                    paddingBottom: "12px",
                    marginBottom: "12px",
                  }}
                >
                  <span
                    style={{
                      fontSize: "0.78rem",
                      fontWeight: 700,
                      color: "var(--text-light)",
                      textTransform: "uppercase",
                    }}
                  >
                    Código de Turno:
                  </span>
                  <span
                    style={{
                      fontWeight: 800,
                      color: "var(--primary-800)",
                      fontSize: "0.95rem",
                    }}
                  >
                    #{createdAppointment.id}
                  </span>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "12px",
                    fontSize: "0.88rem",
                  }}
                >
                  <div>
                    <span
                      style={{
                        display: "block",
                        fontSize: "0.72rem",
                        color: "var(--text-light)",
                        fontWeight: 600,
                      }}
                    >
                      Servicio:
                    </span>
                    <strong style={{ color: "var(--text-dark)" }}>
                      {createdAppointment.serviceName}
                    </strong>
                  </div>

                  <div>
                    <span
                      style={{
                        display: "block",
                        fontSize: "0.72rem",
                        color: "var(--text-light)",
                        fontWeight: 600,
                      }}
                    >
                      Modalidad:
                    </span>
                    <strong
                      style={{
                        color:
                          createdAppointment.modality === "presencial"
                            ? "var(--primary-800)"
                            : "#2563EB",
                        textTransform: "capitalize",
                      }}
                    >
                      {createdAppointment.modality === "presencial"
                        ? "📍 Presencial (Bahía Blanca)"
                        : "💻 Online (Videollamada)"}
                    </strong>
                  </div>

                  <div>
                    <span
                      style={{
                        display: "block",
                        fontSize: "0.72rem",
                        color: "var(--text-light)",
                        fontWeight: 600,
                      }}
                    >
                      Fecha:
                    </span>
                    <strong style={{ color: "var(--text-dark)" }}>
                      {createdAppointment.date}
                    </strong>
                  </div>

                  <div>
                    <span
                      style={{
                        display: "block",
                        fontSize: "0.72rem",
                        color: "var(--text-light)",
                        fontWeight: 600,
                      }}
                    >
                      Horario:
                    </span>
                    <strong style={{ color: "var(--primary-700)" }}>
                      {createdAppointment.time} hs
                    </strong>
                  </div>
                </div>

                {createdAppointment.modality === "presencial" && (
                  <div
                    style={{
                      marginTop: "14px",
                      paddingTop: "12px",
                      borderTop: "1px solid rgba(0,0,0,0.06)",
                      fontSize: "0.82rem",
                      color: "var(--text-muted)",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <MapPin size={14} color="var(--primary-700)" />
                    {NUTRITIONIST_INFO.address}
                  </div>
                )}
              </div>

              {/* WhatsApp Plan Delivery Info Box */}
              <div
                style={{
                  backgroundColor: "#eef8fd",
                  border: "1.5px solid #a9dcf4",
                  borderRadius: "var(--radius-md)",
                  padding: "16px 18px",
                  marginBottom: "22px",
                  textAlign: "left",
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "12px",
                }}
              >
                <div
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "50%",
                    backgroundColor: "#d6eefa",
                    color: "#2a8fc4",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    marginTop: "2px",
                  }}
                >
                  <Phone size={18} />
                </div>
                <div>
                  <strong
                    style={{
                      display: "block",
                      color: "#134a66",
                      fontSize: "0.92rem",
                      marginBottom: "3px",
                    }}
                  >
                    Envío de tu Plan por WhatsApp
                  </strong>
                  <p
                    style={{
                      margin: 0,
                      color: "#1f6688",
                      fontSize: "0.82rem",
                      lineHeight: 1.5,
                    }}
                  >
                    Virginia se comunicará a tu número{" "}
                    <strong>{createdAppointment.patient.phone}</strong> para
                    enviarte tu plan alimentario personalizado y coordinar el
                    seguimiento.
                  </p>
                </div>
              </div>

              {/* Main Actions: Calendar & ICS */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                  marginBottom: "20px",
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
                  <span>Agregar a Google Calendar (Con Recordatorio)</span>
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
                  <span>Descargar Comprobante (.ics)</span>
                </button>
              </div>

              {/* Optional WhatsApp chat for queries */}
              <div style={{ marginBottom: "20px" }}>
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
                  }}
                >
                  <Send size={13} />
                  <span>¿Tenés dudas previas? Chatear con Virginia por WhatsApp</span>
                </a>
              </div>

              {/* Reset button */}
              <button
                onClick={handleResetBooking}
                style={{
                  fontSize: "0.85rem",
                  color: "var(--text-light)",
                  display: "inline-flex",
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
        @media (max-width: 820px) {
          .calendar-grid {
            grid-template-columns: 1fr !important;
          }
          .form-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  );
}
