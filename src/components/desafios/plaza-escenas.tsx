"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { RedSocial } from "@prisma/client";
import type { FilaTabla } from "@/lib/desafios-data";
import type { Grupo } from "@/lib/plaza";
import type { Personaje } from "@/lib/personaje";
import { sonar } from "@/lib/sonidos";
import { cn } from "@/lib/utils";

/* ══════════ AGARRAR Y LANZAR ══════════
   Cualquiera de la plaza se puede agarrar y mover, o lanzar. En el aire lo frena el aire
   y gira con su propia inercia; rebota en las paredes y en el techo perdiendo fuerza; al
   tocar el suelo se aplasta un instante, rebota y rueda hasta pararse. Si quedó tumbado,
   se levanta; con un lanzamiento fuerte, se marea. Y después **vuelve caminando solo a su
   sitio** (su banca, su set, su carril de paseo). Un toque sin arrastrar abre su ficha.

   El suelo es el de la plaza: lo que se suelta en el cielo o en una pared cae hasta el
   suelo (`piso`). Todo va por `transform` en el propio elemento, sin pasar por React en
   cada cuadro: así aguanta a mucha gente volando a la vez. */

const GRAVEDAD = 0.95;
const AIRE = 0.992; // lo que frena el aire en cada cuadro
const VEL_MAX = 42; // px por cuadro: más, y se pierde de vista
const UMBRAL = 6; // px que hay que mover para que cuente como arrastre y no como toque
const PASO_REGRESO = 1.5; // px por cuadro al volver caminando

type Limites = { minX: number; maxX: number; minY: number; maxY: number };

export function Movible({
  children,
  alPulsar,
  etiqueta,
  className,
  style,
  z = 1,
  escala = 1,
  piso = -1e4,
}: {
  children: ReactNode;
  alPulsar: () => void;
  etiqueta: string;
  className?: string;
  style?: CSSProperties;
  /** Su profundidad en la escena (la `y` de sus pies en el mundo): los de abajo tapan a los de arriba */
  z?: number;
  /** Píxeles por unidad del mundo: para que su profundidad cambie al moverse */
  escala?: number;
  /** Lo más arriba que puede quedar parado (px, negativo): donde acaba el suelo */
  piso?: number;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const s = useRef({
    dx: 0, dy: 0, vx: 0, vy: 0, giro: 0, w: 0, aplasta: 1,
    id: -1, x0: 0, y0: 0, dx0: 0, dy0: 0,
    movido: false, ignorarClic: false, raf: 0, suelo: 0, maxV: 0, espera: 0,
    muestras: [] as { x: number; y: number; t: number }[],
    lim: { minX: -1e4, maxX: 1e4, minY: -1e4, maxY: 1e4 } as Limites,
  });

  useEffect(() => {
    const est = s.current;
    return () => {
      cancelAnimationFrame(est.raf);
      window.clearTimeout(est.espera);
    };
  }, []);

  const pintar = () => {
    const el = ref.current;
    if (!el) return;
    const { dx, dy, giro, aplasta } = s.current;
    // El aplastón se hace desde los pies: se ensancha y se encoge
    const sq = aplasta !== 1 ? ` scale(${2 - aplasta}, ${aplasta})` : "";
    el.style.transform = `translate(${dx}px, ${dy}px) rotate(${giro}deg)${sq}`;
    el.style.zIndex = el.classList.contains("plaza-agarrado") || el.classList.contains("plaza-vuela") ? "5000" : String(Math.round(z + dy / escala));
  };

  const quitar = (...clases: string[]) => ref.current?.classList.remove(...clases);
  const poner = (...clases: string[]) => ref.current?.classList.add(...clases);

  /** Hasta dónde puede ir sin salirse de la escena, medido desde donde está ahora. */
  const limites = (): Limites => {
    const el = ref.current;
    const escena = el?.closest(".plaza-escena");
    if (!el || !escena) return s.current.lim;
    const r = el.getBoundingClientRect();
    const e = escena.getBoundingClientRect();
    const { dx, dy } = s.current;
    return {
      minX: e.left - (r.left - dx) + 2,
      maxX: e.right - (r.right - dx) - 2,
      minY: e.top - (r.top - dy) + 2,
      maxY: e.bottom - (r.bottom - dy) - 2,
    };
  };

  /** Vuelve caminando a su sitio (dx = dy = 0), mirando hacia donde va. */
  const regresar = () => {
    const st = s.current;
    if (Math.hypot(st.dx, st.dy) < 2) {
      st.dx = st.dy = 0;
      pintar();
      return;
    }
    poner("plaza-regresa");
    ref.current?.classList.toggle("plaza-mira-izq", st.dx > 0);
    const paso = () => {
      const d = Math.hypot(st.dx, st.dy);
      if (d <= PASO_REGRESO) {
        st.dx = st.dy = 0;
        pintar();
        quitar("plaza-regresa", "plaza-mira-izq");
        return;
      }
      st.dx -= (st.dx / d) * PASO_REGRESO;
      st.dy -= (st.dy / d) * PASO_REGRESO;
      pintar();
      st.raf = requestAnimationFrame(paso);
    };
    st.raf = requestAnimationFrame(paso);
  };

  /** Ya en el suelo: se levanta si quedó tumbado, se marea si fue fuerte, y vuelve. */
  const asentarse = () => {
    const st = s.current;
    const el = ref.current;
    quitar("plaza-vuela");
    st.vx = st.vy = st.w = 0;
    st.aplasta = 1;
    // El giro, a lo más corto: entre -180 y 180
    st.giro = ((((st.giro + 180) % 360) + 360) % 360) - 180;
    const tumbado = Math.abs(st.giro) > 45;
    const mareado = st.maxV > 24;
    pintar();
    let espera = 250;
    if (tumbado) {
      // Se queda un momento tumbado y se levanta de un impulso
      espera = 700;
      st.espera = window.setTimeout(() => {
        if (!el) return;
        el.style.transition = "transform 0.35s cubic-bezier(.3,1.6,.5,1)";
        st.giro = 0;
        pintar();
        sonar("levanta");
        window.setTimeout(() => (el.style.transition = ""), 380);
      }, 600);
    } else {
      st.giro = 0;
      pintar();
    }
    if (mareado) {
      st.espera = window.setTimeout(() => {
        poner("plaza-mareo");
        sonar("mareo");
        st.espera = window.setTimeout(() => {
          quitar("plaza-mareo");
          regresar();
        }, 1700);
      }, espera);
      return;
    }
    sonar("aterriza", Math.min(1, st.maxV / 25));
    st.espera = window.setTimeout(regresar, espera + 450);
  };

  const volar = () => {
    const st = s.current;
    let cuadros = 0;
    let antes = performance.now();
    let quietoEnSuelo = 0;
    const paso = (ahora: number) => {
      // Que vaya igual a 60 que a 120 cuadros por segundo
      const f = Math.min(2.5, (ahora - antes) / 16.67);
      antes = ahora;
      cuadros++;
      const enSuelo = st.dy >= st.suelo - 0.5;
      st.vy += GRAVEDAD * f;
      st.vx *= Math.pow(enSuelo ? 0.9 : AIRE, f);
      st.vy *= Math.pow(AIRE, f);
      st.w *= Math.pow(enSuelo ? 0.86 : 0.995, f);
      st.dx += st.vx * f;
      st.dy += st.vy * f;
      st.giro += st.w * f;
      // El aplastón vuelve a su forma poco a poco
      st.aplasta += (1 - st.aplasta) * Math.min(1, 0.25 * f);
      const { minX, maxX, minY } = st.lim;
      if (st.dx < minX || st.dx > maxX) {
        st.dx = st.dx < minX ? minX : maxX;
        st.vx = -st.vx * 0.55;
        st.w = -st.w * 0.7 + st.vy * 0.4;
        sonar("rebote", Math.min(1, Math.abs(st.vx) / 20));
      }
      if (st.dy < minY) {
        st.dy = minY;
        st.vy = -st.vy * 0.4;
        sonar("rebote", 0.3);
      }
      if (st.dy >= st.suelo) {
        st.dy = st.suelo;
        if (st.vy > 3.2) {
          const golpe = Math.min(1, st.vy / 26);
          st.aplasta = 1 - 0.28 * golpe;
          st.vy = -st.vy * 0.42;
          // Al chocar, el giro se mezcla con lo que avanza: rueda
          st.w = st.w * 0.55 + st.vx * 1.2;
          st.vx *= 0.78;
          sonar("golpe", golpe);
        } else {
          st.vy = 0;
          // Rodando en el suelo, el giro lo lleva hacia delante
          st.vx = st.vx * 0.6 + st.w * 0.02;
        }
      }
      pintar();
      const quieto = st.vy === 0 && st.dy === st.suelo && Math.abs(st.vx) < 0.25 && Math.abs(st.w) < 0.6;
      quietoEnSuelo = quieto ? quietoEnSuelo + 1 : 0;
      if (quietoEnSuelo > 3 || cuadros > 900) {
        asentarse();
        return;
      }
      st.raf = requestAnimationFrame(paso);
    };
    st.raf = requestAnimationFrame(paso);
  };

  const soltarAgarre = () => {
    const st = s.current;
    cancelAnimationFrame(st.raf);
    window.clearTimeout(st.espera);
    const el = ref.current;
    if (el) el.style.transition = "";
    quitar("plaza-vuela", "plaza-regresa", "plaza-mira-izq", "plaza-mareo");
    st.aplasta = 1;
  };

  return (
    <button
      ref={ref}
      type="button"
      aria-label={etiqueta}
      className={cn("plaza-movible focus-ring group relative flex flex-col items-center rounded-2xl", className)}
      style={{ ...style, zIndex: z }}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        const st = s.current;
        soltarAgarre();
        st.giro = 0;
        st.id = e.pointerId;
        st.x0 = e.clientX;
        st.y0 = e.clientY;
        st.dx0 = st.dx;
        st.dy0 = st.dy;
        st.movido = false;
        st.muestras = [{ x: e.clientX, y: e.clientY, t: performance.now() }];
        pintar();
        st.lim = limites();
        try {
          ref.current?.setPointerCapture(e.pointerId);
        } catch {
          /* algunos navegadores no lo permiten aquí; se arrastra igual */
        }
      }}
      onPointerMove={(e) => {
        const st = s.current;
        if (st.id !== e.pointerId) return;
        const mx = e.clientX - st.x0;
        const my = e.clientY - st.y0;
        if (!st.movido) {
          if (Math.hypot(mx, my) < UMBRAL) return;
          st.movido = true;
          poner("plaza-agarrado");
          sonar("agarra");
        }
        st.dx = Math.max(st.lim.minX, Math.min(st.lim.maxX, st.dx0 + mx));
        st.dy = Math.max(st.lim.minY, Math.min(st.lim.maxY, st.dy0 + my));
        const ahora = performance.now();
        st.muestras.push({ x: e.clientX, y: e.clientY, t: ahora });
        while (st.muestras.length > 2 && ahora - st.muestras[0].t > 90) st.muestras.shift();
        // Se balancea según hacia dónde lo llevas, como colgando de la mano
        st.giro += (Math.max(-28, Math.min(28, (e.movementX || 0) * 1.6)) - st.giro) * 0.35;
        pintar();
      }}
      onPointerUp={(e) => {
        const st = s.current;
        if (st.id !== e.pointerId) return;
        st.id = -1;
        if (!st.movido) return; // fue un toque: lo atiende `onClick`
        st.ignorarClic = true;
        quitar("plaza-agarrado");
        const a = st.muestras[0];
        const b = st.muestras[st.muestras.length - 1];
        const dt = Math.max(16, b.t - a.t);
        // px por cuadro (a 60 por segundo), con tope para que no se pierda de vista
        st.vx = Math.max(-VEL_MAX, Math.min(VEL_MAX, ((b.x - a.x) / dt) * 16));
        st.vy = Math.max(-VEL_MAX, Math.min(VEL_MAX, ((b.y - a.y) / dt) * 16));
        st.w = st.vx * 1.3 + (Math.random() - 0.5) * 6;
        const rapidez = Math.hypot(st.vx, st.vy);
        st.maxV = rapidez;
        // Cae a la altura desde la que se soltó (si se lanzó hacia abajo, un poco más abajo),
        // pero nunca fuera del suelo de la plaza.
        st.suelo = Math.max(piso, Math.min(st.lim.maxY, st.vy > 0 ? st.dy + st.vy * 5 : st.dy));
        if (rapidez < 4 && st.dy >= st.suelo - 2) {
          // Solo se dejó en otro sitio: se acomoda y vuelve caminando
          st.giro = 0;
          st.w = 0;
          pintar();
          sonar("aterriza", 0.15);
          st.espera = window.setTimeout(regresar, 700);
          return;
        }
        sonar("lanza", Math.min(1, rapidez / 40));
        poner("plaza-vuela");
        volar();
      }}
      onPointerCancel={() => {
        s.current.id = -1;
        quitar("plaza-agarrado");
        regresar();
      }}
      onClick={() => {
        if (s.current.ignorarClic) {
          s.current.ignorarClic = false;
          return;
        }
        sonar("pop");
        alPulsar();
      }}
    >
      {children}
    </button>
  );
}

/* ══════════ LAS ESCENAS ══════════ */

/** Cómo se pinta a una persona (su muñeco y su nombre); lo pone la plaza. */
export type PintaPersona = (f: FilaTabla, opciones: { mano?: Personaje["mano"]; rol?: string; extra?: ReactNode; retraso: number }) => ReactNode;

export const ANCHO_GRUPO = 240;
export const ALTO_GRUPO = 196;

const B = "#171329";

/** La banca va toda detrás: quien se sienta queda con la cadera en el asiento y las piernas colgando delante. */
function Banca() {
  return (
    <g>
      <rect x="36" y="112" width="168" height="11" rx="4" fill="#8a5d37" stroke={B} strokeWidth="2" />
      <rect x="36" y="127" width="168" height="11" rx="4" fill="#8a5d37" stroke={B} strokeWidth="2" />
      <path d="M48 112 L48 152 M192 112 L192 152" stroke="#3a3f5c" strokeWidth="5" />
      <rect x="30" y="148" width="180" height="12" rx="4" fill="#9a6a3f" stroke={B} strokeWidth="2" />
      <path d="M44 160 L44 186 M196 160 L196 186" stroke="#3a3f5c" strokeWidth="6" strokeLinecap="round" />
    </g>
  );
}

function Tripie({ x, celular = false }: { x: number; celular?: boolean }) {
  return (
    <g>
      <path d={`M${x} 116 L${x - 16} 182 M${x} 116 L${x + 16} 182 M${x} 116 L${x} 178`} stroke="#3a4060" strokeWidth="3.4" strokeLinecap="round" />
      {celular ? (
        <g>
          <rect x={x - 8} y="88" width="16" height="28" rx="3" fill="#1b1e30" stroke={B} strokeWidth="2" />
          <rect x={x - 5.5} y="91" width="11" height="20" rx="1.5" fill="#4f8bff" opacity="0.8" />
        </g>
      ) : (
        <g>
          <rect x={x - 18} y="92" width="34" height="24" rx="4" fill="#22253a" stroke={B} strokeWidth="2" />
          <circle cx={x + 18} cy="104" r="8" fill="#11131f" stroke="#5a6080" strokeWidth="2" />
          <circle cx={x + 18} cy="104" r="3.4" fill="#3d6fd9" />
        </g>
      )}
      <circle cx={x - 12} cy="98" r="2.6" fill="#ff3b4e" className="esc-rec" />
    </g>
  );
}

function AroLuz({ x }: { x: number }) {
  return (
    <g>
      <circle cx={x} cy="70" r="26" fill="#fff6d8" fillOpacity="0.07" className="esc-brillo" />
      <circle cx={x} cy="70" r="15" fill="none" stroke="#fff3c4" strokeWidth="5" />
      <path d={`M${x} 85 L${x} 182 M${x} 182 L${x - 12} 186 M${x} 182 L${x + 12} 186`} stroke="#3a4060" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

/** Una burbuja de diálogo que aparece y se va (dos, alternadas, en una charla). */
function Burbuja({ texto, segunda = false }: { texto: string; segunda?: boolean }) {
  return (
    <span className={cn("plaza-burbuja absolute -top-3 left-1/2 rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-[#1a1200] shadow", segunda && "plaza-burbuja-2")}>
      {texto}
    </span>
  );
}

/** La mesa alta donde se charla: entre las dos personas. */
function MesaAlta({ tono }: { tono: string }) {
  return (
    <g>
      <ellipse cx="120" cy="184" rx="26" ry="5" fill="rgba(0,0,0,0.35)" />
      <path d="M120 128 L120 182 M108 184 L132 184" stroke="#3a4060" strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="120" cy="126" rx="30" ry="8" fill="#2b2f45" stroke={B} strokeWidth="2" />
      <ellipse cx="120" cy="124" rx="30" ry="7" fill="#3a4064" />
      <rect x="108" y="112" width="8" height="11" rx="2" fill="#fff" />
      <rect x="124" y="114" width="7" height="9" rx="2" fill={tono} />
    </g>
  );
}

/** El fondo para fotos: una tela con una luz suave al lado. */
function FondoFoto({ tono }: { tono: string }) {
  return (
    <g>
      <path d="M146 40 L146 186 M226 40 L226 186" stroke="#3a4060" strokeWidth="4" strokeLinecap="round" />
      <rect x="146" y="40" width="80" height="6" rx="2" fill="#3a4060" />
      <path d="M150 46 L222 46 L222 170 Q186 182 150 170Z" fill={tono} opacity="0.5" />
      <path d="M150 46 L222 46 L222 170 Q186 182 150 170Z" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="1.4" />
      {/* la luz (caja suave) */}
      <path d="M16 70 L44 60 L44 104 L16 94Z" fill="#fff6d8" stroke={B} strokeWidth="2" className="esc-brillo" />
      <path d="M30 100 L30 184 M30 184 L18 188 M30 184 L42 188" stroke="#3a4060" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

/** El puesto de directos: un celular en su tripié con un aro de luz. */
function PuestoEnVivo() {
  return (
    <g>
      <circle cx="176" cy="92" r="20" fill="none" stroke="#fff3c4" strokeWidth="5" />
      <circle cx="176" cy="92" r="30" fill="#fff6d8" fillOpacity="0.06" className="esc-brillo" />
      <rect x="169" y="80" width="14" height="24" rx="3" fill="#1b1e30" stroke={B} strokeWidth="2" />
      <rect x="171.5" y="83" width="9" height="17" rx="1.5" fill="#4f8bff" opacity="0.85" />
      <path d="M176 112 L176 184 M176 184 L162 188 M176 184 L190 188" stroke="#3a4060" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

/** Al pulsar el objeto de cada lugar: qué suena, qué sale encima y qué dice. */
const TOQUE: Partial<Record<Grupo["tipo"], { sonido: Parameters<typeof sonar>[0]; efecto: string[]; nombre: string }>> = {
  banca: { sonido: "risas", efecto: ["😂", "🎉", "😄"], nombre: "la banca" },
  charla: { sonido: "brindis", efecto: ["🥂", "✨", "🥂"], nombre: "la mesa" },
  foto: { sonido: "foto", efecto: ["📸", "✨", "⭐"], nombre: "el set de fotos" },
  graba: { sonido: "claqueta", efecto: ["🎬", "¡Acción!", "🎥"], nombre: "el set de grabación" },
  podcast: { sonido: "onair", efecto: ["🎙️", "🔴", "🎧"], nombre: "el podcast" },
  baila: { sonido: "musica", efecto: ["🎵", "🪩", "🎶"], nombre: "la pista de baile" },
  envivo: { sonido: "corazones", efecto: ["❤️", "👍", "❤️", "😮"], nombre: "el directo" },
  selfie: { sonido: "foto", efecto: ["🤳", "💖", "✨"], nombre: "el arco de selfies" },
};

const DICHOS = [["¡Hola!", "¿Qué tal?"], ["Mi video pegó 🔥", "¡Felicidades!"], ["¿Colaboramos?", "¡Va!"], ["¡Ya monetizo! 💰", "¡Bien! 🙌"]];

/**
 * Un lugar de la plaza en su sitio: su mueble (siempre, aunque esté vacío), la gente que lo
 * usa y lo que va delante de ella. Se dibuja en una celda de 240 × 196 escalada por `k`
 * (lo lejos que está y el tamaño de la plaza).
 */
export function GrupoVista({
  grupo,
  pinta,
  zonaTono,
  red,
  semilla,
  z,
  k,
}: {
  grupo: Grupo;
  /** Su profundidad: lo de delante (asiento, mesa) tapa a su gente, y la gente al respaldo */
  z: number;
  pinta: PintaPersona;
  zonaTono: string;
  red: RedSocial | null;
  semilla: number;
  /** La escala de la celda */
  k: number;
}) {
  const [salpica, setSalpica] = useState(0);
  const [flash, setFlash] = useState(0);
  /** El objeto del lugar se pulsó: cuenta para reiniciar la animación; `activo` la deja ver un rato */
  const [toque, setToque] = useState(0);
  const [activo, setActivo] = useState(false);
  const reloj = useRef(0);
  useEffect(() => () => window.clearTimeout(reloj.current), []);
  const g = grupo.gente;
  const dicho = DICHOS[semilla % DICHOS.length];
  const en = (x: number, hijo: ReactNode, key: string, abajo = 0) => (
    <div key={key} className="absolute flex w-0 justify-center" style={{ left: x * k, bottom: abajo * k }}>
      {hijo}
    </div>
  );
  const r = (i: number) => -((semilla * 0.37 + i * 0.83) % 4);
  const caja = (izq: number, abajo: number, tam: number): CSSProperties => ({ left: izq * k, bottom: abajo * k, width: tam * k, height: tam * k });

  let atras: ReactNode = null;
  let delante: ReactNode = null;
  let personas: ReactNode[] = [];
  let encima: ReactNode = null;

  switch (grupo.tipo) {
    case "fuente":
      return (
        <div className="relative h-full w-full" style={{ zIndex: z }}>
          <button
            type="button"
            aria-label="La fuente"
            className="plaza-fuente focus-ring absolute bottom-0 left-1/2 -translate-x-1/2 rounded-full"
            onClick={() => {
              sonar("chapoteo");
              setSalpica((n) => n + 1);
            }}
          >
            <svg viewBox="0 0 200 150" width={262 * k} height={196 * k} aria-hidden>
              <ellipse cx="100" cy="132" rx="92" ry="14" fill="rgba(0,0,0,0.3)" />
              <path d="M10 108 Q10 92 100 92 Q190 92 190 108 L184 126 Q100 142 16 126Z" fill="#5a6488" stroke={B} strokeWidth="2.4" />
              <ellipse cx="100" cy="106" rx="80" ry="11" fill="#3fa9d9" />
              <ellipse cx="100" cy="106" rx="80" ry="11" fill="none" stroke="#8fd8f7" strokeWidth="1.4" opacity="0.6" className="plaza-agua" />
              <rect x="92" y="56" width="16" height="50" rx="5" fill="#6d779c" stroke={B} strokeWidth="2" />
              <ellipse cx="100" cy="58" rx="28" ry="7" fill="#6d779c" stroke={B} strokeWidth="2" />
              <ellipse cx="100" cy="57" rx="22" ry="4" fill="#3fa9d9" />
              <g className="plaza-chorro">
                <path d="M100 52 Q86 26 74 54 M100 52 Q114 26 126 54 M100 52 L100 22" stroke="#8fd8f7" strokeWidth="3" fill="none" strokeLinecap="round" />
                <circle cx="100" cy="20" r="3" fill="#bfeaff" />
              </g>
              <g key={salpica} className={salpica ? "plaza-salpica" : undefined}>
                {salpica > 0 &&
                  [-40, -20, 0, 20, 40].map((dx) => <circle key={dx} cx={100 + dx} cy="98" r="3.4" fill="#bfeaff" style={{ ["--sx" as string]: `${dx}px` }} />)}
              </g>
              <text x="100" y="124" textAnchor="middle" fontSize="9" fontWeight="700" fill="#cfe6ff" fontFamily="Arial, sans-serif" opacity="0.85">
                Toca el agua
              </text>
            </svg>
          </button>
        </div>
      );

    case "banca":
      atras = <Banca />;
      // Sentados: las piernas se acortan (los muslos van hacia delante) y la cadera queda en el asiento.
      personas = g.map((f, i) => en(i === 0 ? 86 : 156, pinta(f, { rol: "rol-sentado", retraso: r(i) }), f.id, 2));
      break;

    case "charla":
      atras = <MesaAlta tono={zonaTono} />;
      personas = g.map((f, i) =>
        en(i === 0 ? 70 : 170, pinta(f, { rol: "rol-habla", extra: <Burbuja texto={dicho[i] ?? "…"} segunda={i === 1} />, retraso: r(i) }), f.id),
      );
      break;

    case "foto":
      atras = <FondoFoto tono={zonaTono} />;
      encima = flash > 0 && <span key={flash} className="plaza-flash pointer-events-none absolute rounded-full bg-white" style={caja(40, 86, 64)} />;
      personas = g.map((f, i) =>
        i === 0
          ? en(
              76,
              <span
                onPointerUp={() => {
                  sonar("foto");
                  setFlash((n) => n + 1);
                }}
              >
                {pinta(f, { mano: "camara", rol: "rol-fotografo", retraso: r(i) })}
              </span>,
              f.id,
            )
          : en(186, pinta(f, { rol: "rol-posa", extra: <span className="plaza-chispa absolute -top-2 right-0 text-sm">✌️</span>, retraso: r(i) }), f.id),
      );
      break;

    case "graba":
      atras = (
        <g>
          <Tripie x={30} celular={red === "TIKTOK"} />
          {red !== "TIKTOK" && <AroLuz x={70} />}
        </g>
      );
      encima = g.length > 0 && (
        <span className="esc-rec pointer-events-none absolute rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-black text-white" style={{ left: 0, top: 64 * k }}>
          ● REC
        </span>
      );
      personas = g.map((f, i) =>
        i === 0
          ? en(130, pinta(f, { mano: "microfono", rol: "rol-habla", retraso: r(i) }), f.id)
          : en(196, pinta(f, { mano: "claqueta", retraso: r(i) }), f.id),
      );
      break;

    case "podcast":
      atras = (
        <g>
          <rect x="70" y="22" width="100" height="24" rx="6" fill="#1a1d33" stroke="#ff5d7e" strokeWidth="2" className="esc-neon" />
          <text x="120" y="39" textAnchor="middle" fontSize="12" fontWeight="800" fill="#ff8aa3" fontFamily="Arial, sans-serif">
            ON AIR
          </text>
        </g>
      );
      delante = (
        <g>
          {/* un micrófono a un lado de cada boca, sin taparle la cara */}
          <path d="M112 132 L112 122 L104 118 M128 132 L128 122 L136 118" stroke="#3a4060" strokeWidth="3" fill="none" />
          <rect x="98" y="108" width="11" height="15" rx="5.5" fill="#9aa3bd" stroke={B} strokeWidth="2" transform="rotate(-30 103 115)" />
          <rect x="131" y="108" width="11" height="15" rx="5.5" fill="#9aa3bd" stroke={B} strokeWidth="2" transform="rotate(30 137 115)" />
          <rect x="28" y="132" width="184" height="14" rx="4" fill="#2b2f45" stroke={B} strokeWidth="2" />
          <rect x="40" y="146" width="160" height="34" fill="#22253a" stroke={B} strokeWidth="2" />
          <rect x="40" y="146" width="160" height="5" fill={zonaTono} opacity="0.7" />
        </g>
      );
      personas = g.map((f, i) => en(i === 0 ? 82 : 158, pinta(f, { rol: "rol-habla", retraso: r(i) }), f.id));
      break;

    case "baila":
      atras = (
        <g>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect
              key={i}
              x={24 + (i % 3) * 64}
              y={150 + Math.floor(i / 3) * 16}
              width="62"
              height="15"
              fill={i % 2 ? zonaTono : "#ff2d6f"}
              opacity="0.35"
              className="plaza-pista"
              style={{ animationDelay: `${i * 0.2}s` }}
            />
          ))}
        </g>
      );
      encima = g.length > 0 && (
        <>
          <span className="plaza-nota pointer-events-none absolute text-lg" style={{ left: 24 * k, top: 24 * k }}>
            🎵
          </span>
          <span className="plaza-nota plaza-nota-2 pointer-events-none absolute text-lg" style={{ right: 32 * k, top: 40 * k }}>
            🎶
          </span>
        </>
      );
      personas = g.map((f, i) => en(i === 0 ? 84 : 158, pinta(f, { rol: i === 0 ? "rol-baila" : "rol-baila rol-baila-2", retraso: r(i) }), f.id));
      break;

    case "envivo":
      atras = <PuestoEnVivo />;
      encima = g.length > 0 && (
        <>
          <span
            className="pointer-events-none absolute -translate-x-1/2 rounded bg-red-600 px-2 py-0.5 text-[10px] font-black tracking-wide text-white shadow"
            style={{ left: 120 * k, top: 8 * k }}
          >
            ● EN VIVO
          </span>
          {["❤️", "👍", "😮", "❤️"].map((c, i) => (
            <span key={i} className="plaza-reaccion pointer-events-none absolute text-sm" style={{ left: (160 + i * 12) * k, bottom: 110 * k, animationDelay: `${i * 0.7}s` }}>
              {c}
            </span>
          ))}
        </>
      );
      personas = g.map((f, i) => en(104, pinta(f, { mano: "celular", rol: "rol-habla", retraso: r(i) }), f.id));
      break;

    case "selfie":
      atras = (
        <g>
          <path d="M60 182 L60 70 Q60 22 120 22 Q180 22 180 70 L180 182" fill="none" stroke={zonaTono} strokeWidth="9" strokeLinecap="round" opacity="0.8" />
          {[[64, 70], [72, 44], [92, 28], [120, 22], [148, 28], [168, 44], [176, 70]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="7" fill={["#ff7eb6", "#ffd166", "#ffffff", "#c084fc"][i % 4]} stroke={B} strokeWidth="1.4" />
          ))}
        </g>
      );
      encima = flash > 0 && <span key={flash} className="plaza-flash pointer-events-none absolute rounded-full bg-white" style={caja(92, 96, 56)} />;
      personas = g.map((f, i) =>
        en(
          120,
          <span
            onPointerUp={() => {
              sonar("foto");
              setFlash((n) => n + 1);
            }}
          >
            {pinta(f, { mano: "celular", rol: "rol-selfie", retraso: r(i) })}
          </span>,
          f.id,
        ),
      );
      break;
  }

  const conf = TOQUE[grupo.tipo];
  const tocar = () => {
    if (!conf) return;
    sonar(conf.sonido);
    if (grupo.tipo === "foto" || grupo.tipo === "selfie") setFlash((n) => n + 1);
    setToque((n) => n + 1);
    setActivo(true);
    window.clearTimeout(reloj.current);
    reloj.current = window.setTimeout(() => setActivo(false), 1600);
  };

  return (
    <div className={cn("relative h-full w-full", activo && `grupo-toque grupo-toque-${grupo.tipo}`)}>
      {conf && (
        <button
          type="button"
          aria-label={`Tocar ${conf.nombre}`}
          title={`Tocar ${conf.nombre}`}
          onClick={tocar}
          className="plaza-objeto focus-ring absolute rounded-2xl"
          style={{ left: 12 * k, right: 12 * k, top: 20 * k, bottom: 0, zIndex: z }}
        />
      )}
      {activo && conf && (
        <div key={toque} className="pointer-events-none absolute inset-0" style={{ zIndex: z + 80 }} aria-hidden>
          {conf.efecto.map((e, i) => (
            <span
              key={i}
              className={cn("plaza-toque-efecto absolute font-black whitespace-nowrap", e.length > 3 ? "rounded-full bg-white px-2 py-0.5 text-[11px] text-[#1a1200] shadow" : "text-lg")}
              style={{ left: `${22 + ((i * 29) % 60)}%`, top: `${14 + (i % 2) * 12}%`, animationDelay: `${i * 0.12}s` }}
            >
              {e}
            </span>
          ))}
        </div>
      )}
      {atras && (
        <svg viewBox={`0 0 ${ANCHO_GRUPO} ${ALTO_GRUPO}`} className="pointer-events-none absolute inset-0 h-full w-full" style={{ zIndex: z }} aria-hidden>
          {atras}
        </svg>
      )}
      {personas}
      {delante && (
        <svg viewBox={`0 0 ${ANCHO_GRUPO} ${ALTO_GRUPO}`} className="pointer-events-none absolute inset-0 h-full w-full" style={{ zIndex: z + 60 }} aria-hidden>
          {delante}
        </svg>
      )}
      {encima && (
        <div className="pointer-events-none absolute inset-0" style={{ zIndex: z + 70 }}>
          {encima}
        </div>
      )}
    </div>
  );
}
