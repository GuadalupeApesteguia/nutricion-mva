"use client";

import { useEffect, useRef, useState } from "react";
import s from "./HeroPlate.module.css";

// Plato generado con IA (Canva) y separado en capas: plato vacío + cada alimento.
// Todas las capas tienen el mismo tamaño, así al apilarse forman la foto original.
const PLATE_SRC = "/plato/plato-vacio.webp";
const LAYERS = [
  { id: "arroz", src: "/plato/arroz.webp", delay: 0.45 },
  { id: "brocoli", src: "/plato/brocoli.webp", delay: 0.7 },
  { id: "pollo", src: "/plato/pollo.webp", delay: 0.95 },
  { id: "palta", src: "/plato/palta.webp", delay: 1.2 },
];

// Valores aproximados por porción (referencia: tablas USDA).
// x/y/w/h = zona (en % de la imagen) donde está cada alimento.
const FOODS = [
  { id: "carbohidratos", macro: "Carbohidratos", amount: "45 g", name: "Arroz integral", detail: "1 taza cocido · 216 kcal", accent: "#2f7fa8", x: 39, y: 29, w: 30, h: 24 },
  { id: "fibra", macro: "Fibra", amount: "5 g", name: "Brócoli", detail: "1 taza cocido · 55 kcal", accent: "#2f7fa8", x: 69, y: 33, w: 27, h: 34 },
  { id: "proteina", macro: "Proteína", amount: "46 g", name: "Pechuga de pollo", detail: "150 g · 248 kcal", accent: "#c06f8c", x: 36, y: 64, w: 32, h: 38 },
  { id: "grasas", macro: "Grasas saludables", amount: "15 g", name: "Palta", detail: "½ unidad · 160 kcal", accent: "#c06f8c", x: 69, y: 67, w: 26, h: 36 },
] as const;

type FoodId = (typeof FOODS)[number]["id"];

export default function HeroPlate() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<FoodId | null>(null);

  // El plato se inclina suavemente siguiendo el cursor.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    const onMove = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width * 0.9)));
      ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height * 0.9)));
    };
    const onLeave = () => { tx = 0; ty = 0; };
    const tick = () => {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      stage.style.setProperty("--rx", `${(-cy * 12).toFixed(2)}deg`);
      stage.style.setProperty("--ry", `${(cx * 12).toFixed(2)}deg`);
      // píxeles enteros: evita que los carteles se vean borrosos
      stage.style.setProperty("--tx", `${Math.round(cx * 16)}px`);
      stage.style.setProperty("--ty", `${Math.round(cy * 10)}px`);
      raf = requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", onMove);
    document.addEventListener("pointerleave", onLeave);
    raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className={s.stage} ref={stageRef} onPointerLeave={() => setActive(null)}>
      <div className={s.shadow} aria-hidden="true" />
      <div className={s.plate}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={PLATE_SRC}
          alt="Plato con pechuga de pollo, arroz integral, palta y brócoli"
          className={s.photo}
          draggable={false}
        />
        {/* Cada alimento cae por separado al cargar la página */}
        {LAYERS.map((l) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={l.id}
            src={l.src}
            alt=""
            aria-hidden="true"
            className={s.foodLayer}
            style={{ animationDelay: `${l.delay}s` }}
            draggable={false}
          />
        ))}

        {FOODS.map((f) => {
          const isOn = active === f.id;
          return (
            <div
              key={f.id}
              className={s.zone}
              style={{ left: `${f.x}%`, top: `${f.y}%`, width: `${f.w}%`, height: `${f.h}%` }}
              onPointerEnter={() => setActive(f.id)}
              onClick={() => setActive(isOn ? null : f.id)}
              onFocus={() => setActive(f.id)}
              onBlur={() => setActive(null)}
              tabIndex={0}
              role="button"
              aria-label={`${f.name}: ${f.macro} ${f.amount}`}
              aria-expanded={isOn}
            />
          );
        })}
      </div>

      {/* Carteles en una capa plana (sin 3D) para que el texto se vea nítido */}
      <div className={s.labels} aria-hidden="true">
        {FOODS.map((f) => {
          const isOn = active === f.id;
          const below = f.y > 50;
          return (
            <div
              key={f.id}
              className={`${s.label} ${isOn ? s.labelOn : ""} ${below ? s.labelBelow : ""}`}
              style={
                {
                  left: `${f.x}%`,
                  top: below ? `${f.y + f.h * 0.3}%` : undefined,
                  bottom: below ? undefined : `${100 - (f.y - f.h * 0.3)}%`,
                  "--accent": f.accent,
                } as React.CSSProperties
              }
            >
              <span className={s.macro}>{f.macro}</span>
              <strong className={s.amount}>{f.amount}</strong>
              <span className={s.name}>{f.name}</span>
              <span className={s.detail}>{f.detail}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
