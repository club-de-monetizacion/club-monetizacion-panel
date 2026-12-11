/**
 * El personaje de cada creador en la plaza de Desafíos: un muñeco sencillo, cabezón, que
 * cada quien arma con su sexo, cara, pelo, ojos, boca, ropa, extras (en la cabeza, en la
 * cara y en la mano) y sus colores.
 *
 * Se guarda en `PerfilCreador.personaje` como JSON con estas claves. El catálogo vive en
 * el código: añadir un peinado o un color no pide migrar nada, y lo que no se reconoce al
 * leer se cambia por algo válido (`normalizarPersonaje`).
 *
 * Hay piezas **solo de hombre** (barba, cejas pobladas, traje…) y **solo de mujer**
 * (melena, trenzas, pestañas, labios pintados, vestido…): `PERMITIDO` dice cuáles.
 * Caras, pieles, peinados, ojos y bocas están **siempre desbloqueados**. Las prendas de los
 * niveles del Club **se ganan** (`NIVEL_PIEZA`): la playera del Club en «Creador», y de ahí
 * para arriba una por nivel, cada una con su efecto (`efectosDe`): estela en Constante e
 * Influyente, destello en Estrella y Referente, aura en Titán y Leyenda. El servidor lo
 * comprueba al guardar (`nivelRequerido`).
 */
import { z } from "zod";

// Se añade siempre al final: lo guardado es la posición en la lista.
export const PIELES = [
  "#ffe0c7", "#f6c9a0", "#e8b083", "#d29468", "#b5764c", "#8d5634", "#6b3e24", "#4a2a18",
  "#fff1e6", "#f1c27d", "#c68642", "#3b2416",
] as const;
export const COLORES_PELO = [
  "#1d1714", "#4a3020", "#8a5a33", "#c9873e", "#e8c36a", "#b8b8c0", "#d94f5c", "#4f7bd9", "#7c5cd6", "#3fb59a",
  "#f2efe8", "#ff8fc7", "#ff7a2f", "#9be15d",
] as const;
export const COLORES_ROPA = [
  "#e2b13c", "#3d6fd9", "#d9474f", "#2fa36b", "#8e5bd8", "#f08a3c", "#e6e9f2", "#2b2f45", "#e46fa5", "#28b5c9",
] as const;

export const SEXOS = ["hombre", "mujer"] as const;
export const FORMAS = ["redonda", "ovalada", "cuadrada", "corazon", "alargada"] as const;
export const PEINADOS = [
  "corto", "lado", "degradado", "cresta", "rapado", "rizado", "calvo",
  "largo", "melena", "ondas", "coleta", "trenzas", "mono",
  "afro", "rastas", "chongo", "bob", "chonguitos", "flequillo",
  "tupe", "despeinado", "media", "colitas", "trenzalado",
] as const;
export const OJOS = ["puntos", "grandes", "felices", "guino", "serios", "cejudos", "pestanas", "delineados", "brillantes", "dormilones"] as const;
export const BOCAS = ["sonrisa", "risa", "abierta", "neutra", "labios", "beso", "lengua", "sonrisota"] as const;
export const VELLOS = ["ninguno", "bigote", "barba", "candado"] as const;
export const ROPAS = [
  "camiseta", "sudadera", "camisa", "chaqueta", "saco", "blusa", "vestido", "club",
  "constante", "influyente", "titan",
  "rayas", "deportiva", "mezclilla", "hawaiana", "overol", "sueter",
] as const;
export const CABEZAS = [
  "ninguno", "gorra", "gorro", "sombrero", "audifonos", "corona", "lazo", "diadema",
  "brote", "safari", "estrella", "leyenda",
  "bandana", "boina", "visera", "flor", "gorrareves",
] as const;
export const CARAS = ["ninguno", "lentes", "redondos", "sol", "pecas", "aretes", "referente", "gamer", "vr", "curita", "lunar"] as const;
export const MANOS = ["ninguno", "celular", "camara", "microfono", "claqueta", "cafe", "laptop", "trofeo", "aroluz", "billetes", "control", "tablet"] as const;

export type Sexo = (typeof SEXOS)[number];

/** La playera del Club se desbloquea en este nivel («Creador»). */
export const NIVEL_PLAYERA_CLUB = 4;

/**
 * Las piezas que se ganan subiendo de nivel, cada una con el tema de su nivel del Club.
 * Lo que no está aquí está siempre desbloqueado.
 */
export const NIVEL_PIEZA: Record<string, number> = {
  brote: 2, // Brote: un brotecito en la cabeza
  safari: 3, // Explorador: sombrero de explorador
  club: NIVEL_PLAYERA_CLUB, // Creador: la playera del Club
  constante: 5, // Constante: chaqueta con estela de fuego
  influyente: 6, // Influyente: chaqueta de lentejuelas con estela de corazones
  estrella: 7, // Estrella: tiara de estrella con destello
  referente: 8, // Referente: gafas de oro con destello
  titan: 9, // Titán: armadura con capa y aura eléctrica
  leyenda: 10, // Leyenda: corona de fuego flotante y aura holográfica
};

/** Lo que dice cada pieza ganada al desbloquearla. */
export const EFECTO_PIEZA: Record<string, string> = {
  constante: "Estela de fuego",
  influyente: "Estela de corazones",
  estrella: "Destello de estrella",
  referente: "Destello dorado",
  titan: "Aura eléctrica y capa",
  leyenda: "Aura holográfica",
};

/** El nivel que pide un personaje para poder llevarlo (1 si no lleva nada ganado). */
export function nivelRequerido(p: Pick<Personaje, "ropa" | "cabeza" | "cara" | "mano">): number {
  return Math.max(1, ...[p.ropa, p.cabeza, p.cara, p.mano].map((v) => NIVEL_PIEZA[v] ?? 1));
}

export type Efectos = {
  estela: "constante" | "influyente" | null;
  destello: "estrella" | "referente" | null;
  aura: "titan" | "leyenda" | null;
};

/** Los efectos que traen las piezas ganadas que lleva puestas. */
export function efectosDe(p: Pick<Personaje, "ropa" | "cabeza" | "cara">): Efectos {
  return {
    estela: p.ropa === "constante" || p.ropa === "influyente" ? p.ropa : null,
    destello: p.cabeza === "estrella" ? "estrella" : p.cara === "referente" ? "referente" : null,
    aura: p.cabeza === "leyenda" ? "leyenda" : p.ropa === "titan" ? "titan" : null,
  };
}

/** Qué piezas puede llevar cada quien. Lo que no está aquí es para los dos. */
export const PERMITIDO: Record<Sexo, {
  pelo: readonly (typeof PEINADOS)[number][];
  ojos: readonly (typeof OJOS)[number][];
  boca: readonly (typeof BOCAS)[number][];
  vello: readonly (typeof VELLOS)[number][];
  ropa: readonly (typeof ROPAS)[number][];
  cabeza: readonly (typeof CABEZAS)[number][];
  cara: readonly (typeof CARAS)[number][];
}> = {
  hombre: {
    pelo: ["corto", "lado", "degradado", "tupe", "despeinado", "cresta", "rapado", "rizado", "media", "afro", "rastas", "chongo", "calvo"],
    ojos: ["puntos", "grandes", "felices", "guino", "serios", "cejudos", "brillantes", "dormilones"],
    boca: ["sonrisa", "risa", "abierta", "neutra", "sonrisota", "lengua"],
    vello: ["ninguno", "bigote", "barba", "candado"],
    ropa: ["camiseta", "sudadera", "camisa", "chaqueta", "saco", "rayas", "deportiva", "mezclilla", "hawaiana", "overol", "sueter", "club", "constante", "influyente", "titan"],
    cabeza: ["ninguno", "gorra", "gorrareves", "gorro", "sombrero", "boina", "bandana", "visera", "audifonos", "corona", "brote", "safari", "estrella", "leyenda"],
    cara: ["ninguno", "lentes", "redondos", "sol", "gamer", "vr", "pecas", "curita", "lunar", "referente"],
  },
  mujer: {
    pelo: ["largo", "melena", "ondas", "coleta", "trenzas", "trenzalado", "colitas", "mono", "bob", "media", "chonguitos", "flequillo", "afro", "rastas", "rizado"],
    ojos: ["pestanas", "delineados", "brillantes", "puntos", "grandes", "felices", "guino", "dormilones"],
    boca: ["sonrisa", "labios", "beso", "risa", "abierta", "sonrisota", "lengua"],
    vello: ["ninguno"],
    ropa: ["camiseta", "blusa", "vestido", "sudadera", "chaqueta", "rayas", "deportiva", "mezclilla", "hawaiana", "overol", "sueter", "club", "constante", "influyente", "titan"],
    cabeza: ["ninguno", "lazo", "diadema", "flor", "gorra", "gorrareves", "gorro", "sombrero", "boina", "bandana", "visera", "audifonos", "corona", "brote", "safari", "estrella", "leyenda"],
    cara: ["ninguno", "aretes", "lentes", "redondos", "sol", "gamer", "vr", "pecas", "curita", "lunar", "referente"],
  },
};

export const NOMBRES: Record<string, string> = {
  hombre: "Hombre", mujer: "Mujer",
  redonda: "Redonda", ovalada: "Ovalada", cuadrada: "Cuadrada", corazon: "Corazón", alargada: "Alargada",
  afro: "Afro", rastas: "Rastas", chongo: "Chongo", bob: "Bob", chonguitos: "Chonguitos", flequillo: "Flequillo",
  brillantes: "Brillantes", dormilones: "Dormilones", lengua: "Lengua", sonrisota: "Sonrisota",
  constante: "Chaqueta Constante", influyente: "Chaqueta Influyente", titan: "Armadura Titán",
  brote: "Brote", safari: "Explorador", estrella: "Tiara Estrella", leyenda: "Corona Leyenda", referente: "Gafas Referente",
  corto: "Corto", lado: "De lado", degradado: "Degradado", cresta: "Cresta", rapado: "Rapado", calvo: "Sin pelo",
  largo: "Largo", melena: "Melena", ondas: "Ondas", coleta: "Coleta", trenzas: "Trenzas",
  mono: "Moño", rizado: "Rizado",
  puntos: "Puntitos", grandes: "Grandes", felices: "Felices", guino: "Guiño", serios: "Serios",
  cejudos: "Cejas pobladas", pestanas: "Pestañas", delineados: "Delineados",
  sonrisa: "Sonrisa", risa: "Risa", abierta: "Asombro", neutra: "Tranquila", labios: "Labios pintados", beso: "Beso",
  bigote: "Bigote", barba: "Barba", candado: "Candado",
  camiseta: "Camiseta", sudadera: "Sudadera", camisa: "Camisa", chaqueta: "Chaqueta", saco: "Traje",
  blusa: "Blusa", vestido: "Vestido", club: "Playera del Club",
  ninguno: "Nada",
  gorra: "Gorra", gorro: "Gorro", sombrero: "Sombrero", audifonos: "Audífonos", corona: "Corona",
  lazo: "Moño", diadema: "Diadema",
  lentes: "Lentes", redondos: "Redondos", sol: "De sol", pecas: "Pecas", aretes: "Aretes",
  tupe: "Tupé", despeinado: "Despeinado", media: "Media melena", colitas: "Colitas", trenzalado: "Trenza de lado",
  rayas: "Rayas", deportiva: "Jersey", mezclilla: "Mezclilla", hawaiana: "Hawaiana", overol: "Overol", sueter: "Suéter",
  bandana: "Bandana", boina: "Boina", visera: "Visera", flor: "Flor", gorrareves: "Gorra al revés",
  gamer: "Pixel", vr: "Lentes VR", curita: "Curita", lunar: "Lunar",
  laptop: "Laptop", trofeo: "Trofeo", aroluz: "Aro de luz", billetes: "Billetes", control: "Control", tablet: "Tablet",
  celular: "Celular", camara: "Cámara", microfono: "Micrófono", claqueta: "Claqueta", cafe: "Café",
};

const indice = (max: number) => z.number().int().min(0).max(max - 1);

const forma = z.object({
  sexo: z.enum(SEXOS),
  piel: indice(PIELES.length),
  forma: z.enum(FORMAS),
  pelo: z.enum(PEINADOS),
  colorPelo: indice(COLORES_PELO.length),
  ojos: z.enum(OJOS),
  boca: z.enum(BOCAS),
  vello: z.enum(VELLOS),
  ropa: z.enum(ROPAS),
  colorRopa: indice(COLORES_ROPA.length),
  cabeza: z.enum(CABEZAS),
  cara: z.enum(CARAS),
  mano: z.enum(MANOS),
});

export type Personaje = z.infer<typeof forma>;

/** Las piezas que dependen del sexo. */
const DEL_SEXO = ["pelo", "ojos", "boca", "vello", "ropa", "cabeza", "cara"] as const;

/** Lo que llega del navegador al guardar: cada pieza debe poder llevarla ese sexo. */
export const personajeSchema = forma.superRefine((p, ctx) => {
  for (const clave of DEL_SEXO) {
    if (!(PERMITIDO[p.sexo][clave] as readonly string[]).includes(p[clave])) {
      ctx.addIssue({ code: "custom", path: [clave], message: "Esa pieza no va con ese personaje" });
    }
  }
});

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

/**
 * Cambia lo que no va con su sexo por algo que sí. Se usa al leer de la base, al cambiar
 * de sexo en el editor y antes de guardar.
 */
export function ajustarASexo(p: Personaje): Personaje {
  const salida = { ...p };
  const permitido = PERMITIDO[p.sexo];
  for (const clave of DEL_SEXO) {
    const lista = permitido[clave] as readonly string[];
    if (!lista.includes(salida[clave])) (salida as Record<string, unknown>)[clave] = lista[0];
  }
  return salida;
}

/** Un personaje al azar. Con semilla sale siempre el mismo (el de quien aún no diseñó el suyo). */
export function personajeAlAzar(semilla?: string): Personaje {
  const r = semilla ? azarCon(semilla) : Math.random;
  const sexo = elegir(SEXOS, r);
  const p = PERMITIDO[sexo];
  return {
    sexo,
    piel: Math.floor(r() * PIELES.length),
    forma: elegir(FORMAS, r),
    pelo: elegir(p.pelo.filter((x) => x !== "calvo"), r),
    colorPelo: Math.floor(r() * 6), // al azar, solo colores de pelo naturales
    ojos: elegir(p.ojos, r),
    boca: elegir(p.boca.filter((x) => x !== "abierta" && x !== "beso"), r),
    vello: sexo === "hombre" ? elegir(["ninguno", "ninguno", "ninguno", "bigote", "barba", "candado"] as const, r) : "ninguno",
    // La playera del Club no sale sola: se gana.
    ropa: elegir(p.ropa.filter((x) => !NIVEL_PIEZA[x]), r),
    colorRopa: Math.floor(r() * COLORES_ROPA.length),
    // La corona tampoco: es para quien la elige.
    cabeza: elegir(["ninguno", "ninguno", "ninguno", "gorra", "gorro", "audifonos"] as const, r),
    cara: elegir(["ninguno", "ninguno", "ninguno", "lentes", "pecas"] as const, r),
    mano: elegir(["ninguno", "ninguno", "ninguno", "celular", "cafe"] as const, r),
  };
}

/** Del personaje de antes (un solo «accesorio», sin sexo) a las piezas de ahora. */
function desdeAntes(crudo: Record<string, unknown>): Record<string, unknown> {
  const salida = { ...crudo };
  const acc = crudo.accesorio;
  if (crudo.cabeza === undefined && (acc === "gorra" || acc === "audifonos" || acc === "corona")) salida.cabeza = acc;
  if (crudo.cara === undefined && acc === "lentes") salida.cara = "lentes";
  if (crudo.cabeza === undefined && salida.cabeza === undefined) salida.cabeza = "ninguno";
  if (crudo.cara === undefined && salida.cara === undefined) salida.cara = "ninguno";
  if (crudo.mano === undefined) salida.mano = "ninguno";
  if (crudo.vello === undefined) salida.vello = "ninguno";
  // Quien lo armó antes de que hubiera sexo: lo dice su peinado.
  if (crudo.sexo === undefined && typeof crudo.pelo === "string") {
    salida.sexo = ["largo", "coleta", "mono"].includes(crudo.pelo) ? "mujer" : "hombre";
  }
  return salida;
}

/**
 * Lo que haya en la base, convertido en un personaje válido. Lo que falta o no se
 * reconoce se rellena con el de su semilla, así un catálogo que cambia no rompe a nadie.
 */
export function normalizarPersonaje(guardado: unknown, semilla: string): Personaje {
  const base = personajeAlAzar(semilla);
  if (!guardado || typeof guardado !== "object") return base;
  const crudo = desdeAntes(guardado as Record<string, unknown>);
  const salida = { ...base } as Record<string, unknown>;
  for (const clave of Object.keys(forma.shape) as (keyof Personaje)[]) {
    const campo = forma.shape[clave].safeParse(crudo[clave]);
    if (campo.success) salida[clave] = campo.data;
  }
  return ajustarASexo(salida as Personaje);
}

/**
 * El personaje de Diego, que guía el recorrido de bienvenida. Sacado de su foto: pelo negro
 * en degradado con volumen arriba, cejas marcadas, sin barba, sonrisa tranquila y la
 * playera negra del Club con el logo blanco.
 */
export const PERSONAJE_DIEGO: Personaje = {
  sexo: "hombre",
  piel: 2,
  forma: "ovalada",
  pelo: "degradado",
  colorPelo: 0,
  ojos: "cejudos",
  boca: "sonrisa",
  vello: "ninguno",
  ropa: "club",
  colorRopa: 7,
  cabeza: "ninguno",
  cara: "ninguno",
  mano: "ninguno",
};
