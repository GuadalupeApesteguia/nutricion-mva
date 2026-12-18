"use client";

import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import confetti from "canvas-confetti";
import RevealTitle from "@/components/RevealTitle";
import { Service, Modality, PatientData, Appointment } from "@/types/booking";
import { SERVICES, PRACTICE_LOCATIONS } from "@/data/services";
import { BUSINESS } from "@/config/business";
import { CONSENT_TEXT, CONSENT_TEXT_MINOR, bookingInfoNotice } from "@/config/legal";
import TextWithLink from "@/components/TextWithLink";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  buildWhatsAppLink,
  createGoogleCalendarUrl,
  downloadIcsFile,
} from "@/utils/storage";
import {
  BLOCK_REASON_LABEL,
  addDays,
  getAvailableSlots,
  nowInArgentina,
  venueFor,
  weekdayOf,
  type BusySlot,
} from "@/lib/availability";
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

const MONTH_NAMES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];
const WEEKDAY_NAMES = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

/** "lunes 21 de diciembre de 2026" (para lectores de pantalla y para el resumen). */
function longDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  return `${WEEKDAY_NAMES[weekdayOf(dateStr)]} ${d} de ${MONTH_NAMES[m - 1].toLowerCase()} de ${y}`;
}

const pad = (n: number) => String(n).padStart(2, "0");
const DEFAULT_GOAL = "Rendimiento deportivo general";

const EMPTY_FORM: PatientData = {
  fullName: "",
  phone: "",
  email: "",
  idNumber: "",
  sportOrGoal: DEFAULT_GOAL,
  notes: "",
  isMinor: false,
  guardianName: "",
  guardianDni: "",
};

// Cloudflare Turnstile (se carga solo si hay clave configurada)
interface TurnstileApi {
  render: (
    el: HTMLElement,
    options: {
      sitekey: string;
      language?: string;
      callback: (token: string) => void;
      "expired-callback": () => void;
      "error-callback": () => void;
    }
  ) => string;
  reset: (id?: string) => void;
  remove: (id: string) => void;
}
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

/** Aviso informativo bajo el formulario; "Política de privacidad" es un enlace. REVISIÓN LEGAL (ver config/legal.ts). */
function InfoNotice() {
  const text = bookingInfoNotice();
  const label = "Política de privacidad";
  const at = text.lastIndexOf(label);
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <a href="/privacidad" target="_blank" rel="noopener" style={{ color: "var(--primary-800)", fontWeight: 700, textDecoration: "underline" }}>
        {label}
      </a>
      {text.slice(at + label.length)}
    </>
  );
}

export default function TurneroOnline({ turnstileSiteKey = null }: { turnstileSiteKey?: string | null }) {
  // 1: servicio · 2: día y horario · 3: tus datos · 4: confirmación
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);

  // Filters & selections
  const [modalityFilter, setModalityFilter] = useState<Modality | "all">("presencial");
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedTime, setSelectedTime] = useState<string>("");

  // Patient form state
  const [formData, setFormData] = useState<PatientData>(EMPTY_FORM);
  const [consent, setConsent] = useState(false);

  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});
  const [createdAppointment, setCreatedAppointment] =
    useState<Appointment | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [emailNotice, setEmailNotice] = useState<"enviado" | "simulado" | "error" | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);

  // Si la persona ya inició sesión con Google, su correo queda como predeterminado: así el turno
  // aparece después en "Mi espacio". Se puede cambiar; si ya escribió otro, no se pisa.
  const [emailFromSession, setEmailFromSession] = useState(false);
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    createClient()
      .auth.getUser()
      .then(({ data }) => {
        const email = data.user?.email?.toLowerCase();
        if (!active || !email) return;
        setFormData((prev) => (prev.email ? prev : { ...prev, email }));
        setEmailFromSession(true);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Hora actual: se refresca cada minuto para que los horarios de hoy que pasan desaparezcan solos.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);

  // Horarios ya reservados por cualquier paciente y días sin atención. Si no se pueden consultar,
  // igual el servidor y la base rechazan un turno repetido al confirmar.
  const [busySlots, setBusySlots] = useState<BusySlot[]>([]);
  const [blockedDates, setBlockedDates] = useState<string[]>([]);
  const loadBusySlots = useCallback(async () => {
    try {
      const res = await fetch("/api/appointments");
      if (res.ok) {
        const data = await res.json();
        setBusySlots(data.busy ?? []);
        setBlockedDates((data.blocked ?? []).map((b: { date: string }) => b.date));
      }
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

  // La modalidad que eligió el paciente, si el servicio la ofrece
  const modality: Modality | null = selectedService
    ? (selectedService.modalities.find((m) => m === modalityFilter) ?? selectedService.modalities[0])
    : null;

  // ---- Calendario
  const [calendarMonth, setCalendarMonth] = useState<Date>(() => {
    const today = nowInArgentina(new Date()).date;
    return new Date(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1, 1);
  });
  const monthKey = `${calendarMonth.getFullYear()}-${pad(calendarMonth.getMonth() + 1)}`;
  const isCurrentMonth = monthKey === nowInArgentina(now).date.slice(0, 7);

  const handlePrevMonth = () => {
    if (isCurrentMonth) return;
    setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1));
  };
  const handleNextMonth = () => {
    setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1));
  };

  // Cada día con su motivo si no se puede reservar (la misma lógica que valida el servidor)
  const calendarDays = useMemo(() => {
    if (!selectedService || !modality) return [];
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 = Domingo
    const startingDay = firstDayIndex === 0 ? 6 : firstDayIndex - 1; // Lunes = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const ctx = { now, busy: busySlots, blockedDates };

    const days: ({ dayNumber: number; dateStr: string; reason: string | null } | null)[] = [];
    for (let i = 0; i < startingDay; i++) days.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${pad(month + 1)}-${pad(d)}`;
      const day = getAvailableSlots(dateStr, selectedService.id, modality, ctx);
      let reason: string | null = null;
      if (day.blocked) reason = BLOCK_REASON_LABEL[day.blocked];
      else if (day.slots.length === 0) reason = "Sin horarios disponibles";
      else if (day.slots.every((s) => s.status === "ocupado")) reason = "Completo";
      days.push({ dayNumber: d, dateStr, reason });
    }
    return days;
  }, [calendarMonth, selectedService, modality, now, busySlots, blockedDates]);

  // Horarios del día elegido y dónde se atiende ese día
  const daySlots = useMemo(() => {
    if (!selectedDate || !selectedService || !modality) return null;
    return getAvailableSlots(selectedDate, selectedService.id, modality, { now, busy: busySlots, blockedDates });
  }, [selectedDate, selectedService, modality, now, busySlots, blockedDates]);
  const venue = selectedDate && modality ? venueFor(selectedDate, modality) : null;

  // Navegación con flechas dentro del calendario (un solo día con tabindex=0)
  const dayRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [focusDate, setFocusDate] = useState("");
  const pendingFocus = useRef(false);
  const tabStop = useMemo(() => {
    const real = calendarDays.filter((d): d is NonNullable<typeof d> => d !== null);
    if (real.some((d) => d.dateStr === focusDate)) return focusDate;
    if (real.some((d) => d.dateStr === selectedDate)) return selectedDate;
    return real.find((d) => d.reason === null)?.dateStr ?? real[0]?.dateStr ?? "";
  }, [calendarDays, focusDate, selectedDate]);

  useEffect(() => {
    if (pendingFocus.current) {
      dayRefs.current[focusDate]?.focus();
      pendingFocus.current = false;
    }
  }, [focusDate, calendarMonth]);

  const onGridKeyDown = (e: React.KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (step === undefined || !tabStop) return;
    e.preventDefault();
    const target = addDays(tabStop, step);
    if (target.slice(0, 7) !== monthKey) {
      const [y, m] = target.split("-").map(Number);
      setCalendarMonth(new Date(y, m - 1, 1));
    }
    pendingFocus.current = true;
    setFocusDate(target);
  };

  // ---- Captcha (Cloudflare Turnstile)
  const turnstileBox = useRef<HTMLDivElement>(null);
  const turnstileWidget = useRef<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileFailed, setTurnstileFailed] = useState(false);
  useEffect(() => {
    if (currentStep !== 3 || !turnstileSiteKey) return;
    let cancelled = false;
    const mount = () => {
      if (cancelled || !turnstileBox.current || !window.turnstile || turnstileWidget.current) return;
      turnstileWidget.current = window.turnstile.render(turnstileBox.current, {
        sitekey: turnstileSiteKey,
        language: "es",
        callback: (token) => setTurnstileToken(token),
        "expired-callback": () => setTurnstileToken(""),
        "error-callback": () => {
          setTurnstileToken("");
          setTurnstileFailed(true);
        },
      });
    };

    let script = document.getElementById("turnstile-script") as HTMLScriptElement | null;
    if (window.turnstile) {
      mount();
    } else {
      if (!script) {
        script = document.createElement("script");
        script.id = "turnstile-script";
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.onerror = () => setTurnstileFailed(true);
        document.head.appendChild(script);
      }
      script.addEventListener("load", mount);
    }
    return () => {
      cancelled = true;
      script?.removeEventListener("load", mount);
      if (turnstileWidget.current && window.turnstile) window.turnstile.remove(turnstileWidget.current);
      turnstileWidget.current = null;
      setTurnstileToken("");
    };
  }, [currentStep, turnstileSiteKey]);

  const resetTurnstile = () => {
    if (turnstileWidget.current && window.turnstile) window.turnstile.reset(turnstileWidget.current);
    setTurnstileToken("");
  };

  // Validate form
  const validateForm = () => {
    const errors: { [key: string]: string } = {};
    if (!formData.fullName.trim()) errors.fullName = "El nombre es obligatorio.";
    if (BUSINESS.dniRequired && !formData.idNumber.trim())
      errors.idNumber = "Ingresá tu DNI o pasaporte.";
    if (!formData.phone.trim())
      errors.phone = "El número de WhatsApp es necesario para contactarte.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim()))
      errors.email = "Ingresá un correo electrónico válido.";
    if (formData.isMinor) {
      if (!formData.guardianName?.trim()) errors.guardianName = "Completá el nombre del adulto responsable.";
      if (!formData.guardianDni?.trim()) errors.guardianDni = "Completá el DNI del adulto responsable.";
    }
    if (!consent) errors.consent = "Para reservar tenés que aceptar la Política de privacidad.";
    setFormErrors(errors);
    const first = Object.keys(errors)[0];
    if (first) document.getElementById(`field-${first}`)?.focus();
    return !first;
  };

  const handleSelectService = (service: Service) => {
    if (selectedService?.id !== service.id) {
      setSelectedDate("");
      setSelectedTime("");
    }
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
    if (!selectedService || !modality || !selectedDate || !selectedTime) {
      setBookingError("Elegí un servicio, un día y un horario antes de confirmar.");
      return;
    }
    if (!validateForm() || isSubmitting) return;

    setIsSubmitting(true);
    setBookingError(null);

    const patient: PatientData = formData.isMinor
      ? formData
      : { ...formData, isMinor: false, guardianName: undefined, guardianDni: undefined };

    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: selectedService.id,
          modality,
          date: selectedDate,
          time: selectedTime,
          patient,
          consent,
          turnstileToken,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 409) {
        // Otro paciente reservó ese horario mientras se completaban los datos
        setBookingError(data.error);
        setSelectedTime("");
        setCurrentStep(2);
        await loadBusySlots();
        return;
      }
      if (!res.ok) {
        setBookingError(data.error ?? "No pudimos guardar tu turno. Probá de nuevo.");
        resetTurnstile();
        return;
      }

      setCreatedAppointment(data.appointment);
      setEmailNotice(data.email);
      setCurrentStep(4);
      void loadBusySlots();
    } catch (err) {
      console.error("Error al reservar:", err);
      setBookingError("No pudimos guardar tu turno. Revisá tu conexión y probá de nuevo.");
      resetTurnstile();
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
    setFormData(EMPTY_FORM);
    setConsent(false);
    setFormErrors({});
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
  const errorStyle: React.CSSProperties = { fontSize: "0.76rem", color: "#b91c1c", display: "block", marginTop: "4px" };
  const hintStyle: React.CSSProperties = { fontSize: "0.74rem", color: "var(--text-muted)", display: "block", marginTop: "4px" };

  /** Atributos de accesibilidad de un campo con posible error. */
  const fieldA11y = (name: string, hint?: boolean) => ({
    id: `field-${name}`,
    name,
    "aria-invalid": formErrors[name] ? (true as const) : undefined,
    "aria-describedby":
      [formErrors[name] ? `error-${name}` : "", hint ? `hint-${name}` : ""].filter(Boolean).join(" ") || undefined,
  });
  const fieldError = (name: string) =>
    formErrors[name] ? (
      <span id={`error-${name}`} role="alert" style={errorStyle}>
        {formErrors[name]}
      </span>
    ) : null;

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
                  onClick={() => {
                    setModalityFilter(pill.id);
                    setSelectedDate("");
                    setSelectedTime("");
                  }}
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
        {currentStep === 2 && selectedService && modality && (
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
                type="button"
                onClick={() => setCurrentStep(1)}
                style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--primary-700)", textDecoration: "underline", minHeight: "44px", padding: "0 4px" }}
              >
                Cambiar servicio
              </button>
            </div>

            <p className="turnero-step-label" id="turnero-day-label">Día</p>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "18px",
              }}
            >
              <h3 aria-live="polite" style={{ fontSize: "1.1rem", fontWeight: 600, color: "var(--primary-900)" }}>
                {MONTH_NAMES[calendarMonth.getMonth()]} {calendarMonth.getFullYear()}
              </h3>
              <div style={{ display: "flex", gap: "6px" }}>
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  disabled={isCurrentMonth}
                  style={{
                    padding: "6px",
                    borderRadius: "50%",
                    border: "1px solid var(--border-medium)",
                    backgroundColor: "#ffffff",
                    color: "var(--primary-800)",
                    opacity: isCurrentMonth ? 0.4 : 1,
                    cursor: isCurrentMonth ? "not-allowed" : "pointer",
                  }}
                  aria-label="Mes anterior"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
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
              aria-hidden="true"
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
              role="group"
              aria-labelledby="turnero-day-label"
              onKeyDown={onGridKeyDown}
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
                const isDisabled = item.reason !== null;
                return (
                  <button
                    key={item.dateStr}
                    type="button"
                    ref={(el) => {
                      dayRefs.current[item.dateStr] = el;
                    }}
                    tabIndex={item.dateStr === tabStop ? 0 : -1}
                    aria-label={isDisabled ? `${longDate(item.dateStr)}, no disponible: ${item.reason}` : longDate(item.dateStr)}
                    aria-pressed={isSelected}
                    aria-disabled={isDisabled || undefined}
                    title={item.reason ?? undefined}
                    onClick={() => {
                      setFocusDate(item.dateStr);
                      if (isDisabled) return;
                      setSelectedDate(item.dateStr);
                      setSelectedTime("");
                      setBookingError(null);
                    }}
                    style={{
                      aspectRatio: "1",
                      minHeight: "40px",
                      borderRadius: "var(--radius-sm)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "0.86rem",
                      fontWeight: isSelected ? 700 : 500,
                      backgroundColor: isSelected
                        ? "var(--accent-sage)"
                        : isDisabled
                        ? "rgba(0,0,0,0.02)"
                        : "#ffffff",
                      color: isSelected
                        ? "var(--text-dark)"
                        : isDisabled
                        ? "#94a3b8"
                        : "var(--text-dark)",
                      border: isSelected
                        ? "2px solid var(--accent-sage)"
                        : isDisabled
                        ? "1px dashed rgba(0,0,0,0.06)"
                        : "1px solid var(--border-light)",
                      cursor: isDisabled ? "not-allowed" : "pointer",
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
              {modality === "presencial"
                ? `* Presencial: ${PRACTICE_LOCATIONS.filter((l) => l.weekday !== null)
                    .map((l) => `${l.day.toLowerCase()} en ${l.name}`)
                    .join(", ")}. Los jueves solo hay atención online. No se atiende fines de semana ni feriados.`
                : "* Online: lunes a viernes. No se atiende fines de semana ni feriados."}
            </p>

            <p className="turnero-step-label" id="turnero-time-label">Horario</p>
            {selectedDate && daySlots ? (
              <>
                {venue && (
                  <p style={{ fontSize: "0.84rem", color: "var(--text-muted)", marginBottom: "12px" }}>
                    {venue.online ? "💻" : "📍"} {venue.name}
                    {venue.address ? ` · ${venue.address}` : ""}
                  </p>
                )}
                {daySlots.slots.length > 0 ? (
                  <div
                    role="group"
                    aria-labelledby="turnero-time-label"
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fill, minmax(96px, 1fr))",
                      gap: "8px",
                      marginBottom: "10px",
                    }}
                  >
                    {daySlots.slots.map((slot) => {
                      const isBooked = slot.status === "ocupado";
                      const isSelected = selectedTime === slot.time;
                      return (
                        <button
                          key={slot.time}
                          type="button"
                          aria-pressed={isSelected}
                          aria-disabled={isBooked || undefined}
                          onClick={() => {
                            if (isBooked) return;
                            setSelectedTime(slot.time);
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
                            color: isBooked ? "#8b7e7a" : "var(--text-dark)",
                            border: isSelected
                              ? "2px solid var(--accent-sage)"
                              : "1px solid var(--border-medium)",
                            textDecoration: isBooked ? "line-through" : "none",
                            cursor: isBooked ? "not-allowed" : "pointer",
                          }}
                        >
                          {slot.time} hs
                          {isBooked && <span className="sr-only"> (ocupado)</span>}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p style={{ fontSize: "0.88rem", color: "var(--text-muted)", marginBottom: "10px" }}>
                    No quedan horarios ese día. Elegí otro día, por favor.
                  </p>
                )}
              </>
            ) : (
              <p style={{ fontSize: "0.88rem", color: "var(--text-muted)", marginBottom: "10px" }}>
                👆 Seleccioná un día en el calendario para ver los horarios.
              </p>
            )}
            <p style={{ fontSize: "0.76rem", color: "var(--text-light)", marginBottom: "28px" }}>
              Los horarios tachados ya están ocupados.
            </p>

            <div style={{ display: "flex", gap: "10px" }}>
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className="btn-secondary"
                style={{ padding: "12px 20px", fontSize: "0.9rem" }}
              >
                <ChevronLeft size={16} />
                <span>Volver</span>
              </button>
              <button
                type="button"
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
        {currentStep === 3 && selectedService && modality && (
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
                {longDate(selectedDate)} · {selectedTime} hs
              </p>
              {venue && (
                <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginTop: "2px" }}>
                  {venue.online ? "💻" : "📍"} {venue.name}
                  {venue.address ? ` · ${venue.address}` : ""}
                </p>
              )}
            </div>

            <form
              onSubmit={handleConfirmBooking}
              noValidate
              style={{ display: "flex", flexDirection: "column", gap: "16px" }}
            >
              <div>
                <label
                  htmlFor="field-isMinor"
                  style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "0.86rem", fontWeight: 600, color: "var(--text-body)", cursor: "pointer", minHeight: "44px" }}
                >
                  <input
                    id="field-isMinor"
                    name="isMinor"
                    type="checkbox"
                    checked={formData.isMinor === true}
                    onChange={(e) => setFormData({ ...formData, isMinor: e.target.checked })}
                    style={{ width: "20px", height: "20px", flexShrink: 0, accentColor: "var(--primary-700)" }}
                  />
                  <span>El turno es para una persona menor de 18 años</span>
                </label>
              </div>

              {formData.isMinor && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "16px",
                    padding: "14px 16px",
                    borderRadius: "var(--radius-md)",
                    border: "1px solid var(--primary-200)",
                    backgroundColor: "var(--primary-50)",
                  }}
                >
                  <div>
                    <label htmlFor="field-guardianName" style={labelStyle}>
                      Nombre y apellido del adulto responsable *
                    </label>
                    <input
                      {...fieldA11y("guardianName")}
                      type="text"
                      autoComplete="name"
                      aria-required="true"
                      value={formData.guardianName ?? ""}
                      onChange={(e) => setFormData({ ...formData, guardianName: e.target.value })}
                      style={inputStyle(formErrors.guardianName)}
                    />
                    {fieldError("guardianName")}
                  </div>
                  <div>
                    <label htmlFor="field-guardianDni" style={labelStyle}>
                      DNI del adulto responsable *
                    </label>
                    <input
                      {...fieldA11y("guardianDni")}
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      aria-required="true"
                      value={formData.guardianDni ?? ""}
                      onChange={(e) => setFormData({ ...formData, guardianDni: e.target.value })}
                      style={inputStyle(formErrors.guardianDni)}
                    />
                    {fieldError("guardianDni")}
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="field-fullName" style={labelStyle}>
                  {formData.isMinor ? "Nombre y apellido de la persona menor *" : "Nombre y apellido *"}
                </label>
                <input
                  {...fieldA11y("fullName")}
                  type="text"
                  autoComplete="name"
                  aria-required="true"
                  placeholder="Ej. Juan Pérez"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  style={inputStyle(formErrors.fullName)}
                />
                {fieldError("fullName")}
              </div>

              <div>
                <label htmlFor="field-idNumber" style={labelStyle}>
                  {BUSINESS.dniRequired ? "DNI o pasaporte *" : "DNI o pasaporte (opcional)"}
                </label>
                <input
                  {...fieldA11y("idNumber")}
                  type="text"
                  autoComplete="off"
                  aria-required={BUSINESS.dniRequired ? "true" : undefined}
                  placeholder="Ej. 40.123.456"
                  value={formData.idNumber}
                  onChange={(e) => setFormData({ ...formData, idNumber: e.target.value })}
                  style={inputStyle(formErrors.idNumber)}
                />
                {fieldError("idNumber")}
              </div>

              <div>
                <label htmlFor="field-phone" style={labelStyle}>
                  {formData.isMinor ? "Celular del adulto responsable *" : "Celular *"}
                </label>
                <input
                  {...fieldA11y("phone", true)}
                  type="tel"
                  autoComplete="tel"
                  aria-required="true"
                  placeholder="Ej. +54 9 291 1234567"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  style={inputStyle(formErrors.phone)}
                />
                {fieldError("phone")}
                <span id="hint-phone" style={hintStyle}>
                  📲 Virginia usará este WhatsApp para enviarte tu plan y seguimiento.
                </span>
              </div>

              <div>
                <label htmlFor="field-email" style={labelStyle}>
                  {formData.isMinor ? "Correo electrónico del adulto responsable *" : "Correo electrónico *"}
                </label>
                <input
                  {...fieldA11y("email", true)}
                  type="email"
                  autoComplete="email"
                  aria-required="true"
                  placeholder="tunombre@ejemplo.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  style={inputStyle(formErrors.email)}
                />
                {fieldError("email")}
                <span id="hint-email" style={hintStyle}>
                  {emailFromSession && formData.email
                    ? "✉️ Es el correo de tu sesión de Google: así ves y cancelás tus turnos en «Mi espacio». Podés cambiarlo."
                    : "✉️ Usá el mismo correo de tu cuenta de Google: así ves y cancelás tus turnos en «Mi espacio»."}
                </span>
              </div>

              <div>
                <label htmlFor="field-sportOrGoal" style={labelStyle}>Deporte / objetivo principal</label>
                <select
                  id="field-sportOrGoal"
                  name="sportOrGoal"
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
                <label htmlFor="field-notes" style={labelStyle}>Observaciones (opcional)</label>
                <textarea
                  {...fieldA11y("notes", true)}
                  rows={3}
                  maxLength={1000}
                  placeholder="Algo que quieras contarle a Virginia antes de la consulta (opcional)"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  style={{ ...inputStyle(), resize: "vertical" }}
                />
                <span id="hint-notes" style={hintStyle}>
                  Lo que escribas acá forma parte de tu historia clínica.
                </span>
              </div>

              {/* Consentimiento expreso (Ley 25.326): obligatorio y sin marcar de entrada */}
              <div
                style={{
                  padding: "14px 16px",
                  borderRadius: "var(--radius-md)",
                  border: formErrors.consent ? "1.5px solid #dc2626" : "1px solid var(--border-medium)",
                  backgroundColor: "#ffffff",
                }}
              >
                <label
                  htmlFor="field-consent"
                  style={{ display: "flex", alignItems: "flex-start", gap: "12px", cursor: "pointer", fontSize: "0.82rem", lineHeight: 1.55, color: "var(--text-body)" }}
                >
                  <input
                    {...fieldA11y("consent")}
                    type="checkbox"
                    checked={consent}
                    aria-required="true"
                    onChange={(e) => {
                      setConsent(e.target.checked);
                      if (e.target.checked) setFormErrors((prev) => ({ ...prev, consent: "" }));
                    }}
                    style={{ width: "22px", height: "22px", marginTop: "1px", flexShrink: 0, accentColor: "var(--primary-700)" }}
                  />
                  <span>
                    <TextWithLink text={formData.isMinor ? CONSENT_TEXT_MINOR : CONSENT_TEXT} />
                  </span>
                </label>
                {fieldError("consent")}
              </div>

              {turnstileSiteKey && (
                <div>
                  <div ref={turnstileBox} />
                  {turnstileFailed && (
                    <span role="alert" style={errorStyle}>
                      No pudimos cargar la verificación anti-spam. Recargá la página o escribinos por WhatsApp.
                    </span>
                  )}
                </div>
              )}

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
                  disabled={isSubmitting || !consent || (Boolean(turnstileSiteKey) && !turnstileToken)}
                  className="btn-primary"
                  style={{
                    flex: 1,
                    padding: "13px 20px",
                    fontSize: "0.95rem",
                    justifyContent: "center",
                    opacity: isSubmitting || !consent || (Boolean(turnstileSiteKey) && !turnstileToken) ? 0.55 : 1,
                    cursor: isSubmitting || !consent || (Boolean(turnstileSiteKey) && !turnstileToken) ? "not-allowed" : "pointer",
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
                Para cancelar o reprogramar, escribile a Virginia por WhatsApp con al menos {BUSINESS.cancellationHours} h de anticipación.
              </p>
              {/* REVISIÓN LEGAL: aviso informativo (texto de la auditoría), ver src/config/legal.ts */}
              <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", lineHeight: 1.55 }}>
                <InfoNotice />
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
                {longDate(createdAppointment.date)}{" "}
                a las {createdAppointment.time} hs.
              </p>

              <p
                style={{
                  fontSize: "0.9rem",
                  color: "var(--text-muted)",
                  marginBottom: "22px",
                }}
              >
                {(() => {
                  const v = venueFor(createdAppointment.date, createdAppointment.modality);
                  return v.online ? `💻 ${v.name}` : `📍 ${v.name} · ${v.address}`;
                })()}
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
