"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, GraduationCap, Hand, ImagePlus, Lock, Plus, TrendingUp, X } from "lucide-react";
import type { RedSocial } from "@prisma/client";
import { PERSONAJE_DIEGO, personajeAlAzar } from "@/lib/personaje";
import { NIVEL_PLAYERA_CLUB } from "@/lib/personaje";
import { nombreNivel } from "@/lib/desafios";
import { sonar } from "@/lib/sonidos";
import { cn } from "@/lib/utils";
import { PersonajeSvg } from "./personaje";
import { RedIcon } from "./red-icon";
import { Insignia } from "./insignia";

/**
 * El recorrido de bienvenida: Diego (su personaje, con la playera del Club) enseña cómo se
 * usa Desafíos, paso a paso. Sale solo la primera vez que alguien entra en este navegador;
 * se puede omitir, y se repite cuando se quiera con el botón «Tutorial» de la barra (`abrirTutorial`).
 *
 * Las páginas que enseña son las de Diego de verdad, como ejemplo de cómo se ven dadas de
 * alta; no se muestran cifras suyas.
 */

const CLAVE = "desafios:tutorial";
const EVENTO = "desafios:tutorial-abrir";

/** Abre el recorrido desde cualquier botón. */
export function abrirTutorial() {
  window.dispatchEvent(new Event(EVENTO));
}

/** Las páginas de Diego, de ejemplo. Varias de Facebook: así se ve que se puede. */
const PAGINAS_DIEGO: { red: RedSocial; nombre: string; url: string }[] = [
  { red: "YOUTUBE", nombre: "@diegocabrera22", url: "https://www.youtube.com/@diegocabrera22/videos" },
  { red: "TIKTOK", nombre: "@diegocabreramonetizacion", url: "https://www.tiktok.com/@diegocabreramonetizacion" },
  { red: "INSTAGRAM", nombre: "@diegocabrera22___", url: "https://www.instagram.com/diegocabrera22___/" },
  { red: "FACEBOOK", nombre: "Diego Cabrera Clips", url: "https://www.facebook.com/diegocabreraclips" },
  { red: "FACEBOOK", nombre: "Página de Facebook 2", url: "https://www.facebook.com/profile.php?id=61596627073801" },
  { red: "FACEBOOK", nombre: "Página de Facebook 3", url: "https://www.facebook.com/profile.php?id=61597266051346" },
  { red: "FACEBOOK", nombre: "Señales Divinas", url: "https://www.facebook.com/search/top?q=se%C3%B1ales%20divinas" },
];

/** Un cuadro de ejemplo, con su etiqueta para que no se confunda con lo de verdad. */
function Maqueta({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("relative rounded-2xl border border-[var(--linea)] bg-[#0b1230]/80 p-3", className)}>
      <span className="absolute -top-2 right-3 rounded-full bg-sky-500/20 px-2 py-0.5 text-[9px] font-bold tracking-wider text-sky-200 uppercase ring-1 ring-sky-400/30">
        Ejemplo
      </span>
      {children}
    </div>
  );
}

/** Un número que se escribe solo, como si alguien lo tecleara. */
function Tecleo({ texto }: { texto: string }) {
  const [n, setN] = useState(0);
  // Cada paso monta su ilustración de nuevo (lleva `key`), así que empieza desde cero.
  useEffect(() => {
    const t = window.setInterval(() => setN((x) => (x >= texto.length ? x : x + 1)), 160);
    return () => window.clearInterval(t);
  }, [texto]);
  return (
    <span>
      {texto.slice(0, n)}
      <span className="tutorial-cursor">|</span>
    </span>
  );
}

type Paso = { titulo: string; dice: string; ilustracion: ReactNode; enlace?: { href: string; texto: string } };

function pasos(): Paso[] {
  const vecinos = [personajeAlAzar("tut-a"), personajeAlAzar("tut-b"), personajeAlAzar("tut-c")];
  return [
    {
      titulo: "¡Bienvenido a Desafíos!",
      dice: "¡Hola! Soy Diego, del Club de Monetización. Te enseño en un minuto cómo funciona esto: das de alta tus páginas, ganas insignias, subes de nivel y compites con los demás creadores.",
      ilustracion: (
        <div className="tutorial-escena flex h-full items-end justify-center gap-2 rounded-2xl px-4 pt-6 pb-3">
          {vecinos.map((p, i) => (
            <div key={i} className={i === 1 ? "rol-baila" : "rol-habla"}>
              <PersonajeSvg personaje={p} tamano={i === 1 ? 92 : 78} animado="vivo" retraso={-i} />
            </div>
          ))}
        </div>
      ),
    },
    {
      titulo: "1 · Da de alta tus páginas",
      dice: "Primero, en «Mis páginas», agrega tus redes: pega el enlace y listo. Mira, estas son las mías. ¿Tienes más de una cuenta de la misma red? Agrégalas todas: yo tengo varias de Facebook.",
      enlace: { href: "/desafios/paginas", texto: "Ir a Mis páginas" },
      ilustracion: (
        <Maqueta className="h-full">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-semibold text-[var(--ink-2)]">Las páginas de Diego</p>
            <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--oro)] px-2 py-1 text-[10px] font-bold text-[#1a1200]">
              <Plus className="h-3 w-3" /> Agregar página
            </span>
          </div>
          <ul className="space-y-1.5">
            {PAGINAS_DIEGO.map((p, i) => (
              <li key={p.url} className="tutorial-entra flex items-center gap-2 rounded-lg bg-white/[0.04] px-2 py-1.5" style={{ animationDelay: `${i * 0.12}s` }}>
                <RedIcon red={p.red} className="h-5 w-5 shrink-0" />
                <a href={p.url} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate text-xs text-[var(--ink-1)] hover:text-[var(--oro-claro)]">
                  {p.nombre}
                </a>
                {p.red === "FACEBOOK" && i > 3 && <span className="rounded bg-white/5 px-1.5 text-[9px] text-[var(--ink-3)]">otra de Facebook</span>}
              </li>
            ))}
          </ul>
        </Maqueta>
      ),
    },
    {
      titulo: "2 · Anota cómo creces",
      dice: "Cada vez que crezcas, pulsa «Anotar avance» y escribe tus seguidores de hoy. Las insignias de seguidores se ganan solas al llegar a cada escalón, con su sonido de logro.",
      ilustracion: (
        <Maqueta className="flex h-full flex-col justify-center gap-3">
          <div className="flex items-center gap-2">
            <RedIcon red="TIKTOK" className="h-6 w-6" />
            <span className="text-sm font-semibold">@diegocabreramonetizacion</span>
          </div>
          <label className="text-[11px] text-[var(--ink-3)]">¿Cuántos seguidores tienes hoy?</label>
          <div className="rounded-lg border border-[var(--oro)]/50 bg-black/30 px-3 py-2 font-[family-name:var(--font-titulos)] text-lg tabular-nums">
            <Tecleo texto="1.000" />
          </div>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-[var(--oro)] px-3 py-1.5 text-xs font-bold text-[#1a1200]">
            <TrendingUp className="h-3.5 w-3.5" /> Guardar avance
          </span>
          <div className="tutorial-entra flex items-center gap-2 rounded-xl bg-[var(--oro)]/10 p-2" style={{ animationDelay: "1.2s" }}>
            <Insignia tipo="SEGUIDORES" umbral={1000} red="TIKTOK" tamano={40} />
            <p className="text-xs text-[var(--oro-claro)]">¡Insignia desbloqueada! 1K en TikTok</p>
          </div>
        </Maqueta>
      ),
    },
    {
      titulo: "3 · Reclama tus videos",
      dice: "¿Un video llegó a 500, 1.000 o más vistas? Ahí mismo, en tu página, sale el siguiente reto: pega el enlace del video y, si quieres, una captura. Los demás podrán ver tu video en tu ficha.",
      ilustracion: (
        <Maqueta className="flex h-full flex-col justify-center gap-3">
          <div className="flex items-center gap-3">
            <Insignia tipo="VISTAS" umbral={500} red="YOUTUBE" formato="VERTICAL" tamano={52} />
            <div>
              <p className="text-sm font-semibold">Un video de 500 vistas · Short</p>
              <p className="text-[11px] text-[var(--ink-3)]">en @diegocabrera22</p>
            </div>
          </div>
          <div className="rounded-lg border border-[var(--linea)] bg-black/30 px-3 py-2 text-xs text-[var(--ink-2)]">
            <Tecleo texto="youtube.com/shorts/…" />
          </div>
          <div className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-[var(--flotante-borde)] py-3 text-xs text-[var(--ink-3)]">
            <ImagePlus className="h-4 w-4" /> Captura (opcional)
          </div>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-[var(--oro)] px-3 py-1.5 text-xs font-bold text-[#1a1200]">Reclamar insignia</span>
        </Maqueta>
      ),
    },
    {
      titulo: "4 · Activa tu monetización",
      dice: "Tu primera gran meta es que tu contenido empiece a pagarte. Cuando lo logres, márcalo en «Monetización» y anota lo que ganas cada mes, en dólares. Tus ingresos empiezan ocultos: tú decides si los demás los ven.",
      enlace: { href: "/desafios/monetizacion", texto: "Ir a Monetización" },
      ilustracion: (
        <Maqueta className="flex h-full flex-col items-center justify-center gap-3 text-center">
          <Insignia tipo="MONETIZACION" umbral={1} tamano={76} />
          <p className="font-semibold">Monetización activada</p>
          <div className="flex gap-2">
            {[1, 100, 1000].map((u) => (
              <Insignia key={u} tipo="INGRESOS" umbral={u} tamano={44} estado={u === 1 ? "ganada" : "bloqueada"} />
            ))}
          </div>
          <p className="flex items-center gap-1 text-[11px] text-[var(--ink-3)]">
            <Lock className="h-3 w-3" /> Ingresos privados hasta que tú quieras
          </p>
        </Maqueta>
      ),
    },
    {
      titulo: "5 · Sube de nivel",
      dice: `Cada insignia suma puntos y subes de nivel. Tu portada cambia contigo: empiezas con el celular en un tripié y terminas en un escenario. Y al llegar a «${nombreNivel(NIVEL_PLAYERA_CLUB)}» desbloqueas la playera del Club, como la mía.`,
      enlace: { href: "/desafios/personaje", texto: "Crear mi personaje" },
      ilustracion: (
        <Maqueta className="flex h-full flex-col justify-center gap-2">
          {[
            ["Semilla · Brote", "📱", "Celular en un tripié"],
            ["Explorador", "📚", "Estudiando y aplicando"],
            ["Creador", "🎥", "Su primer equipo · ¡playera del Club!"],
            ["Constante · Influyente", "💡", "Armando su estudio"],
            ["Estrella · Referente", "🏆", "Estudio y placa"],
            ["Titán", "🎬", "Con su equipo"],
            ["Leyenda", "🎤", "En el escenario"],
          ].map(([n, e, t], i) => (
            <div key={n} className="tutorial-entra flex items-center gap-2 rounded-lg bg-white/[0.04] px-2 py-1" style={{ animationDelay: `${i * 0.1}s` }}>
              <span className="text-base">{e}</span>
              <span className="text-xs font-semibold text-[var(--oro-claro)]">{n}</span>
              <span className="truncate text-[11px] text-[var(--ink-3)]">{t}</span>
            </div>
          ))}
        </Maqueta>
      ),
    },
    {
      titulo: "6 · La plaza",
      dice: "En la plaza están todos los creadores del Club, charlando, grabando y tomándose fotos. Toca a alguien para ver su ficha… ¡o agárralo y lánzalo! Hay una plaza por cada red, con sus tiendas.",
      enlace: { href: "/desafios/plaza", texto: "Ir a la plaza" },
      ilustracion: (
        <div className="tutorial-escena relative flex h-full items-end justify-center gap-6 overflow-hidden rounded-2xl px-4 pb-3">
          <div className="tutorial-vuela">
            <PersonajeSvg personaje={vecinos[0]} tamano={70} animado="vivo" />
          </div>
          <div className="rol-habla">
            <PersonajeSvg personaje={{ ...vecinos[2], mano: "camara" }} tamano={84} animado="vivo" />
          </div>
          <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-[11px] text-white">
            <Hand className="h-3.5 w-3.5 text-[var(--oro)]" /> Arrastra y suelta
          </span>
        </div>
      ),
    },
    {
      titulo: "7 · Compite, a tu manera",
      dice: "En la clasificación ves quién va arriba por puntos, audiencia y crecimiento. Tú decides si sales en la tabla y si se ven tus cifras; tus insignias se ven siempre.",
      enlace: { href: "/desafios/clasificacion", texto: "Ver la clasificación" },
      ilustracion: (
        <Maqueta className="flex h-full flex-col justify-center gap-1.5">
          {vecinos.map((p, i) => (
            <div key={i} className="tutorial-entra flex items-center gap-2 rounded-lg bg-white/[0.04] px-2 py-1.5" style={{ animationDelay: `${i * 0.15}s` }}>
              <span className="w-5 text-center font-bold text-[var(--oro-claro)]">{i + 1}</span>
              <PersonajeSvg personaje={p} tamano={30} soloCara />
              <span className="flex-1 text-xs">Creador {i + 1}</span>
              <span className="text-xs tabular-nums text-[var(--ink-3)]">{[820, 610, 455][i]} pts</span>
            </div>
          ))}
        </Maqueta>
      ),
    },
    {
      titulo: "¡Listo, a crear!",
      dice: "Eso es todo. Empieza por dar de alta tu primera página. Si algún día quieres repasar, pulsa «Tutorial» arriba, junto a las secciones. ¡Nos vemos en la cima!",
      enlace: { href: "/desafios/paginas", texto: "Dar de alta mi página" },
      ilustracion: (
        <div className="tutorial-escena flex h-full flex-col items-center justify-center gap-2 rounded-2xl p-4 text-center">
          <span className="text-5xl">🏁</span>
          <p className="font-[family-name:var(--font-titulos)] text-lg font-bold">Tu camino empieza hoy</p>
          <p className="text-xs text-[var(--ink-3)]">Cada video es un paso más.</p>
        </div>
      ),
    },
  ];
}

export function Tutorial() {
  const [abierto, setAbierto] = useState(false);
  const [i, setI] = useState(0);
  const [lista] = useState(pasos);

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
    setAbierto(false);
  }, []);

  const ir = useCallback(
    (n: number) => {
      if (n >= lista.length) {
        sonar("aplauso");
        return cerrar();
      }
      sonar(n === lista.length - 1 ? "logro" : "pagina");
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
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/65 p-3 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Cómo funciona Desafíos">
      <div className="des-panel animate-fade-in relative w-full max-w-3xl overflow-hidden rounded-[26px] p-4 sm:p-6">
        <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-[var(--oro)]/10 blur-3xl" />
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

        <div className="mt-4 grid gap-4 md:grid-cols-[1fr_1.1fr]">
          {/* Diego, hablando */}
          <div className="flex items-end gap-3 md:flex-col md:items-center">
            <div key={i} className="tutorial-bocadillo relative order-2 flex-1 rounded-2xl bg-white p-3 text-sm leading-relaxed text-[#1a1530] shadow-lg md:order-1 md:w-full">
              {paso.dice}
              <span className="absolute -bottom-2 left-8 h-4 w-4 rotate-45 bg-white max-md:top-6 max-md:-left-2 max-md:bottom-auto" />
            </div>
            <div className="rol-habla order-1 shrink-0 md:order-2">
              <PersonajeSvg personaje={PERSONAJE_DIEGO} tamano={112} animado="vivo" titulo="Diego, del Club de Monetización" className="max-md:w-[84px]" />
              <p className="-mt-1 text-center text-[11px] font-semibold text-[var(--oro-claro)]">Diego</p>
            </div>
          </div>
          <div key={`i${i}`} className="tutorial-ilustracion min-h-[260px]">
            {paso.ilustracion}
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
