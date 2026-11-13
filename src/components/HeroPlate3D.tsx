"use client";

import { useEffect, useState } from "react";
import s from "./HeroPlate3D.module.css";

// Plato 3D generado con Meshy (bife, arroz y ensalada).
// <model-viewer> es un web component: se carga solo en el navegador.
const MODEL_SRC = "/plato/plato-carne.glb";
const POSTER_SRC = "/plato/plato-carne-poster.png";

// Valores aproximados por porción (referencia: tablas USDA).
// position = punto del modelo 3D (x y z, en metros) donde se ancla cada cartel.
const FOODS = [
  { id: "proteina", macro: "Proteína", amount: "39 g", name: "Bife a la plancha", detail: "150 g · 280 kcal", accent: "#c06f8c", position: "0.42 0.06 0.02" },
  { id: "carbohidratos", macro: "Carbohidratos", amount: "45 g", name: "Arroz blanco", detail: "1 taza cocido · 205 kcal", accent: "#2f7fa8", position: "-0.15 0.2 -0.25" },
  { id: "fibra", macro: "Fibra", amount: "4 g", name: "Ensalada", detail: "Lechuga, tomate y zanahoria · 45 kcal", accent: "#2f7fa8", position: "-0.5 0.03 0.12" },
] as const;

type FoodId = (typeof FOODS)[number]["id"];

declare module "react" {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      "model-viewer": React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
        src?: string;
        poster?: string;
        alt?: string;
        loading?: "auto" | "lazy" | "eager";
        reveal?: "auto" | "manual";
        "camera-controls"?: boolean;
        "auto-rotate"?: boolean;
        "auto-rotate-delay"?: number;
        "rotation-per-second"?: string;
        "disable-zoom"?: boolean;
        "disable-pan"?: boolean;
        "interaction-prompt"?: string;
        "camera-orbit"?: string;
        "min-camera-orbit"?: string;
        "max-camera-orbit"?: string;
        "field-of-view"?: string;
        "shadow-intensity"?: string;
        "shadow-softness"?: string;
        exposure?: string;
        "environment-image"?: string;
        "tone-mapping"?: string;
      };
    }
  }
}

export default function HeroPlate3D() {
  const [ready, setReady] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [active, setActive] = useState<FoodId | null>(null);

  useEffect(() => {
    import("@google/model-viewer").then(() => {
      setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      setReady(true);
    });
  }, []);

  return (
    <div className={s.stage}>
      {ready ? (
        <model-viewer
          className={s.viewer}
          src={MODEL_SRC}
          poster={POSTER_SRC}
          alt="Plato con bife a la plancha, arroz blanco y ensalada de lechuga, tomate y zanahoria"
          loading="eager"
          camera-controls
          disable-zoom
          disable-pan
          interaction-prompt="none"
          // se frena mientras se lee un cartel
          auto-rotate={(!reduced && !active) || undefined}
          auto-rotate-delay={0}
          rotation-per-second="14deg"
          camera-orbit="-25deg 68deg auto"
          min-camera-orbit="auto 40deg auto"
          max-camera-orbit="auto 82deg auto"
          field-of-view="28deg"
          shadow-intensity="1"
          shadow-softness="0.9"
          exposure="1.05"
          environment-image="neutral"
          tone-mapping="neutral"
          onPointerLeave={() => setActive(null)}
        >
          {FOODS.map((f) => {
            const isOn = active === f.id;
            return (
              <button
                key={f.id}
                type="button"
                slot={`hotspot-${f.id}`}
                data-position={f.position}
                data-normal="0 1 0"
                className={`${s.hotspot} ${isOn ? s.hotspotOn : ""}`}
                style={{ "--accent": f.accent } as React.CSSProperties}
                onPointerEnter={() => setActive(f.id)}
                onClick={() => setActive(f.id)}
                onFocus={() => setActive(f.id)}
                onBlur={() => setActive(null)}
                aria-label={`${f.name}: ${f.macro} ${f.amount}`}
                aria-expanded={isOn}
              >
                <span className={s.dot} aria-hidden="true" />
                <span className={s.label} aria-hidden="true">
                  <span className={s.macro}>{f.macro}</span>
                  <strong className={s.amount}>{f.amount}</strong>
                  <span className={s.name}>{f.name}</span>
                  <span className={s.detail}>{f.detail}</span>
                </span>
              </button>
            );
          })}
        </model-viewer>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={POSTER_SRC} alt="" aria-hidden="true" className={s.viewer} />
      )}
    </div>
  );
}
