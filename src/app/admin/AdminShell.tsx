import Link from "next/link";
import Logo from "@/components/Logo";
import type { AdminCheck } from "@/lib/admin";
import s from "./turnos-admin.module.css";

type Current = "turnos" | "dias" | "solicitudes";

/** Encabezado y navegación del panel de la licenciada. */
export function AdminShell({
  current,
  eyebrow,
  title,
  script,
  lead,
  children,
}: {
  current: Current;
  eyebrow: string;
  title: string;
  script: string;
  lead?: string;
  children: React.ReactNode;
}) {
  const link = (key: Current, href: string, label: string) => (
    <Link href={href} className={current === key ? s.navActive : undefined} aria-current={current === key ? "page" : undefined}>
      {label}
    </Link>
  );
  return (
    <div className={s.page}>
      <header className={s.header}>
        <Logo />
        <nav aria-label="Panel" className={s.nav}>
          {link("turnos", "/admin", "Turnos")}
          {link("dias", "/admin/dias", "Días sin atención")}
          {link("solicitudes", "/admin/solicitudes", "Pedidos de datos")}
          <Link href="/admin/mediciones">Mediciones</Link>
          <Link href="/" className={s.navOutline}>Ver la web</Link>
        </nav>
      </header>
      <main className={s.wrap}>
        <div className={s.titleRow}>
          <div>
            <p className={s.eyebrow}>{eyebrow}</p>
            <h1 className={s.h1}>
              {title} <span className={s.script}>{script}</span>
            </h1>
            {lead && <p className={s.lead}>{lead}</p>}
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}

/** Mensaje cuando no se puede mostrar el panel (sin sesión, sin permiso, error). */
export function AdminBlocked({ check }: { check: Exclude<AdminCheck, { status: "ok" }> }) {
  const text: Record<typeof check.status, [string, string]> = {
    "no-config": ["Falta configurar Supabase", "Completá los datos en .env.local."],
    anon: ["Ingresá para continuar", "Esta sección es solo para la nutricionista."],
    forbidden: ["Sin acceso", "Esta cuenta no es administradora."],
    error: ["No pudimos verificar tu acceso", "Probá de nuevo en un rato."],
  };
  const [title, body] = text[check.status];
  return (
    <div className={s.page}>
      <header className={s.header}>
        <Logo />
      </header>
      <main className={s.wrap}>
        <h1 className={s.h1}>{title}</h1>
        <p className={s.lead}>{body}</p>
        {check.status === "anon" && (
          <p style={{ marginTop: 16 }}>
            <Link href="/mis-datos" className={s.btnDark}>Ingresar con Google →</Link>
          </p>
        )}
      </main>
    </div>
  );
}
