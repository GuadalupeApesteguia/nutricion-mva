import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { SUPABASE_KEY, SUPABASE_URL, isSupabaseConfigured } from "@/lib/supabase/config";

// Next.js 16: "proxy" es el nuevo nombre de "middleware".
// Mantiene viva la sesión de Supabase (refresca el token en las cookies)
// solo en las páginas del área de pacientes.
export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  // Si Supabase devuelve al inicio con "?code=..." (pasa cuando
  // /auth/callback no está en "Redirect URLs"), completamos el ingreso igual.
  if (pathname === "/") {
    const code = searchParams.get("code");
    if (!code) return NextResponse.next();
    const url = request.nextUrl.clone();
    url.pathname = "/auth/callback";
    return NextResponse.redirect(url);
  }

  let response = NextResponse.next({ request });
  if (!isSupabaseConfigured) return response;

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
        Object.entries(headers ?? {}).forEach(([key, value]) =>
          response.headers.set(key, value)
        );
      },
    },
  });

  // Refresca la sesión si hace falta (no borrar esta línea).
  await supabase.auth.getUser();

  return response;
}

export const config = {
  matcher: ["/", "/mis-datos/:path*", "/auth/:path*", "/admin/:path*"],
};
