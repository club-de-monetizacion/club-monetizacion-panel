import { COLORES_PELO, COLORES_ROPA, PIELES, type Personaje } from "@/lib/personaje";
import { cn } from "@/lib/utils";

/**
 * El muñeco de un creador, dibujado en SVG a partir de su `Personaje` (ver `lib/personaje.ts`).
 * Diseño propio del Club: cabezón, cuerpo de pastilla y brazos de trazo. No lleva
 * degradados ni ids, así que se puede pintar muchas veces en la misma página.
 */

const TINTA = "#1f1a2e";
const SOMBRA = "rgba(0,0,0,0.22)";
const PANTALON = "#2b2f45";

function Cabeza({ forma, piel }: { forma: Personaje["forma"]; piel: string }) {
  if (forma === "ovalada") return <ellipse cx="60" cy="54" rx="29" ry="34" fill={piel} />;
  if (forma === "cuadrada") return <rect x="29" y="23" width="62" height="62" rx="18" fill={piel} />;
  return <circle cx="60" cy="54" r="32" fill={piel} />;
}

/** El pelo que queda detrás de la cabeza (melena, coleta, moño). */
function PeloAtras({ pelo, color }: { pelo: Personaje["pelo"]; color: string }) {
  if (pelo === "largo")
    return <path d="M26 54 Q24 16 60 15 Q96 16 94 54 L96 100 Q88 105 82 98 L82 62 L38 62 L38 98 Q32 105 24 100Z" fill={color} />;
  if (pelo === "coleta")
    return <ellipse cx="93" cy="44" rx="10" ry="18" transform="rotate(22 93 44)" fill={color} />;
  if (pelo === "mono") return <circle cx="60" cy="15" r="11" fill={color} />;
  return null;
}

const RIZOS: [number, number][] = [
  [29, 50], [30, 38], [37, 28], [47, 21], [59, 18], [71, 20], [82, 26], [89, 36], [91, 48],
];

function PeloDelante({ pelo, color, colorRopa }: { pelo: Personaje["pelo"]; color: string; colorRopa: string }) {
  switch (pelo) {
    case "corto":
      return <path d="M27 52 Q24 18 60 17 Q96 18 93 52 Q90 36 78 32 Q66 40 50 33 Q36 36 27 52Z" fill={color} />;
    case "largo":
      return <path d="M27 56 Q25 17 60 16 Q95 17 93 56 Q88 34 70 31 Q56 39 42 33 Q32 40 27 56Z" fill={color} />;
    case "rizado":
      return (
        <g fill={color}>
          <path d="M30 46 Q30 22 60 20 Q90 22 90 46 Q75 34 60 36 Q45 34 30 46Z" />
          {RIZOS.map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="9" />
          ))}
        </g>
      );
    case "coleta":
      return (
        <g>
          <path d="M27 52 Q24 18 60 17 Q96 18 93 52 Q86 30 60 30 Q44 30 27 52Z" fill={color} />
          <circle cx="88" cy="31" r="3.2" fill={colorRopa} />
        </g>
      );
    case "mono":
      return <path d="M28 50 Q26 20 60 19 Q94 20 92 50 Q86 30 60 29 Q34 30 28 50Z" fill={color} />;
    case "cresta":
      return (
        <g fill={color}>
          <path d="M29 46 Q30 20 60 19 Q90 20 91 46 Q78 30 60 30 Q42 30 29 46Z" opacity="0.35" />
          <path d="M52 32 Q49 8 60 2 Q71 8 68 32 Q60 27 52 32Z" />
        </g>
      );
    case "rapado":
      return <path d="M29 46 Q30 20 60 19 Q90 20 91 46 Q78 30 60 30 Q42 30 29 46Z" fill={color} opacity="0.85" />;
    default:
      return <ellipse cx="47" cy="32" rx="8" ry="4" fill="#fff" opacity="0.25" transform="rotate(-25 47 32)" />;
  }
}

function Ojo({ x, tipo }: { x: number; tipo: Personaje["ojos"] }) {
  switch (tipo) {
    case "grandes":
      return (
        <g>
          <ellipse cx={x} cy="55" rx="6" ry="7" fill="#fff" stroke={SOMBRA} strokeWidth="1" />
          <circle cx={x + 0.5} cy="56" r="3.8" fill={TINTA} />
          <circle cx={x + 2} cy="54" r="1.4" fill="#fff" />
        </g>
      );
    case "felices":
      return <path d={`M${x - 5} 57 Q${x} 50 ${x + 5} 57`} stroke={TINTA} strokeWidth="3" fill="none" strokeLinecap="round" />;
    case "serios":
      return <ellipse cx={x} cy="56" rx="4" ry="2.4" fill={TINTA} />;
    default:
      return (
        <g>
          <circle cx={x} cy="55" r="3.6" fill={TINTA} />
          <circle cx={x + 1.2} cy="53.8" r="1" fill="#fff" />
        </g>
      );
  }
}

function Boca({ tipo }: { tipo: Personaje["boca"] }) {
  switch (tipo) {
    case "risa":
      return (
        <g>
          <path d="M50 67 Q60 81 70 67Z" fill="#5a1f2b" />
          <path d="M52 67.5 L68 67.5 L66.8 70.2 L53.2 70.2Z" fill="#fff" />
          <ellipse cx="60" cy="74.5" rx="4" ry="2" fill="#ff7a8a" />
        </g>
      );
    case "abierta":
      return <ellipse cx="60" cy="70" rx="4" ry="5" fill="#5a1f2b" />;
    case "neutra":
      return <path d="M54 70 L66 70" stroke={TINTA} strokeWidth="2.6" strokeLinecap="round" />;
    default:
      return <path d="M52 68 Q60 75.5 68 68" stroke={TINTA} strokeWidth="2.6" fill="none" strokeLinecap="round" />;
  }
}

function Ropa({ tipo, color }: { tipo: Personaje["ropa"]; color: string }) {
  const torso = "M36 96 Q36 88 48 88 L72 88 Q84 88 84 96 L86 132 Q86 139 79 139 L41 139 Q34 139 34 132Z";
  return (
    <g>
      <path d={torso} fill={color} />
      {tipo === "camiseta" && <path d="M51 88 Q60 97 69 88" stroke={SOMBRA} strokeWidth="2.4" fill="none" />}
      {tipo === "sudadera" && (
        <g>
          <path d="M43 90 Q60 101 77 90" stroke={SOMBRA} strokeWidth="5" fill="none" strokeLinecap="round" />
          <rect x="47" y="116" width="26" height="13" rx="5" fill={SOMBRA} />
          <path d="M56 95 L55 106 M64 95 L65 106" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
        </g>
      )}
      {tipo === "camisa" && (
        <g>
          <path d="M50 88 L60 97 L53 102Z M70 88 L60 97 L67 102Z" fill="#fff" />
          <circle cx="60" cy="106" r="1.6" fill={SOMBRA} />
          <circle cx="60" cy="116" r="1.6" fill={SOMBRA} />
          <circle cx="60" cy="126" r="1.6" fill={SOMBRA} />
        </g>
      )}
      {tipo === "chaqueta" && (
        <g>
          <path d="M53 88 L67 88 L66 139 L54 139Z" fill="#eef0f6" />
          <path d="M53 88 L58 112 M67 88 L62 112" stroke={SOMBRA} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

function Accesorio({ tipo, colorRopa }: { tipo: Personaje["accesorio"]; colorRopa: string }) {
  switch (tipo) {
    case "lentes":
      return (
        <g stroke={TINTA} strokeWidth="2.4" fill="rgba(255,255,255,0.14)">
          <rect x="40" y="48" width="16" height="13" rx="5" />
          <rect x="64" y="48" width="16" height="13" rx="5" />
          <path d="M56 54 Q60 51 64 54 M40 53 L30 51 M80 53 L90 51" fill="none" />
        </g>
      );
    case "gorra":
      return (
        <g>
          <path d="M27 45 Q28 13 60 13 Q92 13 93 45Z" fill={colorRopa} />
          <path d="M27 45 L93 45" stroke={SOMBRA} strokeWidth="3" />
          <path d="M60 44 Q90 39 106 48 Q93 51 60 47Z" fill={colorRopa} />
          <path d="M60 44 Q90 39 106 48 Q93 51 60 47Z" fill={SOMBRA} />
          <circle cx="60" cy="14" r="3" fill={SOMBRA} />
        </g>
      );
    case "audifonos":
      return (
        <g>
          <path d="M25 54 Q23 11 60 11 Q97 11 95 54" stroke={PANTALON} strokeWidth="5" fill="none" strokeLinecap="round" />
          <rect x="19" y="47" width="12" height="19" rx="5" fill={PANTALON} />
          <rect x="89" y="47" width="12" height="19" rx="5" fill={PANTALON} />
          <circle cx="25" cy="56.5" r="3" fill={colorRopa} />
          <circle cx="95" cy="56.5" r="3" fill={colorRopa} />
        </g>
      );
    case "corona":
      return (
        <g>
          <path d="M42 23 L43.5 6 L52 15 L60 3 L68 15 L76.5 6 L78 23Z" fill="#f2c14e" stroke="#b8862b" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="60" cy="17" r="2.4" fill="#d9474f" />
          <circle cx="49" cy="19" r="1.8" fill="#3d6fd9" />
          <circle cx="71" cy="19" r="1.8" fill="#3d6fd9" />
        </g>
      );
    default:
      return null;
  }
}

export function PersonajeSvg({
  personaje: p,
  tamano = 120,
  soloCara = false,
  className,
  titulo,
}: {
  personaje: Personaje;
  /** Ancho en píxeles */
  tamano?: number;
  /** Solo la cabeza (para chips y listas) */
  soloCara?: boolean;
  className?: string;
  titulo?: string;
}) {
  const piel = PIELES[p.piel] ?? PIELES[0];
  const pelo = COLORES_PELO[p.colorPelo] ?? COLORES_PELO[0];
  const ropa = COLORES_ROPA[p.colorRopa] ?? COLORES_ROPA[0];
  const oreja = p.forma === "redonda" ? 28 : 31;
  const viewBox = soloCara ? "14 0 92 92" : "0 0 120 160";
  const alto = soloCara ? tamano : Math.round((tamano * 160) / 120);

  return (
    <svg
      viewBox={viewBox}
      width={tamano}
      height={alto}
      className={cn("block overflow-visible", className)}
      role={titulo ? "img" : undefined}
      aria-label={titulo}
      aria-hidden={titulo ? undefined : true}
    >
      {!soloCara && (
        <g>
          <ellipse cx="60" cy="153" rx="30" ry="5" fill="rgba(0,0,0,0.35)" />
          <rect x="44" y="132" width="12" height="18" rx="4" fill={PANTALON} />
          <rect x="64" y="132" width="12" height="18" rx="4" fill={PANTALON} />
          <ellipse cx="49" cy="151" rx="8" ry="4" fill="#15172a" />
          <ellipse cx="71" cy="151" rx="8" ry="4" fill="#15172a" />
          <path d="M39 95 Q26 101 26 119" stroke={ropa} strokeWidth="10" fill="none" strokeLinecap="round" />
          <path d="M81 95 Q94 101 94 119" stroke={ropa} strokeWidth="10" fill="none" strokeLinecap="round" />
          <circle cx="26" cy="124" r="5.5" fill={piel} />
          <circle cx="94" cy="124" r="5.5" fill={piel} />
          <rect x="53" y="80" width="14" height="12" rx="3" fill={piel} />
          <Ropa tipo={p.ropa} color={ropa} />
        </g>
      )}

      <PeloAtras pelo={p.pelo} color={pelo} />
      <circle cx={oreja} cy="58" r="6" fill={piel} />
      <circle cx={120 - oreja} cy="58" r="6" fill={piel} />
      <Cabeza forma={p.forma} piel={piel} />

      <circle cx="40" cy="65" r="5" fill="#ff7a8a" opacity="0.28" />
      <circle cx="80" cy="65" r="5" fill="#ff7a8a" opacity="0.28" />
      <path
        d={p.ojos === "serios" ? "M42 44 L54 46.5 M66 46.5 L78 44" : "M42 45 Q48 41.5 54 45 M66 45 Q72 41.5 78 45"}
        stroke={p.pelo === "calvo" ? "#3a2a20" : pelo}
        strokeWidth="2.6"
        fill="none"
        strokeLinecap="round"
      />
      <Ojo x={48} tipo={p.ojos} />
      {/* El guiño: el izquierdo abierto (puntos, el caso por defecto) y el derecho cerrado */}
      <Ojo x={72} tipo={p.ojos === "guino" ? "felices" : p.ojos} />
      <path d="M58 61 Q60 63.5 62 61" stroke={SOMBRA} strokeWidth="2" fill="none" strokeLinecap="round" />
      <Boca tipo={p.boca} />

      {p.accesorio !== "gorra" && <PeloDelante pelo={p.pelo} color={pelo} colorRopa={ropa} />}
      {p.accesorio === "gorra" && p.pelo === "largo" && (
        <path d="M27 56 Q26 42 30 40 L90 40 Q94 42 93 56 Q86 46 60 46 Q34 46 27 56Z" fill={pelo} />
      )}
      <Accesorio tipo={p.accesorio} colorRopa={ropa} />
    </svg>
  );
}
