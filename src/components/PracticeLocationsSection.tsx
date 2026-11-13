"use client";

import React, { useState } from "react";
import Image from "next/image";
import { PRACTICE_LOCATIONS, PracticeLocation } from "@/data/services";
import {
  MapPin,
  Clock,
  CalendarCheck,
  ExternalLink,
  CheckCircle2,
  Calendar,
  Sparkles,
} from "lucide-react";

export default function PracticeLocationsSection() {
  const [selectedFilter, setSelectedFilter] = useState<string>("all");

  const filteredLocations =
    selectedFilter === "all"
      ? PRACTICE_LOCATIONS
      : PRACTICE_LOCATIONS.filter((loc) => loc.id === selectedFilter);

  const filterOptions = [
    { id: "all", label: "🗓️ Todas las Sedes" },
    { id: "paraguay", label: "Lunes • Paraguay" },
    { id: "lavalle", label: "Martes • Lavalle" },
    { id: "pacifico", label: "Miércoles • Club Pacífico" },
    { id: "dubie", label: "Viernes • Gym Dubie" },
    { id: "online", label: "💻 Online" },
  ];

  return (
    <section
      id="sedes"
      style={{
        paddingTop: "70px",
        paddingBottom: "80px",
        backgroundColor: "var(--bg-page)",
        scrollMarginTop: "70px",
      }}
    >
      <div className="main-container">
        {/* Section Header */}
        <div style={{ textAlign: "center", maxWidth: "720px", margin: "0 auto 40px auto" }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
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
            <Calendar size={14} />
            <span>Lugares y Días de Atención</span>
          </div>

          <h2
            style={{
              fontSize: "clamp(2rem, 3.5vw, 2.8rem)",
              fontWeight: 800,
              color: "var(--primary-950)",
              letterSpacing: "-0.02em",
              lineHeight: 1.15,
              marginBottom: "14px",
            }}
          >
            ¿Dónde y cuándo atiendo?
          </h2>

          <p
            style={{
              fontSize: "1.05rem",
              color: "var(--text-muted)",
              lineHeight: 1.6,
            }}
          >
            Organizo mi semana en distintos consultorios de Bahía Blanca, instituciones deportivas y gimnasios para estar cerca de tu lugar de entrenamiento.
          </p>
        </div>

        {/* Filter Pills */}
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: "8px",
            flexWrap: "wrap",
            marginBottom: "40px",
          }}
        >
          {filterOptions.map((opt) => {
            const isActive = selectedFilter === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => setSelectedFilter(opt.id)}
                style={{
                  padding: "9px 18px",
                  borderRadius: "var(--radius-full)",
                  fontSize: "0.88rem",
                  fontWeight: 600,
                  border: isActive
                    ? "1.5px solid var(--primary-700)"
                    : "1.5px solid var(--border-medium)",
                  backgroundColor: isActive ? "var(--primary-800)" : "#ffffff",
                  color: isActive ? "#ffffff" : "var(--text-body)",
                  boxShadow: isActive ? "0 4px 14px rgba(27, 67, 50, 0.2)" : "none",
                  cursor: "pointer",
                  transition: "all var(--tr-fast)",
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Locations Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(330px, 1fr))",
            gap: "28px",
          }}
        >
          {filteredLocations.map((loc) => {
            return (
              <div
                key={loc.id}
                className="glass-panel"
                style={{
                  borderRadius: "var(--radius-xl)",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                  backgroundColor: "#ffffff",
                  border: "1.5px solid var(--border-light)",
                  transition: "transform var(--tr-normal), box-shadow var(--tr-normal)",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-4px)";
                  e.currentTarget.style.boxShadow = "var(--shadow-lg)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow = "var(--shadow-xs)";
                }}
              >
                {/* Card Image Banner */}
                <div style={{ position: "relative", height: "200px", width: "100%" }}>
                  <Image
                    src={loc.image}
                    alt={loc.name}
                    fill
                    style={{ objectFit: "cover" }}
                    sizes="(max-width: 768px) 100vw, 400px"
                  />
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      background:
                        "linear-gradient(to top, rgba(10,31,22,0.85) 0%, rgba(10,31,22,0.2) 60%, transparent 100%)",
                    }}
                  />

                  {/* Day Badge */}
                  <div
                    style={{
                      position: "absolute",
                      top: "14px",
                      left: "14px",
                      backgroundColor: "rgba(255, 255, 255, 0.95)",
                      color: "var(--primary-900)",
                      padding: "5px 12px",
                      borderRadius: "var(--radius-full)",
                      fontSize: "0.78rem",
                      fontWeight: 800,
                      letterSpacing: "0.02em",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.12)",
                      display: "flex",
                      alignItems: "center",
                      gap: "5px",
                    }}
                  >
                    <Calendar size={13} color="var(--primary-700)" />
                    <span>{loc.dayBadge}</span>
                  </div>

                  {/* Category Pill */}
                  <div
                    style={{
                      position: "absolute",
                      top: "14px",
                      right: "14px",
                      backgroundColor: "rgba(27, 67, 50, 0.85)",
                      backdropFilter: "blur(4px)",
                      color: "#d8f3dc",
                      padding: "4px 10px",
                      borderRadius: "var(--radius-full)",
                      fontSize: "0.72rem",
                      fontWeight: 600,
                    }}
                  >
                    {loc.categoryLabel}
                  </div>

                  {/* Bottom Image Title */}
                  <div
                    style={{
                      position: "absolute",
                      bottom: "14px",
                      left: "16px",
                      right: "16px",
                      color: "#ffffff",
                    }}
                  >
                    <h3
                      style={{
                        margin: 0,
                        fontSize: "1.25rem",
                        fontWeight: 800,
                        letterSpacing: "-0.01em",
                      }}
                    >
                      {loc.name}
                    </h3>
                    <p
                      style={{
                        margin: "2px 0 0 0",
                        fontSize: "0.82rem",
                        color: "#d8f3dc",
                        opacity: 0.9,
                      }}
                    >
                      {loc.subtitle}
                    </p>
                  </div>
                </div>

                {/* Card Body */}
                <div
                  style={{
                    padding: "22px 20px",
                    display: "flex",
                    flexDirection: "column",
                    flexGrow: 1,
                    justifyContent: "space-between",
                  }}
                >
                  <div>
                    {/* Meta info: Address & Hours */}
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "8px",
                        marginBottom: "16px",
                        paddingBottom: "14px",
                        borderBottom: "1px solid var(--border-light)",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          fontSize: "0.85rem",
                          color: "var(--text-body)",
                        }}
                      >
                        <MapPin size={16} color="var(--primary-700)" style={{ flexShrink: 0 }} />
                        <span>
                          <strong>{loc.address}</strong> • {loc.city}
                        </span>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          fontSize: "0.82rem",
                          color: "var(--text-muted)",
                        }}
                      >
                        <Clock size={15} color="var(--primary-600)" style={{ flexShrink: 0 }} />
                        <span>Horario de atención: {loc.hours}</span>
                      </div>
                    </div>

                    {/* Description */}
                    <p
                      style={{
                        fontSize: "0.88rem",
                        color: "var(--text-muted)",
                        lineHeight: 1.55,
                        marginBottom: "18px",
                      }}
                    >
                      {loc.description}
                    </p>

                    {/* Highlights */}
                    <div style={{ marginBottom: "22px" }}>
                      <span
                        style={{
                          display: "block",
                          fontSize: "0.72rem",
                          fontWeight: 700,
                          textTransform: "uppercase",
                          color: "var(--text-light)",
                          letterSpacing: "0.05em",
                          marginBottom: "8px",
                        }}
                      >
                        En esta sede encontrás:
                      </span>
                      <ul
                        style={{
                          margin: 0,
                          padding: 0,
                          listStyle: "none",
                          display: "flex",
                          flexDirection: "column",
                          gap: "7px",
                        }}
                      >
                        {loc.highlights.map((item, idx) => (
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
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Actions */}
                  <div>
                    <a
                      href="#turnero"
                      className="btn-whatsapp"
                      style={{
                        width: "100%",
                        fontSize: "0.9rem",
                        padding: "12px 18px",
                        textDecoration: "none",
                        marginBottom: loc.mapsUrl ? "10px" : "0",
                      }}
                    >
                      <CalendarCheck size={16} />
                      <span>Reservar Turno Online ({loc.day})</span>
                    </a>

                    {loc.mapsUrl && (
                      <a
                        href={loc.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "6px",
                          fontSize: "0.78rem",
                          color: "var(--text-muted)",
                          textDecoration: "none",
                          padding: "6px 0",
                          fontWeight: 500,
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.color = "var(--primary-800)")}
                        onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-muted)")}
                      >
                        <span>Cómo llegar (Google Maps)</span>
                        <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Quick Weekly Summary Banner */}
        <div
          style={{
            marginTop: "48px",
            backgroundColor: "#ffffff",
            borderRadius: "var(--radius-lg)",
            padding: "24px 30px",
            border: "1.5px solid var(--primary-200)",
            boxShadow: "var(--shadow-sm)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "20px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "50%",
                backgroundColor: "var(--primary-100)",
                color: "var(--primary-800)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Sparkles size={24} />
            </div>
            <div>
              <h4
                style={{
                  margin: 0,
                  fontSize: "1.05rem",
                  fontWeight: 800,
                  color: "var(--primary-950)",
                }}
              >
                ¿Tenés dudas sobre cuál es tu sede más conveniente?
              </h4>
              <p
                style={{
                  margin: "4px 0 0 0",
                  fontSize: "0.85rem",
                  color: "var(--text-muted)",
                }}
              >
                Escribile a Virginia y te asesorará sobre la mejor opción según tus horarios y objetivos.
              </p>
            </div>
          </div>

          <a
            href="#turnero"
            className="btn-primary"
            style={{
              padding: "10px 22px",
              fontSize: "0.88rem",
              textDecoration: "none",
            }}
          >
            <span>Reservar Turno Online</span>
          </a>
        </div>
      </div>
    </section>
  );
}
