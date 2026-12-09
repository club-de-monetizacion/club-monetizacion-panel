import Link from "next/link";
import { Gamepad2, Wrench } from "lucide-react";
import { CLUB } from "@/lib/club-sso";
import type { Mantenimiento } from "@/lib/mantenimiento";

/** Lo que ven los creadores mientras Desafíos está en mantenimiento. */
export function MantenimientoAviso({ estado, conVuelta = true }: { estado: Mantenimiento; conVuelta?: boolean }) {
  return (
    <div className="relative grid min-h-[60vh] place-items-center px-4 py-12">
      <div className="glass-panel animate-fade-in w-full max-w-md rounded-3xl p-8 text-center">
        <span className="cir-oro mx-auto h-14 w-14">
          <Wrench className="h-6 w-6" />
        </span>
        <p className="antetitulo mt-5 flex items-center justify-center gap-1.5">
          <Gamepad2 className="h-3.5 w-3.5" /> Desafíos
        </p>
        <h1 className="mt-1 text-2xl font-bold">Estamos haciendo mejoras</h1>
        <p className="mt-2 text-sm text-[var(--ink-2)]">
          {estado.mensaje ?? "Desafíos está en mantenimiento por un rato. Tus páginas, insignias y tu personaje siguen guardados."}
        </p>
        {conVuelta && (
          <a href={CLUB} className="btn-fantasma mt-6 inline-flex h-10 px-4 text-sm">
            Volver al Club
          </a>
        )}
      </div>
    </div>
  );
}

/** La franja que ve el equipo mientras Desafíos está en mantenimiento. */
export function MantenimientoFranja({ base = "/desafios" }: { base?: string }) {
  return (
    <div className="relative z-20 border-b border-amber-400/30 bg-amber-400/10">
      <p className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-2 text-xs text-amber-100">
        <Wrench className="h-3.5 w-3.5 shrink-0" />
        <span>
          <strong>En mantenimiento.</strong> Solo el equipo ve Desafíos; los creadores ven un aviso.
        </span>
        <Link href={`${base}/admin`} className="ml-auto underline underline-offset-2 hover:text-white">
          Quitarlo en Moderación
        </Link>
      </p>
    </div>
  );
}
