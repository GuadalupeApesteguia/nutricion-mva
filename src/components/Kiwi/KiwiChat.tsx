"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SERVICES } from "@/data/services";
import type { Appointment, Modality, Service } from "@/types/booking";
import type { BusySlot } from "@/lib/turnos";
import { createGoogleCalendarUrl } from "@/utils/storage";
import KiwiAvatar, { type KiwiMood } from "./KiwiAvatar";
import {
  CHIP_BY_KEY,
  FALLBACK,
  GREETING,
  MENU,
  REPLIES,
  SERVICE_LABELS,
  detectIntent,
  freeSlots,
  longDate,
  normalize,
  slotLabel,
  validate,
  whatsappLink,
  type Action,
  type AiReply,
  type Chip,
  type IntentId,
  type Reply,
  type Slot,
} from "./brain";
import s from "./kiwi.module.css";

interface Msg {
  id: number;
  from: "bot" | "user";
  text: string;
  mood?: KiwiMood;
  chips?: Chip[];
  /** Datos personales de una reserva: nunca se mandan a la IA. */
  private?: boolean;
}

type Step = "idle" | "name" | "id" | "phone" | "email" | "confirm";

interface Draft {
  service?: Service;
  modality?: Modality;
  date?: string;
  time?: string;
  name?: string;
  idNumber?: string;
  phone?: string;
  email?: string;
}

const SLOTS_PER_PAGE = 4;
const ABORT: Chip = { label: "Cancelar reserva", action: { t: "abort" } };

const PLACEHOLDERS: Record<Step, string> = {
  idle: "Escribile a Kiwi…",
  name: "Tu nombre y apellido",
  id: "Tu DNI o pasaporte",
  phone: "Tu celular",
  email: "Tu mail",
  confirm: "Escribí sí o no…",
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function KiwiChat() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [teaser, setTeaser] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [typing, setTyping] = useState(false);
  const [input, setInput] = useState("");
  const [step, setStepState] = useState<Step>("idle");

  const flow = useRef<{ step: Step; draft: Draft; slots: Slot[]; page: number }>({
    step: "idle",
    draft: {},
    slots: [],
    page: 0,
  });
  const nextId = useRef(1);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const greeted = useRef(false);
  const reduceMotion = useRef(false);

  const setStep = (value: Step) => {
    flow.current.step = value;
    setStepState(value);
  };

  useEffect(() => {
    reduceMotion.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  // Globito de invitación, una sola vez por visita
  useEffect(() => {
    if (sessionStorage.getItem("kiwi-teaser")) return;
    const show = setTimeout(() => setTeaser(true), 5000);
    const hide = setTimeout(() => {
      setTeaser(false);
      sessionStorage.setItem("kiwi-teaser", "1");
    }, 14000);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, []);

  const push = useCallback((m: Omit<Msg, "id">) => {
    setMessages((prev) => [...prev, { ...m, id: nextId.current++ }]);
  }, []);

  const botSay = useCallback(
    async (reply: Reply) => {
      setTyping(true);
      await sleep(reduceMotion.current ? 150 : Math.min(450 + reply.text.length * 7, 1300));
      setTyping(false);
      push({ from: "bot", text: reply.text, mood: reply.mood, chips: reply.chips, private: reply.private });
    },
    [push]
  );

  // Saludo la primera vez que se abre
  useEffect(() => {
    if (open && !greeted.current) {
      greeted.current = true;
      void botSay(GREETING);
    }
  }, [open, botSay]);

  // Siempre mostrar lo último
  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, typing]);

  // Foco, Escape y bloqueo del scroll de la página en pantallas chicas
  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const small = window.matchMedia("(max-width: 600px)").matches;
    const previous = document.body.style.overflow;
    if (small) document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  const closePanel = () => {
    setOpen(false);
    launcherRef.current?.focus();
  };

  // ---------- Reserva de turnos ----------

  const resetFlow = () => {
    flow.current.draft = {};
    flow.current.slots = [];
    flow.current.page = 0;
    setStep("idle");
  };

  const startBooking = async () => {
    resetFlow();
    await botSay({
      text: "¡Dale! ¿Qué tipo de consulta querés?",
      mood: "happy",
      chips: [
        ...SERVICES.map<Chip>((sv) => ({
          label: SERVICE_LABELS[sv.id] ?? sv.name,
          action: { t: "service", id: sv.id },
        })),
        ABORT,
      ],
    });
  };

  const showSlots = async (more = false) => {
    const f = flow.current;
    if (!more) {
      try {
        const res = await fetch("/api/appointments");
        if (!res.ok) throw new Error("no disponible");
        const { busy } = (await res.json()) as { busy: BusySlot[] };
        f.slots = freeSlots(busy);
        f.page = 0;
      } catch {
        await botSay({
          text: "No pude consultar la agenda en este momento. Probá de nuevo en un rato o reservá desde la sección Turnos de la web.",
          mood: "think",
          chips: [{ label: "Ir a Turnos", action: { t: "link", href: "/#turnero" } }, ABORT],
        });
        return;
      }
    } else {
      f.page += 1;
    }

    const start = f.page * SLOTS_PER_PAGE;
    const slice = f.slots.slice(start, start + SLOTS_PER_PAGE);
    if (slice.length === 0) {
      await botSay({
        text: "No encontré más horarios libres en las próximas semanas. Escribile a Virginia por WhatsApp y lo coordinan.",
        mood: "think",
        chips: [
          { label: "Escribirle a Virginia", action: { t: "link", href: whatsappLink("¡Hola Virginia! Quería sacar un turno."), external: true } },
          ABORT,
        ],
      });
      return;
    }

    const chips: Chip[] = slice.map((sl) => ({
      label: slotLabel(sl.date, sl.time),
      action: { t: "slot", date: sl.date, time: sl.time },
    }));
    if (start + SLOTS_PER_PAGE < f.slots.length) chips.push({ label: "Ver más", action: { t: "moreSlots" } });
    chips.push({ label: "Elegir en el calendario", action: { t: "link", href: "/#turnero" } });

    await botSay({
      text: more ? "Acá van otros horarios:" : "¡Dale! Tengo estos horarios libres:",
      mood: "celebrate",
      chips,
    });
  };

  const askStep = async (next: Step) => {
    setStep(next);
    const prompts: Partial<Record<Step, string>> = {
      name: "¿Cómo te llamás? Nombre y apellido.",
      id: "¿Cuál es tu DNI o pasaporte?",
      phone: "¿Y tu número de celular? Es el que Virginia usa para escribirte por WhatsApp.",
      email: "Por último, ¿cuál es tu mail? Ahí te llega la confirmación.",
    };
    await botSay({ text: prompts[next] ?? "", mood: "happy", chips: [ABORT] });
  };

  const showSummary = async () => {
    const d = flow.current.draft;
    setStep("confirm");
    await botSay({
      text:
        `Revisemos que esté todo bien:\n` +
        `• Consulta: ${d.service?.name} (${d.modality === "online" ? "online" : "presencial"})\n` +
        `• Día: ${longDate(d.date!)}, ${d.time} hs\n` +
        `• A nombre de: ${d.name}\n` +
        `• DNI/Pasaporte: ${d.idNumber}\n` +
        `• Celular: ${d.phone}\n` +
        `• Mail: ${d.email}\n\n¿Confirmo el turno?`,
      mood: "happy",
      chips: [{ label: "Sí, confirmar", action: { t: "confirm" } }, ABORT],
      private: true,
    });
  };

  const confirmBooking = async () => {
    const d = flow.current.draft;
    if (!d.service || !d.modality || !d.date || !d.time) return;
    setTyping(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: d.service.id,
          modality: d.modality,
          date: d.date,
          time: d.time,
          patient: {
            fullName: d.name,
            phone: d.phone,
            email: d.email,
            idNumber: d.idNumber,
            sportOrGoal: "Rendimiento deportivo general",
            notes: "Reservado desde el chat con Kiwi",
          },
        }),
      });
      const data = await res.json();
      setTyping(false);

      if (res.status === 409) {
        d.date = undefined;
        d.time = undefined;
        setStep("idle");
        await botSay({ text: "Uy, ese horario se acaba de ocupar. Elegí otro, por favor.", mood: "think" });
        await showSlots();
        return;
      }
      if (!res.ok) {
        await botSay({
          text: data?.error ?? "No pude guardar el turno. Probá de nuevo o escribile a Virginia por WhatsApp.",
          mood: "think",
          chips: [
            { label: "Reintentar", action: { t: "confirm" } },
            { label: "Escribirle a Virginia", action: { t: "link", href: whatsappLink("¡Hola Virginia! Quise sacar un turno desde la web y no pude."), external: true } },
          ],
        });
        return;
      }

      const appointment = data.appointment as Appointment;
      const mailNote =
        data.email === "error"
          ? "No pudimos mandarte el mail de confirmación, pero tu turno quedó guardado."
          : `Te mandamos la confirmación a ${appointment.patient.email}.`;
      resetFlow();
      await botSay({
        text: `¡Listo, ${appointment.patient.fullName.split(" ")[0]}! Tu turno de ${appointment.serviceName} quedó confirmado para el ${longDate(appointment.date)} a las ${appointment.time} hs.\n\n${mailNote} Virginia te va a escribir por WhatsApp al ${appointment.patient.phone} para coordinar el seguimiento.`,
        mood: "celebrate",
        private: true,
        chips: [
          { label: "Agregar a Google Calendar", action: { t: "link", href: createGoogleCalendarUrl(appointment), external: true } },
          { label: "Ver Mi espacio", action: { t: "link", href: "/mis-datos" } },
        ],
      });
    } catch {
      setTyping(false);
      await botSay({
        text: "No pude conectarme para guardar el turno. Revisá tu conexión y probá de nuevo.",
        mood: "think",
        chips: [{ label: "Reintentar", action: { t: "confirm" } }, ABORT],
      });
    }
  };

  const abort = async () => {
    resetFlow();
    await botSay({
      text: "Listo, lo dejamos acá. Si querés retomarlo, tocá «Reservar turno».",
      mood: "happy",
      chips: MENU,
    });
  };

  // ---------- Entrada del usuario ----------

  const runIntent = async (id: IntentId) => {
    if (id === "book") return startBooking();
    if (flow.current.step !== "idle") resetFlow();
    return botSay(REPLIES[id]);
  };

  const handleData = async (text: string) => {
    const f = flow.current;
    const value = text.trim();
    switch (f.step) {
      case "name":
        if (!validate.name(value)) {
          return botSay({ text: "Necesito tu nombre y apellido para anotarte.", mood: "think", chips: [ABORT] });
        }
        f.draft.name = value;
        return askStep("id");
      case "id":
        if (!validate.id(value)) {
          return botSay({ text: "Ese DNI o pasaporte no parece completo. ¿Me lo repetís?", mood: "think", chips: [ABORT] });
        }
        f.draft.idNumber = value;
        return askStep("phone");
      case "phone":
        if (!validate.phone(value)) {
          return botSay({ text: "Necesito un número de celular válido, con característica. Por ejemplo: 291 123 4567.", mood: "think", chips: [ABORT] });
        }
        f.draft.phone = value;
        return askStep("email");
      case "email":
        if (!validate.email(value)) {
          return botSay({ text: "Ese mail no parece válido. ¿Lo escribís de nuevo?", mood: "think", chips: [ABORT] });
        }
        f.draft.email = value;
        return showSummary();
      case "confirm": {
        const t = normalize(value);
        if (/^(si|sii|dale|ok|okey|confirmo|confirmar|listo|de una)\b/.test(t)) return confirmBooking();
        if (/^(no|nop|cancelar|cancela)\b/.test(t)) return abort();
        return botSay({
          text: "¿Confirmo el turno con esos datos?",
          mood: "think",
          chips: [{ label: "Sí, confirmar", action: { t: "confirm" } }, ABORT],
        });
      }
    }
  };

  const handleAction = async (chip: Chip) => {
    const a: Action = chip.action;
    if (a.t === "link") return;
    push({ from: "user", text: chip.label });
    const f = flow.current;
    switch (a.t) {
      case "intent":
        return runIntent(a.id);
      case "service": {
        const service = SERVICES.find((x) => x.id === a.id);
        if (!service) return;
        f.draft.service = service;
        if (service.modalities.length > 1) {
          return botSay({
            text: "¿La querés presencial o virtual?",
            mood: "happy",
            chips: [
              { label: "Presencial", action: { t: "modality", v: "presencial" } },
              { label: "Virtual", action: { t: "modality", v: "online" } },
              ABORT,
            ],
          });
        }
        f.draft.modality = service.modalities[0];
        return showSlots();
      }
      case "modality":
        f.draft.modality = a.v;
        return showSlots();
      case "moreSlots":
        return showSlots(true);
      case "slot":
        f.draft.date = a.date;
        f.draft.time = a.time;
        await botSay({
          text: `Perfecto, te anoto el ${longDate(a.date)} a las ${a.time} hs. Ahora necesito unos datos.`,
          mood: "happy",
        });
        return askStep("name");
      case "confirm":
        return confirmBooking();
      case "abort":
        return abort();
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || typing) return;
    setInput("");
    // Lo que se escribe mientras se cargan los datos de la reserva es privado
    push({ from: "user", text, private: ["name", "id", "phone", "email"].includes(flow.current.step) });

    const f = flow.current;
    if (f.step !== "idle" && /^(cancelar|cancela|salir|volver|dejalo)\b/.test(normalize(text))) {
      return abort();
    }
    if (f.step !== "idle") return handleData(text);

    // Consultas de salud: siempre la respuesta fija que deriva a Virginia
    const id = detectIntent(text);
    if (id === "medical") return runIntent(id);

    const ai = await askAI(text);
    if (ai) {
      push({
        from: "bot",
        text: ai.reply,
        mood: ai.mood,
        chips: ai.start_booking ? undefined : ai.chips.map((key) => CHIP_BY_KEY[key]),
      });
      if (ai.start_booking) await startBooking();
      return;
    }

    // Sin IA (sin conexión, límite de uso, etc.): respuestas guionadas
    if (id) return runIntent(id);
    return botSay(FALLBACK);
  };

  /** Pregunta a la IA con los últimos mensajes; devuelve null si no se pudo. */
  const askAI = async (text: string): Promise<AiReply | null> => {
    const history = [...messages.filter((m) => !m.private), { from: "user" as const, text }].slice(-10).map((m) => ({
      role: m.from === "user" ? "user" : "assistant",
      content: m.text,
    }));
    setTyping(true);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);
    try {
      const res = await fetch("/api/kiwi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
        signal: controller.signal,
      });
      if (!res.ok) return null;
      return (await res.json()) as AiReply;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
      setTyping(false);
    }
  };

  if (pathname.startsWith("/admin")) return null;

  const last = messages[messages.length - 1];

  const renderChip = (chip: Chip, i: number) => {
    const a = chip.action;
    if (a.t === "link") {
      return a.external ? (
        <a key={i} href={a.href} target="_blank" rel="noopener noreferrer" className={s.chip}>
          {chip.label}
        </a>
      ) : (
        <Link key={i} href={a.href} className={s.chip} onClick={() => setOpen(false)}>
          {chip.label}
        </Link>
      );
    }
    return (
      <button key={i} type="button" className={s.chip} onClick={() => void handleAction(chip)} disabled={typing}>
        {chip.label}
      </button>
    );
  };

  return (
    <>
      {!open && (
        <div className={s.launcherWrap}>
          {teaser && <p className={s.teaser}>¿Te ayudo con tu turno?</p>}
          <button
            ref={launcherRef}
            type="button"
            className={s.launcher}
            aria-label="Abrir el chat con Kiwi, el asistente de Virginia"
            aria-expanded={false}
            onClick={() => {
              setTeaser(false);
              setOpen(true);
            }}
          >
            <KiwiAvatar mood="wave" size={46} />
          </button>
        </div>
      )}

      {open && (
        <section className={s.panel} role="dialog" aria-label="Chat con Kiwi, el asistente de Virginia">
          <header className={s.header}>
            <button type="button" className={s.close} aria-label="Cerrar el chat" onClick={closePanel}>
              <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" className={s.iconBack}>
                <path d="M13 4 L7 10 L13 16" fill="none" stroke="currentColor" strokeWidth="1.8" />
              </svg>
              <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" className={s.iconX}>
                <path d="M4 4 L14 14 M14 4 L4 14" fill="none" stroke="currentColor" strokeWidth="1.8" />
              </svg>
            </button>
            <span className={s.headAvatar}>
              <KiwiAvatar mood="calm" size={44} />
            </span>
            <div className={s.headText}>
              <p className={s.name}>Kiwi</p>
              <p className={s.status}>● Asistente de mva nutrición</p>
            </div>
          </header>

          <div className={s.log} ref={logRef} aria-live="polite">
            {messages.map((m) =>
              m.from === "user" ? (
                <p key={m.id} className={s.user}>
                  {m.text}
                </p>
              ) : (
                <div key={m.id} className={s.botRow}>
                  <span className={s.botAvatar}>
                    <KiwiAvatar mood={m.mood ?? "happy"} size={34} />
                  </span>
                  <p className={s.bot}>{m.text}</p>
                </div>
              )
            )}

            {typing && (
              <div className={s.botRow}>
                <span className={s.botAvatar}>
                  <KiwiAvatar mood="think" size={34} />
                </span>
                <div className={s.typing} role="status" aria-label="Kiwi está escribiendo">
                  <span className={s.dot} />
                  <span className={s.dot} />
                  <span className={s.dot} />
                </div>
              </div>
            )}

            {!typing && last?.from === "bot" && last.chips && (
              <div className={s.chips}>{last.chips.map(renderChip)}</div>
            )}
          </div>

          <form className={s.form} onSubmit={onSubmit}>
            <label htmlFor="kiwi-msg" className={s.srOnly}>
              Mensaje para Kiwi
            </label>
            <input
              id="kiwi-msg"
              ref={inputRef}
              type="text"
              inputMode={step === "phone" ? "tel" : step === "email" ? "email" : "text"}
              autoComplete="off"
              className={s.input}
              placeholder={PLACEHOLDERS[step]}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={200}
            />
            <button type="submit" className={s.send} aria-label="Enviar" disabled={typing || !input.trim()}>
              <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                <path d="M3 9 H15 M10 4 L15 9 L10 14" fill="none" stroke="currentColor" strokeWidth="1.8" />
              </svg>
            </button>
          </form>
          <p className={s.note}>Respuestas orientativas generadas por IA: no reemplazan la consulta. No compartas datos personales.</p>
        </section>
      )}
    </>
  );
}
