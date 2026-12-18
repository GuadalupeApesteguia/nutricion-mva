"use client";

import { useEffect, useRef, useState } from "react";
import KiwiAvatar, { type KiwiMood } from "./KiwiAvatar";
import type { KiwiScene } from "./kiwi3d-scene";
import s from "./kiwi3d.module.css";

type Props = {
  className?: string;
  /** El botón o el texto que lo rodea ya describe a Kiwi: no se anuncia aparte. */
  decorative?: boolean;
  /** Cómo reacciona: "celebrate" salta, "wave" saluda. Se repite cada vez que cambia reactKey. */
  mood?: KiwiMood;
  reactKey?: string | number;
  /** Pensando (por ejemplo, mientras escribe la respuesta). */
  thinking?: boolean;
};

/**
 * Kiwi en 3D: saluda, parpadea, te mira con los ojos y salta si lo tocás.
 * La escena (three.js) se carga recién en el navegador. Mientras carga no se
 * muestra nada; el dibujo plano queda solo para dispositivos sin WebGL.
 */
export default function Kiwi3D({ className, decorative = false, mood, reactKey, thinking = false }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<KiwiScene | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // se carga cuando el navegador está libre, para no competir con lo que se ve primero
    const load = () => import("./kiwi3d-scene")
      .then(({ createKiwiScene }) => {
        if (cancelled) return;
        try {
          const scene = createKiwiScene(host, { reduced, onFail: () => setState("failed") });
          dispose = scene.dispose;
          sceneRef.current = scene;
          setState("ready");
        } catch {
          setState("failed");
        }
      })
      .catch(() => {
        if (!cancelled) setState("failed");
      });

    let idle = 0;
    let timer = 0;
    // Safari no tiene requestIdleCallback: ahí se espera un instante
    if (typeof window.requestIdleCallback === "function") idle = window.requestIdleCallback(load, { timeout: 600 });
    else timer = setTimeout(load, 1200) as unknown as number;

    return () => {
      cancelled = true;
      if (idle) window.cancelIdleCallback(idle);
      if (timer) window.clearTimeout(timer);
      sceneRef.current = null;
      dispose?.();
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.setThinking(thinking);
  }, [thinking, state]);

  useEffect(() => {
    if (mood === "celebrate") sceneRef.current?.jump();
    else if (mood === "wave") sceneRef.current?.wave();
  }, [mood, reactKey, state]);

  return (
    <div
      className={`${s.box} ${className ?? ""}`}
      {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": "Kiwi, la mascota de Virginia, te saluda" })}
    >
      <div ref={hostRef} className={`${s.host} ${state === "ready" ? s.on : ""}`} />
      {/* Solo si el dispositivo no puede dibujar 3D. Mientras carga no se muestra nada plano, para que no parpadee. */}
      {state === "failed" && <KiwiAvatar mood="wave" size={200} className={s.fallback} />}
    </div>
  );
}
