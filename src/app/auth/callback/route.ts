import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Google vuelve acá después de que la persona elige su cuenta.
// Canjeamos el código por una sesión y la mandamos a "Mis datos".
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  // Supabase o Google pueden devolver un error en vez del código
  const providerError =
    searchParams.get("error_description") ?? searchParams.get("error");
  if (providerError) {
    console.error("[auth/callback] error del proveedor:", providerError);
    return redirectWithError(origin, providerError);
  }

  if (!code) {
    console.error("[auth/callback] llegó sin código");
    return redirectWithError(origin, "Google no devolvió el código de acceso.");
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      console.error("[auth/callback] exchangeCodeForSession:", error.message);
      return redirectWithError(origin, error.message);
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[auth/callback] excepción:", msg);
    return redirectWithError(origin, msg);
  }

  return NextResponse.redirect(`${origin}/mis-datos`);
}

function redirectWithError(origin: string, reason: string) {
  const url = new URL("/mis-datos", origin);
  url.searchParams.set("error", "login");
  url.searchParams.set("motivo", reason.slice(0, 200));
  return NextResponse.redirect(url);
}

