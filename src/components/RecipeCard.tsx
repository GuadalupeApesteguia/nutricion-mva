"use client";

import { useEffect, useState } from "react";
import s from "./RecipeCard.module.css";

type Recipe = {
  nombre: string;
  porcion: string;
  P: number;
  HC: number;
  G: number;
  ing: [string, string, number][];
};

const RECIPES: Recipe[] = [
  {
    nombre: "Barritas de quinoa pop",
    porcion: "1 BARRITA",
    P: 4, HC: 18, G: 8,
    ing: [["Quinoa pop", "15 g", 55], ["Mantequilla de maní", "10 g", 60], ["Miel", "5 g", 15], ["Chocolate amargo", "5 g", 27]],
  },
  {
    nombre: "Bowl de yogur y frutos rojos",
    porcion: "1 BOWL",
    P: 13, HC: 44, G: 10,
    ing: [["Yogur natural", "200 g", 120], ["Avena", "30 g", 115], ["Frutos rojos", "80 g", 40], ["Semillas de chía", "10 g", 49]],
  },
  {
    nombre: "Tostadas con palta y huevo",
    porcion: "1 PORCIÓN",
    P: 15, HC: 33, G: 20,
    ing: [["Pan integral", "2 rodajas", 160], ["Palta", "½ unidad", 120], ["Huevo", "1 unidad", 75], ["Tomate", "½ unidad", 10]],
  },
];

const CYCLE = 7500; // ms que dura cada receta
const TICK = 50;
const start = (i: number) => 500 + i * 750;

/** Tarjeta de la portada: cada ingrediente se suma y las calorías suben. */
export default function RecipeCard() {
  const [r, setR] = useState(0);
  const [t, setT] = useState(0);
  const [still, setStill] = useState(false);

  // Con "reducir movimiento" se muestra la receta completa y no rota sola
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setStill(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (still) return;
    const id = setInterval(() => {
      setT((prev) => {
        if (prev + TICK >= CYCLE) {
          setR((x) => (x + 1) % RECIPES.length);
          return 0;
        }
        return prev + TICK;
      });
    }, TICK);
    return () => clearInterval(id);
  }, [still]);

  const time = still ? CYCLE : t;
  const rc = RECIPES[r];
  const total = rc.ing.reduce((a, x) => a + x[2], 0);
  let k = 0;
  rc.ing.forEach((x, i) => {
    const f = Math.max(0, Math.min(1, (time - start(i)) / 600));
    k += x[2] * (1 - Math.pow(1 - f, 3));
  });
  const frac = total ? k / total : 0;
  const macros = [
    { label: "Proteínas", v: rc.P, bg: "#f8e9e8", bar: "#c98884", max: 30 },
    { label: "Hidratos", v: rc.HC, bg: "#f3ece1", bar: "#a88b5e", max: 60 },
    { label: "Grasas", v: rc.G, bg: "#eaf5e5", bar: "#6e9e5e", max: 30 },
  ];
  const pct = (x: number) => `${Math.round(Math.min(1, x) * 100)}%`;

  return (
    <div className={s.stack}>
      <div aria-hidden="true" className={`${s.back} ${s.backGreen}`} />
      <div aria-hidden="true" className={`${s.back} ${s.backPink}`} />

      <div key={r} className={s.card} aria-live="off">
        <div className={s.top}>
          <p className={s.kicker}>RECETA DE LA SEMANA</p>
          <p className={s.portion}>{rc.porcion}</p>
        </div>
        <p className={s.name}>{rc.nombre}</p>
        <div className={s.kcalRow}>
          <p className={s.kcal}>{Math.round(k)}</p>
          <p className={s.unit}>kcal</p>
        </div>
        <div className={s.track}>
          <div className={s.fill} style={{ width: pct(k / 500) }} />
        </div>
        <p className={s.total}>{total} KCAL</p>

        <div className={s.macros}>
          {macros.map((m) => (
            <div key={m.label} className={s.macro} style={{ background: m.bg }}>
              <p className={s.macroLabel}>{m.label}</p>
              <p className={s.macroVal}>
                {Math.round(m.v * frac)}
                <span> g</span>
              </p>
              <div className={s.macroTrack}>
                <div style={{ width: pct((m.v * frac) / m.max), background: m.bar }} />
              </div>
            </div>
          ))}
        </div>

        <ul className={s.list}>
          {rc.ing
            .filter((_, i) => time >= start(i))
            .map(([nombre, cant, kcal]) => (
              <li key={nombre} className={s.row}>
                <span>
                  {nombre} <span className={s.qty}>· {cant}</span>
                </span>
                <span className={s.chip}>+{kcal} kcal</span>
              </li>
            ))}
        </ul>
      </div>

      <div className={s.foot}>
        <p>Valores aproximados · más en @nutricion.mva</p>
        <div role="group" aria-label="Elegir receta" className={s.dots}>
          {RECIPES.map((x, i) => (
            <button
              key={x.nombre}
              type="button"
              aria-label={`Ver ${x.nombre}`}
              aria-pressed={i === r}
              onClick={() => {
                setR(i);
                setT(0);
              }}
            >
              <span className={i === r ? s.dotOn : s.dot} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
