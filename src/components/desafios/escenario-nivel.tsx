import type { ReactNode } from "react";
import { REDES, nombreNivel } from "@/lib/desafios";
import { personajeAlAzar, type Personaje } from "@/lib/personaje";
import { PersonajeSvg } from "./personaje";

/**
 * El banner del perfil: el personaje haciendo algo que va con su nivel, en un escenario que
 * crece con él. Del cuarto con el celular en un tripié de los primeros días al escenario
 * con público y los logos de las redes de una «Leyenda».
 *
 * Todo es un solo SVG (1200 × 260, lo importante en los 800 del centro): el muñeco va dentro, así el atrezo y él no se
 * descuadran con el ancho. Se recorta por los lados en pantallas angostas (`slice`) y lo
 * importante va en el centro. Las animaciones (luces, «REC», público) están en
 * `globals.css`, «EL ESCENARIO DEL NIVEL».
 */

export type Etapa = { id: number; titulo: string; texto: string };

const ETAPAS: Etapa[] = [
  { id: 1, titulo: "Primer video", texto: "Montando el celular en su tripié para grabar su primer video." },
  { id: 2, titulo: "Estudiando y aplicando", texto: "Aprendiendo, tomando notas y probando lo que funciona." },
  { id: 3, titulo: "Su primer equipo", texto: "Cámara, aro de luz y micrófono: ya graba en serio." },
  { id: 4, titulo: "Armando su estudio", texto: "Luces profesionales, set propio y contenido constante." },
  { id: 5, titulo: "Estudio y placa", texto: "Su placa en la pared y un estudio con iluminación completa." },
  { id: 6, titulo: "Con su equipo", texto: "Un equipo que le ayuda a grabar, en un estudio profesional." },
  { id: 7, titulo: "En el escenario", texto: "Dando una conferencia ante su público." },
];

/** Qué etapa toca a cada nivel. */
export function etapaDe(nivel: number): Etapa {
  if (nivel >= 10) return ETAPAS[6];
  if (nivel >= 9) return ETAPAS[5];
  if (nivel >= 7) return ETAPAS[4];
  if (nivel >= 5) return ETAPAS[3];
  if (nivel >= 4) return ETAPAS[2];
  if (nivel >= 3) return ETAPAS[1];
  return ETAPAS[0];
}

const B = "#171329";

/** Un muñeco dentro del escenario: `x` es su centro y `pie` dónde pisa. */
function Muneco({ p, x, pie, tam = 120, retraso = 0 }: { p: Personaje; x: number; pie: number; tam?: number; retraso?: number }) {
  const alto = (tam * 160) / 120;
  return (
    <g transform={`translate(${x - tam / 2} ${pie - alto * 0.965})`}>
      <PersonajeSvg personaje={p} tamano={tam} animado="vivo" retraso={retraso} />
    </g>
  );
}

function Tripie({ x, pie, alto, children }: { x: number; pie: number; alto: number; children?: ReactNode }) {
  const arriba = pie - alto;
  return (
    <g>
      <path d={`M${x} ${arriba} L${x - 22} ${pie} M${x} ${arriba} L${x + 22} ${pie} M${x} ${arriba} L${x} ${pie - 4}`} stroke="#3a4060" strokeWidth="4" strokeLinecap="round" />
      <path d={`M${x} ${arriba} L${x - 22} ${pie} M${x} ${arriba} L${x + 22} ${pie}`} stroke={B} strokeWidth="1" opacity="0.4" />
      <g transform={`translate(${x} ${arriba})`}>{children}</g>
    </g>
  );
}

function Celular() {
  return (
    <g>
      <rect x="-9" y="-30" width="18" height="30" rx="3.5" fill="#1b1e30" stroke={B} strokeWidth="2" />
      <rect x="-6.5" y="-27" width="13" height="22" rx="1.5" fill="#4f8bff" opacity="0.8" />
      <circle cx="0" cy="-3" r="1.4" fill="#ff3b4e" className="esc-rec" />
    </g>
  );
}

function Camara({ escala = 1 }: { escala?: number }) {
  return (
    <g transform={`scale(${escala})`}>
      <rect x="-26" y="-34" width="46" height="30" rx="5" fill="#22253a" stroke={B} strokeWidth="2.4" />
      <rect x="18" y="-30" width="18" height="22" rx="3" fill="#2d3150" stroke={B} strokeWidth="2" />
      <circle cx="30" cy="-19" r="8" fill="#11131f" stroke="#5a6080" strokeWidth="2" />
      <circle cx="30" cy="-19" r="3.6" fill="#3d6fd9" />
      <rect x="-20" y="-42" width="16" height="8" rx="2" fill="#22253a" stroke={B} strokeWidth="1.6" />
      <circle cx="-18" cy="-28" r="2.4" fill="#ff3b4e" className="esc-rec" />
    </g>
  );
}

function AroDeLuz({ x, y, r = 34 }: { x: number; y: number; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r + 18} fill="#fff6d8" fillOpacity="0.08" className="esc-brillo" />
      <circle cx={x} cy={y} r={r} fill="none" stroke="#fff3c4" strokeWidth="9" />
      <circle cx={x} cy={y} r={r} fill="none" stroke={B} strokeWidth="1.4" opacity="0.5" />
      <path d={`M${x} ${y + r + 4} L${x} 210 M${x} 210 L${x - 18} 214 M${x} 210 L${x + 18} 214`} stroke="#3a4060" strokeWidth="4" strokeLinecap="round" />
    </g>
  );
}

function Softbox({ x, y, lado }: { x: number; y: number; lado: 1 | -1 }) {
  return (
    <g>
      <path d={`M${x} ${y + 40} L${x} 212 M${x} 212 L${x - 20} 216 M${x} 212 L${x + 20} 216`} stroke="#3a4060" strokeWidth="4" strokeLinecap="round" />
      <path
        d={`M${x - 34} ${y} L${x + 34} ${y} L${x + 22 * lado + 0} ${y + 44} L${x - 22 * lado} ${y + 44}Z`}
        fill="#2a2f4a"
        stroke={B}
        strokeWidth="2"
        transform={`rotate(${lado * 14} ${x} ${y + 30})`}
      />
      <rect
        x={x - 30}
        y={y + 3}
        width="60"
        height="34"
        rx="3"
        fill="#fffbe9"
        transform={`rotate(${lado * 14} ${x} ${y + 30})`}
        className="esc-brillo"
      />
      <path
        d={`M${x - 30 * lado} ${y + 20} L${x - 220 * lado} ${y + 200} L${x - 90 * lado} ${y + 210}Z`}
        fill="#fff6d8"
        opacity="0.05"
      />
    </g>
  );
}

function Planta({ x, pie }: { x: number; pie: number }) {
  return (
    <g>
      <path d={`M${x - 14} ${pie - 26} L${x + 14} ${pie - 26} L${x + 10} ${pie} L${x - 10} ${pie}Z`} fill="#b5764c" stroke={B} strokeWidth="2" />
      <path d={`M${x} ${pie - 26} Q${x - 22} ${pie - 52} ${x - 18} ${pie - 70} Q${x - 4} ${pie - 52} ${x} ${pie - 26}Z`} fill="#2a8a68" stroke={B} strokeWidth="1.6" />
      <path d={`M${x} ${pie - 26} Q${x + 24} ${pie - 48} ${x + 16} ${pie - 66} Q${x + 2} ${pie - 48} ${x} ${pie - 26}Z`} fill="#1f6b52" stroke={B} strokeWidth="1.6" />
      <path d={`M${x} ${pie - 26} Q${x + 2} ${pie - 62} ${x} ${pie - 80} Q${x - 6} ${pie - 56} ${x} ${pie - 26}Z`} fill="#33a47b" stroke={B} strokeWidth="1.6" />
    </g>
  );
}

/** La placa de la pared: un marco con el botón de «play» (diseño genérico, sin marcas). */
function Placa({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g>
      <rect x={x - 32} y={y - 40} width="64" height="80" rx="4" fill="#3a2c22" stroke={B} strokeWidth="2" />
      <rect x={x - 26} y={y - 34} width="52" height="68" rx="2" fill={color} className="esc-brillo" />
      <path d={`M${x - 14} ${y - 14} L${x - 14} ${y + 8} Q${x - 14} ${y + 12} ${x - 10} ${y + 10} L${x + 12} ${y - 1} Q${x + 15} ${y - 3} ${x + 12} ${y - 5} L${x - 10} ${y - 16} Q${x - 14} ${y - 18} ${x - 14} ${y - 14}Z`} fill="#fff" opacity="0.85" />
      <rect x={x - 18} y={y + 20} width="36" height="5" rx="1" fill="#fff" opacity="0.45" />
      <path d={`M${x - 22} ${y - 30} L${x - 8} ${y - 30}`} stroke="#fff" strokeWidth="2" opacity="0.6" />
    </g>
  );
}

function Neon({ x, y, texto, color }: { x: number; y: number; texto: string; color: string }) {
  return (
    <g className="esc-neon">
      <rect x={x - 46} y={y - 16} width="92" height="30" rx="8" fill="none" stroke={color} strokeWidth="2.4" opacity="0.9" />
      <text x={x} y={y + 5} textAnchor="middle" fontSize="15" fontWeight="800" fill={color} fontFamily="Arial, sans-serif" letterSpacing="1.5">
        {texto}
      </text>
    </g>
  );
}

function Pared({ color, linea }: { color: string; linea: string }) {
  return (
    <g>
      <rect x="-200" y="0" width="1200" height="210" fill={color} />
      <rect x="-200" y="196" width="1200" height="14" fill={linea} />
    </g>
  );
}

function Suelo({ color }: { color: string }) {
  return (
    <g>
      <rect x="-200" y="210" width="1200" height="50" fill={color} />
      <ellipse cx="400" cy="232" rx="300" ry="16" fill="#000" opacity="0.18" />
    </g>
  );
}

/* ── Las siete etapas ──────────────────────────────────────────────────────── */

function Etapa1({ p }: { p: Personaje }) {
  return (
    <>
      <Pared color="#232a4f" linea="#1b2140" />
      {/* la ventana del cuarto, de noche */}
      <rect x="560" y="40" width="120" height="96" rx="6" fill="#0d1230" stroke="#3a4170" strokeWidth="6" />
      <path d="M620 40 L620 136 M560 88 L680 88" stroke="#3a4170" strokeWidth="5" />
      <circle cx="650" cy="62" r="11" fill="#f2e6b8" />
      <circle cx="584" cy="110" r="1.6" fill="#fff" />
      <circle cx="600" cy="58" r="1.2" fill="#fff" />
      {/* póster y cama */}
      <rect x="110" y="50" width="70" height="88" rx="4" fill="#3d6fd9" opacity="0.6" transform="rotate(-4 145 94)" />
      <rect x="40" y="160" width="160" height="50" rx="8" fill="#3a3f66" />
      <rect x="40" y="148" width="60" height="22" rx="8" fill="#e6e9f2" />
      <Suelo color="#5b4636" />
      <Planta x={-110} pie={214} />
      <Planta x={915} pie={214} />
      <Planta x={720} pie={212} />
      <Tripie x={280} pie={214} alto={92}>
        <Celular />
      </Tripie>
      <Muneco p={{ ...p, mano: "ninguno" }} x={420} pie={214} />
    </>
  );
}

function Etapa2({ p }: { p: Personaje }) {
  return (
    <>
      <Pared color="#20305a" linea="#182447" />
      {/* el pizarrón con las ideas */}
      <rect x="90" y="34" width="210" height="120" rx="6" fill="#f4f5fa" stroke="#3a4170" strokeWidth="5" />
      <path d="M110 120 L150 96 L180 108 L230 66 L270 74" stroke="#2fa36b" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M262 64 L272 74 L258 80" stroke="#2fa36b" strokeWidth="4" fill="none" strokeLinecap="round" />
      <text x="112" y="62" fontSize="16" fontWeight="800" fill="#3d6fd9" fontFamily="Arial, sans-serif">IDEAS</text>
      <rect x="230" y="104" width="30" height="30" fill="#f2c14e" transform="rotate(5 245 119)" />
      <rect x="196" y="122" width="26" height="26" fill="#e46fa5" transform="rotate(-6 209 135)" />
      {/* estantería */}
      <rect x="560" y="70" width="170" height="8" fill="#5b3b28" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x={570 + i * 18} y={70 - (26 + (i % 3) * 6)} width="14" height={26 + (i % 3) * 6} fill={["#d9474f", "#3d6fd9", "#2fa36b", "#f08a3c", "#8e5bd8", "#28b5c9"][i]} />
      ))}
      <Suelo color="#4d3c30" />
      <Planta x={-110} pie={214} />
      <Planta x={915} pie={214} />
      {/* el escritorio con la laptop, cuadernos y lámpara */}
      <rect x="520" y="150" width="220" height="12" rx="3" fill="#7a5236" stroke={B} strokeWidth="2" />
      <path d="M532 162 L532 212 M728 162 L728 212" stroke="#5b3b28" strokeWidth="8" />
      <path d="M580 150 L590 112 L660 112 L670 150Z" fill="#2b2f45" stroke={B} strokeWidth="2" />
      <rect x="596" y="118" width="58" height="26" fill="#4f8bff" fillOpacity="0.85" className="esc-brillo" />
      <path d="M602 138 L616 128 L628 132 L646 122" stroke="#fff" strokeWidth="2" fill="none" />
      <rect x="690" y="136" width="36" height="14" rx="2" fill="#e6e9f2" stroke={B} strokeWidth="1.6" />
      <path d="M548 150 L552 116 L570 104" stroke="#3a4060" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M560 96 L584 108 L572 118Z" fill="#f2c14e" stroke={B} strokeWidth="1.6" />
      <circle cx="578" cy="116" r="22" fill="#fff6d8" fillOpacity="0.1" className="esc-brillo" />
      <Muneco p={{ ...p, mano: "cafe" }} x={420} pie={214} />
    </>
  );
}

function Etapa3({ p }: { p: Personaje }) {
  return (
    <>
      <Pared color="#1f2752" linea="#171e42" />
      {/* tela de fondo y estante con dos cosas */}
      <rect x="300" y="20" width="240" height="176" fill="#2b356a" />
      <path d="M300 20 Q330 100 300 196 M540 20 Q510 100 540 196" stroke="#232c5a" strokeWidth="10" fill="none" />
      <rect x="70" y="80" width="120" height="8" fill="#5b3b28" />
      <rect x="84" y="52" width="26" height="28" rx="3" fill="#f2c14e" />
      <rect x="120" y="60" width="40" height="20" rx="3" fill="#e6e9f2" />
      <Suelo color="#3d3246" />
      <Planta x={-110} pie={214} />
      <Planta x={915} pie={214} />
      <AroDeLuz x={560} y={96} />
      <Tripie x={220} pie={214} alto={100}>
        <Camara />
      </Tripie>
      {/* micrófono de mesa */}
      <rect x="640" y="168" width="90" height="10" rx="3" fill="#7a5236" />
      <path d="M660 178 L660 212 M712 178 L712 212" stroke="#5b3b28" strokeWidth="6" />
      <path d="M686 168 L686 148" stroke="#3a4060" strokeWidth="3" />
      <rect x="678" y="128" width="16" height="24" rx="8" fill="#9aa3bd" stroke={B} strokeWidth="2" />
      <g className="esc-rec">
        <circle cx="96" cy="36" r="6" fill="#ff3b4e" />
        <text x="108" y="41" fontSize="14" fontWeight="800" fill="#ff8a95" fontFamily="Arial, sans-serif">REC</text>
      </g>
      <Muneco p={{ ...p, mano: "ninguno" }} x={420} pie={214} />
    </>
  );
}

function Etapa4({ p }: { p: Personaje }) {
  return (
    <>
      <Pared color="#1c2149" linea="#151a3c" />
      {/* paneles acústicos */}
      {[0, 1, 2].map((f) =>
        [0, 1, 2, 3].map((c) => (
          <rect key={`${f}${c}`} x={480 + c * 34} y={30 + f * 34} width="30" height="30" rx="3" fill={(f + c) % 2 ? "#2e3570" : "#363f82"} />
        )),
      )}
      <Neon x={170} y={60} texto="ON AIR" color="#ff5d7e" />
      <rect x="80" y="110" width="160" height="7" fill="#5b3b28" />
      <Planta x={110} pie={110} />
      <rect x="150" y="84" width="22" height="26" rx="3" fill="#f2c14e" />
      <rect x="180" y="90" width="40" height="20" rx="2" fill="#4f8bff" />
      <Suelo color="#30283d" />
      <Planta x={-110} pie={214} />
      <Planta x={915} pie={214} />
      <Softbox x={130} y={118} lado={-1} />
      <Softbox x={690} y={118} lado={1} />
      {/* la jirafa del micrófono */}
      <path d="M760 212 L760 40 L520 30" stroke="#3a4060" strokeWidth="5" fill="none" strokeLinecap="round" />
      <rect x="500" y="22" width="30" height="16" rx="8" fill="#9aa3bd" stroke={B} strokeWidth="2" transform="rotate(-6 515 30)" />
      <Tripie x={270} pie={214} alto={104}>
        <Camara escala={1.1} />
      </Tripie>
      <Muneco p={{ ...p, mano: "ninguno" }} x={420} pie={214} />
    </>
  );
}

function Etapa5({ p }: { p: Personaje }) {
  return (
    <>
      <Pared color="#191d40" linea="#12163a" />
      {/* tira de luz y la placa en la pared */}
      <rect x="-200" y="14" width="1200" height="5" fill="#8e5bd8" fillOpacity="0.8" className="esc-brillo" />
      <rect x="-200" y="19" width="1200" height="40" fill="#8e5bd8" opacity="0.06" />
      <Placa x={300} y={92} color="#cfd6e4" />
      <Placa x={540} y={92} color="#f2c14e" />
      {/* repisa con trofeos */}
      <rect x="620" y="140" width="130" height="7" fill="#5b3b28" />
      {[640, 680, 720].map((x, i) => (
        <g key={x}>
          <path d={`M${x - 8} ${114 - i * 4} L${x + 8} ${114 - i * 4} Q${x + 8} ${128} ${x} ${130} Q${x - 8} 128 ${x - 8} ${114 - i * 4}Z`} fill="#f2c14e" stroke={B} strokeWidth="1.6" />
          <rect x={x - 6} y="132" width="12" height="8" fill="#c99a2e" />
        </g>
      ))}
      <Neon x={110} y={56} texto="LIVE" color="#22d3ee" />
      <Suelo color="#2a2238" />
      <Planta x={-110} pie={214} />
      <Planta x={915} pie={214} />
      <Softbox x={110} y={110} lado={-1} />
      <Softbox x={700} y={100} lado={1} />
      <Tripie x={250} pie={216} alto={110}>
        <Camara escala={1.2} />
      </Tripie>
      <Muneco p={{ ...p, mano: "microfono" }} x={420} pie={214} />
    </>
  );
}

function Etapa6({ p, semilla }: { p: Personaje; semilla: string }) {
  const camarografo = { ...personajeAlAzar(`${semilla}:camara`), mano: "camara" as const, cabeza: "gorra" as const };
  const ayudante = { ...personajeAlAzar(`${semilla}:claqueta`), mano: "claqueta" as const };
  return (
    <>
      <Pared color="#151a3a" linea="#101433" />
      {/* monitores y la placa */}
      {[90, 170].map((x) => (
        <g key={x}>
          <rect x={x} y="40" width="70" height="44" rx="3" fill="#0b0f22" stroke="#3a4170" strokeWidth="3" />
          <rect x={x + 5} y="45" width="60" height="34" fill="#3d6fd9" fillOpacity="0.5" className="esc-brillo" />
        </g>
      ))}
      <Placa x={600} y={84} color="#f2c14e" />
      <Placa x={690} y={84} color="#b9d3ff" />
      <rect x="-200" y="12" width="1200" height="5" fill="#f2c14e" fillOpacity="0.7" className="esc-brillo" />
      <Suelo color="#251f33" />
      <Planta x={-110} pie={214} />
      <Planta x={915} pie={214} />
      <Softbox x={70} y={104} lado={-1} />
      <Softbox x={750} y={104} lado={1} />
      <Muneco p={camarografo} x={220} pie={218} tam={104} retraso={-1.3} />
      <Muneco p={ayudante} x={610} pie={218} tam={100} retraso={-2.1} />
      <Muneco p={{ ...p, mano: "microfono" }} x={420} pie={214} />
    </>
  );
}

function Etapa7({ p }: { p: Personaje }) {
  const redes = REDES;
  return (
    <>
      <rect x="-200" y="0" width="1200" height="260" fill="#0c0f26" />
      {/* la pantalla gigante con las redes */}
      <rect x="150" y="18" width="500" height="120" rx="10" fill="#141a3c" stroke="#2c3570" strokeWidth="4" />
      <rect x="158" y="26" width="484" height="104" rx="6" fill="#1c2452" className="esc-brillo" />
      {redes.map((r, i) => (
        <image key={r} href={`/branding/platforms/${r.toLowerCase()}.png`} x={200 + i * 110} y="46" width="64" height="64" />
      ))}
      {/* focos que barren el escenario */}
      <path d="M120 0 L60 210 L230 210Z" fill="#fff6d8" opacity="0.06" className="esc-foco" />
      <path d="M680 0 L570 210 L740 210Z" fill="#fff6d8" opacity="0.06" className="esc-foco esc-foco-2" />
      <path d="M400 0 L330 214 L470 214Z" fill="#f2c14e" opacity="0.1" />
      {/* la tarima */}
      <path d="M-40 186 L840 186 L880 214 L-80 214Z" fill="#2a2f55" />
      <rect x="-80" y="212" width="960" height="10" fill="#3d4580" />
      <path d="M-40 186 L840 186" stroke="#f2c14e" strokeWidth="3" />
      <Muneco p={{ ...p, mano: "microfono" }} x={400} pie={196} />
      {/* el público: siluetas que se mueven un poco */}
      <g className="esc-publico">
        {Array.from({ length: 24 }, (_, i) => {
          const x = -180 + i * 50 + (i % 2) * 12;
          const y = 248 - (i % 3) * 4;
          return (
            <g key={i}>
              <circle cx={x} cy={y - 26} r="13" fill="#0f1330" />
              <path d={`M${x - 22} ${y + 14} Q${x - 20} ${y - 12} ${x} ${y - 12} Q${x + 20} ${y - 12} ${x + 22} ${y + 14}Z`} fill="#0f1330" />
              {i % 4 === 1 && <rect x={x + 8} y={y - 58} width="8" height="14" rx="2" fill="#4f8bff" opacity="0.8" className="esc-rec" />}
            </g>
          );
        })}
      </g>
    </>
  );
}

/** El banner con su escenario. El alto lo pone quien lo usa (`className`). */
export function EscenarioNivel({
  nivel,
  personaje,
  semilla,
  className,
}: {
  nivel: number;
  personaje: Personaje;
  /** Para que su equipo (en «Titán») sea siempre la misma gente */
  semilla: string;
  className?: string;
}) {
  const etapa = etapaDe(nivel);
  return (
    <div className={`escenario-nivel relative overflow-hidden ${className ?? ""}`}>
      <svg viewBox="-200 0 1200 260" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" aria-hidden>
        {etapa.id === 1 && <Etapa1 p={personaje} />}
        {etapa.id === 2 && <Etapa2 p={personaje} />}
        {etapa.id === 3 && <Etapa3 p={personaje} />}
        {etapa.id === 4 && <Etapa4 p={personaje} />}
        {etapa.id === 5 && <Etapa5 p={personaje} />}
        {etapa.id === 6 && <Etapa6 p={personaje} semilla={semilla} />}
        {etapa.id === 7 && <Etapa7 p={personaje} />}
      </svg>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/45 to-transparent" />
      <p className="absolute top-3 left-3 max-w-[70%] rounded-full bg-black/55 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur">
        <span className="text-[var(--oro-claro)]">Nivel {nivel} · {nombreNivel(nivel)}</span> — {etapa.titulo}
      </p>
    </div>
  );
}
