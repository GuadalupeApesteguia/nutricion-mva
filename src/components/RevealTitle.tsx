"use client";

import { useEffect, useRef, useState, type CSSProperties, type ElementType } from "react";
import s from "./RevealTitle.module.css";

export type TitleSegment = { text: string; em?: boolean };

type Props = {
  segments: TitleSegment[];
  eyebrow?: string;
  as?: ElementType;
  className?: string;
  style?: CSSProperties;
};

/**
 * Título que aparece palabra por palabra cuando entra en pantalla al bajar.
 * La palabra destacada (em) recibe además un subrayado pastel que se dibuja.
 */
export default function RevealTitle({ segments, eyebrow, as: Tag = "h2", className, style }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect(); // se anima una sola vez
        }
      },
      { threshold: 0.3, rootMargin: "0px 0px -8% 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Numeramos las palabras para escalonar la animación. El espacio va antes
  // de cada palabra (nunca antes de un signo como "?" o "."), así quedan pegados.
  let i = 0;
  const words = (text: string, skipFirstSpace = false) =>
    text
      .split(" ")
      .filter(Boolean)
      .map((w, n) => {
        const idx = i++;
        const space = idx > 0 && !(skipFirstSpace && n === 0) && !/^[?.!,;:]/.test(w) ? " " : "";
        return (
          <span key={idx}>
            {space}
            <span className={s.slot}>
              <span className={s.word} style={{ "--i": idx } as CSSProperties}>
                {w}
              </span>
            </span>
          </span>
        );
      });

  return (
    <div ref={ref} className={s.block} data-title-block="" data-inview={inView ? "true" : undefined}>
      {eyebrow && <span className={s.eyebrow}>{eyebrow}</span>}
      <Tag className={`${s.title} ${className ?? ""}`} style={style} aria-label={segments.map((g) => g.text).join(" ").replace(/\s+([?.!,])/g, "$1")}>
        <span aria-hidden="true">
          {segments.map((seg, k) =>
            seg.em ? (
              <span key={k}>
                {i > 0 ? " " : ""}
                <em className={s.em} style={{ "--i": i } as CSSProperties}>
                  {words(seg.text, true)}
                </em>
              </span>
            ) : (
              <span key={k}>{words(seg.text)}</span>
            )
          )}
        </span>
      </Tag>
    </div>
  );
}
