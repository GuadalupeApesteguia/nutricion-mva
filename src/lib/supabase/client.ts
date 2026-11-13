import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_KEY, SUPABASE_URL } from "./config";

// Cliente para usar en componentes del navegador ("use client").
export function createClient() {
  return createBrowserClient(SUPABASE_URL, SUPABASE_KEY);
}
