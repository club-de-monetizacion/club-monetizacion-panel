"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Dices, Loader2, Lock, RotateCcw } from "lucide-react";
import { guardarPersonaje } from "@/app/actions/desafios";
import {
  COLORES_PELO,
  COLORES_ROPA,
  EFECTO_PIEZA,
  FORMAS,
  NIVEL_PIEZA,
  MANOS,
  NIVEL_PLAYERA_CLUB,
  NOMBRES,
  PERMITIDO,
  PIELES,
  SEXOS,
  ajustarASexo,
  personajeAlAzar,
  type Personaje,
} from "@/lib/personaje";
import { nombreNivel } from "@/lib/desafios";
import { sonar } from "@/lib/sonidos";
import { PersonajeSvg } from "./personaje";
import { cn } from "@/lib/utils";

type Pestana = "cara" | "pelo" | "ojos" | "ropa" | "extras" | "niveles";

const PESTANAS: { id: Pestana; texto: string }[] = [
  { id: "niveles", texto: "✨ De tu nivel" },
  { id: "cara", texto: "Cara" },
  { id: "pelo", texto: "Pelo" },
  { id: "ojos", texto: "Ojos y boca" },
  { id: "ropa", texto: "Ropa" },
  { id: "extras", texto: "Extras" },
];

/** Las piezas que se ganan, en el orden de los niveles del Club. */
const GANADAS: { clave: "ropa" | "cabeza" | "cara"; valor: string }[] = (
  [
    ["cabeza", "brote"],
    ["cabeza", "safari"],
    ["ropa", "club"],
    ["ropa", "constante"],
    ["ropa", "influyente"],
    ["cabeza", "estrella"],
    ["cara", "referente"],
    ["ropa", "titan"],
    ["cabeza", "leyenda"],
  ] as const
).map(([clave, valor]) => ({ clave, valor }));

/** Las prendas de los niveles: todas a la vista, con candado las que faltan. */
function PiezasDeNivel({ actual, nivel, cambiar }: { actual: Personaje; nivel: number; cambiar: (c: Partial<Personaje>) => void }) {
  return (
    <div>
      <p className="mb-3 text-sm text-[var(--ink-2)]">
        Cada nivel del Club desbloquea una prenda con su efecto. Las caras, pieles y peinados están siempre abiertos.
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {GANADAS.map(({ clave, valor }) => {
          const n = NIVEL_PIEZA[valor];
          const abierta = nivel >= n;
          const puesta = actual[clave] === valor;
          return (
            <button
              key={valor}
              type="button"
              aria-pressed={puesta}
              aria-disabled={!abierta}
              onClick={() => {
                if (!abierta) return sonar("no");
                sonar(puesta ? "pop" : "desbloqueo");
                cambiar({ [clave]: puesta ? (clave === "ropa" ? "camiseta" : "ninguno") : valor } as Partial<Personaje>);
              }}
              className={cn(
                "pieza-nivel focus-ring relative flex flex-col items-center gap-1 rounded-2xl border p-2 text-center transition",
                puesta ? "border-[var(--oro)] bg-[var(--oro)]/12" : "border-[var(--linea)] bg-white/[0.03] hover:border-white/25",
                !abierta && "cursor-not-allowed",
              )}
            >
              <span className={cn("relative", !abierta && "opacity-60 saturate-50")}>
                <PersonajeSvg personaje={{ ...actual, [clave]: valor }} tamano={72} animado={abierta ? "vivo" : "quieto"} />
              </span>
              <span className="text-[12px] font-semibold text-white">{NOMBRES[valor]}</span>
              <span className="text-[10.5px] text-[var(--oro-claro)]">
                Nivel {n} · {nombreNivel(n)}
              </span>
              {EFECTO_PIEZA[valor] && <span className="chip text-[10px]">✨ {EFECTO_PIEZA[valor]}</span>}
              {!abierta && (
                <span className="absolute top-2 right-2 grid h-6 w-6 place-items-center rounded-full bg-black/70 text-[var(--oro-claro)]">
                  <Lock className="h-3.5 w-3.5" />
                </span>
              )}
              {puesta && <span className="absolute top-2 left-2 text-[10px] font-bold text-[var(--oro)]">Puesta</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Una fila de opciones dibujadas con el propio muñeco, para elegir viendo cómo queda. */
function Opciones<K extends keyof Personaje>({
  titulo,
  clave,
  valores,
  actual,
  cambiar,
  soloCara = true,
  bloqueado,
}: {
  titulo: string;
  clave: K;
  valores: readonly Personaje[K][];
  actual: Personaje;
  cambiar: (cambio: Partial<Personaje>) => void;
  soloCara?: boolean;
  /** Lo que aún no se puede elegir y por qué («Nivel 4 · Creador») */
  bloqueado?: (valor: Personaje[K]) => string | null;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-xs font-semibold tracking-wide text-[var(--ink-3)] uppercase">{titulo}</legend>
      <div className="flex flex-wrap gap-2">
        {valores.map((valor) => {
          const elegido = actual[clave] === valor;
          const candado = bloqueado?.(valor) ?? null;
          return (
            <button
              key={String(valor)}
              type="button"
              onClick={() => {
                if (candado) return sonar("no");
                sonar("pop");
                cambiar({ [clave]: valor } as Partial<Personaje>);
              }}
              aria-pressed={elegido}
              aria-disabled={!!candado}
              title={candado ? `Se desbloquea en el ${candado}` : undefined}
              className={cn(
                "focus-ring relative flex w-[78px] flex-col items-center gap-1 rounded-xl border p-1.5 text-center text-[11px] leading-tight transition",
                elegido
                  ? "border-[var(--oro)] bg-[var(--oro)]/12 text-[var(--oro-claro)]"
                  : "border-[var(--linea)] bg-white/[0.03] text-[var(--ink-2)] hover:border-white/25",
                candado && "cursor-not-allowed",
              )}
            >
              <span className={cn(candado && "opacity-40 grayscale")}>
                <PersonajeSvg
                  // Con gorra todos los peinados se verían iguales: la muestra va sin ella.
                  personaje={{ ...actual, ...(clave === "pelo" ? { cabeza: "ninguno" } : {}), [clave]: valor }}
                  tamano={soloCara ? 52 : 44}
                  soloCara={soloCara}
                />
              </span>
              {NOMBRES[String(valor)] ?? String(valor)}
              {candado && (
                <span className="absolute top-1 right-1 grid h-5 w-5 place-items-center rounded-full bg-black/70 text-[var(--oro-claro)]">
                  <Lock className="h-3 w-3" />
                </span>
              )}
              {candado && <span className="text-[9.5px] text-[var(--oro-claro)]">{candado}</span>}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Una fila de colores. */
function Colores({
  titulo,
  colores,
  actual,
  elegir,
}: {
  titulo: string;
  colores: readonly string[];
  actual: number;
  elegir: (i: number) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-xs font-semibold tracking-wide text-[var(--ink-3)] uppercase">{titulo}</legend>
      <div className="flex flex-wrap gap-2">
        {colores.map((c, i) => (
          <button
            key={c}
            type="button"
            onClick={() => {
              sonar("pop");
              elegir(i);
            }}
            aria-label={`${titulo} ${i + 1}`}
            aria-pressed={actual === i}
            className={cn(
              "focus-ring grid h-9 w-9 place-items-center rounded-full border-2 transition",
              actual === i ? "border-[var(--oro)] scale-110" : "border-white/15 hover:border-white/40",
            )}
            style={{ background: c }}
          >
            {actual === i && <Check className="h-4 w-4 text-[#1a1200] drop-shadow-[0_0_2px_#fff]" />}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** El editor del personaje: vista previa grande a la izquierda y las piezas a la derecha. */
export function PersonajeEditor({ inicial, nombre, nivel }: { inicial: Personaje; nombre: string; nivel: number }) {
  const router = useRouter();
  const [p, setP] = useState(inicial);
  const [pestana, setPestana] = useState<Pestana>("niveles");
  const [estado, setEstado] = useState<{ error?: string; ok?: boolean }>({});
  const [pendiente, empezar] = useTransition();

  const cambiar = (cambio: Partial<Personaje>) => {
    // Al cambiar de sexo, lo que no le va se cambia por algo que sí.
    setP((x) => ajustarASexo({ ...x, ...cambio }));
    setEstado({});
  };
  const permitido = PERMITIDO[p.sexo];
  const clubBloqueada = nivel < NIVEL_PLAYERA_CLUB;
  /** Lo que aún no se puede llevar y desde qué nivel */
  const candado = (v: string) => {
    const n = NIVEL_PIEZA[v];
    return n && nivel < n ? `nivel ${n} · ${nombreNivel(n)}` : null;
  };
  const alAzar = () => {
    const nuevo = personajeAlAzar();
    // El azar respeta el sexo que ya eligió.
    cambiar({ ...nuevo, sexo: p.sexo });
    sonar("dados");
  };
  const cambiado = JSON.stringify(p) !== JSON.stringify(inicial);

  const guardar = () =>
    empezar(async () => {
      const r = await guardarPersonaje(p);
      if ("error" in r) {
        setEstado({ error: r.error });
        sonar("no");
      } else {
        setEstado({ ok: true });
        sonar("guardado");
        router.refresh();
      }
    });

  return (
    <div className="grid gap-6 md:grid-cols-[300px_1fr]">
      <div className="glass-panel plaza-cielo relative flex flex-col items-center justify-end overflow-hidden rounded-3xl px-4 pt-8 pb-5">
        {/* Un foco de luz detrás y su peana: así se presenta en la plaza */}
        <div className="pointer-events-none absolute inset-x-0 bottom-28 mx-auto h-48 w-48 rounded-full bg-[var(--oro)]/15 blur-3xl" />
        <div className="group relative cursor-default">
          <PersonajeSvg personaje={p} tamano={190} titulo={`Personaje de ${nombre}`} animado="vivo" />
        </div>
        <p className="mt-3 font-[family-name:var(--font-titulos)] text-lg font-semibold">{nombre}</p>
        <div className="mt-4 flex w-full gap-2">
          <button type="button" onClick={alAzar} className="btn-fantasma h-9 flex-1 text-sm">
            <Dices className="h-4 w-4" /> Al azar
          </button>
          <button
            type="button"
            onClick={() => cambiar(inicial)}
            disabled={!cambiado}
            className="btn-fantasma h-9 px-3 text-sm disabled:opacity-40"
            title="Deshacer los cambios"
            aria-label="Deshacer los cambios"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
        <button type="button" onClick={guardar} disabled={pendiente || !cambiado} className="btn-oro mt-2 h-10 w-full disabled:opacity-50">
          {pendiente ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          Guardar personaje
        </button>
        {estado.error && <p className="mt-2 text-sm text-red-300">{estado.error}</p>}
        {estado.ok && !cambiado && <p className="mt-2 text-sm text-emerald-300">Listo: así te ven en la plaza.</p>}
      </div>

      <div className="glass-panel rounded-3xl p-5">
        <div className="mb-5 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tu personaje es">
          {SEXOS.map((s) => {
            const activo = p.sexo === s;
            return (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={activo}
                onClick={() => {
                  sonar("pop");
                  cambiar({ sexo: s });
                }}
                className={cn(
                  "focus-ring flex items-center gap-3 rounded-2xl border p-2.5 text-left transition",
                  activo
                    ? "border-[var(--oro)] bg-[var(--oro)]/12 text-white"
                    : "border-[var(--linea)] bg-white/[0.03] text-[var(--ink-2)] hover:border-white/25",
                )}
              >
                <span className="rounded-xl bg-black/20 p-1">
                  <PersonajeSvg personaje={ajustarASexo({ ...p, sexo: s, ...(activo ? {} : { pelo: PERMITIDO[s].pelo[0] }) })} tamano={44} soloCara />
                </span>
                <span>
                  <span className="block font-semibold">{NOMBRES[s]}</span>
                  <span className="block text-[11px] text-[var(--ink-3)]">
                    {s === "hombre" ? "Barba, cejas pobladas, traje…" : "Pestañas, labios, vestido…"}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <nav className="mb-5 flex gap-1 overflow-x-auto rounded-xl border border-[var(--linea)] bg-white/[0.03] p-1">
          {PESTANAS.map(({ id, texto }) => (
            <button
              key={id}
              type="button"
              onClick={() => setPestana(id)}
              className={cn(
                "focus-ring shrink-0 rounded-lg px-3 py-1.5 text-sm transition",
                pestana === id ? "bg-[var(--oro)]/15 text-[var(--oro-claro)]" : "text-[var(--ink-2)] hover:text-white",
              )}
            >
              {texto}
            </button>
          ))}
        </nav>

        <div className="space-y-6">
          {pestana === "niveles" && <PiezasDeNivel actual={p} nivel={nivel} cambiar={cambiar} />}
          {pestana === "cara" && (
            <>
              <Colores titulo="Tono de piel" colores={PIELES} actual={p.piel} elegir={(piel) => cambiar({ piel })} />
              <Opciones titulo="Forma de la cara" clave="forma" valores={FORMAS} actual={p} cambiar={cambiar} />
              {p.sexo === "hombre" && <Opciones titulo="Barba y bigote" clave="vello" valores={permitido.vello} actual={p} cambiar={cambiar} />}
            </>
          )}
          {pestana === "pelo" && (
            <>
              <Opciones titulo="Peinado" clave="pelo" valores={permitido.pelo} actual={p} cambiar={cambiar} />
              <Colores titulo="Color del pelo" colores={COLORES_PELO} actual={p.colorPelo} elegir={(colorPelo) => cambiar({ colorPelo })} />
            </>
          )}
          {pestana === "ojos" && (
            <>
              <Opciones titulo="Ojos" clave="ojos" valores={permitido.ojos} actual={p} cambiar={cambiar} />
              <Opciones titulo="Boca" clave="boca" valores={permitido.boca} actual={p} cambiar={cambiar} />
            </>
          )}
          {pestana === "ropa" && (
            <>
              <Opciones
                titulo="Prenda"
                clave="ropa"
                valores={permitido.ropa}
                actual={p}
                cambiar={cambiar}
                soloCara={false}
                bloqueado={candado}
              />
              {p.ropa === "club" ? (
                <p className="rounded-xl border border-[var(--oro)]/30 bg-[var(--oro)]/10 p-3 text-xs text-[var(--oro-claro)]">
                  La playera del Club se gana al llegar a «{nombreNivel(NIVEL_PLAYERA_CLUB)}». Va en azul noche con el logo
                  del Club; el color que elijas se usa en gorras y moños.
                </p>
              ) : (
                clubBloqueada && (
                  <p className="flex items-center gap-2 text-xs text-[var(--ink-3)]">
                    <Lock className="h-3.5 w-3.5 text-[var(--oro)]" /> La playera del Club se desbloquea en el nivel{" "}
                    {NIVEL_PLAYERA_CLUB} («{nombreNivel(NIVEL_PLAYERA_CLUB)}»).
                  </p>
                )
              )}
              <Colores titulo="Color de la ropa" colores={COLORES_ROPA} actual={p.colorRopa} elegir={(colorRopa) => cambiar({ colorRopa })} />
            </>
          )}
          {pestana === "extras" && (
            <>
              <Opciones titulo="En la cabeza" clave="cabeza" valores={permitido.cabeza} actual={p} cambiar={cambiar} bloqueado={candado} />
              <Opciones titulo="En la cara" clave="cara" valores={permitido.cara} actual={p} cambiar={cambiar} bloqueado={candado} />
              <Opciones titulo="En la mano" clave="mano" valores={MANOS} actual={p} cambiar={cambiar} soloCara={false} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
