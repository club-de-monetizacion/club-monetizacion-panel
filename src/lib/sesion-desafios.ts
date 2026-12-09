/**
 * QUIÉN ESTÁ MIRANDO DESAFÍOS
 *
 * Desafíos se abre en clubdemonetizacion.com/desafios: la web del Club le pasa esas rutas a
 * esta app (un «rewrite» de Vercel, como las multi-zonas de Next). Allí no existe la cookie
 * de sesión de Auth.js, que es solo de tareas.clubdemonetizacion.com; la que sí llega es la
 * del Club (`club_sesion`, de todo el dominio). Así que Desafíos no mira Auth.js: le pregunta
 * al Club por esa cookie, igual que hace `authorize` al entrar a Tareas, y da el mismo papel
 * (`papelEnDesafios`: ADMIN el equipo, MIEMBRO una cuenta verificada, nadie más).
 *
 * La respuesta del Club se guarda 30 s (`preguntaAlClub`), así que navegar no cuesta una
 * llamada al Club por página.
 */
import { cache } from "react";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { CLUB, GALLETA, aEntrarEnElClub, papelEnDesafios, preguntaAlClub } from "@/lib/club-sso";
import type { Role } from "@prisma/client";

export type SesionDesafios = {
  user: { id: string; role: Role; name: string | null; email: string; image: string | null };
};

/** La dirección de Desafíos en el Club (a donde se vuelve tras entrar). */
export const DESAFIOS_EN_EL_CLUB = CLUB + "/desafios";

/**
 * A dónde va quien no puede ver Desafíos. Sin sesión del Club: a su acceso, que al entrar
 * devuelve aquí. Con sesión pero sin permiso (sin verificar), o si el Club no contesta: a
 * la portada del Club. ⚠️ No al acceso: el Club lo devolvería aquí y daría vueltas.
 */
export async function entrarADesafios(ruta = "/desafios"): Promise<string> {
  const valor = (await cookies()).get(GALLETA)?.value ?? "";
  if (!valor) return aEntrarEnElClub(CLUB + ruta);
  const r = await preguntaAlClub(valor);
  return r.estado === "fuera" ? aEntrarEnElClub(CLUB + ruta) : CLUB;
}

export const sesionDesafios = cache(async (): Promise<SesionDesafios | null> => {
  const valor = (await cookies()).get(GALLETA)?.value ?? "";
  if (!valor) return null;
  const r = await preguntaAlClub(valor);
  if (r.estado !== "dentro") return null;
  const papel = papelEnDesafios(r.quien.rol, r.quien.verificada);
  if (!papel) return null;

  const { email, nombre, foto } = r.quien;
  let persona = await prisma.user.findUnique({
    where: { email },
    select: { id: true, role: true, name: true, image: true },
  });
  if (!persona) {
    // Como al entrar a Tareas: la persona se identifica por su correo.
    persona = await prisma.user.create({
      data: { email, name: nombre || email, role: papel, image: foto || null },
      select: { id: true, role: true, name: true, image: true },
    });
  } else if (persona.role !== papel) {
    // El papel lo decide el Club: si cambió allá, cambia aquí.
    persona = await prisma.user.update({
      where: { email },
      data: { role: papel },
      select: { id: true, role: true, name: true, image: true },
    });
  }
  return {
    user: {
      id: persona.id,
      role: persona.role,
      name: persona.name || nombre || null,
      email,
      image: persona.image || foto || null,
    },
  };
});
