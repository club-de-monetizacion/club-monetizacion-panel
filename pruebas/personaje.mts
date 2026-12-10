/**
 * Comprobaciones del personaje y de las escenas de la plaza: `npx tsx pruebas/personaje.mts`.
 */
import { NIVEL_PIEZA, PERMITIDO, ajustarASexo, efectosDe, nivelRequerido, normalizarPersonaje, personajeAlAzar, personajeSchema, PERSONAJE_DIEGO } from "../src/lib/personaje";
import { PALCO_FUNDADOR, PUESTOS, armarEscenas, armarPlaza, bordeSuelo, profundidad, sitiosDePaseo, MUNDO } from "../src/lib/plaza";
import type { FilaTabla } from "../src/lib/desafios-data";

let fallos = 0;
const comprueba = (ok: boolean, texto: string) => {
  console.log(`  ${ok ? "✓" : "✗"} ${texto}`);
  if (!ok) fallos++;
};

console.log("Personaje");
const viejo = normalizarPersonaje({ piel: 1, forma: "redonda", pelo: "coleta", colorPelo: 2, ojos: "grandes", boca: "risa", ropa: "camiseta", colorRopa: 3, accesorio: "lentes" }, "x");
comprueba(viejo.sexo === "mujer" && viejo.cara === "lentes" && viejo.cabeza === "ninguno" && viejo.mano === "ninguno", "el de antes se lee: coleta → mujer, lentes → cara");
const viejoH = normalizarPersonaje({ pelo: "cresta", accesorio: "gorra" }, "y");
comprueba(viejoH.sexo === "hombre" && viejoH.cabeza === "gorra", "cresta → hombre, gorra → cabeza");
comprueba(ajustarASexo({ ...viejoH, sexo: "mujer" }).pelo === PERMITIDO.mujer.pelo[0] && ajustarASexo({ ...viejoH, sexo: "mujer", vello: "barba" }).vello === "ninguno", "al cambiar a mujer se quita lo que no le va");
comprueba(!personajeSchema.safeParse({ ...viejo, vello: "barba" }).success, "una mujer con barba no se guarda");
comprueba(!personajeSchema.safeParse({ ...viejoH, ojos: "pestanas" }).success, "un hombre con pestañas no se guarda");
comprueba(personajeSchema.safeParse(PERSONAJE_DIEGO).success, "el de Diego es válido");
let alAzarBien = true;
for (let i = 0; i < 300; i++) {
  const p = personajeAlAzar(`s${i}`);
  if (!personajeSchema.safeParse(p).success || nivelRequerido(p) > 1 || p.cabeza === "corona") alAzarBien = false;
}
comprueba(alAzarBien, "300 al azar: todos válidos, sin prendas de nivel ni corona");

console.log("Prendas de los niveles");
comprueba(nivelRequerido(PERSONAJE_DIEGO) === 4, "la playera del Club pide nivel 4");
comprueba(nivelRequerido({ ...PERSONAJE_DIEGO, ropa: "camiseta", cabeza: "leyenda" }) === 10, "la corona Leyenda pide nivel 10");
comprueba(nivelRequerido({ ...PERSONAJE_DIEGO, ropa: "titan", cara: "referente" }) === 9, "con dos prendas manda la más alta");
const todasValidas = Object.keys(NIVEL_PIEZA).every((pieza) =>
  (["hombre", "mujer"] as const).every((sexo) =>
    (["ropa", "cabeza", "cara"] as const).some((k) => (PERMITIDO[sexo][k] as readonly string[]).includes(pieza)),
  ),
);
comprueba(todasValidas, "hombres y mujeres pueden llevar todas las prendas de nivel");
const ef = efectosDe({ ropa: "constante", cabeza: "estrella", cara: "ninguno" });
comprueba(ef.estela === "constante" && ef.destello === "estrella" && ef.aura === null, "Constante da estela y Estrella destello");
comprueba(efectosDe({ ropa: "titan", cabeza: "leyenda", cara: "ninguno" }).aura === "leyenda", "Leyenda manda sobre Titán en el aura");
const nuevosPelos = personajeSchema.safeParse({ ...PERSONAJE_DIEGO, pelo: "afro", forma: "corazon", piel: 11, colorPelo: 13, ojos: "brillantes", boca: "lengua" });
comprueba(nuevosPelos.success, "las caras, pieles y peinados nuevos son válidos");
comprueba(JSON.stringify(personajeAlAzar("abc")) === JSON.stringify(personajeAlAzar("abc")), "misma semilla, mismo muñeco");

console.log("Escenas de la plaza");
const gente = Array.from({ length: 12 }, (_, i) => ({ id: `p${i}` }) as FilaTabla);
const { grupos, paseantes } = armarEscenas(gente, "central");
const usados = grupos.flatMap((g) => g.gente.map((f) => f.id));
comprueba(usados.length + paseantes.length === 12 && new Set([...usados, ...paseantes.map((f) => f.id)]).size === 12, "nadie se pierde ni se repite");
comprueba(paseantes.length >= 2, "quedan al menos 2 caminando");
comprueba(grupos[0].tipo === "fuente", "la central tiene su fuente");
const pocos = armarEscenas(gente.slice(0, 2), "tiktok");
comprueba(pocos.grupos.length + pocos.paseantes.length > 0 && pocos.grupos.every((g) => g.gente.length > 0), "con dos personas también hay plaza");
const nadie = armarEscenas([], "youtube");
comprueba(nadie.grupos.length === 0 && nadie.paseantes.length === 0, "sin gente, sin escenas");

const fuera = Object.entries(PUESTOS).flatMap(([z, lista]) =>
  lista.filter((p) => p.x - 120 * profundidad(p.y) < bordeSuelo(p.y) - 10 || p.x + 120 * profundidad(p.y) > MUNDO.ancho - bordeSuelo(p.y) + 10).map((p) => `${z}:${p.tipo}@${p.x},${p.y}`),
);
comprueba(fuera.length === 0, `todos los lugares caben en el suelo ${fuera.join(" ")}`);
const paseo = sitiosDePaseo(14, "central");
comprueba(paseo.length === 14 && paseo.every((p) => p.x > 0 && p.x < MUNDO.ancho && p.y > MUNDO.horizonte && p.y < MUNDO.alto), "14 paseantes, todos dentro de la plaza");

console.log("El fundador");
const fila = (id: string, extra: Partial<FilaTabla> = {}) => ({ id, nombre: id, fundador: false, puntos: 0, redes: [], redesPresentes: ["YOUTUBE"], ...extra }) as unknown as FilaTabla;
const conDiego = [fila("diego", { fundador: true, puntos: 9999 }), ...Array.from({ length: 6 }, (_, i) => fila(`c${i}`, { puntos: i }))];
const plaza = armarPlaza(conDiego, { zona: "central", semilla: "x" });
comprueba(plaza.fundador?.id === "diego", "el fundador sale en su palco");
comprueba(!plaza.vip.some((f) => f.fundador) && !plaza.gente.some((f) => f.fundador), "y no en el VIP ni paseando");
comprueba(plaza.total === 6, "ni cuenta en el total");
comprueba(paseo.every((p) => Math.hypot(p.x - PALCO_FUNDADOR.x, p.y - PALCO_FUNDADOR.y) > 80), "nadie pasea encima de su palco");

console.log(fallos ? `\n${fallos} fallo(s)` : "\nTodo bien");
process.exit(fallos ? 1 : 0);
