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
  todas: FilaTabla[],
  { zona, semilla, busca, mioId }: { zona: Zona; semilla: string; busca?: string; mioId?: string | null },
): Plaza {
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
    return { zona, vip, gente, total: enZona.length, conteos, esMuestra: false, coincidencias };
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

  return { zona, vip, gente, total: enZona.length, conteos, esMuestra: cuantos < resto.length, coincidencias: 0 };
}

/** Una semilla nueva para «Ver a otros». */
export const semillaNueva = () => Math.random().toString(36).slice(2, 8);
