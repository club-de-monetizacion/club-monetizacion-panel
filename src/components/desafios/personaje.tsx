import { memo, type CSSProperties, type ReactNode } from "react";
import { COLORES_PELO, COLORES_ROPA, PIELES, type Personaje } from "@/lib/personaje";
import { cn } from "@/lib/utils";

/**
 * El muñeco de un creador, dibujado en SVG a partir de su `Personaje` (ver `lib/personaje.ts`).
 * Diseño propio del Club: cabezón, con contorno oscuro de «pegatina», sombra y brillo suaves.
 *
 * Va por piezas con su clase (`pj-cabeza`, `pj-ojos`, `pj-brazo-i`…) para animarlas con CSS
 * (`globals.css`, «EL PERSONAJE»). `animado` elige qué hace:
 *  · "quieto"  — nada (muestras del editor, listas);
 *  · "vivo"    — respira, mueve un poco la cabeza y parpadea;
 *  · "camina"  — además da pasos y balancea los brazos (el paseo de la plaza).
 * Al pasar el ratón por encima de un `.group`, saluda con la mano.
 * Solo se animan `transform`s: lo hace la tarjeta gráfica y no recalcula la página.
 *
 * Sin degradados ni ids: se puede pintar muchas veces en la misma página.
 */

const BORDE = "#171329";
const TINTA = "#1c1730";
const SOMBRA = "rgba(16,10,40,0.22)";
const LUZ = "rgba(255,255,255,0.22)";
const PANTALON = "#2b2f45";
const ZAPATO = "#191b2e";

/** Mezcla un color con negro (`t` < 0) o blanco (`t` > 0). */
function tono(hex: string, t: number): string {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) =>
    Math.round(t < 0 ? v * (1 + t) : v + (255 - v) * t),
  );
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

type Pintura = { fill: string; stroke?: string; strokeWidth?: number };

/**
 * Pinta unas formas con contorno solo por fuera: primero todas en grueso con el color del
 * borde y después todas rellenas encima. Así, donde se juntan (los rizos), no queda raya.
 */
function ConBorde({ formas, fill, grosor = 2.4 }: { formas: (p: Pintura) => ReactNode; fill: string; grosor?: number }) {
  return (
    <>
      <g strokeLinejoin="round">{formas({ fill: BORDE, stroke: BORDE, strokeWidth: grosor * 2 })}</g>
      <g>{formas({ fill })}</g>
    </>
  );
}

function formaCabeza(forma: Personaje["forma"], p: Pintura) {
  if (forma === "ovalada") return <ellipse cx="60" cy="54" rx="29" ry="34" {...p} />;
  if (forma === "cuadrada") return <rect x="29" y="23" width="62" height="62" rx="20" {...p} />;
  return <circle cx="60" cy="54" r="32" {...p} />;
}

/** El pelo que queda detrás de la cabeza (melena, coleta, moño). */
function PeloAtras({ pelo, color }: { pelo: Personaje["pelo"]; color: string }) {
  if (pelo === "largo")
    return (
      <ConBorde
        fill={color}
        formas={(p) => <path d="M26 54 Q24 15 60 14 Q96 15 94 54 L96 100 Q88 106 82 98 L82 62 L38 62 L38 98 Q32 106 24 100Z" {...p} />}
      />
    );
  if (pelo === "coleta")
    return <ConBorde fill={color} formas={(p) => <ellipse cx="94" cy="46" rx="10" ry="19" transform="rotate(22 94 46)" {...p} />} />;
  if (pelo === "mono") return <ConBorde fill={color} formas={(p) => <circle cx="60" cy="15" r="11" {...p} />} />;
  return null;
}

const RIZOS: [number, number][] = [
  [29, 50], [30, 38], [37, 28], [47, 21], [59, 18], [71, 20], [82, 26], [89, 36], [91, 48],
];

function PeloDelante({ pelo, color, colorRopa }: { pelo: Personaje["pelo"]; color: string; colorRopa: string }) {
  const brillo = <path d="M40 27 Q50 21 62 21" stroke={LUZ} strokeWidth="3" fill="none" strokeLinecap="round" />;
  switch (pelo) {
    case "corto":
      return (
        <g>
          <ConBorde fill={color} formas={(p) => <path d="M27 52 Q24 17 60 16 Q96 17 93 52 Q90 36 78 32 Q66 40 50 33 Q36 36 27 52Z" {...p} />} />
          {brillo}
        </g>
      );
    case "largo":
      return (
        <g>
          <ConBorde fill={color} formas={(p) => <path d="M27 56 Q25 16 60 15 Q95 16 93 56 Q88 34 70 31 Q56 39 42 33 Q32 40 27 56Z" {...p} />} />
          {brillo}
        </g>
      );
    case "rizado":
      return (
        <g>
          <ConBorde
            fill={color}
            formas={(p) => (
              <>
                <path d="M30 46 Q30 22 60 20 Q90 22 90 46 Q75 34 60 36 Q45 34 30 46Z" {...p} />
                {RIZOS.map(([x, y]) => (
                  <circle key={`${x}-${y}`} cx={x} cy={y} r="9" {...p} />
                ))}
              </>
            )}
          />
          {RIZOS.filter((_, i) => i % 2 === 1).map(([x, y]) => (
            <circle key={`b${x}`} cx={x - 2.5} cy={y - 3} r="2.4" fill={LUZ} />
          ))}
        </g>
      );
    case "coleta":
      return (
        <g>
          <ConBorde fill={color} formas={(p) => <path d="M27 52 Q24 17 60 16 Q96 17 93 52 Q86 30 60 30 Q44 30 27 52Z" {...p} />} />
          {brillo}
          <circle cx="88" cy="31" r="3.6" fill={colorRopa} stroke={BORDE} strokeWidth="1.6" />
        </g>
      );
    case "mono":
      return (
        <g>
          <ConBorde fill={color} formas={(p) => <path d="M28 50 Q26 19 60 18 Q94 19 92 50 Q86 30 60 29 Q34 30 28 50Z" {...p} />} />
          {brillo}
        </g>
      );
    case "cresta":
      return (
        <g>
          <path d="M29 46 Q30 20 60 19 Q90 20 91 46 Q78 30 60 30 Q42 30 29 46Z" fill={color} opacity="0.35" />
          <ConBorde fill={color} formas={(p) => <path d="M52 32 Q48 7 60 1 Q72 7 68 32 Q60 27 52 32Z" {...p} />} />
          <path d="M57 26 Q56 12 60 7" stroke={LUZ} strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </g>
      );
    case "rapado":
      return <path d="M29 46 Q30 20 60 19 Q90 20 91 46 Q78 30 60 30 Q42 30 29 46Z" fill={color} opacity="0.8" />;
    default:
      return <ellipse cx="46" cy="32" rx="9" ry="4.5" fill="#fff" opacity="0.28" transform="rotate(-25 46 32)" />;
  }
}

function Ojo({ x, tipo }: { x: number; tipo: Personaje["ojos"] }) {
  switch (tipo) {
    case "grandes":
      return (
        <g>
          <ellipse cx={x} cy="55" rx="6.4" ry="7.4" fill="#fff" stroke={BORDE} strokeWidth="1.6" />
          <circle cx={x + 0.6} cy="56" r="4.2" fill="#4a3424" />
          <circle cx={x + 0.6} cy="56" r="2.4" fill={TINTA} />
          <circle cx={x + 2.2} cy="53.6" r="1.6" fill="#fff" />
        </g>
      );
    case "felices":
      return <path d={`M${x - 5} 57 Q${x} 50 ${x + 5} 57`} stroke={TINTA} strokeWidth="3" fill="none" strokeLinecap="round" />;
    case "serios":
      return (
        <g>
          <ellipse cx={x} cy="56" rx="4.4" ry="3" fill={TINTA} />
          <path d={`M${x - 5.5} 53.6 L${x + 5.5} 53.6`} stroke={TINTA} strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );
    default:
      return (
        <g>
          <ellipse cx={x} cy="55.4" rx="3.6" ry="4.4" fill={TINTA} />
          <circle cx={x + 1.3} cy="53.6" r="1.25" fill="#fff" />
        </g>
      );
  }
}

function Boca({ tipo }: { tipo: Personaje["boca"] }) {
  switch (tipo) {
    case "risa":
      return (
        <g>
          <path d="M50 67 Q60 82 70 67Z" fill="#5a1f2b" stroke={BORDE} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M52.4 67.8 L67.6 67.8 L66.6 70.4 L53.4 70.4Z" fill="#fff" />
          <ellipse cx="60" cy="75" rx="4.2" ry="2.1" fill="#ff7a8a" />
        </g>
      );
    case "abierta":
      return (
        <g>
          <ellipse cx="60" cy="70.5" rx="4.4" ry="5.4" fill="#5a1f2b" stroke={BORDE} strokeWidth="1.6" />
          <ellipse cx="60" cy="73" rx="2.6" ry="1.6" fill="#ff7a8a" />
        </g>
      );
    case "neutra":
      return <path d="M54 70 L66 70" stroke={TINTA} strokeWidth="2.6" strokeLinecap="round" />;
    default:
      return <path d="M52 68 Q60 76 68 68" stroke={TINTA} strokeWidth="2.6" fill="none" strokeLinecap="round" />;
  }
}

const TORSO = "M36 97 Q36 88 48 88 L72 88 Q84 88 84 97 L86 132 Q86 139 79 139 L41 139 Q34 139 34 132Z";

function Ropa({ tipo, color }: { tipo: Personaje["ropa"]; color: string }) {
  return (
    <g>
      <path d={TORSO} fill={color} stroke={BORDE} strokeWidth="2.4" strokeLinejoin="round" />
      {/* sombra del lado derecho y brillo del izquierdo: le dan volumen */}
      <path d="M72 89 Q83 89 83 97 L85 132 Q85 138 79 138 L70 138 Q76 112 72 89Z" fill={SOMBRA} />
      <path d="M40 97 Q41 92 46 91" stroke={LUZ} strokeWidth="3" fill="none" strokeLinecap="round" />
      {tipo === "camiseta" && <path d="M51 88 Q60 97 69 88" stroke={tono(color, -0.35)} strokeWidth="2.4" fill="none" strokeLinecap="round" />}
      {tipo === "sudadera" && (
        <g>
          <path d="M43 90 Q60 102 77 90" stroke={tono(color, -0.3)} strokeWidth="5" fill="none" strokeLinecap="round" />
          <rect x="47" y="116" width="26" height="13" rx="5" fill={tono(color, -0.18)} stroke={tono(color, -0.4)} strokeWidth="1.2" />
          <path d="M56 96 L55 107 M64 96 L65 107" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity="0.9" />
        </g>
      )}
      {tipo === "camisa" && (
        <g>
          <path d="M50 88 L60 97 L53 103Z M70 88 L60 97 L67 103Z" fill="#fff" stroke={BORDE} strokeWidth="1.4" strokeLinejoin="round" />
          {[107, 117, 127].map((y) => (
            <circle key={y} cx="60" cy={y} r="1.7" fill={tono(color, -0.45)} />
          ))}
        </g>
      )}
      {tipo === "chaqueta" && (
        <g>
          <path d="M53 88 L67 88 L66 138 L54 138Z" fill="#eef0f6" />
          <path d="M53 89 L58 113 M67 89 L62 113" stroke={tono(color, -0.4)} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M60 113 L60 138" stroke={tono(color, -0.25)} strokeWidth="1.4" />
        </g>
      )}
    </g>
  );
}

function Accesorio({ tipo, colorRopa }: { tipo: Personaje["accesorio"]; colorRopa: string }) {
  switch (tipo) {
    case "lentes":
      return (
        <g stroke={BORDE} strokeWidth="2.6" fill="rgba(180,220,255,0.16)">
          <rect x="39.5" y="47.5" width="17" height="14" rx="5.5" />
          <rect x="63.5" y="47.5" width="17" height="14" rx="5.5" />
          <path d="M56.5 54 Q60 51 63.5 54 M39.5 53 L29 51 M80.5 53 L91 51" fill="none" />
          <path d="M43 51 L47 49" stroke="#fff" strokeWidth="1.6" opacity="0.7" strokeLinecap="round" />
        </g>
      );
    case "gorra":
      return (
        <g>
          <ConBorde fill={colorRopa} formas={(p) => <path d="M27 45 Q28 12 60 12 Q92 12 93 45Z" {...p} />} />
          <path d="M70 15 Q88 20 92 42 L86 42 Q84 24 70 15Z" fill={SOMBRA} />
          <path d="M27 45 L93 45" stroke={tono(colorRopa, -0.4)} strokeWidth="3" />
          <ConBorde fill={tono(colorRopa, -0.15)} grosor={2} formas={(p) => <path d="M60 44 Q90 38 107 48 Q93 52 60 47Z" {...p} />} />
          <path d="M40 22 Q50 16 60 16" stroke={LUZ} strokeWidth="3" fill="none" strokeLinecap="round" />
          <circle cx="60" cy="13.5" r="3" fill={tono(colorRopa, -0.35)} />
        </g>
      );
    case "audifonos":
      return (
        <g>
          <path d="M25 54 Q23 10 60 10 Q97 10 95 54" stroke={BORDE} strokeWidth="8" fill="none" strokeLinecap="round" />
          <path d="M25 54 Q23 10 60 10 Q97 10 95 54" stroke={PANTALON} strokeWidth="4.4" fill="none" strokeLinecap="round" />
          <rect x="18.5" y="46.5" width="13" height="20" rx="5.5" fill={PANTALON} stroke={BORDE} strokeWidth="2.2" />
          <rect x="88.5" y="46.5" width="13" height="20" rx="5.5" fill={PANTALON} stroke={BORDE} strokeWidth="2.2" />
          <circle cx="25" cy="56.5" r="3.2" fill={colorRopa} />
          <circle cx="95" cy="56.5" r="3.2" fill={colorRopa} />
        </g>
      );
    case "corona":
      return (
        <g>
          <path d="M42 24 L43.5 6 L52 15 L60 2.5 L68 15 L76.5 6 L78 24Z" fill="#f2c14e" stroke={BORDE} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M43 20 L77 20" stroke="#c99a2e" strokeWidth="2" />
          <circle cx="60" cy="16" r="2.6" fill="#d9474f" />
          <circle cx="49" cy="18" r="1.9" fill="#3d6fd9" />
          <circle cx="71" cy="18" r="1.9" fill="#3d6fd9" />
          <path d="M47 11 L49.5 15" stroke="#fff" strokeWidth="1.4" opacity="0.7" strokeLinecap="round" />
        </g>
      );
    default:
      return null;
  }
}

/** Un brazo: manga de trazo grueso con su contorno, y la mano. Cuelga del hombro. */
function Brazo({ lado, ropa, piel }: { lado: "i" | "d"; ropa: string; piel: string }) {
  const d = lado === "i" ? "M40 95 Q29 101 28 118" : "M80 95 Q91 101 92 118";
  const mano = lado === "i" ? 28 : 92;
  return (
    <g className={`pj-brazo-${lado}`}>
      <path d={d} stroke={BORDE} strokeWidth="14.6" fill="none" strokeLinecap="round" />
      <path d={d} stroke={ropa} strokeWidth="10" fill="none" strokeLinecap="round" />
      <circle cx={mano} cy="123" r="6" fill={piel} stroke={BORDE} strokeWidth="2.2" />
    </g>
  );
}

function Pierna({ lado }: { lado: "i" | "d" }) {
  const x = lado === "i" ? 44 : 64;
  const pie = lado === "i" ? 48 : 72;
  return (
    <g className={`pj-pierna-${lado}`}>
      <rect x={x} y="130" width="12" height="19" rx="4" fill={PANTALON} stroke={BORDE} strokeWidth="2.2" />
      <path
        d={`M${pie - 9} 153 Q${pie - 9} 145 ${pie} 145 Q${pie + 9} 145 ${pie + 9} 153Z`}
        fill={ZAPATO}
        stroke={BORDE}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d={`M${pie - 8} 152 L${pie + 8} 152`} stroke="#e8ecf6" strokeWidth="1.8" strokeLinecap="round" />
    </g>
  );
}

export type ModoAnimacion = "quieto" | "vivo" | "camina";

function PersonajeSvgBase({
  personaje: p,
  tamano = 120,
  soloCara = false,
  className,
  titulo,
  animado = "quieto",
  retraso = 0,
}: {
  personaje: Personaje;
  /** Ancho en píxeles */
  tamano?: number;
  /** Solo la cabeza (para chips y listas) */
  soloCara?: boolean;
  className?: string;
  titulo?: string;
  animado?: ModoAnimacion;
  /** Segundos de desfase, para que en la plaza no parpadeen ni caminen todos a la vez */
  retraso?: number;
}) {
  const piel = PIELES[p.piel] ?? PIELES[0];
  const pelo = COLORES_PELO[p.colorPelo] ?? COLORES_PELO[0];
  const ropa = COLORES_ROPA[p.colorRopa] ?? COLORES_ROPA[0];
  const oreja = p.forma === "redonda" ? 28 : 31;
  const viewBox = soloCara ? "12 -2 96 96" : "0 0 120 160";
  const alto = soloCara ? tamano : Math.round((tamano * 160) / 120);
  const estilo = retraso ? ({ "--pj-r": `${retraso}s` } as CSSProperties) : undefined;

  return (
    <svg
      viewBox={viewBox}
      width={tamano}
      height={alto}
      className={cn("pj block overflow-visible", animado !== "quieto" && `pj-${animado}`, className)}
      style={estilo}
      role={titulo ? "img" : undefined}
      aria-label={titulo}
      aria-hidden={titulo ? undefined : true}
    >
      {!soloCara && <ellipse className="pj-sombra" cx="60" cy="154" rx="29" ry="4.6" fill="rgba(0,0,0,0.38)" />}
      <g className="pj-todo">
        {!soloCara && (
          <g className="pj-cuerpo">
            <Pierna lado="i" />
            <Pierna lado="d" />
            <Brazo lado="i" ropa={ropa} piel={piel} />
            <rect x="53" y="80" width="14" height="12" rx="3" fill={tono(piel, -0.18)} />
            <Ropa tipo={p.ropa} color={ropa} />
            <Brazo lado="d" ropa={ropa} piel={piel} />
          </g>
        )}

        <g className="pj-cabeza">
          <PeloAtras pelo={p.pelo} color={pelo} />
          <circle cx={oreja} cy="58" r="6.4" fill={piel} stroke={BORDE} strokeWidth="2.2" />
          <circle cx={120 - oreja} cy="58" r="6.4" fill={piel} stroke={BORDE} strokeWidth="2.2" />
          <circle cx={oreja} cy="58" r="2.6" fill={tono(piel, -0.18)} />
          <circle cx={120 - oreja} cy="58" r="2.6" fill={tono(piel, -0.18)} />
          {formaCabeza(p.forma, { fill: piel, stroke: BORDE, strokeWidth: 2.4 })}
          {/* sombra bajo la barbilla y brillo en la frente */}
          <path d="M37 72 Q60 92 83 72 Q78 84 60 85.5 Q42 84 37 72Z" fill="rgba(120,50,20,0.10)" />
          <ellipse cx="74" cy="38" rx="7" ry="4" fill="#fff" opacity="0.16" transform="rotate(25 74 38)" />

          <ellipse cx="40" cy="65" rx="5.4" ry="3.6" fill="#ff7a8a" opacity="0.32" />
          <ellipse cx="80" cy="65" rx="5.4" ry="3.6" fill="#ff7a8a" opacity="0.32" />
          <path
            d={p.ojos === "serios" ? "M42 44 L54 46.5 M66 46.5 L78 44" : "M42 45 Q48 41.5 54 45 M66 45 Q72 41.5 78 45"}
            stroke={p.pelo === "calvo" ? "#3a2a20" : tono(pelo, -0.25)}
            strokeWidth="2.8"
            fill="none"
            strokeLinecap="round"
          />
          <g className="pj-ojos">
            <Ojo x={48} tipo={p.ojos} />
            {/* El guiño: el izquierdo abierto (puntos, el caso por defecto) y el derecho cerrado */}
            <Ojo x={72} tipo={p.ojos === "guino" ? "felices" : p.ojos} />
          </g>
          <path d="M57.6 61 Q60 64 62.4 61" stroke={tono(piel, -0.35)} strokeWidth="2" fill="none" strokeLinecap="round" />
          <Boca tipo={p.boca} />

          {p.accesorio !== "gorra" && <PeloDelante pelo={p.pelo} color={pelo} colorRopa={ropa} />}
          {p.accesorio === "gorra" && p.pelo === "largo" && (
            <path d="M27 56 Q26 42 30 40 L90 40 Q94 42 93 56 Q86 46 60 46 Q34 46 27 56Z" fill={pelo} />
          )}
          <Accesorio tipo={p.accesorio} colorRopa={ropa} />
        </g>
      </g>
    </svg>
  );
}

/** Memorizado: la plaza vuelve a pintar al abrir una ficha y el muñeco no cambia. */
export const PersonajeSvg = memo(PersonajeSvgBase);
