// Datos públicos del proyecto de Supabase (se cargan en .env.local).
// La "publishable key" (o "anon key") es pública por diseño: la seguridad
// la dan las reglas de acceso (RLS) de la base de datos.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  "";

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);
