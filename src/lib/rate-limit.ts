// Límite de pedidos en memoria (ventana deslizante).
//
// ⚠️ Es "mejor esfuerzo": en Vercel cada instancia serverless tiene su propia memoria, así que
// el límite real es por instancia y se reinicia en cada arranque en frío. Frena ráfagas y
// scripts simples; el freno principal contra el spam es Cloudflare Turnstile + el índice único
// de horarios. Para un límite estricto haría falta un almacén compartido (p. ej. Upstash).
const hits = new Map<string, number[]>();
const MAX_KEYS = 5000;

/** true si el pedido pasa; false si se superó el máximo en la ventana. Cuenta solo los que pasan. */
export function allow(key: string, max: number, windowMs: number, now = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);

  if (hits.size > MAX_KEYS) {
    for (const [k, v] of hits) {
      if (v.every((t) => now - t >= windowMs)) hits.delete(k);
    }
  }
  return true;
}

export function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "sin-ip";
}

/** Solo para los tests. */
export function resetRateLimits() {
  hits.clear();
}
