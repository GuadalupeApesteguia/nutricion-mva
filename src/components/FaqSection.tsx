"use client";

import React, { useState } from "react";
import { FAQS } from "@/data/services";
import { ChevronDown, HelpCircle } from "lucide-react";

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggleFaq = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section
      style={{
        paddingTop: "50px",
        paddingBottom: "70px",
        backgroundColor: "var(--bg-page)",
      }}
    >
      <div className="main-container" style={{ maxWidth: "800px" }}>
        <div style={{ textAlign: "center", marginBottom: "36px" }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              backgroundColor: "var(--primary-50)",
              color: "var(--primary-800)",
              fontSize: "0.8rem",
              fontWeight: 700,
              padding: "4px 12px",
              borderRadius: "var(--radius-full)",
              marginBottom: "10px",
            }}
          >
            <HelpCircle size={14} />
            Dudas Comunes
          </div>
          <h2
            style={{
              fontSize: "clamp(1.7rem, 2.8vw, 2.2rem)",
              fontWeight: 800,
              color: "var(--primary-950)",
            }}
          >
            Preguntas Frecuentes
          </h2>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {FAQS.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={idx}
                className="glass-panel"
                style={{
                  borderRadius: "var(--radius-md)",
                  overflow: "hidden",
                  border: "1px solid var(--border-light)",
                  backgroundColor: "#ffffff",
                  transition: "all var(--tr-fast)",
                }}
              >
                <button
                  onClick={() => toggleFaq(idx)}
                  style={{
                    width: "100%",
                    padding: "18px 22px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    textAlign: "left",
                    fontWeight: 700,
                    fontSize: "0.98rem",
                    color: "var(--primary-900)",
                  }}
                >
                  <span>{faq.question}</span>
                  <ChevronDown
                    size={18}
                    color="var(--primary-700)"
                    style={{
                      transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                      transition: "transform var(--tr-fast)",
                      flexShrink: 0,
                      marginLeft: "12px",
                    }}
                  />
                </button>

                {isOpen && (
                  <div
                    style={{
                      padding: "0 22px 20px 22px",
                      fontSize: "0.9rem",
                      color: "var(--text-muted)",
                      lineHeight: 1.6,
                      borderTop: "1px solid rgba(0,0,0,0.04)",
                      paddingTop: "12px",
                    }}
                  >
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
