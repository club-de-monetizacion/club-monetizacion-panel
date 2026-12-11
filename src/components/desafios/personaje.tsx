import { memo, useId, type CSSProperties, type ReactNode } from "react";
import { COLORES_PELO, COLORES_ROPA, PIELES, efectosDe, type Efectos, type Personaje } from "@/lib/personaje";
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
 * Al pasar el ratón por encima de un `.group`, saluda con la mano derecha. Lo que lleva en la
 * mano (cámara, micrófono…) va en la izquierda, para que saludar no lo suelte.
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
const LABIOS = "#d23c5e";
const ORO = "#f2c14e";
/** La playera del Club: negra, como la de verdad. */
const NOCHE = "#15171e";
/** El logo del Club en blanco, como va estampado. `/branding` también se sirve en el dominio del Club. */
const LOGO_CLUB = "/branding/logo-club-blanco.png";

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
  if (forma === "alargada") return <rect x="31" y="19" width="58" height="69" rx="27" {...p} />;
  if (forma === "corazon") return <path d="M60 87 Q37 82 29.5 62 Q25 44 31 32 Q40 20 60 21 Q80 20 89 32 Q95 44 90.5 62 Q83 82 60 87Z" {...p} />;
  return <circle cx="60" cy="54" r="32" {...p} />;
}

/* ── Pelo ──────────────────────────────────────────────────────────────────── */

/** Las trenzas: una fila de bolitas que cuelga a cada lado. */
const TRENZA: [number, number][] = [[0, 66], [-1, 76], [0, 86], [-1, 96], [0, 105]];

/** El pelo que queda detrás de la cabeza (melenas, coleta, moño, trenzas). */
function PeloAtras({ pelo, color }: { pelo: Personaje["pelo"]; color: string }) {
  switch (pelo) {
    case "media":
      return (
        <ConBorde
          fill={color}
          formas={(p) => <path d="M25 52 Q23 16 60 15 Q97 16 95 52 L96 80 Q92 90 84 86 L82 64 L38 64 L36 86 Q28 90 24 80Z" {...p} />}
        />
      );
    case "colitas":
      return (
        <g>
          <ConBorde fill={color} formas={(p) => <path d="M26 54 Q24 15 60 14 Q96 15 94 54Z" {...p} />} />
          <ConBorde fill={color} formas={(p) => <path d="M24 44 Q6 46 8 66 Q10 84 18 92 Q20 74 28 58Z" {...p} />} />
          <ConBorde fill={color} formas={(p) => <path d="M96 44 Q114 46 112 66 Q110 84 102 92 Q100 74 92 58Z" {...p} />} />
          <circle cx="25" cy="47" r="3.6" fill={ORO} stroke={BORDE} strokeWidth="1.6" />
          <circle cx="95" cy="47" r="3.6" fill={ORO} stroke={BORDE} strokeWidth="1.6" />
        </g>
      );
    case "trenzalado":
      return (
        <ConBorde
          fill={color}
          formas={(p) => <path d="M26 54 Q24 15 60 14 Q96 15 94 54 L94 70 L28 70Z" {...p} />}
        />
      );
    case "largo":
      return (
        <ConBorde
          fill={color}
          formas={(p) => <path d="M26 54 Q24 15 60 14 Q96 15 94 54 L96 100 Q88 106 82 98 L82 62 L38 62 L38 98 Q32 106 24 100Z" {...p} />}
        />
      );
    case "ondas":
      return (
        <ConBorde
          fill={color}
          formas={(p) => (
            <path
              d="M26 54 Q24 15 60 14 Q96 15 94 54 Q101 66 95 78 Q102 90 94 103 Q87 108 82 99 L82 62 L38 62 L38 99 Q33 108 26 103 Q18 90 25 78 Q19 66 26 54Z"
              {...p}
            />
          )}
        />
      );
    case "melena":
      return (
        <ConBorde
          fill={color}
          formas={(p) => <path d="M24 56 Q22 14 60 13 Q98 14 96 56 L97 82 Q93 90 84 86 L84 60 L36 60 L36 86 Q27 90 23 82Z" {...p} />}
        />
      );
    case "coleta":
      return <ConBorde fill={color} formas={(p) => <ellipse cx="94" cy="46" rx="10" ry="19" transform="rotate(22 94 46)" {...p} />} />;
    case "mono":
      return <ConBorde fill={color} formas={(p) => <circle cx="60" cy="15" r="11" {...p} />} />;
    case "chongo":
      return <ConBorde fill={color} formas={(p) => <ellipse cx="60" cy="11" rx="10" ry="8.4" {...p} />} />;
    case "chonguitos":
      return (
        <ConBorde
          fill={color}
          formas={(p) => (
            <>
              <circle cx="33" cy="20" r="11" {...p} />
              <circle cx="87" cy="20" r="11" {...p} />
            </>
          )}
        />
      );
    case "afro":
      return (
        <ConBorde
          fill={color}
          formas={(p) => (
            <>
              <circle cx="60" cy="42" r="40" {...p} />
              {[[22, 46], [26, 24], [42, 8], [60, 3], [78, 8], [94, 24], [98, 46], [94, 66], [26, 66]].map(([x, y]) => (
                <circle key={`${x}${y}`} cx={x} cy={y} r="12" {...p} />
              ))}
            </>
          )}
        />
      );
    case "rastas":
      return (
        <g>
          <ConBorde fill={color} formas={(p) => <path d="M26 54 Q24 15 60 14 Q96 15 94 54 L84 60 L36 60Z" {...p} />} />
          {[28, 34, 40, 80, 86, 92].map((x, i) => (
            <g key={x}>
              <path d={`M${x} 50 Q${x + (i < 3 ? -3 : 3)} 76 ${x + (i < 3 ? -1 : 1)} ${96 + (i % 3) * 5}`} stroke={BORDE} strokeWidth="8.4" fill="none" strokeLinecap="round" />
              <path d={`M${x} 50 Q${x + (i < 3 ? -3 : 3)} 76 ${x + (i < 3 ? -1 : 1)} ${96 + (i % 3) * 5}`} stroke={color} strokeWidth="5" fill="none" strokeLinecap="round" />
              <path d={`M${x - 2} 70 L${x + 2} 72 M${x - 2} 82 L${x + 2} 84`} stroke={tono(color, -0.35)} strokeWidth="1.2" />
            </g>
          ))}
        </g>
      );
    case "bob":
      return (
        <ConBorde
          fill={color}
          formas={(p) => <path d="M25 56 Q22 14 60 13 Q98 14 95 56 L96 74 Q94 80 86 78 L84 58 L36 58 L34 78 Q26 80 24 74Z" {...p} />}
        />
      );
    case "flequillo":
      return (
        <ConBorde
          fill={color}
          formas={(p) => <path d="M26 54 Q24 15 60 14 Q96 15 94 54 L95 96 Q88 103 82 96 L82 62 L38 62 L38 96 Q32 103 25 96Z" {...p} />}
        />
      );
    case "trenzas":
      return (
        <ConBorde
          fill={color}
          formas={(p) => (
            <>
              {TRENZA.map(([dx, y]) => (
                <g key={y}>
                  <ellipse cx={29 + dx} cy={y} rx="6.4" ry="5.6" {...p} />
                  <ellipse cx={91 - dx} cy={y} rx="6.4" ry="5.6" {...p} />
                </g>
              ))}
            </>
          )}
        />
      );
    default:
      return null;
  }
}

const RIZOS: [number, number][] = [
  [29, 50], [30, 38], [37, 28], [47, 21], [59, 18], [71, 20], [82, 26], [89, 36], [91, 48],
];

function PeloDelante({ pelo, color, colorRopa }: { pelo: Personaje["pelo"]; color: string; colorRopa: string }) {
  const brillo = <path d="M40 27 Q50 21 62 21" stroke={LUZ} strokeWidth="3" fill="none" strokeLinecap="round" />;
  switch (pelo) {
    case "tupe":
      // Tupé alto peinado hacia arriba y atrás, lados cortos.
      return (
        <g>
          <path d="M28.6 56 Q27 36 36 28 L40 36 Q33 42 33 56Z M91.4 56 Q93 36 84 28 L80 36 Q87 42 87 56Z" fill={tono(color, 0.25)} opacity="0.55" />
          <ConBorde
            fill={color}
            formas={(p) => <path d="M33 40 Q30 22 44 15 Q52 2 72 5 Q90 9 88 26 Q87 34 86 38 Q80 30 70 30 Q58 33 46 32 Q38 34 33 40Z" {...p} />}
          />
          <path d="M46 16 Q58 7 76 10 M44 24 Q58 15 80 18" stroke={tono(color, 0.22)} strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <path d="M52 12 Q62 7 74 9" stroke={LUZ} strokeWidth="2.6" fill="none" strokeLinecap="round" />
        </g>
      );
    case "despeinado":
      return (
        <g>
          <ConBorde
            fill={color}
            formas={(p) => (
              <path d="M27 52 Q24 28 33 21 L30 10 L43 16 L45 5 L55 13 L61 2 L67 13 L78 5 L78 17 L91 13 L86 26 Q96 34 93 52 Q88 37 77 33 Q65 41 50 34 Q36 37 27 52Z" {...p} />
            )}
          />
          {brillo}
        </g>
      );
    case "media":
      return (
        <g>
          <ConBorde fill={color} formas={(p) => <path d="M27 56 Q24 17 60 16 Q96 17 93 56 Q87 35 63 30 L60 22 L57 30 Q33 35 27 56Z" {...p} />} />
          {brillo}
        </g>
      );
    case "colitas":
      return (
        <g>
          <ConBorde fill={color} formas={(p) => <path d="M27 52 Q24 17 60 16 Q96 17 93 52 Q86 34 62 30 L60 23 L58 30 Q34 34 27 52Z" {...p} />} />
          {brillo}
        </g>
      );
    case "trenzalado": {
      // Raya de lado y una trenza que cae por delante del hombro derecho.
      const eslabones: [number, number][] = [[90, 62], [91, 72], [90, 82], [91, 92], [90, 101], [91, 110]];
      return (
        <g>
          <ConBorde fill={color} formas={(p) => <path d="M27 52 Q23 16 60 15 Q97 16 94 56 Q92 38 84 33 Q68 28 44 40 Q34 44 27 52Z" {...p} />} />
          {eslabones.map(([x, y], i) => (
            <ConBorde key={i} fill={i % 2 ? tono(color, -0.1) : color} grosor={2} formas={(p) => <ellipse cx={x} cy={y} rx="6.4" ry="6" {...p} />} />
          ))}
          <path d="M88 117 L92 125 L95 118" stroke={color} strokeWidth="3" fill="none" strokeLinecap="round" />
          <rect x="86.4" y="113" width="8" height="3.4" rx="1.4" fill={colorRopa} stroke={BORDE} strokeWidth="1.2" />
          {brillo}
        </g>
      );
    }
    case "corto":
      return (
        <g>
          <ConBorde fill={color} formas={(p) => <path d="M27 52 Q24 17 60 16 Q96 17 93 52 Q90 36 78 32 Q66 40 50 33 Q36 36 27 52Z" {...p} />} />
          {brillo}
        </g>
      );
    case "lado":
      return (
        <g>
          <ConBorde
            fill={color}
            formas={(p) => <path d="M27 52 Q23 16 60 15 Q97 16 93 50 Q92 38 86 33 Q70 28 46 40 Q34 44 27 52Z" {...p} />}
          />
          <path d="M44 22 Q58 18 74 21" stroke={tono(color, -0.3)} strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <path d="M50 30 Q64 25 80 28" stroke={LUZ} strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      );
    case "largo":
    case "ondas":
      return (
        <g>
          <ConBorde fill={color} formas={(p) => <path d="M27 56 Q25 16 60 15 Q95 16 93 56 Q88 34 70 31 Q56 39 42 33 Q32 40 27 56Z" {...p} />} />
          {brillo}
        </g>
      );
    case "melena":
      return (
        <g>
          <ConBorde fill={color} formas={(p) => <path d="M27 50 Q25 15 60 14 Q95 15 93 50 Q90 42 82 41 L38 41 Q30 42 27 50Z" {...p} />} />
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
    case "trenzas":
      return (
        <g>
          <ConBorde
            fill={color}
            formas={(p) => <path d="M27 54 Q24 17 60 16 Q96 17 93 54 Q88 32 62 28 L60 33 L58 28 Q32 32 27 54Z" {...p} />}
          />
          {brillo}
          <circle cx="29" cy="111" r="3.2" fill={colorRopa} stroke={BORDE} strokeWidth="1.4" />
          <circle cx="91" cy="111" r="3.2" fill={colorRopa} stroke={BORDE} strokeWidth="1.4" />
        </g>
      );
    case "mono":
      return (
        <g>
          <ConBorde fill={color} formas={(p) => <path d="M28 50 Q26 19 60 18 Q94 19 92 50 Q86 30 60 29 Q34 30 28 50Z" {...p} />} />
          {brillo}
        </g>
      );
    case "degradado":
      // Lados cortos en degradado (casi piel) y un tupé bajo peinado hacia atrás, con la
      // línea del pelo a la vista en las sienes.
      return (
        <g>
          <path d="M28.6 56 Q27 34 38 25 L42 33 Q34 40 33.4 56Z M91.4 56 Q93 34 82 25 L78 33 Q86 40 86.6 56Z" fill={tono(color, 0.3)} opacity="0.5" />
          <ConBorde
            fill={color}
            formas={(p) => <path d="M35.5 37 Q34 20 50 15.5 Q66 11.5 80 17 Q88 22 85.5 36 Q81 31 74 30.5 Q67 27.5 60 29.5 Q52 31.5 45 31.5 Q39.5 32.5 35.5 37Z" {...p} />}
          />
          <path d="M44 22.5 Q56 16.5 71 18.5 M47 27.5 Q61 22 78 24.5" stroke={tono(color, 0.22)} strokeWidth="1.5" fill="none" strokeLinecap="round" />
          <path d="M53 19 Q63 16 74 18.5" stroke={LUZ} strokeWidth="2.6" fill="none" strokeLinecap="round" />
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
    case "afro":
      return (
        <g>
          <ConBorde fill={color} formas={(p) => <path d="M28 50 Q27 20 60 19 Q93 20 92 50 Q84 34 60 33 Q36 34 28 50Z" {...p} />} />
          {[[38, 14], [52, 9], [68, 9], [82, 14], [24, 34], [96, 34]].map(([x, y]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r="2.2" fill={LUZ} />
          ))}
        </g>
      );
    case "rastas":
      return (
        <g>
          <ConBorde fill={color} formas={(p) => <path d="M27 52 Q24 16 60 15 Q96 16 93 52 Q86 34 60 32 Q34 34 27 52Z" {...p} />} />
          <path d="M40 22 Q50 26 46 38 M60 20 Q62 28 58 34 M80 22 Q72 26 74 38" stroke={tono(color, -0.3)} strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M28 38 L35 33 M92 38 L85 33" stroke={ORO} strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );
    case "chongo":
      return (
        <g>
          <ConBorde fill={color} formas={(p) => <path d="M28 50 Q26 19 60 18 Q94 19 92 50 Q88 32 60 29 Q32 32 28 50Z" {...p} />} />
          <path d="M40 24 Q50 19 60 19 M62 19 Q74 19 82 26" stroke={tono(color, 0.18)} strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <rect x="53" y="14" width="14" height="4" rx="2" fill={tono(color, -0.4)} />
        </g>
      );
    case "bob":
      return (
        <g>
          <ConBorde fill={color} formas={(p) => <path d="M27 60 Q23 15 60 14 Q97 15 93 60 Q90 42 80 36 Q62 44 40 34 Q30 42 27 60Z" {...p} />} />
          {brillo}
        </g>
      );
    case "chonguitos":
      return (
        <g>
          <ConBorde fill={color} formas={(p) => <path d="M28 50 Q26 19 60 18 Q94 19 92 50 Q86 30 60 29 Q34 30 28 50Z" {...p} />} />
          <path d="M60 18 L60 29" stroke={tono(color, -0.35)} strokeWidth="1.6" />
          <circle cx="33" cy="20" r="3" fill={colorRopa} stroke={BORDE} strokeWidth="1.2" />
          <circle cx="87" cy="20" r="3" fill={colorRopa} stroke={BORDE} strokeWidth="1.2" />
        </g>
      );
    case "flequillo":
      return (
        <g>
          <ConBorde fill={color} formas={(p) => <path d="M27 58 Q24 15 60 14 Q96 15 93 58 Q91 46 88 42 L32 42 Q29 46 27 58Z" {...p} />} />
          <path d="M40 41 L42 30 M50 41 L51 28 M60 41 L60 27 M70 41 L69 28 M80 41 L78 30" stroke={tono(color, -0.3)} strokeWidth="1.4" strokeLinecap="round" />
          {brillo}
        </g>
      );
    default:
      return <ellipse cx="46" cy="32" rx="9" ry="4.5" fill="#fff" opacity="0.28" transform="rotate(-25 46 32)" />;
  }
}

/* ── Cara ──────────────────────────────────────────────────────────────────── */

/** Un ojo. `fuera` es hacia dónde queda el lado de fuera (−1 el izquierdo, 1 el derecho). */
function Ojo({ x, tipo, fuera }: { x: number; tipo: Personaje["ojos"]; fuera: -1 | 1 }) {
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
    case "pestanas":
      return (
        <g>
          <ellipse cx={x} cy="55.6" rx="4" ry="4.8" fill={TINTA} />
          <circle cx={x + 1.4} cy="53.6" r="1.4" fill="#fff" />
          {/* tres pestañas hacia fuera */}
          <path
            d={`M${x + fuera * 3} 51.4 L${x + fuera * 6.4} 48.4 M${x + fuera * 4.2} 53.4 L${x + fuera * 8} 51.8 M${x + fuera * 1} 50.8 L${x + fuera * 2.6} 47.2`}
            stroke={TINTA}
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        </g>
      );
    case "delineados":
      return (
        <g>
          <path d={`M${x - 6} 56 Q${x} 49 ${x + 6} 56 Q${x} 60.5 ${x - 6} 56Z`} fill="#fff" stroke={BORDE} strokeWidth="1.5" />
          <circle cx={x} cy="55.6" r="2.8" fill={TINTA} />
          <circle cx={x + 1} cy="54.6" r="0.9" fill="#fff" />
          {/* el rabito del delineado */}
          <path d={`M${x + fuera * 5.6} 55.4 L${x + fuera * 9.4} 52.4`} stroke={TINTA} strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case "brillantes":
      return (
        <g>
          <ellipse cx={x} cy="55" rx="5.8" ry="6.8" fill={TINTA} />
          <circle cx={x + 1.8} cy="52.6" r="2.2" fill="#fff" />
          <circle cx={x - 1.8} cy="57.6" r="1.1" fill="#fff" />
          <path d={`M${x + fuera * 6.8} 50 l0.9 -2.4 l0.9 2.4 l2.4 0.9 l-2.4 0.9 l-0.9 2.4 l-0.9 -2.4 l-2.4 -0.9Z`} fill={ORO} />
        </g>
      );
    case "dormilones":
      return (
        <g>
          <path d={`M${x - 5} 55 Q${x} 59.6 ${x + 5} 55Z`} fill={TINTA} />
          <path d={`M${x - 5.6} 55 L${x + 5.6} 55`} stroke={TINTA} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
    default:
      // «puntos» y «cejudos» (las cejas se dibujan aparte)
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
    case "lengua":
      return (
        <g>
          <path d="M52 68 Q60 75 68 68" stroke={TINTA} strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M59 71.4 Q59 78 63.4 78 Q67.6 77.6 66.6 70.6Z" fill="#ff6f86" stroke={BORDE} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M62.6 72 L63 75.6" stroke={tono("#ff6f86", -0.35)} strokeWidth="1" strokeLinecap="round" />
        </g>
      );
    case "sonrisota":
      return (
        <g>
          <path d="M46 66 Q60 84 74 66Z" fill="#fff" stroke={BORDE} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M48 67.4 Q60 73 72 67.4" stroke={tono("#ffffff", -0.2)} strokeWidth="1" fill="none" />
        </g>
      );
    case "labios":
      return (
        <g>
          <path d="M50.5 68.4 Q55 64.8 60 67 Q65 64.8 69.5 68.4 Q65 75.6 60 75.6 Q55 75.6 50.5 68.4Z" fill={LABIOS} stroke={BORDE} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M51.5 68.6 Q60 71.4 68.5 68.6" stroke={tono(LABIOS, -0.45)} strokeWidth="1.3" fill="none" strokeLinecap="round" />
          <ellipse cx="56" cy="72.6" rx="2.2" ry="1" fill="#fff" opacity="0.5" />
        </g>
      );
    case "beso":
      return (
        <g>
          <ellipse cx="61" cy="70" rx="3.8" ry="3.4" fill={LABIOS} stroke={BORDE} strokeWidth="1.5" />
          <path d="M58 70 L64 70" stroke={tono(LABIOS, -0.45)} strokeWidth="1.2" strokeLinecap="round" />
          <path d="M80 60 q2 -3 4 0 q2 -3 4 0 q0 3 -4 6 q-4 -3 -4 -6Z" fill="#ff5d7e" opacity="0.85" />
        </g>
      );
    default:
      return <path d="M52 68 Q60 76 68 68" stroke={TINTA} strokeWidth="2.6" fill="none" strokeLinecap="round" />;
  }
}

/** Bigote y barba: del color del pelo (o oscuro si va sin pelo). Van debajo de la boca. */
function Vello({ tipo, color }: { tipo: Personaje["vello"]; color: string }) {
  switch (tipo) {
    case "barba":
      return (
        <g>
          <path
            d="M30 60 Q31 88 60 90 Q89 88 90 60 Q86 75 74 77 Q67 69 60 70 Q53 69 46 77 Q34 75 30 60Z"
            fill={color}
            stroke={BORDE}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M48 66 Q54 62 60 64.6 Q66 62 72 66 Q66 67.6 60 66.4 Q54 67.6 48 66Z" fill={color} stroke={BORDE} strokeWidth="1.2" />
          <path d="M44 83 Q52 87 60 87" stroke={LUZ} strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
      );
    case "candado":
      return <path d="M49 66 Q60 61 71 66 L70 74 Q67 84 60 85 Q53 84 50 74Z" fill={color} stroke={BORDE} strokeWidth="1.6" strokeLinejoin="round" />;
    case "bigote":
      return (
        <path
          d="M48.5 66.6 Q54 61.4 60 64.4 Q66 61.4 71.5 66.6 Q66 68.2 60 66.6 Q54 68.2 48.5 66.6Z"
          fill={color}
          stroke={BORDE}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      );
    default:
      return null;
  }
}

/* ── Ropa ──────────────────────────────────────────────────────────────────── */

const TORSO = "M36 97 Q36 88 48 88 L72 88 Q84 88 84 97 L86 132 Q86 139 79 139 L41 139 Q34 139 34 132Z";

function Ropa({ tipo, color }: { tipo: Personaje["ropa"]; color: string }) {
  return (
    <g>
      <path d={TORSO} fill={color} stroke={BORDE} strokeWidth="2.4" strokeLinejoin="round" />
      {tipo === "vestido" && (
        <path d="M37 120 L83 120 L94 144 Q60 152 26 144Z" fill={color} stroke={BORDE} strokeWidth="2.4" strokeLinejoin="round" />
      )}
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
      {tipo === "saco" && (
        <g>
          {/* camisa blanca, corbata y solapas */}
          <path d="M50 88 L70 88 L64 120 L56 120Z" fill="#f4f5fa" />
          <path d="M57.4 92 L62.6 92 L61.6 96 L63.4 113 L60 117 L56.6 113 L58.4 96Z" fill="#c23a4a" stroke={BORDE} strokeWidth="1" strokeLinejoin="round" />
          <path d="M50 88 L56 108 L52 104 L47 106Z M70 88 L64 108 L68 104 L73 106Z" fill={tono(color, -0.25)} stroke={BORDE} strokeWidth="1.3" strokeLinejoin="round" />
          <circle cx="60" cy="126" r="1.6" fill={tono(color, -0.5)} />
          <path d="M72 108 L78 108" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
        </g>
      )}
      {tipo === "blusa" && (
        <g>
          <path d="M48 89 Q60 101 72 89" stroke="#fff" strokeWidth="3.2" fill="none" strokeLinecap="round" opacity="0.9" />
          {[50, 55, 60, 65, 70].map((x, i) => (
            <circle key={x} cx={x} cy={i === 2 ? 96.4 : i === 1 || i === 3 ? 94.6 : 91.6} r="1.4" fill="#fff" opacity="0.85" />
          ))}
          <path d="M35 116 L85 116" stroke={tono(color, -0.3)} strokeWidth="2.6" />
          <path d="M57 113 Q60 110.6 63 113 Q60 115.4 57 113Z M57 119 Q60 121.4 63 119" fill={tono(color, -0.4)} stroke={tono(color, -0.4)} strokeWidth="1" />
        </g>
      )}
      {tipo === "vestido" && (
        <g>
          <path d="M50 88 Q60 98 70 88" stroke={tono(color, -0.35)} strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M37 120 L83 120" stroke={tono(color, -0.35)} strokeWidth="3" />
          <path d="M42 128 L36 143 M52 128 L50 146 M68 128 L70 146 M78 128 L84 143" stroke={tono(color, -0.2)} strokeWidth="1.4" strokeLinecap="round" />
        </g>
      )}
      {tipo === "constante" && (
        <g>
          {/* chaqueta deportiva negra con franjas de fuego */}
          <path d="M53 88 L67 88 L66 138 L54 138Z" fill="#1a1c28" />
          <path d="M60 89 L60 138" stroke="#ffb347" strokeWidth="1.6" />
          <path d="M36 108 Q44 102 46 112 Q50 104 54 110 L54 124 L35 124Z" fill="#ff6a2b" opacity="0.95" />
          <path d="M84 108 Q76 102 74 112 Q70 104 66 110 L66 124 L85 124Z" fill="#ff6a2b" opacity="0.95" />
          <path d="M38 116 Q44 112 46 118 M82 116 Q76 112 74 118" stroke="#ffd166" strokeWidth="1.6" fill="none" />
          <text x="70" y="102" fontSize="7" fontWeight="900" fill="#ffb347" fontFamily="Arial, sans-serif">5</text>
        </g>
      )}
      {tipo === "influyente" && (
        <g>
          {/* chaqueta de lentejuelas: brilla */}
          <path d="M50 88 L56 112 L60 108 L64 112 L70 88" fill="#fff" opacity="0.9" />
          {[[42, 100], [46, 120], [40, 130], [78, 100], [74, 120], [80, 130], [50, 130], [70, 130], [44, 110], [76, 110]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="1.6" fill="#fff" className="pj-lentejuela" style={{ animationDelay: `${i * 0.17}s` }} />
          ))}
          <path d="M60 116 q-3 -4 0 -6 q3 2 0 6Z" fill="#ff5d9e" />
          <path d="M57 113 q-1.5 -3 3 -3 q4.5 0 3 3 l-3 4Z" fill="#ff5d9e" stroke={BORDE} strokeWidth="0.8" />
        </g>
      )}
      {tipo === "titan" && (
        <g>
          {/* armadura: peto con placas y un rayo al centro */}
          <path d="M40 92 Q60 86 80 92 L82 118 Q60 126 38 118Z" fill="#8e99b8" stroke={BORDE} strokeWidth="1.8" />
          <path d="M42 96 Q60 91 78 96" stroke="#d6dcf0" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M62 96 L55 108 L61 108 L57 120 L67 104 L61 104 L65 96Z" fill="#7cf3ff" stroke={BORDE} strokeWidth="1" className="pj-rayo" />
          <path d="M36 122 L84 122" stroke="#5b6584" strokeWidth="4" />
          <circle cx="40" cy="94" r="5" fill="#b9c2dd" stroke={BORDE} strokeWidth="1.6" />
          <circle cx="80" cy="94" r="5" fill="#b9c2dd" stroke={BORDE} strokeWidth="1.6" />
        </g>
      )}
      {tipo === "club" && (
        <g>
          {/* cuello redondo de la misma tela, y el logo blanco pequeño a la altura del corazón */}
          <path d="M50 88 Q60 98 70 88" stroke="#2c2f3a" strokeWidth="2.8" fill="none" strokeLinecap="round" />
          <image href={LOGO_CLUB} x="64" y="95" width="14" height="14" />
        </g>
      )}
      {tipo === "rayas" && (
        <g>
          <path d="M51 88 Q60 97 69 88" stroke={tono(color, -0.35)} strokeWidth="2.4" fill="none" strokeLinecap="round" />
          {[102, 112, 122, 132].map((y) => (
            <path key={y} d={`M36.4 ${y} L84 ${y}`} stroke="#f4f5fa" strokeWidth="4" opacity="0.92" />
          ))}
        </g>
      )}
      {tipo === "deportiva" && (
        <g>
          <path d="M50 88 L60 100 L70 88" stroke="#fff" strokeWidth="3" fill="none" strokeLinejoin="round" />
          <path d="M37 96 L37 136 M83 96 L83 136" stroke="#fff" strokeWidth="2.6" />
          <text x="60" y="126" textAnchor="middle" fontSize="17" fontWeight="900" fill="#fff" stroke={BORDE} strokeWidth="0.8" fontFamily="Arial, sans-serif">10</text>
        </g>
      )}
      {tipo === "mezclilla" && (
        <g>
          <path d="M53 88 L67 88 L66 138 L54 138Z" fill="#f4f5fa" />
          <path d="M50 88 L56 104 L53 106 L46 94Z M70 88 L64 104 L67 106 L74 94Z" fill="#5d86c4" stroke={BORDE} strokeWidth="1.3" strokeLinejoin="round" />
          <rect x="40" y="108" width="11" height="9" rx="1.6" fill="none" stroke="#e8b04a" strokeWidth="1.2" strokeDasharray="2 1.5" />
          <rect x="69" y="108" width="11" height="9" rx="1.6" fill="none" stroke="#e8b04a" strokeWidth="1.2" strokeDasharray="2 1.5" />
          {[112, 122, 132].map((y) => (
            <circle key={y} cx="52.6" cy={y} r="1.5" fill="#c9a040" />
          ))}
          <path d="M36 133 L84 133" stroke="#e8b04a" strokeWidth="1.1" strokeDasharray="2 1.5" />
        </g>
      )}
      {tipo === "hawaiana" && (
        <g>
          <path d="M50 88 L60 98 L52 104Z M70 88 L60 98 L68 104Z" fill={tono(color, 0.35)} stroke={BORDE} strokeWidth="1.3" strokeLinejoin="round" />
          {[[44, 110], [74, 104], [66, 126], [42, 130], [78, 132], [56, 116]].map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              {[0, 72, 144, 216, 288].map((a) => (
                <ellipse key={a} cx="0" cy="-3" rx="2" ry="3" fill={i % 2 ? "#fff6a8" : "#ff7aa8"} transform={`rotate(${a})`} />
              ))}
              <circle r="1.4" fill="#ffb347" />
            </g>
          ))}
          <path d="M60 99 L60 138" stroke={tono(color, -0.3)} strokeWidth="1.2" />
        </g>
      )}
      {tipo === "overol" && (
        <g>
          <path d="M51 88 Q60 96 69 88" stroke={tono(color, -0.35)} strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M45 104 L75 104 L77 132 Q77 139 70 139 L50 139 Q43 139 43 132Z" fill="#3f6aa8" stroke={BORDE} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M44 90 L47 105 M76 90 L73 105" stroke="#3f6aa8" strokeWidth="4.4" strokeLinecap="round" />
          <circle cx="48" cy="106" r="2" fill={ORO} stroke={BORDE} strokeWidth="0.9" />
          <circle cx="72" cy="106" r="2" fill={ORO} stroke={BORDE} strokeWidth="0.9" />
          <rect x="53" y="112" width="14" height="10" rx="2" fill="none" stroke="#9cc0f0" strokeWidth="1.1" strokeDasharray="2 1.4" />
        </g>
      )}
      {tipo === "sueter" && (
        <g>
          <ConBorde fill={tono(color, -0.12)} grosor={2} formas={(p) => <rect x="48" y="80" width="24" height="12" rx="4" {...p} />} />
          <path d="M53 82 L53 91 M58 82 L58 91 M62 82 L62 91 M67 82 L67 91" stroke={tono(color, -0.3)} strokeWidth="1" />
          <path d="M36 132 L84 132 M38 104 Q48 110 60 104 Q72 110 82 104" stroke={tono(color, -0.25)} strokeWidth="1.8" fill="none" />
          <path d="M44 114 L48 118 L44 122 M76 114 L72 118 L76 122" stroke={tono(color, 0.3)} strokeWidth="1.6" fill="none" />
        </g>
      )}
    </g>
  );
}

/* ── Extras ────────────────────────────────────────────────────────────────── */

/** Lo que va en la cara (lentes, pecas, aretes). Se pinta antes del pelo de delante. */
function ExtraCara({ tipo, oreja }: { tipo: Personaje["cara"]; oreja: number }) {
  switch (tipo) {
    case "gamer":
      // Lentes de pixeles
      return (
        <g fill={TINTA}>
          <path d="M37 47 H57 V52 H55 V56 H51 V60 H45 V56 H41 V52 H37Z" />
          <path d="M63 47 H83 V52 H81 V56 H77 V60 H71 V56 H67 V52 H63Z" />
          <rect x="57" y="48" width="6" height="3" />
          <path d="M37 49 L29 48 M83 49 L91 48" stroke={TINTA} strokeWidth="2.6" />
          <rect x="41" y="49" width="3" height="3" fill="#fff" opacity="0.85" />
          <rect x="67" y="49" width="3" height="3" fill="#fff" opacity="0.85" />
        </g>
      );
    case "vr":
      return (
        <g>
          <path d={`M33 52 L${oreja} 56 M87 52 L${120 - oreja} 56`} stroke={TINTA} strokeWidth="3.4" strokeLinecap="round" />
          <ConBorde fill="#e6e9f2" formas={(p) => <rect x="33" y="43" width="54" height="20" rx="8" {...p} />} />
          <rect x="37" y="47" width="46" height="12" rx="5" fill="#1b1e30" />
          <path d="M40 50 Q50 47 60 50" stroke="#4f8bff" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.9" />
          <circle cx="78" cy="53" r="1.6" fill="#7cf3ff" className="pj-rec" />
        </g>
      );
    case "curita":
      return (
        <g transform="rotate(-24 78 68)">
          <rect x="70" y="65" width="16" height="6.4" rx="3.2" fill="#f2c9a0" stroke={BORDE} strokeWidth="1.4" />
          <rect x="75.4" y="65.6" width="5.2" height="5.2" fill="#e8b083" />
          <circle cx="72.6" cy="68.2" r="0.6" fill={BORDE} />
          <circle cx="83.4" cy="68.2" r="0.6" fill={BORDE} />
        </g>
      );
    case "lunar":
      return <circle cx="71.4" cy="71.6" r="1.7" fill="#3a2418" />;
    case "lentes":
      return (
        <g stroke={BORDE} strokeWidth="2.6" fill="rgba(180,220,255,0.16)">
          <rect x="39.5" y="47.5" width="17" height="14" rx="5.5" />
          <rect x="63.5" y="47.5" width="17" height="14" rx="5.5" />
          <path d="M56.5 54 Q60 51 63.5 54 M39.5 53 L29 51 M80.5 53 L91 51" fill="none" />
          <path d="M43 51 L47 49" stroke="#fff" strokeWidth="1.6" opacity="0.7" strokeLinecap="round" />
        </g>
      );
    case "redondos":
      return (
        <g stroke="#c99a2e" strokeWidth="2" fill="rgba(255,240,200,0.12)">
          <circle cx="48" cy="55" r="8.4" />
          <circle cx="72" cy="55" r="8.4" />
          <path d="M56.4 54 Q60 51.6 63.6 54 M39.6 54 L29 51 M80.4 54 L91 51" fill="none" />
        </g>
      );
    case "sol":
      return (
        <g>
          <path d="M37 48 L58 48 L56 60 Q48 64 40 60Z M62 48 L83 48 L80 60 Q72 64 64 60Z" fill="#141626" stroke={BORDE} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M58 50 Q60 48.6 62 50 M37 49 L29 50 M83 49 L91 50" stroke={BORDE} strokeWidth="2.4" fill="none" />
          <path d="M42 51 L47 51 M66 51 L71 51" stroke="#fff" strokeWidth="1.8" opacity="0.55" strokeLinecap="round" />
        </g>
      );
    case "pecas":
      return (
        <g fill="#a0522d" opacity="0.55">
          {[[36, 62], [40, 60], [42, 64], [78, 60], [80, 64], [84, 62]].map(([x, y]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r="1.1" />
          ))}
        </g>
      );
    case "referente":
      return (
        <g>
          <path d="M37 48 L58 48 L56 60 Q48 64 40 60Z M62 48 L83 48 L80 60 Q72 64 64 60Z" fill="#3b2a07" stroke={ORO} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M58 50 Q60 48.6 62 50 M37 49 L29 50 M83 49 L91 50" stroke={ORO} strokeWidth="2.4" fill="none" />
          <path d="M41 50 L46 50 L41 58Z M65 50 L70 50 L65 58Z" fill="#fff" opacity="0.35" className="pj-reflejo" />
        </g>
      );
    case "aretes":
      return (
        <g fill={ORO} stroke={BORDE} strokeWidth="1.2">
          <circle cx={oreja} cy="67" r="3" />
          <circle cx={120 - oreja} cy="67" r="3" />
        </g>
      );
    default:
      return null;
  }
}

/** Lo que va en la cabeza. Se pinta lo último, encima del pelo. */
function ExtraCabeza({ tipo, colorRopa }: { tipo: Personaje["cabeza"]; colorRopa: string }) {
  switch (tipo) {
    case "bandana":
      return (
        <g>
          <ConBorde fill={colorRopa} formas={(p) => <path d="M28 41 Q60 29 92 41 L92 48 Q60 36 28 48Z" {...p} />} />
          {[38, 50, 62, 74, 85].map((x, i) => (
            <circle key={x} cx={x} cy={i % 2 ? 40 : 42} r="1.2" fill="#fff" opacity="0.9" />
          ))}
          <ConBorde fill={colorRopa} grosor={2} formas={(p) => <path d="M92 42 L104 36 L102 46 L108 54 L94 48Z" {...p} />} />
        </g>
      );
    case "boina":
      return (
        <g>
          <ConBorde fill={colorRopa} formas={(p) => <path d="M26 34 Q24 12 58 10 Q96 10 96 30 Q90 38 60 38 Q34 40 26 34Z" {...p} />} />
          <path d="M34 20 Q48 12 64 12" stroke={LUZ} strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M58 10 L60 4" stroke={BORDE} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M30 34 Q60 42 92 32" stroke={tono(colorRopa, -0.35)} strokeWidth="2" fill="none" />
        </g>
      );
    case "visera":
      return (
        <g>
          <ConBorde fill={colorRopa} formas={(p) => <path d="M28 40 Q60 31 92 40 L92 46 Q60 37 28 46Z" {...p} />} />
          <ConBorde fill={tono(colorRopa, -0.15)} grosor={2} formas={(p) => <path d="M50 42 Q84 34 104 46 Q88 51 52 46Z" {...p} />} />
          <path d="M58 41 Q78 37 96 43" stroke={LUZ} strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </g>
      );
    case "flor":
      return (
        <g transform="translate(86 30)">
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <ConBorde key={a} fill="#ff8fc7" grosor={1.6} formas={(p) => <ellipse cx="0" cy="-5.4" rx="3.6" ry="5" transform={`rotate(${a})`} {...p} />} />
          ))}
          <circle r="3.4" fill="#ffd166" stroke={BORDE} strokeWidth="1.4" />
          <path d="M-4 6 Q-10 10 -12 16" stroke="#2fa36b" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </g>
      );
    case "gorrareves":
      return (
        <g>
          <ConBorde fill={colorRopa} grosor={2} formas={(p) => <path d="M60 41 Q34 36 16 44 Q28 49 60 45Z" {...p} />} />
          <ConBorde fill={colorRopa} formas={(p) => <path d="M27 45 Q28 12 60 12 Q92 12 93 45Z" {...p} />} />
          <path d="M70 15 Q88 20 92 42 L86 42 Q84 24 70 15Z" fill={SOMBRA} />
          <path d="M27 45 L93 45" stroke={tono(colorRopa, -0.4)} strokeWidth="3" />
          <path d="M50 45 Q50 36 60 36 Q70 36 70 45Z" fill={tono(colorRopa, -0.5)} />
          <path d="M51 40 L69 40" stroke="#f4f5fa" strokeWidth="1.6" strokeDasharray="2 1.6" />
          <path d="M40 22 Q50 16 60 16" stroke={LUZ} strokeWidth="3" fill="none" strokeLinecap="round" />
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
    case "gorro":
      return (
        <g>
          <ConBorde fill={colorRopa} formas={(p) => <path d="M27 46 Q26 10 60 9 Q94 10 93 46Z" {...p} />} />
          <path d="M38 14 L38 40 M49 10 L49 40 M60 9 L60 40 M71 10 L71 40 M82 14 L82 40" stroke={tono(colorRopa, -0.18)} strokeWidth="1.6" />
          <ConBorde fill={tono(colorRopa, -0.25)} grosor={2} formas={(p) => <rect x="25" y="38" width="70" height="11" rx="5" {...p} />} />
          <ConBorde fill="#f4f5fa" grosor={1.8} formas={(p) => <circle cx="60" cy="7" r="6.4" {...p} />} />
        </g>
      );
    case "sombrero":
      return (
        <g>
          <ConBorde fill="#3a2c22" formas={(p) => <ellipse cx="60" cy="35" rx="45" ry="8.6" {...p} />} />
          <ConBorde fill="#4a382b" formas={(p) => <path d="M37 35 Q36 9 60 9 Q84 9 83 35Z" {...p} />} />
          <path d="M37.4 29 L82.6 29" stroke={colorRopa} strokeWidth="5" />
          <path d="M44 15 Q52 12 60 12" stroke={LUZ} strokeWidth="2.4" fill="none" strokeLinecap="round" />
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
          <path d="M42 24 L43.5 6 L52 15 L60 2.5 L68 15 L76.5 6 L78 24Z" fill={ORO} stroke={BORDE} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M43 20 L77 20" stroke="#c99a2e" strokeWidth="2" />
          <circle cx="60" cy="16" r="2.6" fill="#d9474f" />
          <circle cx="49" cy="18" r="1.9" fill="#3d6fd9" />
          <circle cx="71" cy="18" r="1.9" fill="#3d6fd9" />
          <path d="M47 11 L49.5 15" stroke="#fff" strokeWidth="1.4" opacity="0.7" strokeLinecap="round" />
        </g>
      );
    case "brote":
      return (
        <g className="pj-brote">
          <path d="M60 22 Q59 12 61 4" stroke="#3d8b3d" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M61 8 Q50 0 44 8 Q52 14 61 8Z" fill="#6cc36c" stroke={BORDE} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M61 6 Q72 -4 79 4 Q70 12 61 6Z" fill="#8bd87a" stroke={BORDE} strokeWidth="1.6" strokeLinejoin="round" />
        </g>
      );
    case "safari":
      return (
        <g>
          <ConBorde fill="#b99a62" formas={(p) => <ellipse cx="60" cy="33" rx="44" ry="8" {...p} />} />
          <ConBorde fill="#cdb07a" formas={(p) => <path d="M34 33 Q33 8 60 8 Q87 8 86 33Z" {...p} />} />
          <path d="M34.6 27 L85.4 27" stroke="#6b4f2a" strokeWidth="4.6" />
          <path d="M60 8 L60 27" stroke="#a88a52" strokeWidth="1.4" />
          <circle cx="74" cy="27" r="2.6" fill={ORO} stroke={BORDE} strokeWidth="1" />
        </g>
      );
    case "estrella":
      return (
        <g>
          <path d="M33 34 Q60 20 87 34" stroke={BORDE} strokeWidth="6.4" fill="none" strokeLinecap="round" />
          <path d="M33 34 Q60 20 87 34" stroke="#dfe6ff" strokeWidth="3.4" fill="none" strokeLinecap="round" />
          <path d="M60 4 L64.2 15 L76 15.4 L66.8 22.6 L70 34 L60 27.4 L50 34 L53.2 22.6 L44 15.4 L55.8 15Z" fill="#ffe36b" stroke={BORDE} strokeWidth="1.8" strokeLinejoin="round" className="pj-estrella" />
          <circle cx="57" cy="15" r="1.6" fill="#fff" />
        </g>
      );
    case "leyenda":
      return (
        <g className="pj-leyenda">
          {/* corona de fuego que flota sobre la cabeza */}
          <path d="M38 14 Q42 -4 48 8 Q52 -10 60 4 Q68 -10 72 8 Q78 -4 82 14Z" fill="#ff6a2b" className="pj-llama" />
          <path d="M42 14 Q46 2 50 10 Q55 -2 60 8 Q65 -2 70 10 Q74 2 78 14Z" fill="#ffd166" className="pj-llama pj-llama-2" />
          <path d="M38 14 L82 14 L80 22 L40 22Z" fill={ORO} stroke={BORDE} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="60" cy="18" r="2.8" fill="#9b5cff" stroke={BORDE} strokeWidth="1" />
          <circle cx="48" cy="18" r="1.8" fill="#28b5c9" />
          <circle cx="72" cy="18" r="1.8" fill="#28b5c9" />
        </g>
      );
    case "lazo":
      return (
        <g transform="rotate(18 82 22)">
          <ConBorde
            fill={colorRopa}
            grosor={2}
            formas={(p) => (
              <>
                <path d="M82 22 L68 13 Q65 22 68 31Z" {...p} />
                <path d="M82 22 L96 13 Q99 22 96 31Z" {...p} />
                <circle cx="82" cy="22" r="4.4" {...p} />
              </>
            )}
          />
          <path d="M70 16 L72 25" stroke={LUZ} strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case "diadema":
      return (
        <g>
          <path d="M27 44 Q29 13 60 12 Q91 13 93 44" stroke={BORDE} strokeWidth="8" fill="none" strokeLinecap="round" />
          <path d="M27 44 Q29 13 60 12 Q91 13 93 44" stroke={colorRopa} strokeWidth="4.6" fill="none" strokeLinecap="round" />
          {[0, 72, 144, 216, 288].map((a) => (
            <circle
              key={a}
              cx={(40 + 5 * Math.cos((a * Math.PI) / 180)).toFixed(2)}
              cy={(21 + 5 * Math.sin((a * Math.PI) / 180)).toFixed(2)}
              r="3.6"
              fill="#fff"
              stroke={BORDE}
              strokeWidth="1.2"
            />
          ))}
          <circle cx="40" cy="21" r="2.6" fill={ORO} />
        </g>
      );
    default:
      return null;
  }
}

/** Lo que lleva en la mano izquierda. Se pinta antes de la mano: ella lo agarra. */
function ExtraMano({ tipo }: { tipo: Personaje["mano"] }) {
  switch (tipo) {
    case "laptop":
      return (
        <g>
          <path d="M4 102 L32 98 L34 120 L6 124Z" fill="#2b2f45" stroke={BORDE} strokeWidth="2" strokeLinejoin="round" />
          <path d="M7.4 104.6 L30 101.4 L31.4 117.6 L9 120.6Z" fill="#4f8bff" />
          <path d="M11 108 L24 106 M11.6 112 L20 110.8" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" opacity="0.8" />
          <image href={LOGO_CLUB} x="22" y="109" width="7" height="7" opacity="0.6" />
          <path d="M2 125 L36 120 L39 124 L6 130Z" fill="#9aa3bd" stroke={BORDE} strokeWidth="1.8" strokeLinejoin="round" />
        </g>
      );
    case "trofeo":
      return (
        <g>
          <path d="M14 98 Q10 98 10 103 Q10 109 17 110 M38 98 Q42 98 42 103 Q42 109 35 110" stroke={BORDE} strokeWidth="2.2" fill="none" />
          <path d="M14 96 L38 96 Q38 112 26 114 Q14 112 14 96Z" fill={ORO} stroke={BORDE} strokeWidth="2" strokeLinejoin="round" />
          <path d="M18 99 Q18 107 23 110" stroke="#fff6c4" strokeWidth="2" fill="none" strokeLinecap="round" />
          <rect x="23.4" y="113" width="5.2" height="8" fill="#c9a040" stroke={BORDE} strokeWidth="1.4" />
          <rect x="17" y="120" width="18" height="6" rx="1.6" fill="#5b3b28" stroke={BORDE} strokeWidth="1.6" />
          <path d="M26 100 L27.4 103 L30.6 103.4 L28.2 105.6 L28.8 108.8 L26 107.2 L23.2 108.8 L23.8 105.6 L21.4 103.4 L24.6 103Z" fill="#fff6c4" />
        </g>
      );
    case "aroluz":
      return (
        <g>
          <path d="M26 104 L28 124" stroke="#22253a" strokeWidth="3" strokeLinecap="round" />
          <circle cx="24" cy="92" r="11" fill="rgba(255,246,216,0.18)" stroke={BORDE} strokeWidth="6.4" />
          <circle cx="24" cy="92" r="11" fill="none" stroke="#fff6d8" strokeWidth="4" className="pj-aro" />
          <rect x="20" y="86" width="8" height="13" rx="1.6" fill="#1b1e30" stroke={BORDE} strokeWidth="1.2" />
        </g>
      );
    case "billetes":
      return (
        <g>
          {[-22, -6, 10].map((a, i) => (
            <g key={a} transform={`rotate(${a} 28 124)`}>
              <rect x="20" y="98" width="16" height="26" rx="1.6" fill={i === 2 ? "#6fcf7f" : "#4caf63"} stroke={BORDE} strokeWidth="1.6" />
              <circle cx="28" cy="111" r="4" fill="none" stroke="#2c7a3d" strokeWidth="1.3" />
              <text x="28" y="113.4" textAnchor="middle" fontSize="6.4" fontWeight="900" fill="#2c7a3d" fontFamily="Arial, sans-serif">$</text>
            </g>
          ))}
        </g>
      );
    case "control":
      return (
        <g>
          <path d="M8 116 Q8 110 15 110 L39 110 Q46 110 46 116 L47 126 Q47 132 41 130 L36 125 L18 125 L13 130 Q7 132 7 126Z" fill="#2b2f45" stroke={BORDE} strokeWidth="2" strokeLinejoin="round" />
          <path d="M15 115 L15 121 M12 118 L18 118" stroke="#e6e9f2" strokeWidth="2" strokeLinecap="round" />
          <circle cx="37" cy="115.4" r="1.8" fill="#ff5d6c" />
          <circle cx="41" cy="118.6" r="1.8" fill="#4f8bff" />
          <circle cx="33" cy="118.6" r="1.8" fill="#ffd166" />
          <circle cx="37" cy="121.8" r="1.8" fill="#2fa36b" />
        </g>
      );
    case "tablet":
      return (
        <g>
          <rect x="6" y="100" width="28" height="30" rx="3.6" fill="#1b1e30" stroke={BORDE} strokeWidth="2" />
          <rect x="9" y="103" width="22" height="24" rx="1.6" fill="#28b5c9" />
          <path d="M12 121 L17 114 L21 118 L28 108" stroke="#fff" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="28" cy="108" r="1.6" fill="#ffd166" />
        </g>
      );
    case "celular":
      return (
        <g>
          <rect x="17" y="101" width="15" height="25" rx="3.4" fill="#1b1e30" stroke={BORDE} strokeWidth="2" />
          <rect x="19" y="104" width="11" height="17" rx="1.6" fill="#4f8bff" />
          <path d="M21 107 L27 107 M21 110 L25 110" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />
        </g>
      );
    case "camara":
      return (
        <g>
          <rect x="7" y="111" width="30" height="20" rx="3.6" fill="#22253a" stroke={BORDE} strokeWidth="2" />
          <rect x="13" y="107" width="11" height="5" rx="1.6" fill="#22253a" stroke={BORDE} strokeWidth="1.6" />
          <circle cx="20" cy="121" r="7" fill="#11131f" stroke="#5a6080" strokeWidth="1.8" />
          <circle cx="20" cy="121" r="3.4" fill="#3d6fd9" />
          <circle cx="18.6" cy="119.6" r="1.2" fill="#fff" opacity="0.8" />
          <circle cx="32.4" cy="115" r="1.8" fill="#ff3b4e" className="pj-rec" />
        </g>
      );
    case "microfono":
      return (
        <g>
          <rect x="25" y="104" width="6" height="22" rx="2.4" fill="#22253a" stroke={BORDE} strokeWidth="1.8" />
          <circle cx="28" cy="100" r="7" fill="#9aa3bd" stroke={BORDE} strokeWidth="2" />
          <path d="M23 98 L33 98 M22.6 101.6 L33.4 101.6 M28 93.6 L28 106" stroke="#6b7390" strokeWidth="1" />
          <rect x="24.4" y="106" width="7.2" height="3" fill={ORO} />
        </g>
      );
    case "claqueta":
      return (
        <g>
          <rect x="9" y="113" width="28" height="18" rx="2" fill="#20232f" stroke={BORDE} strokeWidth="2" />
          <path d="M9 113 L36 106 L37.6 111 L10.4 118Z" fill="#f4f5fa" stroke={BORDE} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M15 111.4 L17.6 116.6 M22 109.6 L24.6 114.8 M29 107.8 L31.6 113" stroke="#20232f" strokeWidth="2.2" />
          <path d="M13 122 L27 122 M13 126 L22 126" stroke="#fff" strokeWidth="1.3" opacity="0.7" />
        </g>
      );
    case "cafe":
      return (
        <g>
          <path d="M19 106 L35 106 L33 129 Q27 131 21 129Z" fill="#f4f5fa" stroke={BORDE} strokeWidth="2" strokeLinejoin="round" />
          <rect x="17.4" y="102.4" width="19.2" height="5" rx="2" fill="#5b3b28" stroke={BORDE} strokeWidth="1.6" />
          <path d="M20 113 L34 113 L33.4 121 L20.6 121Z" fill={ORO} />
          <path d="M25 99 Q23 95 25.6 92 M30 99 Q28 95 30.6 92" stroke="rgba(255,255,255,0.5)" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        </g>
      );
    default:
      return null;
  }
}

/* ── Efectos de las prendas ganadas ─────────────────────────────────────────── */

/** Lo que va detrás del muñeco: la estela (Constante, Influyente), el aura y la capa (Titán, Leyenda). */
function EfectoDetras({ ef, soloCara, id }: { ef: Efectos; soloCara: boolean; id: string }) {
  return (
    <>
      {ef.aura && (
        <g className={`pj-aura pj-aura-${ef.aura}`}>
          <ellipse cx="60" cy={soloCara ? 52 : 90} rx={soloCara ? 46 : 52} ry={soloCara ? 46 : 70} fill={`url(#${id}-aura-${ef.aura})`} />
          {!soloCara && ef.aura === "titan" && (
            <path d="M28 70 L22 82 L30 82 L24 96 M96 64 L102 78 L94 78 L100 92" stroke="#7cf3ff" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" className="pj-chispa-aura" />
          )}
        </g>
      )}
      {!soloCara && ef.aura === "titan" && (
        <path d="M40 90 Q60 85 80 90 L102 148 Q60 158 18 148Z" fill="#b8263f" stroke={BORDE} strokeWidth="2" strokeLinejoin="round" className="pj-capa" />
      )}
      {!soloCara && ef.aura === "leyenda" && (
        <path d="M40 90 Q60 85 80 90 L104 150 Q60 160 16 150Z" fill={`url(#${id}-capa)`} stroke={BORDE} strokeWidth="2" strokeLinejoin="round" className="pj-capa" />
      )}
      {!soloCara && ef.estela && (
        <g className={`pj-estela pj-estela-${ef.estela}`}>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <g key={i} className="pj-estela-gota" style={{ animationDelay: `${-i * 0.16}s` }}>
              {ef.estela === "constante" ? (
                <path
                  d="M0 -8 Q7 -1 3 7 Q0 11 -3 7 Q-7 -1 0 -8Z"
                  fill={["#ff6a2b", "#ffd166", "#ff3d2e"][i % 3]}
                  transform={`translate(${34 - (i % 4) * 3} ${98 + (i % 5) * 11}) rotate(-90) scale(${1.4 - (i % 3) * 0.2})`}
                />
              ) : (
                <path
                  d="M0 6 C-9 -1 -5 -9 0 -4 C5 -9 9 -1 0 6Z"
                  fill={["#ff8fc7", "#c084fc", "#ffffff"][i % 3]}
                  transform={`translate(${34 - (i % 4) * 3} ${98 + (i % 5) * 11}) scale(${1.3 - (i % 3) * 0.2})`}
                />
              )}
            </g>
          ))}
          <path d="M36 98 Q10 106 -16 100 M34 114 Q6 122 -22 116 M34 130 Q8 136 -18 132 M38 146 Q16 150 -6 148" stroke={ef.estela === "constante" ? "#ffb347" : "#e48bff"} strokeWidth="3.4" fill="none" strokeLinecap="round" className="pj-estela-raya" />
        </g>
      )}
    </>
  );
}

/** Lo que va delante: el destello (Estrella, Referente). */
function EfectoDelante({ ef }: { ef: Efectos }) {
  if (!ef.destello) return null;
  const color = ef.destello === "estrella" ? "#fff6a8" : ORO;
  const puntos = ef.destello === "estrella" ? [[18, 20], [102, 14], [96, 64], [24, 70]] : [[28, 40], [94, 36], [86, 66]];
  return (
    <g className="pj-destello">
      {puntos.map(([x, y], i) => (
        <path
          key={i}
          d={`M${x} ${y - 7} L${x + 1.8} ${y - 1.8} L${x + 7} ${y} L${x + 1.8} ${y + 1.8} L${x} ${y + 7} L${x - 1.8} ${y + 1.8} L${x - 7} ${y} L${x - 1.8} ${y - 1.8}Z`}
          fill={color}
          className="pj-destello-punto"
          style={{ animationDelay: `${i * 0.45}s` }}
        />
      ))}
    </g>
  );
}

/* ── Cuerpo ────────────────────────────────────────────────────────────────── */

/**
 * Un brazo: manga de trazo grueso con su contorno, y la mano. Cuelga del hombro.
 *
 * `parte` lo parte en dos capas: la manga va detrás del torso (sale del hombro) y la mano,
 * con lo que lleva, va **delante** de todo, para que la cámara o el micrófono no queden
 * escondidos detrás del cuerpo. Las dos capas usan la misma animación y el mismo punto de
 * giro (`transform-box: view-box`), así que se mueven juntas.
 */
function Brazo({
  lado,
  ropa,
  piel,
  lleva,
  parte = "todo",
}: {
  lado: "i" | "d";
  ropa: string;
  piel: string;
  lleva?: ReactNode;
  parte?: "todo" | "manga" | "mano";
}) {
  const d = lado === "i" ? "M40 95 Q29 101 28 118" : "M80 95 Q91 101 92 118";
  const mano = lado === "i" ? 28 : 92;
  return (
    <g className={`pj-brazo-${lado}`}>
      {parte !== "mano" && (
        <>
          <path d={d} stroke={BORDE} strokeWidth="14.6" fill="none" strokeLinecap="round" />
          <path d={d} stroke={ropa} strokeWidth="10" fill="none" strokeLinecap="round" />
        </>
      )}
      {parte !== "manga" && (
        <>
          {lleva}
          <circle cx={mano} cy="123" r="6" fill={piel} stroke={BORDE} strokeWidth="2.2" />
        </>
      )}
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
  const acento = COLORES_ROPA[p.colorRopa] ?? COLORES_ROPA[0];
  const ropa =
    p.ropa === "club" || p.ropa === "constante" ? NOCHE
    : p.ropa === "titan" ? "#5b6584"
    : p.ropa === "influyente" ? "#b04dd8"
    : p.ropa === "mezclilla" ? "#3f6aa8"
    : acento;
  const ef = efectosDe(p);
  const uid = `pj${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const oreja = p.forma === "redonda" ? 28 : 31;
  const viewBox = soloCara ? "12 -2 96 96" : "0 0 120 160";
  const alto = soloCara ? tamano : Math.round((tamano * 160) / 120);
  const estilo = retraso ? ({ "--pj-r": `${retraso}s` } as CSSProperties) : undefined;
  const colorVello = p.pelo === "calvo" || p.pelo === "rapado" ? "#3a2a20" : pelo;
  // Con gorra, gorro o sombrero, el pelo de arriba no se ve; el de los lados (melenas), sí.
  const tapaPelo = ["gorra", "gorro", "sombrero", "safari", "boina", "gorrareves"].includes(p.cabeza);
  const cejaGruesa = p.ojos === "cejudos";
  const rubor = p.sexo === "mujer" ? 0.45 : 0.3;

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
      {(ef.aura || ef.estela) && (
        <defs>
          <radialGradient id={`${uid}-aura-titan`}>
            <stop offset="0.45" stopColor="#7cf3ff" stopOpacity="0.35" />
            <stop offset="1" stopColor="#7cf3ff" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${uid}-aura-leyenda`}>
            <stop offset="0.35" stopColor="#ffd166" stopOpacity="0.45" />
            <stop offset="0.7" stopColor="#c084fc" stopOpacity="0.25" />
            <stop offset="1" stopColor="#28b5c9" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${uid}-capa`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f2c14e" />
            <stop offset="0.5" stopColor="#c084fc" />
            <stop offset="1" stopColor="#28b5c9" />
          </linearGradient>
        </defs>
      )}
      <EfectoDetras ef={ef} soloCara={soloCara} id={uid} />
      {!soloCara && <ellipse className="pj-sombra" cx="60" cy="154" rx="29" ry="4.6" fill="rgba(0,0,0,0.38)" />}
      <g className="pj-todo">
        {!soloCara && (
          <g className="pj-cuerpo">
            <Pierna lado="i" />
            <Pierna lado="d" />
            <Brazo lado="i" ropa={ropa} piel={piel} parte="manga" />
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

          <ellipse cx="40" cy="65" rx="5.4" ry="3.6" fill="#ff7a8a" opacity={rubor} />
          <ellipse cx="80" cy="65" rx="5.4" ry="3.6" fill="#ff7a8a" opacity={rubor} />
          <path
            d={p.ojos === "serios" ? "M41 44 L54 46.5 M66 46.5 L79 44" : cejaGruesa ? "M41.5 45.5 Q47.5 42 54.5 44.6 M65.5 44.6 Q72.5 42 78.5 45.5" : "M42 45 Q48 41.5 54 45 M66 45 Q72 41.5 78 45"}
            stroke={p.pelo === "calvo" ? "#3a2a20" : tono(pelo, -0.25)}
            strokeWidth={cejaGruesa ? 4.6 : p.sexo === "mujer" ? 2.2 : 2.8}
            fill="none"
            strokeLinecap="round"
          />
          <g className="pj-ojos">
            <Ojo x={48} tipo={p.ojos} fuera={-1} />
            {/* El guiño: el izquierdo abierto (puntos, el caso por defecto) y el derecho cerrado */}
            <Ojo x={72} tipo={p.ojos === "guino" ? "felices" : p.ojos} fuera={1} />
          </g>
          <path d="M57.6 61 Q60 64 62.4 61" stroke={tono(piel, -0.35)} strokeWidth="2" fill="none" strokeLinecap="round" />
          <Vello tipo={p.vello} color={colorVello} />
          <g className="pj-boca">
            <Boca tipo={p.boca} />
          </g>
          <ExtraCara tipo={p.cara} oreja={oreja} />

          {!tapaPelo && <PeloDelante pelo={p.pelo} color={pelo} colorRopa={acento} />}
          {tapaPelo && (p.pelo === "largo" || p.pelo === "ondas" || p.pelo === "melena") && (
            <path d="M27 56 Q26 42 30 40 L90 40 Q94 42 93 56 Q86 46 60 46 Q34 46 27 56Z" fill={pelo} />
          )}
          <ExtraCabeza tipo={p.cabeza} colorRopa={acento} />
        </g>
        {/* La mano izquierda con lo que lleva, encima de todo (también del pelo largo). */}
        {!soloCara && <Brazo lado="i" ropa={ropa} piel={piel} parte="mano" lleva={<ExtraMano tipo={p.mano} />} />}
      </g>
      <EfectoDelante ef={ef} />
    </svg>
  );
}

/** Memorizado: la plaza vuelve a pintar al abrir una ficha y el muñeco no cambia. */
export const PersonajeSvg = memo(PersonajeSvgBase);
