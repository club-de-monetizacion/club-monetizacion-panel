"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Lock, Users } from "lucide-react";
import type { Personaje } from "@/lib/personaje";
import { PERSONAJE_DIEGO } from "@/lib/personaje";
import { REDES, nombreNivel } from "@/lib/desafios";
import { SALAS, sentar, type Sala } from "@/lib/salas";
import { sonar } from "@/lib/sonidos";
import { cn } from "@/lib/utils";
import { PersonajeSvg } from "./personaje";
import { RedIcon } from "./red-icon";

export type Alumno = {
  id: string;
  nombre: string;
  personaje: Personaje;
  puntos: number;
  nivel: { numero: number; nombre: string };
};

const B = "#171329";

/* ── El decorado de cada sala (SVG de 1200 × 700) ──────────────────────────── */

/** Pared, piso y la línea donde se juntan. */
function Cuarto({ pared, piso, zocalo, vetas }: { pared: string; piso: string; zocalo: string; vetas?: string }) {
  return (
    <>
      <rect width="1200" height="330" fill={pared} />
      <path d="M0 330 L1200 330 L1200 700 L0 700Z" fill={piso} />
      {vetas &&
        [380, 430, 490, 560, 640].map((y) => <path key={y} d={`M0 ${y} L1200 ${y}`} stroke={vetas} strokeWidth="2" opacity="0.5" />)}
      {vetas &&
        [-300, -100, 100, 300, 500, 700, 900, 1100, 1300, 1500].map((x) => (
          <path key={x} d={`M${600 + (x - 600) * 0.45} 330 L${x} 700`} stroke={vetas} strokeWidth="2" opacity="0.35" />
        ))}
      <rect y="322" width="1200" height="12" fill={zocalo} />
    </>
  );
}

function Pizarron({ tipo }: { tipo: "gis" | "blanco" | "tele" | "led" | "gigante" }) {
  switch (tipo) {
    case "gis":
      return (
        <g>
          <rect x="370" y="52" width="460" height="210" rx="6" fill="#7a5532" stroke={B} strokeWidth="4" />
          <rect x="384" y="66" width="432" height="182" fill="#1f4a36" />
          <path d="M392 236 Q450 230 520 238" stroke="#fff" strokeWidth="2" opacity="0.15" fill="none" />
          <rect x="380" y="262" width="440" height="10" fill="#5b3f26" stroke={B} strokeWidth="2" />
          <rect x="430" y="255" width="22" height="6" rx="2" fill="#f4f5fa" />
          <rect x="470" y="256" width="30" height="7" rx="2" fill="#c98a5a" />
        </g>
      );
    case "blanco":
      return (
        <g>
          <rect x="360" y="48" width="480" height="220" rx="8" fill="#c9cfdd" stroke={B} strokeWidth="4" />
          <rect x="372" y="60" width="456" height="196" rx="3" fill="#f7f8fc" />
          <rect x="372" y="268" width="456" height="9" fill="#9aa3bd" stroke={B} strokeWidth="2" />
          <rect x="420" y="261" width="26" height="7" rx="3" fill="#3d6fd9" />
          <rect x="452" y="261" width="26" height="7" rx="3" fill="#d9474f" />
          {/* proyector en el techo */}
          <path d="M600 0 L600 18" stroke={B} strokeWidth="4" />
          <rect x="574" y="16" width="52" height="18" rx="5" fill="#e6e9f2" stroke={B} strokeWidth="3" />
          <circle cx="600" cy="34" r="5" fill="#4f8bff" />
        </g>
      );
    case "tele":
      return (
        <g>
          <rect x="350" y="40" width="500" height="240" rx="12" fill="#0b0d16" stroke={B} strokeWidth="5" />
          <rect x="362" y="52" width="476" height="216" rx="6" fill="url(#sala-pantalla)" />
          <rect x="580" y="280" width="40" height="18" fill="#22253a" />
        </g>
      );
    case "led":
      return (
        <g>
          <rect x="250" y="30" width="700" height="250" rx="10" fill="#05060c" stroke="#2b3150" strokeWidth="6" />
          <rect x="262" y="42" width="676" height="226" rx="4" fill="url(#sala-pantalla)" />
          <g opacity="0.08">
            {Array.from({ length: 34 }, (_, i) => (
              <path key={i} d={`M${262 + i * 20} 42 L${262 + i * 20} 268`} stroke="#fff" />
            ))}
          </g>
        </g>
      );
    case "gigante":
      return (
        <g>
          <rect x="300" y="18" width="600" height="270" rx="10" fill="#05060c" stroke={B} strokeWidth="6" />
          <rect x="312" y="30" width="576" height="246" rx="4" fill="url(#sala-pantalla)" />
          {/* pantallas de los lados con las redes */}
          <rect x="60" y="60" width="200" height="150" rx="8" fill="#05060c" stroke="#3a2f12" strokeWidth="5" />
          <rect x="940" y="60" width="200" height="150" rx="8" fill="#05060c" stroke="#3a2f12" strokeWidth="5" />
          <rect x="70" y="70" width="180" height="130" rx="4" fill="#1a1530" className="sala-parpadea" />
          <rect x="950" y="70" width="180" height="130" rx="4" fill="#1a1530" className="sala-parpadea" style={{ animationDelay: "-1.2s" }} />
        </g>
      );
  }
}

function Ventana({ x }: { x: number }) {
  return (
    <g>
      <rect x={x} y="80" width="150" height="140" rx="4" fill="#0e1a3a" stroke="#5b3f26" strokeWidth="8" />
      <path d={`M${x + 75} 80 L${x + 75} 220 M${x} 150 L${x + 150} 150`} stroke="#5b3f26" strokeWidth="6" />
      <circle cx={x + 110} cy="110" r="14" fill="#fff6c4" opacity="0.9" />
      {[[20, 100], [45, 175], [130, 190], [60, 120]].map(([dx, dy], i) => (
        <circle key={i} cx={x + dx} cy={dy} r="1.8" fill="#fff" className="sala-estrella" style={{ animationDelay: `${i * 0.6}s` }} />
      ))}
    </g>
  );
}

function Foco({ x, color, retraso }: { x: number; color: string; retraso: number }) {
  return (
    <g className="sala-foco" style={{ animationDelay: `${retraso}s`, transformOrigin: `${x}px 0px` }}>
      <path d={`M${x - 14} 0 L${x + 14} 0 L${x + 150} 640 L${x - 150} 640Z`} fill={color} opacity="0.13" />
    </g>
  );
}

function Decorado({ sala }: { sala: Sala }) {
  const defs = (
    <defs>
      <linearGradient id="sala-pantalla" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={sala.id >= 5 ? "#2a1a00" : sala.id === 4 ? "#0d1a4a" : "#14243f"} />
        <stop offset="1" stopColor={sala.id >= 5 ? "#5a3a00" : sala.id === 4 ? "#3a1a6a" : "#1d3d66"} />
      </linearGradient>
      <radialGradient id="sala-humo" cx="0.5" cy="1" r="0.8">
        <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
  switch (sala.id) {
    case 1:
      return (
        <>
          {defs}
          <Cuarto pared="#3a3048" piso="#5b4030" zocalo="#2a2236" vetas="#3f2c20" />
          <Ventana x={70} />
          <Ventana x={980} />
          <Pizarron tipo="gis" />
          {/* reloj y lámparas */}
          <circle cx="900" cy="70" r="26" fill="#f4f5fa" stroke={B} strokeWidth="4" />
          <path d="M900 70 L900 54 M900 70 L912 76" stroke={B} strokeWidth="3" strokeLinecap="round" />
          {[300, 600, 900].map((x) => (
            <g key={x}>
              <path d={`M${x} 0 L${x} 22`} stroke={B} strokeWidth="3" />
              <path d={`M${x - 26} 40 Q${x} 14 ${x + 26} 40Z`} fill="#e8c36a" stroke={B} strokeWidth="3" />
              <ellipse cx={x} cy="44" rx="20" ry="6" fill="#fff6c4" opacity="0.7" />
            </g>
          ))}
        </>
      );
    case 2:
      return (
        <>
          {defs}
          <Cuarto pared="#1f2c47" piso="#3a4560" zocalo="#162036" vetas="#2e3850" />
          <Pizarron tipo="blanco" />
          {/* plantas y un cartel del Club */}
          {[110, 1090].map((x) => (
            <g key={x}>
              <rect x={x - 22} y="270" width="44" height="52" rx="6" fill="#c56a3c" stroke={B} strokeWidth="3" />
              {[-26, -10, 8, 24].map((dx, i) => (
                <ellipse key={i} cx={x + dx} cy={232 + (i % 2) * 14} rx="13" ry="30" fill="#2fa36b" stroke={B} strokeWidth="2.4" transform={`rotate(${dx} ${x + dx} 262)`} />
              ))}
            </g>
          ))}
          <rect x="930" y="80" width="150" height="100" rx="6" fill="#15171e" stroke={B} strokeWidth="3" />
          <image href="/branding/logo-club-blanco.png" x="975" y="95" width="60" height="60" opacity="0.9" />
          <rect x="120" y="80" width="170" height="110" rx="4" fill="#f4f5fa" stroke={B} strokeWidth="3" />
          <path d="M140 170 L180 135 L215 155 L270 100" stroke="#2fa36b" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 3:
      return (
        <>
          {defs}
          <Cuarto pared="#151826" piso="#1f2233" zocalo="#0d0f19" vetas="#2a2e44" />
          {/* paneles acústicos */}
          {[60, 140, 980, 1060].map((x, i) => (
            <g key={x}>
              {[0, 1, 2].map((r) => (
                <rect key={r} x={x} y={70 + r * 70} width="60" height="60" rx="4" fill={i % 2 ? "#2b2f45" : "#3a2f5a"} stroke={B} strokeWidth="2" />
              ))}
            </g>
          ))}
          <Pizarron tipo="tele" />
          {/* neón del Club */}
          <text x="600" y="318" textAnchor="middle" fontSize="30" fontWeight="900" fill="#ff5d9e" className="sala-neon" fontFamily="Arial, sans-serif">
            CLUB DE MONETIZACIÓN
          </text>
          {/* aros de luz */}
          {[250, 950].map((x) => (
            <g key={x}>
              <path d={`M${x} 200 L${x - 30} 330 M${x} 200 L${x + 30} 330 M${x} 200 L${x} 330`} stroke="#22253a" strokeWidth="4" />
              <circle cx={x} cy="150" r="46" fill="none" stroke={B} strokeWidth="14" />
              <circle cx={x} cy="150" r="46" fill="none" stroke="#fff6d8" strokeWidth="9" className="sala-aro" />
            </g>
          ))}
        </>
      );
    case 4:
      return (
        <>
          {defs}
          <Cuarto pared="#0c1230" piso="#1a1440" zocalo="#080b1e" />
          {/* gradas */}
          {[400, 470, 550, 640].map((y, i) => (
            <path key={y} d={`M0 ${y} L1200 ${y}`} stroke="#2b2266" strokeWidth={6 - i} />
          ))}
          <Pizarron tipo="led" />
          <Foco x={180} color="#7cb4ff" retraso={0} />
          <Foco x={1020} color="#c084fc" retraso={-2} />
          {[80, 1120].map((x) => (
            <g key={x}>
              <rect x={x - 40} y="60" width="80" height="230" rx="6" fill="#141a3c" stroke={B} strokeWidth="3" />
              {[90, 130, 170, 210, 250].map((y) => (
                <circle key={y} cx={x} cy={y} r="12" fill="#22285a" stroke="#3b4590" strokeWidth="2" />
              ))}
            </g>
          ))}
        </>
      );
    default:
      return (
        <>
          {defs}
          <Cuarto pared="#07060c" piso="#120d08" zocalo="#3a2f12" />
          <rect y="300" width="1200" height="30" fill="#2a2008" />
          <path d="M0 330 L1200 330" stroke="#f2c14e" strokeWidth="3" />
          <Pizarron tipo="gigante" />
          <Foco x={140} color="#f2c14e" retraso={0} />
          <Foco x={600} color="#ffffff" retraso={-1.5} />
          <Foco x={1060} color="#c084fc" retraso={-3} />
          <ellipse cx="600" cy="700" rx="700" ry="200" fill="url(#sala-humo)" />
          {/* confeti */}
          {Array.from({ length: 22 }, (_, i) => (
            <rect
              key={i}
              x={(i * 173) % 1200}
              y={-20}
              width="8"
              height="14"
              fill={["#f2c14e", "#ff5d9e", "#7cf3ff", "#fff"][i % 4]}
              className="sala-confeti"
              style={{ animationDelay: `${-((i * 0.37) % 6)}s`, animationDuration: `${5 + (i % 4)}s` }}
            />
          ))}
        </>
      );
  }
}

/** El mueble de cada alumno: tapa las piernas (está sentado). */
function Pupitre({ sala }: { sala: number }) {
  const estilo = [
    "bg-[#8a5a33] border-[#5b3f26]",
    "bg-[#e6e9f2] border-[#9aa3bd]",
    "bg-[#2b2f45] border-[#4f8bff]/60",
    "bg-[#a3263c] border-[#5e1222]",
    "bg-gradient-to-b from-[#f2c14e] to-[#a3772a] border-[#3a2f12]",
  ][Math.min(sala, 5) - 1];
  return (
    <span aria-hidden className={cn("absolute bottom-[-4%] left-1/2 h-[34%] w-[118%] -translate-x-1/2 rounded-[18%_18%_8%_8%] border-[3px] shadow-lg", estilo)}>
      {sala === 3 && <span className="absolute top-[12%] left-1/2 h-[30%] w-[38%] -translate-x-1/2 rounded-sm bg-[#4f8bff]/80 shadow-[0_0_10px_#4f8bff]" />}
    </span>
  );
}

/* ── La sala ───────────────────────────────────────────────────────────────── */

export function SalaVista({
  sala,
  alumnos,
  mioId,
  bloqueada,
}: {
  sala: Sala;
  alumnos: Alumno[];
  mioId: string | null;
  /** Una sala de más nivel: se ve el salón, pero no se entra */
  bloqueada: boolean;
}) {
  const [leccion, setLeccion] = useState(0);
  const [levanta, setLevanta] = useState<string | null>(null);
  const { sentados, fuera } = sentar(alumnos, mioId);
  const l = sala.lecciones[leccion % sala.lecciones.length];

  // Diego cambia de tema solo cada rato; alguien levanta la mano para preguntar.
  useEffect(() => {
    if (bloqueada) return;
    const t = window.setInterval(() => setLeccion((n) => n + 1), 9000);
    return () => window.clearInterval(t);
  }, [bloqueada]);
  useEffect(() => {
    if (bloqueada || sentados.length === 0) return;
    const quien = sentados[(leccion * 7 + 3) % sentados.length]?.persona.id ?? null;
    const t1 = window.setTimeout(() => setLevanta(quien), 3500);
    const t2 = window.setTimeout(() => setLevanta(null), 6500);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leccion, bloqueada]);

  const textoPizarron = sala.id === 2 ? "text-[#1c1730]" : sala.id === 1 ? "text-[#f4f5fa] font-[cursive]" : "text-white";
  // Dónde cae el pizarrón de cada sala, en % del salón.
  const pizarron = [
    { l: 32, t: 9.4, w: 36, h: 26 },
    { l: 31, t: 8.6, w: 38, h: 28 },
    { l: 30.2, t: 7.4, w: 39.6, h: 30.8 },
    { l: 21.8, t: 6, w: 56.4, h: 32.2 },
    { l: 26, t: 4.3, w: 48, h: 35 },
  ][sala.id - 1];

  return (
    <div className={cn("sala relative aspect-[12/7] w-full overflow-hidden rounded-3xl border border-[var(--linea)] bg-black select-none", `sala-${sala.id}`)}>
      <svg viewBox="0 0 1200 700" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <Decorado sala={sala} />
      </svg>

      {/* Lo que enseña Diego, escrito en el pizarrón */}
      <div
        className={cn("absolute flex flex-col items-center justify-center px-[2%] text-center", textoPizarron)}
        style={{ left: `${pizarron.l}%`, top: `${pizarron.t}%`, width: `${pizarron.w}%`, height: `${pizarron.h}%` }}
      >
        <p key={`t${leccion}`} className="sala-escribe text-[clamp(11px,2.3vw,26px)] leading-tight font-bold">
          {l.titulo}
        </p>
        {sala.id === 5 && (
          <div className="mt-[3%] flex gap-[6%]">
            {REDES.map((r) => (
              <RedIcon key={r} red={r} className="h-[clamp(12px,2vw,24px)] w-[clamp(12px,2vw,24px)]" />
            ))}
          </div>
        )}
      </div>

      {/* Los alumnos: los de atrás primero, para que los de delante los tapen */}
      {[...sentados].reverse().map(({ persona, asiento, mio }) => (
        <Link
          key={persona.id}
          href={`/desafios/creador/${persona.id}`}
          className={cn("group sala-alumno absolute", levanta === persona.id && "sala-levanta", mio && "sala-mio")}
          style={{
            left: `${asiento.x}%`,
            top: `${asiento.y}%`,
            width: `${8.2 * asiento.escala}%`,
            zIndex: 10 + asiento.fila * -1 + 5,
          }}
          aria-label={`${persona.nombre}, nivel ${persona.nivel.numero}`}
          onClick={() => sonar("pop")}
        >
          <span className="relative block -translate-x-1/2 -translate-y-full">
            <PersonajeSvg personaje={persona.personaje} tamano={96} animado="vivo" retraso={-(persona.puntos % 7) * 0.4} className="h-auto w-full" />
            <Pupitre sala={sala.id} />
            {levanta === persona.id && (
              <span className="absolute -top-[18%] left-[60%] rounded-full bg-white px-1.5 py-0.5 text-[clamp(8px,1.1vw,12px)] font-bold text-[#1a1530] shadow">✋</span>
            )}
            <span
              className={cn(
                "absolute top-[102%] left-1/2 -translate-x-1/2 rounded-full px-1.5 py-0.5 text-[clamp(7px,0.95vw,11px)] font-semibold whitespace-nowrap transition",
                mio ? "bg-[var(--oro)] text-[#1a1200]" : "bg-black/60 text-white opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100",
              )}
            >
              {mio ? "Tú" : persona.nombre.split(" ")[0]}
            </span>
          </span>
        </Link>
      ))}

      {/* Diego al frente, dando la clase */}
      <button
        type="button"
        onClick={() => {
          sonar("pop");
          setLeccion((n) => n + 1);
        }}
        className="rol-habla absolute z-30 w-[11%] focus:outline-none"
        style={{ left: "14%", top: "64%" }}
        aria-label="Diego: siguiente tema"
        disabled={bloqueada}
      >
        <span className="block -translate-x-1/2 -translate-y-full">
          <PersonajeSvg personaje={{ ...PERSONAJE_DIEGO, mano: sala.id >= 4 ? "microfono" : "ninguno" }} tamano={130} animado="vivo" className="h-auto w-full" />
        </span>
      </button>
      {!bloqueada && (
        <div
          key={`d${leccion}`}
          className="tutorial-bocadillo absolute z-30 w-[24%] rounded-2xl bg-white p-[1.1%] text-[clamp(9px,1.25vw,14px)] leading-snug text-[#1a1530] shadow-xl"
          style={{ left: "3%", top: "18%" }}
        >
          <strong className="block text-[var(--oro-oscuro,#8a6a1a)]">Diego</strong>
          {l.dice}
          <span className="absolute -bottom-2 left-[46%] h-4 w-4 rotate-45 bg-white" />
        </div>
      )}

      {fuera > 0 && (
        <span className="absolute right-3 bottom-3 z-40 inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-xs text-white">
          <Users className="h-3.5 w-3.5" /> y {fuera} más en esta sala
        </span>
      )}

      {bloqueada && (
        <div className="absolute inset-0 z-50 grid place-items-center bg-black/55 backdrop-blur-[3px]">
          <div className="text-center">
            <Lock className="mx-auto h-8 w-8 text-[var(--oro-claro)]" />
            <p className="mt-2 font-[family-name:var(--font-titulos)] text-lg font-bold text-white">{sala.nombre}</p>
            <p className="text-sm text-[var(--ink-2)]">
              Llega a nivel {sala.desde} · {nombreNivel(sala.desde)} para entrar
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

/** Las pestañas de las salas. */
export function SelectorSalas({ actual, miSala, todoAbierto }: { actual: number; miSala: number; todoAbierto: boolean }) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {SALAS.map((s) => {
        const cerrada = !todoAbierto && s.id > miSala;
        return (
          <Link
            key={s.id}
            href={`/desafios/salas?s=${s.id}`}
            onClick={() => sonar("pagina")}
            aria-current={s.id === actual ? "page" : undefined}
            className={cn(
              "focus-ring inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs transition md:text-sm",
              s.id === actual
                ? "border-[var(--oro)] bg-[var(--oro)]/15 text-[var(--oro-claro)]"
                : "border-[var(--linea)] text-[var(--ink-2)] hover:text-white",
            )}
          >
            {cerrada && <Lock className="h-3 w-3" />}
            {s.nombre}
            {s.id === miSala && <span className="rounded-full bg-[var(--oro)] px-1.5 text-[10px] font-bold text-[#1a1200]">Tu sala</span>}
          </Link>
        );
      })}
    </div>
  );
}
