import { auth } from "@/auth";
import { sesionDesafios } from "@/lib/sesion-desafios";

/**
 * Una sesión del equipo. Un MIEMBRO (creador verificado del Club) **no** pasa: solo tiene
 * Desafíos, y sus acciones usan `requireSesionDesafios`. Así, aunque alguien llamara a una
 * acción de los tableros a mano, no le sirve de nada.
 */
export async function requireSession() {
  const session = await sesionDelEquipo();
  if (session.user.role === "MIEMBRO") {
    throw new Error("Solo tienes acceso a Desafíos");
  }
  return session;
}

/** Una sesión del equipo (Auth.js). Un MIEMBRO no pasa: ver `requireSession`. */
async function sesionDelEquipo() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("No autenticado");
  }
  return session;
}

/**
 * Para Desafíos: cualquier persona que el Club deje entrar (el equipo o una cuenta
 * verificada). Sale de la cookie del Club, no de Auth.js: Desafíos se abre en
 * clubdemonetizacion.com, donde la cookie de Tareas no existe (ver `lib/sesion-desafios.ts`).
 */
export async function requireSesionDesafios() {
  const session = await sesionDesafios();
  if (!session) throw new Error("No autenticado");
  return session;
}

/** Para moderar Desafíos: solo el equipo, también desde clubdemonetizacion.com. */
export async function requireAdminDesafios() {
  const session = await requireSesionDesafios();
  if (session.user.role !== "ADMIN") throw new Error("Se requiere rol de administrador");
  return session;
}

export async function requireAdmin() {
  const session = await requireSession();
  if (session.user.role !== "ADMIN") {
    throw new Error("Se requiere rol de administrador");
  }
  return session;
}
