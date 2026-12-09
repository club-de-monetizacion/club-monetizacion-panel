import { auth } from "@/auth";

/**
 * Una sesión del equipo. Un MIEMBRO (creador verificado del Club) **no** pasa: solo tiene
 * Desafíos, y sus acciones usan `requireSesionDesafios`. Así, aunque alguien llamara a una
 * acción de los tableros a mano, no le sirve de nada.
 */
export async function requireSession() {
  const session = await requireSesionDesafios();
  if (session.user.role === "MIEMBRO") {
    throw new Error("Solo tienes acceso a Desafíos");
  }
  return session;
}

/** Cualquier sesión, también la de un creador verificado. Solo para Desafíos. */
export async function requireSesionDesafios() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("No autenticado");
  }
  return session;
}

export async function requireAdmin() {
  const session = await requireSession();
  if (session.user.role !== "ADMIN") {
    throw new Error("Se requiere rol de administrador");
  }
  return session;
}
