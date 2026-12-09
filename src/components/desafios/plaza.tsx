"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Crown, EyeOff, Search, Shirt, Shuffle, Users, X } from "lucide-react";
import type { RedSocial } from "@prisma/client";
import type { FilaTabla } from "@/lib/desafios-data";
import { RED_INFO, abreviar, entero } from "@/lib/desafios";
import { azarCon } from "@/lib/personaje";
import { ZONAS, semillaNueva, type Plaza, type Zona } from "@/lib/plaza";
import { CabeceraSeccion } from "./cabecera-seccion";
import { ChipDemo } from "./chip-demo";
import { ChipNivel } from "./chip-nivel";
import { Insignia } from "./insignia";
import { PersonajeSvg } from "./personaje";
import { RedIcon } from "./red-icon";
import { cn } from "@/lib/utils";

const ALTO_FILA = 150;
/** Donde empieza la gente: debajo del escenario VIP */
const ARRIBA = 280;

/** El color de cada plaza: tiñe el suelo, el escenario y las pestañas. */
const TONO: Record<Zona, string> = {
  central: "#e2b13c",
  youtube: "#ef4444",
  tiktok: "#22d3ee",
  instagram: "#ec4899",
  facebook: "#3b82f6",
};

type Sitio = { fila: FilaTabla; x: number; y: number; paseo: number; retraso: number; giro: boolean; paso: number };

/**
 * Reparte a la gente por la plaza. Cada quien tiene siempre el mismo sitio dentro de la
 * muestra (sale de su id), en filas escalonadas para que no se tapen, con un poco de
 * desorden para que parezca gente.
 */
function repartir(filas: FilaTabla[], ancho: number): { sitios: Sitio[]; alto: number } {
  const columnas = Math.max(2, Math.min(Math.floor(ancho / 130), Math.ceil(Math.sqrt(filas.length * 2.2))));
  const borde = Math.max(6, Math.min(18, (58 / ancho) * 100));
  const sitios = filas.map((fila, i) => {
    const r = azarCon(fila.id);
    const f = Math.floor(i / columnas);
    const c = i % columnas;
    // Las filas van escalonadas (un cuarto de hueco a un lado y al otro) para no taparse.
    const desfase = f % 2 === 1 ? 0.25 : -0.25;
    const enFila = Math.min(columnas, filas.length - f * columnas);
    // La última fila, si va corta, se centra.
    const margen = (columnas - enFila) / 2;
    const x = ((c + margen + 0.5 + desfase + (r() - 0.5) * 0.3) / columnas) * 100;
    const y = ARRIBA + f * ALTO_FILA + (r() - 0.5) * 30;
    return {
      fila,
      // Que la etiqueta con el nombre (≈ 55 px a cada lado) no se salga de la escena
      x: Math.max(borde, Math.min(100 - borde, x)),
      y,
      paseo: 10 + r() * 8,
      retraso: -r() * 10,
      giro: r() > 0.5,
      paso: -r() * 1.1,
    };
  });
  const filasUsadas = Math.max(1, Math.ceil(filas.length / columnas));
  return { sitios, alto: ARRIBA + filasUsadas * ALTO_FILA + 30 };
}

/** El escenario de la zona VIP: una tarima con cordón, arriba de la plaza. */
function Escenario({ tono }: { tono: string }) {
  return (
    <svg viewBox="0 0 640 200" preserveAspectRatio="none" className="absolute top-[56px] left-1/2 h-[200px] w-[min(92%,680px)] -translate-x-1/2" aria-hidden>
      <ellipse cx="320" cy="188" rx="316" ry="12" fill="rgba(0,0,0,0.35)" />
      <path d="M20 150 Q20 132 60 130 L580 130 Q620 132 620 150 L612 176 Q320 196 28 176Z" fill="#232a4d" />
      <path d="M20 150 Q20 132 60 130 L580 130 Q620 132 620 150 Q320 168 20 150Z" fill={tono} opacity="0.28" />
      <path d="M20 150 Q320 168 620 150" stroke={tono} strokeWidth="3" fill="none" />
      {/* El cordón y sus postes */}
      <path d="M40 112 Q180 140 320 112 Q460 140 600 112" stroke="#b83245" strokeWidth="5" fill="none" strokeLinecap="round" />
      {[40, 320, 600].map((x) => (
        <g key={x}>
          <rect x={x - 4} y="108" width="8" height="40" rx="3" fill="#c9a24a" />
          <circle cx={x} cy="106" r="7" fill="#f2c14e" />
        </g>
      ))}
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
 * La plaza: una zona (la central o la de una red), con su zona VIP de destacados arriba y
 * gente al azar paseando abajo. Al pulsar a alguien se abre su ficha corta. Lo que cada quien
 * ocultó ya viene quitado del servidor (`filasDeLaTabla`), así que aquí no hay nada que esconder.
 */
export function PlazaVista({
  plaza,
  mioId,
  busca = "",
  base = "/desafios",
  puedeEditar = false,
}: {
  plaza: Plaza;
  mioId: string | null;
  busca?: string;
  base?: string;
  puedeEditar?: boolean;
}) {
  const router = useRouter();
  const [elegido, setElegido] = useState<string | null>(null);
  const [ancho, setAncho] = useState(1000);
  const { zona, vip, gente, total, conteos, esMuestra, coincidencias } = plaza;
  const hayAlguien = vip.length + gente.length > 0;
  const hayEscena = hayAlguien;
  const info = ZONAS.find((z) => z.id === zona)!;
  const tono = TONO[zona];
  const ruta = `${base}/plaza`;

  const escena = useRef<HTMLDivElement>(null);
  /* El ancho de la propia escena (no de la ventana), medido sin escuchar cada píxel del
     cambio de tamaño. Y fuera de la pantalla o con la pestaña de fondo, nadie se mueve:
     `plaza-quieta` pausa todas las animaciones (ahorra batería y procesador). */
  useEffect(() => {
    const el = escena.current;
    if (!el) return;
    const medir = new ResizeObserver(([e]) => {
      const w = Math.round(e.contentRect.width / 40) * 40;
      setAncho((antes) => (antes === w ? antes : w));
    });
    medir.observe(el);
    setAncho(Math.round(el.getBoundingClientRect().width / 40) * 40);
    let visible = true;
    const pon = () => el.classList.toggle("plaza-quieta", !visible || document.hidden);
    const mira = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      pon();
    });
    mira.observe(el);
    document.addEventListener("visibilitychange", pon);
    return () => {
      medir.disconnect();
      mira.disconnect();
      document.removeEventListener("visibilitychange", pon);
    };
  }, [hayEscena]);

  useEffect(() => {
    if (!elegido) return;
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setElegido(null);
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [elegido]);

  const { sitios, alto } = useMemo(() => repartir(gente, ancho), [gente, ancho]);
  const chico = ancho < 560;
  const fila = [...vip, ...gente].find((h) => h.id === elegido) ?? null;

  const persona = (f: FilaTabla, tamano: number, modo: "vivo" | "camina", retraso: number, extra?: React.ReactNode, corto = false) => {
    const mio = f.id === mioId;
    return (
      <>
        {extra}
        <span className="block transition-transform duration-200 group-hover:-translate-y-1.5">
          <PersonajeSvg personaje={f.personaje} tamano={tamano} animado={modo} retraso={retraso} />
        </span>
        <span
          className={cn(
            "plaza-nombre mt-0.5 truncate rounded-full font-semibold backdrop-blur",
            corto ? "max-w-[66px] px-1.5 py-0.5 text-[10px]" : "max-w-[130px] px-2.5 py-0.5 text-[11px]",
            mio ? "bg-[var(--oro)] text-[#1a1200]" : "bg-black/50 text-white",
          )}
        >
          {mio ? "Tú" : f.nombre}
          <span className={cn("ml-1 font-normal", mio ? "text-[#1a1200]/70" : "text-[var(--oro-claro)]")}>· {f.nivel.numero}</span>
        </span>
      </>
    );
  };

  return (
    <div className="animate-fade-in space-y-5">
      <CabeceraSeccion
        chip="La plaza"
        Icono={Users}
        titulo={
          info.red ? (
            <>
              Plaza <em>{RED_INFO[info.red].nombre}</em>
            </>
          ) : (
            <>
              Plaza <em>central</em>
            </>
          )
        }
        texto={
          (info.red
            ? `Creadores con página de ${RED_INFO[info.red].nombre}. En el escenario, los más grandes de ${RED_INFO[info.red].nombre}.`
            : "Todos los creadores del Club. En el escenario, los que más puntos llevan.") +
          " Pulsa a cualquiera para ver su ficha."
        }
      >
        {puedeEditar && (
          <Link href={`${base}/personaje`} className="btn-oro h-10 px-5 text-sm">
            <Shirt className="h-4 w-4" /> {mioId ? "Mi personaje" : "Crear mi personaje"}
          </Link>
        )}
      </CabeceraSeccion>

      {/* Las plazas */}
      <nav className="flex gap-1.5 overflow-x-auto pb-1">
        {ZONAS.map((z) => {
          const activa = z.id === zona;
          return (
            <Link
              key={z.id}
              href={z.id === "central" ? ruta : `${ruta}?z=${z.id}`}
              className={cn(
                "focus-ring inline-flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-sm transition",
                activa ? "text-white" : "border-[var(--linea)] bg-white/[0.03] text-[var(--ink-2)] hover:text-white",
              )}
              style={activa ? { borderColor: TONO[z.id], background: `${TONO[z.id]}22` } : undefined}
            >
              {z.red ? <RedIcon red={z.red as RedSocial} className="h-4 w-4" /> : <Users className="h-4 w-4" />}
              {z.nombre}
              <span className="rounded-full bg-black/30 px-1.5 text-[11px] tabular-nums text-[var(--ink-3)]">{conteos[z.id]}</span>
            </Link>
          );
        })}
      </nav>

      <div className="flex flex-wrap items-center gap-2">
        <form action={ruta} className="flex max-w-sm flex-1 items-center gap-2 rounded-xl border border-[var(--linea)] bg-white/[0.03] px-3 py-2 text-sm focus-within:border-[var(--oro)]/60">
          {zona !== "central" && <input type="hidden" name="z" value={zona} />}
          <Search className="h-4 w-4 text-[var(--ink-3)]" />
          <input
            name="q"
            defaultValue={busca}
            placeholder={`Buscar en ${info.nombre.toLowerCase()}`}
            className="w-full bg-transparent outline-none placeholder:text-[var(--ink-3)]"
          />
        </form>
        {busca ? (
          <Link href={zona === "central" ? ruta : `${ruta}?z=${zona}`} className="btn-fantasma h-9 px-3 text-sm">
            <X className="h-4 w-4" /> Quitar búsqueda
          </Link>
        ) : (
          esMuestra && (
            <button
              type="button"
              onClick={() => router.push(`${ruta}?${zona === "central" ? "" : `z=${zona}&`}s=${semillaNueva()}`, { scroll: false })}
              className="btn-fantasma h-9 px-3 text-sm"
            >
              <Shuffle className="h-4 w-4" /> Ver a otros
            </button>
          )
        )}
        <span className="text-xs text-[var(--ink-3)]">
          {busca
            ? `${coincidencias} ${coincidencias === 1 ? "coincide" : "coinciden"}`
            : esMuestra
              ? `Paseando ahora: ${gente.length + vip.length} de ${entero(total)}`
              : `${entero(total)} ${total === 1 ? "creador" : "creadores"}`}
        </span>
      </div>

      {!hayAlguien ? (
        <div className="glass-panel rounded-3xl p-10 text-center text-[var(--ink-2)]">
          {busca
            ? "Nadie con ese nombre por aquí."
            : info.red
              ? `Todavía no hay nadie con página de ${RED_INFO[info.red].nombre}.`
              : `La plaza está vacía todavía.${puedeEditar ? " Crea tu perfil y sé la primera persona en llegar." : ""}`}
        </div>
      ) : (
        /* `isolate`: el zIndex de cada persona (su profundidad) se queda dentro de la escena y
           no pasa por encima de la ficha que se abre. */
        <div
          ref={escena}
          className="plaza-escena relative isolate overflow-hidden rounded-3xl border border-[var(--linea)]"
          style={{ height: alto, ["--zona" as string]: tono }}
        >
          <div className="plaza-suelo absolute inset-x-0 bottom-0" style={{ top: 150 }} />
          {info.red && (
            <RedIcon red={info.red} className="pointer-events-none absolute bottom-6 left-1/2 h-40 w-40 -translate-x-1/2 opacity-[0.06] grayscale-0" />
          )}
          <Arbol className="top-[90px] left-[2%]" />
          <Arbol className="top-[100px] right-[3%]" />
          <Farola className="top-[70px] left-[13%] hidden sm:block" />
          <Farola className="top-[70px] right-[13%] hidden sm:block" />

          <div className="plaza-estrellas pointer-events-none absolute inset-x-0 top-0 h-36" />
          {/* El foco de luz sobre el escenario */}
          <div className="plaza-foco pointer-events-none absolute top-0 left-1/2 h-[250px] w-[min(84%,600px)] -translate-x-1/2" />
          <Escenario tono={tono} />
          <p
            className="absolute top-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap text-[#1a1200] shadow-lg"
            style={{ background: "linear-gradient(90deg, #f2c14e, #e2b13c)" }}
          >
            <Crown className="h-3.5 w-3.5" /> Zona VIP · {info.red ? `los más grandes de ${RED_INFO[info.red].nombre}` : "los destacados del Club"}
          </p>
          {vip.length === 0 && (
            <p className="absolute top-[130px] left-1/2 z-10 -translate-x-1/2 text-xs text-[var(--ink-3)]">El escenario espera a su primer destacado.</p>
          )}
          {/* Los VIP, en fila sobre el escenario; el primero en el centro */}
          <div className="absolute top-[62px] left-1/2 z-20 flex w-[min(86%,620px)] -translate-x-1/2 items-end justify-center gap-1 sm:gap-4">
            {[3, 1, 0, 2, 4]
              .filter((i) => vip[i])
              .map((i) => {
                const f = vip[i];
                return (
                  <button
                    key={f.id}
                    onClick={() => setElegido(f.id)}
                    className={cn("plaza-vip focus-ring group relative flex flex-col items-center rounded-2xl", elegido === f.id && "plaza-elegida")}
                    aria-label={`Ver a ${f.nombre}, puesto ${i + 1} de la zona VIP`}
                  >
                    {persona(
                      f,
                      // En el celular, más chicos: si no, los de los lados se salen
                      chico ? (i === 0 ? 66 : 54) : i === 0 ? 96 : 80,
                      "vivo",
                      -i * 0.9,
                      <span className="absolute -top-1 -right-1 z-10 grid h-6 w-6 place-items-center rounded-full bg-[#f2c14e] text-[11px] font-bold text-[#1a1200] shadow">
                        {i + 1}
                      </span>,
                      chico,
                    )}
                    {info.red && (
                      <span className="mt-0.5 text-[10px] font-semibold text-white/80 tabular-nums">
                        {abreviar(f.redes.find((r) => r.red === info.red)?.seguidores ?? 0)}
                      </span>
                    )}
                  </button>
                );
              })}
          </div>

          {sitios.map(({ fila: f, x, y, paseo, retraso, giro, paso }) => (
            <button
              key={f.id}
              onClick={() => setElegido(f.id)}
              className={cn(
                "plaza-persona focus-ring group absolute flex -translate-x-1/2 flex-col items-center rounded-2xl",
                elegido === f.id && "plaza-elegida",
              )}
              style={{ left: `${x}%`, top: y, zIndex: Math.round(y) }}
              aria-label={`Ver a ${f.nombre}, nivel ${f.nivel.numero}`}
            >
              <span
                className="plaza-paseo flex flex-col items-center"
                style={{ animationDuration: `${paseo}s`, animationDelay: `${retraso}s`, animationDirection: giro ? "reverse" : "normal" }}
              >
                {persona(f, chico ? 72 : 84, "camina", paso)}
              </span>
            </button>
          ))}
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
