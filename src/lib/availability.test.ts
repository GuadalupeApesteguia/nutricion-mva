import { describe, expect, it } from "vitest";
import { canCancelOnline, dayBlockReason, getAvailableSlots, hoursUntil, isSlotBookable, nowInArgentina } from "./availability";

// Argentina es UTC-3 todo el año (sin horario de verano).
const AR = (iso: string) => new Date(`${iso}-03:00`);
const NOW = AR("2026-12-18T09:00:00"); // viernes 18/12/2026, 09:00
const times = (d: ReturnType<typeof getAvailableSlots>) => d.slots.map((s) => s.time);

describe("hora de Argentina", () => {
  it("usa la hora argentina, no la del servidor", () => {
    expect(nowInArgentina(new Date("2026-12-18T02:36:00Z"))).toEqual({ date: "2026-12-17", minutes: 23 * 60 + 36 });
  });
});

describe("días habilitados", () => {
  it("jueves presencial: no hay sede, no hay horarios", () => {
    const d = getAvailableSlots("2027-01-14", "primera-consulta-isak", "presencial", { now: NOW, busy: [] });
    expect(d.blocked).toBe("sin-sede");
    expect(d.slots).toEqual([]);
  });

  it("jueves online: sí hay horarios", () => {
    const d = getAvailableSlots("2027-01-14", "consulta-online", "online", { now: NOW, busy: [] });
    expect(d.blocked).toBeNull();
    expect(times(d).length).toBeGreaterThan(0);
  });

  it("25/12 (feriado) no se puede reservar, ni presencial ni online", () => {
    expect(getAvailableSlots("2026-12-25", "control-seguimiento", "presencial", { now: NOW, busy: [] }).blocked).toBe("feriado");
    const online = getAvailableSlots("2026-12-25", "consulta-online", "online", { now: NOW, busy: [] });
    expect(online.blocked).toBe("feriado");
    expect(online.slots).toEqual([]);
  });

  it("fines de semana cerrados", () => {
    expect(dayBlockReason("2027-01-16", "online", { now: NOW })).toBe("fin-de-semana");
  });

  it("fechas bloqueadas por la licenciada (vacaciones)", () => {
    const d = getAvailableSlots("2027-01-12", "consulta-online", "online", { now: NOW, busy: [], blockedDates: ["2027-01-12"] });
    expect(d.blocked).toBe("bloqueado");
    expect(d.slots).toEqual([]);
  });

  it("no deja reservar en el pasado", () => {
    expect(dayBlockReason("2026-12-10", "online", { now: NOW })).toBe("pasado");
  });
});

describe("horarios según la duración y el cierre de la sede", () => {
  it("lunes (Paraguay cierra 19:30), 60 min: no puede empezar a las 19:00", () => {
    const d = getAvailableSlots("2027-01-11", "primera-consulta-isak", "presencial", { now: NOW, busy: [] });
    expect(d.location?.id).toBe("paraguay");
    expect(times(d)).toContain("18:00");
    expect(times(d)).not.toContain("19:00");
    expect(times(d).at(-1)).toBe("18:00"); // con la grilla actual el último inicio es 18:00
  });

  it("viernes (Dubie 09:00–18:30), 30 min: de 09:30 a 18:00", () => {
    const d = getAvailableSlots("2027-01-15", "antropometria-exclusiva", "presencial", { now: NOW, busy: [] });
    expect(d.location?.id).toBe("dubie");
    expect(times(d)[0]).toBe("09:30"); // 08:30 es antes de que abra
    expect(times(d).at(-1)).toBe("18:00"); // 18:00 + 30 min = 18:30, justo al cierre
    expect(times(d)).not.toContain("19:00");
  });

  it("viernes, 40 min: 18:00 ya no entra (terminaría 18:40)", () => {
    const d = getAvailableSlots("2027-01-15", "control-seguimiento", "presencial", { now: NOW, busy: [] });
    expect(times(d)).not.toContain("18:00");
    expect(times(d).at(-1)).toBe("17:00");
  });

  it("miércoles (Pacífico desde las 14:00): no ofrece la mañana", () => {
    const d = getAvailableSlots("2027-01-13", "control-seguimiento", "presencial", { now: NOW, busy: [] });
    expect(times(d)[0]).toBe("14:00");
    expect(times(d)).not.toContain("11:30");
  });

  it("online: de 08:30 a 20:00, un turno de 45 min puede empezar a las 19:00", () => {
    const d = getAvailableSlots("2027-01-12", "consulta-online", "online", { now: NOW, busy: [] });
    expect(times(d)[0]).toBe("08:30");
    expect(times(d).at(-1)).toBe("19:00");
  });

  it("marca como ocupados los horarios que ya tienen turno", () => {
    const d = getAvailableSlots("2027-01-12", "consulta-online", "online", {
      now: NOW,
      busy: [{ date: "2027-01-12", time: "10:30" }],
    });
    expect(d.slots.find((s) => s.time === "10:30")?.status).toBe("ocupado");
    expect(d.slots.find((s) => s.time === "09:30")?.status).toBe("libre");
  });

  it("un servicio solo presencial no se ofrece online", () => {
    const d = getAvailableSlots("2027-01-12", "primera-consulta-isak", "online", { now: NOW, busy: [] });
    expect(d.slots).toEqual([]);
  });
});

describe("horarios de hoy", () => {
  it("a las 23:36 ya no queda ningún horario hoy", () => {
    const late = AR("2026-12-17T23:36:00"); // jueves 17/12
    const d = getAvailableSlots("2026-12-17", "consulta-online", "online", { now: late, busy: [] });
    expect(d.slots).toEqual([]);
  });

  it("oculta los horarios que ya pasaron y respeta el margen de anticipación", () => {
    const monday10 = AR("2026-12-21T10:00:00"); // lunes 21/12, 10:00; margen de 2 h
    const d = getAvailableSlots("2026-12-21", "consulta-online", "online", { now: monday10, busy: [], minLeadMinutes: 120 });
    expect(times(d)[0]).toBe("14:00"); // 11:30 ya queda a menos de 2 h
    expect(times(d)).not.toContain("08:30");
  });
});

describe("isSlotBookable (lo que valida el servidor)", () => {
  const ctx = { now: NOW, busy: [{ date: "2027-01-12", time: "10:30" }] };
  it("libre", () => expect(isSlotBookable("2027-01-12", "09:30", "consulta-online", "online", ctx)).toBe("ok"));
  it("ocupado", () => expect(isSlotBookable("2027-01-12", "10:30", "consulta-online", "online", ctx)).toBe("ocupado"));
  it("horario que no existe", () => expect(isSlotBookable("2027-01-12", "03:03", "consulta-online", "online", ctx)).toBe("no-disponible"));
});

describe("cancelación por la paciente", () => {
  const now = new Date("2026-12-21T12:00:00-03:00");
  it("calcula las horas que faltan en hora argentina", () => {
    expect(hoursUntil("2026-12-22", "12:00", now)).toBe(24);
    expect(hoursUntil("2026-12-21", "10:30", now)).toBeLessThan(0);
  });
  it("permite cancelar con 24 hs o más y no con menos", () => {
    expect(canCancelOnline("2026-12-22", "12:00", now, 24)).toBe(true);
    expect(canCancelOnline("2026-12-22", "11:30", now, 24)).toBe(false);
    expect(canCancelOnline("2026-12-30", "09:00", now, 24)).toBe(true);
  });
});
