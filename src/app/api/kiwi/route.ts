import { NextResponse, type NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { AI_CHIP_KEYS, AI_MOODS, type AiChipKey, type AiReply } from "@/components/Kiwi/brain";
import { KIWI_SCHEMA, KIWI_SYSTEM } from "@/lib/kiwi-prompt";

export const maxDuration = 30;

// Se puede cambiar por otro modelo con la variable KIWI_MODEL (por ejemplo uno más económico).
const MODEL = process.env.KIWI_MODEL || "claude-opus-5-5";

const MAX_TURNS = 10;
const MAX_CHARS = 600;

// Límites de uso (por instancia del servidor: frenan abusos simples, no reemplazan
// el tope de gasto que se configura en la consola de Anthropic).
const WINDOW_MS = 10 * 60 * 1000;
const PER_IP = 20;
const GLOBAL_PER_HOUR = 600;
const hits = new Map<string, number[]>();
let globalHits: number[] = [];

function limited(ip: string): boolean {
  const now = Date.now();
  globalHits = globalHits.filter((t) => now - t < 60 * 60 * 1000);
  if (globalHits.length >= GLOBAL_PER_HOUR) return true;

  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= PER_IP) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  globalHits.push(now);
  if (hits.size > 5000) hits.clear();
  return false;
}

/** Deja solo los últimos mensajes de texto, empezando y terminando en uno de la persona. */
function cleanMessages(raw: unknown): Anthropic.MessageParam[] | null {
  if (!Array.isArray(raw)) return null;
  const out: Anthropic.MessageParam[] = [];
  for (const m of (raw as ({ role?: unknown; content?: unknown } | null)[]).slice(-MAX_TURNS)) {
    if (!m || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string") return null;
    const content = m.content.trim().slice(0, MAX_CHARS);
    if (content) out.push({ role: m.role, content });
  }
  while (out.length && out[0].role !== "user") out.shift();
  if (!out.length || out[out.length - 1].role !== "user") return null;
  return out;
}

/** Revisa lo que devolvió el modelo antes de mandarlo al navegador. */
function parseReply(text: string): AiReply | null {
  let data: Partial<AiReply>;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  const reply = typeof data.reply === "string" ? data.reply.trim().slice(0, 1200) : "";
  if (!reply) return null;
  const mood = AI_MOODS.find((m) => m === data.mood) ?? "happy";
  const chips = [
    ...new Set((Array.isArray(data.chips) ? data.chips : []).filter((c): c is AiChipKey => AI_CHIP_KEYS.includes(c as AiChipKey))),
  ].slice(0, 3);
  return { reply, mood, chips, start_booking: data.start_booking === true };
}

let client: Anthropic | null = null;

export async function POST(request: NextRequest) {
  // Solo desde esta misma web
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).host !== request.headers.get("host")) {
        return NextResponse.json({ error: "No permitido" }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "No permitido" }, { status: 403 });
    }
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: "ia_no_configurada" }, { status: 503 });
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "sin-ip";
  if (limited(ip)) {
    return NextResponse.json({ error: "demasiadas_consultas" }, { status: 429 });
  }

  let body: { messages?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Pedido inválido" }, { status: 400 });
  }
  const messages = cleanMessages(body?.messages);
  if (!messages) return NextResponse.json({ error: "Pedido inválido" }, { status: 400 });

  try {
    client ??= new Anthropic({ timeout: 20_000, maxRetries: 1 });
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 1500,
      system: KIWI_SYSTEM,
      messages,
      output_config: { effort: "low", format: { type: "json_schema", schema: KIWI_SCHEMA } },
    });

    // Si el modelo se niega a contestar, el chat sigue con sus respuestas guionadas.
    if (response.stop_reason === "refusal") {
      return NextResponse.json({ error: "sin_respuesta" }, { status: 422 });
    }
    const text = response.content.find((b): b is Anthropic.TextBlock => b.type === "text")?.text ?? "";
    const reply = parseReply(text);
    if (!reply) return NextResponse.json({ error: "sin_respuesta" }, { status: 502 });
    return NextResponse.json(reply);
  } catch (error) {
    console.error("[kiwi]", error instanceof Anthropic.APIError ? `${error.status} ${error.message}` : error);
    return NextResponse.json({ error: "ia_no_disponible" }, { status: 502 });
  }
}
