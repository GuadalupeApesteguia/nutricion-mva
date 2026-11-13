"use client";

import React from "react";
import Image from "next/image";
import {
  Ruler,
  Droplets,
  Shirt,
  UtensilsCrossed,
  Clock,
  CheckCircle2,
  HelpCircle,
  FileSpreadsheet,
} from "lucide-react";

export default function PrepInfoSection() {
  const prepSteps = [
    {
      icon: Shirt,
      title: "Ropa Cómoda y Corta",
      desc: "Concurrir con short o calza deportiva corta y top deportivo en caso de mujeres para acceder a los sitios de marcación anatómica.",
    },
    {
      icon: UtensilsCrossed,
      title: "Ayuno de Comidas Pesadas",
      desc: "Mantener un ayuno liviano de 3 a 4 horas previas a la medición. Evitar comidas copiosas o con alto contenido de sodio.",
    },
    {
      icon: Droplets,
      title: "Hidratación Adecuada",
      desc: "Beber agua de forma normal durante el día. Evitar el consumo de bebidas alcohólicas o diuréticos 24 horas antes.",
    },
    {
      icon: Clock,
      title: "Descanso y Entrenamiento",
      desc: "Evitar entrenamientos extenuantes o de alta intensidad en las 12 a 24 horas previas para no alterar la retención hídrica muscular.",
    },
  ];

  return (
    <section
      id="preparacion"
      style={{
        paddingTop: "60px",
        paddingBottom: "70px",
        backgroundColor: "var(--bg-subtle)",
        scrollMarginTop: "80px",
      }}
    >
      <div className="main-container">
        {/* Section Header */}
        <div style={{ textAlign: "center", marginBottom: "40px" }}>
          <div className="badge-isak" style={{ marginBottom: "12px" }}>
            <Ruler size={14} color="#92580a" />
            Certificación Internacional ISAK Nivel II
          </div>
          <h2
            style={{
              fontSize: "clamp(1.8rem, 3vw, 2.4rem)",
              fontWeight: 800,
              color: "var(--primary-950)",
              marginBottom: "12px",
            }}
          >
            ¿Cómo Prepararte para tu Antropometría?
          </h2>
          <p
            style={{
              fontSize: "1rem",
              color: "var(--text-muted)",
              maxWidth: "620px",
              margin: "0 auto",
            }}
          >
            La cineantropometría ISAK II es el método científico de referencia
            para medir pliegues, perímetros y diámetros óseos, obteniendo tu
            fraccionamiento en 5 masas corporales.
          </p>
        </div>

        {/* Content Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1.1fr 1fr",
            gap: "36px",
            alignItems: "center",
          }}
          className="prep-grid"
        >
          {/* Left: Preparation Cards */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "18px",
            }}
            className="steps-grid"
          >
            {prepSteps.map((step, idx) => {
              const Icon = step.icon;
              return (
                <div
                  key={idx}
                  className="glass-panel"
                  style={{
                    padding: "22px",
                    borderRadius: "var(--radius-md)",
                    backgroundColor: "#ffffff",
                    border: "1px solid var(--border-light)",
                  }}
                >
                  <div
                    style={{
                      width: "42px",
                      height: "42px",
                      borderRadius: "var(--radius-sm)",
                      backgroundColor: "var(--primary-50)",
                      color: "var(--primary-800)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      marginBottom: "14px",
                    }}
                  >
                    <Icon size={22} />
                  </div>
                  <h3
                    style={{
                      fontSize: "1rem",
                      fontWeight: 700,
                      color: "var(--primary-900)",
                      marginBottom: "6px",
                    }}
                  >
                    {step.title}
                  </h3>
                  <p
                    style={{
                      fontSize: "0.82rem",
                      color: "var(--text-muted)",
                      lineHeight: 1.5,
                    }}
                  >
                    {step.desc}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Right: What ISAK gives you with Photo */}
          <div
            className="glass-panel"
            style={{
              borderRadius: "var(--radius-xl)",
              padding: "24px",
              backgroundColor: "#ffffff",
              boxShadow: "var(--shadow-md)",
            }}
          >
            <div
              style={{
                position: "relative",
                width: "100%",
                height: "220px",
                borderRadius: "var(--radius-md)",
                overflow: "hidden",
                marginBottom: "20px",
              }}
            >
              <Image
                src="/consultation_office.jpg"
                alt="Consultorio y reporte nutricional"
                fill
                style={{ objectFit: "cover" }}
              />
            </div>

            <h3
              style={{
                fontSize: "1.2rem",
                fontWeight: 800,
                color: "var(--primary-900)",
                marginBottom: "10px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <FileSpreadsheet size={20} color="var(--primary-600)" />
              ¿Qué recibís luego de la medición?
            </h3>

            <ul
              style={{
                listStyle: "none",
                display: "flex",
                flexDirection: "column",
                gap: "8px",
                fontSize: "0.86rem",
                color: "var(--text-body)",
                marginBottom: "20px",
              }}
            >
              <li style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <CheckCircle2 size={16} color="var(--primary-600)" />
                <span>
                  <strong>Informe digital completo:</strong> Fraccionamiento en
                  masa muscular, adiposa, ósea, residual y de la piel.
                </span>
              </li>
              <li style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <CheckCircle2 size={16} color="var(--primary-600)" />
                <span>
                  <strong>Somatocarta:</strong> Representación gráfica de tu tipo
                  morfológico (endomorfo, mesomorfo, ectomorfo).
                </span>
              </li>
              <li style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <CheckCircle2 size={16} color="var(--primary-600)" />
                <span>
                  <strong>Comparativa evolutiva:</strong> Gráficos de progreso en
                  cada control de seguimiento.
                </span>
              </li>
            </ul>

            <a
              href="#turnero"
              className="btn-primary"
              style={{ width: "100%", padding: "12px", fontSize: "0.9rem" }}
            >
              Agendar Consulta Presencial con ISAK II
            </a>
          </div>
        </div>
      </div>

      <style jsx>{`
        @media (max-width: 860px) {
          .prep-grid {
            grid-template-columns: 1fr !important;
          }
          .steps-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  );
}
