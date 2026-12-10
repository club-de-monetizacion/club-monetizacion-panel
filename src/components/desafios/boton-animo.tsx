"use client";

import { useState, useTransition } from "react";
import { Flame } from "lucide-react";
import { echarAnimo } from "@/app/actions/desafios";
import { entero } from "@/lib/desafios";
import { sonar } from "@/lib/sonidos";
import { cn } from "@/lib/utils";

/** Las chispas que salen de la flamita: fijas (sin azar) para que no cambien entre pintados. */
const CHISPAS = Array.from({ length: 14 }, (_, i) => {
  const ang = -90 + (i - 6.5) * 13;
  const dist = 46 + (i % 4) * 14;
  return {
    x: Math.cos((ang * Math.PI) / 180) * dist,
    y: Math.sin((ang * Math.PI) / 180) * dist,
    t: (i % 5) * 0.04,
    e: ["🔥", "✨", "🧡", "⭐"][i % 4],
  };
});

/**
 * «Echar ánimos»: la flamita en la ficha de otro creador. Uno al día por persona; el contador
 * es lo que le ha echado la comunidad. Si ya se lo echaste hoy, la flamita se puede pulsar
 * igual (anima y suena), pero no suma.
 */
export function BotonAnimo({
  perfilId,
  nombre,
  animos: inicial,
  animeHoy: hoyInicial,
  propio = false,
}: {
  perfilId: string;
  nombre: string;
  animos: number;
  animeHoy: boolean;
  /** En tu propia ficha solo se ve el contador */
  propio?: boolean;
}) {
  const [animos, setAnimos] = useState(inicial);
  const [hoy, setHoy] = useState(hoyInicial);
  const [estallido, setEstallido] = useState(0);
  const [aviso, setAviso] = useState<string | null>(null);
  const [pendiente, empezar] = useTransition();

  const pulsar = () => {
    setEstallido((n) => n + 1);
    sonar("fuego");
    if (hoy) {
      setAviso("¡Ya le echaste ánimos hoy! Vuelve mañana por otra flamita.");
      return;
    }
    setHoy(true);
    setAnimos((n) => n + 1);
    empezar(async () => {
      const r = await echarAnimo(perfilId);
      if ("error" in r) {
        setHoy(false);
        setAnimos((n) => n - 1);
        setAviso(r.error);
        sonar("no");
        return;
      }
      if (r.animos !== undefined) setAnimos(r.animos);
      setAviso(`¡Le echaste ánimos a ${nombre.split(" ")[0]}!`);
    });
  };

  return (
    <div className="flex flex-col items-center gap-1.5 sm:items-end">
      <div className="flex items-center gap-3">
        {!propio && (
          <button
            type="button"
            onClick={pulsar}
            disabled={pendiente}
            aria-label={`Echar ánimos a ${nombre}`}
            className={cn("boton-animo focus-ring relative", hoy && "boton-animo-hecho")}
          >
            <span key={estallido} className={cn("relative flex items-center gap-2", estallido > 0 && "animo-estalla")}>
              <Flame className="animo-flama h-5 w-5" />
              Echar ánimos
            </span>
            {estallido > 0 && (
              <span key={`c${estallido}`} aria-hidden className="pointer-events-none absolute top-1/2 left-6">
                {CHISPAS.map((c, i) => (
                  <span
                    key={i}
                    className="animo-chispa"
                    style={{ ["--x" as string]: `${c.x}px`, ["--y" as string]: `${c.y}px`, animationDelay: `${c.t}s` }}
                  >
                    {c.e}
                  </span>
                ))}
              </span>
            )}
          </button>
        )}
        <span className="animo-contador" title="Ánimos que le ha echado la comunidad">
          <Flame className="h-4 w-4 text-orange-400" />
          <span key={animos} className="animo-cifra tabular-nums">{entero(animos)}</span>
          <span className="text-[var(--ink-3)]">{animos === 1 ? "ánimo" : "ánimos"}</span>
        </span>
      </div>
      {aviso && <p className="text-xs text-[var(--oro-claro)]" role="status">{aviso}</p>}
    </div>
  );
}
