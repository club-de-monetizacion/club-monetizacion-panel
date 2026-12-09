/**
 * El modo mantenimiento de Desafíos. Mientras está puesto, solo el equipo (ADMIN) ve y
 * usa Desafíos; los demás ven un aviso, y sus acciones que escriben se rechazan. Así se
 * pueden hacer cambios sin que nadie anote cifras a medias. Lo ponen y lo quitan los
 * administradores desde Moderación, sin desplegar nada.
 */
import { cache } from "react";
import { prisma } from "@/lib/prisma";

export const CLAVE_MANTENIMIENTO = "desafios.mantenimiento";

export type Mantenimiento = {
  activo: boolean;
  /** Lo que leen los creadores mientras tanto (opcional) */
  mensaje: string | null;
  desde: string | null;
  por: string | null;
};

const APAGADO: Mantenimiento = { activo: false, mensaje: null, desde: null, por: null };

/** Una sola lectura por petición, aunque la pidan el layout, la página y una acción. */
export const estadoMantenimiento = cache(async (): Promise<Mantenimiento> => {
  try {
    const fila = await prisma.ajusteApp.findUnique({ where: { clave: CLAVE_MANTENIMIENTO } });
    if (!fila || typeof fila.valor !== "object" || fila.valor === null) return APAGADO;
    const v = fila.valor as Record<string, unknown>;
    return {
      activo: v.activo === true,
      mensaje: typeof v.mensaje === "string" && v.mensaje.trim() ? v.mensaje : null,
      desde: typeof v.desde === "string" ? v.desde : null,
      por: fila.actualizadoPor,
    };
  } catch {
    // Si la tabla aún no existe o la base no contesta, Desafíos sigue abierto: un fallo
    // al leer este ajuste no debe dejar fuera a todo el mundo.
    return APAGADO;
  }
});
