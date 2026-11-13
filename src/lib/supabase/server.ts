import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { SUPABASE_KEY, SUPABASE_URL } from "./config";

// Cliente para componentes de servidor, rutas y acciones.
// Se crea uno nuevo por pedido (nunca se comparte entre usuarios).
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // En componentes de servidor no se pueden escribir cookies;
          // el proxy (src/proxy.ts) se encarga de refrescar la sesión.
        }
      },
    },
  });
}
