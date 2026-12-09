"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Dices, Loader2, RotateCcw } from "lucide-react";
import { guardarPersonaje } from "@/app/actions/desafios";
import {
  ACCESORIOS,
  BOCAS,
  COLORES_PELO,
  COLORES_ROPA,
  FORMAS,
  NOMBRES,
  OJOS,
  PEINADOS,
  PIELES,
  ROPAS,
  personajeAlAzar,
  type Personaje,
} from "@/lib/personaje";
import { PersonajeSvg } from "./personaje";
import { cn } from "@/lib/utils";

type Pestana = "cara" | "pelo" | "ojos" | "ropa" | "extras";

const PESTANAS: { id: Pestana; texto: string }[] = [
  { id: "cara", texto: "Cara" },
  { id: "pelo", texto: "Pelo" },
  { id: "ojos", texto: "Ojos y boca" },
  { id: "ropa", texto: "Ropa" },
  { id: "extras", texto: "Extras" },
];

/** Una fila de opciones dibujadas con el propio muñeco, para elegir viendo cómo queda. */
function Opciones<K extends keyof Personaje>({
  titulo,
  clave,
  valores,
  actual,
  cambiar,
  soloCara = true,
}: {
  titulo: string;
  clave: K;
  valores: readonly Personaje[K][];
  actual: Personaje;
  cambiar: (cambio: Partial<Personaje>) => void;
  soloCara?: boolean;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-xs font-semibold tracking-wide text-[var(--ink-3)] uppercase">{titulo}</legend>
      <div className="flex flex-wrap gap-2">
        {valores.map((valor) => {
          const elegido = actual[clave] === valor;
          return (
            <button
              key={String(valor)}
              type="button"
              onClick={() => cambiar({ [clave]: valor } as Partial<Personaje>)}
              aria-pressed={elegido}
              className={cn(
                "focus-ring flex w-[76px] flex-col items-center gap-1 rounded-xl border p-1.5 text-[11px] transition",
                elegido
                  ? "border-[var(--oro)] bg-[var(--oro)]/12 text-[var(--oro-claro)]"
                  : "border-[var(--linea)] bg-white/[0.03] text-[var(--ink-2)] hover:border-white/25",
              )}
            >
              <PersonajeSvg
                // Con gorra todos los peinados se verían iguales: la muestra va sin ella.
                personaje={{ ...actual, ...(clave === "pelo" && actual.accesorio === "gorra" ? { accesorio: "ninguno" } : {}), [clave]: valor }}
                tamano={soloCara ? 52 : 44}
                soloCara={soloCara}
              />
              {NOMBRES[String(valor)] ?? String(valor)}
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
            onClick={() => elegir(i)}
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
export function PersonajeEditor({ inicial, nombre }: { inicial: Personaje; nombre: string }) {
  const router = useRouter();
  const [p, setP] = useState(inicial);
  const [pestana, setPestana] = useState<Pestana>("cara");
  const [estado, setEstado] = useState<{ error?: string; ok?: boolean }>({});
  const [pendiente, empezar] = useTransition();

  const cambiar = (cambio: Partial<Personaje>) => {
    setP((x) => ({ ...x, ...cambio }));
    setEstado({});
  };
  const cambiado = JSON.stringify(p) !== JSON.stringify(inicial);

  const guardar = () =>
    empezar(async () => {
      const r = await guardarPersonaje(p);
      if ("error" in r) setEstado({ error: r.error });
      else {
        setEstado({ ok: true });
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
          <button type="button" onClick={() => cambiar(personajeAlAzar())} className="btn-fantasma h-9 flex-1 text-sm">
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
          {pestana === "cara" && (
            <>
              <Colores titulo="Tono de piel" colores={PIELES} actual={p.piel} elegir={(piel) => cambiar({ piel })} />
              <Opciones titulo="Forma de la cara" clave="forma" valores={FORMAS} actual={p} cambiar={cambiar} />
            </>
          )}
          {pestana === "pelo" && (
            <>
              <Opciones titulo="Peinado" clave="pelo" valores={PEINADOS} actual={p} cambiar={cambiar} />
              <Colores titulo="Color del pelo" colores={COLORES_PELO} actual={p.colorPelo} elegir={(colorPelo) => cambiar({ colorPelo })} />
            </>
          )}
          {pestana === "ojos" && (
            <>
              <Opciones titulo="Ojos" clave="ojos" valores={OJOS} actual={p} cambiar={cambiar} />
              <Opciones titulo="Boca" clave="boca" valores={BOCAS} actual={p} cambiar={cambiar} />
            </>
          )}
          {pestana === "ropa" && (
            <>
              <Opciones titulo="Prenda" clave="ropa" valores={ROPAS} actual={p} cambiar={cambiar} soloCara={false} />
              <Colores titulo="Color de la ropa" colores={COLORES_ROPA} actual={p.colorRopa} elegir={(colorRopa) => cambiar({ colorRopa })} />
            </>
          )}
          {pestana === "extras" && (
            <Opciones titulo="Accesorio" clave="accesorio" valores={ACCESORIOS} actual={p} cambiar={cambiar} />
          )}
        </div>
      </div>
    </div>
  );
}
