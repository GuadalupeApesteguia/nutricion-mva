import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/Legal/LegalPage";
import { BUSINESS } from "@/config/business";
import { AAIP_LEGEND, DATA_REQUEST_DEADLINES, RETENTION_TEXT, policyDateLabel } from "@/config/legal";
import { NUTRITIONIST_INFO } from "@/data/services";

export const metadata: Metadata = {
  title: "Política de privacidad | Nutrición MVA",
  description: "Qué datos guarda la web de Nutrición MVA, para qué, dónde y cómo pedir verlos, corregirlos o borrarlos.",
  alternates: { canonical: "/privacidad" },
};

// Cada vez que se cambie este texto hay que subir BUSINESS.privacyPolicyVersion (src/config/business.ts):
// así se vuelve a pedir el consentimiento a quienes ya lo dieron.
export default function PrivacidadPage() {
  const mail = BUSINESS.email;
  return (
    <LegalPage title="Política de" scriptWord="privacidad" updated={policyDateLabel()}>
      <p>
        Acá contamos qué datos guardamos, para qué los usamos, dónde se guardan y cómo podés pedir verlos,
        corregirlos o borrarlos.
      </p>

      <h2>Quién es la responsable</h2>
      <ul>
        <li>
          <strong>{BUSINESS.professionalName}</strong>, {BUSINESS.degree}
          {BUSINESS.matricula && <> (matrícula {BUSINESS.matricula})</>}.
        </li>
        {BUSINESS.cuit && <li>CUIT: {BUSINESS.cuit}</li>}
        <li>Domicilio: {BUSINESS.legalAddress}.</li>
        <li>
          Correo: <a href={`mailto:${mail}`}>{mail}</a>
        </li>
      </ul>
      {/* COMPLETAR: cuando se inscriba la base, cargar el número en BUSINESS.rnbdNumber (src/config/business.ts) */}
      {BUSINESS.rnbdNumber && (
        <p>
          Base de datos inscripta en el Registro Nacional de Bases de Datos Personales con el N°{" "}
          {BUSINESS.rnbdNumber}.
        </p>
      )}

      <h2>Qué datos guardamos</h2>
      <ul>
        <li>
          <strong>Cuando reservás un turno:</strong> nombre y apellido, celular, correo electrónico
          {BUSINESS.dniRequired
            ? ", DNI o pasaporte (lo pedimos para identificarte y registrarte en la historia clínica)"
            : ", DNI o pasaporte (es opcional: si lo cargás, lo usamos para identificarte en la consulta)"}
          , tu objetivo o deporte, los comentarios que escribas, el servicio, la modalidad, la fecha y la hora.
          {/* REVISIÓN LEGAL: si dniRequired pasa a true, revisar la finalidad del DNI */}
        </li>
        <li>
          <strong>Si el turno es de una persona menor de 18 años:</strong> también el nombre y el DNI del adulto
          responsable.
        </li>
        <li>
          <strong>Tu consentimiento:</strong> guardamos cuándo lo diste, a qué versión de esta política y el texto
          exacto que aceptaste.
        </li>
        <li>
          <strong>Tus pedidos sobre tus datos:</strong> si pedís verlos, corregirlos o borrarlos, guardamos el
          pedido y cómo se resolvió.
        </li>
        <li>
          <strong>Cuando entrás con Google a “Mi espacio”:</strong> tu nombre, tu correo y tu foto de perfil de
          Google. No recibimos ni guardamos tu contraseña.
        </li>
        <li>
          <strong>Después de cada consulta:</strong> las mediciones y notas que carga la licenciada (peso, talla,
          pliegues, perímetros, porcentaje de grasa y masa muscular).
        </li>
      </ul>
      <p>
        Las mediciones y tu objetivo son datos de salud, que la ley considera sensibles. Por eso los tratamos con
        secreto profesional.
      </p>

      <h2>Para qué los usamos</h2>
      <ul>
        <li>Organizar y confirmar tus turnos, y avisarte por correo o WhatsApp si hace falta.</li>
        <li>Mostrarte tus turnos y la evolución de tus mediciones en “Mi espacio”.</li>
        <li>Hacer el seguimiento nutricional de tu plan.</li>
      </ul>
      <p>No vendemos ni compartimos tus datos con fines publicitarios.</p>

      <h2>Con qué base legal los usamos</h2>
      <p>
        Con tu consentimiento expreso, que das marcando la casilla al reservar un turno y al entrar a “Mi espacio”,
        y con el secreto profesional que rige la relación entre profesional y paciente. Si no das el consentimiento no
        podemos reservarte el turno.
      </p>

      <h2>Quién puede verlos</h2>
      <p>
        Solo vos y la {NUTRITIONIST_INFO.name}. Cada paciente ve únicamente sus propios datos. Para que la web
        funcione usamos proveedores externos que guardan o procesan los datos en nuestro nombre (los detallamos en
        el punto siguiente).
      </p>

      <h2>Transferencia internacional de datos</h2>
      <p>Estos proveedores están fuera de la Argentina, por eso tus datos pueden guardarse o procesarse allí:</p>
      <ul>
        {BUSINESS.dataProcessors.map((p) => (
          <li key={p.name}>
            <strong>{p.name}</strong> ({p.country}): {p.purpose}.
          </li>
        ))}
      </ul>
      {/* REVISIÓN LEGAL: texto redactado por el desarrollo; verificar con un abogado */}
      <p>
        La transferencia se hace con tu consentimiento expreso. Aceptamos los acuerdos de tratamiento de datos de
        cada proveedor.
      </p>

      <h2>El asistente Kiwi</h2>
      {/* REVISIÓN LEGAL: texto redactado por el desarrollo; verificar con un abogado */}
      {BUSINESS.kiwiAiEnabled ? (
        <>
          <p>
            Kiwi responde con información general del consultorio. Sus preguntas libres las contesta una
            inteligencia artificial de <strong>Google (Gemini, Estados Unidos)</strong>: lo que escribas en el chat se
            envía a Google para generar la respuesta y Google puede usarlo para mejorar sus servicios.
          </p>
          <p>
            No le escribas datos que te identifiquen (nombre, DNI, teléfono, correo) ni información sensible de tu
            salud. Si compartís por tu cuenta datos como tu peso, tu deporte o tu objetivo para recibir una orientación,
            se envían también a Google. Los datos que cargás para reservar un turno no se envían nunca a la
            inteligencia artificial. Sus respuestas son orientativas y no reemplazan la consulta.
          </p>
        </>
      ) : (
        <p>El asistente Kiwi responde con información general del consultorio. No le escribas datos de salud.</p>
      )}

      <h2>Menores de edad</h2>
      <p>
        Si el turno es de una persona menor de 18 años, el consentimiento lo dan su madre, su padre o su responsable,
        y guardamos sus datos como adulto responsable.
      </p>

      <h2>Cuánto tiempo los guardamos</h2>
      <p>{RETENTION_TEXT}</p>

      <h2 id="tus-derechos">Tus derechos</h2>
      <p>
        Podés pedir ver, corregir o borrar tus datos en cualquier momento, sin costo: desde “Mi espacio” (podés
        descargarlos y hacer el pedido ahí mismo) o escribiendo a <a href={`mailto:${mail}`}>{mail}</a>.
      </p>
      <p>
        {DATA_REQUEST_DEADLINES} Son los plazos de la Ley 25.326 de Protección de los Datos Personales.
      </p>
      <p>{AAIP_LEGEND}</p>

      <h2>Cookies</h2>
      <p>
        Usamos solo las cookies necesarias para mantener tu sesión abierta en “Mi espacio”. No usamos cookies de
        publicidad ni de seguimiento.
      </p>

      <h2>Contacto</h2>
      <p>
        Por cualquier duda sobre tus datos escribinos a <a href={`mailto:${mail}`}>{mail}</a>. También podés leer las{" "}
        <Link href="/condiciones">condiciones de uso</Link>.
      </p>
    </LegalPage>
  );
}
