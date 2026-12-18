import { beforeEach, describe, expect, it, vi } from "vitest";

// El pedido llega a la API real; solo se reemplaza la base de datos por una falsa.
const state = vi.hoisted(() => ({
  busy: [] as { appointment_date: string; appointment_time: string }[],
  rpcError: null as null | { code: string; message: string },
  rpc: vi.fn(),
}));

vi.mock("@/lib/supabase/config", () => ({ isSupabaseConfigured: true }));
vi.mock("@/lib/supabase/anon", () => ({
  createAnonClient: () => ({
    from: (table: string) => ({
      select: () => {
        const rows = table === "appointments" ? state.busy : [];
        const result = { data: rows, error: null };
        return { eq: async () => result, gte: async () => result };
      },
    }),
    rpc: async (...args: unknown[]) => {
      state.rpc(...args);
      return { error: state.rpcError };
    },
  }),
}));

import { POST } from "./route";
import { resetRateLimits } from "@/lib/rate-limit";

const body = () => ({
  serviceId: "primera-consulta-isak",
  modality: "presencial",
  date: "2027-01-11", // lunes
  time: "10:30",
  consent: true,
  patient: { fullName: "Ana Pérez", phone: "2911234567", email: "ana@ejemplo.com", idNumber: "", sportOrGoal: "" },
});

let n = 0;
function post(payload: unknown) {
  n += 1;
  return POST(
    new Request("http://localhost/api/appointments", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": `10.0.0.${n}` },
      body: JSON.stringify(payload),
    })
  );
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-18T12:00:00Z"));
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  state.busy = [];
  state.rpcError = null;
  state.rpc.mockClear();
  resetRateLimits();
  delete process.env.RESEND_API_KEY;
  delete process.env.TURNSTILE_SECRET_KEY;
});

describe("POST /api/appointments", () => {
  it("reserva y guarda turno + consentimiento juntos", async () => {
    const res = await post(body());
    expect(res.status).toBe(200);
    expect(state.rpc).toHaveBeenCalledTimes(1);
    const [fn, args] = state.rpc.mock.calls[0] as [string, { p_appointment: { email: string }; p_consent: { consent_text_hash: string; policy_version: string } }];
    expect(fn).toBe("book_appointment");
    expect(args.p_appointment.email).toBe("ana@ejemplo.com");
    expect(args.p_consent.consent_text_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(args.p_consent.policy_version).toBeTruthy();
  });

  it("sin consentimiento → 400 y no toca la base", async () => {
    const res = await post({ ...body(), consent: false });
    expect(res.status).toBe(400);
    expect(state.rpc).not.toHaveBeenCalled();
  });

  it("horario ocupado → 409", async () => {
    state.busy = [{ appointment_date: "2027-01-11", appointment_time: "10:30:00" }];
    const res = await post(body());
    expect(res.status).toBe(409);
    expect(state.rpc).not.toHaveBeenCalled();
  });

  it("si se ocupa justo en el medio (índice único de la base) → 409", async () => {
    state.rpcError = { code: "23505", message: "duplicate key" };
    const res = await post(body());
    expect(res.status).toBe(409);
  });

  it("jueves presencial → 400", async () => {
    const res = await post({ ...body(), serviceId: "control-seguimiento", date: "2027-01-14" });
    expect(res.status).toBe(400);
    expect(state.rpc).not.toHaveBeenCalled();
  });

  it("menor sin responsable → 400", async () => {
    const b = body();
    const res = await post({ ...b, patient: { ...b.patient, isMinor: true } });
    expect(res.status).toBe(400);
    expect(state.rpc).not.toHaveBeenCalled();
  });

  it("con Turnstile configurado, sin token → 400", async () => {
    process.env.TURNSTILE_SECRET_KEY = "secreta-de-prueba";
    const res = await post(body());
    expect(res.status).toBe(400);
    expect(state.rpc).not.toHaveBeenCalled();
  });

  it("frena el exceso de pedidos con el mismo mail → 429", async () => {
    const codes: number[] = [];
    for (let i = 0; i < 7; i++) codes.push((await post({ ...body(), consent: false })).status);
    expect(codes.slice(0, 5)).toEqual([400, 400, 400, 400, 400]);
    expect(codes.slice(5)).toEqual([429, 429]);
  });

  it("un cuerpo que no es JSON → 400", async () => {
    const res = await POST(new Request("http://localhost/api/appointments", { method: "POST", body: "no json" }));
    expect(res.status).toBe(400);
  });
});
