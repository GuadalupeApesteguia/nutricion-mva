import { NUTRITIONIST_INFO, SERVICES } from "@/data/services";
import { BUSINESS } from "@/config/business";
import type { Modality } from "@/types/booking";
import type { BusySlot } from "@/lib/turnos";
import { addDays, getAvailableSlots, nowInArgentina } from "@/lib/availability";
import type { KiwiMood } from "./KiwiAvatar";

export type IntentId =
  | "greet"
  | "book"
  | "plan"
  | "snacks"
  | "price"
  | "place"
  | "hours"
  | "cancel"
  | "isak"
  | "online"
  | "services"
  | "strict"
  | "medical"
  | "human"
  | "thanks"
  | "bye";

export type Action =
  | { t: "intent"; id: IntentId }
  | { t: "service"; id: string }
  | { t: "modality"; v: Modality }
  | { t: "slot"; date: string; time: string }
  | { t: "moreSlots" }
  | { t: "confirm" }
  | { t: "abort" }
  | { t: "link"; href: string; external?: boolean };

export interface Chip {
  label: string;
  action: Action;
}

export interface Reply {
  text: string;
  mood: KiwiMood;
  chips?: Chip[];
  /** Incluye datos personales: no se manda a la IA. */
  private?: boolean;
}

export const whatsappLink = (text: string) =>
  `https://wa.me/${NUTRITIONIST_INFO.whatsappNumber}?text=${encodeURIComponent(text)}`;

const intent = (label: string, id: IntentId): Chip => ({ label, action: { t: "intent", id } });

export const MENU: Chip[] = [
  intent("Reservar turno", "book"),
  intent("Ver mi plan", "plan"),
  intent("Ideas de colaciones", "snacks"),
  intent("Hablar con Virginia", "human"),
];

export const GREETING: Reply = {
  text: "¡Hola! Soy Kiwi, el asistente de Virginia. ¿En qué te ayudo?",
  mood: "wave",
  chips: MENU.slice(0, 3),
};

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// El orden importa: la primera regla que coincide gana.
const RULES: [IntentId, RegExp][] = [
  ["medical", /(diabet|celiac|embaraz|lactanc|hipotiroid|hipertens|colesterol|anemia|medicacion|medicamento|enfermedad|alergi|intoleran|anorexi|bulimi|gastritis|sindrome|trastorno|enferm|cirugia|operaci|lesion|dolor|duele|duelen|pastilla|tiroides|ovario|reflujo|colon\b|intestin|insulina|glucosa|presion|hipoglucemia|cancer|oncolog|depresion|ansiedad|obesidad|sobrepeso)/],
  ["cancel", /(cancel|reprogram|anular|cambiar (el |mi )?turno|mover (el |mi )?turno|postergar)/],
  ["plan", /(mi plan|ver mi plan|mis datos|mi espacio|mis mediciones|mi evolucion|mis resultados|plan alimentario|plan nutricional|cuando (me )?(llega|entregan|mandan|envian)|demora)/],
  ["book", /(turno|reserv|agendar|agenda|cita\b|quiero atenderme|sacar un)/],
  ["price", /(precio|cuanto (sale|cuesta|es|cobra)|costo|valor|honorario|arancel|obra social|prepaga|reintegro|factura|pagar|pago)/],
  ["place", /(donde|direccion|sede|consultorio|ubicacion|lavalle|paraguay|pacifico|dubie|como llego|mapa)/],
  ["hours", /(horario|a que hora|que dias|atienden|atiende|abierto)/],
  ["isak", /(isak|antropometr|plicometr|pliegue|composicion corporal|masa grasa|medicion)/],
  ["online", /(online|virtual|videollamada|meet|a distancia|zoom)/],
  ["snacks", /(colacion|snack|merienda|picoteo|antojo|entre comidas|receta|desayuno|idea)/],
  ["strict", /(dieta|restrict|estricta|prohib|keto|sin carbo)/],
  ["services", /(servicios|que ofrec|consultas|que hacen|que hace|tipos de consulta)/],
  ["human", /(virginia|humano|persona|whatsapp|wsp|llamar|telefono|contacto|hablar con)/],
  ["thanks", /(gracias|genial|perfecto|buenisimo|excelente)/],
  ["bye", /(chau|adios|hasta luego|nos vemos)/],
  ["greet", /^(hola|holis|buenas|buen dia|buenos dias|buenas tardes|buenas noches|hey)\b/],
];

export function detectIntent(text: string): IntentId | null {
  const t = normalize(text);
  if (!t) return null;
  for (const [id, re] of RULES) if (re.test(t)) return id;
  return null;
}

const toWhatsApp = (label: string, msg: string): Chip => ({
  label,
  action: { t: "link", href: whatsappLink(msg), external: true },
});

export const REPLIES: Record<Exclude<IntentId, "book">, Reply> = {
  greet: { text: "¡Hola! ¿En qué te puedo ayudar?", mood: "wave", chips: MENU },
  plan: {
    text:
      "Tu plan alimentario te lo envía Virginia en formato digital dentro de las 48 a 72 hs hábiles posteriores a la consulta, junto con el recetario, y coordinan el seguimiento por WhatsApp.\n\nTus mediciones, tu evolución y tus próximos turnos los ves en Mi espacio.",
    mood: "happy",
    chips: [{ label: "Ir a Mi espacio", action: { t: "link", href: "/mis-datos" } }, intent("Reservar turno", "book")],
  },
  snacks: {
    text:
      "Algunas ideas rápidas para entre comidas:\n• Barrita de quinoa pop con maní y chocolate amargo (unas 156 kcal)\n• Bowl de yogur natural con avena, frutos rojos y chía (unas 324 kcal)\n• Tostadas integrales con palta y huevo (unas 365 kcal)\n• Una fruta con un puñado de frutos secos\n\nSon ideas generales y los valores son aproximados: lo que te conviene a vos depende de tus objetivos, y eso lo arma Virginia en tu plan.",
    mood: "happy",
    chips: [intent("Reservar turno", "book"), intent("Ver mi plan", "plan")],
  },
  price: {
    text:
      BUSINESS.prices
        ? `Los valores son:\n${SERVICES.filter((s) => BUSINESS.prices?.[s.id] !== undefined)
            .map((s) => `• ${s.name}: $${BUSINESS.prices?.[s.id].toLocaleString("es-AR")}`)
            .join("\n")}\n\nSi trabaja con tu obra social o prepaga, te lo confirma Virginia por WhatsApp.`
        : "Los valores de cada consulta, y si trabaja con tu obra social o prepaga, te los confirma Virginia directamente. Escribile por WhatsApp y te responde a la brevedad.",
    mood: "happy",
    chips: [toWhatsApp("Escribirle a Virginia", "¡Hola Virginia! Quería consultarte por los valores de las consultas."), intent("Reservar turno", "book")],
  },
  place: {
    text:
      "Virginia atiende en Bahía Blanca según el día:\n• Lunes: consultorio de Paraguay 316 (Espacio Ventaja Deportiva)\n• Martes: consultorio de calle Lavalle (macrocentro)\n• Miércoles: Club Atlético Pacífico\n• Viernes: Gimnasio Dubie\n\nLos jueves no hay sede presencial. Y de lunes a viernes también atiende online, estés donde estés.",
    mood: "happy",
    chips: [intent("Reservar turno", "book"), intent("Atención online", "online")],
  },
  hours: {
    text:
      "Virginia atiende de lunes a viernes, siempre con turno previo (los jueves, solo online; los feriados no atiende). Los horarios disponibles los ves al reservar, y yo mismo te los muestro si querés sacar uno.",
    mood: "happy",
    chips: [intent("Reservar turno", "book"), intent("Dónde atiende", "place")],
  },
  cancel: {
    text:
      `Para cancelar o reprogramar un turno escribile a Virginia por WhatsApp, lo mejor es con al menos ${BUSINESS.cancellationHours} hs de anticipación así otra persona puede aprovechar ese horario.`,
    mood: "happy",
    chips: [toWhatsApp("Escribirle a Virginia", "¡Hola Virginia! Necesito cancelar o reprogramar mi turno."), intent("Reservar turno", "book")],
  },
  isak: {
    text:
      "La antropometría ISAK II es una medición estandarizada (pliegues, perímetros y diámetros) que permite calcular tu masa grasa y tu masa muscular con precisión, y ver cómo evolucionan.\n\nPara prepararte: ropa deportiva corta, ayuno de 3 a 4 hs de comidas pesadas, buena hidratación y sin entrenar fuerte en las 12 hs previas.",
    mood: "happy",
    chips: [intent("Reservar turno", "book"), intent("Ver las consultas", "services")],
  },
  online: {
    text:
      "La consulta online es por videollamada (Google Meet), dura 45 minutos y es ideal si vivís fuera de Bahía Blanca o preferís atenderte desde tu casa. Incluye plan digital adaptado a tus gustos y seguimiento por WhatsApp.",
    mood: "happy",
    chips: [intent("Reservar turno", "book"), intent("Ver las consultas", "services")],
  },
  services: {
    text:
      "Estas son las consultas:\n• Primera consulta + antropometría ISAK II (60 min, presencial)\n• Consulta nutricional online (45 min)\n• Control y seguimiento (40 min, presencial u online)\n• Medición antropométrica ISAK II exclusiva (30 min, presencial)",
    mood: "happy",
    chips: [intent("Reservar turno", "book"), intent("Qué es la ISAK II", "isak")],
  },
  strict: {
    text:
      "No: el enfoque de Virginia se basa en la evidencia y en la sostenibilidad. La idea es nutrir tu cuerpo según lo que te pide tu deporte o tu rutina, sin prohibiciones innecesarias y con hábitos que puedas sostener toda la vida.",
    mood: "happy",
    chips: [intent("Reservar turno", "book"), intent("Ver mi plan", "plan")],
  },
  medical: {
    text:
      "Eso es algo que tiene que evaluar Virginia con tu historia clínica en la consulta; yo no puedo darte indicaciones personalizadas sobre salud. Si querés, te reservo un turno o le escribís directamente.",
    mood: "think",
    chips: [intent("Reservar turno", "book"), toWhatsApp("Escribirle a Virginia", "¡Hola Virginia! Tengo una consulta sobre mi salud y mi alimentación.")],
  },
  human: {
    text:
      "Claro, podés escribirle a Virginia directamente por WhatsApp. También está en Instagram como @nutricion.mva.",
    mood: "happy",
    chips: [toWhatsApp("Abrir WhatsApp", "¡Hola Virginia! Te escribo desde la web."), intent("Reservar turno", "book")],
  },
  thanks: {
    text: "¡De nada! Cualquier otra cosa, acá estoy.",
    mood: "celebrate",
    chips: MENU,
  },
  bye: {
    text: "¡Chau! Que tengas un lindo día.",
    mood: "wave",
  },
};

export const FALLBACK: Reply = {
  text:
    "Mmm, eso no lo sé responder todavía. Puedo ayudarte a sacar un turno, contarte sobre las consultas o pasarte ideas de colaciones. Y para cualquier otra cosa, Virginia te responde por WhatsApp.",
  mood: "think",
  chips: [...MENU.slice(0, 3), toWhatsApp("Escribirle a Virginia", "¡Hola Virginia! Te escribo desde la web.")],
};

// ---------- Respuestas con IA ----------

export const AI_CHIP_KEYS = ["book", "plan", "snacks", "services", "place", "whatsapp"] as const;
export type AiChipKey = (typeof AI_CHIP_KEYS)[number];
export const AI_MOODS = ["happy", "think", "celebrate", "wave"] as const;

/** Lo que devuelve /api/kiwi. */
export interface AiReply {
  reply: string;
  mood: (typeof AI_MOODS)[number];
  chips: AiChipKey[];
  start_booking: boolean;
}

export const CHIP_BY_KEY: Record<AiChipKey, Chip> = {
  book: intent("Reservar turno", "book"),
  plan: intent("Ver mi plan", "plan"),
  snacks: intent("Ideas de colaciones", "snacks"),
  services: intent("Ver las consultas", "services"),
  place: intent("Dónde atiende", "place"),
  whatsapp: toWhatsApp("Escribirle a Virginia", "¡Hola Virginia! Te escribo desde la web."),
};

// ---------- Turnos ----------

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export interface Slot {
  date: string;
  time: string;
}

/**
 * Próximos horarios libres: por cada día habilitado, el primero de la mañana y el primero de la tarde.
 * Usa las mismas reglas que el turnero y el servidor (feriados, jueves, días sin atención, sede y duración).
 */
export function freeSlots(
  busy: BusySlot[],
  blocked: string[],
  serviceId: string,
  modality: Modality,
  now: Date = new Date(),
  days = 21
): Slot[] {
  const today = nowInArgentina(now).date;
  const out: Slot[] = [];
  for (let i = 0; i < days; i++) {
    const date = addDays(today, i);
    const day = getAvailableSlots(date, serviceId, modality, { now, busy, blockedDates: blocked });
    const free = day.slots.filter((s) => s.status === "libre").map((s) => s.time);
    const morning = free.find((x) => x < "13:00");
    const afternoon = free.find((x) => x >= "14:00");
    if (morning) out.push({ date, time: morning });
    if (afternoon) out.push({ date, time: afternoon });
  }
  return out;
}

/** "Mar 12 · 10:30" (con el mes si no es el actual). */
export function slotLabel(date: string, time: string): string {
  const d = new Date(`${date}T12:00:00`);
  const weekday = cap(d.toLocaleDateString("es-AR", { weekday: "short" }).replace(".", ""));
  const sameMonth = d.getMonth() === new Date().getMonth();
  const month = sameMonth ? "" : ` ${d.toLocaleDateString("es-AR", { month: "short" }).replace(".", "")}`;
  return `${weekday} ${d.getDate()}${month} · ${time}`;
}

export function longDate(date: string): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

export const SERVICE_LABELS: Record<string, string> = {
  "primera-consulta-isak": "Primera consulta + ISAK",
  "consulta-online": "Consulta online",
  "control-seguimiento": "Control y seguimiento",
  "antropometria-exclusiva": "Solo antropometría",
};

// ---------- Validación de datos ----------

export const validate = {
  name: (v: string) => /\p{L}{2,}/u.test(v) && v.trim().length >= 3,
  id: (v: string) => v.replace(/[\s.\-]/g, "").length >= 6,
  phone: (v: string) => v.replace(/\D/g, "").length >= 8,
  email: (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()),
};
