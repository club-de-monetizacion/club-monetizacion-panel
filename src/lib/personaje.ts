/**
 * El personaje de cada creador en la plaza de Desafíos: un muñeco sencillo, cabezón, que
 * cada quien arma con cara, pelo, ojos, boca, ropa, un accesorio y sus colores.
 *
 * Se guarda en `PerfilCreador.personaje` como JSON con estas claves. El catálogo vive en
 * el código: añadir un peinado o un color no pide migrar nada, y lo que no se reconoce al
 * leer se cambia por la primera opción (`normalizarPersonaje`).
 */
import { z } from "zod";

export const PIELES = ["#ffe0c7", "#f6c9a0", "#e8b083", "#d29468", "#b5764c", "#8d5634", "#6b3e24", "#4a2a18"] as const;
export const COLORES_PELO = [
  "#1d1714", "#4a3020", "#8a5a33", "#c9873e", "#e8c36a", "#b8b8c0", "#d94f5c", "#4f7bd9", "#7c5cd6", "#3fb59a",
] as const;
export const COLORES_ROPA = [
  "#e2b13c", "#3d6fd9", "#d9474f", "#2fa36b", "#8e5bd8", "#f08a3c", "#e6e9f2", "#2b2f45", "#e46fa5", "#28b5c9",
] as const;

export const FORMAS = ["redonda", "ovalada", "cuadrada"] as const;
export const PEINADOS = ["corto", "largo", "rizado", "coleta", "mono", "cresta", "rapado", "calvo"] as const;
export const OJOS = ["puntos", "grandes", "felices", "guino", "serios"] as const;
export const BOCAS = ["sonrisa", "risa", "abierta", "neutra"] as const;
export const ROPAS = ["camiseta", "sudadera", "camisa", "chaqueta"] as const;
export const ACCESORIOS = ["ninguno", "lentes", "gorra", "audifonos", "corona"] as const;

export const NOMBRES: Record<string, string> = {
  redonda: "Redonda", ovalada: "Ovalada", cuadrada: "Cuadrada",
  corto: "Corto", largo: "Largo", rizado: "Rizado", coleta: "Coleta", mono: "Moño",
  cresta: "Cresta", rapado: "Rapado", calvo: "Sin pelo",
  puntos: "Puntitos", grandes: "Grandes", felices: "Felices", guino: "Guiño", serios: "Serios",
  sonrisa: "Sonrisa", risa: "Risa", abierta: "Asombro", neutra: "Tranquila",
  camiseta: "Camiseta", sudadera: "Sudadera", camisa: "Camisa", chaqueta: "Chaqueta",
  ninguno: "Nada", lentes: "Lentes", gorra: "Gorra", audifonos: "Audífonos", corona: "Corona",
};

const indice = (max: number) => z.number().int().min(0).max(max - 1);

export const personajeSchema = z.object({
  piel: indice(PIELES.length),
  forma: z.enum(FORMAS),
  pelo: z.enum(PEINADOS),
  colorPelo: indice(COLORES_PELO.length),
  ojos: z.enum(OJOS),
  boca: z.enum(BOCAS),
  ropa: z.enum(ROPAS),
  colorRopa: indice(COLORES_ROPA.length),
  accesorio: z.enum(ACCESORIOS),
});

export type Personaje = z.infer<typeof personajeSchema>;

/** Un número estable a partir de un texto (el id del perfil). */
function hash(texto: string): number {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Un generador pseudoaleatorio con semilla, para que el mismo id dé el mismo muñeco. */
export function azarCon(semilla: string) {
  let s = hash(semilla) || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

const elegir = <T,>(lista: readonly T[], r: () => number): T => lista[Math.floor(r() * lista.length)];

/** Un personaje al azar. Con semilla sale siempre el mismo (el de quien aún no diseñó el suyo). */
export function personajeAlAzar(semilla?: string): Personaje {
  const r = semilla ? azarCon(semilla) : Math.random;
  return {
    piel: Math.floor(r() * PIELES.length),
    forma: elegir(FORMAS, r),
    pelo: elegir(PEINADOS.filter((p) => p !== "calvo"), r),
    colorPelo: Math.floor(r() * 6),   // al azar, solo colores de pelo naturales
    ojos: elegir(OJOS, r),
    boca: elegir(["sonrisa", "risa", "sonrisa", "neutra"] as const, r),
    ropa: elegir(ROPAS, r),
    colorRopa: Math.floor(r() * COLORES_ROPA.length),
    // La corona no sale sola: es para quien la elige.
    accesorio: elegir(["ninguno", "ninguno", "ninguno", "lentes", "gorra", "audifonos"] as const, r),
  };
}

/**
 * Lo que haya en la base, convertido en un personaje válido. Lo que falta o no se
 * reconoce se rellena con el de su semilla, así un catálogo que cambia no rompe a nadie.
 */
export function normalizarPersonaje(guardado: unknown, semilla: string): Personaje {
  const base = personajeAlAzar(semilla);
  if (!guardado || typeof guardado !== "object") return base;
  const crudo = guardado as Record<string, unknown>;
  const salida = { ...base } as Record<string, unknown>;
  for (const clave of Object.keys(personajeSchema.shape) as (keyof Personaje)[]) {
    const campo = personajeSchema.shape[clave].safeParse(crudo[clave]);
    if (campo.success) salida[clave] = campo.data;
  }
  return salida as Personaje;
}
