import type { Service } from "@/types/booking";
import { BUSINESS } from "@/config/business";

export interface PracticeLocation {
  id: string;
  day: string; // "Lunes", "Martes", "Miércoles", "Viernes", "Online"
  dayBadge: string;
  name: string;
  subtitle: string;
  category: "consultorio" | "club" | "gimnasio" | "online";
  categoryLabel: string;
  address: string;
  city: string;
  hours: string;
  /** Día de la semana (1 = lunes … 5 = viernes) en que atiende esta sede; null si no es una sede fija (online). */
  weekday: number | null;
  /** Horario de atención, "HH:mm". Define qué turnos se pueden ofrecer según su duración. */
  opens: string;
  closes: string;
  description: string;
  highlights: string[];
  image: string;
  mapsUrl?: string;
  whatsappMessage: string;
}

export const NUTRITIONIST_INFO = {
  name: BUSINESS.professionalName,
  role: BUSINESS.degree,
  isakLevel: "Antropometrista Certificada ISAK Nivel II",
  handle: BUSINESS.instagramHandle,
  instagramUrl: BUSINESS.instagramUrl,
  whatsappNumber: BUSINESS.whatsapp,
  whatsappDisplay: BUSINESS.whatsappDisplay,
  email: BUSINESS.email,
  address: BUSINESS.legalAddress,
  locationName: "Ventaja Deportiva - Sede Paraguay",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=Paraguay+316,+Bahía+Blanca,+Argentina",
  matricula: BUSINESS.matricula,
  // Solo títulos reconocidos por el Colegio: el de posgrado sale de BUSINESS.postgraduateTitle y se oculta si es null.
  credentials: [
    BUSINESS.degree,
    ...(BUSINESS.postgraduateTitle ? [BUSINESS.postgraduateTitle] : []),
    "Antropometrista Internacional ISAK II",
    "Docente y capacitadora en hábitos saludables",
  ],
  bio: "Acompaño a deportistas de diversas disciplinas, personas activas y a quienes buscan mejorar su relación con la comida a lograr sus metas sin dietas extremas ni restricciones innecesarias. Mi método combina ciencia, personalización absoluta y hábitos reales y sostenibles en el tiempo.",
};

export const PRACTICE_LOCATIONS: PracticeLocation[] = [
  {
    id: "paraguay",
    day: "Lunes",
    dayBadge: "Todos los Lunes",
    name: "Consultorio Calle Paraguay",
    subtitle: "Espacio Ventaja Deportiva • Sede Central",
    category: "consultorio",
    categoryLabel: "Consultorio Especializado",
    address: "Paraguay 316, Planta Baja",
    city: "Bahía Blanca, Buenos Aires",
    hours: "08:30 a 19:30 hs",
    weekday: 1,
    opens: "08:30",
    closes: "19:30",
    description:
      "Consultorio principal equipado con instrumental estandarizado para mediciones antropométricas ISAK II y anamnesis integral de rendimiento.",
    highlights: [
      "Medición Antropométrica ISAK II (5 masas corporales)",
      "Primera Consulta diagnóstica para deportistas y atletas",
      "Plan nutricional 100% personalizado con recetario",
      "Espacio de salud y rendimiento multidisciplinario",
    ],
    image: "/consultation_office.jpg",
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=Paraguay+316,+Bahía+Blanca,+Argentina",
    whatsappMessage:
      "¡Hola Virginia! 👋 Te escribo porque me gustaría consultar disponibilidad para atenderme el día LUNES en el consultorio de calle Paraguay.",
  },
  {
    id: "lavalle",
    day: "Martes",
    dayBadge: "Todos los Martes",
    name: "Consultorio Calle Lavalle",
    subtitle: "Atención Nutricional Integral & Reeducación",
    category: "consultorio",
    categoryLabel: "Consultorio Macrocentro",
    address: "Calle Lavalle (Zona Macrocentro)",
    city: "Bahía Blanca, Buenos Aires",
    hours: "09:00 a 19:00 hs",
    weekday: 2,
    opens: "09:00",
    closes: "19:00",
    description:
      "Espacio dedicado al cambio de hábitos alimentarios, recomposición corporal saludable, descenso de masa grasa y controles periódicos.",
    highlights: [
      "Reeducación alimentaria y hábitos saludables sostenibles",
      "Estrategias sin dietas prohibitivas ni efecto rebote",
      "Controles y ajustes quincenales/mensuales de evolución",
      "Ubicación cómoda y de fácil estacionamiento",
    ],
    image:
      "https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=1200&q=80",
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=Lavalle,+Bahía+Blanca,+Argentina",
    whatsappMessage:
      "¡Hola Virginia! 👋 Te escribo para consultar turnos disponibles el día MARTES en el consultorio de calle Lavalle.",
  },
  {
    id: "pacifico",
    day: "Miércoles",
    dayBadge: "Todos los Miércoles",
    name: "Club Atlético Pacífico",
    subtitle: "Nutrición Aplicada al Fútbol & Deportes Competitivos",
    category: "club",
    categoryLabel: "Club Deportivo",
    address: "Predio Deportivo Club Pacífico (Terrada / Charlone)",
    city: "Bahía Blanca, Buenos Aires",
    hours: "14:00 a 20:00 hs",
    weekday: 3,
    opens: "14:00",
    closes: "20:00",
    description:
      "Atención enfocada en deportistas de fútbol y deportes de equipo: optimización energética para 90 minutos, recuperación post-partido e hidratación.",
    highlights: [
      "Nutrición específica para futbolistas y deportistas de equipo",
      "Pautas de comidas previas al partido y entretiempo",
      "Estrategias de recuperación muscular acelerada",
      "Control de masa muscular y pliegues para competencia",
    ],
    image:
      "https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=1200&q=80",
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=Club+Atlético+Pacífico+Bahía+Blanca",
    whatsappMessage:
      "¡Hola Virginia! 👋 Te escribo para coordinar una consulta de nutrición deportiva los MIÉRCOLES en el Club Atlético Pacífico.",
  },
  {
    id: "dubie",
    day: "Viernes",
    dayBadge: "Todos los Viernes",
    name: "Gimnasio Dubie",
    subtitle: "Fuerza, Musculación, Hipertrofia & Fitness",
    category: "gimnasio",
    categoryLabel: "Gimnasio & Entrenamiento",
    address: "Gimnasio Dubie (Instalaciones de Fitness & Fuerza)",
    city: "Bahía Blanca, Buenos Aires",
    hours: "09:00 a 18:30 hs",
    weekday: 5,
    opens: "09:00",
    closes: "18:30",
    description:
      "Nutrición orientada al entrenamiento con sobrecarga, hipertrofia muscular, crossfit y rendimiento estético y de fuerza.",
    highlights: [
      "Planes para ganancia de masa muscular e hipertrofia",
      "Ajuste fino de proteínas, calorías y suplementación (creatina, whey)",
      "Timing de nutrientes pre, intra y post entrenamiento de pesas",
      "Seguimiento de somatocarta y composición corporal",
    ],
    image:
      "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1200&q=80",
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=Gimnasio+Dubie+Bahía+Blanca",
    whatsappMessage:
      "¡Hola Virginia! 👋 Te escribo para consultar turnos de nutrición deportiva los VIERNES en el Gimnasio Dubie.",
  },
  {
    id: "online",
    day: "Lunes a Viernes",
    dayBadge: "Atención Online",
    name: "Consultas Online por Videollamada",
    subtitle: "Atención para pacientes de todo el país y el exterior",
    category: "online",
    categoryLabel: "Videollamada Google Meet",
    address: "Desde la comodidad de tu casa",
    city: "Disponible en Argentina & Exterior",
    hours: "Horarios coordinables",
    weekday: null,
    opens: "08:30",
    closes: "20:00",
    description:
      "La misma profundidad, compromiso y calidez que en la consulta presencial, estés en la ciudad en la que estés.",
    highlights: [
      "Sesión individual en vivo por Google Meet (45-60 min)",
      "Plan nutricional digital en PDF flexible e interactivo",
      "Guía de lectura de etiquetas, lista de compras y recetario",
      "Acompañamiento continuo y feedback por WhatsApp",
    ],
    image:
      "https://images.unsplash.com/photo-1588196749597-9ff075ee6b5b?auto=format&fit=crop&w=1200&q=80",
    whatsappMessage:
      "¡Hola Virginia! 👋 Te escribo para coordinar una Consulta Nutricional Online por videollamada.",
  },
];

export const SERVICES: Service[] = [
  {
    id: "primera-consulta-isak",
    name: "Primera Consulta + Antropometría ISAK II",
    subtitle: "Evaluación integral para deportistas y personas activas",
    duration: "60 min",
    durationMinutes: 60,
    modalities: ["presencial"],
    badge: "Más Solicitado",
    description:
      "La consulta más completa. Incluye anamnesis clínica-deportiva profunda, valoración de objetivos, medición antropométrica estandarizada ISAK II y elaboración de plan alimentario personalizado.",
    includes: [
      "Anamnesis deportiva, clínica y de hábitos de vida completa",
      "Medición antropométrica ISAK II (pliegues, perímetros y diámetros)",
      "Informe digital detallado de 5 masas corporales",
      "Plan nutricional 100% a medida con opciones y recetario",
      "Estrategia de hidratación y suplementación basada en evidencia",
      "Acompañamiento continuo por WhatsApp",
    ],
    requirements: [
      "Asistir con ropa deportiva cómoda (short/calza corta y top)",
      "Ayuno de 3 a 4 horas previas de comidas pesadas",
      "Evitar entrenamientos extenuantes en las 12h previas",
    ],
    icon: "ruler",
  },
  {
    id: "consulta-online",
    name: "Consulta Nutricional Online",
    subtitle: "Asesoramiento personalizado estés donde estés",
    duration: "45 min",
    durationMinutes: 45,
    modalities: ["online"],
    badge: "Todo el País & Exterior",
    description:
      "Atención personalizada por videollamada (Google Meet). Ideal si vivís fuera de Bahía Blanca o preferís la comodidad de atenderte desde tu casa.",
    includes: [
      "Videollamada en vivo individual (45 min)",
      "Análisis de horarios, gastos energéticos y rutina de entrenamiento",
      "Plan nutricional digital flexible y adaptado a tus gustos",
      "Guía de registro fotográfico de platos",
      "Guía de compras saludables y lectura de etiquetas",
      "Soporte continuo y feedback por WhatsApp",
    ],
    requirements: [
      "Dispositivo con cámara y conexión estable a internet",
      "Estudios o análisis clínicos recientes (opcional)",
    ],
    icon: "video",
  },
  {
    id: "control-seguimiento",
    name: "Control y Seguimiento Nutricional",
    subtitle: "Evolución, re-evaluación y ajustes del plan",
    duration: "40 min",
    durationMinutes: 40,
    modalities: ["presencial", "online"],
    description:
      "Para pacientes que ya realizaron su primera consulta y desean evaluar progresos, comparar métricas corporales y ajustar calorías o macronutrientes según sus nuevas metas.",
    includes: [
      "Re-medición antropométrica comparativa (en sedes presenciales)",
      "Evaluación de sensaciones energéticas y adherencia al plan",
      "Ajuste de porciones y comidas pre/post entrenamiento",
      "Nuevas recetas, variaciones y menú de temporada",
    ],
    icon: "refresh",
  },
  {
    id: "antropometria-exclusiva",
    name: "Medición Antropométrica ISAK II Exclusiva",
    subtitle: "Fraccionamiento corporal para atletas y entrenadores",
    duration: "30 min",
    durationMinutes: 30,
    modalities: ["presencial"],
    badge: "Para Atletas",
    description:
      "Sesión técnica exclusiva de cineantropometría ISAK Nivel II para deportistas que ya cuentan con su entrenador o nutricionista y necesitan métricas exactas y estandarizadas.",
    includes: [
      "Marcación y toma de 8 pliegues cutáneos, diámetros y perímetros",
      "Cálculo de masa grasa, masa muscular y reporte somatotípico",
      "Somatocarta Heath-Carter comparativa",
      "Entrega del informe digital el mismo día",
    ],
    requirements: [
      "Ropa corta adecuada para antropometría",
      "Estar adecuadamente hidratado",
    ],
    icon: "activity",
  },
];

export const AVAILABLE_SLOTS = [
  "08:30",
  "09:30",
  "10:30",
  "11:30",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
  "18:00",
  "19:00",
];

export const FAQS = [
  {
    question: "¿Cómo sé en qué consultorio o sede atenderme?",
    answer:
      "Depende de tu comodidad y del día de la semana: los Lunes atiendo en el consultorio de calle Paraguay 316 (Espacio Ventaja Deportiva), los Martes en calle Lavalle (zona céntrica), los Miércoles en el Club Atlético Pacífico (fútbol y deportes del club), y los Viernes en el Gimnasio Dubie (fuerza y fitness). Si estás fuera de Bahía Blanca, podés optar por la modalidad Online de Lunes a Viernes.",
  },
  {
    question: "¿Cómo coordino un turno para una sede específica?",
    answer:
      "Es muy simple: hacés clic en el botón de WhatsApp de la sede que elijas en esta web y se abrirá directamente un mensaje predeterminado para escribirle a Virginia con el día y lugar deseado para confirmar horario.",
  },
  {
    question: "¿Cómo debo prepararme para la antropometría ISAK II?",
    answer:
      "Se recomienda asistir con ropa cómoda (short/calza deportiva corta y top en caso de mujeres), con un ayuno de comidas pesadas de 3 a 4 horas previas, bien hidratado/a y evitando actividad física intensa en las 12 horas anteriores para que la hidratación de los tejidos sea óptima.",
  },
  {
    question: "¿Hacés planes con dietas muy estrictas o restrictivas?",
    answer:
      "No. Mi enfoque se basa en la evidencia científica y en la sostenibilidad. El objetivo es aprender a nutrir el cuerpo según las demandas de tu deporte o rutina diaria sin prohibiciones innecesarias, logrando hábitos que puedas mantener toda la vida.",
  },
  {
    question: "¿Cuánto demora la entrega del plan nutricional?",
    answer:
      "El plan nutricional personalizado se entrega en formato digital de alta calidad dentro de las 48 a 72 hs hábiles posteriores a la consulta, acompañado de recetario y recomendaciones prácticas por WhatsApp.",
  },
];
