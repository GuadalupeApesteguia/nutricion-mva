"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { NUTRITIONIST_INFO } from "@/data/services";
import { MapPin, Phone, ShieldCheck, Heart } from "lucide-react";
import InstagramIcon from "@/components/InstagramIcon";

export default function Footer() {
  return (
    <footer
      style={{
        backgroundColor: "var(--primary-950)",
        color: "#ffffff",
        paddingTop: "60px",
        paddingBottom: "30px",
        borderTop: "1px solid rgba(255,255,255,0.08)",
      }}
    >
      <div className="main-container">
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1.2fr 1fr 1fr",
            gap: "40px",
            paddingBottom: "40px",
            borderBottom: "1px solid rgba(255,255,255,0.1)",
          }}
          className="footer-grid"
        >
          {/* Col 1: Brand & Profile */}
          <div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                marginBottom: "16px",
              }}
            >
              <div
                style={{
                  position: "relative",
                  width: "48px",
                  height: "48px",
                  borderRadius: "50%",
                  overflow: "hidden",
                  border: "2px solid var(--primary-400)",
                }}
              >
                <Image
                  src="/virginia-profile.png"
                  alt="Lic. Virginia Apesteguia"
                  fill
                  style={{ objectFit: "cover" }}
                />
              </div>
              <div>
                <h3
                  style={{
                    fontSize: "1.2rem",
                    fontWeight: 800,
                    color: "#ffffff",
                  }}
                >
                  {NUTRITIONIST_INFO.name}
                </h3>
                <p
                  style={{
                    fontSize: "0.82rem",
                    color: "var(--primary-300)",
                    fontWeight: 600,
                  }}
                >
                  {NUTRITIONIST_INFO.handle} · ISAK II
                </p>
              </div>
            </div>

            <p
              style={{
                fontSize: "0.85rem",
                color: "rgba(255,255,255,0.7)",
                lineHeight: 1.6,
                marginBottom: "20px",
                maxWidth: "340px",
              }}
            >
              Consultas presenciales en Bahía Blanca y atención online a todo
              el país. Especializada en optimización de composición corporal y
              nutrición deportiva para atletas y personas activas.
            </p>

            <div style={{ display: "flex", gap: "10px" }}>
              <a
                href={NUTRITIONIST_INFO.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  backgroundColor: "rgba(255,255,255,0.08)",
                  padding: "8px 14px",
                  borderRadius: "var(--radius-full)",
                  fontSize: "0.82rem",
                  color: "#ffffff",
                  fontWeight: 600,
                  border: "1px solid rgba(255,255,255,0.15)",
                }}
              >
                <InstagramIcon size={15} color="#F472B6" />
                Seguir en Instagram
              </a>
            </div>
          </div>

          {/* Col 2: Navigation */}
          <div>
            <h4
              style={{
                fontSize: "0.95rem",
                fontWeight: 700,
                color: "#ffffff",
                marginBottom: "16px",
                letterSpacing: "0.04em",
                textTransform: "uppercase",
              }}
            >
              Navegación
            </h4>
            <ul
              style={{
                listStyle: "none",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
                fontSize: "0.86rem",
                color: "rgba(255,255,255,0.7)",
              }}
            >
              <li>
                <a href="#sedes" style={{ transition: "color var(--tr-fast)" }}>
                  → Sedes & Días de Atención
                </a>
              </li>
              <li>
                <a href="#turnero" style={{ transition: "color var(--tr-fast)" }}>
                  → Reservar Turno Online
                </a>
              </li>
              <li>
                <a href="#servicios" style={{ transition: "color var(--tr-fast)" }}>
                  → Servicios Nutricionales
                </a>
              </li>
              <li>
                <a href="#sobre-mi" style={{ transition: "color var(--tr-fast)" }}>
                  → Sobre Mí & Método
                </a>
              </li>
              <li>
                <a href="#preparacion" style={{ transition: "color var(--tr-fast)" }}>
                  → Preparación ISAK II
                </a>
              </li>
              <li>
                <a href="#faqs" style={{ transition: "color var(--tr-fast)" }}>
                  → Preguntas Frecuentes
                </a>
              </li>
            </ul>
          </div>

          {/* Col 3: Sedes & Contacto */}
          <div>
            <h4
              style={{
                fontSize: "0.95rem",
                fontWeight: 700,
                color: "#ffffff",
                marginBottom: "16px",
                letterSpacing: "0.04em",
                textTransform: "uppercase",
              }}
            >
              Sedes en Bahía Blanca
            </h4>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "10px",
                fontSize: "0.84rem",
                color: "rgba(255,255,255,0.75)",
                marginBottom: "16px",
              }}
            >
              <div>
                <strong style={{ color: "#d8f3dc" }}>Lunes:</strong> Consultorio Paraguay 316 PB
              </div>
              <div>
                <strong style={{ color: "#d8f3dc" }}>Martes:</strong> Consultorio Calle Lavalle
              </div>
              <div>
                <strong style={{ color: "#d8f3dc" }}>Miércoles:</strong> Club Atlético Pacífico
              </div>
              <div>
                <strong style={{ color: "#d8f3dc" }}>Viernes:</strong> Gimnasio Dubie
              </div>
              <div>
                <strong style={{ color: "#93c5fd" }}>Online:</strong> Videollamadas Google Meet
              </div>
            </div>

            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              <Phone size={15} color="#22c55e" style={{ flexShrink: 0 }} />
              <a
                href={`https://wa.me/${NUTRITIONIST_INFO.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: "#22c55e", fontWeight: 700, fontSize: "0.88rem" }}
              >
                {NUTRITIONIST_INFO.whatsappDisplay}
              </a>
            </div>
          </div>
        </div>

        {/* Bottom copyright */}
        <div
          style={{
            paddingTop: "24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "0.78rem",
            color: "rgba(255,255,255,0.5)",
            flexWrap: "wrap",
            gap: "10px",
          }}
        >
          <p>
            © {new Date().getFullYear()} Lic. Virginia Apesteguia (@nutricion.mva)
            · Todos los derechos reservados.
          </p>
          <p style={{ display: "flex", alignItems: "center", gap: "4px" }}>
            Nutrición Deportiva & Salud con evidencia científica
          </p>
        </div>
      </div>

      <style jsx>{`
        @media (max-width: 820px) {
          .footer-grid {
            grid-template-columns: 1fr !important;
            gap: 30px !important;
          }
        }
      `}</style>
    </footer>
  );
}
