"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Power, Wrench } from "lucide-react";
import { cambiarMantenimiento } from "@/app/actions/desafios";
import type { Mantenimiento } from "@/lib/mantenimiento";
import { fechaCorta } from "@/lib/desafios";

/**
 * El interruptor del modo mantenimiento, para el equipo. Con él puesto, los creadores ven un
 * aviso en vez de Desafíos y no pueden anotar nada; el equipo sigue entrando para trabajar.
 */
export function MantenimientoControl({ estado }: { estado: Mantenimiento }) {
  const router = useRouter();
  const [mensaje, setMensaje] = useState(estado.mensaje ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pendiente, empezar] = useTransition();

  const cambiar = (activo: boolean) =>
    empezar(async () => {
      setError(null);
      const r = await cambiarMantenimiento({ activo, mensaje });
      if ("error" in r) setError(r.error);
      else router.refresh();
    });

  return (
    <section
      className={
        estado.activo
          ? "rounded-2xl border border-amber-400/40 bg-amber-400/[0.07] p-5"
          : "glass-panel rounded-2xl p-5"
      }
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Wrench className="h-5 w-5 text-[var(--oro)]" /> Modo mantenimiento
          </h2>
          <p className="mt-1 max-w-xl text-sm text-[var(--ink-2)]">
            {estado.activo
              ? `Puesto${estado.desde ? ` desde el ${fechaCorta(estado.desde)}` : ""}${estado.por ? ` por ${estado.por}` : ""}. Los creadores ven el aviso y no pueden anotar nada; el equipo sigue entrando.`
              : "Desafíos está abierto. Ponlo en mantenimiento antes de hacer cambios: los creadores verán un aviso y solo el equipo podrá entrar."}
          </p>
        </div>
        <span className={estado.activo ? "chip border-amber-400/50 text-amber-200" : "chip"}>
          {estado.activo ? "En mantenimiento" : "Abierto"}
        </span>
      </div>

      <label className="mt-4 block text-xs font-semibold tracking-wide text-[var(--ink-3)] uppercase" htmlFor="aviso-mant">
        Aviso para los creadores (opcional)
      </label>
      <textarea
        id="aviso-mant"
        value={mensaje}
        onChange={(e) => setMensaje(e.target.value)}
        maxLength={280}
        rows={2}
        placeholder="Ej.: Estamos estrenando la plaza. Volvemos hoy a las 6 de la tarde."
        className="mt-1.5 w-full rounded-xl border border-[var(--linea)] bg-white/[0.03] px-3 py-2 text-sm outline-none focus:border-[var(--oro)]/60"
      />

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {estado.activo ? (
          <>
            <button type="button" onClick={() => cambiar(false)} disabled={pendiente} className="btn-oro h-10 px-4 text-sm disabled:opacity-50">
              {pendiente ? <Loader2 className="h-4 w-4 animate-spin" /> : <Power className="h-4 w-4" />} Quitar el mantenimiento
            </button>
            <button type="button" onClick={() => cambiar(true)} disabled={pendiente} className="btn-fantasma h-10 px-4 text-sm disabled:opacity-50">
              Guardar el aviso
            </button>
          </>
        ) : (
          <button type="button" onClick={() => cambiar(true)} disabled={pendiente} className="btn-oro h-10 px-4 text-sm disabled:opacity-50">
            {pendiente ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wrench className="h-4 w-4" />} Poner en mantenimiento
          </button>
        )}
        {error && <span className="text-sm text-red-300">{error}</span>}
      </div>
    </section>
  );
}
