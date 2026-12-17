import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/Legal/LegalPage";
import { NUTRITIONIST_INFO } from "@/data/services";

export const metadata: Metadata = {
  title: "Condiciones de uso | Nutrición MVA",
  description: "Condiciones para reservar turnos y usar “Mi espacio” en la web de Nutrición MVA.",
};

export default function CondicionesPage() {
  const mail = NUTRITIONIST_INFO.email;
  return (
    <LegalPage title="Condiciones de" scriptWord="uso" updated="17 de diciembre de 2026">
      <p>
        Al usar esta web de la {NUTRITIONIST_INFO.name} aceptás estas condiciones. Son cortas: si tenés dudas,
        escribinos a <a href={`mailto:${mail}`}>{mail}</a>.
      </p>

      <h2>Turnos</h2>
      <ul>
        <li>Reservás un turno eligiendo servicio, modalidad, día y horario disponibles.</li>
        <li>Los datos que cargues tienen que ser tuyos y correctos, para poder contactarte.</li>
        <li>
          Si no podés asistir, avisá con anticipación por WhatsApp o mail, así el horario queda libre para
          otra persona.
        </li>
        <li>La licenciada puede reprogramar o cancelar un turno avisándote por los mismos medios.</li>
      </ul>

      <h2>“Mi espacio”</h2>
      <ul>
        <li>Entrás con tu cuenta de Google. Sos responsable de cuidar el acceso a esa cuenta.</li>
        <li>Ahí ves tus turnos y las mediciones que carga la licenciada después de cada consulta.</li>
        <li>No compartas tu acceso: los datos que ves ahí son tuyos y de salud.</li>
      </ul>

      <h2>La información de la web</h2>
      <p>
        Las recetas y los contenidos de la web son orientativos y no reemplazan una consulta. Cada plan se
        arma en forma personal durante la atención profesional.
      </p>

      <h2>Tus datos</h2>
      <p>
        Cómo guardamos y cuidamos tus datos está explicado en la{" "}
        <Link href="/privacidad">política de privacidad</Link>.
      </p>

      <h2>Cambios</h2>
      <p>
        Podemos actualizar estas condiciones. Cuando lo hagamos, cambiamos la fecha de arriba.
      </p>
    </LegalPage>
  );
}
