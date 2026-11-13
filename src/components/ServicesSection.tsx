"use client";

import React from "react";
import { SERVICES } from "@/data/services";
import {
  Ruler,
  Video,
  RotateCcw,
  Activity,
  CheckCircle2,
  Clock,
  CalendarCheck,
  Sparkles,
} from "lucide-react";

export default function ServicesSection() {
  const getServiceIcon = (iconType: string) => {
    switch (iconType) {
      case "ruler":
        return <Ruler size={22} />;
      case "video":
        return <Video size={22} />;
      case "refresh":
        return <RotateCcw size={22} />;
      case "activity":
        return <Activity size={22} />;
      default:
        return <Sparkles size={22} />;
    }
  };

  return (
    <section
      id="servicios"
      style={{
        paddingTop: "70px",
        paddingBottom: "80px",
        backgroundColor: "#ffffff",
        scrollMarginTop: "70px",
      }}
    >
      <div className="main-container">
        {/* Header */}
        <div style={{ textAlign: "center", maxWidth: "700px", margin: "0 auto 46px auto" }}>
          <span
            style={{
              display: "inline-block",
              padding: "6px 14px",
              borderRadius: "var(--radius-full)",
              backgroundColor: "var(--primary-100)",
              color: "var(--primary-850)",
              fontSize: "0.8rem",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.05em",
              marginBottom: "14px",
            }}
          >
            Especialidades & Servicios
          </span>

          <h2
            style={{
              fontSize: "clamp(2rem, 3.5vw, 2.6rem)",
              fontWeight: 800,
              color: "var(--primary-950)",
              letterSpacing: "-0.02em",
              lineHeight: 1.15,
              marginBottom: "14px",
            }}
          >
            Planes a medida de tus objetivos
          </h2>

          <p
            style={{
              fontSize: "1.02rem",
              color: "var(--text-muted)",
              lineHeight: 1.6,
            }}
          >
            Abordaje integral basado en ciencia y antropometría estandarizada, adaptado tanto a deportistas de alta competencia como a personas activas.
          </p>
        </div>

        {/* Services Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
            gap: "26px",
          }}
        >
          {SERVICES.map((service) => {
            const isPresencial = service.modalities.includes("presencial");
            const isOnline = service.modalities.includes("online");
            // Link to the online booking system instead of WhatsApp
            const bookingUrl = "#turnero";

            return (
              <div
                key={service.id}
                className="glass-panel"
                style={{
                  borderRadius: "var(--radius-xl)",
                  padding: "30px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  backgroundColor: "var(--bg-page)",
                  border: "1.5px solid var(--border-light)",
                  position: "relative",
                  transition: "all var(--tr-normal)",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-4px)";
                  e.currentTarget.style.borderColor = "var(--primary-400)";
                  e.currentTarget.style.boxShadow = "var(--shadow-md)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.borderColor = "var(--border-light)";
                  e.currentTarget.style.boxShadow = "none";
                }}
              >
                <div>
                  {/* Top line: Icon + Badge */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      marginBottom: "18px",
                      gap: "10px",
                    }}
                  >
                    <div
                      style={{
                        width: "48px",
                        height: "48px",
                        borderRadius: "var(--radius-md)",
                        backgroundColor: "var(--primary-800)",
                        color: "#ffffff",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        boxShadow: "0 4px 12px rgba(27,67,50,0.2)",
                      }}
                    >
                      {getServiceIcon(service.icon)}
                    </div>

                    {service.badge && (
                      <span
                        style={{
                          backgroundColor: "var(--primary-100)",
                          color: "var(--primary-900)",
                          padding: "4px 10px",
                          borderRadius: "var(--radius-full)",
                          fontSize: "0.74rem",
                          fontWeight: 700,
                          letterSpacing: "0.02em",
                        }}
                      >
                        {service.badge}
                      </span>
                    )}
                  </div>

                  {/* Title & Subtitle */}
                  <h3
                    style={{
                      fontSize: "1.25rem",
                      fontWeight: 800,
                      color: "var(--primary-950)",
                      marginBottom: "6px",
                      lineHeight: 1.3,
                    }}
                  >
                    {service.name}
                  </h3>
                  <p
                    style={{
                      fontSize: "0.86rem",
                      color: "var(--text-muted)",
                      marginBottom: "16px",
                    }}
                  >
                    {service.subtitle}
                  </p>

                  {/* Modality and Duration tags */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      marginBottom: "20px",
                      flexWrap: "wrap",
                    }}
                  >
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        fontSize: "0.78rem",
                        color: "var(--text-body)",
                        backgroundColor: "#ffffff",
                        padding: "4px 10px",
                        borderRadius: "var(--radius-sm)",
                        border: "1px solid var(--border-medium)",
                        fontWeight: 600,
                      }}
                    >
                      <Clock size={13} color="var(--primary-700)" />
                      {service.duration}
                    </span>

                    {isPresencial && (
                      <span
                        style={{
                          fontSize: "0.76rem",
                          color: "var(--primary-800)",
                          backgroundColor: "var(--primary-50)",
                          padding: "4px 10px",
                          borderRadius: "var(--radius-sm)",
                          fontWeight: 600,
                        }}
                      >
                        📍 Presencial (Sedes Bahía Blanca)
                      </span>
                    )}

                    {isOnline && (
                      <span
                        style={{
                          fontSize: "0.76rem",
                          color: "#1d4ed8",
                          backgroundColor: "#eff6ff",
                          padding: "4px 10px",
                          borderRadius: "var(--radius-sm)",
                          fontWeight: 600,
                        }}
                      >
                        💻 Online
                      </span>
                    )}
                  </div>

                  {/* Description */}
                  <p
                    style={{
                      fontSize: "0.88rem",
                      color: "var(--text-body)",
                      lineHeight: 1.55,
                      marginBottom: "20px",
                    }}
                  >
                    {service.description}
                  </p>

                  {/* Includes List */}
                  <div style={{ marginBottom: "24px" }}>
                    <span
                      style={{
                        display: "block",
                        fontSize: "0.72rem",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        color: "var(--text-light)",
                        letterSpacing: "0.05em",
                        marginBottom: "10px",
                      }}
                    >
                      ¿Qué incluye esta consulta?
                    </span>
                    <ul
                      style={{
                        margin: 0,
                        padding: 0,
                        listStyle: "none",
                        display: "flex",
                        flexDirection: "column",
                        gap: "8px",
                      }}
                    >
                      {service.includes.map((inc, idx) => (
                        <li
                          key={idx}
                          style={{
                            display: "flex",
                            alignItems: "flex-start",
                            gap: "8px",
                            fontSize: "0.82rem",
                            color: "var(--text-body)",
                            lineHeight: 1.4,
                          }}
                        >
                          <CheckCircle2
                            size={15}
                            color="var(--primary-600)"
                            style={{ flexShrink: 0, marginTop: "2px" }}
                          />
                          <span>{inc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* CTA Button */}
                <a
                  href={bookingUrl}
                  className="btn-secondary"
                  style={{
                    width: "100%",
                    fontSize: "0.88rem",
                    padding: "11px 16px",
                    textDecoration: "none",
                    justifyContent: "center",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = "var(--primary-800)";
                    e.currentTarget.style.color = "#ffffff";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = "#ffffff";
                    e.currentTarget.style.color = "var(--primary-800)";
                  }}
                >
                  <CalendarCheck size={15} />
                  <span>Reservar Turno Online</span>
                </a>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
