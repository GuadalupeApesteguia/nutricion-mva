import Link from "next/link";
import Logo from "@/components/Logo";
import SiteFooter from "@/components/SiteFooter";
import s from "./Legal.module.css";

export default function LegalPage({
  title,
  scriptWord,
  updated,
  children,
}: {
  title: string;
  scriptWord: string;
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <div className={s.page}>
      <header className={s.header}>
        <Logo />
        <Link href="/" className={s.back}>
          ← Volver al inicio
        </Link>
      </header>
      <main className={s.wrap}>
        <p className={s.eyebrow}>NUTRICIÓN MVA</p>
        <h1 className={s.h1}>
          {title} <span className={s.script}>{scriptWord}</span>
        </h1>
        <p className={s.updated}>Última actualización: {updated}</p>
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
