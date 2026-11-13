"use client";

import React from "react";
import { NUTRITIONIST_INFO } from "@/data/services";
import { MapPin, Clock, Phone, ExternalLink, Navigation, Check } from "lucide-react";

export default function LocationSection() {
  return (
    <section
      id="ubicacion"
      style={{
        paddingTop: "60px",
        paddingBottom: "60px",
        scrollMarginTop: "80px",
      }}
    >
      <div className="main-container">
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "36px",
            alignItems: "stretch",
          }}
          className="loc-grid"
        >
          {/* Location Info Card */}
          <div
            className="glass-panel"
            style={{
              padding: "32px",
              borderRadius: "var(--radius-xl)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              backgroundColor: "#ffffff",
            }}
          >
            <div>
              <span className="badge-deporte" style={{ marginBottom: "12px" }}>
                Consultorio Presencial
              </span>
              <h2
                style={{
                  fontSize: "1.8rem",
                  fontWeight: 800,
                  color: "var(--primary-950)",
                  marginBottom: "8px",
                }}
              >
                Atención en Bahía Blanca
              </h2>
              <p
                style={{
                  fontSize: "0.95rem",
                  color: "var(--text-muted)",
                  marginBottom: "24px",
                }}
              >
                Te espero en nuestro espacio de salud deportiva equipado con
                toda la tecnología e instrumental ISAK para tu evaluación.
              </p>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "16px",
                  marginBottom: "28px",
                }}
              >
                <div style={{ display: "flex", gap: "12px" }}>
                  <div
                    style={{
                      width: "38px",
                      height: "38px",
                      borderRadius: "50%",
                      backgroundColor: "var(--primary-50)",
                      color: "var(--primary-800)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <MapPin size={18} />
                  </div>
                  <div>
                    <h3
                      style={{
                        fontSize: "0.9rem",
                        fontWeight: 700,
                        color: "var(--text-dark)",
                      }}
                    >
                      Dirección
                    </h3>
                    <p
                      style={{
                        fontSize: "0.85rem",
                        color: "var(--text-muted)",
                      }}
                    >
                      {NUTRITIONIST_INFO.address}
                    </p>
                    <p
                      style={{
                        fontSize: "0.78rem",
                        color: "var(--primary-600)",
                        fontWeight: 600,
                      }}
                    >
                      ({NUTRITIONIST_INFO.locationName})
                    </p>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "12px" }}>
                  <div
                    style={{
                      width: "38px",
                      height: "38px",
                      borderRadius: "50%",
                      backgroundColor: "var(--primary-50)",
                      color: "var(--primary-800)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <Clock size={18} />
                  </div>
                  <div>
                    <h3
                      style={{
                        fontSize: "0.9rem",
                        fontWeight: 700,
                        color: "var(--text-dark)",
                      }}
                    >
                      Días y Horarios
                    </h3>
                    <p
                      style={{
                        fontSize: "0.85rem",
                        color: "var(--text-muted)",
                      }}
                    >
                      Lunes a Viernes: 08:30 a 19:00 hs (con turno previo)
                    </p>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "12px" }}>
                  <div
                    style={{
                      width: "38px",
                      height: "38px",
                      borderRadius: "50%",
                      backgroundColor: "var(--primary-50)",
                      color: "var(--primary-800)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <Phone size={18} />
                  </div>
                  <div>
                    <h3
                      style={{
                        fontSize: "0.9rem",
                        fontWeight: 700,
                        color: "var(--text-dark)",
                      }}
                    >
                      WhatsApp Directo
                    </h3>
                    <p
                      style={{
                        fontSize: "0.85rem",
                        color: "var(--text-muted)",
                      }}
                    >
                      {NUTRITIONIST_INFO.whatsappDisplay}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <a
              href={NUTRITIONIST_INFO.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary"
              style={{
                width: "100%",
                padding: "12px",
                fontSize: "0.9rem",
              }}
            >
              <Navigation size={16} />
              <span>Cómo llegar en Google Maps</span>
              <ExternalLink size={14} />
            </a>
          </div>

          {/* Interactive Map Visual */}
          <div
            className="glass-panel"
            style={{
              borderRadius: "var(--radius-xl)",
              overflow: "hidden",
              position: "relative",
              minHeight: "360px",
              boxShadow: "var(--shadow-md)",
            }}
          >
            {/* Embedded Google Maps iframe for Paraguay 316, Bahía Blanca */}
            <iframe
              title="Consultorio Bahía Blanca"
              src="https://maps.google.com/maps?q=Paraguay%20316,%20Bah%C3%ADa%20Blanca&t=&z=16&ie=UTF8&iwloc=&output=embed"
              width="100%"
              height="100%"
              style={{
                border: 0,
                minHeight: "360px",
                filter: "contrast(1.05) saturate(1.1)",
              }}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </div>

      <style jsx>{`
        @media (max-width: 820px) {
          .loc-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  );
}
