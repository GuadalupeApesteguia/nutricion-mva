// Quién es administradora, chequeado SIEMPRE en el servidor (nunca por algo que mande el navegador).
// La lista vive en la tabla `admins` de Supabase; además cada escritura del panel pasa por las
// reglas RLS de la base, que vuelven a comprobarlo en cada operación.
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export type AdminCheck =
  | { status: "ok"; supabase: SupabaseClient; email: string }
  | { status: "no-config" | "anon" }
  | { status: "forbidden"; email: string }
  | { status: "error"; message: string };

export async function checkAdmin(): Promise<AdminCheck> {
  if (!isSupabaseConfigured) return { status: "no-config" };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const email = auth.user?.email?.toLowerCase();
  if (!email) return { status: "anon" };

  const { data, error } = await supabase.from("admins").select("email").eq("email", email).maybeSingle();
  if (error) return { status: "error", message: error.message };
  if (!data) return { status: "forbidden", email };
  return { status: "ok", supabase, email };
}
