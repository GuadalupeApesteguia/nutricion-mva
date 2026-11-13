"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { NUTRITIONIST_INFO } from "@/data/services";
import { Calendar, ShieldCheck, MapPin, PhoneCall, Menu, X } from "lucide-react";
import InstagramIcon from "@/components/InstagramIcon";

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="glass-nav" style={{ position: "sticky", top: 0, zIndex: 100 }}>
      <div
        className="main-container"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          paddingTop: "14px",
          paddingBottom: "14px",
        }}
      >
        {/* Brand identity */}
        <Link
          href="/"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            textDecoration: "none",
          }}
        >
          <div
            style={{
              position: "relative",
              width: "44px",
              height: "44px",
              borderRadius: "50%",
              overflow: "hidden",
              border: "2px solid var(--primary-500)",
              boxShadow: "var(--shadow-sm)",
              flexShrink: 0,
            }}
          >
            <Image
              src="/virginia-profile.png"
              alt="Virginia Apesteguia"
              fill
              style={{ objectFit: "cover" }}
              priority
            />
          </div>
          <div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <span
                style={{
                  fontSize: "1.1rem",
                  fontWeight: 800,
                  color: "var(--primary-900)",
                  letterSpacing: "-0.01em",
                }}
              >
                nutricion.mva
              </span>
              <span
                style={{
                  display: "inline-block",
                  width: "8px",
                  height: "8px",
                  borderRadius: "50%",
                  backgroundColor: "var(--primary-500)",
                }}
                title="Turnos disponibles"
              />
            </div>
            <p
              style={{
                fontSize: "0.78rem",
                color: "var(--text-muted)",
                fontWeight: 500,
                marginTop: "-2px",
              }}
            >
              Lic. Virginia Apesteguia · ISAK II
            </p>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav
          style={{
            display: "flex",
            alignItems: "center",
            gap: "24px",
          }}
          className="desktop-nav"
        >
          <a
            href="#sedes"
            style={{
              fontSize: "0.92rem",
              fontWeight: 700,
              color: "var(--primary-800)",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <MapPin size={16} color="var(--primary-600)" />
            Sedes & Días
          </a>
          <a
            href="#turnero"
            style={{
              fontSize: "0.92rem",
              fontWeight: 700,
              color: "var(--primary-800)",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Calendar size={16} color="var(--primary-600)" />
            Turnero
          </a>
          <a
            href="#servicios"
            style={{
              fontSize: "0.92rem",
              fontWeight: 500,
              color: "var(--text-body)",
            }}
          >
            Servicios
          </a>
          <a
            href="#sobre-mi"
            style={{
              fontSize: "0.92rem",
              fontWeight: 500,
              color: "var(--text-body)",
            }}
          >
            Sobre Mí
          </a>
          <a
            href="#preparacion"
            style={{
              fontSize: "0.92rem",
              fontWeight: 500,
              color: "var(--text-body)",
            }}
          >
            Preparación
          </a>
          <a
            href="#faqs"
            style={{
              fontSize: "0.92rem",
              fontWeight: 500,
              color: "var(--text-body)",
            }}
          >
            Preguntas
          </a>
        </nav>

        {/* Action buttons */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
          }}
        >
          <a
            href={NUTRITIONIST_INFO.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Instagram @nutricion.mva"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: "38px",
              height: "38px",
              borderRadius: "50%",
              backgroundColor: "#ffffff",
              border: "1px solid var(--border-light)",
              color: "#E1306C",
              boxShadow: "var(--shadow-xs)",
              transition: "transform var(--tr-fast)",
            }}
          >
            <InstagramIcon size={18} color="#E1306C" />
          </a>

          <a
            href={`https://wa.me/${NUTRITIONIST_INFO.whatsappNumber}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary"
            style={{
              padding: "8px 18px",
              fontSize: "0.88rem",
            }}
          >
            <PhoneCall size={15} />
            <span className="btn-text">WhatsApp</span>
          </a>

          <a
            href="#turnero"
            className="btn-primary"
            style={{
              padding: "8px 18px",
              fontSize: "0.88rem",
            }}
          >
            <Calendar size={15} />
            <span className="btn-text">Reservar Turno</span>
          </a>

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="mobile-menu-btn"
            style={{
              display: "none",
              padding: "8px",
              color: "var(--primary-900)",
            }}
            aria-label="Abrir menú"
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div
          style={{
            backgroundColor: "#ffffff",
            borderBottom: "1px solid var(--border-medium)",
            padding: "20px",
            display: "flex",
            flexDirection: "column",
            gap: "16px",
          }}
        >
          <a
            href="#sedes"
            onClick={() => setMobileMenuOpen(false)}
            style={{ fontWeight: 700, color: "var(--primary-800)" }}
          >
            📍 Sedes & Días de Atención
          </a>
          <a
            href="#turnero"
            onClick={() => setMobileMenuOpen(false)}
            style={{ fontWeight: 700, color: "var(--primary-800)" }}
          >
            📅 Reservar Turno Online
          </a>
          <a
            href="#servicios"
            onClick={() => setMobileMenuOpen(false)}
            style={{ fontWeight: 500 }}
          >
            🥗 Servicios Nutricionales
          </a>
          <a
            href="#sobre-mi"
            onClick={() => setMobileMenuOpen(false)}
            style={{ fontWeight: 500 }}
          >
            👩‍⚕️ Sobre Mí & Método
          </a>
          <a
            href="#preparacion"
            onClick={() => setMobileMenuOpen(false)}
            style={{ fontWeight: 500 }}
          >
            📐 Preparación para la Consulta
          </a>
          <a
            href="#faqs"
            onClick={() => setMobileMenuOpen(false)}
            style={{ fontWeight: 500 }}
          >
            ❓ Preguntas Frecuentes
          </a>
        </div>
      )}

      <style jsx>{`
        @media (max-width: 820px) {
          .desktop-nav {
            display: none !important;
          }
          .mobile-menu-btn {
            display: inline-flex !important;
          }
          .btn-text {
            display: none;
          }
        }
      `}</style>
    </header>
  );
}
