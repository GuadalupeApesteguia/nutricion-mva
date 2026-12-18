import { splitLink } from "@/config/legal";

/** Texto con un enlace [texto](/ruta): el enlace se abre en pestaña nueva para no perder lo que se cargó. */
export default function TextWithLink({ text }: { text: string }) {
  const parts = splitLink(text);
  if (!parts) return <>{text}</>;
  return (
    <>
      {parts.before}
      <a
        href={parts.href}
        target="_blank"
        rel="noopener"
        style={{ color: "var(--primary-800)", fontWeight: 700, textDecoration: "underline" }}
      >
        {parts.label}
      </a>
      {parts.after}
    </>
  );
}
