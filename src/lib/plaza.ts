/**
 * Cómo se arma la plaza de Desafíos: qué zona se mira, quién está en la zona VIP y qué
 * gente pasea por ella esta vez. Es puro (sin base de datos): recibe las filas de la tabla,
 * que ya vienen sin lo que cada quien ocultó (`filasDeLaTabla`).
 *
 * Con mucha gente no caben todos: cada visita sale una cantidad distinta, elegida al azar.
 * El azar va con semilla (`s` en la dirección), así «Ver a otros» cambia la gente y recargar
 * la misma dirección no la baraja de nuevo.
 */
import type { RedSocial } from "@prisma/client";
import type { FilaTabla } from "@/lib/desafios-data";
import { azarCon } from "@/lib/personaje";

export type Zona = "central" | "youtube" | "tiktok" | "instagram" | "facebook";

export const ZONAS: { id: Zona; nombre: string; red: RedSocial | null }[] = [
  { id: "central", nombre: "Plaza central", red: null },
  { id: "youtube", nombre: "Plaza YouTube", red: "YOUTUBE" },
  { id: "tiktok", nombre: "Plaza TikTok", red: "TIKTOK" },
  { id: "instagram", nombre: "Plaza Instagram", red: "INSTAGRAM" },
  { id: "facebook", nombre: "Plaza Facebook", red: "FACEBOOK" },
];

export const zonaDe = (z?: string): Zona => ZONAS.find((x) => x.id === z)?.id ?? "central";

/** Cuántos suben a la zona VIP. */
const VIP = 5;
/** Cuánta gente pasea cada vez: entre estos dos, al azar. */
const MIN_GENTE = 8;
const MAX_GENTE = 22;
/** Con una búsqueda se enseñan todos los que coinciden, hasta este tope. */
const MAX_BUSQUEDA = 40;

export type Plaza = {
  zona: Zona;
  /** El fundador (Diego), en su palco: está en todas las plazas y no compite */
  fundador: FilaTabla | null;
  vip: FilaTabla[];
  gente: FilaTabla[];
  /** Cuántos hay en la zona en total (VIP incluidos) */
  total: number;
  /** Cuántos hay en cada zona, para las pestañas */
  conteos: Record<Zona, number>;
  /** Si `gente` es una muestra (no caben todos) */
  esMuestra: boolean;
  /** Con búsqueda: cuántos coinciden, contando a los de la zona VIP */
  coincidencias: number;
};

const seguidoresEn = (f: FilaTabla, red: RedSocial) => f.redes.find((r) => r.red === red)?.seguidores ?? -1;

export function armarPlaza(
  conFundador: FilaTabla[],
  { zona, semilla, busca, mioId }: { zona: Zona; semilla: string; busca?: string; mioId?: string | null },
): Plaza {
  const fundador = conFundador.find((f) => f.fundador) ?? null;
  const todas = conFundador.filter((f) => !f.fundador);
  const red = ZONAS.find((z) => z.id === zona)!.red;
  const enZona = red ? todas.filter((f) => f.redesPresentes.includes(red)) : todas;

  const conteos = Object.fromEntries(
    ZONAS.map((z) => [z.id, z.red ? todas.filter((f) => f.redesPresentes.includes(z.red!)).length : todas.length]),
  ) as Record<Zona, number>;

  // La zona VIP: en la central, los de más puntos; en la de cada red, los de más seguidores
  // **en esa red**. Quien oculta sus cifras no entra en la de una red: su sitio delataría
  // cuántos tiene.
  const vip = red
    ? enZona
        .filter((f) => seguidoresEn(f, red) > 0)
        .sort((a, b) => seguidoresEn(b, red) - seguidoresEn(a, red))
        .slice(0, VIP)
    : [...enZona].filter((f) => f.puntos > 0).sort((a, b) => b.puntos - a.puntos).slice(0, VIP);
  const enVip = new Set(vip.map((f) => f.id));
  const resto = enZona.filter((f) => !enVip.has(f.id));

  const filtro = busca?.trim().toLowerCase();
  if (filtro) {
    const coincide = (f: FilaTabla) =>
      f.nombre.toLowerCase().includes(filtro) || (f.nicho ?? "").toLowerCase().includes(filtro);
    const gente = resto.filter(coincide).slice(0, MAX_BUSQUEDA);
    const coincidencias = gente.length + vip.filter(coincide).length;
    return { zona, fundador, vip, gente, total: enZona.length, conteos, esMuestra: false, coincidencias };
  }

  // Barajar con semilla (Fisher-Yates) y quedarse con una cantidad que cambia cada vez.
  const r = azarCon(`${zona}:${semilla}`);
  const barajada = [...resto];
  for (let i = barajada.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [barajada[i], barajada[j]] = [barajada[j], barajada[i]];
  }
  const cuantos = Math.min(barajada.length, MIN_GENTE + Math.floor(r() * (MAX_GENTE - MIN_GENTE + 1)));
  const gente = barajada.slice(0, cuantos);
  // Quien mira siempre se encuentra a sí mismo en la plaza donde está.
  const yo = resto.find((f) => f.id === mioId);
  if (yo && !gente.includes(yo)) gente[gente.length - 1] = yo;

  return { zona, fundador, vip, gente, total: enZona.length, conteos, esMuestra: cuantos < resto.length, coincidencias: 0 };
}

/** Una semilla nueva para «Ver a otros». */
export const semillaNueva = () => Math.random().toString(36).slice(2, 8);

/* ── El mundo de la plaza: un espacio fijo en perspectiva ─────────────────────── */

/**
 * La plaza se dibuja en un mundo de 1200 × 800 visto en perspectiva: el suelo empieza en
 * `HORIZONTE` (el fondo, lejos) y llega abajo (cerca). Lo lejano se ve más chico: a la
 * altura `y`, todo se escala por `profundidad(y)` (0.7 al fondo, 1 delante).
 */
export const MUNDO = { ancho: 1200, alto: 800, horizonte: 250 } as const;

export function profundidad(y: number) {
  const t = (y - MUNDO.horizonte) / (MUNDO.alto - MUNDO.horizonte);
  return 0.7 + 0.3 * Math.max(0, Math.min(1, t));
}

/** Dónde acaba el suelo por los lados a la altura `y` (empiezan las paredes). */
export const bordeSuelo = (y: number) => (MUNDO.ancho / 2) * (1 - profundidad(y));

/* ── Las escenas: qué hace la gente en cada plaza ──────────────────────────────── */

/**
 * Lo que se hace en cada lugar de la plaza. La central es un parque (bancas, mesas para
 * charlar, un set de grabación, fotos y la fuente); las de cada red tienen lo suyo: sets y
 * podcasts en YouTube, pistas de baile en TikTok, fotos y selfis en Instagram, directos en
 * Facebook.
 */
export type TipoGrupo = "fuente" | "banca" | "charla" | "foto" | "graba" | "baila" | "envivo" | "selfie" | "podcast";

/** Un lugar fijo de la plaza: qué es y dónde está (los pies, en coordenadas del mundo). */
export type Puesto = { tipo: TipoGrupo; x: number; y: number };

export type Grupo = { tipo: TipoGrupo; gente: FilaTabla[]; clave: string; puesto: number };

/** Cuántas personas caben en cada lugar. */
export const GENTE_POR_GRUPO: Record<TipoGrupo, number> = {
  fuente: 0, banca: 2, charla: 2, foto: 2, graba: 2, baila: 2, envivo: 1, selfie: 1, podcast: 2,
};

/**
 * Los lugares de cada plaza, **en el orden en que se llenan**. Siempre están dibujados,
 * aunque no haya nadie: una banca vacía, un set esperando a su creador.
 */
export const PUESTOS: Record<Zona, Puesto[]> = {
  central: [
    { tipo: "fuente", x: 600, y: 505 },
    { tipo: "graba", x: 255, y: 615 },
    { tipo: "charla", x: 945, y: 615 },
    { tipo: "banca", x: 300, y: 395 },
    { tipo: "foto", x: 905, y: 395 },
    { tipo: "charla", x: 290, y: 292 },
    { tipo: "banca", x: 910, y: 292 },
  ],
  youtube: [
    { tipo: "graba", x: 270, y: 420 },
    { tipo: "podcast", x: 255, y: 640 },
    { tipo: "graba", x: 930, y: 420 },
    { tipo: "charla", x: 945, y: 640 },
    { tipo: "banca", x: 300, y: 295 },
    { tipo: "charla", x: 900, y: 295 },
  ],
  tiktok: [
    { tipo: "baila", x: 260, y: 600 },
    { tipo: "graba", x: 600, y: 470 },
    { tipo: "baila", x: 940, y: 600 },
    { tipo: "selfie", x: 290, y: 330 },
    { tipo: "charla", x: 910, y: 330 },
    { tipo: "baila", x: 600, y: 700 },
  ],
  instagram: [
    { tipo: "selfie", x: 600, y: 520 },
    { tipo: "foto", x: 270, y: 420 },
    { tipo: "foto", x: 930, y: 420 },
    { tipo: "banca", x: 255, y: 650 },
    { tipo: "charla", x: 945, y: 650 },
    { tipo: "selfie", x: 290, y: 295 },
    { tipo: "charla", x: 910, y: 295 },
  ],
  facebook: [
    { tipo: "envivo", x: 270, y: 420 },
    { tipo: "charla", x: 600, y: 520 },
    { tipo: "envivo", x: 930, y: 420 },
    { tipo: "banca", x: 255, y: 650 },
    { tipo: "charla", x: 945, y: 650 },
    { tipo: "envivo", x: 300, y: 295 },
    { tipo: "charla", x: 900, y: 295 },
  ],
};

/**
 * Reparte a la gente que pasea en los lugares de la plaza, en su orden, y deja a unos
 * cuantos caminando. Es estable: la misma gente en el mismo orden da las mismas escenas.
 * Solo devuelve los lugares con alguien (y la fuente); los vacíos se dibujan igual.
 */
export function armarEscenas(gente: FilaTabla[], zona: Zona): { grupos: Grupo[]; paseantes: FilaTabla[] } {
  const grupos: Grupo[] = [];
  // Siempre quedan unos cuantos caminando: una plaza sin paseo se ve quieta.
  const reserva = gente.length >= 6 ? 2 : gente.length >= 3 ? 1 : 0;
  let i = 0;
  for (const [n, { tipo }] of PUESTOS[zona].entries()) {
    const cuantos = GENTE_POR_GRUPO[tipo];
    if (cuantos > 0 && gente.length - i - cuantos < reserva) continue;
    grupos.push({ tipo, gente: gente.slice(i, i + cuantos), clave: `${tipo}-${n}`, puesto: n });
    i += cuantos;
  }
  return { grupos, paseantes: gente.slice(i) };
}

/**
 * Por dónde pasea la gente que no está en ningún lugar: carriles delante, y si hay mucha,
 * a los lados de la fuente. Devuelve los pies de cada quien en coordenadas del mundo.
 */
/** El palco del fundador (Diego): abajo a la izquierda, igual en todas las plazas. */
export const PALCO_FUNDADOR = { x: 104, y: 768 };

export function sitiosDePaseo(cuantos: number, semilla: string): { x: number; y: number }[] {
  // `evitar`: el tramo del centro donde no se para nadie (delante del lugar principal).
  const carriles: { y: number; desde: number; hasta: number; evitar?: [number, number] }[] = [
    { y: 752, desde: 430, hasta: 770 },
    // Desde 210: la esquina de la izquierda es el palco del fundador
    { y: 760, desde: 210, hasta: 1130, evitar: [400, 800] },
    // A los lados del centro (donde está la fuente o el lugar principal), no delante de él
    { y: 548, desde: 360, hasta: 840, evitar: [470, 730] },
  ];
  const r = azarCon(`paseo:${semilla}`);
  const porCarril = carriles.map(() => 0);
  for (let i = 0; i < cuantos; i++) porCarril[i < 2 ? i : i % 3]++;
  const sitios: { x: number; y: number }[] = [];
  carriles.forEach((c, k) => {
    const n = porCarril[k];
    for (let j = 0; j < n; j++) {
      let x = c.desde + ((j + 0.5) / n) * (c.hasta - c.desde) + (r() - 0.5) * 40;
      if (c.evitar && x > c.evitar[0] && x < c.evitar[1]) {
        const medio = (c.evitar[0] + c.evitar[1]) / 2;
        x = x < medio ? c.evitar[0] - (medio - x) / 3 : c.evitar[1] + (x - medio) / 3;
      }
      sitios.push({ x, y: c.y + (r() - 0.5) * 12 });
    }
  });
  return sitios;
}
