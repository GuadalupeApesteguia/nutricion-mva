"use client";

import { useSyncExternalStore } from "react";
import type { Appointment } from "@/types/booking";
import {
  APPOINTMENTS_CHANGED_EVENT,
  STORAGE_KEY,
  getStoredAppointments,
} from "./storage";

// Lista vacía fija para el render del servidor (allá no hay localStorage).
const EMPTY: Appointment[] = [];

// useSyncExternalStore necesita recibir siempre el mismo objeto mientras
// los datos no cambien, así que guardamos el último resultado.
let cachedRaw: string | null | undefined;
let cachedList: Appointment[] = EMPTY;

function getSnapshot(): Appointment[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    // localStorage bloqueado: usamos lo que devuelva getStoredAppointments
  }
  if (raw !== cachedRaw || cachedList === EMPTY) {
    cachedRaw = raw;
    cachedList = getStoredAppointments();
    // getStoredAppointments puede haber guardado los turnos de ejemplo
    try {
      cachedRaw = localStorage.getItem(STORAGE_KEY);
    } catch {
      /* sin acceso */
    }
  }
  return cachedList;
}

function getServerSnapshot(): Appointment[] {
  return EMPTY;
}

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) onChange();
  };
  window.addEventListener(APPOINTMENTS_CHANGED_EVENT, onChange);
  window.addEventListener("storage", onStorage); // cambios desde otra pestaña
  return () => {
    window.removeEventListener(APPOINTMENTS_CHANGED_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/**
 * Turnos guardados en este navegador. Se actualiza solo cuando se guarda,
 * cambia o borra un turno (también desde otra pestaña).
 */
export function useStoredAppointments(): Appointment[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
