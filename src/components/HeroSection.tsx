"use client";

import React from "react";
import Image from "next/image";
import { NUTRITIONIST_INFO } from "@/data/services";
import {
  Award,
  Zap,
  CalendarCheck,
  ArrowDown,
  Sparkles,
  MapPin,
} from "lucide-react";

export default function HeroSection() {
  return (
    <section
      style={{
        paddingTop: "32px",
        paddingBottom: "56px",
        position: "relative",
        background:
          "radial-gradient(circle at top left, rgba(116, 198, 157, 0.10), transparent 25%), linear-gradient(180deg, rgba(245, 242, 234, 0.8) 0%, rgba(255, 255, 255, 0.15) 100%)",
      }}
    >
      <div className="main-container">
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1.1fr 0.9fr",
            gap: "42px",
            alignItems: "center",
          }}
          className="hero-grid"
        >
          <div>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                backgroundColor: "rgba(255,255,255,0.7)",
                border: "1px solid var(--primary-200)",
                padding: "7px 14px",
                borderRadius: "var(--radius-full)",
                marginBottom: "18px",
                boxShadow: "0 2px 10px rgba(18, 25, 21, 0.03)",
              }}
            >
              <span
                style={{
                  fontSize: "0.82rem",
                  fontWeight: 800,
                  color: "var(--primary-900)",
                  letterSpacing: "0.02em",
                }}
              >
                {NUTRITIONIST_INFO.handle}
              </span>
              <span style={{ color: "var(--primary-400)" }}>•</span>
              <span
                style={{
                  fontSize: "0.76rem",
                  color: "var(--primary-700)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                  fontWeight: 700,
                }}
              >
                <Sparkles size={12} color="var(--accent-gold)" />
                Nutrición deportiva
              </span>
            </div>

            <h1
              style={{
                fontSize: "clamp(2.7rem, 5vw, 5rem)",
                fontWeight: 800,
                color: "var(--primary-950)",
                lineHeight: 0.95,
                marginBottom: "18px",
                letterSpacing: "-0.06em",
                maxWidth: "620px",
              }}
            >
              Llegá a donde
              <br />
              <span
                style={{
                  background:
                    "linear-gradient(135deg, var(--primary-700) 0%, var(--primary-500) 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}
              >
                querés estar.
              </span>
            </h1>

            <p
              style={{
                fontSize: "1.1rem",
                color: "var(--text-muted)",
                lineHeight: 1.7,
                marginBottom: "26px",
                maxWidth: "540px",
              }}
            >
              Merecés una nutrición moderna, basada en composición corporal y resultados reales, no solo en la balanza.
            </p>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "14px",
                flexWrap: "wrap",
                marginBottom: "28px",
              }}
            >
              <a href="#turnero" className="btn-primary" style={{ padding: "14px 28px" }}>
                <CalendarCheck size={18} />
                Reservar turno
              </a>
              <a href="#servicios" className="btn-secondary" style={{ padding: "14px 24px" }}>
                Ver servicios
                <ArrowDown size={16} />
              </a>
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "10px",
                marginBottom: "20px",
              }}
            >
              <div className="badge-isak">
                <Award size={14} color="#92580a" />
                ISAK II
              </div>
              <div className="badge-deporte">
                <Zap size={14} color="var(--primary-700)" />
                Rendimiento
              </div>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  background: "rgba(255,255,255,0.7)",
                  border: "1px solid var(--border-medium)",
                  fontSize: "0.78rem",
                  fontWeight: 700,
                  color: "var(--text-body)",
                  padding: "4px 10px",
                  borderRadius: "var(--radius-full)",
                }}
              >
                <MapPin size={13} color="var(--primary-700)" />
                4 sedes en Bahía Blanca
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                gap: "12px",
                maxWidth: "540px",
              }}
            >
              {[
                { value: "0", label: "kcal", accent: "var(--primary-700)" },
                { value: "0g", label: "Proteínas", accent: "var(--primary-600)" },
                { value: "0g", label: "Hidratos", accent: "var(--primary-500)" },
              ].map((metric) => (
                <div
                  key={metric.label}
                  style={{
                    background: "rgba(255,255,255,0.75)",
                    border: "1px solid var(--border-light)",
                    borderRadius: "var(--radius-lg)",
                    padding: "18px 16px",
                    minHeight: "120px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "center",
                    boxShadow: "0 10px 20px rgba(18, 25, 21, 0.03)",
                  }}
                >
                  <div
                    style={{
                      fontSize: "0.7rem",
                      fontWeight: 700,
                      color: "var(--text-muted)",
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                      marginBottom: "10px",
                    }}
                  >
                    {metric.label}
                  </div>
                  <div
                    style={{
                      fontSize: "2.2rem",
                      lineHeight: 1,
                      fontWeight: 800,
                      color: metric.accent,
                      letterSpacing: "-0.05em",
                    }}
                  >
                    {metric.value}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ position: "relative" }}>
            <div
              className="glass-panel"
              style={{
                borderRadius: "30px",
                padding: "18px",
                overflow: "hidden",
                boxShadow: "0 22px 60px rgba(18, 25, 21, 0.10)",
                position: "relative",
                background: "rgba(255,255,255,0.8)",
              }}
            >
              <div
                style={{
                  position: "relative",
                  width: "100%",
                  height: "440px",
                  borderRadius: "24px",
                  overflow: "hidden",
                  background: "linear-gradient(135deg, #edf6f0 0%, #dfeee5 100%)",
                }}
              >
                <Image
                  src="/nutrition_hero_banner.jpg"
                  alt="Nutrición deportiva y antropometría ISAK II"
                  fill
                  style={{ objectFit: "cover" }}
                  priority
                />
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background:
                      "linear-gradient(180deg, rgba(12, 30, 22, 0.08) 0%, rgba(12, 30, 22, 0.72) 100%)",
                  }}
                />

                <div
                  style={{
                    position: "absolute",
                    left: "18px",
                    right: "18px",
                    bottom: "18px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      marginBottom: "14px",
                    }}
                  >
                    <div
                      style={{
                        position: "relative",
                        width: "52px",
                        height: "52px",
                        borderRadius: "50%",
                        overflow: "hidden",
                        border: "2px solid rgba(255,255,255,0.8)",
                        boxShadow: "0 6px 18px rgba(0,0,0,0.22)",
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
                      <p style={{ color: "#ffffff", fontWeight: 800, fontSize: "1rem" }}>
                        Lic. Virginia Apesteguia
                      </p>
                      <p style={{ color: "#d8f3dc", fontSize: "0.8rem" }}>
                        Nutrición deportiva · ISAK II
                      </p>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                      gap: "10px",
                    }}
                  >
                    {[
                      ["31,6kg", "Masa muscular"],
                      ["24,8%", "Masa grasa"],
                      ["84cm", "Cintura"],
                    ].map(([value, label]) => (
                      <div
                        key={label}
                        style={{
                          background: "rgba(255,255,255,0.12)",
                          border: "1px solid rgba(255,255,255,0.2)",
                          borderRadius: "16px",
                          padding: "10px 8px",
                          backdropFilter: "blur(4px)",
                          textAlign: "center",
                        }}
                      >
                        <div style={{ color: "#ffffff", fontSize: "1.2rem", fontWeight: 800, lineHeight: 1.1 }}>
                          {value}
                        </div>
                        <div style={{ color: "#d8f3dc", fontSize: "0.7rem", marginTop: "4px" }}>
                          {label}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @media (max-width: 900px) {
          .hero-grid {
            grid-template-columns: 1fr !important;
            gap: 30px !important;
          }
        }
      `}</style>
    </section>
  );
}
