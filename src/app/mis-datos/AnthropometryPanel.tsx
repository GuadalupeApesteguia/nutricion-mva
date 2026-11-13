"use client";

import { useMemo, useState } from "react";
import {
  DEMO_HISTORY,
  DEMO_LATEST_DETAIL,
  METRICS,
  type Measurement,
  type MeasurementDetail,
  type MetricKey,
} from "@/data/antropometria-demo";
import s from "./anthropometry.module.css";

const fmt = (n: number, d: number) =>
  Number.isFinite(n)
    ? n.toLocaleString("es-AR", { minimumFractionDigits: d, maximumFractionDigits: d })
    : "—";

const fmtDate = (iso: string, withYear = true) =>
  new Date(iso + "T12:00:00").toLocaleDateString("es-AR", {
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
  });

const signed = (n: number, d: number) => (n > 0 ? "+" : n < 0 ? "−" : "±") + fmt(Math.abs(n), d);

export default function AnthropometryPanel({
  history = DEMO_HISTORY,
  detail = DEMO_LATEST_DETAIL,
  isDemo = true,
}: {
  history?: Measurement[];
  detail?: MeasurementDetail;
  isDemo?: boolean;
}) {
  const [metric, setMetric] = useState<MetricKey>("grasa");
  const latest = history[history.length - 1];
  const prev = history[history.length - 2];
  const first = history[0];
  const d = detail;

  return (
    <div className={s.panel}>
      {isDemo && (
        <p className={s.demoBadge}>
          Ejemplo · estos datos son de muestra hasta que se carguen tus mediciones
        </p>
      )}

      {/* ---------- 1. Resumen de la última medición ---------- */}
      <section className={s.block}>
        <header className={s.blockHead}>
          <span className={s.eyebrow}>01 · Última medición</span>
          <h2 className={s.blockTitle}>{fmtDate(latest.date)}</h2>
        </header>
        <div className={s.tiles}>
          {METRICS.map((m) => {
            const v = latest[m.key];
            const dPrev = prev ? v - prev[m.key] : NaN;
            const dFirst = history.length > 1 ? v - first[m.key] : NaN;
            return (
              <button
                key={m.key}
                type="button"
                className={`${s.tile} ${metric === m.key ? s.tileOn : ""}`}
                onClick={() => setMetric(m.key)}
                aria-pressed={metric === m.key}
              >
                <span className={s.tileLabel}>{m.label}</span>
                <span className={s.tileValue}>
                  {fmt(v, m.decimals)}
                  <small>{m.unit}</small>
                </span>
                {Number.isFinite(dPrev) && (
                  <span className={s.tileDelta}>
                    <span aria-hidden="true">{dPrev < 0 ? "↓" : dPrev > 0 ? "↑" : "→"}</span>{" "}
                    {signed(dPrev, m.decimals)} {m.unit} vs anterior
                  </span>
                )}
                {Number.isFinite(dFirst) && (
                  <span className={s.tileSince}>
                    {signed(dFirst, m.decimals)} {m.unit} desde el inicio
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* ---------- 2. Evolución ---------- */}
      <section className={s.block}>
        <header className={s.blockHead}>
          <span className={s.eyebrow}>02 · Evolución</span>
          <h2 className={s.blockTitle}>Mi progreso</h2>
        </header>
        <div className={s.tabs} role="tablist" aria-label="Métrica del gráfico">
          {METRICS.map((m) => (
            <button
              key={m.key}
              type="button"
              role="tab"
              aria-selected={metric === m.key}
              className={`${s.tab} ${metric === m.key ? s.tabOn : ""}`}
              onClick={() => setMetric(m.key)}
            >
              {m.label}
            </button>
          ))}
        </div>
        {history.filter((h) => Number.isFinite(h[metric])).length >= 2 ? (
          <LineChart history={history.filter((h) => Number.isFinite(h[metric]))} metric={metric} />
        ) : (
          <p className={s.muted}>
            Con dos o más mediciones vas a ver acá el gráfico de tu evolución.
          </p>
        )}

        <details className={s.tableToggle}>
          <summary>Ver todas las mediciones en tabla</summary>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th scope="col">Fecha</th>
                  {METRICS.map((m) => (
                    <th key={m.key} scope="col" className={s.num}>
                      {m.label} ({m.unit})
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...history].reverse().map((row) => (
                  <tr key={row.date}>
                    <th scope="row">{fmtDate(row.date)}</th>
                    {METRICS.map((m) => (
                      <td key={m.key} className={s.num}>
                        {fmt(row[m.key], m.decimals)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>

      {/* ---------- 3. Detalle ISAK de la última medición ---------- */}
      <section className={s.block}>
        <header className={s.blockHead}>
          <span className={s.eyebrow}>03 · Detalle</span>
          <h2 className={s.blockTitle}>Antropometría ISAK</h2>
          <p className={s.blockSub}>
            {d.talla !== null && <>Talla {fmt(d.talla, 0)} cm · </>}Peso {fmt(latest.peso, 1)} kg
          </p>
          {d.notas && <p className={s.notes}>“{d.notas}”</p>}
        </header>
        <div className={s.detailGrid}>
          {d.pliegues.length > 0 && (
            <DetailList title="Pliegues cutáneos" unit="mm" items={d.pliegues} decimals={1} total />
          )}
          {d.perimetros.length > 0 && (
            <DetailList title="Perímetros" unit="cm" items={d.perimetros} decimals={1} />
          )}
          <div className={s.detailCol}>
            {d.diametros.length > 0 && (
              <DetailList title="Diámetros" unit="cm" items={d.diametros} decimals={1} />
            )}
            {d.somatotipo && (
            <div className={s.somato}>
              <h3 className={s.detailTitle}>Somatotipo</h3>
              <p className={s.somatoValue}>
                {fmt(d.somatotipo.endo, 1)} – {fmt(d.somatotipo.meso, 1)} –{" "}
                {fmt(d.somatotipo.ecto, 1)}
              </p>
              <p className={s.muted}>Endomorfia – Mesomorfia – Ectomorfia</p>
            </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function DetailList({
  title,
  unit,
  items,
  decimals,
  total,
}: {
  title: string;
  unit: string;
  items: { name: string; value: number }[];
  decimals: number;
  total?: boolean;
}) {
  const sum = items.reduce((a, b) => a + b.value, 0);
  return (
    <div className={s.detailCol}>
      <h3 className={s.detailTitle}>
        {title} <span className={s.muted}>({unit})</span>
      </h3>
      <dl className={s.detailList}>
        {items.map((it) => (
          <div key={it.name} className={s.detailRow}>
            <dt>{it.name}</dt>
            <dd>{fmt(it.value, decimals)}</dd>
          </div>
        ))}
        {total && (
          <div className={`${s.detailRow} ${s.detailTotal}`}>
            <dt>Sumatoria</dt>
            <dd>{fmt(sum, decimals)}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}

/* ---------- Gráfico de línea (una sola serie, SVG) ---------- */
function LineChart({ history, metric }: { history: Measurement[]; metric: MetricKey }) {
  const m = METRICS.find((x) => x.key === metric)!;
  const [hover, setHover] = useState<number | null>(null);

  const W = 640;
  const H = 260;
  const pad = { top: 20, right: 24, bottom: 34, left: 48 };
  const iw = W - pad.left - pad.right;
  const ih = H - pad.top - pad.bottom;

  const { pts, ticks, path, area } = useMemo(() => {
    const vals = history.map((h) => h[metric]);
    const lo = Math.min(...vals);
    const hi = Math.max(...vals);
    const span = hi - lo || 1;
    // escala con aire arriba y abajo, redondeada a valores "lindos"
    const step = niceStep((span * 1.4) / 4);
    const min = Math.floor((lo - span * 0.2) / step) * step;
    const max = Math.ceil((hi + span * 0.2) / step) * step;
    const t0 = new Date(history[0].date).getTime();
    const t1 = new Date(history[history.length - 1].date).getTime();
    const x = (date: string) =>
      pad.left + ((new Date(date).getTime() - t0) / (t1 - t0 || 1)) * iw;
    const y = (v: number) => pad.top + (1 - (v - min) / (max - min)) * ih;
    const pts = history.map((h) => ({ x: x(h.date), y: y(h[metric]), v: h[metric], date: h.date }));
    const ticks: { y: number; v: number }[] = [];
    for (let v = min; v <= max + 1e-9; v += step) ticks.push({ y: y(v), v });
    const path = pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
    const area = `${path} L${pts[pts.length - 1].x.toFixed(1)},${pad.top + ih} L${pts[0].x.toFixed(1)},${pad.top + ih} Z`;
    return { pts, ticks, path, area };
  }, [history, metric, iw, ih, pad.left, pad.top]);

  const tickDecimals = m.decimals === 0 ? 0 : 1;
  const hp = hover !== null ? pts[hover] : null;

  return (
    <figure className={s.chart}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={s.svg}
        role="img"
        aria-label={`Evolución de ${m.label}: ${pts
          .map((p) => `${fmtDate(p.date)} ${fmt(p.v, m.decimals)} ${m.unit}`)
          .join(", ")}`}
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="areaFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#f0b0c5" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#f0b0c5" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* grilla y eje Y (recesivos) */}
        {ticks.map((t) => (
          <g key={t.v}>
            <line x1={pad.left} x2={W - pad.right} y1={t.y} y2={t.y} className={s.grid} />
            <text x={pad.left - 10} y={t.y} className={s.axisLabel} textAnchor="end" dominantBaseline="middle">
              {fmt(t.v, tickDecimals)}
            </text>
          </g>
        ))}
        {/* eje X: fechas */}
        {pts.map((p) => (
          <text key={p.date} x={p.x} y={H - 10} className={s.axisLabel} textAnchor="middle">
            {fmtDate(p.date, false)}
          </text>
        ))}

        {/* área + línea (se redibuja al cambiar de métrica) */}
        <g key={metric}>
          <path d={area} fill="url(#areaFill)" className={s.area} />
          <path d={path} className={s.line} pathLength={1} />
        </g>

        {/* guía vertical del hover */}
        {hp && <line x1={hp.x} x2={hp.x} y1={pad.top} y2={pad.top + ih} className={s.crosshair} />}

        {/* puntos */}
        {pts.map((p, i) => (
          <circle
            key={p.date}
            cx={p.x}
            cy={p.y}
            r={hover === i ? 6.5 : 5}
            className={s.dot}
            style={{ animationDelay: `${0.25 + i * 0.08}s` }}
          />
        ))}

        {/* zonas de hover (más grandes que el punto) */}
        {pts.map((p, i) => {
          const left = i === 0 ? pad.left : (pts[i - 1].x + p.x) / 2;
          const right = i === pts.length - 1 ? W - pad.right : (p.x + pts[i + 1].x) / 2;
          return (
            <rect
              key={p.date}
              x={left - (i === 0 ? 12 : 0)}
              y={pad.top}
              width={right - left + (i === 0 ? 12 : 0) + (i === pts.length - 1 ? 12 : 0)}
              height={ih}
              fill="transparent"
              onMouseEnter={() => setHover(i)}
              onTouchStart={() => setHover(i)}
            />
          );
        })}

        {/* último valor etiquetado directamente */}
        {hover === null && (
          <text
            x={pts[pts.length - 1].x}
            y={pts[pts.length - 1].y - 14}
            className={s.directLabel}
            textAnchor="end"
          >
            {fmt(pts[pts.length - 1].v, m.decimals)} {m.unit}
          </text>
        )}
      </svg>

      {hp && (
        <div
          className={s.tooltip}
          style={{
            left: `${(hp.x / W) * 100}%`,
            top: `${(hp.y / H) * 100}%`,
          }}
          role="status"
        >
          <span className={s.ttDate}>{fmtDate(hp.date)}</span>
          <strong>
            {fmt(hp.v, m.decimals)} {m.unit}
          </strong>
        </div>
      )}
      <figcaption className={s.caption}>
        {m.label} ({m.unit}) en cada medición. Pasá el cursor por los puntos para ver el valor.
      </figcaption>
    </figure>
  );
}

function niceStep(raw: number) {
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / pow;
  const nice = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return nice * pow;
}
