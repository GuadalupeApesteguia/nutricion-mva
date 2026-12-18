import Link from "next/link";
import s from "@/app/inicio.module.css";
import InstagramIcon from "@/components/InstagramIcon";
import { BUSINESS } from "@/config/business";
import { AAIP_FOOTER_LINE } from "@/config/legal";
import ArrepentimientoLink from "@/components/ArrepentimientoLink";
import { NUTRITIONIST_INFO, PRACTICE_LOCATIONS } from "@/data/services";

const whatsapp = `https://wa.me/${NUTRITIONIST_INFO.whatsappNumber}`;

/** "martes, miércoles y viernes" */
function listWithY(items: string[]): string {
  return items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} y ${items[items.length - 1]}`;
}

// Sale de la lista de sedes: si cambia un día, el pie se actualiza solo.
const mainSite = PRACTICE_LOCATIONS.find((l) => l.id === "paraguay")!;
const otherDays = PRACTICE_LOCATIONS.filter((l) => l.weekday !== null && l.id !== mainSite.id).map((l) =>
  l.day.toLowerCase()
);

/** Pie de página de todo el sitio: identificación del prestador, datos de contacto y enlaces legales. */
export default function SiteFooter() {
  return (
    <footer className={s.footer}>
      <div className={s.footerGrid}>
        <div>
          <span className={s.footerLogo}>mva</span>
          <p className={s.footerWord}>NUTRICIÓN</p>
          <p className={s.footerId}>
            {BUSINESS.professionalName} · Lic. en Nutrición
            {BUSINESS.matricula && <> · {BUSINESS.matricula}</>}
            {BUSINESS.cuit && (
              <>
                <br />
                CUIT {BUSINESS.cuit}
              </>
            )}
          </p>
        </div>
        <div>
          <p className={s.footerHead}>CONSULTORIO</p>
          <p>{NUTRITIONIST_INFO.address}</p>
          <p>
            {mainSite.day}, con turno · Otras sedes: {listWithY(otherDays)}
          </p>
          <p>Online: lunes a viernes</p>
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
      <div className={s.copy}>
        <p className={s.copyLine}>
          © {new Date().getFullYear()} {NUTRITIONIST_INFO.name}
          <Link href="/privacidad" className={s.footerLink}>
            Privacidad
          </Link>
          <Link href="/condiciones" className={s.footerLink}>
            Condiciones
          </Link>
          <ArrepentimientoLink className={s.footerLink} />
        </p>
        <p className={s.aaipLine}>
          <Link href="/privacidad#tus-derechos" className={s.footerLink}>
            {AAIP_FOOTER_LINE}
          </Link>
        </p>
      </div>
    </footer>
  );
}
