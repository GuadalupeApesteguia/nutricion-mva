import Link from "next/link";
import s from "./Logo.module.css";

/** Logo de la marca: "mva" en cursiva, el plato y NUTRICIÓN. */
export default function Logo({ href = "/", small = false }: { href?: string; small?: boolean }) {
  return (
    <Link href={href} aria-label="mva nutrición, inicio" className={`${s.logo} ${small ? s.small : ""}`}>
      <span className={s.script}>mva</span>
      <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true" className={s.mark}>
        <circle cx="15" cy="15" r="13" fill="#a88b5e" />
        <circle cx="17" cy="14" r="10.5" fill="#b5dda8" />
        <circle cx="17" cy="14" r="4.5" fill="#e4f3de" />
        <circle cx="17" cy="14" r="13.5" fill="none" stroke="#dda9a7" strokeWidth="1.4" />
      </svg>
      <span className={s.word}>NUTRICIÓN</span>
    </Link>
  );
}
