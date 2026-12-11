"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Volume2, VolumeX, Flame, GraduationCap, ImagePlus, Lock, Plus, RefreshCw, RotateCcw, X } from "lucide-react";
import { PERSONAJE_DIEGO, personajeAlAzar, type Personaje } from "@/lib/personaje";
import { abreviar, entero } from "@/lib/desafios";
import { sonar, sonidoActivo, type Sonido } from "@/lib/sonidos";
import VOZ from "@/lib/tutorial-voz.json";
import { cn } from "@/lib/utils";
import { PersonajeSvg } from "./personaje";
import { RedIcon } from "./red-icon";
import { Insignia } from "./insignia";
import { ChipNivel } from "./chip-nivel";

/**
 * El recorrido de bienvenida: Diego enseña Desafíos **haciéndolo él mismo**, con su perfil.
 * Cada paso es una pequeña simulación: una mano va a donde hay que picar («aquí le picas»),
 * pulsa, y la pantalla de ejemplo responde como la de verdad (se escribe el enlace, suben
 * los seguidores, salta la insignia con su sonido, sube el nivel…).
 *
 * Sale solo la primera vez que alguien entra en este navegador; se puede omitir, y se repite
 * con el botón «Tutorial» de la barra (`abrirTutorial`).
 *
 * Las cifras son las de las páginas de Diego (las de su perfil, `scripts/desafios-diego.mts`).
 */

const CLAVE = "desafios:tutorial";
const EVENTO = "desafios:tutorial-abrir";

/** Abre el recorrido desde cualquier botón. */
export function abrirTutorial() {
  window.dispatchEvent(new Event(EVENTO));
}

/* ══════════ El guion de cada simulación ══════════ */

/**
 * Un momento de la simulación: cuándo pasa (ms desde que empieza el paso), dónde está la
 * mano (en % del cuadro), si pulsa, qué dice su etiqueta y qué suena.
 */
type Momento = { en: number; mano?: [number, number]; clic?: boolean; dice?: string; suena?: Sonido };

/** Avanza la `fase` siguiendo el guion. `vuelta` lo repite desde el principio. */
function useGuion(guion: Momento[], vuelta: number) {
  const [fase, setFase] = useState(-1);
  useEffect(() => {
    const relojes = [
      window.setTimeout(() => setFase(-1), 0),
      ...guion.map((m, i) =>
        window.setTimeout(() => {
          setFase(i);
          if (m.suena) sonar(m.suena);
          else if (m.clic) sonar("pop");
        }, m.en),
      ),
    ];
    return () => relojes.forEach((r) => window.clearTimeout(r));
  }, [guion, vuelta]);
  return fase;
}

/** La mano que señala: va de un sitio a otro, pulsa (con su onda) y dice «aquí le picas». */
function Mano({ guion, fase }: { guion: Momento[]; fase: number }) {
  // La mano se queda donde la dejó el último momento que la movió.
  let pos: [number, number] | null = null;
  let dice: string | undefined;
  for (let k = 0; k <= fase; k++) {
    if (guion[k]?.mano) pos = guion[k].mano!;
    if (guion[k]?.dice !== undefined) dice = guion[k].dice;
  }
  if (!pos) return null;
  const clic = guion[fase]?.clic;
  return (
    <div className="tut-mano" style={{ left: `${pos[0]}%`, top: `${pos[1]}%` }} aria-hidden>
      {clic && <span key={fase} className="tut-onda" />}
      <span key={`d${fase}`} className={cn("tut-dedo", clic && "tut-dedo-pica")}>
        👆
      </span>
      {dice && (
        <span key={`t${dice}`} className={cn("tut-etiqueta", pos[0] > 55 && "tut-etiqueta-izq")}>
          {dice}
        </span>
      )}
    </div>
  );
}

/** Un texto que se escribe solo, como si alguien lo tecleara. Empieza cuando `activo`. */
function Tecleo({ texto, activo, cada = 70 }: { texto: string; activo: boolean; cada?: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!activo) return;
    const t = window.setInterval(() => setN((x) => (x >= texto.length ? x : x + 1)), cada);
    return () => {
      window.clearInterval(t);
      setN(0);
    };
  }, [texto, activo, cada]);
  return (
    <span>
      {activo ? texto.slice(0, n) : ""}
      {activo && n < texto.length && <span className="tutorial-cursor">|</span>}
    </span>
  );
}

/** Un número que sube de `de` a `a` cuando se activa. */
function Cuenta({ de, a, activo, formato = entero }: { de: number; a: number; activo: boolean; formato?: (n: number) => string }) {
  const [n, setN] = useState(de);
  useEffect(() => {
    if (!activo) return;
    let marco = 0;
    const ini = performance.now();
    const paso = (t: number) => {
      const k = Math.min(1, (t - ini) / 900);
      setN(Math.round(de + (a - de) * (1 - Math.pow(1 - k, 3))));
      if (k < 1) marco = requestAnimationFrame(paso);
    };
    marco = requestAnimationFrame(paso);
    return () => {
      cancelAnimationFrame(marco);
      setN(de);
    };
  }, [de, a, activo]);
  return <>{formato(activo ? n : de)}</>;
}

/** La pantalla de ejemplo: un marco de app con su barra y su etiqueta de «simulación». */
function Pantalla({ ruta, children }: { ruta: string; children: ReactNode }) {
  return (
    <div className="relative h-full overflow-hidden rounded-2xl border border-[var(--linea)] bg-[#0b1230]">
      <div className="flex items-center gap-1.5 border-b border-white/5 bg-black/25 px-3 py-1.5">
        <span className="h-2 w-2 rounded-full bg-red-400/70" />
        <span className="h-2 w-2 rounded-full bg-amber-300/70" />
        <span className="h-2 w-2 rounded-full bg-emerald-400/70" />
        <span className="ml-2 truncate text-[10px] text-[var(--ink-3)]">clubdemonetizacion.com/desafios/{ruta}</span>
        <span className="ml-auto rounded-full bg-sky-500/20 px-2 py-0.5 text-[8.5px] font-bold tracking-wider text-sky-200 uppercase ring-1 ring-sky-400/30">
          Simulación
        </span>
      </div>
      <div className="relative p-3">{children}</div>
    </div>
  );
}

/** Un botón de la pantalla de ejemplo que «se hunde» cuando la mano le pica. */
function BotonSim({ children, pulsado, oro = true }: { children: ReactNode; pulsado?: boolean; oro?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex w-fit shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold transition",
        oro ? "bg-[var(--oro)] text-[#1a1200]" : "border border-[var(--linea)] bg-white/5 text-white",
        pulsado && "tut-pulsado",
      )}
    >
      {children}
    </span>
  );
}

/* ══════════ Los pasos ══════════ */

type Paso = {
  titulo: string;
  dice: string;
  enlace?: { href: string; texto: string };
  guion: Momento[];
  pinta: (fase: number) => ReactNode;
};

function pasos(): Paso[] {
  const vecinos: Personaje[] = [personajeAlAzar("tut-a"), personajeAlAzar("tut-b"), personajeAlAzar("tut-c")];
  return [
    {
      titulo: "¡Bienvenido a Desafíos!",
      dice: "¡Hola! Soy Diego, del Club de Monetización. Te voy a enseñar cómo funciona esto haciéndolo yo mismo, con mi perfil. Tú solo fíjate dónde le pico.",
      guion: [{ en: 300 }, { en: 1300, suena: "logro" }],
      pinta: (f) => (
        <Pantalla ruta="creador/diego">
          <div className="tutorial-escena -mx-3 -mt-3 mb-3 flex h-28 items-end justify-center gap-2 px-3 pb-1">
            {vecinos.map((p, i) => (
              <div key={i} className={i === 1 ? "rol-baila" : "rol-habla"}>
                <PersonajeSvg personaje={p} tamano={i === 1 ? 66 : 56} animado="vivo" retraso={-i} />
              </div>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <PersonajeSvg personaje={PERSONAJE_DIEGO} tamano={56} soloCara />
            <div className="min-w-0">
              <p className="font-bold">Diego Cabrera</p>
              <p className="text-[11px] text-[var(--oro-claro)]">👑 Fundador · Presidente de la plaza</p>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[
              { t: "Audiencia", v: <Cuenta de={0} a={884_466} activo={f >= 0} formato={abreviar} /> },
              { t: "Páginas", v: <Cuenta de={0} a={6} activo={f >= 0} /> },
              { t: "Insignias", v: <Cuenta de={0} a={42} activo={f >= 0} /> },
            ].map(({ t, v }) => (
              <div key={t} className="rounded-xl bg-white/[0.05] p-2">
                <p className="text-[9px] text-[var(--ink-3)] uppercase">{t}</p>
                <p className="font-[family-name:var(--font-titulos)] text-base font-bold tabular-nums">{v}</p>
              </div>
            ))}
          </div>
          {f >= 1 && (
            <div className="tut-logro mt-3 w-fit">
              <ChipNivel numero={11} nombre="Leyenda" />
            </div>
          )}
        </Pantalla>
      ),
    },
    {
      titulo: "1 · Da de alta tu página",
      dice: "En «Mis páginas» le picas a «Agregar página» y pegas el enlace de tu perfil. Nosotros sacamos solos tu foto y tus seguidores. Le das a guardar… ¡y ya ganas tus primeras insignias!",
      enlace: { href: "/desafios/paginas", texto: "Ir a Mis páginas" },
      guion: [
        { en: 200, mano: [82, 22], dice: "Aquí le picas" },
        { en: 1100, clic: true },
        { en: 1700, mano: [32, 40], dice: "Elige la red" },
        { en: 2400, clic: true },
        { en: 2900, mano: [62, 54], dice: "Pega tu enlace" },
        { en: 4700, mano: [42, 67], dice: "Se leen solos" },
        { en: 6000, mano: [22, 82], dice: "Y a guardar" },
        { en: 6700, clic: true, suena: "guardado" },
        { en: 7300, suena: "logro", dice: "" },
      ],
      pinta: (f) => (
        <Pantalla ruta="paginas">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-semibold">Mis páginas</p>
            <BotonSim pulsado={f === 1}>
              <Plus className="h-3 w-3" /> Agregar página
            </BotonSim>
          </div>
          {f >= 1 && f < 7 && (
            <div className="tut-entra space-y-2 rounded-xl border border-[var(--linea)] bg-white/[0.03] p-2.5">
              <div className="flex gap-1.5">
                {(["YOUTUBE", "TIKTOK", "INSTAGRAM", "FACEBOOK"] as const).map((r) => (
                  <span key={r} className={cn("rounded-lg border p-1 transition", f >= 3 && r === "TIKTOK" ? "border-[var(--oro)] bg-[var(--oro)]/15" : "border-white/10")}>
                    <RedIcon red={r} className="h-5 w-5" />
                  </span>
                ))}
              </div>
              <div className="min-h-7 rounded-lg border border-white/10 bg-black/30 px-2 py-1.5 text-[11px]">
                <Tecleo texto="tiktok.com/@diegocabreramonetizacion" activo={f >= 4} cada={40} />
              </div>
              {f >= 5 ? (
                <div className="tut-entra flex items-center gap-2 rounded-lg border border-emerald-400/30 bg-emerald-400/[0.08] px-2 py-1.5">
                  <span className="overflow-hidden rounded-full bg-white/10"><PersonajeSvg personaje={PERSONAJE_DIEGO} tamano={24} soloCara /></span>
                  <span className="flex-1 text-[11px]">
                    <strong className="text-[var(--ink-0)]">Diego Cabrera 22</strong>
                    <span className="block text-emerald-300">343,800 seguidores · leído de TikTok</span>
                  </span>
                </div>
              ) : (
                <div className="min-h-8 rounded-lg border border-white/10 bg-black/30 px-2 py-1.5 text-[11px] text-[var(--ink-3)]">
                  {f >= 4 ? "Leyendo tu página…" : "Seguidores"}
                </div>
              )}
              <BotonSim pulsado={f === 6}>Guardar página</BotonSim>
            </div>
          )}
          {f >= 7 && (
            <div className="tut-entra space-y-2">
              <div className="flex items-center gap-2 rounded-xl bg-white/[0.05] p-2">
                <RedIcon red="TIKTOK" className="h-7 w-7" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold">@diegocabreramonetizacion</p>
                  <p className="text-[11px] text-[var(--ink-3)]">343,800 seguidores</p>
                </div>
              </div>
              {f >= 8 && (
                <div className="tut-logro flex items-center gap-2 rounded-xl border border-[var(--oro)]/40 bg-[var(--oro)]/15 p-2">
                  <div className="flex -space-x-3">
                    {[1000, 10_000, 100_000].map((u, i) => (
                      <span key={u} className="tut-salta" style={{ animationDelay: `${i * 0.15}s` }}>
                        <Insignia tipo="SEGUIDORES" umbral={u} red="TIKTOK" tamano={40} />
                      </span>
                    ))}
                  </div>
                  <p className="text-[11px] font-semibold text-[var(--oro-claro)]">¡Insignias desbloqueadas! Hasta 100K en TikTok</p>
                </div>
              )}
            </div>
          )}
        </Pantalla>
      ),
    },
    {
      titulo: "2 · Anota cómo vas creciendo",
      dice: "Cada vez que entras a «Mis páginas», tus cifras se actualizan solas desde la red (o pica «Actualizar»). Cada avance se guarda en tu historial: la gráfica sube y todos ven tu progreso.",
      guion: [
        { en: 300, mano: [80, 24], dice: "Aquí le picas" },
        { en: 1200, clic: true },
        { en: 1800, dice: "Se lee de YouTube" },
        { en: 3300 },
        { en: 4000, suena: "guardado", dice: "" },
        { en: 4400 },
      ],
      pinta: (f) => {
        const puntos = [120, 128, 133, 139, 146, 152, 158.4];
        const todos = f >= 5 ? [...puntos, 165] : puntos;
        const [min, max] = [110, 170];
        const y = (v: number) => 40 - ((v - min) / (max - min)) * 36;
        const linea = todos.map((v, i) => `${(i / 7) * 100},${y(v)}`).join(" ");
        return (
          <Pantalla ruta="paginas">
            <div className="flex items-center gap-2">
              <RedIcon red="YOUTUBE" className="h-7 w-7" />
              <div className="flex-1">
                <p className="text-xs font-semibold">Diego Cabrera 22</p>
                <p className="font-[family-name:var(--font-titulos)] text-xl font-bold tabular-nums">
                  <Cuenta de={158_400} a={165_000} activo={f >= 5} />
                </p>
              </div>
              <BotonSim pulsado={f === 1} oro={false}>
                <RefreshCw className={cn("h-3 w-3", f >= 1 && f < 5 && "animate-spin")} /> Actualizar
              </BotonSim>
            </div>
            <svg viewBox="0 0 100 42" className="mt-2 h-20 w-full" preserveAspectRatio="none" aria-hidden>
              <polyline points={linea} fill="none" stroke="var(--oro)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
              {f >= 5 && <circle cx="100" cy={y(165)} r="2.2" fill="var(--oro)" className="tut-salta" />}
            </svg>
            <p className="text-[10px] text-[var(--ink-3)]">Sus avances de los últimos meses</p>
            {f >= 1 && f < 5 && (
              <p className="tut-entra mt-2 text-[11px] text-[var(--ink-3)]">Leyendo tu canal de YouTube…</p>
            )}
            {f >= 5 && (
              <p className="tut-logro mt-2 w-fit rounded-full bg-emerald-400/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                +6,600 seguidores desde tu último avance 🚀
              </p>
            )}
          </Pantalla>
        );
      },
    },
    {
      titulo: "3 · Reclama tus videos",
      dice: "Cuando un video tuyo llegue a 500, 1,000 o un millón de vistas, en tu página te sale el reto. Le picas a «Reclamar», pegas el enlace del video y, si quieres, una captura. ¡Insignia!",
      guion: [
        { en: 300, mano: [84, 22], dice: "Aquí le picas" },
        { en: 1200, clic: true },
        { en: 1800, mano: [60, 48], dice: "El enlace del video" },
        { en: 3500, mano: [52, 64], dice: "Captura (opcional)" },
        { en: 4200, clic: true },
        { en: 4900, mano: [22, 80], dice: "Reclamar" },
        { en: 5500, clic: true },
        { en: 5900, suena: "logro", dice: "" },
      ],
      pinta: (f) => (
        <Pantalla ruta="paginas">
          <div className="flex items-center gap-2 rounded-xl border border-dashed border-[var(--oro)]/40 bg-[var(--oro)]/[0.06] p-2">
            <Insignia tipo="VISTAS" umbral={1_000_000} red="TIKTOK" estado={f >= 7 ? "ganada" : "bloqueada"} tamano={44} />
            <div className="flex-1">
              <p className="text-[10px] text-[var(--ink-3)] uppercase">Tu siguiente reto</p>
              <p className="text-xs font-semibold">Un video con 1M de vistas</p>
            </div>
            <BotonSim pulsado={f === 1}>Reclamar</BotonSim>
          </div>
          {f >= 1 && f < 7 && (
            <div className="tut-entra mt-2 space-y-2">
              <div className="min-h-7 rounded-lg border border-white/10 bg-black/30 px-2 py-1.5 text-[11px]">
                <Tecleo texto="tiktok.com/@diegocabreramonetizacion/video/73…" activo={f >= 2} cada={35} />
              </div>
              <div className="flex h-12 items-center justify-center gap-2 rounded-lg border border-dashed border-white/15 text-[11px] text-[var(--ink-3)]">
                {f >= 4 ? (
                  <span className="tut-entra flex items-center gap-2 text-emerald-300">
                    <span className="grid h-9 w-7 place-items-center rounded bg-gradient-to-b from-fuchsia-500/60 to-sky-500/60 text-[10px]">▶</span> captura.png
                  </span>
                ) : (
                  <>
                    <ImagePlus className="h-4 w-4" /> Captura (opcional)
                  </>
                )}
              </div>
              <BotonSim pulsado={f === 6}>Reclamar insignia</BotonSim>
            </div>
          )}
          {f >= 7 && (
            <div className="tut-logro mt-3 flex flex-col items-center gap-1 text-center">
              <span className="tut-salta">
                <Insignia tipo="VISTAS" umbral={1_000_000} red="TIKTOK" tamano={70} />
              </span>
              <p className="text-sm font-bold text-[var(--oro-claro)]">¡Un video con 1M de vistas!</p>
              <p className="text-[10px] text-[var(--ink-3)]">Tu video sale en tu ficha para que los demás lo vean</p>
            </div>
          )}
        </Pantalla>
      ),
    },
    {
      titulo: "4 · Activa tu monetización",
      dice: "Tu primera gran meta es que tu contenido te pague. En «Monetización» anotas lo que ganaste cada mes, en dólares, y se desbloquean las insignias de dinero. Tus ingresos empiezan ocultos: tú decides si se ven.",
      enlace: { href: "/desafios/monetizacion", texto: "Ir a Monetización" },
      guion: [
        { en: 300, mano: [40, 34], dice: "Lo que ganaste este mes" },
        { en: 2000, mano: [84, 34], dice: "Guardar" },
        { en: 2700, clic: true, suena: "guardado", dice: "" },
        { en: 3100, suena: "logro" },
        { en: 4400, mano: [86, 88], dice: "Tú decides si se ve" },
        { en: 5100, clic: true },
      ],
      pinta: (f) => (
        <Pantalla ruta="monetizacion">
          <p className="text-[10px] text-[var(--ink-3)] uppercase">Diciembre · YouTube</p>
          <div className="mt-1 flex items-center gap-2">
            <div className="min-h-10 flex-1 rounded-lg border border-[var(--oro)]/50 bg-black/30 px-2 py-1.5 font-[family-name:var(--font-titulos)] text-lg tabular-nums">
              $<Tecleo texto="1,250" activo={f >= 0} cada={140} />
            </div>
            <BotonSim pulsado={f === 2}>Guardar</BotonSim>
          </div>
          {f >= 2 && (
            <div className="mt-3 flex items-center justify-center gap-2">
              <span className="tut-salta">
                <Insignia tipo="MONETIZACION" umbral={1} tamano={52} />
              </span>
              {[1, 100, 1000].map((u, i) => (
                <span key={u} className="tut-salta" style={{ animationDelay: `${0.25 + i * 0.2}s` }}>
                  <Insignia tipo="INGRESOS" umbral={u} tamano={42} />
                </span>
              ))}
            </div>
          )}
          {f >= 3 && <p className="tut-logro mt-2 text-center text-xs font-bold text-[var(--oro-claro)]">¡Monetización activada y 3 insignias de dinero!</p>}
          <div className="mt-3 flex items-center justify-between rounded-lg bg-white/[0.04] px-2 py-1.5 text-[11px]">
            <span className="flex items-center gap-1.5">
              <Lock className="h-3 w-3 text-[var(--oro)]" /> Mostrar cuánto gano
            </span>
            <span className={cn("relative h-4 w-7 rounded-full transition", f >= 5 ? "bg-[var(--oro)]" : "bg-white/15")}>
              <span className={cn("absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all", f >= 5 ? "left-3.5" : "left-0.5")} />
            </span>
          </div>
        </Pantalla>
      ),
    },
    {
      titulo: "5 · Sube de nivel y desbloquea ropa",
      dice: "Cada insignia suma puntos. Al subir de nivel desbloqueas prendas para tu personaje: la playera del Club en «Creador», una chaqueta con estela de fuego en «Constante», destellos en «Estrella», aura en «Titán»…",
      enlace: { href: "/desafios/personaje", texto: "Crear mi personaje" },
      guion: [
        { en: 400 },
        { en: 1500, suena: "nivel" },
        { en: 2600, suena: "desbloqueo" },
        { en: 3800, mano: [76, 62], dice: "¡Póntela!" },
        { en: 4500, clic: true },
      ],
      pinta: (f) => (
        <Pantalla ruta="personaje">
          <div className="flex items-center justify-between text-[11px]">
            <div key={f >= 1 ? "n5" : "n4"} className={f >= 1 ? "tut-logro" : undefined}>
              <ChipNivel numero={f >= 1 ? 5 : 4} nombre={f >= 1 ? "Constante" : "Creador"} />
            </div>
            <span className="tabular-nums text-[var(--ink-3)]">
              <Cuenta de={455} a={500} activo={f >= 0} /> pts
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-[var(--oro)] transition-all duration-1000" style={{ width: f >= 1 ? "6%" : f >= 0 ? "100%" : "86%" }} />
          </div>
          <div className="mt-2 flex items-end justify-center gap-4">
            <PersonajeSvg personaje={f >= 4 ? { ...PERSONAJE_DIEGO, ropa: "constante" } : PERSONAJE_DIEGO} tamano={96} animado={f >= 4 ? "camina" : "vivo"} />
            {f >= 2 && (
              <div className="tut-logro flex flex-col items-center rounded-xl border border-[var(--oro)]/40 bg-[var(--oro)]/10 p-2 text-center">
                <span className="text-[9px] font-bold tracking-wider text-[var(--oro)] uppercase">Desbloqueaste</span>
                <PersonajeSvg personaje={{ ...PERSONAJE_DIEGO, ropa: "constante" }} tamano={54} />
                <span className="text-[11px] font-semibold">Chaqueta Constante</span>
                <span className="text-[10px] text-[var(--oro-claro)]">✨ Estela de fuego</span>
              </div>
            )}
          </div>
        </Pantalla>
      ),
    },
    {
      titulo: "6 · La plaza",
      dice: "En la plaza están todos los creadores del Club. Agarra a alguien y lánzalo: rebota, se levanta y regresa caminando a su lugar. Pica las bancas, la fuente o las cámaras y verás qué pasa. Yo estoy en mi palco.",
      enlace: { href: "/desafios/plaza", texto: "Ir a la plaza" },
      guion: [
        { en: 300, mano: [30, 66], dice: "Agárralo…" },
        { en: 1100, mano: [64, 18], dice: "¡y lánzalo!", suena: "lanza" },
        { en: 1900, suena: "golpe", dice: "" },
        { en: 3600, mano: [80, 74], dice: "Pica la banca" },
        { en: 4300, clic: true, suena: "risas" },
      ],
      pinta: (f) => (
        <div className="tutorial-escena relative h-full min-h-[260px] overflow-hidden rounded-2xl">
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-b from-[#2a3157] to-[#1d2240]" />
          <div className={cn("absolute bottom-[16%] left-[22%]", f === 1 && "tut-lanzado", f >= 2 && "tut-regresa")}>
            <PersonajeSvg personaje={vecinos[0]} tamano={62} animado={f >= 2 ? "camina" : "vivo"} />
          </div>
          <div className={cn("absolute right-[8%] bottom-[12%]", f >= 4 && "grupo-toque")}>
            <div className="relative flex items-end gap-1 px-2">
              <svg viewBox="0 0 120 50" className="absolute -bottom-1 left-1/2 w-[150px] -translate-x-1/2" aria-hidden>
                <rect x="6" y="6" width="108" height="7" rx="3" fill="#8a5d37" />
                <rect x="2" y="22" width="116" height="8" rx="3" fill="#9a6a3f" />
                <path d="M12 30 L12 50 M108 30 L108 50" stroke="#3a3f5c" strokeWidth="4" />
              </svg>
              {[vecinos[1], vecinos[2]].map((p, i) => (
                <div key={i} className="plaza-movible rol-sentado relative">
                  <PersonajeSvg personaje={p} tamano={54} animado="vivo" retraso={-i} />
                </div>
              ))}
            </div>
            {f >= 4 && (
              <span className="plaza-toque-efecto absolute -top-6 left-1/2 text-xl" aria-hidden>
                😂
              </span>
            )}
          </div>
          <div className="absolute bottom-[4%] left-[3%] flex flex-col items-center">
            <span>👑</span>
            <PersonajeSvg personaje={PERSONAJE_DIEGO} tamano={48} animado="vivo" />
            <span className="rounded-full bg-[var(--oro)] px-1.5 text-[9px] font-bold text-[#1a1200]">Diego · Fundador</span>
          </div>
        </div>
      ),
    },
    {
      titulo: "7 · Échale ánimos a los demás",
      dice: "Entra a la ficha de cualquier creador y pica la flamita de «Echar ánimos». Puedes echarle una al día a cada quien, y todos ven cuántos ánimos le ha dado la comunidad.",
      enlace: { href: "/desafios/clasificacion", texto: "Ver la clasificación" },
      guion: [
        { en: 300, mano: [26, 66], dice: "Aquí le picas" },
        { en: 1200, clic: true, suena: "fuego" },
        { en: 2700, clic: true, suena: "fuego", dice: "¡Otra vez!" },
      ],
      pinta: (f) => (
        <Pantalla ruta="creador">
          <div className="flex items-center gap-3">
            <PersonajeSvg personaje={vecinos[2]} tamano={64} animado="vivo" />
            <div>
              <p className="font-bold">Creador del Club</p>
              <ChipNivel numero={3} nombre="Explorador" />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className={cn("boton-animo relative", f >= 1 && "boton-animo-hecho")}>
              <span key={f} className={cn("relative flex items-center gap-2", f >= 1 && "animo-estalla")}>
                <Flame className="animo-flama h-5 w-5" /> Echar ánimos
              </span>
              {f >= 1 && (
                <span key={`c${f}`} className="pointer-events-none absolute top-1/2 left-6" aria-hidden>
                  {[-60, -30, 0, 30, 60, -45, 45].map((a, i) => (
                    <span
                      key={i}
                      className="animo-chispa"
                      style={{ ["--x" as string]: `${Math.sin((a * Math.PI) / 180) * 50}px`, ["--y" as string]: `${-Math.cos((a * Math.PI) / 180) * 50}px` }}
                    >
                      {["🔥", "✨", "🧡"][i % 3]}
                    </span>
                  ))}
                </span>
              )}
            </span>
            <span className="animo-contador">
              <Flame className="h-4 w-4 text-orange-400" />
              <span key={f >= 1 ? 1 : 0} className="animo-cifra tabular-nums">
                {f >= 1 ? 128 : 127}
              </span>
              <span className="text-[var(--ink-3)]">ánimos</span>
            </span>
          </div>
          {f >= 2 && <p className="tut-entra mt-2 text-[11px] text-[var(--oro-claro)]">¡Ya le echaste ánimos hoy! Vuelve mañana por otra flamita.</p>}
        </Pantalla>
      ),
    },
    {
      titulo: "¡Listo, a crear!",
      dice: "Eso es todo. Empieza por dar de alta tu primera página. Si algún día quieres repasar, pulsa «Tutorial» arriba. ¡Nos vemos en la cima!",
      enlace: { href: "/desafios/paginas", texto: "Dar de alta mi página" },
      guion: [{ en: 300, suena: "aplauso" }],
      pinta: () => (
        <div className="tutorial-escena flex h-full min-h-[260px] flex-col items-center justify-center gap-2 rounded-2xl p-4 text-center">
          <span className="tut-salta text-5xl">🏁</span>
          <p className="font-[family-name:var(--font-titulos)] text-lg font-bold">Tu camino empieza hoy</p>
          <p className="text-xs text-[var(--ink-3)]">Cada video es un paso más.</p>
        </div>
      ),
    },
  ];
}

/** Un paso en marcha: su simulación, con la mano encima. */
function Simulacion({ paso }: { paso: Paso }) {
  const [vuelta, setVuelta] = useState(0);
  const fase = useGuion(paso.guion, vuelta);
  const termino = fase >= paso.guion.length - 1;
  return (
    <div key={vuelta} className="relative h-full">
      {paso.pinta(fase)}
      <Mano guion={paso.guion} fase={fase} />
      {termino && paso.guion.length > 2 && (
        <button
          type="button"
          onClick={() => setVuelta((v) => v + 1)}
          className="focus-ring absolute right-2 bottom-2 z-20 inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-black/80"
        >
          <RotateCcw className="h-3 w-3" /> Ver otra vez
        </button>
      )}
    </div>
  );
}

/** Se recuerda en el navegador si la persona silenció a Diego. */
const CLAVE_VOZ = "desafios:voz-tutorial";

/** El audio con la voz de Diego para un texto (lo genera `scripts/voz-tutorial.mts`). */
const vozDe = (texto: string) => {
  const e = (VOZ as { texto: string; archivo: string }[]).find((v) => v.texto === texto);
  return e ? `/desafios/voz/${e.archivo}` : null;
};

export function Tutorial() {
  const [abierto, setAbierto] = useState(false);
  const [i, setI] = useState(0);
  const [lista] = useState(pasos);
  const audio = useRef<HTMLAudioElement | null>(null);
  const [hablando, setHablando] = useState(false);
  const [conVoz, setConVoz] = useState(() => {
    try {
      return typeof window === "undefined" || localStorage.getItem(CLAVE_VOZ) !== "no";
    } catch {
      return true;
    }
  });
  // El navegador no deja sonar sin un toque: entonces se ofrece «Escuchar a Diego».
  const [bloqueado, setBloqueado] = useState(false);

  const callar = useCallback(() => {
    audio.current?.pause();
    audio.current = null;
    setHablando(false);
  }, []);

  const hablar = useCallback(
    (texto: string) => {
      callar();
      const src = vozDe(texto);
      if (!src || !conVoz || !sonidoActivo()) return;
      const a = new Audio(src);
      audio.current = a;
      a.onplaying = () => setHablando(true);
      a.onended = a.onpause = () => setHablando(false);
      a.play().then(
        () => setBloqueado(false),
        () => setBloqueado(true),
      );
    },
    [callar, conVoz],
  );

  // Diego dice cada paso al llegar a él (y se calla al cerrar).
  useEffect(() => {
    if (!abierto) return;
    const t = window.setTimeout(() => hablar(lista[i].dice), 250);
    return () => window.clearTimeout(t);
  }, [abierto, i, lista, hablar]);
  useEffect(() => () => audio.current?.pause(), []);

  function cambiarVoz() {
    const sig = !conVoz;
    setConVoz(sig);
    try {
      localStorage.setItem(CLAVE_VOZ, sig ? "si" : "no");
    } catch {}
    if (!sig) callar();
  }
  const hayVoz = !!vozDe(lista[i]?.dice ?? "");

  // La primera vez en este navegador, se abre solo (un instante después de cargar).
  useEffect(() => {
    let visto = true;
    try {
      visto = localStorage.getItem(CLAVE) === "visto";
    } catch {
      /* sin almacenamiento: no se insiste */
    }
    const t = visto ? 0 : window.setTimeout(() => setAbierto(true), 700);
    const abrir = () => {
      setI(0);
      setAbierto(true);
    };
    window.addEventListener(EVENTO, abrir);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener(EVENTO, abrir);
    };
  }, []);

  const cerrar = useCallback(() => {
    try {
      localStorage.setItem(CLAVE, "visto");
    } catch {
      /* nada */
    }
    audio.current?.pause();
    audio.current = null;
    setAbierto(false);
  }, []);

  const ir = useCallback(
    (n: number) => {
      if (n >= lista.length) return cerrar();
      sonar("pagina");
      setI(Math.max(0, n));
    },
    [lista.length, cerrar],
  );

  useEffect(() => {
    if (!abierto) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") cerrar();
      if (e.key === "ArrowRight") ir(i + 1);
      if (e.key === "ArrowLeft" && i > 0) ir(i - 1);
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [abierto, i, ir, cerrar]);

  if (!abierto) return null;
  const paso = lista[i];
  const ultimo = i === lista.length - 1;

  return (
    <div className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-black/65 p-3 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Cómo funciona Desafíos">
      <div className="des-panel animate-fade-in relative w-full max-w-3xl overflow-hidden rounded-[26px] p-4 sm:p-6">
        <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-[var(--oro)]/10 blur-3xl" />
        {hayVoz && (
          <button
            type="button"
            onClick={() => (bloqueado && conVoz ? hablar(paso.dice) : cambiarVoz())}
            className={cn(
              "focus-ring absolute top-3 right-32 z-10 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs transition hover:bg-white/5",
              bloqueado && conVoz ? "animate-pulse text-[var(--oro-claro)]" : "text-[var(--ink-3)] hover:text-white",
            )}
            aria-label={conVoz ? "Silenciar a Diego" : "Escuchar a Diego"}
          >
            {conVoz ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            {bloqueado && conVoz ? "Escuchar a Diego" : conVoz ? "Voz" : "Sin voz"}
          </button>
        )}
        <button
          type="button"
          onClick={cerrar}
          className="focus-ring absolute top-3 right-3 z-10 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-[var(--ink-3)] hover:bg-white/5 hover:text-white"
        >
          Omitir tutorial <X className="h-3.5 w-3.5" />
        </button>

        <p className="antetitulo flex items-center gap-1.5">
          <GraduationCap className="h-4 w-4" /> Cómo funciona · {i + 1} de {lista.length}
        </p>
        <h2 className="mt-1 pr-24 text-xl font-bold sm:text-2xl">{paso.titulo}</h2>

        <div className="mt-4 grid gap-4 md:grid-cols-[1fr_1.25fr]">
          {/* Diego, hablando */}
          <div className="flex items-end gap-3 md:flex-col md:items-center">
            <div key={i} className="tutorial-bocadillo relative order-2 flex-1 rounded-2xl bg-white p-3 text-sm leading-relaxed text-[#1a1530] shadow-lg md:order-1 md:w-full">
              {paso.dice}
              <span className="absolute -bottom-2 left-8 h-4 w-4 rotate-45 bg-white max-md:top-6 max-md:-left-2 max-md:bottom-auto" />
            </div>
            <div className={cn("rol-habla order-1 shrink-0 md:order-2", hablando && "tut-hablando")}>
              <PersonajeSvg personaje={PERSONAJE_DIEGO} tamano={112} animado="vivo" titulo="Diego, del Club de Monetización" className="max-md:w-[84px]" />
              <p className="-mt-1 text-center text-[11px] font-semibold text-[var(--oro-claro)]">
                {hablando ? (
                  <span className="tut-ondas inline-flex items-center gap-1">
                    Diego <i /><i /><i />
                  </span>
                ) : (
                  "Diego"
                )}
              </p>
            </div>
          </div>
          <div key={`i${i}`} className="tutorial-ilustracion min-h-[280px]">
            <Simulacion paso={paso} />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <div className="flex gap-1.5" aria-hidden>
            {lista.map((_, k) => (
              <button
                key={k}
                type="button"
                tabIndex={-1}
                onClick={() => ir(k)}
                className={cn("h-2 rounded-full transition-all", k === i ? "w-6 bg-[var(--oro)]" : "w-2 bg-white/20 hover:bg-white/40")}
              />
            ))}
          </div>
          <div className="ml-auto flex flex-wrap gap-2">
            {paso.enlace && (
              <Link href={paso.enlace.href} onClick={cerrar} className="btn-fantasma h-10 px-4 text-sm">
                {paso.enlace.texto}
              </Link>
            )}
            {i > 0 && (
              <button type="button" onClick={() => ir(i - 1)} className="btn-fantasma h-10 px-3 text-sm" aria-label="Paso anterior">
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <button type="button" onClick={() => ir(i + 1)} className="btn-oro h-10 px-5 text-sm">
              {ultimo ? (
                <>
                  <Check className="h-4 w-4" /> ¡A crear!
                </>
              ) : (
                <>
                  {i === 0 ? "Empezar" : "Siguiente"} <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** El botón para repetir el recorrido. */
export function BotonTutorial({ className }: { className?: string }) {
  return (
    <button
      type="button"
      title="¿Cómo funciona? Volver a ver el tutorial"
      onClick={() => {
        sonar("pop");
        abrirTutorial();
      }}
      className={cn(
        "focus-ring inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--oro)]/40 bg-[var(--oro)]/10 px-3 py-1.5 text-xs font-semibold text-[var(--oro-claro)] transition hover:bg-[var(--oro)]/20",
        className,
      )}
    >
      <GraduationCap className="h-3.5 w-3.5" /> Tutorial
    </button>
  );
}
