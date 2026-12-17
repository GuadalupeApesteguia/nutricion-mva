import Image from "next/image";
import Link from "next/link";
import s from "./inicio.module.css";
import t from "./turnero.module.css";
import Logo from "@/components/Logo";
import RecipeCard from "@/components/RecipeCard";
import InstagramIcon from "@/components/InstagramIcon";
import TurneroOnline from "@/components/BookingFlow/TurneroOnline";
import { FAQS, NUTRITIONIST_INFO, PRACTICE_LOCATIONS, SERVICES } from "@/data/services";

const TINTS = ["#f8e9e8", "#eaf5e5", "#f3ece1", "#f8e9e8"];
const sedes = PRACTICE_LOCATIONS.filter((loc) => loc.mapsUrl);
const whatsapp = `https://wa.me/${NUTRITIONIST_INFO.whatsappNumber}`;

function Arrow() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path d="M3 9 H15 M10 4 L15 9 L10 14" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export default function Home() {
  return (
    <main className={s.page}>
      <header className={s.header}>
        <div className={s.headerInner}>
          <Logo href="#inicio" />
          <nav aria-label="Principal" className={s.nav}>
            <a href="#inicio" className={s.navActive}>Inicio</a>
            <a href="#consultas">Consultas</a>
            <a href="#turnero">Turnos</a>
            <a href="#sobre">Sobre mí</a>
            <a href="#sedes">Sedes</a>
            <Link href="/mis-datos" className={s.navOutline}>Mi espacio</Link>
          </nav>
        </div>
      </header>

      {/* ---------- Portada ---------- */}
      <section id="inicio" className={s.hero}>
        <div className={s.heroInner}>
          <div className={s.heroText}>
            <p className={s.eyebrow}>LIC. EN NUTRICIÓN · BAHÍA BLANCA</p>
            <h1 className={s.h1}>
              Comer rico, <span className={s.scriptBig}>sin culpa</span> y con resultados que se miden.
            </h1>
            <p className={s.lead}>
              Planes personalizados, mediciones antropométricas y turnos online. Todo tu progreso, en un solo lugar.
            </p>
            <div className={s.actions}>
              <a href="#turnero" className={s.btnPink}>
                Reservar turno <Arrow />
              </a>
              <Link href="/mis-datos" className={s.btnGreen}>Mi espacio</Link>
            </div>
          </div>
          <RecipeCard />
        </div>
      </section>

      {/* ---------- Consultas ---------- */}
      <section id="consultas" className={s.blush}>
        <div className={s.wrap}>
          <p className={`${s.eyebrow} ${s.eyebrowRose}`}>TURNOS ONLINE</p>
          <h2 className={s.h2}>
            Elegí tu consulta y <span className={s.script}>reservá</span> en un minuto
          </h2>
          <div className={s.services}>
            {SERVICES.map((sv, i) => (
              <article key={sv.id} className={s.service}>
                <div className={s.serviceTop}>
                  <span className={s.num} style={{ background: TINTS[i % TINTS.length] }}>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className={s.dur}>{sv.duration.toUpperCase()}</span>
                </div>
                <h3 className={s.serviceName}>{sv.name}</h3>
                <p className={s.serviceText}>{sv.description}</p>
                <p className={s.modes}>
                  {sv.modalities.map((m) => (m === "online" ? "Online" : "Presencial")).join(" · ")}
                </p>
                <a href="#turnero" className={s.btnDark}>
                  Reservar <span aria-hidden="true">→</span>
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Turnero (funcional) ---------- */}
      <div className={`${s.turnero} ${t.turnero}`}>
        <TurneroOnline />
      </div>

      {/* ---------- Sobre mí ---------- */}
      <section id="sobre" className={s.section}>
        <div className={`${s.wrap} ${s.about}`}>
          <div className={s.photo}>
            <Image
              src="/nutrition_hero_banner.jpg"
              alt="Desayuno con frutas, cinta métrica y plicómetro"
              fill
              sizes="(max-width: 900px) 90vw, 380px"
              style={{ objectFit: "cover" }}
            />
          </div>
          <div className={s.aboutText}>
            <p className={s.hello}>Hola, soy Virginia</p>
            <p className={s.eyebrow}>{NUTRITIONIST_INFO.isakLevel.toUpperCase()}</p>
            <p className={s.body}>{NUTRITIONIST_INFO.bio}</p>
            <p className={s.body}>
              En cada consulta tomo medidas antropométricas para que veas cómo cambia tu cuerpo, no solo el peso. Todo
              queda guardado en tu espacio.
            </p>
            <ul className={s.creds}>
              {NUTRITIONIST_INFO.credentials.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ---------- Sedes ---------- */}
      <section id="sedes" className={s.sectionTight}>
        <div className={s.wrap}>
          <p className={s.eyebrow}>DÓNDE ATIENDO</p>
          <h2 className={s.h2}>
            Una sede para <span className={s.script}>cada día</span>
          </h2>
          <div className={s.sedes}>
            {sedes.map((loc) => (
              <article key={loc.id} className={s.sede}>
                <span className={s.day}>{loc.dayBadge}</span>
                <h3 className={s.sedeName}>{loc.name}</h3>
                <p className={s.sedeInfo}>{loc.address}</p>
                <p className={s.sedeInfo}>{loc.hours}</p>
                <a href={loc.mapsUrl} target="_blank" rel="noopener noreferrer" className={s.link}>
                  Ver en el mapa <span aria-hidden="true">→</span>
                </a>
              </article>
            ))}
            <article className={`${s.sede} ${s.sedeOnline}`}>
              <span className={s.day}>Lunes a viernes</span>
              <h3 className={s.sedeName}>Online, por videollamada</h3>
              <p className={s.sedeInfo}>Desde cualquier lugar del país o del exterior.</p>
              <a href="#turnero" className={s.link}>
                Reservar online <span aria-hidden="true">→</span>
              </a>
            </article>
          </div>
        </div>
      </section>

      {/* ---------- Para pacientes ---------- */}
      <section className={s.sectionTight}>
        <div className={`${s.wrap}`}>
          <div className={s.patients}>
            <div className={s.patientsText}>
              <p className={`${s.eyebrow} ${s.eyebrowGreen}`}>PARA PACIENTES</p>
              <h2 className={s.h2Small}>
                Tu evolución y tus turnos, <span className={`${s.script} ${s.scriptGreen}`}>en el celu</span>
              </h2>
              <p className={s.body}>Ingresá con tu cuenta de Google, con el mismo mail que usaste para reservar.</p>
              <Link href="/mis-datos" className={s.btnDark}>
                Ingresar a mi espacio <span aria-hidden="true">→</span>
              </Link>
            </div>
            <ul className={s.features}>
              <li>
                <p className={s.featureTitle}>Tus antropometrías</p>
                <p>Peso, pliegues, perímetros, masa muscular y grasa.</p>
              </li>
              <li>
                <p className={s.featureTitle}>Gráficos de evolución</p>
                <p>Mirá cómo cambia tu cuerpo de control en control.</p>
              </li>
              <li>
                <p className={s.featureTitle}>Tus turnos</p>
                <p>Tus próximas consultas, siempre a mano.</p>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* ---------- Preguntas frecuentes ---------- */}
      <section id="faqs" className={s.sectionTight}>
        <div className={`${s.wrap} ${s.faqWrap}`}>
          <h2 className={s.h2}>
            Preguntas <span className={s.script}>frecuentes</span>
          </h2>
          <div className={s.faqs}>
            {FAQS.map((f) => (
              <details key={f.question} className={s.faq}>
                <summary>{f.question}</summary>
                <p>{f.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <footer className={s.footer}>
        <div className={s.footerGrid}>
          <div>
            <span className={s.footerLogo}>mva</span>
            <p className={s.footerWord}>NUTRICIÓN</p>
          </div>
          <div>
            <p className={s.footerHead}>CONSULTORIO</p>
            <p>{NUTRITIONIST_INFO.address}</p>
            <p>Lunes a viernes, con turno</p>
          </div>
          <div>
            <p className={s.footerHead}>CONTACTO</p>
            <a href={NUTRITIONIST_INFO.instagramUrl} target="_blank" rel="noopener noreferrer" className={s.footerIg}>
              <InstagramIcon size={16} /> {NUTRITIONIST_INFO.handle}
            </a>
            <a href={whatsapp} target="_blank" rel="noopener noreferrer">
              WhatsApp {NUTRITIONIST_INFO.whatsappDisplay}
            </a>
            <a href={`mailto:${NUTRITIONIST_INFO.email}`}>{NUTRITIONIST_INFO.email}</a>
          </div>
        </div>
        <p className={s.copy}>
          © 2026 {NUTRITIONIST_INFO.name} ·{" "}
          <Link href="/privacidad" className={s.legal}>Privacidad</Link> ·{" "}
          <Link href="/condiciones" className={s.legal}>Condiciones</Link>
        </p>
      </footer>
    </main>
  );
}
