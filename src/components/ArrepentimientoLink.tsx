import Link from "next/link";
import { BUSINESS } from "@/config/business";

/**
 * Botón de arrepentimiento (Disposición 954/2025): solo hace falta si se empieza a cobrar online.
 * Hoy no se muestra: la reserva no tiene costo. Para activarlo, BUSINESS.onlinePaymentsEnabled = true.
 * REVISIÓN LEGAL: confirmar con un abogado el texto y el destino antes de activarlo.
 */
export default function ArrepentimientoLink({ className }: { className?: string }) {
  if (!BUSINESS.onlinePaymentsEnabled) return null;
  return (
    <Link href="/condiciones#arrepentimiento" className={className}>
      Botón de arrepentimiento
    </Link>
  );
}
