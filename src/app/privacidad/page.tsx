import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/Legal/LegalPage";
import { NUTRITIONIST_INFO } from "@/data/services";

export const metadata: Metadata = {
  title: "Política de privacidad | Nutrición MVA",
  description: "Qué datos guarda la web de Nutrición MVA, para qué y cómo pedir que los borremos.",
};

export default function PrivacidadPage() {
  const mail = NUTRITIONIST_INFO.email;
  return (
    <LegalPage title="Política de" scriptWord="privacidad" updated="17 de diciembre de 2026">
      <p>
        Esta web es de la {NUTRITIONIST_INFO.name}, licenciada en Nutrición, con consultorio en{" "}
        {NUTRITIONIST_INFO.address}. Acá contamos qué datos guardamos, para qué los usamos y cómo podés
        pedir verlos, corregirlos o borrarlos.
      </p>

      <h2>Qué datos guardamos</h2>
      <ul>
        <li>
          <strong>Cuando reservás un turno:</strong> nombre y apellido, celular, mail, DNI (si lo cargás),
          tu objetivo o deporte, los comentarios que escribas, el servicio, la modalidad, la fecha y la hora.
        </li>
        <li>
          <strong>Cuando entrás con Google a “Mi espacio”:</strong> tu nombre, tu mail y tu foto de perfil
          de Google. No recibimos ni guardamos tu contraseña.
        </li>
        <li>
          <strong>Después de cada consulta:</strong> las mediciones que carga la licenciada (peso, talla,
          pliegues, perímetros, porcentaje de grasa y masa muscular).
        </li>
      </ul>
      <p>
        Las mediciones y tu objetivo son datos de salud, que la ley considera sensibles. Por eso los
        tratamos con secreto profesional y solo con tu consentimiento, que das al reservar o al entrar.
      </p>

      <h2>Para qué los usamos</h2>
      <ul>
        <li>Organizar y confirmar tus turnos, y avisarte por mail o WhatsApp si hace falta.</li>
        <li>Mostrarte tus turnos y la evolución de tus mediciones en “Mi espacio”.</li>
        <li>Hacer el seguimiento nutricional de tu plan.</li>
      </ul>
      <p>No vendemos ni compartimos tus datos con fines publicitarios.</p>

      <h2>Quién puede verlos</h2>
      <p>
        Solo vos y la Lic. Apesteguia. Cada paciente ve únicamente sus propios datos. Para que la web
        funcione usamos estos servicios, que guardan o procesan los datos en nuestro nombre:
      </p>
      <ul>
        <li>Supabase: base de datos donde se guardan los turnos y las mediciones.</li>
        <li>Vercel: aloja la web.</li>
        <li>Google: te permite entrar con tu cuenta.</li>
        <li>Resend: envía los mails de confirmación de turnos.</li>
        <li>
          Google (Gemini): responde, con inteligencia artificial, las preguntas libres que escribís en el chat
          con Kiwi. Sus respuestas son orientativas y no reemplazan la consulta. Google puede usar esos
          mensajes para mejorar sus servicios, así que no escribas ahí datos que te identifiquen (nombre,
          DNI, teléfono, mail). Los datos que cargás para reservar un turno no se envían a la inteligencia
          artificial.
        </li>
      </ul>
      <p>Estos servicios pueden guardar los datos en servidores fuera de la Argentina.</p>

      <h2>Cuánto tiempo los guardamos</h2>
      <p>
        Mientras seas paciente y el tiempo que exija la normativa sobre registros de salud. Si pedís que los
        borremos, lo hacemos salvo que la ley nos obligue a conservarlos.
      </p>

      <h2>Tus derechos</h2>
      <p>
        Podés pedir ver, corregir o borrar tus datos en cualquier momento, sin costo, escribiendo a{" "}
        <a href={`mailto:${mail}`}>{mail}</a>. Te respondemos dentro de los plazos de la Ley 25.326 de
        Protección de los Datos Personales.
      </p>
      <p>
        La Agencia de Acceso a la Información Pública, como órgano de control de esa ley, atiende las
        denuncias y reclamos de quienes vean afectados sus derechos sobre sus datos personales.
      </p>

      <h2>Cookies</h2>
      <p>
        Usamos solo las cookies necesarias para mantener tu sesión abierta en “Mi espacio”. No usamos
        cookies de publicidad ni de seguimiento.
      </p>

      <h2>Contacto</h2>
      <p>
        Por cualquier duda sobre tus datos escribinos a <a href={`mailto:${mail}`}>{mail}</a>. También
        podés leer las <Link href="/condiciones">condiciones de uso</Link>.
      </p>
    </LegalPage>
  );
}
