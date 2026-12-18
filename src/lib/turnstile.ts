// Cloudflare Turnstile: verificación del captcha en el servidor.
// Variables: TURNSTILE_SITE_KEY (pública, se pasa al formulario) y TURNSTILE_SECRET_KEY (solo servidor).
// Sin claves el captcha queda desactivado y se avisa en el log; el formulario sigue funcionando.

let warned = false;

export const turnstileSiteKey = (): string | null => process.env.TURNSTILE_SITE_KEY || null;

export function turnstileEnabled(): boolean {
  return Boolean(process.env.TURNSTILE_SECRET_KEY);
}

export async function verifyTurnstile(token: unknown, ip: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    if (!warned) {
      warned = true;
      console.warn("[turnstile] TURNSTILE_SECRET_KEY no está configurada: el captcha está desactivado.");
    }
    return true;
  }
  if (typeof token !== "string" || !token || token.length > 4096) return false;

  try {
    const body = new URLSearchParams({ secret, response: token });
    if (ip && ip !== "sin-ip") body.set("remoteip", ip);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(5000),
    });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch (error) {
    // Si Cloudflare no responde no dejamos pasar: es mejor pedir que reintente.
    console.error("[turnstile] no se pudo verificar:", error instanceof Error ? error.message : error);
    return false;
  }
}
