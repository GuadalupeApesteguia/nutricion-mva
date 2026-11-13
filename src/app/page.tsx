// Versión de prueba estilo voit.com.ar (solo títulos).
// La página original está en page.original.tsx.bak
import Link from "next/link";
import s from "./voit.module.css";
import TurneroOnline from "@/components/BookingFlow/TurneroOnline";
import { PRACTICE_LOCATIONS } from "@/data/services";
import HeroPlate3D from "@/components/HeroPlate3D";
import RevealTitle, { type TitleSegment } from "@/components/RevealTitle";

// Sedes presenciales (las que tienen ubicación en Google Maps)
const sedes = PRACTICE_LOCATIONS.filter((loc) => loc.mapsUrl);

function SedesCards() {
  return (
    <div className={s.sedesGrid}>
      {sedes.map((loc) => (
        <article key={loc.id} className={s.sedeCard}>
          <div className={s.sedeMap}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={loc.image} alt={loc.name} loading="lazy" />
          </div>
          <div className={s.sedeBody}>
            <h3 className={s.sedeName}>{loc.name}</h3>
            <a
              href={loc.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={s.sedeAddress}
            >
              {loc.address}
            </a>
          </div>
        </article>
      ))}
    </div>
  );
}

const sections: { id: string; label: string; title: TitleSegment[] }[] = [
  { id: "sedes", label: "Sedes", title: [{ text: "¿Dónde y cuándo" }, { text: "atiendo", em: true }, { text: "?" }] },
  { id: "servicios", label: "Servicios", title: [{ text: "Planes a medida de" }, { text: "tus objetivos", em: true }, { text: "." }] },
  { id: "sobre-mi", label: "El método", title: [{ text: "Nutrición basada en" }, { text: "ciencia", em: true }, { text: "." }] },
  { id: "preparacion", label: "Preparación", title: [{ text: "Cómo prepararte para tu" }, { text: "antropometría", em: true }, { text: "." }] },
  { id: "faqs", label: "FAQ", title: [{ text: "Preguntas" }, { text: "frecuentes", em: true }, { text: "." }] },
];

export default function Home() {
  return (
    <main className={s.page}>
      <header className={s.header}>
        <div className={`${s.wrap} ${s.headerInner}`}>
          <a href="#" className={s.logo}>
            mva<span>.</span>
          </a>
          <nav className={s.nav}>
            <a href="#" className={s.active}>Inicio</a>
            <a href="#sedes">Sedes</a>
            <a href="#servicios">Servicios</a>
            <a href="#turnero">Turnos</a>
            <a href="#sobre-mi">El método</a>
          </nav>
          <div className={s.headerActions}>
            <Link href="/mis-datos" className={s.btnGhost}>Ver mis datos</Link>
            <a href="#turnero" className={s.btn}>Reservar turno →</a>
          </div>
        </div>
      </header>

      <section className={`${s.wrap} ${s.hero}`}>
        <div className={s.blobs} aria-hidden="true">
          <span className={s.blobPink} />
          <span className={s.blobBlue} />
        </div>
        <div className={s.heroGrid}>
          <div>
            <h1 className={s.h1}>
              {["Llegá", "a", "donde"].map((w, i) => (
                <span key={w}>
                  <span className={s.word} style={{ animationDelay: `${i * 90}ms` }}>
                    {w}
                  </span>{" "}
                </span>
              ))}
              <em className={s.word} style={{ animationDelay: "300ms" }}>
                querés estar
              </em>
              <span className={s.word} style={{ animationDelay: "420ms" }}>.</span>
            </h1>
            <div className={s.actions}>
              <a href="#turnero" className={s.btn}>Reservar turno →</a>
              <a href="#servicios" className={s.btnGhost}>Ver servicios</a>
            </div>
          </div>
          <HeroPlate3D />
        </div>
      </section>

      {sections.map((x, i) => (
        <div key={x.id}>
          <section id={x.id} className={s.wrap}>
            <div className={s.section}>
              <RevealTitle
                eyebrow={`${String(i + 1).padStart(2, "0")} · ${x.label}`}
                segments={x.title}
                className={s.h2}
              />
              {x.id === "sedes" && <SedesCards />}
            </div>
          </section>
          {/* Turnero original (funcional) después de Servicios */}
          {x.id === "servicios" && (
            <div className={s.turnero}>
              <TurneroOnline />
            </div>
          )}
        </div>
      ))}

      <footer className={s.wrap}>
        <div className={s.footer}>
          <span>Nutrición · Bahía Blanca · Argentina</span>
          <span>© 2026 mva.</span>
        </div>
      </footer>
    </main>
  );
}
