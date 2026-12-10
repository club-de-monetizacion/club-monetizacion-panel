"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Crown, EyeOff, Hand, Search, Shirt, Shuffle, Users, X } from "lucide-react";
import type { RedSocial } from "@prisma/client";
import type { FilaTabla } from "@/lib/desafios-data";
import { RED_INFO, abreviar, entero } from "@/lib/desafios";
import { MUNDO, PALCO_FUNDADOR, PUESTOS, ZONAS, armarEscenas, profundidad, semillaNueva, sitiosDePaseo, type Grupo, type Plaza, type Zona } from "@/lib/plaza";
import type { Personaje } from "@/lib/personaje";
import { CabeceraSeccion } from "./cabecera-seccion";
import { ChipDemo } from "./chip-demo";
import { ChipNivel } from "./chip-nivel";
import { Insignia } from "./insignia";
import { PersonajeSvg } from "./personaje";
import { RedIcon } from "./red-icon";
import { ALTO_GRUPO, ANCHO_GRUPO, GrupoVista, Movible, type PintaPersona } from "./plaza-escenas";
import { FondoPlaza, Y_VIP } from "./plaza-mundo";
import { SonidoBoton } from "./sonido";
import { sonar } from "@/lib/sonidos";
import { cn } from "@/lib/utils";

/**
 * La plaza es un mundo fijo de 1200 × 800 en perspectiva (`MUNDO`), escalado al ancho de la
 * pantalla. Más angosta que esto, se recorre deslizando a los lados: si no, la gente
 * quedaría diminuta en el celular.
 */
const ANCHO_MINIMO = 900;
/** Lo que mide la etiqueta del nombre debajo de los pies. */
const ETIQUETA = 20;
/** Dónde se para cada VIP en el escenario: el primero en el centro. */
const X_VIP = [600, 516, 684, 436, 764];

/** El color de cada plaza: tiñe el suelo, el escenario y las pestañas. */
const TONO: Record<Zona, string> = {
  central: "#e2b13c",
  youtube: "#ef4444",
  tiktok: "#22d3ee",
  instagram: "#ec4899",
  facebook: "#3b82f6",
};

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
  const { zona, fundador, vip, gente, total, conteos, esMuestra, coincidencias } = plaza;
  const hayAlguien = vip.length + gente.length > 0;
  const hayEscena = hayAlguien;
  const info = ZONAS.find((z) => z.id === zona)!;
  const tono = TONO[zona];
  const ruta = `${base}/plaza`;

  const caja = useRef<HTMLDivElement>(null);
  const escena = useRef<HTMLDivElement>(null);
  /* El ancho de la caja (no de la ventana), medido sin escuchar cada píxel del cambio de
     tamaño. Y fuera de la pantalla o con la pestaña de fondo, nadie se mueve:
     `plaza-quieta` pausa todas las animaciones (ahorra batería y procesador). */
  useEffect(() => {
    const el = caja.current;
    const mundo = escena.current;
    if (!el || !mundo) return;
    const medir = new ResizeObserver(([e]) => {
      const w = Math.round(e.contentRect.width / 20) * 20;
      setAncho((antes) => (antes === w ? antes : w));
    });
    medir.observe(el);
    setAncho(Math.round(el.getBoundingClientRect().width / 20) * 20);
    let visible = true;
    const pon = () => mundo.classList.toggle("plaza-quieta", !visible || document.hidden);
    const mira = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      pon();
    });
    mira.observe(mundo);
    document.addEventListener("visibilitychange", pon);
    return () => {
      medir.disconnect();
      mira.disconnect();
      document.removeEventListener("visibilitychange", pon);
    };
  }, [hayEscena]);

  const W = Math.max(ancho, ANCHO_MINIMO);
  const s = W / MUNDO.ancho;
  const H = Math.round(MUNDO.alto * s);
  const chico = ancho < 560;

  // En una pantalla angosta, la plaza arranca centrada (en el escenario).
  useEffect(() => {
    const el = caja.current;
    if (el && W > ancho) el.scrollLeft = (W - ancho) / 2;
  }, [W, ancho, zona]);

  useEffect(() => {
    if (!elegido) return;
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setElegido(null);
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [elegido]);

  // La gente que pasea ocupa los lugares de la plaza (bancas, sets, mesas…) y el resto camina.
  // Con una búsqueda, todos caminan: así se encuentra a quien se busca.
  const { grupos, paseantes } = useMemo(() => (busca ? { grupos: [], paseantes: gente } : armarEscenas(gente, zona)), [gente, zona, busca]);
  const sitios = useMemo(() => sitiosDePaseo(paseantes.length, zona), [paseantes.length, zona]);
  const fila = [...(fundador ? [fundador] : []), ...vip, ...gente].find((h) => h.id === elegido) ?? null;
  /** Los pies en (x, y) del mundo: dónde va la envoltura de alguien (con su nombre debajo). */
  const pie = (x: number, y: number, extra = 0): React.CSSProperties => ({ left: x * s, bottom: H - y * s - ETIQUETA - extra });

  /** El muñeco y su nombre: lo que se agarra, se lanza o se pulsa. */
  const persona = (
    f: FilaTabla,
    tamano: number,
    modo: "vivo" | "camina",
    retraso: number,
    {
      extra,
      corto = false,
      mano,
      rol,
    }: {
      extra?: React.ReactNode;
      corto?: boolean;
      mano?: Personaje["mano"];
      rol?: string;
    } = {},
  ) => {
    const mio = f.id === mioId;
    return (
      <>
        {extra}
        <span className={cn("block transition-transform duration-200 group-hover:-translate-y-1.5", rol)}>
          <PersonajeSvg personaje={mano ? { ...f.personaje, mano } : f.personaje} tamano={tamano} animado={modo} retraso={retraso} />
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

  /** Lo más arriba que puede caer alguien que está parado en `y`: donde acaba el suelo
   *  (el horizonte, con un margen para no quedar pegado a la pared del fondo). */
  const piso = (y: number) => -Math.max(0, y - MUNDO.horizonte - 24) * s;

  /** Para las escenas: la persona entera, ya lista para agarrarla. */
  const pintaEnGrupo = (z: number, tamano: number): PintaPersona =>
    function pintaPersona(f, { mano, rol, extra, retraso }) {
      return (
        <Movible
          alPulsar={() => setElegido(f.id)}
          etiqueta={`Ver a ${f.nombre}, nivel ${f.nivel.numero}. Arrástralo para moverlo.`}
          className={cn(elegido === f.id && "plaza-elegida")}
          z={z}
          escala={s}
          piso={piso(z)}
        >
          {persona(f, tamano, "vivo", retraso, {
            mano,
            rol,
            extra,
            corto: chico,
          })}
        </Movible>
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
            : "Todos los creadores del Club. En el escenario, los que más puntos llevan.") + " Pulsa a cualquiera para ver su ficha."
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
              onClick={() => sonar("pasos")}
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
        <form
          action={ruta}
          className="flex max-w-sm flex-1 items-center gap-2 rounded-xl border border-[var(--linea)] bg-white/[0.03] px-3 py-2 text-sm focus-within:border-[var(--oro)]/60"
        >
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
              onClick={() => {
                sonar("dados");
                router.push(`${ruta}?${zona === "central" ? "" : `z=${zona}&`}s=${semillaNueva()}`, { scroll: false });
              }}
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
        {hayAlguien && W > ancho && <span className="w-full text-xs text-[var(--ink-3)] sm:hidden">← Desliza la plaza a los lados para recorrerla →</span>}
        <span className="ml-auto hidden items-center gap-1.5 text-xs text-[var(--ink-3)] sm:inline-flex">
          <Hand className="h-3.5 w-3.5 text-[var(--oro)]" /> Arrastra a cualquiera para moverlo o lánzalo
        </span>
        <SonidoBoton className="ml-auto sm:ml-0" />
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
        /* `isolate`: el zIndex de cada persona (su profundidad: la `y` de sus pies) se queda
           dentro de la escena y no pasa por encima de la ficha que se abre. Nadie lleva
           `transform` en su envoltura (se centran con un contenedor de ancho 0): así, al
           agarrar a alguien, sube por encima de todos. */
        <div ref={caja} className="plaza-caja overflow-x-auto overflow-y-hidden rounded-3xl border border-[var(--linea)]">
          <div
            ref={escena}
            className="plaza-escena relative isolate overflow-hidden select-none"
            style={{ width: W, height: H, ["--zona" as string]: tono }}
          >
            <FondoPlaza zona={zona} tono={tono} ancho={W} alto={H} />

            <p
              className="pointer-events-none absolute top-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap text-[#1a1200] shadow-lg"
              style={{ background: "linear-gradient(90deg, #f2c14e, #e2b13c)", zIndex: 6000 }}
            >
              <Crown className="h-3.5 w-3.5" /> Zona VIP · {info.red ? `los más grandes de ${RED_INFO[info.red].nombre}` : "los destacados del Club"}
            </p>
            {vip.length === 0 && (
              <p className="absolute left-1/2 -translate-x-1/2 text-xs text-white/70" style={{ top: (Y_VIP - 40) * s, zIndex: 10 }}>
                El escenario espera a su primer destacado.
              </p>
            )}

            {/* Los VIP, de pie en el escenario del fondo; el primero en el centro */}
            {vip.map((f, i) => (
              <div key={f.id} className="absolute flex w-0 justify-center" style={pie(X_VIP[i], Y_VIP, info.red ? 14 : 0)}>
                <Movible
                  alPulsar={() => setElegido(f.id)}
                  etiqueta={`Ver a ${f.nombre}, puesto ${i + 1} de la zona VIP`}
                  className={cn("plaza-vip", elegido === f.id && "plaza-elegida")}
                  z={Y_VIP + 30}
                  escala={s}
                  piso={piso(Y_VIP)}
                >
                  {persona(f, Math.round((i === 0 ? 128 : 112) * profundidad(Y_VIP) * s), "vivo", -i * 0.9, {
                    extra: (
                      <span className="absolute -top-1 -right-1 z-10 grid h-6 w-6 place-items-center rounded-full bg-[#f2c14e] text-[11px] font-bold text-[#1a1200] shadow">
                        {i + 1}
                      </span>
                    ),
                    corto: true,
                  })}
                  {info.red && (
                    <span className="mt-0.5 rounded-full bg-black/40 px-1.5 text-[10px] font-semibold text-white/90 tabular-nums">
                      {abreviar(f.redes.find((r) => r.red === info.red)?.seguidores ?? 0)}
                    </span>
                  )}
                </Movible>
              </div>
            ))}

            {/* Los lugares de la plaza, siempre en su sitio (con o sin gente) */}
            {PUESTOS[zona].map((p, n) => {
              const g: Grupo = grupos.find((x) => x.puesto === n) ?? { tipo: p.tipo, gente: [], clave: `${p.tipo}-${n}`, puesto: n };
              const k = profundidad(p.y) * s;
              const z = Math.round(p.y);
              return (
                <div
                  key={g.clave}
                  className="absolute"
                  style={{ left: p.x * s - (ANCHO_GRUPO / 2) * k, top: p.y * s - (ALTO_GRUPO - 10) * k, width: ANCHO_GRUPO * k, height: ALTO_GRUPO * k }}
                >
                  <GrupoVista grupo={g} pinta={pintaEnGrupo(z + 1, Math.round(80 * k))} z={z} k={k} zonaTono={tono} red={info.red} semilla={n * 3 + 1} />
                </div>
              );
            })}

            {/* El palco del fundador: Diego enseña, no compite (no está en la tabla ni en el VIP) */}
            {fundador && (
              <div className="absolute flex w-0 justify-center" style={pie(PALCO_FUNDADOR.x, PALCO_FUNDADOR.y, 4)}>
                <svg
                  aria-hidden
                  className="pointer-events-none absolute"
                  viewBox="0 0 200 70"
                  style={{ width: 170 * s, bottom: (ETIQUETA - 22) * s, zIndex: Math.round(PALCO_FUNDADOR.y) - 1 }}
                >
                  <ellipse cx="100" cy="50" rx="92" ry="16" fill="rgba(0,0,0,0.45)" />
                  <ellipse cx="100" cy="40" rx="86" ry="18" fill="#8a6a1f" />
                  <ellipse cx="100" cy="34" rx="86" ry="18" fill="#f2c14e" />
                  <ellipse cx="100" cy="34" rx="70" ry="12" fill="#ffe7a0" opacity="0.55" className="esc-brillo" />
                </svg>
                <Movible
                  alPulsar={() => setElegido(fundador.id)}
                  etiqueta={`Ver a ${fundador.nombre}, fundador del Club. Arrástralo para moverlo.`}
                  className={cn("plaza-fundador", elegido === fundador.id && "plaza-elegida")}
                  z={Math.round(PALCO_FUNDADOR.y)}
                  escala={s}
                  piso={piso(PALCO_FUNDADOR.y)}
                >
                  <span className="plaza-corona" aria-hidden>
                    <Crown className="h-4 w-4" />
                  </span>
                  <span className="block transition-transform duration-200 group-hover:-translate-y-1.5">
                    <PersonajeSvg personaje={fundador.personaje} tamano={Math.round(96 * s)} animado="vivo" />
                  </span>
                  <span className="plaza-nombre mt-0.5 rounded-full bg-[linear-gradient(90deg,#f2c14e,#e2b13c)] px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap text-[#1a1200] shadow">
                    {fundador.nombre.split(" ")[0]} · Fundador
                  </span>
                </Movible>
              </div>
            )}

            {/* Quien no está en ningún lugar, pasea */}
            {paseantes.map((f, i) => {
              const sitio = sitios[i];
              if (!sitio) return null;
              const r = (n: number) => ((f.id.charCodeAt(n % f.id.length) * 7 + i * 13) % 100) / 100;
              return (
                <div key={f.id} className="absolute flex w-0 justify-center" style={pie(sitio.x, sitio.y)}>
                  <Movible
                    alPulsar={() => setElegido(f.id)}
                    etiqueta={`Ver a ${f.nombre}, nivel ${f.nivel.numero}. Arrástralo para moverlo.`}
                    className={cn("plaza-persona", elegido === f.id && "plaza-elegida")}
                    z={Math.round(sitio.y)}
                    escala={s}
                    piso={piso(sitio.y)}
                  >
                    <span
                      className="plaza-paseo flex flex-col items-center"
                      style={{
                        animationDuration: `${10 + r(1) * 8}s`,
                        animationDelay: `${-r(2) * 10}s`,
                        animationDirection: r(3) > 0.5 ? "reverse" : "normal",
                      }}
                    >
                      {persona(f, Math.round(86 * profundidad(sitio.y) * s), "camina", -r(4) * 1.1)}
                    </span>
                  </Movible>
                </div>
              );
            })}
          </div>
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
