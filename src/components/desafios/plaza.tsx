"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, EyeOff, Search, Shirt, Trophy, Users, X } from "lucide-react";
import type { FilaTabla } from "@/lib/desafios-data";
import { RED_INFO, abreviar, entero } from "@/lib/desafios";
import { azarCon } from "@/lib/personaje";
import { ChipDemo } from "./chip-demo";
import { ChipNivel } from "./chip-nivel";
import { Insignia } from "./insignia";
import { PersonajeSvg } from "./personaje";
import { RedIcon } from "./red-icon";
import { cn } from "@/lib/utils";

const ALTO_FILA = 150;
const ARRIBA = 190;   // donde empieza el suelo de la plaza, bajo la fuente

type Sitio = { fila: FilaTabla; x: number; y: number; paseo: number; retraso: number; giro: boolean };

/**
 * Reparte a la gente por la plaza. Cada quien tiene siempre el mismo sitio (sale de su id),
 * en filas escalonadas para que no se tapen, con un poco de desorden para que parezca gente.
 */
function repartir(filas: FilaTabla[], ancho: number): { sitios: Sitio[]; alto: number } {
  const columnas = Math.max(2, Math.min(Math.floor(ancho / 150), Math.ceil(Math.sqrt(filas.length * 2))));
  const orden = [...filas].sort((a, b) => azarCon(a.id)() - azarCon(b.id)());
  const sitios = orden.map((fila, i) => {
    const r = azarCon(fila.id);
    const f = Math.floor(i / columnas);
    const c = i % columnas;
    // Las filas van escalonadas (un cuarto de hueco a un lado y al otro) para no taparse.
    const desfase = f % 2 === 1 ? 0.25 : -0.25;
    const enFila = Math.min(columnas, orden.length - f * columnas);
    // La última fila, si va corta, se centra.
    const margen = (columnas - enFila) / 2;
    const x = ((c + margen + 0.5 + desfase + (r() - 0.5) * 0.3) / columnas) * 100;
    const y = ARRIBA + f * ALTO_FILA + (r() - 0.5) * 30;
    return { fila, x: Math.max(6, Math.min(94, x)), y, paseo: 7 + r() * 8, retraso: -r() * 10, giro: r() > 0.5 };
  });
  const filasUsadas = Math.ceil(orden.length / columnas);
  return { sitios, alto: ARRIBA + filasUsadas * ALTO_FILA + 30 };
}

function Fuente() {
  return (
    <svg viewBox="0 0 220 130" className="absolute top-6 left-1/2 w-[220px] -translate-x-1/2" aria-hidden>
      <ellipse cx="110" cy="112" rx="104" ry="16" fill="rgba(0,0,0,0.35)" />
      <path d="M10 92 Q10 80 110 80 Q210 80 210 92 L206 108 Q110 122 14 108Z" fill="#2c3352" />
      <ellipse cx="110" cy="90" rx="96" ry="12" fill="#3d6fd9" opacity="0.55" />
      <ellipse cx="110" cy="90" rx="96" ry="12" fill="none" stroke="#e2b13c" strokeWidth="3" />
      <rect x="100" y="40" width="20" height="50" rx="4" fill="#353d61" />
      <ellipse cx="110" cy="42" rx="34" ry="7" fill="#353d61" />
      <ellipse cx="110" cy="40" rx="30" ry="5" fill="#5f8df0" opacity="0.7" />
      <g className="plaza-agua">
        <path d="M110 34 Q96 8 80 38" stroke="#9cc0ff" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M110 34 Q124 8 140 38" stroke="#9cc0ff" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M110 34 L110 14" stroke="#cfe0ff" strokeWidth="3" strokeLinecap="round" />
      </g>
      <text x="110" y="104" textAnchor="middle" fontSize="8" fontWeight="700" fill="#e2b13c" letterSpacing="2">
        CLUB
      </text>
    </svg>
  );
}

function Arbol({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 80 110" className={cn("absolute w-[70px]", className)} aria-hidden>
      <ellipse cx="40" cy="104" rx="26" ry="5" fill="rgba(0,0,0,0.3)" />
      <rect x="35" y="66" width="10" height="38" rx="3" fill="#5b3b28" />
      <circle cx="40" cy="44" r="30" fill="#1f6b52" />
      <circle cx="28" cy="36" r="16" fill="#2a8a68" />
      <circle cx="52" cy="50" r="14" fill="#25795d" />
    </svg>
  );
}

function Farola({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 30 120" className={cn("absolute w-[24px]", className)} aria-hidden>
      <circle cx="15" cy="14" r="14" fill="#f2c14e" opacity="0.18" className="plaza-luz" />
      <rect x="13" y="18" width="4" height="98" fill="#2c3352" />
      <rect x="8" y="8" width="14" height="14" rx="4" fill="#f2c14e" />
      <rect x="9" y="114" width="12" height="5" rx="2" fill="#2c3352" />
    </svg>
  );
}

/** La ficha corta que se abre al pulsar a alguien en la plaza. */
function Ficha({ fila, mio, base, cerrar }: { fila: FilaTabla; mio: boolean; base: string; cerrar: () => void }) {
  return (
    <aside
      role="dialog"
      aria-modal="true"
      aria-label={`Ficha de ${fila.nombre}`}
      className="glass-panel animate-fade-in fixed inset-x-3 bottom-3 z-50 max-h-[80vh] overflow-y-auto rounded-3xl p-5 shadow-2xl sm:inset-x-auto sm:top-20 sm:right-4 sm:bottom-auto sm:w-[360px]"
    >
      <button
        onClick={cerrar}
        className="focus-ring absolute top-3 right-3 rounded-lg p-1.5 text-[var(--ink-3)] hover:bg-white/5 hover:text-white"
        aria-label="Cerrar"
      >
        <X className="h-4 w-4" />
      </button>

      <div className="flex items-end gap-4">
        <div className="plaza-cielo -mb-1 rounded-2xl px-2 pt-2">
          <PersonajeSvg personaje={fila.personaje} tamano={92} />
        </div>
        <div className="min-w-0 pb-1">
          <p className="truncate font-[family-name:var(--font-titulos)] text-xl font-bold">{fila.nombre}</p>
          {fila.nicho && <p className="text-sm text-[var(--oro-claro)]">{fila.nicho}</p>}
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <ChipNivel numero={fila.nivel.numero} nombre={fila.nivel.nombre} />
            {fila.esDemo && <ChipDemo />}
            {mio && <span className="chip chip-oro">Eres tú</span>}
          </div>
        </div>
      </div>

      {fila.bio && <p className="mt-4 text-sm text-[var(--ink-2)]">{fila.bio}</p>}

      <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-white/[0.04] p-2">
          <dt className="text-[10px] text-[var(--ink-3)] uppercase">Puntos</dt>
          <dd className="font-[family-name:var(--font-titulos)] text-lg font-bold tabular-nums">{entero(fila.puntos)}</dd>
        </div>
        <div className="rounded-xl bg-white/[0.04] p-2">
          <dt className="text-[10px] text-[var(--ink-3)] uppercase">Insignias</dt>
          <dd className="font-[family-name:var(--font-titulos)] text-lg font-bold tabular-nums">{fila.insignias}</dd>
        </div>
        <div className="rounded-xl bg-white/[0.04] p-2">
          <dt className="text-[10px] text-[var(--ink-3)] uppercase">Audiencia</dt>
          <dd className="font-[family-name:var(--font-titulos)] text-lg font-bold tabular-nums">
            {fila.audiencia === null ? <EyeOff className="mx-auto mt-1 h-4 w-4 text-[var(--ink-3)]" aria-label="Privada" /> : abreviar(fila.audiencia)}
          </dd>
        </div>
      </dl>

      {fila.seguidoresOcultos ? (
        <p className="mt-3 flex items-center gap-2 text-xs text-[var(--ink-3)]">
          <EyeOff className="h-3.5 w-3.5" /> Prefiere no mostrar sus cifras de seguidores.
        </p>
      ) : (
        fila.redes.length > 0 && (
          <ul className="mt-3 space-y-1.5">
            {fila.redes.map(({ red, seguidores }) => (
              <li key={red} className="flex items-center gap-2 text-sm">
                <RedIcon red={red} className="h-5 w-5" />
                <span className="flex-1 text-[var(--ink-2)]">{RED_INFO[red].nombre}</span>
                <span className="font-semibold tabular-nums">{abreviar(seguidores)}</span>
              </li>
            ))}
          </ul>
        )
      )}

      {fila.destacadas.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-xs font-semibold tracking-wide text-[var(--ink-3)] uppercase">Sus mejores insignias</p>
          <div className="flex gap-2">
            {fila.destacadas.map((d) => (
              <Insignia key={`${d.tipo}${d.red}${d.umbral}${d.formato}`} tipo={d.tipo} umbral={d.umbral} red={d.red} formato={d.formato} tamano={52} />
            ))}
          </div>
        </div>
      )}

      <div className="mt-5 flex flex-col gap-2">
        <Link href={`${base}/creador/${fila.id}`} className="btn-oro h-10">
          Ver su ficha completa <ArrowRight className="h-4 w-4" />
        </Link>
        {mio && (
          <Link href={`${base}/personaje`} className="btn-fantasma h-9 text-sm">
            <Shirt className="h-4 w-4" /> Cambiar mi personaje
          </Link>
        )}
      </div>
    </aside>
  );
}

/**
 * La plaza: todos los creadores que salen en la tabla, cada uno con su muñeco, paseando.
 * Al pulsar a alguien se abre su ficha corta. Lo que cada quien ocultó ya viene quitado
 * del servidor (`filasDeLaTabla`), así que aquí no hay nada que esconder.
 */
export function PlazaVista({
  habitantes,
  mioId,
  base = "/desafios",
  puedeEditar = false,
}: {
  habitantes: FilaTabla[];
  mioId: string | null;
  base?: string;
  puedeEditar?: boolean;
}) {
  const [elegido, setElegido] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const [ancho, setAncho] = useState(1000);

  useEffect(() => {
    const medir = () => setAncho(Math.min(window.innerWidth, 1150));
    medir();
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, []);

  useEffect(() => {
    if (!elegido) return;
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setElegido(null);
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [elegido]);

  const { sitios, alto } = useMemo(() => repartir(habitantes, ancho), [habitantes, ancho]);
  const filtro = busca.trim().toLowerCase();
  const coincide = (f: FilaTabla) =>
    !filtro || f.nombre.toLowerCase().includes(filtro) || (f.nicho ?? "").toLowerCase().includes(filtro);
  const fila = habitantes.find((h) => h.id === elegido) ?? null;
  const lider = [...habitantes].sort((a, b) => b.puntos - a.puntos)[0];

  return (
    <div className="animate-fade-in space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="antetitulo">La plaza</p>
          <h1 className="text-3xl font-bold">Todos los creadores del Club</h1>
          <p className="mt-1 text-sm text-[var(--ink-2)]">
            Pulsa a cualquiera para ver su nivel, sus páginas y sus insignias.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip">
            <Users className="h-3.5 w-3.5" /> {habitantes.length} {habitantes.length === 1 ? "creador" : "creadores"}
          </span>
          {puedeEditar && (
            <Link href={`${base}/personaje`} className="btn-oro h-9 px-4 text-sm">
              <Shirt className="h-4 w-4" /> {mioId ? "Mi personaje" : "Crear mi personaje"}
            </Link>
          )}
        </div>
      </header>

      <label className="flex max-w-sm items-center gap-2 rounded-xl border border-[var(--linea)] bg-white/[0.03] px-3 py-2 text-sm focus-within:border-[var(--oro)]/60">
        <Search className="h-4 w-4 text-[var(--ink-3)]" />
        <input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por nombre o nicho"
          className="w-full bg-transparent outline-none placeholder:text-[var(--ink-3)]"
        />
      </label>

      {habitantes.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center text-[var(--ink-2)]">
          La plaza está vacía todavía. {puedeEditar && "Crea tu perfil y sé la primera persona en llegar."}
        </div>
      ) : (
        /* `isolate`: el zIndex de cada persona (su profundidad) se queda dentro de la escena y
           no pasa por encima de la ficha que se abre. */
        <div className="plaza-escena relative isolate overflow-hidden rounded-3xl border border-[var(--linea)]" style={{ height: alto }}>
          <div className="plaza-suelo absolute inset-x-0 bottom-0" style={{ top: 120 }} />
          <Fuente />
          <Arbol className="top-[70px] left-[3%]" />
          <Arbol className="top-[80px] right-[4%]" />
          <Farola className="top-[60px] left-[22%]" />
          <Farola className="top-[60px] right-[22%]" />

          {lider && lider.puntos > 0 && (
            <p className="absolute top-4 left-4 z-10 hidden items-center gap-1.5 rounded-full bg-black/40 px-3 py-1 text-xs text-[var(--oro-claro)] backdrop-blur sm:flex">
              <Trophy className="h-3.5 w-3.5" /> Va en cabeza: {lider.nombre}
            </p>
          )}

          {sitios.map(({ fila: f, x, y, paseo, retraso, giro }) => {
            const mio = f.id === mioId;
            const visible = coincide(f);
            return (
              <button
                key={f.id}
                onClick={() => setElegido(f.id)}
                className={cn(
                  "plaza-persona focus-ring group absolute flex -translate-x-1/2 flex-col items-center rounded-2xl transition-opacity",
                  !visible && "pointer-events-none opacity-15",
                  elegido === f.id && "plaza-elegida",
                )}
                style={{ left: `${x}%`, top: y, zIndex: Math.round(y) }}
                aria-label={`Ver a ${f.nombre}, nivel ${f.nivel.numero}`}
              >
                <span
                  className="plaza-paseo block"
                  style={{ animationDuration: `${paseo}s`, animationDelay: `${retraso}s`, animationDirection: giro ? "reverse" : "normal" }}
                >
                  <span className="plaza-respira block transition-transform duration-200 group-hover:-translate-y-2 group-hover:scale-105">
                    <PersonajeSvg personaje={f.personaje} tamano={88} />
                  </span>
                </span>
                <span
                  className={cn(
                    "mt-0.5 max-w-[130px] truncate rounded-full px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur",
                    mio ? "bg-[var(--oro)] text-[#1a1200]" : "bg-black/45 text-white",
                  )}
                >
                  {mio ? "Tú" : f.nombre}
                  <span className={cn("ml-1 font-normal", mio ? "text-[#1a1200]/70" : "text-[var(--oro-claro)]")}>
                    · {f.nivel.numero}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {fila && (
        <>
          <button className="fixed inset-0 z-40 bg-black/30 sm:bg-transparent" aria-label="Cerrar la ficha" onClick={() => setElegido(null)} />
          <Ficha fila={fila} mio={fila.id === mioId} base={base} cerrar={() => setElegido(null)} />
        </>
      )}
    </div>
  );
}
