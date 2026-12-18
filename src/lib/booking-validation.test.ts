import { describe, expect, it } from "vitest";
import { validateBooking } from "./booking-validation";

const NOW = new Date("2026-12-18T09:00:00-03:00"); // viernes 18/12/2026
const ctx = (busy: { date: string; time: string }[] = [], blockedDates: string[] = []) => ({ now: NOW, busy, blockedDates });

// Lunes 11/01/2027, 10:30: sede Paraguay, un horario que entra de sobra.
const valid = () => ({
  serviceId: "primera-consulta-isak",
  modality: "presencial",
  date: "2027-01-11",
  time: "10:30",
  consent: true,
  patient: {
    fullName: "Ana Pérez",
    phone: "+54 9 291 123 4567",
    email: "Ana@Ejemplo.com",
    idNumber: "",
    sportOrGoal: "Running / Maratón / Trail",
    notes: "",
  },
});

describe("validateBooking", () => {
  it("acepta una reserva correcta (y el DNI puede ir vacío)", () => {
    const r = validateBooking(valid(), ctx());
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.appointment.date).toBe("2027-01-11");
      expect(r.appointment.patient.idNumber).toBe("");
    }
  });

  it("sin consentimiento → 400", () => {
    for (const consent of [undefined, false, "true", 1]) {
      const r = validateBooking({ ...valid(), consent }, ctx());
      expect(r).toMatchObject({ ok: false, status: 400 });
    }
  });

  it("horario ocupado → 409", () => {
    const r = validateBooking(valid(), ctx([{ date: "2027-01-11", time: "10:30" }]));
    expect(r).toMatchObject({ ok: false, status: 409 });
  });

  it("jueves presencial → 400", () => {
    const r = validateBooking({ ...valid(), serviceId: "control-seguimiento", date: "2027-01-14" }, ctx());
    expect(r).toMatchObject({ ok: false, status: 400 });
  });

  it("jueves online → ok", () => {
    const r = validateBooking({ ...valid(), serviceId: "consulta-online", modality: "online", date: "2027-01-14" }, ctx());
    expect(r.ok).toBe(true);
  });

  it("25/12 (feriado) → 400, también online", () => {
    const r = validateBooking({ ...valid(), serviceId: "consulta-online", modality: "online", date: "2026-12-25" }, ctx());
    expect(r).toMatchObject({ ok: false, status: 400 });
  });

  it("día bloqueado por la licenciada → 400", () => {
    const r = validateBooking(valid(), ctx([], ["2027-01-11"]));
    expect(r).toMatchObject({ ok: false, status: 400 });
  });

  it("menor sin datos del adulto responsable → 400", () => {
    const body = valid();
    expect(validateBooking({ ...body, patient: { ...body.patient, isMinor: true } }, ctx())).toMatchObject({ ok: false, status: 400 });
    expect(
      validateBooking({ ...body, patient: { ...body.patient, isMinor: true, guardianName: "Marta" } }, ctx())
    ).toMatchObject({ ok: false, status: 400 });
  });

  it("menor con adulto responsable → ok y se guardan los datos del adulto", () => {
    const body = valid();
    const r = validateBooking(
      { ...body, patient: { ...body.patient, isMinor: true, guardianName: "Marta Pérez", guardianDni: "20.123.456" } },
      ctx()
    );
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.appointment.patient).toMatchObject({ isMinor: true, guardianName: "Marta Pérez", guardianDni: "20.123.456" });
  });

  it("horario fuera de la grilla o que no entra antes del cierre → 400", () => {
    expect(validateBooking({ ...valid(), time: "03:03" }, ctx())).toMatchObject({ ok: false, status: 400 });
    expect(validateBooking({ ...valid(), time: "19:00" }, ctx())).toMatchObject({ ok: false, status: 400 }); // 60 min no entra antes de las 19:30
  });

  it("rechaza datos de contacto inválidos o demasiado largos", () => {
    const body = valid();
    expect(validateBooking({ ...body, patient: { ...body.patient, email: "no-es-mail" } }, ctx())).toMatchObject({ ok: false, status: 400 });
    expect(validateBooking({ ...body, patient: { ...body.patient, fullName: "" } }, ctx())).toMatchObject({ ok: false, status: 400 });
    expect(validateBooking({ ...body, patient: { ...body.patient, notes: "x".repeat(1001) } }, ctx())).toMatchObject({ ok: false, status: 400 });
  });

  it("rechaza cuerpos que no son un objeto", () => {
    for (const raw of [null, undefined, "x", 3, []]) {
      expect(validateBooking(raw, ctx())).toMatchObject({ ok: false, status: 400 });
    }
  });
});
