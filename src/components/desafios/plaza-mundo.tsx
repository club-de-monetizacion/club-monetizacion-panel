"use client";

/**
 * El mundo de la plaza: un espacio fijo de 1200 × 800 visto en perspectiva (un punto de
 * fuga). Al fondo, la pared con el escenario VIP; a los lados, paredes (o jardín, en la
 * central) que se van achicando; y el suelo, que se aleja. Cada plaza tiene su ambiente:
 *
 * - **central**: un parque de noche delante de la sede del Club, con su fuente.
 * - **YouTube**: un estudio de grabación, con alfombra roja hasta el escenario.
 * - **TikTok**: un club de neón con pistas de baile.
 * - **Instagram**: una galería al atardecer, con muros para fotos.
 * - **Facebook**: un salón comunitario de madera.
 *
 * Todo lo de aquí es decorado (no se mueve ni se agarra), salvo las tiendas, que suenan al
 * tocarlas. Lo que se usa (bancas, sets, mesas…) va en `plaza-escenas.tsx`, en su sitio.
 */
import { useState, type ReactNode } from "react";
import { MUNDO, bordeSuelo, profundidad, type Zona } from "@/lib/plaza";
import { sonar } from "@/lib/sonidos";

const { ancho: AN, alto: AL, horizonte: HOR } = MUNDO;
const B = "#171329";
/** Alto de las paredes delante del todo (al fondo miden `HOR`). */
const ALTO_PARED = HOR / profundidad(HOR);

const pts = (lista: [number, number][]) => lista.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** Un punto de la pared lateral: a la altura del suelo `y`, subiendo una fracción `f` de la pared. */
function enPared(lado: "i" | "d", y: number, f: number): [number, number] {
  const x = lado === "i" ? bordeSuelo(y) : AN - bordeSuelo(y);
  return [x, y - f * ALTO_PARED * profundidad(y)];
}

/** Un trozo de pared lateral entre dos profundidades y dos alturas (ventanas, carteles, paneles). */
function PanelPared({ lado, y1, y2, f1, f2, ...resto }: { lado: "i" | "d"; y1: number; y2: number; f1: number; f2: number } & React.SVGProps<SVGPolygonElement>) {
  return <polygon points={pts([enPared(lado, y1, f1), enPared(lado, y2, f1), enPared(lado, y2, f2), enPared(lado, y1, f2)])} {...resto} />;
}

/** Las profundidades (alturas de suelo) donde caen las líneas «horizontales» del suelo. */
const FILAS_SUELO = Array.from({ length: 9 }, (_, k) => HOR + (AL - HOR) * Math.pow((k + 1) / 9, 1.45));
/** Las líneas que van hacia el fondo: de abajo hasta el borde del fondo. */
const COLUMNAS_SUELO = Array.from({ length: 17 }, (_, k) => k * 75);

function Suelo({ arriba, abajo, linea, brillo }: { arriba: string; abajo: string; linea: string; brillo?: string }) {
  const atrasI = bordeSuelo(HOR);
  return (
    <g>
      <defs>
        <linearGradient id="plaza-suelo-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={arriba} />
          <stop offset="1" stopColor={abajo} />
        </linearGradient>
      </defs>
      <polygon points={pts([[atrasI, HOR], [AN - atrasI, HOR], [AN, AL], [0, AL]])} fill="url(#plaza-suelo-g)" />
      <g stroke={linea} strokeWidth="1.4">
        {COLUMNAS_SUELO.map((xb) => (
          <line key={xb} x1={xb} y1={AL} x2={AN / 2 + (xb - AN / 2) * profundidad(HOR)} y2={HOR} />
        ))}
        {FILAS_SUELO.map((y) => (
          <line key={y} x1={bordeSuelo(y)} y1={y} x2={AN - bordeSuelo(y)} y2={y} />
        ))}
      </g>
      {brillo && <ellipse cx={AN / 2} cy={HOR + 120} rx="420" ry="120" fill={brillo} />}
      {/* sombra donde el suelo se junta con el fondo: da profundidad */}
      <polygon points={pts([[atrasI, HOR], [AN - atrasI, HOR], [AN - bordeSuelo(HOR + 30), HOR + 30], [bordeSuelo(HOR + 30), HOR + 30]])} fill="rgba(0,0,0,0.28)" />
    </g>
  );
}

/** Las dos paredes de los lados, con un degradado que oscurece hacia delante. */
function Paredes({ color, oscuro }: { color: string; oscuro: string }) {
  return (
    <g>
      <defs>
        <linearGradient id="plaza-pared-i" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={oscuro} />
          <stop offset="1" stopColor={color} />
        </linearGradient>
        <linearGradient id="plaza-pared-d" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor={oscuro} />
          <stop offset="1" stopColor={color} />
        </linearGradient>
      </defs>
      <polygon points={pts([[0, AL - ALTO_PARED], enPared("i", HOR, 1), [bordeSuelo(HOR), HOR], [0, AL]])} fill="url(#plaza-pared-i)" />
      <polygon points={pts([[AN, AL - ALTO_PARED], enPared("d", HOR, 1), [AN - bordeSuelo(HOR), HOR], [AN, AL]])} fill="url(#plaza-pared-d)" />
    </g>
  );
}

/** Una línea a lo largo de la pared (zócalo, neón, riel de luces). */
function LineaPared({ lado, f, ...resto }: { lado: "i" | "d"; f: number } & React.SVGProps<SVGLineElement>) {
  const [x1, y1] = enPared(lado, AL, f);
  const [x2, y2] = enPared(lado, HOR, f);
  return <line x1={x1} y1={y1} x2={x2} y2={y2} {...resto} />;
}

/* ── Las tiendas (en la pared del fondo de las plazas de cada red) ─────────────── */

type Icono = "mic" | "img" | "cam" | "placa" | "aro" | "nota" | "foto" | "filtro" | "corazon" | "grupo" | "live" | "cal" | "cafe";

const TIENDAS: Record<Exclude<Zona, "central">, { nombre: string; icono: Icono }[]> = {
  youtube: [
    { nombre: "Micrófonos", icono: "mic" },
    { nombre: "Miniaturas", icono: "img" },
    { nombre: "Cámaras", icono: "cam" },
    { nombre: "Placas", icono: "placa" },
  ],
  tiktok: [
    { nombre: "Tendencias", icono: "nota" },
    { nombre: "Aros de luz", icono: "aro" },
    { nombre: "Sonidos", icono: "mic" },
    { nombre: "Café Viral", icono: "cafe" },
  ],
  instagram: [
    { nombre: "Fotos", icono: "foto" },
    { nombre: "Filtros", icono: "filtro" },
    { nombre: "Reels", icono: "cam" },
    { nombre: "Historias", icono: "corazon" },
  ],
  facebook: [
    { nombre: "Grupos", icono: "grupo" },
    { nombre: "En vivo", icono: "live" },
    { nombre: "Eventos", icono: "cal" },
    { nombre: "Comunidad", icono: "corazon" },
  ],
};

function IconoTienda({ icono, x, y, tono }: { icono: Icono; x: number; y: number; tono: string }) {
  const t = `translate(${x} ${y}) scale(0.8)`;
  switch (icono) {
    case "mic":
      return (
        <g transform={t}>
          <rect x="-7" y="-16" width="14" height="22" rx="7" fill="#c7cde0" stroke={B} strokeWidth="1.6" />
          <path d="M-11 0 Q-11 12 0 12 Q11 12 11 0 M0 12 L0 18 M-7 18 L7 18" stroke="#c7cde0" strokeWidth="2.4" fill="none" />
        </g>
      );
    case "img":
      return (
        <g transform={t}>
          <rect x="-18" y="-12" width="36" height="24" rx="3" fill="#fff" stroke={B} strokeWidth="1.6" />
          <path d="M-14 8 L-4 -2 L4 6 L9 1 L14 8Z" fill={tono} />
          <circle cx="8" cy="-5" r="3" fill="#ffd166" />
        </g>
      );
    case "cam":
      return (
        <g transform={t}>
          <rect x="-16" y="-10" width="26" height="20" rx="3" fill="#22253a" stroke="#8b93b5" strokeWidth="1.6" />
          <path d="M10 -5 L18 -10 L18 10 L10 5Z" fill="#22253a" stroke="#8b93b5" strokeWidth="1.6" />
          <circle cx="-3" cy="0" r="5" fill={tono} />
        </g>
      );
    case "placa":
      return (
        <g transform={t}>
          <rect x="-13" y="-17" width="26" height="34" rx="2" fill="#f2c14e" stroke={B} strokeWidth="1.6" />
          <path d="M-5 -7 L-5 7 L7 0Z" fill="#fff" />
        </g>
      );
    case "aro":
      return (
        <g transform={t}>
          <circle r="22" fill="#fff6d8" opacity="0.12" />
          <circle r="14" fill="none" stroke="#fff3c4" strokeWidth="5" />
        </g>
      );
    case "nota":
      return (
        <g transform={t}>
          <path d="M-6 10 L-6 -12 L12 -16 L12 6" stroke="#fff" strokeWidth="3" fill="none" />
          <circle cx="-10" cy="10" r="5" fill={tono} />
          <circle cx="8" cy="6" r="5" fill="#ff2d6f" />
        </g>
      );
    case "foto":
      return (
        <g transform={t}>
          <rect x="-16" y="-12" width="32" height="24" rx="5" fill="#fff" stroke={B} strokeWidth="1.6" />
          <circle r="7" fill="none" stroke={tono} strokeWidth="3" />
          <circle cx="10" cy="-7" r="2" fill={tono} />
        </g>
      );
    case "filtro":
      return (
        <g transform={t}>
          <circle cx="-6" cy="-4" r="9" fill="#ff7eb6" opacity="0.8" />
          <circle cx="6" cy="-4" r="9" fill="#ffd166" opacity="0.8" />
          <circle cx="0" cy="6" r="9" fill="#c084fc" opacity="0.8" />
        </g>
      );
    case "corazon":
      return (
        <g transform={t}>
          <path d="M0 12 Q-18 0 -12 -10 Q-6 -16 0 -8 Q6 -16 12 -10 Q18 0 0 12Z" fill="#ff4d6d" stroke={B} strokeWidth="1.4" />
        </g>
      );
    case "grupo":
      return (
        <g transform={t} fill={tono}>
          <circle cx="-10" cy="-6" r="5" />
          <circle cx="10" cy="-6" r="5" />
          <circle cx="0" cy="-9" r="6" fill="#fff" />
          <path d="M-18 12 Q-10 0 -2 12Z M2 12 Q10 0 18 12Z" />
          <path d="M-9 14 Q0 -2 9 14Z" fill="#fff" />
        </g>
      );
    case "live":
      return (
        <g transform={t}>
          <rect x="-20" y="-9" width="40" height="18" rx="4" fill="#e11d48" />
          <text y="4.5" textAnchor="middle" fontSize="10" fontWeight="900" fill="#fff" fontFamily="Arial, sans-serif">
            LIVE
          </text>
        </g>
      );
    case "cal":
      return (
        <g transform={t}>
          <rect x="-14" y="-12" width="28" height="26" rx="3" fill="#fff" stroke={B} strokeWidth="1.6" />
          <rect x="-14" y="-12" width="28" height="8" rx="2" fill={tono} />
          <text y="11" textAnchor="middle" fontSize="11" fontWeight="800" fill="#1c1730" fontFamily="Arial, sans-serif">
            12
          </text>
        </g>
      );
    case "cafe":
      return (
        <g transform={t}>
          <path d="M-10 -8 L10 -8 L8 12 L-8 12Z" fill="#fff" stroke={B} strokeWidth="1.6" />
          <path d="M10 -3 Q17 -3 16 3 Q15 8 9 7" stroke="#fff" strokeWidth="2.4" fill="none" />
        </g>
      );
  }
}

/**
 * Algo del decorado que se puede tocar: suena y se mueve (el árbol se sacude, la farola
 * parpadea, la pantalla destella). La animación sale de `clase` (`globals.css`).
 */
function Tocable({ children, sonido, clase }: { children: ReactNode; sonido: Parameters<typeof sonar>[0]; clase: string }) {
  const [n, setN] = useState(0);
  return (
    <g
      className="plaza-tocable pointer-events-auto"
      onClick={() => {
        sonar(sonido);
        setN((x) => x + 1);
      }}
    >
      <g key={n} className={n > 0 ? clase : undefined}>
        {children}
      </g>
    </g>
  );
}

/** Las cuatro tiendas del fondo: dos a cada lado del escenario. Suenan al tocarlas. */
function Tiendas({ zona, tono, fachada }: { zona: Exclude<Zona, "central">; tono: string; fachada: string }) {
  const [tocada, setTocada] = useState<{ i: number; n: number } | null>(null);
  const xs = [190, 310, 770, 890];
  return (
    <g>
      {TIENDAS[zona].map((t, i) => {
        const x = xs[i];
        const w = 116;
        const y = 104;
        const anim = tocada?.i === i;
        return (
          <g
            key={t.nombre}
            className="plaza-tienda pointer-events-auto"
            onClick={() => {
              sonar("campana");
              setTocada({ i, n: (tocada?.n ?? 0) + 1 });
            }}
          >
            <rect x={x} y={y} width={w} height={HOR - y} fill={fachada} stroke="rgba(255,255,255,0.12)" strokeWidth="2" />
            {/* el toldo a rayas */}
            {Array.from({ length: 6 }, (_, k) => (
              <path
                key={k}
                d={`M${x + k * (w / 6)} ${y + 26} l${w / 6} 0 l0 10 q${-w / 12} 7 ${-w / 6} 0Z`}
                fill={k % 2 ? "#f4f5fa" : tono}
                opacity="0.92"
              />
            ))}
            <g key={anim ? tocada?.n : 0} className={anim ? "plaza-letrero" : undefined} style={{ transformOrigin: `${x + w / 2}px ${y + 6}px` }}>
              <rect x={x + 10} y={y + 4} width={w - 20} height="18" rx="5" fill="#0b0f26" stroke={tono} strokeWidth="1.6" />
              <text x={x + w / 2} y={y + 17} textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#fff" fontFamily="Arial, sans-serif">
                {t.nombre}
              </text>
            </g>
            <rect x={x + 8} y={y + 48} width="58" height="62" rx="3" fill="#0f1a3d" stroke="rgba(255,255,255,0.18)" strokeWidth="1.6" />
            <rect x={x + 8} y={y + 48} width="58" height="62" rx="3" fill={tono} fillOpacity="0.12" className="esc-brillo" />
            <IconoTienda icono={t.icono} x={x + 37} y={y + 79} tono={tono} />
            <rect x={x + 74} y={y + 52} width="34" height={HOR - y - 52} rx="2" fill="#0c1230" stroke="rgba(255,255,255,0.18)" strokeWidth="1.6" />
            <circle cx={x + 102} cy={y + 100} r="2" fill="#f2c14e" />
          </g>
        );
      })}
    </g>
  );
}

/* ── El escenario VIP, al fondo y al centro ────────────────────────────────────── */

/** La tarima: superficie, frente con luces y dos focos que barren. Los VIP se paran en `Y_VIP`. */
export const Y_VIP = 312;

function TarimaVip({ tono }: { tono: string }) {
  return (
    <g>
      {/* los focos, desde arriba */}
      <polygon points="470,0 500,0 560,320 420,320" fill="#ffe7a0" opacity="0.09" className="esc-foco" />
      <polygon points="700,0 730,0 780,320 640,320" fill="#ffe7a0" opacity="0.09" className="esc-foco esc-foco-2" />
      <ellipse cx="600" cy="352" rx="200" ry="14" fill="rgba(0,0,0,0.45)" />
      {/* superficie y frente */}
      <polygon points="458,262 742,262 772,322 428,322" fill="#2a3160" />
      <polygon points="458,262 742,262 772,322 428,322" fill={tono} opacity="0.16" />
      <rect x="428" y="322" width="344" height="28" fill="#1b2045" />
      <rect x="428" y="322" width="344" height="4" fill={tono} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <circle key={i} cx={452 + i * 42} cy="338" r="3.2" fill="#ffe7a0" className="esc-brillo" style={{ animationDelay: `${i * 0.3}s` }} />
      ))}
      {/* el cordón */}
      <path d="M432 300 Q516 318 600 300 Q684 318 768 300" stroke="#b83245" strokeWidth="4" fill="none" strokeLinecap="round" />
      {[432, 600, 768].map((x) => (
        <g key={x}>
          <rect x={x - 3} y="298" width="6" height="26" rx="2" fill="#c9a24a" />
          <circle cx={x} cy="297" r="5" fill="#f2c14e" />
        </g>
      ))}
    </g>
  );
}

/** La pantalla grande detrás del escenario, con el logo de la plaza. */
function Pantalla({ logo, tono, marco = "#0b0d18" }: { logo: string; tono: string; marco?: string }) {
  return (
    <Tocable sonido="aplauso" clase="plaza-destella">
      <rect x="452" y="42" width="296" height="176" rx="8" fill={marco} stroke={tono} strokeWidth="3" />
      <rect x="462" y="52" width="276" height="156" rx="4" fill={tono} fillOpacity="0.14" className="esc-brillo" />
      <image href={logo} x="556" y="86" width="88" height="88" />
    </Tocable>
  );
}

/* ── Cada ambiente ─────────────────────────────────────────────────────────────── */

function Arbol({ x, y }: { x: number; y: number }) {
  const k = profundidad(y);
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <ellipse cx="0" cy="0" rx="34" ry="8" fill="rgba(0,0,0,0.35)" />
      <Tocable sonido="pagina" clase="plaza-sacude">
        <rect x="-6" y="-60" width="12" height="60" rx="3" fill="#5b3b28" />
        <circle cx="0" cy="-92" r="44" fill="#1f6b52" />
        <circle cx="-16" cy="-104" r="24" fill="#2a8a68" />
        <circle cx="18" cy="-80" r="20" fill="#25795d" />
      </Tocable>
    </g>
  );
}

function Farola({ x, y }: { x: number; y: number }) {
  const k = profundidad(y);
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <Tocable sonido="luz" clase="plaza-parpadea">
        <circle cx="0" cy="-150" r="30" fill="#f2c14e" opacity="0.16" className="plaza-luz" />
        <rect x="-3" y="-146" width="6" height="146" fill="#2c3352" />
        <rect x="-11" y="-162" width="22" height="20" rx="5" fill="#f2c14e" />
        <rect x="-9" y="-4" width="18" height="6" rx="2" fill="#2c3352" />
      </Tocable>
    </g>
  );
}

function Central({ tono }: { tono: string }) {
  const atrasI = bordeSuelo(HOR);
  return (
    <g>
      {/* cielo de noche */}
      <defs>
        <linearGradient id="plaza-cielo-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#070c22" />
          <stop offset="1" stopColor="#1a2858" />
        </linearGradient>
      </defs>
      <rect width={AN} height={AL} fill="url(#plaza-cielo-g)" />
      <g fill="#fff" className="plaza-estrellas">
        {[[80, 40], [190, 90], [320, 30], [980, 50], [1100, 110], [1040, 20], [140, 150], [1150, 170], [260, 140]].map(([x, y]) => (
          <circle key={`${x}${y}`} cx={x} cy={y} r="1.6" opacity="0.8" />
        ))}
      </g>
      <circle cx="1060" cy="80" r="26" fill="#fff4cf" opacity="0.9" />
      <circle cx="1070" cy="72" r="24" fill="#16224f" />
      {/* la ciudad, lejos */}
      <g fill="#111a3e">
        {[[0, 150, 70], [60, 120, 60], [110, 170, 80], [990, 130, 70], [1050, 160, 80], [1120, 110, 80]].map(([x, y, w]) => (
          <rect key={x} x={x} y={y} width={w} height={HOR - y + 40} />
        ))}
      </g>
      <g fill="#f2c14e" opacity="0.35">
        {[[20, 170], [80, 140], [130, 190], [150, 210], [1010, 150], [1070, 180], [1140, 130], [1160, 170]].map(([x, y]) => (
          <rect key={`${x}${y}`} x={x} y={y} width="8" height="10" />
        ))}
      </g>
      {/* la sede del Club */}
      <rect x="230" y="70" width="740" height={HOR - 70} fill="#1b2452" />
      <polygon points="210,72 600,10 990,72" fill="#232d60" stroke={tono} strokeWidth="2" strokeOpacity="0.5" />
      <rect x="230" y="70" width="740" height="6" fill={tono} opacity="0.5" />
      {[260, 330, 400, 800, 870, 940].map((x) => (
        <g key={x}>
          <rect x={x - 12} y="90" width="24" height={HOR - 90} fill="#27326a" />
          <rect x={x - 16} y="86" width="32" height="8" fill="#303c7a" />
        </g>
      ))}
      {[295, 365, 835, 905].map((x) => (
        <g key={x}>
          <rect x={x - 14} y="110" width="28" height="36" rx="3" fill="#f2c14e" opacity="0.28" className="plaza-luz" />
          <rect x={x - 14} y="170" width="28" height="36" rx="3" fill="#f2c14e" opacity="0.22" />
        </g>
      ))}
      <Tocable sonido="campana" clase="plaza-destella">
        <circle cx="600" cy="62" r="30" fill="#0b0f26" stroke={tono} strokeWidth="2" />
        <image href="/branding/logo-club.png" x="574" y="36" width="52" height="52" />
      </Tocable>
      {/* jardín a los lados, con setos que siguen el borde de la plaza */}
      <polygon points={pts([[0, HOR - 20], [atrasI, HOR], [0, AL]])} fill="#123b33" />
      <polygon points={pts([[AN, HOR - 20], [AN - atrasI, HOR], [AN, AL]])} fill="#123b33" />
      <Suelo arriba="#2a3157" abajo="#1d2240" linea="rgba(255,255,255,0.05)" brillo="rgba(226,177,60,0.06)" />
      {/* el empedrado en círculos alrededor de la fuente */}
      {[90, 160, 230].map((r) => (
        <ellipse key={r} cx="600" cy="505" rx={r * profundidad(505)} ry={r * profundidad(505) * 0.32} fill="none" stroke={tono} strokeOpacity="0.14" strokeWidth="3" />
      ))}
      <polyline points={pts([[atrasI, HOR], [0, AL]])} stroke="#1d5a48" strokeWidth="16" fill="none" />
      <polyline points={pts([[AN - atrasI, HOR], [AN, AL]])} stroke="#1d5a48" strokeWidth="16" fill="none" />
      {[290, 430, 620].map((y) => (
        <g key={y}>
          <Arbol x={bordeSuelo(y) - 50 * profundidad(y)} y={y} />
          <Arbol x={AN - bordeSuelo(y) + 50 * profundidad(y)} y={y} />
        </g>
      ))}
      {[360, 540].map((y) => (
        <g key={y}>
          <Farola x={bordeSuelo(y) + 14} y={y} />
          <Farola x={AN - bordeSuelo(y) - 14} y={y} />
        </g>
      ))}
    </g>
  );
}

function Youtube({ tono }: { tono: string }) {
  return (
    <g>
      <rect width={AN} height={AL} fill="#0c0d16" />
      {/* la estructura de luces del techo */}
      <g stroke="#3a3d52" strokeWidth="5">
        <line x1="0" y1="24" x2={AN} y2="24" />
        <line x1="0" y1="44" x2={AN} y2="44" />
      </g>
      {[120, 300, 900, 1080].map((x) => (
        <g key={x}>
          <rect x={x - 10} y="44" width="20" height="18" rx="3" fill="#2a2d3d" />
          <polygon points={`${x - 8},62 ${x + 8},62 ${x + 70},${HOR} ${x - 70},${HOR}`} fill="#fff" opacity="0.035" />
        </g>
      ))}
      <rect x={bordeSuelo(HOR)} y="70" width={AN - 2 * bordeSuelo(HOR)} height={HOR - 70} fill="#18121c" />
      <rect x={bordeSuelo(HOR)} y="70" width={AN - 2 * bordeSuelo(HOR)} height="5" fill={tono} opacity="0.8" />
      <Paredes color="#1d1620" oscuro="#0e0b12" />
      {/* paneles acústicos en las paredes */}
      {[[300, 400], [430, 540], [570, 700]].map(([a, b]) =>
        (["i", "d"] as const).map((l) => <PanelPared key={`${l}${a}`} lado={l} y1={b} y2={a} f1={0.18} f2={0.72} fill="#2a1e2c" stroke="#3a2a3e" strokeWidth="2" />),
      )}
      <LineaPared lado="i" f={0.08} stroke={tono} strokeWidth="3" opacity="0.7" />
      <LineaPared lado="d" f={0.08} stroke={tono} strokeWidth="3" opacity="0.7" />
      <Pantalla logo="/branding/platforms/youtube.png" tono={tono} />
      <Tiendas zona="youtube" tono={tono} fachada="#241824" />
      <Suelo arriba="#22202e" abajo="#15141e" linea="rgba(255,255,255,0.04)" brillo="rgba(239,68,68,0.05)" />
      {/* la alfombra roja hasta el escenario */}
      <polygon points="565,350 635,350 690,800 510,800" fill="#9b1c2c" />
      <polygon points="565,350 635,350 690,800 510,800" fill="none" stroke="#f2c14e" strokeWidth="3" opacity="0.6" />
    </g>
  );
}

function Tiktok({ tono }: { tono: string }) {
  const rosa = "#ff2d6f";
  return (
    <g>
      <rect width={AN} height={AL} fill="#05060c" />
      {[16, 40].map((y, i) => (
        <line key={y} x1="0" y1={y} x2={AN} y2={y} stroke={i ? rosa : tono} strokeWidth="3" opacity="0.6" className="esc-neon" />
      ))}
      <rect x={bordeSuelo(HOR)} y="60" width={AN - 2 * bordeSuelo(HOR)} height={HOR - 60} fill="#0b0c16" />
      {Array.from({ length: 12 }, (_, k) => (
        <line key={k} x1={bordeSuelo(HOR) + k * 72} y1="60" x2={bordeSuelo(HOR) + k * 72} y2={HOR} stroke="#141a2e" strokeWidth="2" />
      ))}
      <Paredes color="#0f1020" oscuro="#06070d" />
      {[0.3, 0.5, 0.7].map((f, i) => (
        <g key={f}>
          <LineaPared lado="i" f={f} stroke={i % 2 ? rosa : tono} strokeWidth="4" opacity="0.75" className="esc-neon" />
          <LineaPared lado="d" f={f} stroke={i % 2 ? tono : rosa} strokeWidth="4" opacity="0.75" className="esc-neon" />
        </g>
      ))}
      <Pantalla logo="/branding/platforms/tiktok.png" tono={tono} />
      <Tiendas zona="tiktok" tono={tono} fachada="#12142a" />
      <Suelo arriba="#11122a" abajo="#090a16" linea="rgba(34,211,238,0.16)" brillo="rgba(255,45,111,0.06)" />
    </g>
  );
}

function Instagram({ tono }: { tono: string }) {
  return (
    <g>
      <defs>
        <linearGradient id="plaza-ig-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4b2a7a" />
          <stop offset="0.55" stopColor="#8a2c62" />
          <stop offset="1" stopColor="#a8572e" />
        </linearGradient>
      </defs>
      <rect width={AN} height={AL} fill="url(#plaza-ig-g)" />
      {/* techo de cristal al atardecer */}
      {Array.from({ length: 9 }, (_, k) => (
        <line key={k} x1={k * 150} y1="0" x2={AN / 2 + (k * 150 - AN / 2) * 0.7} y2="60" stroke="rgba(255,255,255,0.18)" strokeWidth="3" />
      ))}
      <rect x={bordeSuelo(HOR)} y="60" width={AN - 2 * bordeSuelo(HOR)} height={HOR - 60} fill="#3c2244" />
      <Paredes color="#4a2a4e" oscuro="#2a1730" />
      {/* cuadros colgados en las paredes */}
      {[[330, 420], [480, 590], [640, 760]].map(([a, b], i) =>
        (["i", "d"] as const).map((l) => (
          <g key={`${l}${a}`}>
            <PanelPared lado={l} y1={b} y2={a} f1={0.36} f2={0.68} fill="#f7efe6" />
            <PanelPared lado={l} y1={b - 12} y2={a + 12} f1={0.4} f2={0.64} fill={["#ffb38a", "#c084fc", "#ff7eb6"][i]} opacity="0.8" />
          </g>
        )),
      )}
      <Pantalla logo="/branding/platforms/instagram.png" tono={tono} marco="#2a1730" />
      <Tiendas zona="instagram" tono={tono} fachada="#5a3460" />
      <Suelo arriba="#4a3050" abajo="#2e1c34" linea="rgba(255,220,240,0.08)" brillo="rgba(236,72,153,0.08)" />
    </g>
  );
}

function Facebook({ tono }: { tono: string }) {
  return (
    <g>
      <rect width={AN} height={AL} fill="#0d1a3c" />
      {/* tragaluces del techo */}
      {[200, 450, 700, 950].map((x) => (
        <rect key={x} x={x - 60} y="10" width="120" height="34" rx="4" fill="#9cc2ff" opacity="0.14" />
      ))}
      <rect x={bordeSuelo(HOR)} y="60" width={AN - 2 * bordeSuelo(HOR)} height={HOR - 60} fill="#1a3070" />
      <rect x={bordeSuelo(HOR)} y="60" width={AN - 2 * bordeSuelo(HOR)} height="5" fill={tono} />
      <Paredes color="#1c3474" oscuro="#0e1d44" />
      {/* ventanas grandes en las paredes */}
      {[[310, 410], [460, 580], [630, 760]].map(([a, b]) =>
        (["i", "d"] as const).map((l) => (
          <g key={`${l}${a}`}>
            <PanelPared lado={l} y1={b} y2={a} f1={0.3} f2={0.78} fill="#9cc2ff" opacity="0.22" />
            <PanelPared lado={l} y1={b} y2={a} f1={0.3} f2={0.78} fill="none" stroke="#2d4d9a" strokeWidth="4" />
          </g>
        )),
      )}
      <LineaPared lado="i" f={0.12} stroke="#3a2a20" strokeWidth="6" />
      <LineaPared lado="d" f={0.12} stroke="#3a2a20" strokeWidth="6" />
      <Pantalla logo="/branding/platforms/facebook.png" tono={tono} />
      <Tiendas zona="facebook" tono={tono} fachada="#1f3d8a" />
      <Suelo arriba="#4a3426" abajo="#33241b" linea="rgba(0,0,0,0.25)" brillo="rgba(59,130,246,0.06)" />
    </g>
  );
}

/** Todo el decorado de una plaza, del tamaño del mundo (lo escala quien lo pone). */
export function FondoPlaza({ zona, tono, ancho, alto }: { zona: Zona; tono: string; ancho: number; alto: number }) {
  let ambiente: ReactNode;
  switch (zona) {
    case "youtube":
      ambiente = <Youtube tono={tono} />;
      break;
    case "tiktok":
      ambiente = <Tiktok tono={tono} />;
      break;
    case "instagram":
      ambiente = <Instagram tono={tono} />;
      break;
    case "facebook":
      ambiente = <Facebook tono={tono} />;
      break;
    default:
      ambiente = <Central tono={tono} />;
  }
  return (
    <svg viewBox={`0 0 ${AN} ${AL}`} width={ancho} height={alto} className="pointer-events-none absolute inset-0" style={{ zIndex: 0 }} aria-hidden>
      {ambiente}
      <TarimaVip tono={tono} />
    </svg>
  );
}
