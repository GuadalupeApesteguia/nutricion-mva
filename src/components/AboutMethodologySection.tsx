"use client";

import React from "react";
import Image from "next/image";
import { NUTRITIONIST_INFO } from "@/data/services";
import {
  Award,
  BookOpen,
  HeartHandshake,
  TrendingUp,
  ShieldCheck,
  CheckCircle,
  MessageCircle,
} from "lucide-react";
import InstagramIcon from "@/components/InstagramIcon";

export default function AboutMethodologySection() {
  const steps = [
    {
      num: "01",
      title: "Anamnesis Integral",
      desc: "Conozco tus horarios, tus entrenamientos, tus gustos alimentarios y antecedentes clínicos. No hay recetas genéricas.",
      icon: <BookOpen size={20} />,
    },
    {
      num: "02",
      title: "Antropometría ISAK II",
      desc: "Evaluación corporal de alta precisión con instrumental homologado para cuantificar masa muscular, grasa y estructura ósea.",
      icon: <Award size={20} />,
    },
    {
      num: "03",
      title: "Plan Alimentario Flexible",
      desc: "Estrategias de comidas pre y post entreno, suplementación basada en evidencia y recetario fácil sin pasar hambre.",
      icon: <TrendingUp size={20} />,
    },
    {
      num: "04",
      title: "Soporte Continuo WhatsApp",
      desc: "Te acompaño entre consultas para resolver dudas en el supermercado, eventos o competencias, ajustando lo necesario.",
      icon: <HeartHandshake size={20} />,
    },
  ];

  return (
    <section
      id="sobre-mi"
      style={{
        paddingTop: "70px",
        paddingBottom: "80px",
        backgroundColor: "var(--bg-page)",
        scrollMarginTop: "70px",
      }}
    >
      <div className="main-container">
        {/* About Grid: Profile Card + Philosophy */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1.2fr",
            gap: "40px",
            alignItems: "center",
            marginBottom: "70px",
          }}
          className="about-grid"
        >
          {/* Visual Column */}
          <div style={{ position: "relative" }}>
            <div
              style={{
                position: "relative",
                width: "100%",
                maxWidth: "420px",
                margin: "0 auto",
                aspectRatio: "0.9",
                borderRadius: "var(--radius-xl)",
                overflow: "hidden",
                boxShadow: "var(--shadow-lg)",
                border: "3px solid #ffffff",
              }}
            >
              <Image
                src="/virginia-profile.png"
                alt="Lic. Virginia Apesteguia"
                fill
                style={{ objectFit: "cover" }}
                sizes="(max-width: 768px) 100vw, 420px"
              />
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background:
                    "linear-gradient(to top, rgba(10,31,22,0.8) 0%, transparent 60%)",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  bottom: "20px",
                  left: "20px",
                  right: "20px",
                  color: "#ffffff",
                }}
              >
                <div style={{ fontSize: "1.25rem", fontWeight: 800 }}>
                  Lic. Virginia Apesteguia
                </div>
                <div style={{ fontSize: "0.85rem", color: "#d8f3dc" }}>
                  Nutrición Deportiva • ISAK II • Bahía Blanca
                </div>
              </div>
            </div>

            {/* Floating Credential Tag */}
            <div
              style={{
                position: "absolute",
                top: "20px",
                right: "10px",
                backgroundColor: "#ffffff",
                padding: "10px 16px",
                borderRadius: "var(--radius-md)",
                boxShadow: "0 10px 25px rgba(0,0,0,0.1)",
                display: "flex",
                alignItems: "center",
                gap: "10px",
                border: "1.5px solid var(--primary-200)",
              }}
            >
              <ShieldCheck size={24} color="var(--primary-700)" />
              <div>
                <div style={{ fontSize: "0.74rem", color: "var(--text-light)", fontWeight: 700 }}>
                  Certificación Internacional
                </div>
                <div style={{ fontSize: "0.86rem", fontWeight: 800, color: "var(--primary-900)" }}>
                  ISAK Nivel II
                </div>
              </div>
            </div>
          </div>

          {/* Text Column */}
          <div>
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
              Sobre Mí & Enfoque
            </span>

            <h2
              style={{
                fontSize: "clamp(1.9rem, 3.2vw, 2.6rem)",
                fontWeight: 800,
                color: "var(--primary-950)",
                letterSpacing: "-0.02em",
                lineHeight: 1.2,
                marginBottom: "18px",
              }}
            >
              Nutrición basada en ciencia, sin dietas mágicas ni restricciones.
            </h2>

            <p
              style={{
                fontSize: "1rem",
                color: "var(--text-body)",
                lineHeight: 1.65,
                marginBottom: "16px",
              }}
            >
              Mi propósito es enseñarte a nutrir tu cuerpo con autonomía y confianza. Ya sea que busques mejorar tu rendimiento en un partido de 90 minutos, aumentar masa muscular en el gimnasio, o simplemente ordenar tus comidas de la semana, trabajamos con objetivos claros y viables.
            </p>

            <p
              style={{
                fontSize: "0.95rem",
                color: "var(--text-muted)",
                lineHeight: 1.65,
                marginBottom: "24px",
              }}
            >
              Como antropometrista ISAK II, utilizo la evaluación somatotípica para entender exactamente cómo responde tu cuerpo al entrenamiento y a la nutrición, sin basarnos únicamente en el número de una balanza tradicional.
            </p>

            {/* Checklist */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "12px",
                marginBottom: "30px",
              }}
            >
              {[
                "Atención presencial en 4 sedes",
                "Certificación oficial ISAK Nivel II",
                "Acompañamiento por WhatsApp",
                "Planes con opciones reales de comida",
              ].map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    fontSize: "0.88rem",
                    fontWeight: 600,
                    color: "var(--primary-950)",
                  }}
                >
                  <CheckCircle size={16} color="var(--primary-600)" />
                  <span>{item}</span>
                </div>
              ))}
            </div>

            {/* Instagram Link & WhatsApp Buttons */}
            <div style={{ display: "flex", gap: "14px", flexWrap: "wrap", alignItems: "center" }}>
              <a
                href={NUTRITIONIST_INFO.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "10px 18px",
                  borderRadius: "var(--radius-full)",
                  backgroundColor: "#ffffff",
                  border: "1.5px solid var(--border-medium)",
                  color: "var(--text-dark)",
                  fontSize: "0.88rem",
                  fontWeight: 700,
                  textDecoration: "none",
                  boxShadow: "var(--shadow-xs)",
                }}
              >
                <InstagramIcon size={18} />
                <span>Seguime en Instagram {NUTRITIONIST_INFO.handle}</span>
              </a>

              <a
                href={`https://wa.me/${NUTRITIONIST_INFO.whatsappNumber}?text=${encodeURIComponent(
                  "¡Hola Virginia! 👋 Estuve viendo tu página y me gustaría hacerte una consulta sobre nutrición."
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary"
                style={{
                  padding: "10px 20px",
                  fontSize: "0.88rem",
                  textDecoration: "none",
                }}
              >
                <MessageCircle size={16} />
                <span>Escribir por WhatsApp</span>
              </a>
            </div>
          </div>
        </div>

        {/* Methodology: 4 Steps */}
        <div style={{ textAlign: "center", maxWidth: "600px", margin: "0 auto 40px auto" }}>
          <h3
            style={{
              fontSize: "1.6rem",
              fontWeight: 800,
              color: "var(--primary-950)",
              marginBottom: "8px",
            }}
          >
            ¿Cómo trabajamos juntos?
          </h3>
          <p style={{ fontSize: "0.92rem", color: "var(--text-muted)", margin: 0 }}>
            Un paso a paso claro desde la primera entrevista hasta el seguimiento continuo.
          </p>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: "20px",
          }}
        >
          {steps.map((step, idx) => (
            <div
              key={idx}
              className="glass-panel"
              style={{
                borderRadius: "var(--radius-lg)",
                padding: "26px 20px",
                backgroundColor: "#ffffff",
                border: "1.5px solid var(--border-light)",
                position: "relative",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "16px",
                }}
              >
                <span
                  style={{
                    fontSize: "2rem",
                    fontWeight: 900,
                    color: "var(--primary-200)",
                    lineHeight: 1,
                  }}
                >
                  {step.num}
                </span>
                <div
                  style={{
                    width: "40px",
                    height: "40px",
                    borderRadius: "50%",
                    backgroundColor: "var(--primary-50)",
                    color: "var(--primary-800)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {step.icon}
                </div>
              </div>

              <h4
                style={{
                  fontSize: "1.05rem",
                  fontWeight: 800,
                  color: "var(--primary-950)",
                  marginBottom: "8px",
                }}
              >
                {step.title}
              </h4>
              <p
                style={{
                  fontSize: "0.85rem",
                  color: "var(--text-muted)",
                  lineHeight: 1.5,
                  margin: 0,
                }}
              >
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
