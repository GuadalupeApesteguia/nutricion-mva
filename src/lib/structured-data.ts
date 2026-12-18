import { BUSINESS } from "@/config/business";
import { PRACTICE_LOCATIONS } from "@/data/services";

/** Datos estructurados (schema.org) para buscadores. Se arman con la configuración y las sedes: sin reseñas ni valoraciones. */
export function professionalServiceJsonLd() {
  const sedes = PRACTICE_LOCATIONS.filter((l) => l.id !== "online");
  return {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    "@id": `${BUSINESS.siteUrl}/#negocio`,
    name: "Nutrición MVA",
    description: "Nutrición deportiva y antropometría ISAK II en Bahía Blanca y online.",
    url: BUSINESS.siteUrl,
    image: `${BUSINESS.siteUrl}/og.jpg`,
    email: BUSINESS.email,
    telephone: `+${BUSINESS.whatsapp}`,
    sameAs: [BUSINESS.instagramUrl],
    founder: { "@type": "Person", name: BUSINESS.professionalName, jobTitle: BUSINESS.degree },
    areaServed: { "@type": "City", name: "Bahía Blanca" },
    address: {
      "@type": "PostalAddress",
      streetAddress: "Paraguay 316",
      addressLocality: "Bahía Blanca",
      addressRegion: "Buenos Aires",
      addressCountry: "AR",
    },
    location: sedes.map((l) => ({
      "@type": "Place",
      name: l.name,
      address: { "@type": "PostalAddress", streetAddress: l.address, addressLocality: "Bahía Blanca", addressRegion: "Buenos Aires", addressCountry: "AR" },
      ...(l.mapsUrl ? { hasMap: l.mapsUrl } : {}),
    })),
  };
}
