"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { alCambiarSonido, despertar, ponerSonido, sonidoActivo } from "@/lib/sonidos";
import { cn } from "@/lib/utils";

/** El altavoz: enciende o apaga los sonidos de Desafíos en este navegador. */
export function SonidoBoton({ className, conTexto = false }: { className?: string; conTexto?: boolean }) {
  // Lo que eligió vive en el navegador: en el servidor se pinta encendido.
  const activo = useSyncExternalStore(alCambiarSonido, sonidoActivo, () => true);
  const Icono = activo ? Volume2 : VolumeX;
  return (
    <button
      type="button"
      onClick={() => ponerSonido(!activo)}
      aria-pressed={activo}
      title={activo ? "Apagar los sonidos" : "Encender los sonidos"}
      aria-label={activo ? "Apagar los sonidos" : "Encender los sonidos"}
      className={cn(
        "focus-ring inline-flex items-center gap-1.5 rounded-xl border border-[var(--linea)] bg-white/[0.03] px-2.5 py-2 text-sm text-[var(--ink-2)] transition hover:text-white",
        className,
      )}
    >
      <Icono className="h-4 w-4" />
      {conTexto && (activo ? "Sonido" : "Sin sonido")}
    </button>
  );
}

/**
 * Despierta el audio con el primer toque en la página: los navegadores no dejan sonar nada
 * antes. Así el sonido del logro (que llega después de guardar) sí se oye.
 */
export function DespertadorSonido() {
  useEffect(() => {
    const una = () => {
      despertar();
      window.removeEventListener("pointerdown", una);
      window.removeEventListener("keydown", una);
    };
    window.addEventListener("pointerdown", una);
    window.addEventListener("keydown", una);
    return () => {
      window.removeEventListener("pointerdown", una);
      window.removeEventListener("keydown", una);
    };
  }, []);
  return null;
}
