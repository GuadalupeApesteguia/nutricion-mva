import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/Legal/LegalPage";
import { BUSINESS } from "@/config/business";
import { policyDateLabel } from "@/config/legal";
import { SERVICES } from "@/data/services";

export const metadata: Metadata = {
  title: "Condiciones de uso | Nutrición MVA",
  description: "Condiciones para reservar turnos y usar “Mi espacio” en la web de Nutrición MVA.",
  alternates: { canonical: "/condiciones" },
};

const money = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });

export default function CondicionesPage() {
  const mail = BUSINESS.email;
  const prices = BUSINESS.prices;
  return (
    <LegalPage title="Condiciones de" scriptWord="uso" updated={policyDateLabel()}>
      <p>
        Al usar esta web aceptás estas condiciones. Son cortas: si tenés dudas, escribinos a{" "}
        <a href={`mailto:${mail}`}>{mail}</a>.
      </p>

      <h2>Quién presta el servicio</h2>
      <ul>
        <li>
          <strong>{BUSINESS.professionalName}</strong>, {BUSINESS.degree}
          {BUSINESS.matricula && <> (matrícula {BUSINESS.matricula})</>}.
        </li>
        {BUSINESS.cuit && <li>CUIT: {BUSINESS.cuit}</li>}
        <li>Domicilio: {BUSINESS.legalAddress}.</li>
      </ul>

      <h2>Turnos</h2>
      <ul>
        <li>Reservás un turno eligiendo servicio, modalidad, día y horario disponibles.</li>
        <li>Los datos que cargues tienen que ser tuyos y correctos, para poder contactarte.</li>
        <li>La licenciada puede reprogramar o cancelar un turno avisándote por los mismos medios.</li>
      </ul>

      <h2>Honorarios</h2>
      {prices ? (
        <>
          <table style={{ borderCollapse: "collapse", margin: "0 0 12px" }}>
            <tbody>
              {SERVICES.filter((s) => prices[s.id] !== undefined).map((s) => (
                <tr key={s.id}>
                  <td style={{ padding: "6px 24px 6px 0" }}>{s.name}</td>
                  <td style={{ padding: "6px 0", fontWeight: 500 }}>{money.format(prices[s.id])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : (
        <p>Consultá los honorarios por WhatsApp antes de reservar.</p>
      )}
      {BUSINESS.acceptsInsurance !== null && (
        <p>
          {BUSINESS.acceptsInsurance
            ? "Se aceptan obras sociales y prepagas. Consultá por WhatsApp cuáles."
            : "No se trabaja con obras sociales ni prepagas."}
        </p>
      )}
      <p>Reservar el turno en la web no tiene costo.</p>

      <h2>Cancelación y ausencias</h2>
      {/* REVISIÓN LEGAL: texto redactado por el desarrollo; sin multas ni cargos */}
      <ul>
        <li>
          Si no podés asistir, avisá por WhatsApp o por correo con al menos {BUSINESS.cancellationHours} horas de
          anticipación, así el horario queda libre para otra persona.
        </li>
        <li>
          Si no te presentás y no avisaste, el turno se da por perdido y vas a tener que reservar uno nuevo. Si hubo un
          imprevisto, escribinos y lo vemos.
        </li>
      </ul>

      <h2>“Mi espacio”</h2>
      <ul>
        <li>Entrás con tu cuenta de Google. Sos responsable de cuidar el acceso a esa cuenta.</li>
        <li>Ahí ves tus turnos y las mediciones que carga la licenciada después de cada consulta.</li>
        <li>No compartas tu acceso: los datos que ves ahí son tuyos y de salud.</li>
      </ul>

      <h2>La información de la web</h2>
      <p>
        Las recetas y los contenidos de la web son orientativos y no reemplazan una consulta. Cada plan se arma en forma
        personal durante la atención profesional.
      </p>

      <h2 id="arrepentimiento">Botón de arrepentimiento</h2>
      {/* REVISIÓN LEGAL: texto redactado por el desarrollo (Disposición 954/2025) */}
      <p>
        Hoy la reserva no tiene costo online y la podés cancelar en cualquier momento. Si en el futuro se cobran
        servicios por la web, vas a encontrar acá el botón de arrepentimiento para revocar la contratación.
      </p>

      <h2>Ley aplicable y jurisdicción</h2>
      {/* REVISIÓN LEGAL: texto redactado por el desarrollo */}
      <p>
        Se aplica la ley argentina. Ante cualquier reclamo, podés acudir a la justicia del lugar donde vivís, como
        establece la Ley 24.240 de Defensa del Consumidor.
      </p>

      <h2>Tus datos</h2>
      <p>
        Cómo guardamos y cuidamos tus datos está explicado en la <Link href="/privacidad">política de privacidad</Link>.
      </p>

      <h2>Cambios</h2>
      <p>Podemos actualizar estas condiciones. Cuando lo hagamos, cambiamos la fecha de arriba.</p>
    </LegalPage>
  );
}
